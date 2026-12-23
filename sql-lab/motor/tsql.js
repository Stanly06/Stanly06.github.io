/* ============================================================
   motor/tsql.js
   Intérprete de T-SQL (el dialecto de SQL Server) para el laboratorio.

   El navegador no puede correr SQL Server, así que este archivo:
   1. traduce lo que cambia de nombre (TOP, GETDATE, LEN, IDENTITY...) y
      deja que SQLite haga el trabajo con los datos;
   2. ejecuta procedimientos con parámetros, variables, IF y TRY/CATCH;
   3. simula logins, usuarios, roles y permisos, y los hace cumplir
      cuando se usa EXECUTE AS USER.

   Cubre lo que enseñan las lecciones, no todo SQL Server. Cuando algo
   no está soportado lo dice con un mensaje claro.
   ============================================================ */
(function (root) {
  'use strict';
  const HOY = '2026-12-15 10:00:00';           // GETDATE() fijo: los retos siempre dan lo mismo
  const BASE = 'LaboratorioSQL';
  const falla = m => { const e = new Error(m); e.tsql = true; return e; };

  /* ---------- 1. Tokens ---------- */
  function tokens(src) {
    const out = []; let i = 0, nl = true; const s = String(src);
    const push = (t, v, ini) => { out.push({ t, v, u: t === 'id' ? v.toUpperCase() : v, nl, a: ini, b: i }); nl = false; };
    while (i < s.length) {
      const c = s[i], a = i;
      if (c === '\n') { nl = true; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (s.startsWith('--', i)) { while (i < s.length && s[i] !== '\n') i++; continue; }
      if (s.startsWith('/*', i)) { const k = s.indexOf('*/', i + 2); i = k < 0 ? s.length : k + 2; continue; }
      if (c === "'" || (/n/i.test(c) && s[i + 1] === "'")) {
        if (c !== "'") i++;
        const ini = i; i++;
        for (;;) { if (i >= s.length) throw falla('Falta cerrar una comilla simple.'); if (s[i] === "'") { if (s[i + 1] === "'") { i += 2; continue; } i++; break; } i++; }
        push('str', s.slice(ini, i), a); continue;
      }
      if (c === '[') { const k = s.indexOf(']', i); if (k < 0) throw falla('Falta cerrar un corchete ].'); const n = s.slice(i + 1, k); i = k + 1; push('id', /^\w+$/.test(n) ? n : '"' + n + '"', a); continue; }
      if (c === '"') { const k = s.indexOf('"', i + 1); if (k < 0) throw falla('Falta cerrar unas comillas dobles.'); i = k + 1; push('id', s.slice(a, i), a); continue; }
      let m = /^\d+(\.\d+)?/.exec(s.slice(i, i + 40)); if (m) { i += m[0].length; push('num', m[0], a); continue; }
      m = /^(@@?|##?)?[\p{L}_][\p{L}\p{N}_$]*/u.exec(s.slice(i, i + 200));
      if (m) { i += m[0].length; if (m[0][0] === '#') push('id', '"' + m[0] + '"', a); else if (m[0][0] === '@' && m[0][1] !== '@') { push('var', m[0].toLowerCase(), a); } else push('id', m[0], a); continue; }
      m = /^(<=|>=|<>|!=|\+=|-=|\|\||::)/.exec(s.slice(i, i + 2)); i += m ? 2 : 1; push('op', s.slice(a, i), a);
    }
    return out;
  }
  const es = (t, ...p) => !!t && t.t === 'id' && p.indexOf(t.u) >= 0;
  const op = (t, v) => !!t && t.t === 'op' && t.v === v;
  function cierre(T, i) { let d = 0; for (let k = i; k < T.length; k++) { if (op(T[k], '(')) d++; else if (op(T[k], ')') && --d === 0) return k; } throw falla('Falta cerrar un paréntesis.'); }
  function comas(T) { const r = [[]]; let d = 0; T.forEach(t => { if (op(t, '(')) d++; if (op(t, ')')) d--; if (d === 0 && op(t, ',')) r.push([]); else r[r.length - 1].push(t); }); return r; }
  function unir(L) {
    let s = '', p = '';
    L.forEach(x => { const pegado = x === '.' || p === '.' || x === ')' || x === ',' || p === '(' || p === '' || (x === '(' && /^[\w"]+$/.test(p) && !/^(IN|AND|OR|NOT|ON|AS|FROM|WHERE|SELECT|VALUES|WHEN|THEN|ELSE|JOIN|OVER|EXISTS|UNION|ALL|BETWEEN|LIKE|BY|HAVING)$/i.test(p)); s += (pegado ? '' : ' ') + x; p = x; });
    return s;
  }
  const nombre = t => t.v.replace(/^"|"$/g, '');
  const texto = t => t.v.slice(1, -1).replace(/''/g, "'");
  const lit = s => "'" + String(s).replace(/'/g, "''") + "'";

  /* ---------- 2. Funciones de T-SQL ---------- */
  const DIA = 86400000;
  const fecha = v => { const m = /^(\d{4})-?(\d{2})-?(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(v)); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0))) : null; };
  const conHora = v => /\d[ T]\d{2}:/.test(String(v));
  const iso = (d, h) => h ? d.toISOString().slice(0, 19).replace('T', ' ') : d.toISOString().slice(0, 10);
  const PARTE = { YEAR: 'y', YY: 'y', YYYY: 'y', QUARTER: 'q', QQ: 'q', Q: 'q', MONTH: 'm', MM: 'm', M: 'm', WEEK: 'w', WK: 'w', WW: 'w', DAY: 'd', DD: 'd', D: 'd', HOUR: 'h', HH: 'h', MINUTE: 'n', MI: 'n', N: 'n', SECOND: 's', SS: 's', S: 's', WEEKDAY: 'dw', DW: 'dw' };
  function datediff(p, a, b) {
    if (a === null || b === null) return null; const x = fecha(a), y = fecha(b); if (!x || !y) throw falla('No se pudo convertir el texto a fecha.');
    const mes = y.getUTCFullYear() * 12 + y.getUTCMonth() - x.getUTCFullYear() * 12 - x.getUTCMonth(), piso = u => Math.floor(y / u) - Math.floor(x / u);
    return { y: y.getUTCFullYear() - x.getUTCFullYear(), q: Math.floor(y.getUTCMonth() / 3) - Math.floor(x.getUTCMonth() / 3) + 4 * (y.getUTCFullYear() - x.getUTCFullYear()), m: mes, w: Math.floor((y / DIA + 4) / 7) - Math.floor((x / DIA + 4) / 7), d: piso(DIA), dw: piso(DIA), h: piso(3600000), n: piso(60000), s: piso(1000) }[p];
  }
  function dateadd(p, n, v) {
    if (v === null || n === null) return null; const d = fecha(v); if (!d) throw falla('No se pudo convertir el texto a fecha.'); n = Math.trunc(n);
    const meses = { y: 12, q: 3, m: 1 }[p];
    if (meses) { const dia = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n * meses); d.setUTCDate(Math.min(dia, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); }
    else d.setTime(+d + n * { w: 7 * DIA, d: DIA, dw: DIA, h: 3600000, n: 60000, s: 1000 }[p]);
    return iso(d, conHora(v) || /[hns]/.test(p));
  }
  function datepart(p, v) { if (v === null) return null; const d = fecha(v); if (!d) throw falla('No se pudo convertir el texto a fecha.'); return { y: d.getUTCFullYear(), q: Math.floor(d.getUTCMonth() / 3) + 1, m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), n: d.getUTCMinutes(), s: d.getUTCSeconds(), dw: d.getUTCDay() + 1, w: Math.floor((d / DIA + 4) / 7) - Math.floor((Date.UTC(d.getUTCFullYear(), 0, 1) / DIA + 4) / 7) + 1 }[p]; }
  const MESES = 'January February March April May June July August September October November December'.split(' '), DIAS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  /* CAST y TRY_CAST: el tipo decide cómo se convierte */
  function convertir(tipo, v, escala, probar) {
    if (v === null || v === undefined) return null; const mal = () => { if (probar) return null; throw falla('Error al convertir el valor "' + v + '" al tipo ' + tipo.toLowerCase() + '. Con TRY_CAST obtendrías NULL en lugar de un error.'); };
    if (/^(INT|INTEGER|BIGINT|SMALLINT|TINYINT|BIT|DECIMAL|NUMERIC|FLOAT|REAL|MONEY)$/.test(tipo)) {
      const n = typeof v === 'number' ? v : String(v).trim() === '' ? 0 : Number(v); if (!isFinite(n)) return mal();
      if (tipo === 'BIT') return n ? 1 : 0; if (/INT/.test(tipo)) return typeof v === 'string' && !Number.isInteger(n) ? mal() : Math.trunc(n);
      if (/FLOAT|REAL/.test(tipo)) return n; const f = Math.pow(10, tipo === 'MONEY' ? 4 : +escala || 0); return Math.sign(n) * Math.round(Math.abs(n) * f + 1e-9) / f;
    }
    if (/^DATE/.test(tipo)) { const d = fecha(v); return d && !isNaN(d) ? iso(d, tipo !== 'DATE') : mal(); }
    if (/CHAR|TEXT/.test(tipo)) { const s = String(v), n = +escala; return n > 0 ? s.slice(0, n) : s; }
    throw falla('El tipo ' + tipo + ' no está disponible en este laboratorio.');
  }
  function registrar(db) {
    const f = (n, fn) => db.create_function(n, fn);
    f('__len', s => s === null ? null : String(s).replace(/ +$/, '').length);
    f('__left', (s, n) => s === null ? null : String(s).slice(0, n)); f('__right', (s, n) => s === null ? null : n > 0 ? String(s).slice(-n) : '');
    f('__charindex', (a, b, i) => a === null || b === null ? null : String(b).toLowerCase().indexOf(String(a).toLowerCase(), Math.max(0, i - 1)) + 1);
    f('__datediff', datediff); f('__dateadd', dateadd); f('__datepart', datepart);
    f('__datename', (p, v) => v === null ? null : p === 'm' ? MESES[datepart('m', v) - 1] : p === 'dw' ? DIAS[datepart('dw', v) - 1] : String(datepart(p, v)));
    f('__conv', (t, v, e, p) => convertir(t, v, e, p));
    f('__ceil', x => x === null ? null : Math.ceil(x)); f('__floor', x => x === null ? null : Math.floor(x));
  }

  /* ---------- 3. Traducir una sentencia ---------- */
  const CORTA = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'ON', 'AS', 'WHEN', 'THEN', 'ELSE', 'GROUP', 'ORDER', 'HAVING', 'VALUES', 'SET'];
  function traducir(T) {
    const o = []; let tope = null, cadena = false;
    for (let i = 0; i < T.length; i++) {
      const t = T[i], n = T[i + 1];
      if (op(t, ',') || es(t, ...CORTA) || (t.t === 'op' && /^[<>=!]/.test(t.v))) cadena = false;
      if (es(t, 'DBO') && op(n, '.')) { i++; continue; }
      if (es(t, 'SYS', 'INFORMATION_SCHEMA') && op(n, '.')) { o.push('"' + (t.v + '.' + T[i + 2].v).toLowerCase() + '"'); i += 2; continue; }
      if (es(t, 'LIMIT') && n && (n.t === 'num' || n.t === 'var')) throw falla('LIMIT no existe en SQL Server. Escribe TOP justo después de SELECT: SELECT TOP ' + n.v + ' ...');
      if (es(t, 'SELECT')) {
        o.push('SELECT'); let k = i + 1; if (es(T[k], 'DISTINCT', 'ALL')) { o.push(T[k].u); k++; }
        if (es(T[k], 'TOP')) {
          k++; if (op(T[k], '(')) { const c = cierre(T, k); tope = '(' + unir(traducir(T.slice(k + 1, c))) + ')'; k = c + 1; } else if (T[k] && (T[k].t === 'num')) tope = T[k++].v; else throw falla('TOP necesita un número: SELECT TOP 5 ... o SELECT TOP (@n) ...');
          if (es(T[k], 'PERCENT') || (es(T[k], 'WITH') && es(T[k + 1], 'TIES'))) throw falla('TOP con PERCENT o WITH TIES existe en SQL Server, pero este laboratorio solo cubre TOP con un número.');
        }
        i = k - 1; continue;
      }
      if (es(t, 'UNION', 'INTERSECT', 'EXCEPT') && tope) throw falla('Para usar TOP en una parte de un UNION, ponla dentro de una subconsulta: SELECT * FROM (SELECT TOP 5 ...) x.');
      if (es(t, 'OFFSET') && n) {
        let k = i + 1; const a = T[k++].v; if (es(T[k], 'ROWS', 'ROW')) k++; let b = '-1';
        if (es(T[k], 'FETCH')) { b = T[k + 2].v; k += 5; } o.push('LIMIT', b, 'OFFSET', a); i = k - 1; continue;
      }
      if (t.t === 'id' && op(n, '(')) {
        const c = cierre(T, i + 1), A = T.slice(i + 2, c), r = funcion(t.u, A); if (r) { o.push(r); i = c; continue; }
      }
      if (es(t, 'CURRENT_TIMESTAMP')) { o.push(lit(HOY)); continue; }
      if (t.t === 'id' && t.u === '@@ROWCOUNT') { o.push('changes()'); continue; }
      if (op(t, '(')) { const c = cierre(T, i); o.push('(', ...traducir(T.slice(i + 1, c)), ')'); i = c; continue; }
      if (op(t, '+') && (cadena || (T[i - 1] && T[i - 1].t === 'str') || (n && n.t === 'str'))) { cadena = true; o.push('||'); continue; }
      o.push(t.v);
    }
    if (tope) o.push('LIMIT', tope);
    return o;
  }
  function funcion(f, A) {
    const args = () => A.length ? comas(A).map(x => unir(traducir(x))) : [], entero = s => 'CAST(' + s + ' AS INTEGER)';
    const parte = () => { const p = comas(A)[0][0], k = p && PARTE[p.u]; if (!k) throw falla('La primera parte de ' + f + ' es una unidad sin comillas: day, month, year...'); return "'" + k + "'"; };
    if (f === 'GETDATE' || f === 'SYSDATETIME') return lit(HOY);
    if (f === 'LEN') return entero('__len(' + args()[0] + ')');
    if (f === 'ISNULL') return 'COALESCE(' + args().join(', ') + ')';
    if (f === 'CHARINDEX') { const a = args(); return entero('__charindex(' + a[0] + ', ' + a[1] + ', ' + (a[2] || 1) + ')'); }
    if (f === 'LEFT' || f === 'RIGHT') return '__' + f.toLowerCase() + '(' + args().join(', ') + ')';
    if (f === 'YEAR' || f === 'MONTH' || f === 'DAY') return entero("__datepart('" + { YEAR: 'y', MONTH: 'm', DAY: 'd' }[f] + "', " + args()[0] + ')');
    if (f === 'DATEDIFF') { const a = args(); if (a.length !== 3) throw falla('DATEDIFF lleva 3 partes: DATEDIFF(day, fecha_inicial, fecha_final).'); return entero('__datediff(' + parte() + ', ' + a[1] + ', ' + a[2] + ')'); }
    if (f === 'DATEADD') { const a = args(); if (a.length !== 3) throw falla('DATEADD lleva 3 partes: DATEADD(day, cantidad, fecha).'); return '__dateadd(' + parte() + ', ' + a[1] + ', ' + a[2] + ')'; }
    if (f === 'DATEPART') return entero('__datepart(' + parte() + ', ' + args()[1] + ')');
    if (f === 'DATENAME') return '__datename(' + parte() + ', ' + args()[1] + ')';
    if (f === 'EOMONTH') { const a = args(); return "date(__dateadd('m', " + (a[1] || 0) + ', ' + a[0] + "), 'start of month', '+1 month', '-1 day')"; }
    if (f === 'DATEFROMPARTS') return "printf('%04d-%02d-%02d', " + args().join(', ') + ')';
    if (f === 'CEILING') return entero('__ceil(' + args()[0] + ')'); if (f === 'FLOOR') return entero('__floor(' + args()[0] + ')');
    if (f === 'SCOPE_IDENTITY') return 'last_insert_rowid()';
    if (f === 'ERROR_MESSAGE') return '@__error';
    if (f === 'CAST' || f === 'TRY_CAST' || f === 'CONVERT' || f === 'TRY_CONVERT') {
      let v, tp; if (/CAST/.test(f)) { let k = -1, d = 0; A.forEach((t, j) => { if (op(t, '(')) d++; if (op(t, ')')) d--; if (!d && es(t, 'AS')) k = j; }); if (k < 0) throw falla(f + ' se escribe así: ' + f + '(valor AS tipo).'); v = A.slice(0, k); tp = A.slice(k + 1); } else { const c = comas(A); tp = c[0]; v = c[1]; }
      const tipo = tp[0].u, nums = tp.filter(t => t.t === 'num').map(t => t.v), esc = /DEC|NUM/.test(tipo) ? nums[1] : nums[0];
      const r = '__conv(' + lit(tipo) + ', ' + unir(traducir(v)) + ', ' + (esc || 0) + ', ' + (/^TRY/.test(f) ? 1 : 0) + ')';
      return /INT$|INTEGER|BIT/.test(tipo) ? entero(r) : r;
    }
    if (f === 'FORMAT') throw falla('FORMAT existe en SQL Server, pero no en este laboratorio. Usa YEAR, MONTH o DATEPART.');
    return null;
  }

  /* ---------- 4. Separar en sentencias ---------- */
  const INICIO = ['INSERT', 'UPDATE', 'DELETE', 'EXEC', 'EXECUTE', 'PRINT', 'DECLARE', 'IF', 'WHILE', 'RETURN', 'CREATE', 'ALTER', 'DROP', 'GRANT', 'DENY', 'REVOKE', 'USE', 'BEGIN', 'COMMIT', 'ROLLBACK', 'WITH', 'TRUNCATE', 'MERGE', 'THROW', 'RAISERROR', 'REVERT', 'SELECT', 'SET'];
  function corta(cur, t) {
    if (!t.nl || !es(t, ...INICIO) || !cur.length) return false;
    const c = cur[0], u = cur[cur.length - 1]; let d = 0; cur.forEach(x => { if (op(x, '(')) d++; if (op(x, ')')) d--; });
    if (d > 0 || es(u, 'AS', 'UNION', 'ALL', 'EXCEPT', 'INTERSECT', 'ON', 'FOR') || op(u, ',') || op(u, ')') && es(c, 'WITH') && es(t, 'SELECT', 'INSERT', 'UPDATE', 'DELETE') && !cur.some((x, j) => j && es(x, 'SELECT', 'INSERT', 'UPDATE', 'DELETE') && prof(cur, j) === 0)) return false;
    if (es(t, 'SET')) return !(es(c, 'UPDATE') && !cur.some(x => es(x, 'SET')));
    if (es(t, 'SELECT') && es(c, 'INSERT')) return cur.some(x => es(x, 'VALUES', 'SELECT'));
    if (es(t, 'WITH')) return !es(c, 'CREATE');
    if (es(c, 'ALTER') && cur.length <= 5 && es(t, 'ALTER', 'DROP')) return false;
    if (es(c, 'GRANT', 'DENY', 'REVOKE') && !cur.some(x => es(x, 'ON'))) return false;
    return true;
  }
  function prof(L, j) { let d = 0; for (let k = 0; k < j; k++) { if (op(L[k], '(')) d++; if (op(L[k], ')')) d--; } return d; }
  function analizar(T) {
    let i = 0;
    const lista = fin => { const r = []; for (;;) { while (op(T[i], ';')) i++; if (i >= T.length) { if (fin) throw falla('Falta un END para cerrar el BEGIN.'); return r; } if (fin && fin()) return r; r.push(una()); } };
    const condicion = () => { const c = []; let d = 0; while (i < T.length) { if (op(T[i], '(')) d++; if (op(T[i], ')')) d--; if (!d && c.length && es(T[i], 'BEGIN', 'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'PRINT', 'EXEC', 'EXECUTE', 'RETURN', 'SET', 'THROW', 'RAISERROR', 'DROP', 'CREATE', 'ROLLBACK', 'COMMIT')) break; c.push(T[i++]); } return c; };
    const una = () => {
      const t = T[i];
      if (es(t, 'BEGIN') && !es(T[i + 1], 'TRAN', 'TRANSACTION')) {
        if (es(T[i + 1], 'TRY')) {
          i += 2; const a = lista(() => es(T[i], 'END')); i += 2; while (op(T[i], ';')) i++;
          if (!es(T[i], 'BEGIN') || !es(T[i + 1], 'CATCH')) throw falla('Después de END TRY debe venir BEGIN CATCH ... END CATCH.');
          i += 2; const b = lista(() => es(T[i], 'END')); i += 2; return { k: 'try', a, b };
        }
        i++; const L = lista(() => es(T[i], 'END')); i++; return { k: 'bloque', L };
      }
      if (es(t, 'IF')) { i++; const c = condicion(); if (i >= T.length) throw falla('IF necesita una instrucción después de la condición.'); const a = una(); let k = i; while (op(T[k], ';')) k++; let b = null; if (es(T[k], 'ELSE')) { i = k + 1; b = una(); } return { k: 'si', c, a, b }; }
      if (es(t, 'WHILE')) { i++; const c = condicion(); return { k: 'mientras', c, a: una() }; }
      const L = []; let caso = 0;
      while (i < T.length && !op(T[i], ';')) { const x = T[i]; if (es(x, 'CASE')) caso++; else if (es(x, 'END', 'ELSE') && !caso) break; else if (es(x, 'END')) caso--; if (!caso && corta(L, x)) break; L.push(x); i++; }
      if (!L.length) throw falla('No se esperaba ' + (T[i] ? T[i].v : 'el final') + ' en este lugar. Revisa que cada BEGIN tenga su END.');
      return { k: 'sql', T: L };
    };
    return lista(null);
  }

  /* ---------- 5. Estado de cada base ---------- */
  const FIJOS = ['db_owner', 'db_datareader', 'db_datawriter', 'db_ddladmin', 'db_denydatareader', 'db_denydatawriter', 'public'];
  function estado(db) {
    if (!db.__ts) { registrar(db); db.__ts = { procs: {}, ident: {}, logins: {}, users: {}, roles: {}, miembros: [], permisos: [], bases: [BASE], como: null }; }
    return db.__ts;
  }
  const igual = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  const busca = (o, n) => Object.keys(o).find(k => igual(k, n));
  function objetos(db) { const r = db.exec("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' UNION ALL SELECT name, type FROM sqlite_temp_master WHERE type = 'table' AND name LIKE '#%'"); return r.length ? r[0].values : []; }

  /* ¿Puede este usuario hacer esto? DENY gana siempre a GRANT. */
  function puede(db, usuario, permiso, objeto) {
    const S = estado(db), u = busca(S.users, usuario); if (!u) return false;
    const quien = [u.toLowerCase(), 'public']; for (let c = true; c;) { c = false; S.miembros.forEach(m => { const r = m[0].toLowerCase(); if (quien.indexOf(m[1].toLowerCase()) >= 0 && quien.indexOf(r) < 0) { quien.push(r); c = true; } }); }
    const rol = r => quien.indexOf(r) >= 0, dml = /^(INSERT|UPDATE|DELETE)$/.test(permiso);
    const mios = S.permisos.filter(p => quien.indexOf(p.a.toLowerCase()) >= 0 && (p.p === permiso || p.p === 'CONTROL') && (p.o === '*' || igual(p.o, objeto)));
    if (mios.some(p => p.e === 'DENY') || (permiso === 'SELECT' && rol('db_denydatareader')) || (dml && rol('db_denydatawriter'))) return false;
    return rol('db_owner') || mios.length > 0 || (permiso === 'SELECT' && rol('db_datareader')) || (dml && rol('db_datawriter'));
  }
  function exigir(X, permiso, objeto) { const S = estado(X.db); if (S.como && !X.interno && !puede(X.db, S.como, permiso, objeto)) throw falla('Se denegó el permiso ' + permiso + ' en el objeto ' + objeto + ' al usuario ' + S.como + '.'); }
  function revisarPermisos(X, T) {
    const S = estado(X.db); if (!S.como || X.interno) return;
    const obj = objetos(X.db).map(r => r[0]), real = n => obj.find(o => igual(o, n)), c = T[0];
    if (es(c, 'CREATE', 'ALTER', 'DROP', 'TRUNCATE')) { const m = S.miembros.some(x => igual(x[1], S.como) && /^(db_owner|db_ddladmin)$/i.test(x[0])); if (!m) throw falla('El usuario ' + S.como + ' no tiene permiso para cambiar la estructura de la base (' + c.u + ' ' + (T[1] ? T[1].u : '') + ').'); return; }
    const alias = []; T.forEach((t, i) => { if (t.t === 'id' && es(T[i + 1], 'AS') && op(T[i + 2], '(')) alias.push(t.u); });
    T.forEach((t, i) => {
      if (!es(t, 'FROM', 'JOIN', 'INTO', 'UPDATE') && !(es(t, 'DELETE') && !es(T[i + 1], 'FROM'))) return;
      let k = i + 1; if (es(T[k], 'DBO') && op(T[k + 1], '.')) k += 2; const x = T[k]; if (!x || x.t !== 'id' || alias.indexOf(x.u) >= 0) return; const o = real(nombre(x)); if (!o) return;
      exigir(X, es(t, 'INTO') ? 'INSERT' : es(t, 'UPDATE') ? 'UPDATE' : es(t, 'DELETE') || (es(t, 'FROM') && es(T[i - 1], 'DELETE')) ? 'DELETE' : 'SELECT', o);
    });
  }

  /* Catálogo: INFORMATION_SCHEMA y vistas sys, creadas al momento de consultarlas */
  function catalogo(X, sql) {
    if (!/"(sys|information_schema)\./.test(sql)) return; const db = X.db, S = estado(db), ob = objetos(db).filter(o => o[0][0] !== '#');
    const crear = (n, cols, filas) => { if (sql.indexOf('"' + n + '"') < 0) return; db.exec('DROP TABLE IF EXISTS temp."' + n + '"; CREATE TEMP TABLE "' + n + '" (' + cols.join(', ') + ')'); const st = db.prepare('INSERT INTO temp."' + n + '" VALUES (' + cols.map(() => '?').join(',') + ')'); filas.forEach(f => st.run(f)); st.free(); };
    const cols = []; ob.forEach((o, oi) => db.exec('PRAGMA table_info("' + o[0] + '")')[0].values.forEach(c => { const m = /^(\w*)\s*(?:\((\d+)(?:,\s*(\d+))?\))?/.exec(c[2] || ''), b = { TEXT: 'nvarchar', INTEGER: 'int', REAL: 'float', '': 'nvarchar' }[m[1].toUpperCase()] || m[1].toLowerCase(); cols.push([BASE, 'dbo', o[0], c[1], c[0] + 1, c[4], c[3] || c[5] ? 'NO' : 'YES', b, /char/.test(b) ? (m[2] ? +m[2] : -1) : null, oi + 1001]); }));
    crear('information_schema.tables', ['TABLE_CATALOG', 'TABLE_SCHEMA', 'TABLE_NAME', 'TABLE_TYPE'], ob.map(o => [BASE, 'dbo', o[0], o[1] === 'view' ? 'VIEW' : 'BASE TABLE']));
    crear('information_schema.columns', ['TABLE_CATALOG', 'TABLE_SCHEMA', 'TABLE_NAME', 'COLUMN_NAME', 'ORDINAL_POSITION', 'COLUMN_DEFAULT', 'IS_NULLABLE', 'DATA_TYPE', 'CHARACTER_MAXIMUM_LENGTH'], cols.map(c => c.slice(0, 9)));
    crear('information_schema.routines', ['ROUTINE_SCHEMA', 'ROUTINE_NAME', 'ROUTINE_TYPE'], Object.keys(S.procs).map(p => ['dbo', p, 'PROCEDURE']));
    const de = t => ob.map((o, i) => [o[0], i + 1001, o[1]]).filter(o => o[2] === t).map(o => o.slice(0, 2));
    crear('sys.tables', ['name', 'object_id'], de('table')); crear('sys.views', ['name', 'object_id'], de('view'));
    crear('sys.columns', ['object_id', 'name', 'column_id'], cols.map(c => [c[9], c[3], c[4]]));
    crear('sys.procedures', ['name', 'object_id'], Object.keys(S.procs).map((p, i) => [p, 5001 + i])); crear('sys.databases', ['name', 'database_id'], ['master'].concat(S.bases).map((b, i) => [b, i + 1]));
    crear('sys.server_principals', ['name', 'type_desc'], Object.keys(S.logins).map(l => [l, 'SQL_LOGIN']));
    crear('sys.database_principals', ['name', 'type_desc'], FIJOS.concat(Object.keys(S.roles)).map(r => [r, 'DATABASE_ROLE']).concat(Object.keys(S.users).map(u => [u, 'SQL_USER'])));
  }

  /* ---------- 6. Ejecutar ---------- */
  function lanzar(X, sql) {
    catalogo(X, sql); const st = X.db.prepare(sql);
    try { const p = {}; Object.keys(X.vars).forEach(k => { p[k] = X.vars[k].v; }); if (/@__error/.test(sql)) p['@__error'] = X.error || null; st.bind(p); const columns = st.getColumnNames(), values = []; while (st.step()) if (columns.length) values.push(st.get()); return columns.length ? { columns: columns.map(c => /^[\w"\u00C0-\u024F ]+$/.test(c) ? c : '(sin nombre)'), values } : null; } finally { st.free(); }
  }
  function declaradas(X, T) { T.forEach(t => { if (t.t === 'var' && !X.vars[t.v]) throw falla('La variable ' + t.v + ' no está declarada. Se crea con DECLARE ' + t.v + ' tipo, o como parámetro del procedimiento.'); }); }
  function valor(X, T) { if (!T || !T.length) return null; declaradas(X, T); return lanzar(X, 'SELECT ' + unir(traducir(T))).values[0][0]; }
  function tipoDe(T) { const n = T.filter(t => t.t === 'num').map(t => t.v); return { tipo: T[0].u, e: /DEC|NUM/.test(T[0].u) ? n[1] : n[0] }; }
  const ajustar = (d, v) => convertir(d.tipo, v, d.e, false);
  const aviso = (X, m) => X.msgs.push(m);
  class Regreso {}

  function correr(X, nodos) { nodos.forEach(n => paso(X, n)); }
  function paso(X, n) {
    if (n.k === 'bloque') return correr(X, n.L);
    if (n.k === 'si') { declaradas(X, n.c); return cond(X, n.c) ? paso(X, n.a) : n.b && paso(X, n.b); }
    if (n.k === 'mientras') { let v = 0; while (cond(X, n.c)) { if (++v > 10000) throw falla('El WHILE dio más de 10,000 vueltas: revisa que la condición llegue a ser falsa.'); paso(X, n.a); } return; }
    if (n.k === 'try') { try { return correr(X, n.a); } catch (e) { if (e instanceof Regreso) throw e; X.error = amable(e.message); return correr(X, n.b); } }
    sentencia(X, n.T);
  }
  const cond = (X, c) => !!lanzar(X, 'SELECT CASE WHEN ' + unir(traducir(c)) + ' THEN 1 ELSE 0 END').values[0][0];

  function sentencia(X, T) {
    const c = T[0], b = T[1], S = estado(X.db), db = X.db;
    if (c.t !== 'id' && !op(c, '(')) throw falla('Una instrucción no puede empezar con ' + c.v + '.');
    if (es(c, 'DECLARE')) return comas(T.slice(1)).forEach(d => { if (d[0].t !== 'var') throw falla('El nombre de una variable empieza con @: DECLARE @total INT.'); let k = es(d[1], 'AS') ? 2 : 1; const q = d.findIndex(t => op(t, '=')); const D = tipoDe(d.slice(k, q < 0 ? undefined : q)); X.vars[d[0].v] = Object.assign(D, { v: q < 0 ? null : ajustar(D, valor(X, d.slice(q + 1))) }); });
    if (es(c, 'SET')) { if (b && b.t === 'var') { declaradas(X, T); X.vars[b.v].v = ajustar(X.vars[b.v], valor(X, T.slice(3))); } return; }
    if (es(c, 'PRINT')) return aviso(X, String(valor(X, T.slice(1))));
    if (es(c, 'RETURN')) throw new Regreso();
    if (es(c, 'THROW')) { if (T.length === 1) throw falla(X.error || 'THROW'); const a = comas(T.slice(1)); if (a.length !== 3) throw falla("THROW lleva 3 partes: THROW 50001, 'mensaje', 1;"); const e = falla(String(valor(X, a[1]))); e.usuario = true; throw e; }
    if (es(c, 'RAISERROR')) { const a = comas(T.slice(2, cierre(T, 1))); const e = falla(String(valor(X, a[0]))); e.usuario = true; throw e; }
    if (es(c, 'EXEC', 'EXECUTE') && es(b, 'AS')) { const q = T.find(t => t.t === 'str'); const u = q && busca(S.users, texto(q)); if (!u) throw falla('No existe ese usuario en la base. Créalo con CREATE USER.'); S.como = u; return aviso(X, 'Ahora actúas como el usuario ' + u + '. REVERT te devuelve a tu cuenta de administrador.'); }
    if (es(c, 'REVERT')) { S.como = null; return aviso(X, 'Volviste a tu cuenta de administrador.'); }
    if (es(c, 'EXEC', 'EXECUTE')) return ejecutarProc(X, T.slice(1));
    if (es(c, 'USE')) { const n = nombre(b); if (!S.bases.concat(['master']).some(x => igual(x, n))) throw falla('La base de datos ' + n + ' no existe. Créala con CREATE DATABASE.'); return aviso(X, 'Contexto cambiado a ' + n + '. En este laboratorio todas las bases comparten las mismas tablas.'); }
    if (es(c, 'CREATE') && es(b, 'DATABASE')) { S.bases.push(nombre(T[2])); return aviso(X, 'Base de datos ' + nombre(T[2]) + ' creada (simulada: las tablas nuevas se guardan en la base actual).'); }
    if (es(c, 'DROP') && es(b, 'DATABASE')) { const n = nombre(T[T.length - 1]); if (!S.bases.some(x => igual(x, n))) throw falla('La base de datos ' + n + ' no existe.'); if (igual(n, BASE)) throw falla('No puedes borrar la base del laboratorio.'); S.bases = S.bases.filter(x => !igual(x, n)); return; }
    if (es(c, 'GRANT', 'DENY', 'REVOKE') || (es(c, 'CREATE', 'ALTER', 'DROP') && es(b, 'LOGIN', 'USER', 'ROLE'))) return seguridad(X, T);
    if (es(c, 'DROP') && es(b, 'PROC', 'PROCEDURE')) { const si = es(T[2], 'IF'), n = nombre(T[T.length - 1]), k = busca(S.procs, n); if (!k && !si) throw falla('El procedimiento ' + n + ' no existe.'); if (k) delete S.procs[k]; return; }
    if (es(c, 'MERGE')) throw falla('MERGE no se puede ejecutar aquí porque SQLite no lo tiene. Está explicado en la lección MERGE, idempotencia y CDC.');
    if (es(c, 'CREATE') && es(b, 'FUNCTION', 'TRIGGER')) throw falla('CREATE ' + b.u + ' de T-SQL no está cubierto. Para triggers usa la lección Triggers en modo SQLite.');
    revisarPermisos(X, T);
    if (es(c, 'BEGIN')) return void lanzar(X, 'BEGIN'); if (es(c, 'COMMIT', 'ROLLBACK')) return void lanzar(X, c.u);
    declaradas(X, T);
    if (es(c, 'CREATE') && es(b, 'TABLE')) return crearTabla(X, T);
    if (es(c, 'ALTER') && es(b, 'TABLE')) return alterar(X, T);
    if (es(c, 'ALTER') && es(b, 'VIEW') || es(c, 'CREATE') && es(b, 'OR')) { const R = es(b, 'OR') ? T.slice(3) : T.slice(1), n = nombre(es(R[1], 'DBO') ? R[3] : R[1]); lanzar(X, 'DROP VIEW IF EXISTS "' + n + '"'); return void lanzar(X, 'CREATE ' + unir(traducir(R))); }
    if (es(c, 'CREATE')) T = T.filter(t => !es(t, 'CLUSTERED', 'NONCLUSTERED'));
    if (es(c, 'TRUNCATE')) { lanzar(X, 'DELETE FROM ' + unir(traducir(T.slice(2)))); return; }
    if (es(c, 'DROP') && T.some(t => op(t, ','))) { const L = comas(T.slice(2)); return L.forEach(x => sentencia(X, [c, b].concat(x))); }
    if (es(c, 'UPDATE', 'DELETE') && es(b, 'TOP')) throw falla(c.u + ' TOP no está cubierto en este laboratorio.');
    if (es(c, 'DELETE') && !es(b, 'FROM')) T = [c, { t: 'id', v: 'FROM', u: 'FROM' }].concat(T.slice(1));
    if (es(c, 'INSERT')) {
      if (!es(b, 'INTO')) T = [c, { t: 'id', v: 'INTO', u: 'INTO' }].concat(T.slice(1));
      const k = es(T[2], 'DBO') ? 4 : 2, col = S.ident[nombre(T[k]).toLowerCase()];
      if (col && op(T[k + 1], '(') && T.slice(k + 2, cierre(T, k + 1)).some(t => igual(nombre(t), col))) throw falla('No puedes insertar un valor en ' + col + ' porque es IDENTITY: SQL Server lo genera solo. Quita esa columna del INSERT.');
      if (col && es(T[k + 1], 'VALUES')) { const cs = db.exec('PRAGMA table_info("' + nombre(T[k]) + '")')[0].values.map(r => r[1]).filter(x => x !== col); T = T.slice(0, k + 1).concat(tokens('(' + cs.join(', ') + ')'), T.slice(k + 1)); }
    }
    /* SELECT @a = ..., SELECT ... INTO nueva */
    if (es(c, 'SELECT')) {
      let d = 0, into = -1, from = T.length; T.forEach((t, i) => { if (op(t, '(')) d++; if (op(t, ')')) d--; if (!d && es(t, 'INTO')) into = i; if (!d && es(t, 'FROM') && from === T.length) from = i; });
      if (into > 0) { const n = T[into + 1]; if (S.como && !X.interno) throw falla('El usuario ' + S.como + ' no tiene permiso para crear tablas.'); lanzar(X, 'CREATE TABLE ' + n.v + ' AS ' + unir(traducir(T.slice(0, into).concat(T.slice(into + 2))))); return aviso(X, 'Tabla ' + nombre(n) + ' creada con el resultado.'); }
      const items = comas(T.slice(1, from));
      if (items[0] && items[0][0] && items[0][0].t === 'var' && op(items[0][1], '=')) { const q = []; items.forEach((x, i) => { if (i) q.push({ t: 'op', v: ',' }); q.push(...x.slice(2)); }); const r = lanzar(X, unir(traducir([c].concat(q, T.slice(from))))); const f = r.values[r.values.length - 1]; if (f) items.forEach((x, i) => { X.vars[x[0].v].v = ajustar(X.vars[x[0].v], f[i]); }); return; }
    }
    const r = lanzar(X, unir(traducir(T)));
    if (r) X.res.push(r); else if (es(c, 'INSERT', 'UPDATE', 'DELETE', 'WITH')) aviso(X, db.getRowsModified().toLocaleString('es-DO') + ' fila(s) afectada(s).');
  }

  /* ---------- 7. Tablas ---------- */
  function definicion(X, d, tabla) {
    let L = d.filter(t => !es(t, 'CLUSTERED', 'NONCLUSTERED')); const col = nombre(L[0]);
    const q = L.findIndex(t => es(t, 'DEFAULT'));          // DEFAULT GETDATE(), DEFAULT (1)...: se calcula y queda fijo
    if (q > 0 && (op(L[q + 1], '(') || op(L[q + 2], '('))) { const a = op(L[q + 1], '(') ? q + 1 : q + 2, c = cierre(L, a), v = valor(X, L.slice(q + 1, c + 1)); L = L.slice(0, q + 1).concat(tokens(v === null ? 'NULL' : typeof v === 'number' ? String(v) : lit(v)), L.slice(c + 1)); }
    if (es(L[0], 'CONSTRAINT', 'PRIMARY', 'FOREIGN', 'UNIQUE', 'CHECK')) return unir(traducir(L));
    if (!L[1]) throw falla('A la columna ' + col + ' le falta el tipo de dato: INT, NVARCHAR(100), DATE, DECIMAL(10,2)...');
    const k = L.findIndex(t => es(t, 'IDENTITY'));
    if (k > 0) {
      if (op(L[k + 1], '(') && L.slice(k + 2, cierre(L, k + 1)).map(t => t.v).join('') !== '1,1') throw falla('Este laboratorio solo cubre IDENTITY(1,1): empieza en 1 y sube de 1 en 1.');
      if (!L.some(t => es(t, 'PRIMARY'))) throw falla('Aquí IDENTITY necesita ir junto a PRIMARY KEY en la misma columna: id INT IDENTITY(1,1) PRIMARY KEY.');
      estado(X.db).ident[tabla.toLowerCase()] = col; return L[0].v + ' INTEGER PRIMARY KEY AUTOINCREMENT';
    }
    L = L.filter((t, i) => !(es(t, 'FOREIGN') && es(L[i + 2], 'REFERENCES')) && !(es(t, 'KEY') && es(L[i - 1], 'FOREIGN')));
    if (op(L[2], '(') && es(L[3], 'MAX')) L.splice(2, 3);
    const s = unir([L[0].v, L[1].v].concat(traducir(L.slice(2)))); return /PRIMARY KEY/i.test(s) && !/NOT NULL/i.test(s) ? s + ' NOT NULL' : s;
  }
  function crearTabla(X, T) {
    const a = T.findIndex(t => op(t, '(')); if (a < 0) throw falla('CREATE TABLE necesita sus columnas entre paréntesis.'); if (es(T[2], 'IF')) throw falla('CREATE TABLE IF NOT EXISTS no existe en SQL Server. Usa IF OBJECT_ID(...) o borra antes con DROP TABLE IF EXISTS.');
    const n = nombre(T[a - 1]); let D = comas(T.slice(a + 1, cierre(T, a))).filter(d => d.length);
    const ide = D.find(d => d.some(t => es(t, 'IDENTITY')));          // PRIMARY KEY (id) escrita aparte
    if (ide && !ide.some(t => es(t, 'PRIMARY'))) { const pk = D.find(d => es(d[0], 'CONSTRAINT', 'PRIMARY') && d.some(t => es(t, 'PRIMARY'))), c = pk && pk.filter(t => t.t === 'id' && !es(t, 'ASC')); if (pk && igual(nombre(c[c.length - 1]), nombre(ide[0])) && !pk.some(t => op(t, ','))) { D = D.filter(d => d !== pk); ide.push(...tokens('PRIMARY KEY')); } }
    lanzar(X, 'CREATE TABLE ' + T[a - 1].v + ' (' + D.map(d => definicion(X, d, n)).join(', ') + ')'); aviso(X, 'Tabla ' + n + ' creada.');
  }
  /* SQLite no cambia columnas ni restricciones: se rehace la tabla y se copian los datos */
  function rehacer(X, tabla, cambio) {
    const db = X.db, r = db.exec("SELECT sql, name FROM sqlite_master WHERE type = 'table' AND name = " + lit(tabla) + ' COLLATE NOCASE'); if (!r.length) throw falla('La tabla ' + tabla + ' no existe.');
    const T = tokens(r[0].values[0][0]), real = r[0].values[0][1], a = T.findIndex(t => op(t, '(')), defs = cambio(comas(T.slice(a + 1, cierre(T, a))).map(d => ({ n: nombre(d[0]), s: unir(d.map(t => t.v)) })));
    db.exec('PRAGMA foreign_keys = OFF; PRAGMA legacy_alter_table = ON; SAVEPOINT rehacer');
    try {
      db.exec('CREATE TABLE "__nueva" (' + defs.join(', ') + '); INSERT INTO "__nueva" SELECT * FROM "' + real + '"; DROP TABLE "' + real + '"; ALTER TABLE "__nueva" RENAME TO "' + real + '"');
      if (db.exec('PRAGMA foreign_key_check("' + real + '")').length) throw falla('No se puede crear la llave foránea: hay filas que apuntan a un registro que no existe.');
      db.exec('RELEASE rehacer');
    } catch (e) { db.exec('ROLLBACK TO rehacer; RELEASE rehacer'); throw e; } finally { db.exec('PRAGMA foreign_keys = ON; PRAGMA legacy_alter_table = OFF'); }
  }
  function alterar(X, T) {
    const k = es(T[2], 'DBO') ? 4 : 2, tabla = nombre(T[k]), a = T[k + 1], R = T.slice(k + 2);
    if (es(a, 'ADD')) {
      if (es(R[0], 'COLUMN')) throw falla('En SQL Server se escribe ADD sin la palabra COLUMN: ALTER TABLE ' + tabla + ' ADD nombre tipo.');
      return comas(R).forEach(d => {
        if (es(d[0], 'CONSTRAINT', 'CHECK', 'FOREIGN', 'UNIQUE', 'PRIMARY')) {
          const q = d.findIndex(t => es(t, 'DEFAULT')); if (q > 0) { const f = d.findIndex(t => es(t, 'FOR')), col = nombre(d[f + 1]); return rehacer(X, tabla, D => D.map(x => igual(x.n, col) ? x.s + ' DEFAULT ' + unir(traducir(d.slice(q + 1, f))) : x.s)); }
          return rehacer(X, tabla, D => D.map(x => x.s).concat(unir(traducir(d))));
        }
        lanzar(X, 'ALTER TABLE "' + tabla + '" ADD COLUMN ' + definicion(X, d, tabla));
      });
    }
    if (es(a, 'ALTER') && es(R[0], 'COLUMN')) { const col = nombre(R[1]); let hubo = false; rehacer(X, tabla, D => D.map(x => { if (!igual(x.n, col)) return x.s; hubo = true; const m = /( PRIMARY KEY.*| REFERENCES.*| DEFAULT.*| CHECK.*)$/i.exec(x.s); return definicion(X, R.slice(1).filter((t, i, L) => !(es(t, 'NULL') && !es(L[i - 1], 'NOT'))), tabla) + (m ? m[1].replace(/ NOT NULL/i, '') : ''); }).concat(hubo ? [] : (() => { throw falla('La columna ' + col + ' no existe en ' + tabla + '.'); })())); return; }
    if (es(a, 'DROP') && es(R[0], 'COLUMN')) return R.slice(1).filter(t => t.t === 'id').forEach(t => lanzar(X, 'ALTER TABLE "' + tabla + '" DROP COLUMN ' + t.v));
    if (es(a, 'DROP') && es(R[0], 'CONSTRAINT')) { const n = nombre(R[1]); let hubo = false; rehacer(X, tabla, D => D.filter(x => { const y = new RegExp('^CONSTRAINT "?' + n + '"?\\b', 'i').test(x.s); hubo = hubo || y; return !y; }).map(x => x.s)); if (!hubo) throw falla('No existe la restricción ' + n + '.'); return; }
    throw falla('Con ALTER TABLE puedes usar ADD, ALTER COLUMN, DROP COLUMN, ADD CONSTRAINT o DROP CONSTRAINT.');
  }

  /* ---------- 8. Procedimientos ---------- */
  function crearProc(X, T, src) {
    const S = estado(X.db), alter = es(T[0], 'ALTER'), o = es(T[1], 'OR'); let k = o ? 4 : 2; if (es(T[k], 'DBO')) k += 2; if (!T[k]) throw falla('Falta el nombre del procedimiento.'); const n = nombre(T[k]), ya = busca(S.procs, n);
    if (S.como) throw falla('El usuario ' + S.como + ' no tiene permiso para crear procedimientos.');
    if (ya && !alter && !o) throw falla('Ya existe un procedimiento llamado ' + n + '. Usa CREATE OR ALTER PROCEDURE para reemplazarlo.'); if (!ya && alter) throw falla('El procedimiento ' + n + ' no existe: primero créalo con CREATE PROCEDURE.');
    let d = 0, as = -1; for (let i = k + 1; i < T.length; i++) { if (op(T[i], '(')) d++; if (op(T[i], ')')) d--; if (es(T[i], 'AS') && d === 0) { as = i; break; } if (es(T[i], 'AS') && d === 1 && op(T[k + 1], '(')) continue; }
    if (as < 0) throw falla('Falta AS entre los parámetros y las instrucciones del procedimiento.');
    let P = T.slice(k + 1, as); if (op(P[0], '(')) P = P.slice(1, -1);
    const params = P.length ? comas(P).map(p => { if (!p[0] || p[0].t !== 'var') throw falla('El nombre de un parámetro empieza con @: @ciudad NVARCHAR(50).'); if (!p[1]) throw falla('Al parámetro ' + p[0].v + ' le falta el tipo de dato.'); const q = p.findIndex(t => op(t, '=')), fin = p.filter(t => !es(t, 'OUTPUT', 'OUT')); return Object.assign(tipoDe(fin.slice(1, q < 0 ? undefined : q)), { n: p[0].v, def: q < 0 ? null : fin.slice(q + 1), sale: fin.length !== p.length }); }) : [];
    const cuerpo = T.slice(as + 1); if (!cuerpo.length) throw falla('El procedimiento está vacío: escribe las instrucciones después de AS.');
    if (ya) delete S.procs[ya]; S.procs[n] = { params, L: analizar(cuerpo), src: src.slice(T[0].a, T[T.length - 1].b) }; aviso(X, 'Procedimiento ' + n + (ya ? ' actualizado.' : ' creado. Ejecútalo con EXEC ' + n + '.'));
  }
  function ejecutarProc(X, T) {
    const S = estado(X.db); if (es(T[0], 'DBO') && op(T[1], '.')) T = T.slice(2); const n = nombre(T[0]), A = T.length > 1 ? comas(T.slice(1)) : [];
    if (igual(n, 'sp_rename')) { const [de, a, q] = A.map(x => texto(x[0])); if (q && /^column$/i.test(q)) { const p = de.replace(/^dbo\./i, '').split('.'); lanzar(X, 'ALTER TABLE "' + p[0] + '" RENAME COLUMN "' + p[1] + '" TO "' + a + '"'); } else lanzar(X, 'ALTER TABLE "' + de.replace(/^dbo\./i, '') + '" RENAME TO "' + a + '"'); return; }
    if (igual(n, 'sp_help') && A[0]) { const t = A[0][0].t === 'str' ? texto(A[0][0]) : nombre(A[0][0]); X.res.push(lanzar(X, unir(traducir(tokens('SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH AS largo, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = ' + lit(t.replace(/^dbo\./i, '')) + ' ORDER BY ORDINAL_POSITION'))))); return; }
    const k = busca(S.procs, n); if (!k) throw falla('No se encontró el procedimiento ' + n + '. Si lo acabas de escribir en el mismo script, separa la creación y el EXEC con una línea que diga GO.');
    exigir(X, 'EXECUTE', k);
    const P = S.procs[k], vars = {}, salidas = []; P.params.forEach(p => { vars[p.n] = { tipo: p.tipo, e: p.e, v: undefined }; });
    A.forEach((a, i) => {
      const nom = a[0].t === 'var' && op(a[1], '='), p = nom ? P.params.find(x => x.n === a[0].v) : P.params[i]; if (!p) throw falla(nom ? 'El procedimiento ' + k + ' no tiene un parámetro llamado ' + a[0].v + '.' : 'El procedimiento ' + k + ' recibe ' + P.params.length + ' parámetro(s) y le pasaste ' + A.length + '.');
      let v = nom ? a.slice(2) : a; if (es(v[v.length - 1], 'OUTPUT', 'OUT')) { v = v.slice(0, -1); salidas.push([p.n, v[0].v]); } vars[p.n].v = es(v[0], 'NULL', 'DEFAULT') ? null : ajustar(p, valor(X, v));
    });
    P.params.forEach(p => { if (vars[p.n].v === undefined) { if (p.def) vars[p.n].v = es(p.def[0], 'NULL') ? null : ajustar(p, valor(X, p.def)); else if (p.sale) vars[p.n].v = null; else throw falla('El procedimiento ' + k + ' espera el parámetro ' + p.n + ' y no se lo pasaste.'); } });
    if ((X.nivel || 0) > 30) throw falla('Demasiados procedimientos anidados (máximo 32 en SQL Server).');
    const Y = { db: X.db, res: X.res, msgs: X.msgs, vars, interno: true, nivel: (X.nivel || 0) + 1 };
    try { correr(Y, P.L); } catch (e) { if (!(e instanceof Regreso)) throw e; }
    salidas.forEach(s => { X.vars[s[1]].v = vars[s[0]].v; });
  }

  /* ---------- 9. Seguridad ---------- */
  function seguridad(X, T) {
    const S = estado(X.db), c = T[0], b = T[1]; if (S.como) throw falla('El usuario ' + S.como + ' no puede administrar permisos. Usa REVERT primero.');
    const principal = n => busca(S.users, n) || busca(S.roles, n) || FIJOS.find(f => igual(f, n));
    if (es(b, 'LOGIN')) {
      const n = nombre(T[2]), ya = busca(S.logins, n);
      if (es(c, 'DROP')) { if (!ya) throw falla('El login ' + n + ' no existe.'); delete S.logins[ya]; return aviso(X, 'Login ' + n + ' eliminado. Si tenía un usuario en la base, ese usuario quedó huérfano.'); }
      if (es(c, 'ALTER')) { if (!ya) throw falla('El login ' + n + ' no existe.'); if (es(T[3], 'DISABLE', 'ENABLE')) S.logins[ya] = es(T[3], 'ENABLE'); return; }
      if (ya) throw falla('El login ' + n + ' ya existe.'); const p = T.find(t => t.t === 'str'); if (!es(T[3], 'WITH') || !es(T[4], 'PASSWORD') || !p) throw falla("Falta la contraseña: CREATE LOGIN " + n + " WITH PASSWORD = '...';");
      const w = texto(p), g = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(w)).length; if (w.length < 8 || g < 3) throw falla('La contraseña no cumple la política: mínimo 8 caracteres y 3 de estos 4 tipos: minúsculas, mayúsculas, números y símbolos.');
      S.logins[n] = true; return aviso(X, 'Login ' + n + ' creado: ya puede entrar al servidor, pero todavía no a la base de datos.');
    }
    if (es(b, 'USER')) {
      const si = es(T[2], 'IF'), n = nombre(T[si ? 4 : 2]), ya = busca(S.users, n);
      if (es(c, 'DROP')) { if (!ya) { if (si) return; throw falla('El usuario ' + n + ' no existe.'); } delete S.users[ya]; S.miembros = S.miembros.filter(m => !igual(m[1], n)); S.permisos = S.permisos.filter(p => !igual(p.a, n)); return aviso(X, 'Usuario ' + n + ' eliminado de la base.'); }
      if (principal(n)) throw falla('Ya existe un usuario o rol llamado ' + n + '.'); let l = null;
      if (es(T[3], 'FOR', 'FROM') && es(T[4], 'LOGIN')) { l = busca(S.logins, nombre(T[5])); if (!l) throw falla('El login ' + nombre(T[5]) + ' no existe. Primero se crea el login y después el usuario.'); const otro = Object.keys(S.users).find(u => S.users[u].login === l); if (otro) throw falla('El login ' + l + ' ya está asociado al usuario ' + otro + '.'); }
      else if (!(es(T[3], 'WITHOUT') && es(T[4], 'LOGIN'))) throw falla('Indica a qué login pertenece: CREATE USER ' + n + ' FOR LOGIN nombre_login;');
      S.users[n] = { login: l }; return aviso(X, 'Usuario ' + n + ' creado: ya puede entrar a la base, pero todavía no puede leer ninguna tabla.');
    }
    if (es(b, 'ROLE')) {
      const n = nombre(T[2]), ya = busca(S.roles, n) || FIJOS.find(f => igual(f, n));
      if (es(c, 'CREATE')) { if (principal(n)) throw falla('Ya existe un usuario o rol llamado ' + n + '.'); S.roles[n] = true; return aviso(X, 'Rol ' + n + ' creado.'); }
      if (!ya) throw falla('El rol ' + n + ' no existe.');
      if (es(c, 'DROP')) { if (S.miembros.some(m => igual(m[0], n))) throw falla('El rol ' + n + ' todavía tiene miembros. Sácalos con ALTER ROLE ' + n + ' DROP MEMBER.'); delete S.roles[ya]; S.permisos = S.permisos.filter(p => !igual(p.a, n)); return; }
      if (!es(T[3], 'ADD', 'DROP') || !es(T[4], 'MEMBER') || !T[5]) throw falla('Se escribe ALTER ROLE rol ADD MEMBER usuario; o DROP MEMBER.');
      const u = principal(nombre(T[5])); if (!u) throw falla('El usuario ' + nombre(T[5]) + ' no existe en esta base.'); S.miembros = S.miembros.filter(m => !(igual(m[0], ya) && igual(m[1], u))); if (es(T[3], 'ADD')) S.miembros.push([ya, u]);
      return aviso(X, u + (es(T[3], 'ADD') ? ' ahora es miembro de ' : ' ya no es miembro de ') + ya + '.');
    }
    const on = T.findIndex(t => es(t, 'ON')), a = T.findIndex((t, i) => i > on && es(t, 'TO', 'FROM')); if (on < 0 || a < 0) throw falla('Se escribe ' + c.u + ' permiso ON tabla ' + (es(c, 'REVOKE') ? 'FROM' : 'TO') + ' usuario;');
    if (!es(c, 'REVOKE') && es(T[a], 'FROM')) throw falla(c.u + ' usa TO, no FROM: ' + c.u + ' SELECT ON tabla TO usuario;');
    const O = T.slice(on + 1, a); let ob;
    if (es(O[0], 'SCHEMA')) { if (!es(O[2], 'DBO')) throw falla('En este laboratorio solo existe el esquema dbo: ON SCHEMA::dbo.'); ob = '*'; }
    else { const n = nombre(O[O.length - 1]); ob = (objetos(X.db).map(r => r[0]).concat(Object.keys(S.procs))).find(x => igual(x, n)); if (!ob) throw falla('No existe el objeto ' + n + ', o lo escribiste diferente.'); }
    const OK = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'EXECUTE', 'CONTROL', 'REFERENCES', 'ALTER'], ps = comas(T.slice(1, on)).map(p => es(p[0], 'EXEC') ? 'EXECUTE' : p[0].u); ps.forEach(p => { if (OK.indexOf(p) < 0) throw falla('El permiso ' + p + ' no existe. Los más usados: SELECT, INSERT, UPDATE, DELETE y EXECUTE.'); });
    comas(T.slice(a + 1).filter(t => !es(t, 'WITH', 'GRANT', 'OPTION'))).forEach(q => { const u = principal(nombre(q[0])); if (!u) throw falla('No existe el usuario o rol ' + nombre(q[0]) + '.'); ps.forEach(p => { S.permisos = S.permisos.filter(x => !(igual(x.a, u) && x.p === p && x.o === ob)); if (!es(c, 'REVOKE')) S.permisos.push({ e: c.u, p, o: ob, a: u }); }); aviso(X, ({ GRANT: 'Permiso concedido a ', DENY: 'Permiso denegado a ', REVOKE: 'Permiso retirado a ' })[c.u] + u + ': ' + ps.join(', ') + ' en ' + (ob === '*' ? 'todo el esquema dbo' : ob) + '.'); });
  }

  /* ---------- 10. Entrada principal ---------- */
  function amable(m) {
    m = String(m); let x;
    if ((x = /no such table: (\S+)/.exec(m))) return 'El nombre de objeto ' + x[1] + ' no existe. Revisa el panel Tablas.';
    if ((x = /no such column: (\S+)/.exec(m))) return 'El nombre de columna ' + x[1] + ' no es válido. Revisa el panel Tablas y los alias.';
    if ((x = /no such function: (\S+)/.exec(m))) return 'La función ' + x[1] + ' no existe en este laboratorio.';
    if ((x = /NOT NULL constraint failed: (\S+)/.exec(m))) return 'No se puede guardar NULL en ' + x[1].replace('__nueva.', '') + ': la columna es NOT NULL.';
    if (/FOREIGN KEY constraint/.test(m)) return 'La operación rompe una llave foránea: el registro relacionado no existe o todavía tiene filas hijas.';
    if ((x = /CHECK constraint failed: (.*)/.exec(m))) return 'El dato no cumple la restricción CHECK ' + x[1] + '.';
    if ((x = /UNIQUE constraint failed: (.*)/.exec(m))) return 'Valor repetido en ' + x[1] + ': la llave no permite duplicados.';
    if ((x = /near "([^"]*)"/.exec(m))) return 'Sintaxis incorrecta cerca de ' + x[1] + '.';
    if (/incomplete input/.test(m)) return 'La instrucción está incompleta.';
    return m;
  }
  /* Ejecuta un script completo. Devuelve { res: [resultados], msgs: [mensajes] } */
  function ejecutar(db, src) {
    estado(db); const X0 = { db, res: [], msgs: [] };
    if (/\b___\b|___/.test(String(src).replace(/--[^\n]*/g, ''))) throw falla('Todavía quedan espacios ___ por completar.');
    try {
      const todo = String(src).split('\n'); let lote = []; const lotes = [];
      todo.concat('GO').forEach(l => { if (/^\s*GO\s*;?\s*(--.*)?$/i.test(l)) { lotes.push(lote.join('\n')); lote = []; } else lote.push(l); });
      lotes.forEach(s => {
        const T = tokens(s); if (!T.length) return; const X = { db, res: X0.res, msgs: X0.msgs, vars: {} };
        const mod = i => es(T[i], 'CREATE', 'ALTER') && (es(T[i + 1], 'PROC', 'PROCEDURE', 'VIEW') || (es(T[i + 1], 'OR') && es(T[i + 3], 'PROC', 'PROCEDURE', 'VIEW')));
        for (let i = 1; i < T.length; i++) if (mod(i) && !es(T[i - 1], 'OR')) { const v = es(T[i + 1], 'VIEW') || es(T[i + 3], 'VIEW'); throw falla((v ? 'CREATE VIEW' : 'CREATE PROCEDURE') + ' debe ser la primera instrucción de su lote. Pon una línea que diga GO antes de crearlo.'); }
        if (mod(0) && !es(T[1], 'VIEW') && !es(T[3], 'VIEW')) return crearProc(X, T.slice(0, op(T[T.length - 1], ';') ? -1 : undefined), s);
        if (mod(0) && T.some((t, i) => op(t, ';') && i < T.length - 1)) throw falla('Después de CREATE VIEW no puede ir otra instrucción en el mismo lote. Sepáralas con una línea que diga GO.');
        try { correr(X, analizar(T)); } catch (e) { if (!(e instanceof Regreso)) throw e; }
      });
      return X0;
    } catch (e) { const f = falla(e.tsql ? e.message : amable(e.message)); f.msgs = X0.msgs; f.res = X0.res; throw f; }
  }

  /* ---------- 11. Verificar retos de T-SQL ----------
     expected: compara el resultado.  solution: aplica la solución en otra copia y compara con
     pruebas  [script, mensaje si no coincide]  y  permisos [usuario, permiso, objeto]. */
  const norma = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v);
  function probar(db, s) { let r; try { r = ejecutar(db, s); } catch (e) { try { db.exec('ROLLBACK'); } catch (x) {} return { error: e.message }; } const u = r.res[r.res.length - 1]; return { n: u ? u.values.length : 0, f: JSON.stringify(u ? u.values.map(x => x.map(norma)) : []) }; }
  function verificar(user, ref, reto, sql) {
    const mal = msg => ({ ok: false, msg }); let r;
    const limpio = String(sql).replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    try { r = ejecutar(user, sql); } catch (e) { return mal('Error de T-SQL: ' + e.message); }
    for (const x of reto.exige || []) if (!x[0].test(limpio)) return mal(x[1]);
    if (reto.expected) {
      const a = r.res[r.res.length - 1], q = ejecutar(ref, reto.expected).res, b = q[q.length - 1];
      if (!a) return mal('Tu script no devolvió filas. Escribe un SELECT como respuesta.');
      if (a.columns.length !== b.columns.length) return mal('Tu resultado tiene ' + a.columns.length + ' columna(s) y se esperaban ' + b.columns.length + '. Revisa qué columnas pide el enunciado y en qué orden.');
      if (a.values.length !== b.values.length) return mal('Tu resultado tiene ' + a.values.length.toLocaleString('es-DO') + ' fila(s) y se esperaban ' + b.values.length.toLocaleString('es-DO') + '. Revisa los filtros y los JOIN.');
      const A = a.values.map(x => JSON.stringify(x.map(norma))), B = b.values.map(x => JSON.stringify(x.map(norma))); if (!reto.ordered) { A.sort(); B.sort(); }
      if (A.some((x, i) => x !== B[i])) return mal('La cantidad de filas coincide, pero los valores no. Revisa las columnas, los cálculos' + (reto.ordered ? ' y el orden' : '') + '.');
      return { ok: true, msg: 'Correcto. Tu resultado coincide con el esperado (' + a.values.length.toLocaleString('es-DO') + ' fila(s)).' };
    }
    ejecutar(ref, reto.solution); estado(user).como = null; estado(ref).como = null;
    for (const p of reto.permisos || []) if (!busca(estado(user).users, p[0])) return mal('No existe el usuario ' + p[0] + ' en la base.');
    for (const p of reto.permisos || []) { const a = puede(user, p[0], p[1], p[2]), b = puede(ref, p[0], p[1], p[2]); if (a !== b) return mal(p[0] + (b ? ' debería poder hacer ' : ' no debería poder hacer ') + p[1] + ' en ' + p[2] + ', y ahora mismo ' + (a ? 'sí puede.' : 'no puede.')); }
    for (const p of reto.pruebas || []) { const a = probar(user, p[0]), b = probar(ref, p[0]); if (!!a.error !== !!b.error || a.f !== b.f) return mal(p[1] + (a.error ? ' Al probarlo salió: ' + a.error : '')); }
    return { ok: true, msg: reto.bien || 'Correcto. Probé tu solución con varios casos y se comporta como debe.' };
  }

  root.LABTSQL = { ejecutar, verificar, puede, estado, HOY };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LABTSQL;
})(typeof window !== 'undefined' ? window : globalThis);
