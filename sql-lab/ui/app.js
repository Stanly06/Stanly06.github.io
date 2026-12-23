/* ============================================================
   ui/app.js — Interfaz del Laboratorio de SQL
   Tres vistas: Aprender (ruta de lecciones), Practicar (retos que
   se verifican solos) y Libre (consultas sin reto).
   Extras: explicación línea por línea, glosario con definiciones
   al pasar el mouse, equivalencias entre motores y guía rápida.
   ============================================================ */
(function () {
  'use strict';
  var LAB = window.LAB, ENG = window.LABENGINE, XP = window.LABEXPLICAR, GLOS = LAB.glosario || {};
  var TS = window.LABTSQL, dial = 'sqlite';   // dialecto del editor: 'sqlite' o 'tsql' (SQL Server)
  var STORE = 'sf-sqllab-v3';
  var COLORS = { mlb: '#FF4D8D', super: '#FFB547', ecom: '#B79CFF', clinica: '#3DDC97', banco: '#19D3C5', rrhh: '#7FB2FF', acero: '#FF8A4C' };
  var TOUR_KEY = 'sf-sqllab-tour';
  var root = document.documentElement;
  var st = { solved: {}, drafts: {}, read: {}, db: 'super', topic: 'all', level: 'all', q: null, lesson: 'intro', view: 'learn', lang: 'es' };
  try { var old = JSON.parse(localStorage.getItem('sf-sqllab-v2') || 'null'); if (old && old.solved) st.solved = old.solved; } catch (e) {}
  try { Object.assign(st, JSON.parse(localStorage.getItem(STORE) || '{}') || {}); } catch (e) {}
  window.LABPROG.preparar(st);          // agrega quiz y métricas sin tocar el progreso anterior
  var PG = window.LABPROG, COMP = LAB.comprobacion || {};
  if (!LAB.dbs[st.db]) st.db = 'super';
  if (!LAB.lessons[st.lesson] && st.lesson !== 'glosario' && st.lesson !== 'progreso') st.lesson = 'intro';
  function save() { try { localStorage.setItem(STORE, JSON.stringify({ solved: st.solved, drafts: st.drafts, read: st.read, db: st.db, topic: st.topic, level: st.level, q: st.q, lesson: st.lesson, view: st.view, lang: st.lang, quiz: st.quiz, met: st.met })); } catch (e) {} }
  var SQL = null, db = null, libre = {}, shown = {}, timer = null, tLeft = 0;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function L(es, en) { var s = el('span'); var a = el('span', '', es); a.setAttribute('data-l', 'es'); var b = el('span', '', en); b.setAttribute('data-l', 'en'); s.appendChild(a); s.appendChild(b); return s; }
  function btn(cls, es, en, fn) { var b = el('button', 'btn ' + (cls || '')); b.type = 'button'; b.appendChild(L(es, en || es)); if (fn) b.addEventListener('click', fn); return b; }
  function track(name, p) { try { if (typeof window.gtag === 'function') window.gtag('event', name, p || {}); } catch (e) {} }
  var TOP = {}; LAB.topics.forEach(function (t) { TOP[t[0]] = t; });
  var LV = { 'Básico': ['l1', 'Básico', 'Basic'], 'Intermedio': ['l2', 'Intermedio', 'Intermediate'], 'Avanzado': ['l3', 'Avanzado', 'Advanced'] };

  /* idioma */
  function setLang(l) { st.lang = l; root.setAttribute('data-lang', l); root.lang = l; document.querySelectorAll('[data-set-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setLang === l)); }); save(); if (SQL) renderFilters(); }
  document.querySelectorAll('[data-set-lang]').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.setLang); }); });
  setLang(st.lang || 'es');
  $('yr').textContent = new Date().getFullYear();

  var ALL = []; LAB.order.forEach(function (k) { LAB.dbs[k].preguntas.forEach(function (q) { q.db = k; ALL.push(q); }); });
  var LESSONS = []; LAB.path.forEach(function (p) { p.items.forEach(function (i) { LESSONS.push(i); }); });
  $('sRetos').textContent = ALL.length; $('sTopics').textContent = LESSONS.length;
  function doneCount(list) { return list.filter(function (q) { return st.solved[q.id]; }).length; }
  /* Progreso: leer una lección = 1 punto; cada reto resuelto = 1 punto */
  function conQuiz(id) { return !!(COMP[id] && COMP[id].q && COMP[id].q.length); }
  function puntos(items) { return PG.puntos(st, items, byTopic, conQuiz); }

  function byTopic(t) { return ALL.filter(function (q) { return q.topic === t; }); }

  /* plantillas */
  var TPL = [['Plantillas…', ''], ['SELECT con filtro', 'SELECT columna1, columna2\nFROM tabla\nWHERE condicion\nORDER BY columna1;\n'], ['JOIN', 'SELECT a.columna, b.columna\nFROM tabla_a a\nJOIN tabla_b b ON b.id = a.tabla_b_id;\n'], ['LEFT JOIN (sin coincidencia)', 'SELECT a.*\nFROM tabla_a a\nLEFT JOIN tabla_b b ON b.a_id = a.id\nWHERE b.a_id IS NULL;\n'], ['GROUP BY y HAVING', 'SELECT columna, COUNT(*) AS total\nFROM tabla\nGROUP BY columna\nHAVING COUNT(*) > 1;\n'], ['CASE', "SELECT columna,\n  CASE WHEN valor >= 100 THEN 'Alto'\n       WHEN valor >= 50 THEN 'Medio'\n       ELSE 'Bajo' END AS clase\nFROM tabla;\n"], ['CTE', 'WITH resumen AS (\n  SELECT columna, SUM(valor) AS total\n  FROM tabla\n  GROUP BY columna\n)\nSELECT * FROM resumen\nORDER BY total DESC;\n'], ['Top N por grupo', 'WITH r AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY grupo ORDER BY valor DESC) AS puesto\n  FROM tabla\n)\nSELECT * FROM r WHERE puesto <= 3;\n'], ['LAG y acumulado', 'SELECT fecha, valor,\n  LAG(valor) OVER (ORDER BY fecha) AS anterior,\n  SUM(valor) OVER (ORDER BY fecha) AS acumulado\nFROM tabla;\n'], ['CTE recursiva (calendario)', "WITH RECURSIVE cal(d) AS (\n  SELECT '2026-11-01'\n  UNION ALL\n  SELECT date(d, '+1 day') FROM cal WHERE d < '2026-11-30'\n)\nSELECT d FROM cal;\n"], ['Pivot', "SELECT grupo,\n  SUM(CASE WHEN tipo = 'A' THEN 1 ELSE 0 END) AS a,\n  SUM(CASE WHEN tipo = 'B' THEN 1 ELSE 0 END) AS b\nFROM tabla\nGROUP BY grupo;\n"], ['UPSERT', 'INSERT INTO tabla (id, valor) VALUES (1, 10)\nON CONFLICT (id) DO UPDATE SET valor = excluded.valor;\n'], ['Transacción', 'BEGIN;\n  UPDATE tabla SET columna = 1 WHERE id = 1;\nCOMMIT;  -- o ROLLBACK;\n'], ['Trigger', 'CREATE TRIGGER nombre\nAFTER UPDATE ON tabla\nBEGIN\n  INSERT INTO auditoria VALUES (NEW.id, OLD.valor, NEW.valor);\nEND;\n'], ['CREATE VIEW', 'CREATE VIEW v_nombre AS\nSELECT columna, COUNT(*) AS total\nFROM tabla\nGROUP BY columna;\n'], ['CREATE INDEX', 'CREATE INDEX idx_nombre ON tabla (columna);\n'], ['EXPLAIN QUERY PLAN', 'EXPLAIN QUERY PLAN\nSELECT * FROM tabla WHERE columna = 1;\n'],
    ['T-SQL: procedimiento', 'CREATE OR ALTER PROCEDURE usp_nombre\n  @parametro INT\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  SELECT *\n  FROM tabla\n  WHERE columna = @parametro;\nEND;\nGO\n\nEXEC usp_nombre @parametro = 1;\n', 1], ['T-SQL: usuario y permiso', "CREATE USER ana WITHOUT LOGIN;\nGRANT SELECT ON tabla TO ana;\n\nEXECUTE AS USER = 'ana';\nSELECT TOP 5 * FROM tabla;\nREVERT;\n", 1], ['T-SQL: tabla con IDENTITY', 'CREATE TABLE nombre (\n  id INT IDENTITY(1,1) PRIMARY KEY,\n  texto NVARCHAR(100) NOT NULL,\n  creado DATE DEFAULT GETDATE()\n);\n', 1]];
  TPL.forEach(function (t, i) { var o = el('option', '', t[0]); o.value = i; $('tpl').appendChild(o); });
  $('tpl').addEventListener('change', function () { var i = +this.value; this.value = '0'; if (i) { if (TPL[i][2] && st.view !== 'retos') setDial('tsql'); insertText(TPL[i][1], true); } });

  /* Dialecto del editor: en Practicar lo decide el reto; en lo demás lo elige la persona */
  function setDial(d) {
    dial = d; $('dSqlite').setAttribute('aria-pressed', String(d === 'sqlite')); $('dTsql').setAttribute('aria-pressed', String(d === 'tsql'));
    $('dSqlite').disabled = $('dTsql').disabled = st.view === 'retos'; $('engSqlite').hidden = d !== 'sqlite'; $('engTsql').hidden = d !== 'tsql';
  }
  $('dSqlite').addEventListener('click', function () { setDial('sqlite'); }); $('dTsql').addEventListener('click', function () { setDial('tsql'); });
  function porDefecto(q) { return st.drafts[q.id] || q.plantilla || ''; }

  /* resaltado de SQL */
  var KW = 'SELECT|FROM|WHERE|AND|OR|NOT|IN|IS|NULL|AS|ON|JOIN|LEFT|RIGHT|INNER|OUTER|CROSS|FULL|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|DISTINCT|ALL|UNION|INTERSECT|EXCEPT|WITH|CASE|WHEN|THEN|ELSE|END|BETWEEN|LIKE|EXISTS|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|VIEW|INDEX|DROP|ALTER|ADD|COLUMN|PRIMARY|KEY|FOREIGN|REFERENCES|UNIQUE|DEFAULT|INTEGER|TEXT|REAL|ASC|DESC|OVER|PARTITION|ROWS|RANGE|PRECEDING|FOLLOWING|CURRENT|ROW|UNBOUNDED|EXPLAIN|QUERY|PLAN|IF|RECURSIVE|BEGIN|COMMIT|ROLLBACK|TRANSACTION|PRAGMA|CAST|CONFLICT|DO|TRIGGER|AFTER|BEFORE|OF|NEW|OLD|RAISE|ABORT|TOP|PROCEDURE|PROC|EXEC|EXECUTE|DECLARE|GO|GRANT|DENY|REVOKE|TO|LOGIN|USER|ROLE|MEMBER|FOR|WITHOUT|PASSWORD|REVERT|IDENTITY|CONSTRAINT|CHECK|INT|BIT|DECIMAL|NVARCHAR|VARCHAR|USE|THROW|TRY|CATCH|PRINT|RETURN|NOCOUNT|TRUNCATE|FETCH|NEXT|ONLY';
  var FN = 'COUNT|SUM|AVG|MIN|MAX|ROUND|COALESCE|IFNULL|NULLIF|UPPER|LOWER|TRIM|LTRIM|RTRIM|SUBSTR|SUBSTRING|INSTR|REPLACE|LENGTH|ABS|STRFTIME|DATE|TIME|DATETIME|JULIANDAY|ROW_NUMBER|RANK|DENSE_RANK|NTILE|PERCENT_RANK|LAG|LEAD|FIRST_VALUE|LAST_VALUE|PRINTF|TOTAL|GROUP_CONCAT|STRING_AGG|CONCAT|GETDATE|DATEDIFF|DATEADD|DATEPART|DATENAME|EOMONTH|YEAR|MONTH|DAY|ISNULL|LEN|CHARINDEX|TRY_CAST|CONVERT|ERROR_MESSAGE';
  var RX = new RegExp("(--[^\\n]*)|('(?:[^']|'')*')|\\b(" + FN + ")(?=\\s*\\()|\\b(" + KW + ")\\b|\\b(\\d+(?:\\.\\d+)?)\\b", 'gi');
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function hi(v) {
    var out = '', last = 0;
    v.replace(RX, function (m, c, s, f, k, n, i) { out += esc(v.slice(last, i)); out += '<span class="' + (c ? 'c' : s ? 's' : f ? 'f' : k ? 'k' : 'n') + '">' + esc(m) + '</span>'; last = i + m.length; return m; });
    return out + esc(v.slice(last));
  }
  function codeBlock(cls, sql) { var p = el('pre', cls); p.innerHTML = hi(sql); return p; }
  /* Explicación línea por línea: código a la izquierda, explicación a la derecha */
  function explainBox(sql) {
    var box = el('div', 'explain'); box.appendChild(el('div', 'xh', 'Explicado línea por línea'));
    XP.explicar(sql).forEach(function (r) {
      var row = el('div', 'xrow'), code = el('pre'); code.innerHTML = hi(r.codigo); row.appendChild(code);
      var tx = el('div', 'xtext'); tx.appendChild(el('p', '', r.texto));
      r.notas.forEach(function (n) { tx.appendChild(el('p', 'xnote', '• ' + n)); });
      row.appendChild(tx); box.appendChild(row);
    });
    return box;
  }
  /* Glosario: las palabras en negrita que están en el glosario muestran su definición */
  function glossify(node) {
    node.querySelectorAll('b').forEach(function (b) {
      var k = b.textContent.trim().toLowerCase();
      if (GLOS[k]) { b.className = 'gl'; b.setAttribute('data-tip', GLOS[k]); b.tabIndex = 0; }
    });
  }

  /* editor */
  var ed = $('editor'), hl = $('hl'), gut = $('gut');
  function paint() { hl.innerHTML = hi(ed.value) + '\n'; var n = ed.value.split('\n').length, g = ''; for (var i = 1; i <= n; i++) g += i + '\n'; gut.textContent = g; sync(); }
  function sync() { hl.scrollTop = ed.scrollTop; gut.scrollTop = ed.scrollTop; }
  ed.addEventListener('input', function () { paint(); keepDraft(); });
  ed.addEventListener('scroll', sync);
  if (window.ResizeObserver) new ResizeObserver(function () { hl.style.height = ed.offsetHeight + 'px'; }).observe(ed);
  ed.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insertText('  '); } });
  function insertText(t, block) { var s = ed.selectionStart, e2 = ed.selectionEnd, v = ed.value, pre = v.slice(0, s); if (block && pre && !/\n$/.test(pre)) t = '\n' + t; ed.value = pre + t + v.slice(e2); ed.selectionStart = ed.selectionEnd = s + t.length; ed.focus(); paint(); keepDraft(); }
  function setEditor(v) { ed.value = v || ''; paint(); }

  /* bases */
  var TC = {};
  function tableCount(k) { return (window.LABDATOS[k] && window.LABDATOS[k].tablas) || 0; }
  function renderDbs() {
    var nav = $('dbs'); clear(nav);
    LAB.order.forEach(function (k) {
      var d = LAB.dbs[k], b = el('button', 'db'); b.type = 'button'; b.style.setProperty('--c', COLORS[k]); b.setAttribute('aria-pressed', String(k === st.db));
      var t = el('b'); t.appendChild(el('span', 'dot')); t.appendChild(document.createTextNode(d.nombre)); b.appendChild(t);
      var n = doneCount(d.preguntas); b.appendChild(el('small', '', n + ' / ' + d.preguntas.length + ' retos · ' + tableCount(k) + ' tablas'));
      var bar = el('span', 'bar2'), i = el('i'); i.style.width = (n * 100 / d.preguntas.length) + '%'; bar.appendChild(i); b.appendChild(bar);
      b.title = d.resumen;
      b.addEventListener('click', function () { if (k !== st.db) switchDb(k); });
      nav.appendChild(b);
    });
    $('sDone').textContent = doneCount(ALL); $('sPct').textContent = puntos(LESSONS).pct + '%';
  }
  function switchDb(k, keepQ) { keepDraft(); st.db = k; if (!keepQ) st.q = null; save(); msg('', 'Preparando ' + LAB.dbs[k].nombre + '…', 'La primera vez que abres una base se generan sus datos (menos de un segundo).'); setTimeout(loadDb, 30); }

  /* ruta de aprendizaje */
  function renderPath() {
    var ol = $('path'); clear(ol); var nread = 0;
    LAB.path.forEach(function (blk) {
      var h = el('li', 'blk'); h.appendChild(document.createTextNode(blk.t)); h.appendChild(el('span', 'blkpct', puntos(blk.items).pct + '%')); h.appendChild(el('i')); ol.appendChild(h);
      blk.items.forEach(function (id) {
        var qs = byTopic(id), d = doneCount(qs), lesson = LAB.lessons[id];
        if (st.read[id]) nread++;
        var est = PG.estado(st, id, qs);
        var li = el('li'), b = el('button', est === 'dominado' ? 'read all' : est === 'curso' ? 'read curso' : ''); b.type = 'button'; b.title = { nuevo: 'Nuevo', curso: 'En curso', dominado: 'Dominado' }[est];
        if (st.view === 'learn' && st.lesson === id) b.setAttribute('aria-current', 'true');
        b.appendChild(el('span', 'n', est === 'dominado' ? '✓' : String(LESSONS.indexOf(id) + 1)));
        b.appendChild(el('span', 'tt', TOP[id] ? TOP[id][1] : lesson.titulo.replace(/:.*/, '')));
        b.appendChild(el('span', 'pc', qs.length ? d + '/' + qs.length : (st.read[id] ? '✓' : '')));
        b.addEventListener('click', function () { openLesson(id); });
        li.appendChild(b); ol.appendChild(li);
      });
    });
    $('sPct').textContent = puntos(LESSONS).pct + '%';
  }
  function openLesson(id, noScroll) {
    st.lesson = id; st.read[id] = true; st.view = 'learn'; PG.actividad(st); save(); track('sql_lab_lesson', { leccion: id });
    applyView(); if (!noScroll) $('lessonCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function barra(pct) { var b = el('span', 'pg-bar'), i = el('i'); i.style.width = pct + '%'; b.appendChild(i); return b; }
  function renderProgress() {
    var c = $('lessonCard'); clear(c);
    PG.tablero(c, { st: st, cual: 'sql', lecciones: LESSONS, ruta: LAB.path, retosDe: byTopic, conQuiz: conQuiz, nombre: lessonName,
      totalRetos: ALL.length, resueltos: function () { return doneCount(ALL); }, abrir: function (id) { openLesson(id); }, practicar: function (id) { practiceTopic(id); } });
  }
  function renderGlossary() {
    var c = $('lessonCard'); clear(c);
    c.appendChild(el('span', 'kick', 'Referencia'));
    c.appendChild(el('h3', '', 'Glosario'));
    c.appendChild(el('p', 'note', 'Todas las palabras técnicas del laboratorio, explicadas en una línea. En las lecciones, las palabras subrayadas con puntos muestran esta definición al pasar el mouse.'));
    var inp = el('input', 'glos-search'); inp.type = 'search'; inp.placeholder = 'Buscar: join, watermark, SCD…'; c.appendChild(inp);
    var g = el('div', 'glos'); c.appendChild(g);
    var keys = Object.keys(GLOS).sort(function (a, b) { return a.localeCompare(b, 'es'); });
    var draw = function () {
      clear(g); var f = inp.value.trim().toLowerCase();
      keys.filter(function (k) { return !f || k.indexOf(f) >= 0 || GLOS[k].toLowerCase().indexOf(f) >= 0; }).forEach(function (k) { g.appendChild(el('div', '', k.charAt(0).toUpperCase() + k.slice(1))); g.appendChild(el('div', '', GLOS[k])); });
    };
    inp.addEventListener('input', draw); draw();
  }
  function renderLesson() {
    if (st.lesson === 'glosario') { renderGlossary(); return; }
    if (st.lesson === 'progreso') { renderProgress(); return; }
    var c = $('lessonCard'); clear(c); var id = st.lesson, Ls = LAB.lessons[id]; if (!Ls) return;
    var blk = LAB.path.filter(function (p) { return p.items.indexOf(id) >= 0; })[0];
    var k = el('span', 'kick', (blk ? blk.t : '') + ' · Lección ' + (LESSONS.indexOf(id) + 1) + ' de ' + LESSONS.length); c.appendChild(k);
    c.appendChild(el('h3', '', Ls.titulo));
    PG.objetivos(c, COMP[id], Ls, byTopic(id).length);
    if (Ls.porque) { var pq = el('div', 'porque'); pq.appendChild(el('h4', '', 'Por qué existe y para qué se usa')); Ls.porque.forEach(function (t) { var p = el('p'); p.innerHTML = t; pq.appendChild(p); }); glossify(pq); c.appendChild(pq); }
    var easy = el('div', 'easy'); (Ls.facil || []).forEach(function (t) { var p = el('p'); p.innerHTML = t; easy.appendChild(p); }); glossify(easy); c.appendChild(easy);
    if (Ls.sintaxis) { c.appendChild(el('h4', '', 'La sintaxis')); c.appendChild(codeBlock('syn', Ls.sintaxis)); }
    if (Ls.partes) { c.appendChild(el('h4', '', 'Qué significa cada parte')); var g = el('div', 'parts'); Ls.partes.forEach(function (p) { g.appendChild(el('div', '', p[0])); g.appendChild(el('div', '', p[1])); }); c.appendChild(g); }
    if (Ls.pasos) { c.appendChild(el('h4', '', 'El método, paso a paso')); var s = el('div', 'steps'); Ls.pasos.forEach(function (p) { var d = el('div'); d.appendChild(el('b', '', p[0])); d.appendChild(document.createTextNode(p[1])); s.appendChild(d); }); c.appendChild(s); }
    if (Ls.patrones) { c.appendChild(el('h4', '', 'Patrones que debes reconocer')); var g2 = el('div', 'parts'); Ls.patrones.forEach(function (p) { g2.appendChild(el('div', '', p[0])); g2.appendChild(el('div', '', p[1])); }); c.appendChild(g2); }
    if (Ls.qa) { c.appendChild(el('h4', '', 'Preguntas y respuestas')); var qa = el('div', 'qa'); Ls.qa.forEach(function (x) { var d = el('details'); d.appendChild(el('summary', '', x[0])); d.appendChild(el('p', '', x[1])); qa.appendChild(d); }); c.appendChild(qa); }
    if (Ls.banco && window.LABBANCO) window.LABBANCO.render(c, Ls.banco);
    if (Ls.sim && window.LABSIM) window.LABSIM.render(c);
    if (Ls.ejemplos) {
      c.appendChild(el('h4', '', 'Pruébalo'));
      var exs = el('div', 'exs');
      Ls.ejemplos.forEach(function (e) {
        var x = el('div', 'ex'), hd = el('div', 'hd'); hd.appendChild(document.createTextNode(e.t)); hd.appendChild(el('span', 'db', LAB.dbs[e.db].nombre));
        var xb = null; hd.appendChild(btn('ghost', '🧩 Línea por línea', '🧩 Line by line', function () { if (xb) { xb.remove(); xb = null; } else { xb = explainBox(e.sql); x.appendChild(xb); track('sql_lab_explain', { leccion: id }); } }));
        hd.appendChild(btn('run', '▶ Probar', '▶ Try it', function () { tryExample(e); })); x.appendChild(hd); x.appendChild(codeBlock('', e.sql)); exs.appendChild(x);
      });
      c.appendChild(exs);
    }
    if (Ls.equiv) {
      c.appendChild(el('h4', '', 'Lo mismo en otros motores'));
      var eq = el('div', 'equiv'), tabs = el('div', 'tabs'), pre = el('pre');
      var showEq = function (n) { pre.innerHTML = hi(Ls.equiv[n][1]); tabs.querySelectorAll('button').forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === n)); }); };
      Ls.equiv.forEach(function (q, n) { var b = el('button', '', q[0]); b.type = 'button'; b.addEventListener('click', function () { showEq(n); }); tabs.appendChild(b); });
      eq.appendChild(tabs); eq.appendChild(pre); eq.appendChild(el('p', '', Ls.equivNota || 'Solo de referencia: este laboratorio usa SQLite, que no tiene estas funciones. En una entrevista te pueden pedir cualquiera de estas versiones.'));
      showEq(0); c.appendChild(eq);
    }
    if (Ls.errores) { c.appendChild(el('h4', '', 'Errores comunes')); var er = el('div', 'errs'); Ls.errores.forEach(function (x) { var r = el('div', 'err'); r.appendChild(el('div', '', x[0])); r.appendChild(el('div', '', x[1])); er.appendChild(r); }); c.appendChild(er); }
    if (Ls.tip) { var t = el('div', 'tipb'); t.appendChild(el('b', '', 'En el trabajo y en la entrevista: ')); t.appendChild(document.createTextNode(Ls.tip)); c.appendChild(t); }
    PG.quiz(c, id, COMP[id], st, function () { save(); renderPath(); });
    var f = el('div', 'lfoot'), i = LESSONS.indexOf(id), qs = byTopic(id);
    if (i > 0) f.appendChild(btn('ghost', '← ' + lessonName(LESSONS[i - 1]), '← Previous', function () { openLesson(LESSONS[i - 1]); }));
    if (qs.length) f.appendChild(btn('ver', 'Practicar este tema (' + qs.length + ' retos) →', 'Practice this topic (' + qs.length + ') →', function () { practiceTopic(id); }));
    if (i < LESSONS.length - 1) f.appendChild(btn('', lessonName(LESSONS[i + 1]) + ' →', 'Next lesson →', function () { openLesson(LESSONS[i + 1]); }));
    c.appendChild(f);
  }
  function lessonName(id) { return TOP[id] ? TOP[id][1] : LAB.lessons[id].titulo.replace(/:.*/, ''); }
  function tryExample(e) {
    var go = function () { setDial(e.tsql ? 'tsql' : 'sqlite'); setEditor(e.sql); run(); $('editor').closest('.card').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    if (e.db !== st.db) { st.db = e.db; save(); loadDb(true); }
    else if (e.tsql) { db.close(); db = ENG.makeDb(SQL, st.db); }   // base limpia: el ejemplo se puede repetir
    go(); track('sql_lab_example', { leccion: st.lesson });
  }
  function practiceTopic(t) {
    var qs = byTopic(t); if (!qs.length) return;
    var counts = {}; qs.forEach(function (q) { counts[q.db] = (counts[q.db] || 0) + (st.solved[q.id] ? 0 : 1) + 0.001; });
    var best = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    st.topic = t; st.level = 'all'; st.view = 'retos'; st.q = null; save();
    if (best !== st.db) { st.db = best; loadDb(); } else applyView();
    window.scrollTo({ top: $('dbs').offsetTop - 70, behavior: 'smooth' });
  }

  /* filtros y lista de retos */
  function list() { return LAB.dbs[st.db].preguntas.filter(function (q) { return (st.topic === 'all' || q.topic === st.topic) && (st.level === 'all' || q.nivel === st.level); }); }
  function renderFilters() {
    var box = $('topics'); clear(box); var qs = LAB.dbs[st.db].preguntas;
    if (st.topic !== 'all' && !qs.some(function (q) { return q.topic === st.topic; })) st.topic = 'all';
    var mk = function (key, label, n) {
      var b = el('button', 'chip'); b.type = 'button'; b.setAttribute('aria-pressed', String(st.topic === key));
      b.appendChild(document.createTextNode(label)); b.appendChild(el('em', '', n)); if (key !== 'all') b.title = TOP[key][2];
      b.addEventListener('click', function () { st.topic = key; st.q = null; save(); renderFilters(); renderList(true); });
      box.appendChild(b);
    };
    mk('all', st.lang === 'en' ? 'All' : 'Todos', qs.length);
    LAB.topics.forEach(function (t) { var n = qs.filter(function (q) { return q.topic === t[0]; }).length; if (n) mk(t[0], t[1], n); });
    var lv = $('levels'); clear(lv);
    [['all', 'Todos', 'All'], ['Básico', 'Básico', 'Basic'], ['Intermedio', 'Intermedio', 'Intermediate'], ['Avanzado', 'Avanzado', 'Advanced']].forEach(function (x) {
      var b = el('button', 'chip'); b.type = 'button'; b.setAttribute('aria-pressed', String(st.level === x[0])); b.appendChild(L(x[1], x[2]));
      b.addEventListener('click', function () { st.level = x[0]; st.q = null; save(); renderFilters(); renderList(true); });
      lv.appendChild(b);
    });
  }
  function renderList(pickFirst) {
    var ol = $('qlist'); clear(ol); var qs = list();
    var n = doneCount(qs); $('progBar').style.width = (qs.length ? n * 100 / qs.length : 0) + '%'; $('progTx').textContent = n + '/' + qs.length;
    if (!qs.length) { var e = el('li', 'empty'); e.appendChild(L('No hay retos con este filtro en esta base. Prueba otra base o "Todos".', 'No challenges match this filter in this database.')); ol.appendChild(e); }
    if (pickFirst || !qs.some(function (q) { return q.id === st.q; })) { var first = qs.filter(function (q) { return !st.solved[q.id]; })[0] || qs[0]; if (first) selectQ(first.id, true); }
    qs.forEach(function (q, i) {
      var li = el('li'), b = el('button', st.solved[q.id] ? 'done' : ''); b.type = 'button';
      if (q.id === st.q) b.setAttribute('aria-current', 'true');
      b.appendChild(el('span', 'st', st.solved[q.id] ? '✓' : String(i + 1)));
      var tx = el('span'); tx.appendChild(el('span', 'tx', q.enunciado)); tx.appendChild(el('small', '', TOP[q.topic][1] + ' · ' + q.nivel)); b.appendChild(tx);
      b.addEventListener('click', function () { selectQ(q.id); if (window.innerWidth < 820) $('qcard').scrollIntoView({ behavior: 'smooth' }); });
      li.appendChild(b); ol.appendChild(li);
    });
  }
  function curQ() { var qs = LAB.dbs[st.db].preguntas; for (var i = 0; i < qs.length; i++) if (qs[i].id === st.q) return qs[i]; return list()[0] || qs[0]; }
  function selectQ(id, silent) { if (!silent) keepDraft(); st.q = id; PG.abrirReto(st, id); save(); hideFb(); shown = {}; stopTimer(); if (st.view === 'retos') { setDial(curQ().tsql ? 'tsql' : 'sqlite'); setEditor(porDefecto(curQ())); } renderCard(); if (!silent) renderList(); }

  /* cronómetro (modo entrevista) */
  function fmtT(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }
  function startTimer() {
    stopTimer(); tLeft = curQ().nivel === 'Avanzado' ? 900 : curQ().nivel === 'Intermedio' ? 600 : 300;
    timer = setInterval(function () { tLeft--; var t = $('tmr'); if (t) t.textContent = fmtT(Math.max(0, tLeft)); if (tLeft <= 0) { stopTimer(); renderCard(); fb(false, 'Se acabó el tiempo', 'Ya puedes ver la pista y la solución. En una prueba real, explica hasta dónde llegaste y qué te faltaba.'); } }, 1000);
    renderCard(); ed.focus(); track('sql_lab_timer', { reto: curQ().id });
  }

  /* tarjeta del reto */
  function renderCard() {
    var c = $('qcard'); clear(c);
    if (st.view === 'libre') {
      var m = el('div', 'qmeta'), t = el('span', 'tag t'); t.appendChild(L('Modo libre', 'Free mode')); m.appendChild(t); c.appendChild(m);
      var p = el('p', 'enun'); p.appendChild(L('Escribe lo que quieras: consulta, crea tablas, modifica y borra datos. "Reiniciar base" devuelve todo a su estado original.', 'Write anything: query, create tables, change and delete data. "Reset database" brings everything back.')); c.appendChild(p);
      c.appendChild(el('p', 'note', LAB.dbs[st.db].resumen)); return;
    }
    var q = curQ(); if (!q) return;
    var qs = list(), idx = qs.indexOf(q);
    var meta = el('div', 'qmeta'); meta.appendChild(el('span', 'tag t', TOP[q.topic][1]));
    var lv = LV[q.nivel] || LV['Básico'], lt = el('span', 'tag ' + lv[0]); lt.appendChild(L(lv[1], lv[2])); meta.appendChild(lt);
    if (q.tsql) meta.appendChild(el('span', 'tag ts', 'T-SQL')); if (q.plantilla) { var tp = el('span', 'tag'); tp.appendChild(L('Completa los ___', 'Fill in the ___')); meta.appendChild(tp); }
    if (st.solved[q.id]) { var ok = el('span', 'tag ok'); ok.appendChild(L('✓ Resuelto', '✓ Solved')); meta.appendChild(ok); }
    if (timer) meta.appendChild(el('span', 'timer', '⏱ ')).appendChild(el('span', '', fmtT(tLeft))).id = 'tmr';
    meta.appendChild(el('span', 'qnum', q.id.toUpperCase() + (idx >= 0 ? ' · ' + (idx + 1) + '/' + qs.length : '')));
    c.appendChild(meta);
    c.appendChild(el('p', 'enun', q.enunciado));
    var h = el('div', 'helps');
    var lock = !!timer || !!(window.LABSIM && window.LABSIM.bloquea(q.id));
    var bh = btn('', '💡 Pista', '💡 Hint', function () { shown.hint = !shown.hint; if (shown.hint) { PG.pista(st, q.id); save(); } renderCard(); track('sql_lab_hint', { reto: q.id }); }); bh.disabled = lock;
    var bs = btn('', 'Ver solución', 'Show solution', function () { shown.sol = !shown.sol; if (shown.sol) { PG.solucion(st, q.id); save(); } renderCard(); track('sql_lab_solution', { reto: q.id }); }); bs.disabled = lock;
    var bt = btn(timer ? 'on' : '', timer ? '⏹ Detener' : '⏱ Modo entrevista', timer ? '⏹ Stop' : '⏱ Interview mode', function () { if (timer) { stopTimer(); renderCard(); } else { shown = {}; startTimer(); } });
    bt.title = 'Cronómetro de 5, 10 o 15 minutos según el nivel; pista y solución bloqueadas';
    h.appendChild(bh); h.appendChild(bs); h.appendChild(bt);
    if (LAB.lessons[q.topic]) h.appendChild(btn('ghost', '📖 Ver la lección', '📖 Lesson', function () { openLesson(q.topic); }));
    var nav = el('div', 'qnav');
    var pv = btn('ghost', '←', '←', function () { selectQ(qs[idx - 1].id); }); pv.disabled = idx <= 0; pv.title = 'Anterior';
    var nx = btn('ghost', '→', '→', function () { selectQ(qs[idx + 1].id); }); nx.disabled = idx < 0 || idx >= qs.length - 1; nx.title = 'Siguiente';
    nav.appendChild(pv); nav.appendChild(nx); h.appendChild(nav); c.appendChild(h);
    if (shown.hint && !lock) { var r = el('div', 'reveal hint'); r.appendChild(el('b', '', 'Pista')); r.appendChild(el('div', '', q.pista)); c.appendChild(r); }
    if (shown.sol && !lock) {
      var s = el('div', 'reveal'); s.appendChild(el('b', '', 'Solución')); s.appendChild(codeBlock('', pretty(q.expected || q.solution)));
      var use = btn('', 'Copiar al editor', 'Copy to editor', function () { setEditor(pretty(q.expected || q.solution) + (q.expected && !/;\s*$/.test(q.expected) ? ';' : '')); keepDraft(); ed.focus(); }); use.style.marginTop = '10px';
      s.appendChild(use);
      var bx = btn('', '🧩 Explícame línea por línea', '🧩 Explain line by line', function () { shown.exp = !shown.exp; renderCard(); if (shown.exp) track('sql_lab_explain', { reto: q.id }); }); bx.style.marginTop = '10px'; bx.style.marginLeft = '8px';
      s.appendChild(bx); if (shown.exp) s.appendChild(explainBox(q.expected || q.solution)); c.appendChild(s);
    }
  }
  function pretty(sql) {
    if (XP) return XP.formatear(sql);
    if (/\n/.test(sql)) return sql;
    return sql.replace(/\s+(FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|LEFT JOIN|JOIN|UNION ALL|UNION|INTERSECT|EXCEPT)\s+/g, '\n$1 ').replace(/\) SELECT /g, ')\nSELECT ').replace(/\), (\w+) AS \(/g, '),\n$1 AS (');
  }

  /* esquema */
  function renderSchema() {
    var box = $('schema'); clear(box); if (!db) return;
    var r = db.exec("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name");
    (r.length ? r[0].values : []).forEach(function (row) {
      var n = row[0], d = el('details', 'tb'), s = el('summary');
      s.appendChild(document.createTextNode(n + (row[1] === 'view' ? ' (vista)' : '')));
      var cnt = 0; try { cnt = db.exec('SELECT COUNT(*) FROM "' + n + '"')[0].values[0][0]; } catch (e) {}
      s.appendChild(el('small', '', cnt.toLocaleString('es-DO') + ' filas')); d.appendChild(s);
      var ul = el('ul', 'cols');
      db.exec('PRAGMA table_info("' + n + '")')[0].values.forEach(function (c) {
        var li = el('li'); li.appendChild(el('span', 'cn', c[1])); if (c[5]) li.appendChild(el('span', 'pk', 'PK')); li.appendChild(el('span', 'ty', c[2] || ''));
        li.title = 'Insertar ' + c[1]; li.addEventListener('click', function () { insertText(c[1]); }); ul.appendChild(li);
      });
      d.appendChild(ul);
      var pk = el('button', 'peek'); pk.type = 'button'; pk.appendChild(L('Ver 10 filas', 'Preview 10 rows'));
      pk.addEventListener('click', function () { try { var x = db.exec('SELECT * FROM "' + n + '" LIMIT 10'); if (x.length) { renderTable(x[0]); $('status').textContent = n + ' · 10 filas'; } } catch (e) {} });
      d.appendChild(pk); box.appendChild(d);
    });
    if (db.__ts) Object.keys(db.__ts.procs).forEach(function (n) { var d = el('div', 'tb proc'); d.appendChild(el('span', '', n)); d.appendChild(el('small', '', 'procedimiento')); box.appendChild(d); });
  }

  /* resultados */
  function friendly(m) {
    if (/near "TOP"/i.test(m)) return 'SQLite usa LIMIT en lugar de TOP. Ejemplo: SELECT ... LIMIT 5; Si quieres escribir como en SQL Server, cambia el editor a T-SQL.';
    if (/no such table/i.test(m)) return 'Esa tabla no existe. Revisa los nombres en el panel Tablas.';
    if (/no such column/i.test(m)) return 'Esa columna no existe. Revisa los nombres en el panel Tablas (y los alias).';
    if (/FOREIGN KEY/i.test(m)) return 'Las llaves foráneas están activas: borra primero las filas hijas y luego las filas padre.';
    if (/already exists/i.test(m)) return 'Ya existe un objeto con ese nombre. Usa otro nombre, bórralo con DROP o pulsa Reiniciar base.';
    if (/misuse of aggregate/i.test(m)) return 'Una función de agregación (SUM, COUNT…) no puede ir en WHERE: usa HAVING después de GROUP BY.';
    if (/misuse of window/i.test(m)) return 'Una función de ventana no se puede filtrar en el mismo WHERE: calcúlala en una CTE y filtra afuera.';
    if (/ambiguous column/i.test(m)) return 'Hay una columna con el mismo nombre en dos tablas: escribe tabla.columna o usa alias.';
    if (/cannot (start|commit|rollback)/i.test(m)) return 'Revisa el orden de BEGIN, COMMIT y ROLLBACK: no se puede abrir una transacción dentro de otra ni cerrar una que no existe.';
    if (/syntax error/i.test(m)) return 'Hay un error de sintaxis cerca del texto indicado. Revisa comas, paréntesis y palabras clave.';
    return '';
  }
  function msg(kind, title, text, code) { var b = $('res'); clear(b); var m = el('div', 'msg ' + (kind || '')); m.appendChild(el('strong', '', title)); if (text) m.appendChild(el('div', '', text)); if (code) m.appendChild(el('pre', '', code)); b.appendChild(m); }
  function fmt(v) { if (typeof v === 'number' && !Number.isInteger(v)) return String(Math.round(v * 10000) / 10000); return String(v); }
  function renderTable(r) {
    var b = $('res'); clear(b); var w = el('div', 'tw'), t = el('table'), th = el('thead'), tr = el('tr');
    r.columns.forEach(function (c) { tr.appendChild(el('th', '', c)); }); th.appendChild(tr); t.appendChild(th);
    var tb = el('tbody'), max = Math.min(r.values.length, 300);
    for (var i = 0; i < max; i++) { var row = el('tr'); r.values[i].forEach(function (v) { row.appendChild(v === null ? el('td', 'nul', 'NULL') : el('td', typeof v === 'number' ? 'num' : '', fmt(v))); }); tb.appendChild(row); }
    t.appendChild(tb); w.appendChild(t); b.appendChild(w); window.LABTABLA.mejorar(w);
    if (r.values.length > max) b.appendChild(el('p', 'note', 'Se muestran las primeras ' + max + ' de ' + r.values.length.toLocaleString('es-DO') + ' filas.'));
  }
  function run() {
    if (!db) return; var sql = ed.value; hideFb();
    if (!sql.trim()) { msg('err', 'No hay nada que ejecutar', 'Escribe una consulta en el editor.'); return; }
    if (dial === 'tsql') return runT(sql);
    var t0 = performance.now();
    try {
      var res = db.exec(sql), ms = Math.round(performance.now() - t0), last = ENG.lastResult(res);
      if (last) { renderTable(last); $('status').textContent = last.values.length.toLocaleString('es-DO') + ' fila(s) · ' + ms + ' ms'; }
      else { msg('', 'Listo', 'Se ejecutó sin errores. Filas afectadas por la última sentencia: ' + db.getRowsModified() + '.'); $('status').textContent = ms + ' ms'; }
      renderSchema();
    } catch (e) { try { db.exec('ROLLBACK'); } catch (x) {} msg('err', 'Error de SQL', friendly(e.message), e.message); $('status').textContent = 'Error'; }
  }
  /* Ejecuta T-SQL: muestra los mensajes (como la pestaña Mensajes de SSMS) y el último resultado */
  function mensajes(ms) { if (!ms.length) return; var b = el('div', 'msgs'); b.appendChild(el('b', '', 'Mensajes')); ms.forEach(function (m) { b.appendChild(el('div', '', m)); }); $('res').insertBefore(b, $('res').firstChild); }
  function runT(sql) {
    var t0 = performance.now();
    try {
      var r = TS.ejecutar(db, sql), ms = Math.round(performance.now() - t0), last = r.res[r.res.length - 1], u = TS.estado(db).como;
      if (last) { renderTable(last); $('status').textContent = last.values.length.toLocaleString('es-DO') + ' fila(s) · ' + ms + ' ms' + (r.res.length > 1 ? ' · se muestra el último de ' + r.res.length + ' resultados' : ''); }
      else { msg('', 'Listo', 'Se ejecutó sin errores.'); $('status').textContent = ms + ' ms'; }
      mensajes(r.msgs); if (u) mensajes(['Sigues actuando como ' + u + '. Escribe REVERT; para volver a administrador.']);
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch (x) {}
      var eraU = TS.estado(db).como; TS.estado(db).como = null;
      msg('err', 'Error de T-SQL', e.message); mensajes((e.msgs || []).concat(eraU ? ['Volviste a tu cuenta de administrador para que puedas seguir probando.'] : [])); $('status').textContent = 'Error';
    }
    renderSchema();
  }
  function hideFb() { var f = $('fb'); f.className = 'fb'; clear(f); }
  function fb(ok, title, text) { var f = $('fb'); clear(f); f.className = 'fb on ' + (ok ? 'good' : 'bad'); f.appendChild(el('strong', '', title)); f.appendChild(el('div', '', text)); }
  function verify() {
    if (!SQL || st.view !== 'retos') return; var q = curQ(), sql = ed.value;
    if (!sql.trim()) { fb(false, 'Todavía no hay respuesta', 'Escribe tu SQL en el editor y vuelve a verificar.'); return; }
    var r; try { r = ENG.verify(SQL, st.db, q, sql); } catch (e) { r = { ok: false, msg: 'Error al verificar: ' + e.message }; }
    track('sql_lab_verify', { reto: q.id, correcto: r.ok ? 1 : 0 });
    PG.intento(st, q.id, r.ok); save(); if (window.LABSIM) window.LABSIM.resultado(q.id, r.ok);
    var spent = timer ? (q.nivel === 'Avanzado' ? 900 : q.nivel === 'Intermedio' ? 600 : 300) - tLeft : null;
    if (r.ok) {
      var first = !st.solved[q.id]; st.solved[q.id] = true; stopTimer(); save(); renderDbs(); renderList(); renderPath(); renderCard();
      fb(true, (first ? '¡Reto resuelto! 🎉' : 'Correcto otra vez') + (spent !== null ? ' en ' + fmtT(spent) : ''), r.msg);
    } else fb(false, 'Todavía no', r.msg);
    if (q.expected) { try { var x = q.tsql ? TS.ejecutar(db, sql).res : db.exec(sql), l = ENG.lastResult(x); if (l) { renderTable(l); $('status').textContent = l.values.length + ' fila(s)'; } } catch (e) {} }
  }
  function keepDraft() { if (st.view === 'retos') { var q = curQ(); if (q) { if (ed.value) st.drafts[q.id] = ed.value; else delete st.drafts[q.id]; save(); } } else if (st.view === 'libre') libre[st.db] = ed.value; }

  /* vistas */
  function setView(v) { keepDraft(); stopTimer(); st.view = v; save(); hideFb(); applyView(); }
  function applyView() {
    var v = st.view;
    $('mLearn').setAttribute('aria-pressed', String(v === 'learn')); $('mRetos').setAttribute('aria-pressed', String(v === 'retos')); $('mLibre').setAttribute('aria-pressed', String(v === 'libre'));
    $('pathCard').style.display = v === 'learn' ? '' : 'none'; $('listCard').style.display = v === 'retos' ? '' : 'none';
    $('lessonCard').style.display = v === 'learn' ? '' : 'none'; $('qcard').style.display = v === 'learn' ? 'none' : '';
    $('btnVerify').style.display = v === 'retos' ? '' : 'none';
    renderPath();
    if (v !== 'retos') setDial(v === 'learn' && LAB.lessons[st.lesson] && LAB.lessons[st.lesson].ejemplos ? (LAB.lessons[st.lesson].ejemplos[0].tsql ? 'tsql' : 'sqlite') : dial);
    if (v === 'learn') { renderLesson(); if (!ed.value) setEditor('-- Pulsa "Probar" en un ejemplo de la lección,\n-- o escribe tu propia consulta y presiona Ctrl + Enter.\n'); }
    else if (v === 'retos') { renderFilters(); renderList(); setDial(curQ().tsql ? 'tsql' : 'sqlite'); setEditor(porDefecto(curQ())); renderCard(); }
    else {
      if (libre[st.db] === undefined) { var t = db.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY rowid LIMIT 1"); libre[st.db] = '-- Modo libre: escribe lo que quieras.\nSELECT *\nFROM ' + (t.length ? t[0].values[0][0] : 'tabla') + '\nLIMIT 10;\n'; }
      setEditor(libre[st.db]); renderCard();
    }
  }
  $('btnProg').addEventListener('click', function () { if (st.view !== 'learn') { st.view = 'learn'; applyView(); } st.lesson = 'progreso'; save(); renderPath(); renderLesson(); $('lessonCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  document.addEventListener('click', function (e) { var d = document.querySelector('details.labs[open]'); if (d && !d.contains(e.target)) d.removeAttribute('open'); });
  $('btnGlos').addEventListener('click', function () { if (st.view !== 'learn') { st.view = 'learn'; applyView(); } st.lesson = 'glosario'; save(); renderPath(); renderLesson(); $('lessonCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('mLearn').addEventListener('click', function () { if (st.view !== 'learn') setView('learn'); });
  $('mRetos').addEventListener('click', function () { if (st.view !== 'retos') setView('retos'); });
  $('mLibre').addEventListener('click', function () { if (st.view !== 'libre') setView('libre'); });
  $('btnRun').addEventListener('click', run);
  $('btnVerify').addEventListener('click', verify);
  $('btnClear').addEventListener('click', function () { setEditor(''); keepDraft(); hideFb(); ed.focus(); });
  $('btnReset').addEventListener('click', function () { if (!SQL) return; db.close(); db = ENG.makeDb(SQL, st.db); renderSchema(); hideFb(); msg('', 'Base reiniciada', 'Las tablas volvieron a su estado original.'); $('status').textContent = ''; });
  $('resetProg').addEventListener('click', function () {
    if (!window.confirm(st.lang === 'en' ? 'Erase all your progress and drafts?' : '¿Borrar todo tu progreso, lecciones leídas y borradores?')) return;
    st.solved = {}; st.drafts = {}; st.read = {}; save(); renderDbs(); applyView();
  });

  /* Guía rápida: 5 pasos que señalan cada parte de la pantalla */
  var TOUR = [
    ['dbs', 'Elige una base de datos', '7 bases de ejemplo con datos realistas (y un poco sucios, como en la vida real): béisbol, supermercado, e-commerce, clínica, banco, recursos humanos y acero.'],
    ['mLearn', 'Aprender, Practicar o Libre', 'Aprender: lecciones en orden, de cero a senior. Practicar: retos que se revisan solos. Libre: escribe lo que quieras.'],
    ['pathCard', 'La ruta de aprendizaje', 'Sigue las lecciones en orden. Cada una tiene la explicación fácil, la sintaxis, ejemplos para probar y errores comunes. El 📘 Glosario está arriba.'],
    ['editor', 'El editor', 'Escribe tu SQL aquí y presiona Ctrl + Enter (o Ejecutar). En Practicar, el botón Verificar te dice si tu respuesta es correcta.'],
    ['schema', 'Las tablas', 'Aquí ves todas las tablas y sus columnas. Haz clic en una columna para escribirla en el editor, o en "Ver 10 filas" para conocer los datos.']
  ];
  var tourN = -1, tourEls = null;
  function endTour() { if (tourEls) tourEls.forEach(function (n) { n.remove(); }); tourEls = null; tourN = -1; try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {} }
  function tourStep(n) {
    if (st.view !== 'learn' && TOUR[n][0] === 'pathCard') { st.view = 'learn'; applyView(); }
    if (!tourEls) { tourEls = [el('div', 'tour-bg'), el('div', 'tour-hl'), el('div', 'tour-box')]; tourEls.forEach(function (x) { document.body.appendChild(x); }); tourEls[0].addEventListener('click', endTour); }
    tourN = n; var target = $(TOUR[n][0]); if (TOUR[n][0] === 'editor') target = target.closest('.card'); if (TOUR[n][0] === 'mLearn') target = target.parentNode;
    target.scrollIntoView({ block: 'center' });
    setTimeout(function () {
      var r = target.getBoundingClientRect(), hl = tourEls[1], box = tourEls[2];
      hl.style.left = (r.left - 6) + 'px'; hl.style.top = (r.top - 6) + 'px'; hl.style.width = (r.width + 12) + 'px'; hl.style.height = Math.min(r.height + 12, window.innerHeight - 20) + 'px';
      clear(box); box.appendChild(el('h3', '', TOUR[n][1])); box.appendChild(el('p', '', TOUR[n][2]));
      var f = el('div', 'tf'); f.appendChild(el('span', '', (n + 1) + ' / ' + TOUR.length));
      f.appendChild(btn('ghost', 'Saltar', 'Skip', endTour));
      f.appendChild(btn('ver', n < TOUR.length - 1 ? 'Siguiente →' : '¡Empezar!', n < TOUR.length - 1 ? 'Next →' : 'Start!', function () { if (n < TOUR.length - 1) tourStep(n + 1); else endTour(); }));
      box.appendChild(f);
      var below = r.bottom + 14 + 190 < window.innerHeight;
      box.style.left = Math.max(12, Math.min(r.left, window.innerWidth - box.offsetWidth - 12)) + 'px';
      box.style.top = (below ? r.bottom + 14 : Math.max(12, r.top - box.offsetHeight - 14)) + 'px';
    }, 260);
  }
  $('btnTour').addEventListener('click', function () { tourStep(0); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tourEls) endTour(); });

  function loadDb(quiet) {
    if (db) db.close(); db = ENG.makeDb(SQL, st.db);
    renderDbs(); renderSchema(); applyView();
    if (!quiet) { msg('', LAB.dbs[st.db].nombre, LAB.dbs[st.db].resumen); $('status').textContent = ''; }
  }

  $('sRetos').textContent = ALL.length; $('sTopics').textContent = LESSONS.length;
  renderDbs(); renderPath();
  msg('', 'Cargando el motor SQL…', 'Un momento: SQLite se está iniciando en tu navegador.');
  window.initSqlJs({ locateFile: function (f) { return 'motor/' + f; } }).then(function (S) {
    SQL = S; $('btnRun').disabled = false; $('btnVerify').disabled = false; loadDb();
  if (window.LABSIM) window.LABSIM.init({ lab: 'sql', clave: 'sf-sqllab-sim', retos: ALL,
    tema: function (t) { return TOP[t] ? TOP[t][1] : t; }, resuelto: function (id) { return !!st.solved[id]; },
    tieneLeccion: function (t) { return !!LAB.lessons[t]; }, abrirLeccion: function (t) { openLesson(t); },
    abrirSim: function () { openLesson('simulador'); }, track: function (n, p) { track('sql_lab_' + n, p); },
    irReto: function (id) { var q = ALL.filter(function (x) { return x.id === id; })[0]; if (!q) return; keepDraft(); stopTimer(); hideFb(); st.view = 'retos'; st.q = id; if (q.db !== st.db) { st.db = q.db; save(); loadDb(true); } else applyView(); selectQ(id, true); renderList(); $('qcard').scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    if (st.view === 'learn' && !st.read.intro) { st.read.intro = true; save(); renderPath(); }
    var seen = null; try { seen = localStorage.getItem(TOUR_KEY); } catch (e) {}
    if (!seen) setTimeout(function () { tourStep(0); }, 600);
  }).catch(function (e) { msg('err', 'No se pudo iniciar el motor SQL', e.message); });
})();
