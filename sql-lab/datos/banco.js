/* ============================================================
   datos/banco.js — Base "Banco"
   Cartera de préstamos de un banco dominicano (2022–2026):
   3,000 clientes, ~6,000 préstamos y ~150,000 pagos mensuales.
   Suciedad a propósito: clientes nuevos sin score (NULL),
   ingresos sin declarar y pagos con días de atraso.
   ============================================================ */
(function (root) {
  'use strict';
  function crear(db, U) {
    const R = U.semilla(515);
    const ciudades = ['Santiago', 'Santo Domingo', 'Santo Domingo', 'La Vega', 'Puerto Plata', 'Moca', 'San Francisco de Macorís', 'La Romana', 'San Cristóbal', 'Higüey', 'Bonao'];
    const clientes = [];
    for (let i = 1; i <= 3000; i++) {
      const p = U.persona(R);
      const score = R() < 0.04 ? null : 450 + Math.floor(R() * 370);
      const ingreso = R() < 0.03 ? null : Math.round((25000 + Math.pow(R(), 1.7) * 255000) / 100) * 100;
      clientes.push([i, p.nombre.split(' ').slice(0, 2).join(' '), U.elegir(R, ciudades), ingreso, score]);
    }
    const tipos = [['Personal', 50000, 350000, 18, 28, 50], ['Vehículo', 400000, 1800000, 11, 16, 25], ['Hipotecario', 2000000, 9500000, 8, 11, 12], ['Tarjeta', 20000, 200000, 45, 60, 13]];
    const prest = [], pagos = [];
    const corte = Date.UTC(2026, 10, 30);
    for (let i = 1; i <= 6000; i++) {
      /* El préstamo 1 es de un cliente puntual con pagos al día (se usa en un reto) */
      const cli = i === 1 ? clientes[0] : clientes[Math.floor(R() * 2900)];
      const t = i === 1 ? tipos[0] : U.elegirPeso(R, tipos.map(x => [x, x[5]]));
      const monto = Math.round((t[1] + R() * (t[2] - t[1])) / 1000) * 1000;
      const tasa = U.r2(t[3] + R() * (t[4] - t[3]));
      const plazo = [12, 24, 36, 48, 60][Math.floor(R() * 5)] * (t[0] === 'Hipotecario' ? 4 : 1);
      const desde = i === 1 ? '2025-01-15' : U.dia(2022, 1, 1, Math.floor(R() * 1730));
      const meses = Math.floor((corte - Date.parse(desde)) / (30.4 * 864e5));
      const n = Math.max(0, Math.min(plazo, meses));
      const sc = cli[4] === null ? 600 : cli[4];
      const pm = Math.max(0.02, (650 - sc) / 400 + 0.08);
      let estado = n === plazo ? 'Pagado' : (R() < pm ? 'Mora' : 'Vigente');
      if (i === 1) estado = 'Vigente';
      prest.push([i, cli[0], monto, tasa, plazo, desde, t[0], estado]);
      const cuota = U.r2(monto / plazo + monto * tasa / 1200);
      const pagosHechos = estado === 'Mora' ? Math.max(1, n - 1 - Math.floor(R() * 4)) : n;
      for (let k = 1; k <= pagosHechos; k++) {
        let atraso = 0; const x = R();
        if (estado === 'Mora') atraso = x < 0.5 ? 5 + Math.floor(R() * 75) : 0;
        else if (i !== 1) atraso = x < 0.08 ? Math.floor(R() * 12) : (x < 0.085 ? 31 + Math.floor(R() * 20) : 0);
        pagos.push([pagos.length + 1, i, U.sumarDias(desde, Math.round(30.4 * k) + atraso), U.r2(cuota * (0.98 + R() * 0.04)), atraso]);
      }
    }
    pagos.sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : a[0] - b[0]);
    pagos.forEach((p, i) => { p[0] = i + 1; });
    U.cargar(db, 'CREATE TABLE clientes_banco (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT, ingreso_mensual REAL, score INTEGER)', 'clientes_banco', ['id', 'nombre', 'ciudad', 'ingreso_mensual', 'score'], clientes);
    U.cargar(db, 'CREATE TABLE prestamos (id INTEGER PRIMARY KEY, cliente_id INTEGER REFERENCES clientes_banco(id), monto REAL, tasa_anual REAL, plazo_meses INTEGER, fecha_desembolso TEXT, tipo TEXT, estado TEXT)', 'prestamos', ['id', 'cliente_id', 'monto', 'tasa_anual', 'plazo_meses', 'fecha_desembolso', 'tipo', 'estado'], prest);
    U.cargar(db, 'CREATE TABLE pagos (id INTEGER PRIMARY KEY, prestamo_id INTEGER REFERENCES prestamos(id), fecha TEXT, monto REAL, dias_atraso INTEGER)', 'pagos', ['id', 'prestamo_id', 'fecha', 'monto', 'dias_atraso'], pagos);
  }
  root.LABDATOS = root.LABDATOS || {};
  root.LABDATOS.banco = { nombre: 'Banco', color: '#4ADE80', tablas: 3, resumen: 'Cartera de préstamos 2022–2026: 3,000 clientes, 6,000 préstamos (personal, vehículo, hipotecario y tarjeta) y unos 150,000 pagos.', crear };
})(typeof window !== 'undefined' ? window : globalThis);
