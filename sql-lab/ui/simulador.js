/* ============================================================
   ui/simulador.js  (el mismo archivo en SQL Lab y Python Lab)
   Simulador de entrevista: retos al azar sin pistas ni solución,
   un caso de diseño con autoevaluación por rúbrica, cronómetro
   global y resultado final con recomendaciones.
   El estado se guarda en localStorage (clave propia de cada lab)
   y no toca el progreso, salvo marcar como resuelto lo que
   resuelvas, igual que en el modo Retos.
   ============================================================ */
(function (root) {
  'use strict';
  const doc = root.document;
  const S = {};
  let api = null, st = { hist: [] }, tick = null, bar = null, confirmar = false;

  const mk = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const boton = (cls, txt, fn) => { const b = mk('button', 'btn ' + (cls || ''), txt); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const azar = arr => arr[Math.floor(Math.random() * arr.length)];
  const mezclar = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function cargar() { try { st = JSON.parse(root.localStorage.getItem(api.clave)) || {}; } catch (e) { st = {}; } st.hist = st.hist || []; }
  function guardar() { try { root.localStorage.setItem(api.clave, JSON.stringify(st)); } catch (e) {} }
  const restante = () => (st.act.fin - Date.now()) / 1000;
  const lenguaje = () => api.lab === 'sql' ? 'SQL' : 'Python';

  /* Plan de retos por nivel objetivo */
  const PLAN = {
    sql: { 'Semi-senior': ['Intermedio', 'Intermedio', 'Avanzado'], 'Senior': ['Intermedio', 'Avanzado', 'Avanzado'] },
    py: { 'Semi-senior': ['Intermedio', 'Intermedio'], 'Senior': ['Intermedio', 'Avanzado'] }
  };

  function elegirRetos(nivel) {
    const usados = {};
    return PLAN[api.lab][nivel].map(nv => {
      const pool = api.retos.filter(q => q.nivel === nv && !usados[q.id]);
      const nuevos = pool.filter(q => !api.resuelto(q.id));
      const q = azar(nuevos.length ? nuevos : pool); usados[q.id] = true; return q.id;
    });
  }
  function elegirCaso(rol, nivel) {
    const B = root.LABBANCO; let pool = B.casos.filter(k => k.rol === rol);
    if (rol === 'DE' && nivel === 'Semi-senior') pool = pool.filter(k => k.nivel !== 'Senior');
    if (rol === 'DE' && nivel === 'Senior') pool = pool.filter(k => k.nivel === 'Senior');
    return azar(mezclar(pool.length ? pool : B.casos)).id;
  }

  /* ---------- ciclo del simulacro ---------- */
  function empezar(cfg) {
    const items = elegirRetos(cfg.nivel).map(id => ({ tipo: 'reto', id: id, ok: false, intentos: 0, t: null }));
    items.push({ tipo: 'caso', id: elegirCaso(cfg.rol, cfg.nivel), notas: '', revelado: false, checks: [] });
    const ahora = Date.now();
    st.act = { inicio: ahora, fin: ahora + cfg.min * 60000, nivel: cfg.nivel, rol: cfg.rol, min: cfg.min, items: items, paso: 0 };
    st.ult = null; guardar(); correr(); ir(0);
    if (api.track) api.track('simulacro_inicio', { nivel: cfg.nivel, rol: cfg.rol, minutos: cfg.min });
  }
  function correr() {
    if (tick) clearInterval(tick);
    tick = setInterval(() => { if (!st.act) return; if (restante() <= 0) terminar(true); else pintarBarra(); }, 1000);
    pintarBarra();
  }
  function ir(i) {
    st.act.paso = i; guardar(); confirmar = false;
    const it = st.act.items[i];
    if (it.tipo === 'reto') api.irReto(it.id); else api.abrirSim();
    pintarBarra();
  }
  function terminar(porTiempo) {
    if (!st.act) return;
    const a = st.act, caso = a.items.find(x => x.tipo === 'caso');
    const k = root.LABBANCO.casos.find(x => x.id === caso.id);
    const retos = a.items.filter(x => x.tipo === 'reto');
    const pCaso = caso.revelado ? caso.checks.length / k.rubrica.length : 0;
    const puntaje = Math.round(100 * (retos.filter(x => x.ok).length + pCaso) / a.items.length);
    const usado = Math.min(a.min * 60, Math.round((Date.now() - a.inicio) / 1000));
    st.ult = { fecha: new Date().toISOString(), nivel: a.nivel, rol: a.rol, min: a.min, usado: usado, puntaje: puntaje, porTiempo: !!porTiempo, items: a.items };
    st.hist.unshift({ fecha: st.ult.fecha, nivel: a.nivel, rol: a.rol, puntaje: puntaje, usado: usado });
    st.hist = st.hist.slice(0, 10);
    st.act = null; guardar();
    if (tick) clearInterval(tick); tick = null;
    if (bar) { bar.remove(); bar = null; }
    doc.body.classList.remove('sim-on');
    if (api.track) api.track('simulacro_fin', { nivel: a.nivel, puntaje: puntaje });
    api.abrirSim();
  }

  /* ---------- barra fija mientras dura el simulacro ---------- */
  function pintarBarra() {
    if (!st.act) return;
    if (!bar) { bar = mk('div', 'sim-bar'); bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Simulacro de entrevista'); doc.body.appendChild(bar); doc.body.classList.add('sim-on'); }
    while (bar.firstChild) bar.removeChild(bar.firstChild);
    const a = st.act, r = restante();
    bar.appendChild(mk('span', 'sim-tit', '🎯 Simulacro · ' + a.nivel));
    const chips = mk('span', 'sim-items');
    a.items.forEach((it, i) => {
      const ok = it.tipo === 'reto' ? it.ok : it.revelado;
      const b = mk('button', 'sim-chip' + (i === a.paso ? ' on' : '') + (ok ? ' ok' : ''), (ok ? '✓ ' : (i + 1) + ' ') + (it.tipo === 'reto' ? lenguaje() : 'Diseño'));
      b.type = 'button'; b.title = it.tipo === 'reto' ? 'Reto ' + it.id.toUpperCase() : 'Caso de diseño'; b.addEventListener('click', () => ir(i)); chips.appendChild(b);
    });
    bar.appendChild(chips);
    bar.appendChild(mk('span', 'sim-t' + (r < 300 ? ' poco' : ''), '⏱ ' + mmss(r)));
    if (a.paso < a.items.length - 1) bar.appendChild(boton('sim-btn', 'Siguiente →', () => ir(a.paso + 1)));
    bar.appendChild(boton('sim-btn fin', confirmar ? '¿Seguro? Terminar' : 'Terminar', () => { if (confirmar) terminar(false); else { confirmar = true; pintarBarra(); setTimeout(() => { confirmar = false; pintarBarra(); }, 4000); } }));
  }

  /* ---------- API para app.js ---------- */
  S.init = function (a) {
    api = a; cargar();
    if (st.act) { if (restante() <= 0) terminar(true); else correr(); }
  };
  S.activo = () => !!(st && st.act);
  S.bloquea = id => S.activo() && st.act.items.some(x => x.tipo === 'reto' && x.id === id);
  S.resultado = function (id, ok) {
    if (!S.activo()) return;
    const it = st.act.items.find(x => x.tipo === 'reto' && x.id === id);
    if (!it || it.ok) return;
    it.intentos++;
    if (ok) it.t = Math.round((Date.now() - st.act.inicio) / 1000);
    it.ok = !!ok; guardar(); pintarBarra();
  };

  /* ---------- vista dentro de la lección "simulador" ---------- */
  S.render = function (c) {
    const box = mk('div', 'sim'); c.appendChild(box);
    if (st.act) { const it = st.act.items[st.act.paso]; if (it.tipo === 'caso') vistaCaso(box, it); else vistaEnCurso(box); return; }
    if (st.ult) vistaResultado(box, st.ult);
    vistaConfig(box);
    if (st.hist.length) vistaHistorial(box);
  };

  function vistaConfig(box) {
    const cfg = { nivel: 'Semi-senior', rol: 'DE', min: 45 };
    const p = mk('div', 'sim-cfg');
    p.appendChild(mk('h4', '', st.ult ? 'Otro simulacro' : 'Configura tu simulacro'));
    const grupo = (nombre, clave, ops, etiquetas) => {
      const g = mk('div', 'bk-grp'); g.appendChild(mk('span', 'bk-lbl', nombre));
      ops.forEach((o, i) => { const b = mk('button', 'bk-chip', etiquetas ? etiquetas[i] : o); b.type = 'button'; b.setAttribute('aria-pressed', String(cfg[clave] === o));
        b.addEventListener('click', () => { cfg[clave] = o; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); resumen(); }); g.appendChild(b); });
      p.appendChild(g);
    };
    grupo('Nivel', 'nivel', ['Semi-senior', 'Senior']);
    grupo('Rol', 'rol', ['DE', 'DA'], ['Data Engineer', 'Data Analyst']);
    grupo('Tiempo', 'min', [45, 60], ['45 min', '60 min']);
    const res = mk('p', 'sim-res'); p.appendChild(res);
    const resumen = () => {
      const n = PLAN[api.lab][cfg.nivel];
      res.textContent = 'Tendrás ' + n.length + ' retos de ' + lenguaje() + ' (' + n.join(', ').toLowerCase() + ') y 1 caso de diseño' + (cfg.rol === 'DA' ? ' de análisis' : '') + ', en ' + cfg.min + ' minutos. Sin pistas ni soluciones en los retos del simulacro.';
    };
    resumen();
    p.appendChild(boton('run', '▶ Empezar simulacro', () => empezar(cfg)));
    box.appendChild(p);
  }

  function vistaEnCurso(box) {
    const a = st.act;
    box.appendChild(mk('h4', '', 'Simulacro en curso'));
    box.appendChild(mk('p', '', 'Te quedan ' + mmss(restante()) + '. Usa la barra de abajo para moverte entre las preguntas.'));
    box.appendChild(boton('run', 'Ir a la pregunta actual', () => ir(a.paso)));
  }

  function vistaCaso(box, it) {
    const k = root.LABBANCO.casos.find(x => x.id === it.id);
    box.appendChild(mk('h4', '', 'Caso de diseño: ' + k.titulo));
    box.appendChild(mk('p', 'sim-enun', k.enunciado));
    const plan = mk('ol', 'bk-check');
    root.LABBANCO.planCaso.forEach(x => { const li = mk('li'); li.appendChild(mk('b', '', x[0])); li.appendChild(doc.createTextNode(x[1])); plan.appendChild(li); });
    box.appendChild(plan);
    box.appendChild(mk('div', 'bk-h', 'Tu respuesta (preguntas, supuestos, estimación, arquitectura, modelo, calidad, compromisos)'));
    const ta = mk('textarea', 'sim-notas'); ta.value = it.notas || ''; ta.rows = 12;
    ta.placeholder = '1. Preguntas que haría…\n2. Supuestos…\n3. Estimación…\n4. Arquitectura…';
    ta.addEventListener('input', () => { it.notas = ta.value; guardar(); });
    box.appendChild(ta);
    if (!it.revelado) {
      box.appendChild(mk('p', 'note', 'Escríbelo o dilo en voz alta como si estuvieras frente al entrevistador. Cuando termines, compara con la respuesta modelo y califícate con honestidad.'));
      box.appendChild(boton('run', 'Terminé mi diseño: ver la respuesta modelo', () => { it.revelado = true; guardar(); pintarBarra(); api.abrirSim(); }));
      return;
    }
    box.appendChild(mk('h4', '', 'Respuesta modelo'));
    box.appendChild(root.LABBANCO.cuerpoCaso(k, { sinEnunciado: true, sinRubrica: true }));
    box.appendChild(mk('h4', '', 'Rúbrica: marca solo lo que de verdad incluiste'));
    const r = mk('div', 'sim-rub');
    k.rubrica.forEach((t, i) => {
      const l = mk('label', 'sim-ck'), cb = mk('input'); cb.type = 'checkbox'; cb.checked = it.checks.indexOf(i) >= 0;
      cb.addEventListener('change', () => { it.checks = it.checks.filter(x => x !== i); if (cb.checked) it.checks.push(i); guardar(); cuenta.textContent = it.checks.length + ' de ' + k.rubrica.length; });
      l.appendChild(cb); l.appendChild(doc.createTextNode(' ' + t)); r.appendChild(l);
    });
    const cuenta = mk('p', 'sim-res', it.checks.length + ' de ' + k.rubrica.length);
    box.appendChild(r); box.appendChild(cuenta);
    box.appendChild(boton('run', 'Terminar simulacro y ver mi resultado', () => terminar(false)));
  }

  function vistaResultado(box, u) {
    const p = mk('div', 'sim-out');
    const v = u.puntaje >= 85 ? ['ok', 'Listo para el nivel ' + u.nivel.toLowerCase() + '. Repite otro simulacro en unos días para confirmarlo.']
      : u.puntaje >= 60 ? ['mid', 'Cerca del nivel ' + u.nivel.toLowerCase() + '. Repasa los temas marcados abajo y vuelve a intentarlo.']
      : ['low', 'Todavía no. Practica los temas marcados con pistas y vuelve a intentarlo' + (u.nivel === 'Senior' ? '; prueba también el nivel semi-senior.' : '.')];
    const top = mk('div', 'sim-score ' + v[0]);
    top.appendChild(mk('span', 'sim-num', u.puntaje + '%'));
    const tx = mk('div'); tx.appendChild(mk('b', '', 'Resultado del simulacro · ' + u.nivel + ' · ' + (u.rol === 'DA' ? 'Data Analyst' : 'Data Engineer')));
    tx.appendChild(mk('div', '', v[1]));
    tx.appendChild(mk('small', '', (u.porTiempo ? 'Se acabó el tiempo. ' : '') + 'Tiempo usado: ' + mmss(u.usado) + ' de ' + u.min + ':00.'));
    top.appendChild(tx); p.appendChild(top);
    const ul = mk('ul', 'sim-lista');
    u.items.forEach(it => {
      const li = mk('li');
      if (it.tipo === 'reto') {
        const q = api.retos.find(x => x.id === it.id) || { topic: '', nivel: '' };
        li.appendChild(mk('span', it.ok ? 'sim-ok' : 'sim-no', it.ok ? '✓' : '✗'));
        li.appendChild(doc.createTextNode(' ' + lenguaje() + ' ' + it.id.toUpperCase() + ' · ' + api.tema(q.topic) + ' · ' + q.nivel + ' — ' + (it.ok ? 'resuelto (minuto ' + mmss(it.t) + ')' : 'no resuelto' + (it.intentos ? ', ' + it.intentos + ' intento(s)' : ''))));
        if (!it.ok && api.tieneLeccion(q.topic)) li.appendChild(boton('ghost sim-rep', '📖 Repasar', () => api.abrirLeccion(q.topic)));
      } else {
        const k = root.LABBANCO.casos.find(x => x.id === it.id);
        const n = it.revelado ? it.checks.length : 0;
        li.appendChild(mk('span', n >= 6 ? 'sim-ok' : 'sim-no', n >= 6 ? '✓' : '✗'));
        li.appendChild(doc.createTextNode(' Diseño: ' + k.titulo + ' — ' + (it.revelado ? n + ' de ' + k.rubrica.length + ' puntos de la rúbrica' : 'no completado')));
        const falta = k.rubrica.filter((t, i) => it.checks.indexOf(i) < 0);
        if (it.revelado && falta.length) { const f = mk('ul', 'bk-ul sim-falta'); falta.forEach(t => f.appendChild(mk('li', '', 'Para mejorar: ' + t))); li.appendChild(f); }
      }
      ul.appendChild(li);
    });
    p.appendChild(ul);
    box.appendChild(p);
  }

  function vistaHistorial(box) {
    box.appendChild(mk('h4', '', 'Tus últimos simulacros'));
    const t = mk('table', 'sim-hist'), h = mk('tr');
    ['Fecha', 'Nivel', 'Rol', 'Tiempo', 'Puntaje'].forEach(x => h.appendChild(mk('th', '', x))); t.appendChild(h);
    st.hist.forEach(x => {
      const r = mk('tr');
      [new Date(x.fecha).toLocaleDateString('es-DO', { day: '2-digit', month: 'short' }) + ' ' + new Date(x.fecha).toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' }), x.nivel, x.rol, mmss(x.usado), x.puntaje + '%'].forEach(v => r.appendChild(mk('td', '', v)));
      t.appendChild(r);
    });
    box.appendChild(t);
  }

  root.LABSIM = S;

  /* ---------- lección en la ruta (al final de "Entrevista técnica") ---------- */
  const LAB = root.LAB;
  if (LAB && LAB.lessons && LAB.path) {
    LAB.lessons.simulador = {
      titulo: 'Simulador de entrevista con cronómetro',
      facil: [
        'Aquí practicas como en una entrevista real: <b>sin pistas, sin soluciones y con el reloj corriendo</b>. El simulador elige retos al azar (prefiere los que no has resuelto) y un caso de diseño que debes resolver y luego calificar con una rúbrica.',
        'Elige el nivel (semi-senior o senior), el rol (Data Engineer o Data Analyst) y el tiempo. Mientras dura el simulacro verás una barra abajo con el reloj y las preguntas; puedes saltar entre ellas. Al final recibes un puntaje, lo que te faltó y a qué lección volver.',
        'Consejo: habla en voz alta mientras resuelves, como lo harías con el entrevistador. Si te trabas en un reto, pasa al siguiente y regresa después: en la entrevista real también se administra el tiempo.'
      ],
      sim: true,
      tip: 'Haz un simulacro por semana y compara tus puntajes en el historial. Cuando pases de 85% dos veces seguidas en un nivel, sube al siguiente.'
    };
    const ent = LAB.path.find(p => p.t === 'Entrevista técnica');
    if (ent && ent.items.indexOf('simulador') < 0) ent.items.push('simulador');
  }
})(typeof window !== 'undefined' ? window : globalThis);
