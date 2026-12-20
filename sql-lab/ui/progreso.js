/* ============================================================
   ui/progreso.js  (el mismo archivo en SQL Lab y Python Lab)
   Mide el aprendizaje sin tocar el progreso que ya existe:
   - Estado de cada lección: Nuevo, En curso o Dominado.
   - Métricas por reto: intentos, resuelto al primer intento,
     pistas y soluciones vistas, tiempo hasta resolverlo.
   - Días de práctica y racha.
   - Exportar e importar el progreso de los dos laboratorios.
   Todo se guarda en el mismo objeto que ya usaba cada laboratorio
   (localStorage), agregando campos nuevos.
   ============================================================ */
(function (root) {
  'use strict';
  var CLAVES = { sql: 'sf-sqllab-v3', python: 'sf-pylab-v1' };
  var hoy = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* Agrega los campos nuevos si faltan (el progreso anterior queda igual) */
  function preparar(st) {
    st.solved = st.solved || {}; st.read = st.read || {}; st.drafts = st.drafts || {};
    st.quiz = st.quiz || {};
    var m = st.met = st.met || {};
    ['intentos', 'primero', 'pistas', 'soluciones', 'tiempo', 'dias'].forEach(function (k) { m[k] = m[k] || {}; });
    return st;
  }
  function actividad(st) { var d = hoy(); st.met.dias[d] = (st.met.dias[d] || 0) + 1; }

  /* --- eventos que registra la interfaz --- */
  var inicio = {};
  function abrirReto(st, id) { if (!st.solved[id]) inicio[id] = Date.now(); }
  function intento(st, id, ok) {
    var m = st.met; actividad(st);
    m.intentos[id] = (m.intentos[id] || 0) + 1;
    if (ok && !(id in m.primero)) {
      m.primero[id] = m.intentos[id] === 1 && !m.soluciones[id];
      if (inicio[id]) m.tiempo[id] = Math.min(Math.round((Date.now() - inicio[id]) / 1000), 3600);
    }
  }
  function pista(st, id) { st.met.pistas[id] = true; }
  function solucion(st, id) { st.met.soluciones[id] = true; }

  /* --- estado de una lección --- */
  function estado(st, id, retos) {
    var hechos = retos.filter(function (q) { return st.solved[q.id]; }).length;
    if (st.read[id] && st.quiz[id] && hechos === retos.length) return 'dominado';
    if (st.read[id] || st.quiz[id] || hechos > 0) return 'curso';
    return 'nuevo';
  }
  /* Puntos: leer = 1, comprobación aprobada = 1, cada reto resuelto = 1 */
  function puntos(st, items, retosDe, conQuiz) {
    var h = 0, t = 0;
    items.forEach(function (id) {
      var qs = retosDe(id); var q = conQuiz(id) ? 1 : 0;
      t += 1 + q + qs.length;
      h += (st.read[id] ? 1 : 0) + (q && st.quiz[id] ? 1 : 0) + qs.filter(function (x) { return st.solved[x.id]; }).length;
    });
    return { hechos: h, total: t, pct: t ? Math.round(h * 100 / t) : 0 };
  }

  /* --- métricas resumidas --- */
  function racha(st) {
    var d = new Date(), n = 0;
    if (!st.met.dias[hoy()]) d.setDate(d.getDate() - 1);         // si hoy no practicó, la racha cuenta hasta ayer
    for (;;) {
      var k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (!st.met.dias[k]) break; n++; d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function resumen(st) {
    var m = st.met, ids = Object.keys(m.primero);
    var resueltos = Object.keys(st.solved).length;
    var intentos = Object.keys(m.intentos).reduce(function (a, k) { return a + m.intentos[k]; }, 0);
    var tiempos = Object.keys(m.tiempo).map(function (k) { return m.tiempo[k]; });
    return {
      resueltos: resueltos,
      intentosPorReto: ids.length ? (ids.reduce(function (a, k) { return a + (m.intentos[k] || 1); }, 0) / ids.length) : null,
      primerIntento: ids.length ? Math.round(ids.filter(function (k) { return m.primero[k]; }).length * 100 / ids.length) : null,
      pistas: Object.keys(m.pistas).length, soluciones: Object.keys(m.soluciones).length,
      tiempoMedio: tiempos.length ? Math.round(tiempos.slice().sort(function (a, b) { return a - b; })[Math.floor(tiempos.length / 2)]) : null,
      diasActivos: Object.keys(m.dias).length, racha: racha(st), intentos: intentos,
      comprobaciones: Object.keys(st.quiz).filter(function (k) { return st.quiz[k]; }).length
    };
  }
  function ultimosDias(st, n) {
    var out = [], d = new Date();
    for (var i = n - 1; i >= 0; i--) {
      var x = new Date(d); x.setDate(d.getDate() - i);
      var k = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
      out.push([k, st.met.dias[k] || 0]);
    }
    return out;
  }

  /* --- el otro laboratorio (comparten el mismo sitio, así que comparten localStorage) --- */
  function leer(clave) { try { return preparar(JSON.parse(localStorage.getItem(clave) || '{}') || {}); } catch (e) { return preparar({}); } }
  function otro(cual) { var k = cual === 'sql' ? 'python' : 'sql'; var s = leer(CLAVES[k]); return { lab: k, resueltos: Object.keys(s.solved).length, leidas: Object.keys(s.read).length, comprobaciones: Object.keys(s.quiz).filter(function (x) { return s.quiz[x]; }).length, racha: racha(s) }; }

  /* --- exportar e importar (los dos laboratorios en un solo archivo) --- */
  function exportar() {
    var datos = { app: 'stanly06-labs', version: 1, exportado: new Date().toISOString(), sql: leer(CLAVES.sql), python: leer(CLAVES.python) };
    var blob = new Blob([JSON.stringify(datos, null, 1)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mi-progreso-labs-' + hoy() + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  /* Une el progreso importado con el actual: nunca borra lo que ya tienes */
  function unir(a, b) {
    a = preparar(a); b = preparar(b || {});
    ['solved', 'read', 'quiz'].forEach(function (k) { Object.keys(b[k]).forEach(function (x) { if (b[k][x]) a[k][x] = b[k][x]; }); });
    Object.keys(b.drafts).forEach(function (x) { if (!a.drafts[x]) a.drafts[x] = b.drafts[x]; });
    ['intentos', 'dias'].forEach(function (k) { Object.keys(b.met[k]).forEach(function (x) { a.met[k][x] = Math.max(a.met[k][x] || 0, b.met[k][x]); }); });
    ['pistas', 'soluciones'].forEach(function (k) { Object.keys(b.met[k]).forEach(function (x) { a.met[k][x] = true; }); });
    ['primero', 'tiempo'].forEach(function (k) { Object.keys(b.met[k]).forEach(function (x) { if (!(x in a.met[k])) a.met[k][x] = b.met[k][x]; }); });
    return a;
  }
  function importar(archivo, alTerminar) {
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result);
        if (d.app !== 'stanly06-labs') throw new Error('Este archivo no es un progreso de los laboratorios.');
        ['sql', 'python'].forEach(function (k) { if (d[k]) localStorage.setItem(CLAVES[k], JSON.stringify(unir(leer(CLAVES[k]), d[k]))); });
        alTerminar(null);
      } catch (e) { alTerminar(e); }
    };
    r.readAsText(archivo);
  }


  /* ================= piezas de interfaz compartidas ================= */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; }
  function boton(cls, text, fn) { var b = el('button', 'btn ' + (cls || ''), text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  var NOMBRE_ESTADO = { nuevo: 'Nuevo', curso: 'En curso', dominado: 'Dominado' };
  function chip(est) { return el('span', 'est est-' + est, NOMBRE_ESTADO[est]); }

  /* "Al terminar podrás…" + tiempo estimado */
  function objetivos(c, comp, Ls, nRetos) {
    var palabras = [].concat(Ls.facil || [], Ls.tip || [], (Ls.partes || []).map(function (p) { return p.join(' '); }), (Ls.qa || []).map(function (p) { return p.join(' '); }))
      .join(' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length;
    var min = Math.max(3, Math.round(palabras / 170 + (Ls.ejemplos || []).length * 1.5));
    var box = el('div', 'objs');
    var meta = el('div', 'objs-meta');
    meta.appendChild(el('span', '', '⏱ ~' + min + ' min de lectura'));
    if ((Ls.ejemplos || []).length) meta.appendChild(el('span', '', '▶ ' + Ls.ejemplos.length + ' ejemplo(s)'));
    if (comp) meta.appendChild(el('span', '', '✓ ' + comp.q.length + ' preguntas de comprobación'));
    if (nRetos) meta.appendChild(el('span', '', '🎯 ' + nRetos + ' retos'));
    box.appendChild(meta);
    if (comp && comp.obj) { box.appendChild(el('b', '', 'Al terminar podrás:')); var ul = el('ul'); comp.obj.forEach(function (o) { ul.appendChild(el('li', '', o)); }); box.appendChild(ul); }
    c.appendChild(box);
  }

  /* "Comprueba que entendiste": se aprueba respondiendo bien todas las preguntas */
  function quiz(c, id, comp, st, alCambiar) {
    if (!comp || !comp.q || !comp.q.length) return;
    var sec = el('div', 'quiz'); c.appendChild(sec);
    var dibujar = function (revisando) {
      while (sec.firstChild) sec.removeChild(sec.firstChild);
      var h = el('h4', '', 'Comprueba que entendiste'); sec.appendChild(h);
      if (st.quiz[id] && !revisando) {
        var ok = el('div', 'quiz-ok'); ok.appendChild(el('b', '', '✓ Comprobación aprobada'));
        ok.appendChild(boton('ghost', 'Repasar las preguntas', function () { dibujar(true); })); sec.appendChild(ok); return;
      }
      var respuestas = {}, total = comp.q.length;
      comp.q.forEach(function (q, n) {
        var box = el('div', 'qz'); box.appendChild(el('p', 'qz-p', (n + 1) + '. ' + q[0]));
        var ops = el('div', 'qz-ops'), exp = el('div', 'qz-exp');
        q[1].forEach(function (op, j) {
          var b = el('button', 'qz-op', op); b.type = 'button';
          b.addEventListener('click', function () {
            if (n in respuestas) return;
            respuestas[n] = j === q[2];
            ops.querySelectorAll('button').forEach(function (x, k) { x.disabled = true; if (k === q[2]) x.classList.add('bien'); else if (k === j) x.classList.add('mal'); });
            exp.textContent = (respuestas[n] ? '¡Correcto! ' : 'No exactamente. ') + q[3]; exp.className = 'qz-exp on ' + (respuestas[n] ? 'bien' : 'mal');
            if (Object.keys(respuestas).length === total) {
              var todas = Object.keys(respuestas).every(function (k) { return respuestas[k]; });
              st.met.quiz = st.met.quiz || {}; st.met.quiz[id] = (st.met.quiz[id] || 0) + 1;
              var r = el('div', 'quiz-fin ' + (todas ? 'bien' : 'mal'));
              if (todas) { st.quiz[id] = true; actividad(st); r.appendChild(el('b', '', '¡Comprobación aprobada! 🎉')); r.appendChild(el('span', '', ' Este punto ya cuenta en tu progreso.')); }
              else { r.appendChild(el('b', '', 'Casi.')); r.appendChild(el('span', '', ' Repasa la explicación y vuelve a intentarlo. ')); r.appendChild(boton('', 'Intentar de nuevo', function () { dibujar(true); })); }
              sec.appendChild(r); alCambiar();
            }
          });
          ops.appendChild(b);
        });
        box.appendChild(ops); box.appendChild(exp); sec.appendChild(box);
      });
    };
    dibujar(false);
  }

  /* Tablero "Mi progreso" */
  function fmtSeg(s) { if (s === null) return '—'; return s < 60 ? s + ' s' : Math.round(s / 60) + ' min'; }
  function tablero(c, x) {
    var st = x.st, P = function (items) { return puntos(st, items, x.retosDe, x.conQuiz); };
    var tot = P(x.lecciones), r = resumen(st);
    var dominadas = x.lecciones.filter(function (i) { return estado(st, i, x.retosDe(i)) === 'dominado'; }).length;
    c.appendChild(el('span', 'kick', 'Tu avance')); c.appendChild(el('h3', '', 'Mi progreso'));
    var top = el('div', 'pg-top'), ring = el('div', 'ring'); ring.style.setProperty('--p', tot.pct); ring.appendChild(el('b', '', tot.pct + '%')); top.appendChild(ring);
    var k = el('div', 'pg-kpis');
    [[x.lecciones.filter(function (i) { return st.read[i]; }).length + '/' + x.lecciones.length, 'lecciones leídas'],
     [r.comprobaciones + '/' + x.lecciones.filter(x.conQuiz).length, 'comprobaciones'],
     [x.resueltos() + '/' + x.totalRetos, 'retos resueltos'],
     [dominadas + '/' + x.lecciones.length, 'lecciones dominadas'],
     [r.racha + (r.racha === 1 ? ' día' : ' días'), 'racha actual'],
     [r.diasActivos, 'días de práctica']].forEach(function (v) { var d = el('div'); d.appendChild(el('b', '', String(v[0]))); d.appendChild(el('span', '', v[1])); k.appendChild(d); });
    top.appendChild(k); c.appendChild(top);

    c.appendChild(el('h4', '', 'Cómo estás aprendiendo'));
    var m = el('div', 'pg-kpis pg-met');
    [[r.primerIntento === null ? '—' : r.primerIntento + '%', 'resueltos al primer intento'],
     [r.intentosPorReto === null ? '—' : r.intentosPorReto.toFixed(1), 'intentos por reto'],
     [fmtSeg(r.tiempoMedio), 'tiempo típico por reto'],
     [r.pistas, 'pistas usadas'], [r.soluciones, 'soluciones vistas'], [r.intentos, 'verificaciones']].forEach(function (v) { var d = el('div'); d.appendChild(el('b', '', String(v[0]))); d.appendChild(el('span', '', v[1])); m.appendChild(d); });
    c.appendChild(m);
    var cal = el('div', 'pg-cal'); cal.setAttribute('aria-label', 'Actividad de los últimos 28 días');
    ultimosDias(st, 28).forEach(function (d) { var s = el('span', 'lv' + Math.min(4, Math.ceil(d[1] / 3))); s.title = d[0] + ': ' + d[1] + ' actividad(es)'; cal.appendChild(s); });
    var calw = el('div', 'pg-calw'); calw.appendChild(el('small', '', 'Últimos 28 días')); calw.appendChild(cal); c.appendChild(calw);

    c.appendChild(el('p', 'note', 'Cómo se calcula: leer una lección = 1 punto, aprobar su comprobación = 1 punto y cada reto resuelto = 1 punto. Una lección está Dominada cuando la leíste, aprobaste la comprobación y resolviste todos sus retos.'));
    x.ruta.forEach(function (blk) {
      var p = P(blk.items), d = el('details', 'pg-blk'); if (p.pct > 0 && p.pct < 100) d.open = true;
      var s = el('summary'); s.appendChild(el('span', '', blk.t)); var bar = el('span', 'pg-bar'), i = el('i'); i.style.width = p.pct + '%'; bar.appendChild(i); s.appendChild(bar); s.appendChild(el('span', 'pg-pct', p.pct + '%')); d.appendChild(s);
      blk.items.forEach(function (id) {
        var qs = x.retosDe(id), pp = P([id]), row = el('div', 'pg-row');
        row.appendChild(chip(estado(st, id, qs)));
        var nb = el('button', '', x.nombre(id)); nb.type = 'button'; nb.addEventListener('click', function () { x.abrir(id); }); row.appendChild(nb);
        row.appendChild(el('small', '', (x.conQuiz(id) ? (st.quiz[id] ? '✓ comprob. · ' : '○ comprob. · ') : '') + (qs.length ? qs.filter(function (q) { return st.solved[q.id]; }).length + '/' + qs.length + ' retos' : 'teoría')));
        var b2 = el('span', 'pg-bar'), i2 = el('i'); i2.style.width = pp.pct + '%'; b2.appendChild(i2); row.appendChild(b2); row.appendChild(el('span', 'pg-pct', pp.pct + '%'));
        d.appendChild(row);
      });
      c.appendChild(d);
    });
    var o = otro(x.cual);
    var ob = el('div', 'pg-otro');
    ob.appendChild(el('b', '', (o.lab === 'sql' ? 'SQL Lab' : 'Python Lab') + ': '));
    ob.appendChild(document.createTextNode(o.leidas + ' lecciones leídas · ' + o.comprobaciones + ' comprobaciones · ' + o.resueltos + ' retos resueltos. '));
    var a = el('a', '', 'Abrir →'); a.href = o.lab === 'sql' ? '../sql-lab/' : '../python-lab/'; ob.appendChild(a); c.appendChild(ob);

    var f = el('div', 'lfoot');
    var sig = x.lecciones.filter(function (i) { return estado(st, i, x.retosDe(i)) !== 'dominado'; })[0];
    if (sig) f.appendChild(boton('ver', 'Seguir donde quedé: ' + x.nombre(sig) + ' →', function () { if (st.read[sig] && (!x.conQuiz(sig) || st.quiz[sig]) && x.retosDe(sig).length) x.practicar(sig); else x.abrir(sig); }));
    f.appendChild(boton('ghost', '⬇ Exportar mi progreso', exportar));
    var inp = el('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none';
    inp.addEventListener('change', function () { if (!inp.files[0]) return; importar(inp.files[0], function (e) { if (e) window.alert('No se pudo importar: ' + e.message); else { window.alert('Progreso importado. La página se va a recargar.'); location.reload(); } }); });
    f.appendChild(inp); f.appendChild(boton('ghost', '⬆ Importar', function () { inp.click(); }));
    c.appendChild(f);
    c.appendChild(el('p', 'note', 'Tu progreso se guarda solo en este navegador. Para pasarlo a otra computadora o al celular: Exportar aquí e Importar allá (incluye SQL Lab y Python Lab). Importar nunca borra lo que ya tienes: suma los dos.'));
  }

  root.LABPROG = { preparar: preparar, actividad: actividad, abrirReto: abrirReto, intento: intento, pista: pista, solucion: solucion,
    estado: estado, puntos: puntos, chip: chip, objetivos: objetivos, quiz: quiz, tablero: tablero, resumen: resumen, ultimosDias: ultimosDias, otro: otro, exportar: exportar, importar: importar, unir: unir, CLAVES: CLAVES };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LABPROG;
})(typeof window !== 'undefined' ? window : globalThis);
