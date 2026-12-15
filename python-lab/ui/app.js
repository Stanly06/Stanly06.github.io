/* ============================================================
   ui/app.js — Interfaz del Laboratorio de Python
   Vistas: Aprender (ruta de lecciones), Practicar (retos que se
   revisan solos) y Libre (como un cuaderno de Jupyter).
   Extras: progreso por bloque, lección y reto; explicación línea
   por línea; glosario; equivalencias con SQL y PySpark; guía.
   ============================================================ */
(function () {
  'use strict';
  var LAB = window.LAB, PY = window.LABPY, XP = window.LABEXPLICAR, DATOS = window.LABDATOS, GLOS = LAB.glosario || {};
  var STORE = 'sf-pylab-v1', TOUR_KEY = 'sf-pylab-tour';
  var st = { solved: {}, drafts: {}, read: {}, db: 'super', view: 'learn', lesson: 'intro', block: 'all', topic: 'all', level: 'all', q: null };
  try { Object.assign(st, JSON.parse(localStorage.getItem(STORE) || '{}') || {}); } catch (e) {}
  function save() { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch (e) {} }
  var listo = false, ocupado = false, shown = {}, timer = null, tLeft = 0;

  /* ---------- utilidades de DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function btn(cls, text, fn) { var b = el('button', 'btn ' + (cls || ''), text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  function track(name, p) { try { if (typeof window.gtag === 'function') window.gtag('event', name, p || {}); } catch (e) {} }
  $('yr').textContent = new Date().getFullYear();

  /* ---------- catálogo ---------- */
  var TOP = {}; LAB.topics.forEach(function (t) { TOP[t[0]] = t; });
  var ALL = LAB.retos;
  var LESSONS = []; LAB.path.forEach(function (p) { p.items.forEach(function (i) { LESSONS.push(i); }); });
  var BLOCK_OF = {}; LAB.path.forEach(function (p) { p.items.forEach(function (i) { BLOCK_OF[i] = p; }); });
  if (!DATOS[st.db]) st.db = 'super';
  if (!LAB.lessons[st.lesson] && st.lesson !== 'glosario' && st.lesson !== 'progreso') st.lesson = 'intro';
  function byTopic(t) { return ALL.filter(function (q) { return q.topic === t; }); }
  function doneCount(list) { return list.filter(function (q) { return st.solved[q.id]; }).length; }
  function lessonName(id) { return TOP[id] ? TOP[id][1] : LAB.lessons[id].titulo.replace(/:.*/, ''); }

  /* ---------- progreso: lección leída = 1 punto, cada reto resuelto = 1 punto ---------- */
  function puntos(items) {
    var hechos = 0, total = 0;
    items.forEach(function (id) { var qs = byTopic(id); total += 1 + qs.length; hechos += (st.read[id] ? 1 : 0) + doneCount(qs); });
    return { hechos: hechos, total: total, pct: total ? Math.round(hechos * 100 / total) : 0 };
  }
  function stats() {
    $('sRetos').textContent = ALL.length; $('sTopics').textContent = LESSONS.length;
    $('sDone').textContent = doneCount(ALL); $('sPct').textContent = puntos(LESSONS).pct + '%';
  }

  /* ---------- resaltado de Python ---------- */
  var KW = 'False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield';
  var BI = 'print|len|range|enumerate|zip|sorted|sum|min|max|round|abs|list|dict|set|tuple|int|float|str|bool|type|isinstance|open|map|filter|any|all|super|next|iter|reversed';
  var RX = new RegExp('(#[^\\n]*)|((?:[rRfFbB]{1,2})?(?:"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'))|(@[\\w.]+)|\\b(' + BI + ')(?=\\s*\\()|\\b(' + KW + ')\\b|\\b(\\d+(?:\\.\\d+)?)\\b', 'g');
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function hi(v) {
    var out = '', last = 0;
    v.replace(RX, function (m, c, s, d, b, k, n, i) { out += esc(v.slice(last, i)); out += '<span class="' + (c ? 'c' : s ? 's' : d ? 'f' : b ? 'f' : k ? 'k' : 'n') + '">' + esc(m) + '</span>'; last = i + m.length; return m; });
    return out + esc(v.slice(last));
  }
  function codeBlock(cls, code) { var p = el('pre', cls); p.innerHTML = hi(code); return p; }
  function explainBox(code) {
    var box = el('div', 'explain'); box.appendChild(el('div', 'xh', 'Explicado línea por línea'));
    XP.explicar(code).forEach(function (r) {
      var row = el('div', 'xrow'), pre = el('pre'); pre.innerHTML = hi(r.codigo); row.appendChild(pre);
      var tx = el('div', 'xtext'); tx.appendChild(el('p', '', r.texto)); r.notas.forEach(function (n) { tx.appendChild(el('p', 'xnote', '• ' + n)); });
      row.appendChild(tx); box.appendChild(row);
    });
    return box;
  }
  function glossify(node) {
    node.querySelectorAll('b').forEach(function (b) { var k = b.textContent.trim().toLowerCase(); if (GLOS[k]) { b.className = 'gl'; b.setAttribute('data-tip', GLOS[k]); b.tabIndex = 0; } });
  }

  /* ---------- editor ---------- */
  var ed = $('editor'), hl = $('hl'), gut = $('gut');
  function paint() { hl.innerHTML = hi(ed.value) + '\n'; var n = ed.value.split('\n').length, g = ''; for (var i = 1; i <= n; i++) g += i + '\n'; gut.textContent = g; sync(); }
  function sync() { hl.scrollTop = ed.scrollTop; gut.scrollTop = ed.scrollTop; }
  ed.addEventListener('input', function () { paint(); keepDraft(); });
  ed.addEventListener('scroll', sync);
  if (window.ResizeObserver) new ResizeObserver(function () { hl.style.height = ed.offsetHeight + 'px'; }).observe(ed);
  ed.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); return; }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insertText('    '); return; }
    if (e.key === 'Enter') {   /* sangría automática: copia la de la línea y suma 4 después de ":" */
      var s = ed.selectionStart, antes = ed.value.slice(0, s), linea = antes.slice(antes.lastIndexOf('\n') + 1);
      var sang = linea.match(/^\s*/)[0] + (/:\s*$/.test(linea) ? '    ' : '');
      e.preventDefault(); insertText('\n' + sang);
    }
  });
  function insertText(t, block) { var s = ed.selectionStart, e2 = ed.selectionEnd, v = ed.value, pre = v.slice(0, s); if (block && pre && !/\n$/.test(pre)) t = '\n' + t; ed.value = pre + t + v.slice(e2); ed.selectionStart = ed.selectionEnd = s + t.length; ed.focus(); paint(); keepDraft(); }
  function setEditor(v) { ed.value = v || ''; paint(); }

  var TPL = [['Plantillas…', ''],
    ['Leer un CSV', 'df = pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv")\ndf.head()\n'],
    ['Filtrar filas', 'filtro = (ventas["tienda_id"] == 3) & (ventas["metodo_pago"] == "Tarjeta")\nventas[filtro].head()\n'],
    ['groupby + agg', 'resumen = (venta_detalle\n    .groupby("producto_id", as_index=False)\n    .agg(unidades=("cantidad", "sum"), ventas=("venta_id", "nunique"))\n    .sort_values("unidades", ascending=False))\nresumen.head()\n'],
    ['merge (JOIN)', 'm = pedidos.merge(clientes, left_on="cliente_id", right_on="id", how="left", suffixes=("", "_cliente"))\nm.head()\n'],
    ['Tabla dinámica', 'pd.pivot_table(df, index="fila", columns="columna", values="valor", aggfunc="sum", fill_value=0)\n'],
    ['Función con pruebas', 'def mi_funcion(x):\n    """Explica qué hace."""\n    return x\n\nassert mi_funcion(1) == 1\n'],
    ['try / except', 'try:\n    valor = float(texto)\nexcept ValueError:\n    valor = None\n'],
    ['Gráfico de barras', 'import matplotlib.pyplot as plt\nfig, ax = plt.subplots(figsize=(8, 4))\nserie.plot(kind="bar", ax=ax)\nax.set_title("Título con la conclusión")\nplt.tight_layout()\n'],
    ['SQL desde Python', 'import sqlite3\ncon = sqlite3.connect(BASE)\ndf = pd.read_sql("SELECT * FROM ventas WHERE tienda_id = ?", con, params=(3,))\ncon.close()\ndf.head()\n'],
    ['UPSERT en pandas', 'def upsert(destino, lote, llave):\n    return (pd.concat([destino, lote])\n              .drop_duplicates(subset=llave, keep="last")\n              .sort_values(llave)\n              .reset_index(drop=True))\n'],
    ['Leer JSON de una API', 'import json\nwith open(f"{ARCHIVOS}/api_pedidos_p1.json", encoding="utf-8") as f:\n    pagina = json.load(f)\npd.json_normalize(pagina["datos"], sep="_").head()\n']];
  TPL.forEach(function (t, i) { var o = el('option', '', t[0]); o.value = i; $('tpl').appendChild(o); });
  $('tpl').addEventListener('change', function () { var i = +this.value; this.value = '0'; if (i) insertText(TPL[i][1], true); });

  /* ---------- bases ---------- */
  function renderDbs() {
    var nav = $('dbs'); clear(nav);
    LAB.order.forEach(function (k) {
      var d = DATOS[k], b = el('button', 'db'); b.type = 'button'; b.style.setProperty('--c', d.color); b.setAttribute('aria-pressed', String(k === st.db));
      var t = el('b'); t.appendChild(el('span', 'dot')); t.appendChild(document.createTextNode(d.nombre)); b.appendChild(t);
      var qs = ALL.filter(function (q) { return q.db === k; }), n = doneCount(qs);
      b.appendChild(el('small', '', n + ' / ' + qs.length + ' retos · ' + d.tablas + ' tablas'));
      var bar = el('span', 'bar2'), i = el('i'); i.style.width = (qs.length ? n * 100 / qs.length : 0) + '%'; bar.appendChild(i); b.appendChild(bar);
      b.title = d.resumen;
      b.addEventListener('click', function () { if (k !== st.db) switchDb(k); });
      nav.appendChild(b);
    });
    stats();
  }
  function switchDb(k) { keepDraft(); st.db = k; save(); renderDbs(); renderSchema(); if (st.view === 'libre') { setEditor(libreTexto()); renderCard(); } }

  /* ---------- ruta de aprendizaje ---------- */
  function renderPath() {
    var ol = $('path'); clear(ol);
    LAB.path.forEach(function (blk) {
      var h = el('li', 'blk'); h.appendChild(document.createTextNode(blk.t)); h.appendChild(el('span', 'blkpct', puntos(blk.items).pct + '%')); h.appendChild(el('i')); ol.appendChild(h);
      blk.items.forEach(function (id) {
        var qs = byTopic(id), d = doneCount(qs), comp = st.read[id] && d === qs.length;
        var li = el('li'), b = el('button', (st.read[id] ? 'read ' : '') + (comp ? 'all' : '')); b.type = 'button';
        if (st.view === 'learn' && st.lesson === id) b.setAttribute('aria-current', 'true');
        b.appendChild(el('span', 'n', comp ? '✓' : String(LESSONS.indexOf(id) + 1)));
        b.appendChild(el('span', 'tt', lessonName(id)));
        b.appendChild(el('span', 'pc', qs.length ? d + '/' + qs.length : (st.read[id] ? '✓' : '')));
        b.addEventListener('click', function () { openLesson(id); });
        li.appendChild(b); ol.appendChild(li);
      });
    });
    stats();
  }
  function openLesson(id, noScroll) {
    st.lesson = id; if (LAB.lessons[id]) st.read[id] = true; st.view = 'learn'; save(); track('py_lab_lesson', { leccion: id });
    applyView(); renderDbs(); if (!noScroll) $('lessonCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderLesson() {
    if (st.lesson === 'glosario') return renderGlossary();
    if (st.lesson === 'progreso') return renderProgress();
    var c = $('lessonCard'); clear(c);
    var id = st.lesson, Ls = LAB.lessons[id], blk = BLOCK_OF[id], i = LESSONS.indexOf(id);
    c.appendChild(el('span', 'kick', blk.t + ' · Lección ' + (i + 1) + ' de ' + LESSONS.length));
    c.appendChild(el('h3', '', Ls.titulo));
    var easy = el('div', 'easy'); (Ls.facil || []).forEach(function (t) { var p = el('p'); p.innerHTML = t; easy.appendChild(p); }); glossify(easy); c.appendChild(easy);
    if (Ls.sintaxis) {
      c.appendChild(el('h4', '', 'La sintaxis'));
      var sx = el('div', 'ex'); var hd = el('div', 'hd'); hd.appendChild(el('span', '', 'Plantilla'));
      var xs = null; hd.appendChild(btn('ghost', '🧩 Línea por línea', function () { if (xs) { xs.remove(); xs = null; } else { xs = explainBox(Ls.sintaxis); sx.appendChild(xs); } }));
      sx.appendChild(hd); sx.appendChild(codeBlock('', Ls.sintaxis)); c.appendChild(sx);
    }
    if (Ls.partes) { c.appendChild(el('h4', '', 'Qué significa cada parte')); var g = el('div', 'parts'); Ls.partes.forEach(function (p) { g.appendChild(el('div', '', p[0])); g.appendChild(el('div', '', p[1])); }); c.appendChild(g); }
    if (Ls.qa) { c.appendChild(el('h4', '', 'Preguntas y respuestas')); var qa = el('div', 'qa'); Ls.qa.forEach(function (x) { var d = el('details'); d.appendChild(el('summary', '', x[0])); d.appendChild(el('p', '', x[1])); qa.appendChild(d); }); c.appendChild(qa); }
    if (Ls.ejemplos && Ls.ejemplos.length) {
      c.appendChild(el('h4', '', 'Pruébalo'));
      var exs = el('div', 'exs');
      Ls.ejemplos.forEach(function (e) {
        var x = el('div', 'ex'), h2 = el('div', 'hd'); h2.appendChild(el('span', '', e.t)); h2.appendChild(el('span', 'db', DATOS[e.db].nombre));
        var xb = null; h2.appendChild(btn('ghost', '🧩 Línea por línea', function () { if (xb) { xb.remove(); xb = null; } else { xb = explainBox(e.code); x.appendChild(xb); track('py_lab_explain', { leccion: id }); } }));
        h2.appendChild(btn('run', '▶ Probar', function () { tryExample(e); }));
        x.appendChild(h2); x.appendChild(codeBlock('', e.code)); exs.appendChild(x);
      });
      c.appendChild(exs);
    }
    if (Ls.equiv) {
      c.appendChild(el('h4', '', 'Lo mismo en SQL y PySpark'));
      var eq = el('div', 'equiv'), tabs = el('div', 'tabs'), pre = el('pre');
      var showEq = function (n) { pre.textContent = Ls.equiv[n][1]; tabs.querySelectorAll('button').forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === n)); }); };
      Ls.equiv.forEach(function (q, n) { var b = el('button', '', q[0]); b.type = 'button'; b.addEventListener('click', function () { showEq(n); }); tabs.appendChild(b); });
      eq.appendChild(tabs); eq.appendChild(pre); eq.appendChild(el('p', '', 'De referencia: así se escribe lo mismo en otras herramientas que vas a usar en el trabajo.')); showEq(0); c.appendChild(eq);
    }
    if (Ls.errores) { c.appendChild(el('h4', '', 'Errores comunes')); var er = el('div', 'errs'); Ls.errores.forEach(function (x) { var r = el('div', 'err'); r.appendChild(el('div', '', x[0])); r.appendChild(el('div', '', x[1])); er.appendChild(r); }); c.appendChild(er); }
    if (Ls.tip) { var tp = el('div', 'tipb'); tp.innerHTML = '<b>En el trabajo y en la entrevista:</b> ' + Ls.tip; c.appendChild(tp); }
    var qs = byTopic(id), f = el('div', 'lfoot');
    if (i > 0) f.appendChild(btn('ghost', '← ' + lessonName(LESSONS[i - 1]), function () { openLesson(LESSONS[i - 1]); }));
    if (qs.length) f.appendChild(btn('ver', 'Practicar este tema (' + doneCount(qs) + '/' + qs.length + ' retos) →', function () { practiceTopic(id); }));
    if (i < LESSONS.length - 1) f.appendChild(btn('', lessonName(LESSONS[i + 1]) + ' →', function () { openLesson(LESSONS[i + 1]); }));
    c.appendChild(f);
  }
  function tryExample(e) {
    if (e.db !== st.db) switchDb(e.db);
    setEditor(e.code); run('ejemplo');
    $('editor').closest('.card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function practiceTopic(t) {
    keepDraft(); st.view = 'retos'; st.block = String(BLOCK_OF[t].b); st.topic = t; st.level = 'all'; st.q = null; save(); applyView();
    $('listCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderGlossary() {
    var c = $('lessonCard'); clear(c);
    c.appendChild(el('span', 'kick', 'Referencia')); c.appendChild(el('h3', '', 'Glosario'));
    c.appendChild(el('p', 'note', 'Las palabras técnicas del laboratorio en una línea. En las lecciones, las palabras subrayadas con puntos muestran su definición al pasar el mouse.'));
    var inp = el('input', 'glos-search'); inp.type = 'search'; inp.placeholder = 'Buscar: merge, watermark, generador…'; c.appendChild(inp);
    var g = el('div', 'glos'); c.appendChild(g);
    var keys = Object.keys(GLOS).sort(function (a, b) { return a.localeCompare(b, 'es'); });
    var draw = function () { clear(g); var f = inp.value.trim().toLowerCase(); keys.filter(function (k) { return !f || k.indexOf(f) >= 0 || GLOS[k].toLowerCase().indexOf(f) >= 0; }).forEach(function (k) { g.appendChild(el('div', '', k.charAt(0).toUpperCase() + k.slice(1))); g.appendChild(el('div', '', GLOS[k])); }); };
    inp.addEventListener('input', draw); draw();
  }

  /* ---------- tablero de progreso ---------- */
  function barra(pct) { var b = el('span', 'pg-bar'), i = el('i'); i.style.width = pct + '%'; b.appendChild(i); return b; }
  function renderProgress() {
    var c = $('lessonCard'); clear(c);
    var tot = puntos(LESSONS), leidas = LESSONS.filter(function (i) { return st.read[i]; }).length;
    c.appendChild(el('span', 'kick', 'Tu avance'));
    c.appendChild(el('h3', '', 'Mi progreso'));
    var top = el('div', 'pg-top'), ring = el('div', 'ring'); ring.style.setProperty('--p', tot.pct); ring.appendChild(el('b', '', tot.pct + '%')); top.appendChild(ring);
    var k = el('div', 'pg-kpis');
    [[leidas + '/' + LESSONS.length, 'lecciones leídas'], [doneCount(ALL) + '/' + ALL.length, 'retos resueltos'], [LAB.path.filter(function (p) { return puntos(p.items).pct === 100; }).length + '/' + LAB.path.length, 'bloques al 100%']].forEach(function (x) { var d = el('div'); d.appendChild(el('b', '', x[0])); d.appendChild(el('span', '', x[1])); k.appendChild(d); });
    top.appendChild(k); c.appendChild(top);
    c.appendChild(el('p', 'note', 'Cada lección cuenta 1 punto al leerla y cada reto resuelto cuenta 1 punto. El porcentaje de un bloque es la suma de sus lecciones y retos. Toca un bloque para ver el detalle.'));
    LAB.path.forEach(function (blk) {
      var p = puntos(blk.items), d = el('details', 'pg-blk'); if (p.pct > 0 && p.pct < 100) d.open = true;
      var s = el('summary'); s.appendChild(el('span', '', blk.t)); s.appendChild(barra(p.pct)); s.appendChild(el('span', 'pg-pct', p.pct + '%')); d.appendChild(s);
      blk.items.forEach(function (id) {
        var qs = byTopic(id), pp = puntos([id]), r = el('div', 'pg-row');
        r.appendChild(el('span', '', st.read[id] ? '✓' : '·'));
        var nb = el('button', '', lessonName(id)); nb.type = 'button'; nb.addEventListener('click', function () { openLesson(id); }); r.appendChild(nb);
        r.appendChild(el('small', '', qs.length ? doneCount(qs) + '/' + qs.length + ' retos' : 'teoría'));
        r.appendChild(barra(pp.pct)); r.appendChild(el('span', 'pg-pct', pp.pct + '%'));
        d.appendChild(r);
      });
      c.appendChild(d);
    });
    var sig = LESSONS.filter(function (i) { return puntos([i]).pct < 100; })[0];
    if (sig) { var f = el('div', 'lfoot'); f.appendChild(btn('ver', 'Seguir donde quedé: ' + lessonName(sig) + ' →', function () { if (st.read[sig] && byTopic(sig).length) practiceTopic(sig); else openLesson(sig); })); c.appendChild(f); }
  }

  /* ---------- práctica ---------- */
  var LV = { 'Básico': ['b', 'Básico'], 'Intermedio': ['i', 'Intermedio'], 'Avanzado': ['a', 'Avanzado'] };
  function list() {
    return ALL.filter(function (q) {
      var b = BLOCK_OF[q.topic].b;
      return (st.block === 'all' || String(b) === st.block) && (st.topic === 'all' || q.topic === st.topic) && (st.level === 'all' || q.nivel === st.level);
    });
  }
  function renderFilters() {
    var sel = $('blockSel'); clear(sel);
    var o = el('option', '', 'Todos los bloques (' + ALL.length + ' retos)'); o.value = 'all'; sel.appendChild(o);
    LAB.path.forEach(function (p) { var qs = []; p.items.forEach(function (i) { qs = qs.concat(byTopic(i)); }); if (!qs.length) return; var op = el('option', '', p.t + ' · ' + doneCount(qs) + '/' + qs.length); op.value = String(p.b); sel.appendChild(op); });
    sel.value = st.block;
    var box = $('topics'); clear(box);
    var temas = st.block === 'all' ? [] : LAB.path.filter(function (p) { return String(p.b) === st.block; })[0].items.filter(function (i) { return byTopic(i).length; });
    if (st.topic !== 'all' && temas.indexOf(st.topic) < 0) st.topic = 'all';
    var mk = function (key, label, qs) {
      var b = el('button', 'chip'); b.type = 'button'; b.setAttribute('aria-pressed', String(st.topic === key));
      b.appendChild(document.createTextNode(label)); b.appendChild(el('em', '', doneCount(qs) + '/' + qs.length));
      b.addEventListener('click', function () { st.topic = key; st.q = null; save(); renderFilters(); renderList(true); });
      box.appendChild(b);
    };
    if (temas.length) { mk('all', 'Todos', list().length ? ALL.filter(function (q) { return String(BLOCK_OF[q.topic].b) === st.block; }) : []); temas.forEach(function (t) { mk(t, TOP[t][1], byTopic(t)); }); }
    var lv = $('levels'); clear(lv);
    [['all', 'Todos'], ['Básico', 'Básico'], ['Intermedio', 'Intermedio'], ['Avanzado', 'Avanzado']].forEach(function (x) {
      var b = el('button', 'chip', x[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(st.level === x[0]));
      b.addEventListener('click', function () { st.level = x[0]; st.q = null; save(); renderFilters(); renderList(true); });
      lv.appendChild(b);
    });
  }
  $('blockSel').addEventListener('change', function () { st.block = this.value; st.topic = 'all'; st.q = null; save(); renderFilters(); renderList(true); });
  function renderList(pickFirst) {
    var ol = $('qlist'); clear(ol); var qs = list();
    var n = doneCount(qs); $('progBar').style.width = (qs.length ? n * 100 / qs.length : 0) + '%'; $('progTx').textContent = n + '/' + qs.length + ' · ' + (qs.length ? Math.round(n * 100 / qs.length) : 0) + '%';
    if (!qs.length) ol.appendChild(el('li', 'empty', 'No hay retos con este filtro.'));
    if (pickFirst || !qs.some(function (q) { return q.id === st.q; })) { var first = qs.filter(function (q) { return !st.solved[q.id]; })[0] || qs[0]; if (first) selectQ(first.id, true); }
    qs.forEach(function (q, i) {
      var li = el('li'), b = el('button', st.solved[q.id] ? 'done' : ''); b.type = 'button';
      if (q.id === st.q) b.setAttribute('aria-current', 'true');
      b.appendChild(el('span', 'st', st.solved[q.id] ? '✓' : String(i + 1)));
      var tx = el('span'); tx.appendChild(el('span', 'tx', q.enunciado));
      var sm = el('small', '', TOP[q.topic][1] + ' · ' + q.nivel + ' · '); sm.appendChild(el('span', 'dbn', DATOS[q.db].nombre)); tx.appendChild(sm); b.appendChild(tx);
      b.addEventListener('click', function () { selectQ(q.id); if (window.innerWidth < 820) $('qcard').scrollIntoView({ behavior: 'smooth' }); });
      li.appendChild(b); ol.appendChild(li);
    });
  }
  function curQ() { for (var i = 0; i < ALL.length; i++) if (ALL[i].id === st.q) return ALL[i]; return list()[0] || ALL[0]; }
  function selectQ(id, silent) {
    if (!silent) keepDraft(); st.q = id; save(); hideFb(); shown = {}; stopTimer();
    var q = curQ(); if (q.db !== st.db) { st.db = q.db; save(); renderDbs(); renderSchema(); }
    if (st.view === 'retos') setEditor(st.drafts[id] || q.inicial || ''); renderCard(); if (!silent) renderList();
  }
  function fmtT(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }
  function startTimer() {
    stopTimer(); tLeft = curQ().nivel === 'Avanzado' ? 900 : curQ().nivel === 'Intermedio' ? 600 : 300;
    timer = setInterval(function () { tLeft--; var t = $('tmr'); if (t) t.textContent = fmtT(Math.max(0, tLeft)); if (tLeft <= 0) { stopTimer(); renderCard(); fb(false, 'Se acabó el tiempo', 'Ya puedes ver la pista y la solución. En una prueba real, explica hasta dónde llegaste y qué te faltaba.'); } }, 1000);
    renderCard(); track('py_lab_timer', { reto: curQ().id });
  }
  function renderCard() {
    var c = $('qcard'); clear(c);
    if (st.view === 'libre') {
      c.appendChild(el('h3', '', 'Modo libre · ' + DATOS[st.db].nombre));
      c.appendChild(el('p', 'note', 'Funciona como un cuaderno de Jupyter: las variables que creas se conservan entre ejecuciones hasta que presionas "Reiniciar variables". ' + DATOS[st.db].resumen));
      return;
    }
    var q = curQ(); if (!q) return;
    var qs = list(), idx = qs.indexOf(q);
    var meta = el('div', 'qmeta'); meta.appendChild(el('span', 'tag t', TOP[q.topic][1]));
    var lv = LV[q.nivel]; meta.appendChild(el('span', 'tag ' + lv[0], lv[1]));
    meta.appendChild(el('span', 'tag', DATOS[q.db].nombre));
    if (q.pruebas) meta.appendChild(el('span', 'tag', 'Función con pruebas'));
    if (st.solved[q.id]) meta.appendChild(el('span', 'tag ok', '✓ Resuelto'));
    if (timer) { var tm = el('span', 'timer', '⏱ '); var tt = el('span', '', fmtT(tLeft)); tt.id = 'tmr'; tm.appendChild(tt); meta.appendChild(tm); }
    meta.appendChild(el('span', 'qnum', q.id.toUpperCase() + (idx >= 0 ? ' · ' + (idx + 1) + '/' + qs.length : '')));
    c.appendChild(meta);
    c.appendChild(el('p', 'enun', q.enunciado));
    c.appendChild(el('p', 'note', q.pruebas ? 'Escribe la función: al verificar, se llama con varios casos de prueba.' : 'Guarda tu respuesta en una variable llamada resultado.'));
    var h = el('div', 'helps'), lock = !!timer;
    var bh = btn('', '💡 Pista', function () { shown.hint = !shown.hint; renderCard(); track('py_lab_hint', { reto: q.id }); }); bh.disabled = lock;
    var bs = btn('', 'Ver solución', function () { shown.sol = !shown.sol; renderCard(); track('py_lab_solution', { reto: q.id }); }); bs.disabled = lock;
    var bt = btn(timer ? 'on' : '', timer ? '⏹ Detener' : '⏱ Modo entrevista', function () { if (timer) { stopTimer(); renderCard(); } else { shown = {}; startTimer(); } });
    h.appendChild(bh); h.appendChild(bs); h.appendChild(bt);
    if (LAB.lessons[q.topic]) h.appendChild(btn('ghost', '📖 Ver la lección', function () { openLesson(q.topic); }));
    var nav = el('div', 'qnav');
    var pv = btn('ghost', '←', function () { selectQ(qs[idx - 1].id); }); pv.disabled = idx <= 0;
    var nx = btn('ghost', '→', function () { selectQ(qs[idx + 1].id); }); nx.disabled = idx < 0 || idx >= qs.length - 1;
    nav.appendChild(pv); nav.appendChild(nx); h.appendChild(nav); c.appendChild(h);
    if (shown.hint && !lock) { var r = el('div', 'reveal hint'); r.appendChild(el('b', '', 'Pista')); r.appendChild(el('div', '', q.pista)); c.appendChild(r); }
    if (shown.sol && !lock) {
      var s = el('div', 'reveal'); s.appendChild(el('b', '', 'Solución')); s.appendChild(codeBlock('', q.solucion));
      s.appendChild(btn('', 'Copiar al editor', function () { setEditor(q.solucion); keepDraft(); ed.focus(); }));
      var bx = btn('', '🧩 Explícame línea por línea', function () { shown.exp = !shown.exp; renderCard(); if (shown.exp) track('py_lab_explain', { reto: q.id }); }); bx.style.marginLeft = '8px';
      s.appendChild(bx); if (shown.exp) s.appendChild(explainBox(q.solucion)); c.appendChild(s);
    }
  }

  /* ---------- salida ---------- */
  function msg(kind, title, text) { var b = $('res'); clear(b); var m = el('div', 'msg ' + (kind || '')); m.appendChild(el('strong', '', title)); if (text) m.appendChild(el('div', '', text)); b.appendChild(m); }
  function fmt(v) { return typeof v === 'number' && !Number.isInteger(v) ? String(Math.round(v * 10000) / 10000) : String(v); }
  function tabla(v) {
    var w = el('div', 'tw'), t = el('table'), th = el('thead'), tr = el('tr');
    v.columnas.forEach(function (c) { tr.appendChild(el('th', '', c)); }); th.appendChild(tr); t.appendChild(th);
    var tb = el('tbody');
    v.filas.forEach(function (f) { var row = el('tr'); f.forEach(function (x) { row.appendChild(x === null ? el('td', 'nul', 'NaN') : el('td', typeof x === 'number' ? 'num' : '', fmt(x))); }); tb.appendChild(row); });
    t.appendChild(tb); w.appendChild(t); return w;
  }
  function mostrar(r, ms) {
    var b = $('res'); clear(b);
    if (r.stdout) b.appendChild(el('pre', 'out', r.stdout));
    if (r.error) {
      var e = el('div', 'pyerr'); e.appendChild(el('strong', '', r.error.nombre + (r.error.linea ? ' en la línea ' + r.error.linea : '')));
      if (r.error.pista) e.appendChild(el('div', '', r.error.pista));
      e.appendChild(el('code', '', r.error.mensaje)); b.appendChild(e);
      $('status').textContent = 'Error'; marcarLinea(r.error.linea); return;
    }
    marcarLinea(null);
    if (r.valor && r.valor.tipo === 'tabla') {
      b.appendChild(tabla(r.valor));
      b.appendChild(el('p', 'note', (r.valor.total > r.valor.filas.length ? 'Se muestran ' + r.valor.filas.length + ' de ' + r.valor.total.toLocaleString('es-DO') + ' filas. ' : '') + 'Forma: ' + r.valor.forma.join(' × ')));
    } else if (r.valor) b.appendChild(el('div', 'valtxt', r.valor.texto));
    if (r.figuras && r.figuras.length) { var f = el('div', 'figs'); r.figuras.forEach(function (p) { var img = el('img'); img.alt = 'Gráfico'; img.src = 'data:image/png;base64,' + p; f.appendChild(img); }); b.appendChild(f); }
    if (!r.stdout && !r.valor && !(r.figuras && r.figuras.length)) msg('', 'Listo', 'Se ejecutó sin errores. Para ver algo, escribe una variable en la última línea o usa print().');
    $('status').textContent = ms + ' ms';
  }
  function marcarLinea(n) { var g = ''; var tot = ed.value.split('\n').length; for (var i = 1; i <= tot; i++) g += (i === n ? '▶' : i) + '\n'; gut.textContent = g; }
  function setBusy(b) { ocupado = b; $('btnRun').disabled = b || !listo; $('btnVerify').disabled = b || !listo; $('btnStop').style.display = b ? '' : 'none'; }
  function run(modo) {
    if (!listo || ocupado) return; var code = ed.value; hideFb();
    if (!code.trim()) { msg('err', 'No hay nada que ejecutar', 'Escribe código en el editor.'); return; }
    setBusy(true); $('status').textContent = 'Ejecutando…'; var t0 = performance.now();
    var m = typeof modo === 'string' ? modo : (st.view === 'libre' || st.view === 'learn' ? 'libre' : 'reto');
    PY.ejecutar(st.db, code, m).then(function (r) { mostrar(r, Math.round(performance.now() - t0)); refrescarArchivos(); })
      .catch(function (e) { msg('err', 'No se pudo ejecutar', e.message); $('status').textContent = ''; })
      .then(function () { setBusy(false); });
  }
  function hideFb() { var f = $('fb'); f.className = 'fb'; clear(f); }
  function fb(ok, title, text) { var f = $('fb'); clear(f); f.className = 'fb on ' + (ok ? 'good' : 'bad'); f.appendChild(el('strong', '', title)); f.appendChild(el('div', '', text)); }
  function verify() {
    if (!listo || ocupado || st.view !== 'retos') return; var q = curQ(), code = ed.value;
    if (!code.trim()) { fb(false, 'Todavía no hay respuesta', 'Escribe tu código en el editor y vuelve a verificar.'); return; }
    setBusy(true); fb(true, 'Revisando…', q.pruebas ? 'Corriendo las pruebas de tu función.' : 'Comparando tu resultado con el esperado.');
    var spent = timer ? (q.nivel === 'Avanzado' ? 900 : q.nivel === 'Intermedio' ? 600 : 300) - tLeft : null;
    PY.verificar(q.db, code, q).then(function (r) {
      track('py_lab_verify', { reto: q.id, correcto: r.ok ? 1 : 0 });
      if (r.ok) {
        var first = !st.solved[q.id]; st.solved[q.id] = true; stopTimer(); save(); renderDbs(); renderPath(); renderFilters(); renderList(); renderCard();
        fb(true, (first ? '¡Reto resuelto! 🎉' : 'Correcto otra vez') + (spent !== null ? ' en ' + fmtT(spent) : ''), r.msg);
      } else fb(false, 'Todavía no', r.msg);
    }).catch(function (e) { fb(false, 'No se pudo verificar', e.message); }).then(function () { setBusy(false); });
    if (!q.pruebas) PY.ejecutar(q.db, code + '\nresultado', 'reto').then(function (r) { if (!r.error) mostrar(r, 0); }).catch(function () {});
  }
  var libre = {};
  var PRINCIPAL = { super: 'ventas', mlb: 'juegos', ecom: 'pedidos', clinica: 'citas', banco: 'prestamos', rrhh: 'empleados', acero: 'ordenes' };
  function libreTexto() { return libre[st.db] || '# Modo libre: escribe lo que quieras.\n# Las tablas ya están cargadas como DataFrames (mira el panel Datos).\n' + PRINCIPAL[st.db] + '.head()\n'; }
  function keepDraft() {
    if (st.view === 'retos') { var q = curQ(); if (q) { if (ed.value && ed.value !== (q.inicial || '')) st.drafts[q.id] = ed.value; else delete st.drafts[q.id]; save(); } }
    else if (st.view === 'libre') libre[st.db] = ed.value;
  }

  /* ---------- panel de datos ---------- */
  var schemaPara = null;
  function renderSchema() {
    var box = $('schema'); if (!listo) return;
    if (schemaPara === st.db) return; schemaPara = st.db;
    clear(box); box.appendChild(el('p', 'note', 'Cargando ' + DATOS[st.db].nombre + '…'));
    var base = st.db;
    PY.describir(base).then(function (tabs) {
      if (base !== st.db) return; clear(box);
      tabs.forEach(function (t) {
        var d = el('details', 'tb'), s = el('summary'); s.appendChild(document.createTextNode(t.nombre)); s.appendChild(el('small', '', t.filas.toLocaleString('es-DO') + ' filas')); d.appendChild(s);
        var ul = el('ul', 'cols');
        t.columnas.forEach(function (c) { var li = el('li'); li.appendChild(el('span', 'cn', c[0])); li.appendChild(el('span', 'ty', c[1])); li.title = 'Escribir ' + t.nombre + '["' + c[0] + '"]'; li.addEventListener('click', function () { insertText(t.nombre + '["' + c[0] + '"]'); }); ul.appendChild(li); });
        d.appendChild(ul);
        var pk = el('button', 'peek', 'Ver 10 filas'); pk.type = 'button';
        pk.addEventListener('click', function () { if (ocupado) return; setBusy(true); PY.ejecutar(base, t.nombre + '.head(10)', 'ejemplo').then(function (r) { mostrar(r, 0); $('status').textContent = t.nombre + ' · 10 filas'; }).then(function () { setBusy(false); }); });
        d.appendChild(pk); box.appendChild(d);
      });
      refrescarArchivos();
    }).catch(function (e) { clear(box); box.appendChild(el('p', 'note', 'No se pudo leer la base: ' + e.message)); schemaPara = null; });
  }
  function refrescarArchivos() {
    PY.archivos().then(function (fs) {
      var ul = $('files'); clear(ul);
      if (!fs.length) { ul.appendChild(el('li', '', 'Aparecen al abrir Supermercado o E-commerce.')); return; }
      fs.forEach(function (f) {
        var li = el('li', '', f); li.title = 'Escribir el código para leerlo';
        li.addEventListener('click', function () {
          var c = /\.csv$/.test(f) ? (f === 'productos_proveedor.csv' ? 'pd.read_csv(f"{ARCHIVOS}/' + f + '", sep=";", decimal=",")' : 'pd.read_csv(f"{ARCHIVOS}/' + f + '")') : /\.json$/.test(f) ? 'pd.read_json(f"{ARCHIVOS}/' + f + '")' : 'open(f"{ARCHIVOS}/' + f + '", encoding="utf-8").read().splitlines()';
          insertText(c, true);
        });
        ul.appendChild(li);
      });
    }).catch(function () {});
  }

  /* ---------- vistas ---------- */
  function setView(v) { keepDraft(); stopTimer(); st.view = v; save(); hideFb(); applyView(); }
  function applyView() {
    var v = st.view;
    $('mLearn').setAttribute('aria-pressed', String(v === 'learn')); $('mRetos').setAttribute('aria-pressed', String(v === 'retos')); $('mLibre').setAttribute('aria-pressed', String(v === 'libre'));
    $('pathCard').style.display = v === 'learn' ? '' : 'none'; $('listCard').style.display = v === 'retos' ? '' : 'none';
    $('lessonCard').style.display = v === 'learn' ? '' : 'none'; $('qcard').style.display = v === 'learn' ? 'none' : '';
    $('btnVerify').style.display = v === 'retos' ? '' : 'none';
    renderPath();
    if (v === 'learn') { renderLesson(); if (!ed.value) setEditor('# Pulsa "Probar" en un ejemplo de la lección,\n# o escribe tu propio código y presiona Ctrl + Enter.\n'); }
    else if (v === 'retos') { renderFilters(); renderList(); var q = curQ(); setEditor(st.drafts[q.id] || q.inicial || ''); renderCard(); }
    else { setEditor(libreTexto()); renderCard(); }
  }
  $('mLearn').addEventListener('click', function () { if (st.view !== 'learn') setView('learn'); });
  $('mRetos').addEventListener('click', function () { if (st.view !== 'retos') setView('retos'); });
  $('mLibre').addEventListener('click', function () { if (st.view !== 'libre') setView('libre'); });
  $('btnProg').addEventListener('click', function () { st.lesson = 'progreso'; save(); renderPath(); renderLesson(); $('lessonCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('btnGlos').addEventListener('click', function () { st.lesson = 'glosario'; save(); renderPath(); renderLesson(); $('lessonCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('btnRun').addEventListener('click', function () { run(); });
  $('btnVerify').addEventListener('click', verify);
  $('btnStop').addEventListener('click', function () { PY.detener(); setBusy(false); listo = false; schemaPara = null; msg('err', 'Ejecución detenida', 'Se reinició Python. Revisa si tu código tiene un bucle que nunca termina (por ejemplo, un while cuya condición no cambia).'); arrancar(); });
  $('btnClear').addEventListener('click', function () { setEditor(''); keepDraft(); hideFb(); ed.focus(); });
  $('btnReset').addEventListener('click', function () { if (!listo) return; PY.reiniciar(st.db).then(function () { msg('', 'Variables reiniciadas', 'Las tablas volvieron a su estado original y se borraron las variables que creaste.'); }); });
  $('resetProg').addEventListener('click', function () {
    if (!window.confirm('¿Borrar todo tu progreso, lecciones leídas y borradores?')) return;
    st.solved = {}; st.drafts = {}; st.read = {}; save(); renderDbs(); applyView();
  });

  /* ---------- guía rápida ---------- */
  var TOUR = [
    ['dbs', 'Elige una base de datos', '7 bases de ejemplo con datos realistas (y un poco sucios, como en la vida real). Cada tabla ya está cargada en Python como un DataFrame con su nombre.'],
    ['mLearn', 'Aprender, Practicar o Libre', 'Aprender: lecciones en orden, de cero a Data Engineer senior. Practicar: retos que se revisan solos. Libre: como un cuaderno de Jupyter.'],
    ['pathCard', 'Ruta y progreso', 'Sigue las lecciones en orden. Arriba tienes 📊 Mi progreso (tu porcentaje por bloque, lección y reto) y 📘 Glosario.'],
    ['editor', 'El editor de Python', 'Escribe tu código y presiona Ctrl + Enter. En los retos guarda tu respuesta en la variable resultado (o escribe la función que te piden) y presiona Verificar.'],
    ['schema', 'Datos y archivos', 'Aquí ves las tablas con sus columnas y tipos, y los archivos de práctica (CSV, JSON, logs) para los temas de Data Engineering.']
  ];
  var tourEls = null;
  function endTour() { if (tourEls) tourEls.forEach(function (n) { n.remove(); }); tourEls = null; try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {} }
  function tourStep(n) {
    if (st.view !== 'learn' && TOUR[n][0] === 'pathCard') setView('learn');
    if (!tourEls) { tourEls = [el('div', 'tour-bg'), el('div', 'tour-hl'), el('div', 'tour-box')]; tourEls.forEach(function (x) { document.body.appendChild(x); }); tourEls[0].addEventListener('click', endTour); }
    var target = $(TOUR[n][0]); if (TOUR[n][0] === 'editor') target = target.closest('.card'); if (TOUR[n][0] === 'mLearn') target = target.parentNode; if (TOUR[n][0] === 'schema') target = target.closest('.card');
    target.scrollIntoView({ block: 'center' });
    setTimeout(function () {
      var r = target.getBoundingClientRect(), hlb = tourEls[1], box = tourEls[2];
      hlb.style.left = (r.left - 6) + 'px'; hlb.style.top = (r.top - 6) + 'px'; hlb.style.width = (r.width + 12) + 'px'; hlb.style.height = Math.min(r.height + 12, window.innerHeight - 20) + 'px';
      clear(box); box.appendChild(el('h3', '', TOUR[n][1])); box.appendChild(el('p', '', TOUR[n][2]));
      var f = el('div', 'tf'); f.appendChild(el('span', '', (n + 1) + ' / ' + TOUR.length));
      f.appendChild(btn('ghost', 'Saltar', endTour));
      f.appendChild(btn('ver', n < TOUR.length - 1 ? 'Siguiente →' : '¡Empezar!', function () { if (n < TOUR.length - 1) tourStep(n + 1); else endTour(); }));
      box.appendChild(f);
      var below = r.bottom + 14 + 190 < window.innerHeight;
      box.style.left = Math.max(12, Math.min(r.left, window.innerWidth - box.offsetWidth - 12)) + 'px';
      box.style.top = (below ? r.bottom + 14 : Math.max(12, r.top - box.offsetHeight - 14)) + 'px';
    }, 260);
  }
  $('btnTour').addEventListener('click', function () { tourStep(0); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tourEls) endTour(); });
  document.addEventListener('click', function (e) { var d = document.querySelector('details.labs[open]'); if (d && !d.contains(e.target)) d.removeAttribute('open'); });

  /* ---------- arranque ---------- */
  PY.onEstado(function (t) { if (!listo) msg('', 'Preparando Python…', t); });
  function arrancar() {
    msg('', 'Preparando Python…', 'La primera vez se descarga Python con pandas (unos 15 MB). Después el navegador lo guarda en caché.');
    var t0 = performance.now();
    PY.iniciar().then(function () {
      listo = true; setBusy(false);
      msg('', 'Python listo en ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s', DATOS[st.db].nombre + ': ' + DATOS[st.db].resumen);
      renderSchema();
    }).catch(function (e) { msg('err', 'No se pudo iniciar Python', e.message + '. Revisa tu conexión a internet y recarga la página.'); });
  }
  renderDbs(); applyView(); arrancar();
  if (st.view === 'learn' && !st.read.intro) { st.read.intro = true; save(); renderPath(); }
  var seen = null; try { seen = localStorage.getItem(TOUR_KEY); } catch (e) {}
  if (!seen) setTimeout(function () { tourStep(0); }, 900);
})();
