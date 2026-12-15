/* ============================================================
   motor/python.js
   Puente entre la página y el trabajador de Python (worker.js).
   Cada pedido lleva un número; la respuesta vuelve con el mismo
   número. Si el código tarda demasiado (por ejemplo, un bucle
   infinito), se puede detener: se apaga el trabajador y se crea
   uno nuevo.
   ============================================================ */
(function (root) {
  'use strict';
  let w = null, sig = 1, pendientes = {}, alEstado = function () {};
  function crear() {
    var local = new URLSearchParams(location.search).get('pyodide');
    w = new Worker('motor/worker.js?v=20261215a' + (local ? '&pyodide=' + encodeURIComponent(local) : ''), { type: 'module' });
    w.onmessage = function (e) {
      const m = e.data;
      if (m.tipo === 'estado') { alEstado(m.texto); return; }
      const p = pendientes[m.id]; if (!p) return;
      delete pendientes[m.id];
      if (m.ok) p.ok(m.r); else p.mal(new Error(m.error));
    };
    w.onerror = function (e) { Object.values(pendientes).forEach(p => p.mal(new Error(e.message || 'Error en el motor de Python'))); pendientes = {}; };
  }
  function pedir(msg) {
    if (!w) crear();
    return new Promise(function (ok, mal) { const id = sig++; pendientes[id] = { ok, mal }; w.postMessage(Object.assign({ id }, msg)); });
  }
  root.LABPY = {
    onEstado: function (f) { alEstado = f; },
    iniciar: function () { return pedir({ tipo: 'listo' }); },
    ejecutar: function (base, codigo, modo) { return pedir({ tipo: 'ejecutar', base, codigo, modo }); },
    verificar: function (base, codigo, reto) { return pedir({ tipo: 'verificar', base, codigo, reto: { solucion: reto.solucion, pruebas: reto.pruebas || null, solucion_compara: reto.solucion_compara !== false, ordenado: !!reto.ordenado } }); },
    describir: function (base) { return pedir({ tipo: 'describir', base }); },
    archivos: function () { return pedir({ tipo: 'archivos' }); },
    reiniciar: function (base) { return pedir({ tipo: 'reiniciar', base }); },
    /* Detiene lo que esté corriendo: apaga el trabajador. El siguiente pedido crea uno nuevo. */
    detener: function () {
      if (w) w.terminate(); w = null;
      Object.values(pendientes).forEach(p => p.mal(new Error('Ejecución detenida.'))); pendientes = {};
    }
  };
})(window);
