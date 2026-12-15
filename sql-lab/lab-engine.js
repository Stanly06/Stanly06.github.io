/* Motor de verificación del Laboratorio de SQL (navegador y Node). */
(function (root) {
  'use strict';
  const LAB = root.LAB || (typeof require !== 'undefined' ? require('./lab-data.js') : null);

  function makeDb(SQL, key) {
    const db = new SQL.Database();
    db.run('PRAGMA foreign_keys = ON;');
    db.exec(LAB.dbs[key].seed());
    return db;
  }
  function norm(v) {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'number') return String(Math.round(v * 100) / 100);
    return String(v);
  }
  function lastResult(res) {
    for (let i = res.length - 1; i >= 0; i--) if (res[i].columns && res[i].columns.length) return res[i];
    return null;
  }
  function verify(SQL, key, q, userSql) {
    const user = makeDb(SQL, key);
    const ref = makeDb(SQL, key);
    try {
      let res;
      try { res = user.exec(userSql); } catch (e) { return { ok: false, msg: 'Error de SQL: ' + e.message }; }
      if (q.expected) {
        const er = lastResult(ref.exec(q.expected));
        const ur = lastResult(res);
        if (!ur) return { ok: false, msg: 'Tu script no devolvió filas. Escribe un SELECT como respuesta.' };
        if (ur.columns.length !== er.columns.length) return { ok: false, msg: 'Tu resultado tiene ' + ur.columns.length + ' columna(s) y se esperaban ' + er.columns.length + '.' };
        const a = ur.values.map(r => JSON.stringify(r.map(norm)));
        const b = er.values.map(r => JSON.stringify(r.map(norm)));
        if (a.length !== b.length) return { ok: false, msg: 'Tu resultado tiene ' + a.length + ' fila(s) y se esperaban ' + b.length + '. Revisa los filtros y los JOIN.' };
        if (!q.ordered) { a.sort(); b.sort(); }
        for (let i = 0; i < a.length; i++) {
          if (a[i] !== b[i]) return { ok: false, msg: 'La cantidad de filas coincide, pero los valores no. Revisa las columnas, el redondeo' + (q.ordered ? ' y el orden' : '') + '.' };
        }
        return { ok: true, msg: 'Correcto. Tu resultado coincide con el esperado (' + a.length + ' fila(s)).' };
      }
      return q.check(user, ref, userSql);
    } finally {
      user.close();
      ref.close();
    }
  }
  root.LABENGINE = { makeDb: makeDb, verify: verify, lastResult: lastResult };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LABENGINE;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
