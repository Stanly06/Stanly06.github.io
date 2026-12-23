/* ============================================================
   motor/motor.js
   El "motor" del laboratorio: crea las bases de datos y revisa
   las respuestas de los retos.

   Idea clave para que sea rápido con muchos datos:
   cada base se construye UNA sola vez, se guarda como una copia
   en memoria (bytes) y después se clona al instante cada vez que
   hace falta una base limpia.
   ============================================================ */
(function (root) {
  'use strict';
  const LAB = root.LAB;
  const U = root.LABUTIL;
  const copias = {};            // base -> bytes de la base ya construida

  /* Devuelve una base nueva y limpia, lista para usar */
  function crearBase(SQL, clave) {
    if (!copias[clave]) {
      const db = new SQL.Database();
      db.run('BEGIN');
      root.LABDATOS[clave].crear(db, U);
      db.run('COMMIT');
      copias[clave] = db.export();
      db.close();
    }
    const db = new SQL.Database(copias[clave]);
    db.run('PRAGMA foreign_keys = ON;');
    return db;
  }

  /* Convierte un valor en texto comparable (redondea decimales a 2) */
  function normalizar(v) {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'number') return String(Math.round(v * 100) / 100);
    return String(v);
  }
  /* Último resultado con columnas de un script (por si hay varias sentencias) */
  function ultimoResultado(res) {
    for (let i = res.length - 1; i >= 0; i--) if (res[i].columns && res[i].columns.length) return res[i];
    return null;
  }

  /* Revisa la respuesta del usuario para un reto */
  function verificar(SQL, clave, reto, sqlUsuario) {
    const user = crearBase(SQL, clave);
    const ref = crearBase(SQL, clave);
    try {
      if (reto.tsql) return root.LABTSQL.verificar(user, ref, reto, sqlUsuario);
      let res;
      try { res = user.exec(sqlUsuario); } catch (e) { return { ok: false, msg: 'Error de SQL: ' + e.message }; }
      if (reto.expected) {
        const esperado = ultimoResultado(ref.exec(reto.expected));
        const tuyo = ultimoResultado(res);
        if (!tuyo) return { ok: false, msg: 'Tu script no devolvió filas. Escribe un SELECT como respuesta.' };
        if (!esperado) return { ok: false, msg: 'El resultado esperado está vacío.' };
        if (tuyo.columns.length !== esperado.columns.length) return { ok: false, msg: 'Tu resultado tiene ' + tuyo.columns.length + ' columna(s) y se esperaban ' + esperado.columns.length + '. Revisa qué columnas pide el enunciado y en qué orden.' };
        const a = tuyo.values.map(r => JSON.stringify(r.map(normalizar)));
        const b = esperado.values.map(r => JSON.stringify(r.map(normalizar)));
        if (a.length !== b.length) return { ok: false, msg: 'Tu resultado tiene ' + a.length.toLocaleString('es-DO') + ' fila(s) y se esperaban ' + b.length.toLocaleString('es-DO') + '. Revisa los filtros, los JOIN y si hay duplicados.' };
        if (!reto.ordered) { a.sort(); b.sort(); }
        for (let i = 0; i < a.length; i++) {
          if (a[i] !== b[i]) return { ok: false, msg: 'La cantidad de filas coincide, pero los valores no. Revisa las columnas, el redondeo' + (reto.ordered ? ' y el orden' : '') + '.' };
        }
        return { ok: true, msg: 'Correcto. Tu resultado coincide con el esperado (' + a.length.toLocaleString('es-DO') + ' fila(s)).' };
      }
      return reto.check(user, ref, sqlUsuario);
    } finally { user.close(); ref.close(); }
  }

  root.LABENGINE = { makeDb: crearBase, verify: verificar, lastResult: ultimoResultado };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LABENGINE;
})(typeof window !== 'undefined' ? window : globalThis);
