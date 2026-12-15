/* ============================================================
   datos/util.js
   Herramientas compartidas para generar los datos de ejemplo.
   Todo usa una semilla fija: cada vez que se abre el laboratorio
   los datos son exactamente los mismos (así los retos siempre
   tienen la misma respuesta).
   ============================================================ */
(function (root) {
  'use strict';

  /* Generador de números "al azar" que siempre repite la misma secuencia */
  function semilla(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const elegir = (R, lista) => lista[Math.floor(R() * lista.length)];
  /* Elegir con pesos: [['A', 70], ['B', 30]] devuelve A el 70 % de las veces */
  function elegirPeso(R, pares) {
    let total = 0; pares.forEach(p => { total += p[1]; });
    let x = R() * total;
    for (const p of pares) { x -= p[1]; if (x < 0) return p[0]; }
    return pares[pares.length - 1][0];
  }
  const entero = (R, min, max) => min + Math.floor(R() * (max - min + 1));
  const r2 = x => Math.round(x * 100) / 100;
  /* Fecha AAAA-MM-DD sumando n días a una fecha base */
  const dia = (y, m, d, n) => new Date(Date.UTC(y, m - 1, d) + (n || 0) * 864e5).toISOString().slice(0, 10);
  const sumarDias = (fecha, n) => dia(+fecha.slice(0, 4), +fecha.slice(5, 7), +fecha.slice(8, 10), n);
  const sinAcentos = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

  const NOMBRES_H = ['Luis', 'Carlos', 'José', 'Juan', 'Miguel', 'Pedro', 'Rafael', 'Jorge', 'Andrés', 'Manuel', 'Francisco', 'Ramón', 'Héctor', 'Julio', 'Ángel', 'Daniel', 'Alberto', 'Víctor', 'Félix', 'Ernesto', 'Wilson', 'Eddy', 'Kelvin', 'Yunior', 'Starlin', 'Robinson', 'Freddy', 'Nelson', 'Ronny', 'Ariel', 'Samuel', 'Omar', 'Esteban', 'Ricardo', 'Fernando', 'Gabriel', 'Diego', 'Martín', 'Emilio', 'Rubén'];
  const NOMBRES_M = ['María', 'Ana', 'Carmen', 'Rosa', 'Laura', 'Patricia', 'Yolanda', 'Elena', 'Lucía', 'Isabel', 'Daniela', 'Paola', 'Gabriela', 'Yaneris', 'Mariela', 'Noelia', 'Karla', 'Sofía', 'Valeria', 'Ruth', 'Altagracia', 'Esther', 'Mercedes', 'Josefina', 'Indira', 'Carolina', 'Milagros', 'Yadira', 'Ivelisse', 'Gisela'];
  const APELLIDOS = ['Pérez', 'Rodríguez', 'Martínez', 'García', 'Santos', 'Díaz', 'Reyes', 'Peña', 'Cruz', 'Almonte', 'Rosario', 'Núñez', 'Taveras', 'Polanco', 'Guzmán', 'Báez', 'Disla', 'Ventura', 'Mejía', 'Tejada', 'Colón', 'Batista', 'Cabrera', 'Jiménez', 'Ramírez', 'Fernández', 'Medina', 'Hernández', 'Castillo', 'Vásquez', 'Gómez', 'Sánchez', 'Ortiz', 'Valdez', 'Paulino', 'Espinal', 'Lantigua', 'Fermín', 'Abreu', 'Germán'];
  function persona(R, sexo) {
    const s = sexo || (R() < 0.5 ? 'M' : 'F');
    return { sexo: s, nombre: (s === 'F' ? elegir(R, NOMBRES_M) : elegir(R, NOMBRES_H)) + ' ' + elegir(R, APELLIDOS) + ' ' + elegir(R, APELLIDOS) };
  }

  /* Carga una tabla rápido: crea la tabla y mete las filas en una sola transacción */
  function cargar(db, crear, tabla, columnas, filas) {
    db.run(crear);
    if (!filas.length) return;
    const st = db.prepare('INSERT INTO ' + tabla + ' (' + columnas.join(', ') + ') VALUES (' + columnas.map(() => '?').join(', ') + ')');
    for (let i = 0; i < filas.length; i++) st.run(filas[i]);
    st.free();
  }

  root.LABDATOS = root.LABDATOS || {};
  root.LABUTIL = { semilla, elegir, elegirPeso, entero, r2, dia, sumarDias, sinAcentos, persona, cargar, NOMBRES_H, NOMBRES_M, APELLIDOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LABUTIL;
})(typeof window !== 'undefined' ? window : globalThis);
