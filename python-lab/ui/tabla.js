/* ============================================================
   ui/tabla.js  (el mismo archivo en SQL Lab y Python Lab)
   Mejora la tabla de resultados:
   - Encabezados alineados con sus datos (números a la derecha).
   - Ancho de columnas ajustable: arrastra el borde derecho de
     un encabezado (doble clic lo devuelve al ancho automático).
   - Barra de desplazamiento también arriba de la tabla.
   - Tamaño del texto con A− / A+ (se recuerda en este navegador).
   ============================================================ */
(function (root) {
  'use strict';
  var CLAVE = 'sf-labs-tabla-fs', MIN = 11, MAX = 17;
  var fs = 13; try { fs = +localStorage.getItem(CLAVE) || 13; } catch (e) {}

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }

  function mejorar(tw) {
    var t = tw.querySelector('table'); if (!t || tw.dataset.ok) return; tw.dataset.ok = '1';
    var ths = Array.prototype.slice.call(t.querySelectorAll('thead th')), filas = t.querySelectorAll('tbody tr');
    t.style.fontSize = fs + 'px';

    /* 1. Alinear: una columna es numérica si la mayoría de sus celdas con valor son números */
    ths.forEach(function (th, i) {
      var num = 0, txt = 0;
      for (var r = 0; r < filas.length && r < 100; r++) { var td = filas[r].children[i]; if (!td || td.classList.contains('nul')) continue; if (td.classList.contains('num')) num++; else txt++; }
      if (num > txt) { th.classList.add('num'); for (var k = 0; k < filas.length; k++) { var c = filas[k].children[i]; if (c) c.classList.add('alnum'); } }
    });
    /* el texto completo aparece al pasar el mouse si la celda queda recortada */
    t.querySelectorAll('td, th').forEach(function (c) { if (!c.title) c.title = c.textContent; });

    /* 2. Barra superior y controles */
    var barra = el('div', 'tw-bar');
    var info = el('span', 'tw-info', '↔ Arrastra el borde de un encabezado para ajustar el ancho');
    var menos = el('button', 'tw-btn', 'A−'), mas = el('button', 'tw-btn', 'A+'), auto = el('button', 'tw-btn', 'Ancho automático');
    [menos, mas, auto].forEach(function (b) { b.type = 'button'; });
    menos.title = 'Texto más pequeño'; mas.title = 'Texto más grande';
    var grupo = el('span', 'tw-grp'); grupo.appendChild(auto); grupo.appendChild(menos); grupo.appendChild(mas);
    barra.appendChild(info); barra.appendChild(grupo);
    var arriba = el('div', 'tw-top'), relleno = el('div'); arriba.appendChild(relleno);
    tw.parentNode.insertBefore(barra, tw); tw.parentNode.insertBefore(arriba, tw);

    var cols = null;
    function medirFijo() {
      /* fija los anchos actuales con <colgroup> para poder ajustarlos uno por uno */
      var anchos = ths.map(function (th) { return Math.max(56, Math.ceil(th.getBoundingClientRect().width)); });
      var cg = t.querySelector('colgroup'); if (cg) cg.remove();
      cg = el('colgroup'); cols = anchos.map(function (w) { var c = el('col'); c.style.width = w + 'px'; cg.appendChild(c); return c; });
      t.insertBefore(cg, t.firstChild); t.style.tableLayout = 'fixed'; t.style.width = total() + 'px'; t.classList.add('fija');
      sync();
    }
    function total() { return cols.reduce(function (a, c) { return a + parseFloat(c.style.width); }, 0); }
    function sync() { relleno.style.width = t.scrollWidth + 'px'; arriba.style.display = t.scrollWidth > tw.clientWidth + 2 ? '' : 'none'; }
    function automatico() { var cg = t.querySelector('colgroup'); if (cg) cg.remove(); cols = null; t.style.tableLayout = ''; t.style.width = ''; t.classList.remove('fija'); requestAnimationFrame(function () { medirFijo(); }); }

    /* 3. Asas para cambiar el ancho */
    ths.forEach(function (th, i) {
      var asa = el('span', 'rz'); asa.title = 'Arrastra para cambiar el ancho · doble clic: ajustar al contenido'; th.appendChild(asa);
      asa.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation(); if (!cols) medirFijo();
        var x0 = e.clientX, w0 = parseFloat(cols[i].style.width); asa.setPointerCapture(e.pointerId); th.classList.add('rzing');
        var mover = function (ev) { cols[i].style.width = Math.max(48, w0 + ev.clientX - x0) + 'px'; t.style.width = total() + 'px'; sync(); };
        var soltar = function () { asa.removeEventListener('pointermove', mover); asa.removeEventListener('pointerup', soltar); th.classList.remove('rzing'); };
        asa.addEventListener('pointermove', mover); asa.addEventListener('pointerup', soltar);
      });
      asa.addEventListener('dblclick', function (e) {
        e.stopPropagation(); if (!cols) medirFijo();
        var maxw = th.scrollWidth; for (var r = 0; r < filas.length && r < 300; r++) { var td = filas[r].children[i]; if (td) maxw = Math.max(maxw, td.scrollWidth); }
        cols[i].style.width = Math.min(600, maxw + 26) + 'px'; t.style.width = total() + 'px'; sync();
      });
    });

    /* 4. Las dos barras de desplazamiento se mueven juntas */
    var bloqueo = false;
    arriba.addEventListener('scroll', function () { if (bloqueo) { bloqueo = false; return; } bloqueo = true; tw.scrollLeft = arriba.scrollLeft; });
    tw.addEventListener('scroll', function () { if (bloqueo) { bloqueo = false; return; } bloqueo = true; arriba.scrollLeft = tw.scrollLeft; });

    function tam(d) { fs = Math.min(MAX, Math.max(MIN, fs + d)); try { localStorage.setItem(CLAVE, fs); } catch (e) {} t.style.fontSize = fs + 'px'; automatico(); }
    menos.addEventListener('click', function () { tam(-1); });
    mas.addEventListener('click', function () { tam(1); });
    auto.addEventListener('click', automatico);

    requestAnimationFrame(medirFijo);
    if (root.ResizeObserver) new ResizeObserver(sync).observe(tw);
  }
  root.LABTABLA = { mejorar: mejorar };
})(window);
