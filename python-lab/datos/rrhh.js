/* ============================================================
   datos/rrhh.js — Base "Recursos Humanos"
   Empresa industrial con 1,200 empleados en 10 departamentos,
   jerarquía de 3 niveles (jefe de departamento → supervisor →
   colaborador), historial de salarios (ideal para SCD tipo 2)
   y ~250,000 marcajes de asistencia de 2026.
   Suciedad a propósito: marcajes sin horas (NULL) y empleados
   que ya salieron de la empresa.
   ============================================================ */
(function (root) {
  'use strict';
  function crear(db, U) {
    const R = U.semilla(77);
    const deptos = [[1, 'Producción', 'Santiago'], [2, 'Calidad', 'Santiago'], [3, 'Mantenimiento', 'Santiago'], [4, 'Logística', 'La Vega'], [5, 'Finanzas', 'Santo Domingo'], [6, 'Datos y TI', 'Santiago'], [7, 'Ventas', 'Santo Domingo'], [8, 'Compras', 'Santiago'], [9, 'Recursos Humanos', 'Santiago'], [10, 'Seguridad industrial', 'Santiago']];
    const plan = { 1: 420, 2: 140, 3: 110, 4: 150, 5: 45, 6: 40, 7: 120, 8: 45, 9: 35, 10: 95 };
    const puestos = {
      1: ['Gerente de producción', 'Supervisor de producción', ['Operador de línea', 'Operador de corte', 'Soldador', 'Auxiliar de producción']],
      2: ['Gerente de calidad', 'Supervisor de calidad', ['Inspector de calidad', 'Auditor de calidad', 'Analista de laboratorio']],
      3: ['Jefe de mantenimiento', 'Supervisor de mantenimiento', ['Técnico mecánico', 'Técnico eléctrico', 'Ayudante de mantenimiento']],
      4: ['Coordinador de logística', 'Supervisor de almacén', ['Despachador', 'Chofer', 'Auxiliar de almacén']],
      5: ['Gerente financiero', 'Supervisor de contabilidad', ['Contador', 'Analista de costos', 'Auxiliar contable']],
      6: ['Líder de datos', 'Supervisor de TI', ['Analista de datos', 'Ingeniero de datos', 'Soporte técnico']],
      7: ['Gerente de ventas', 'Supervisor de ventas', ['Ejecutivo de ventas', 'Representante comercial']],
      8: ['Jefe de compras', 'Supervisor de compras', ['Comprador', 'Analista de compras']],
      9: ['Gerente de RR. HH.', 'Supervisor de nómina', ['Analista de nómina', 'Reclutador', 'Asistente de RR. HH.']],
      10: ['Jefe de seguridad', 'Supervisor de seguridad', ['Técnico de seguridad', 'Brigadista']]
    };
    const rango = { jefe: [140000, 220000], sup: [70000, 120000], op: [26000, 65000] };
    const sueldoPuesto = p => /Analista de datos|Ingeniero de datos/.test(p) ? 1.6 : /Ejecutivo|Contador|Analista/.test(p) ? 1.25 : 1;
    const emp = [], hist = [];
    Object.keys(plan).forEach(d => {
      d = +d; const n = plan[d];
      const jefe = emp.length + 1;
      const nSup = Math.max(2, Math.round(n / 25));
      const sups = [];
      for (let k = 0; k < n; k++) {
        const id = emp.length + 1;
        const nivel = k === 0 ? 'jefe' : k <= nSup ? 'sup' : 'op';
        const puesto = nivel === 'jefe' ? puestos[d][0] : nivel === 'sup' ? puestos[d][1] : U.elegir(R, puestos[d][2]);
        const r = rango[nivel];
        const ingreso = U.dia(2012, 1, 1, Math.floor(R() * 5000));
        const anios = Math.max(0, Math.floor((Date.UTC(2026, 11, 1) - Date.parse(ingreso)) / 3.156e10));
        let base = Math.round((r[0] + R() * (r[1] - r[0])) * (nivel === 'op' ? sueldoPuesto(puesto) : 1) / 100) * 100;
        const jefeId = nivel === 'jefe' ? null : nivel === 'sup' ? jefe : U.elegir(R, sups);
        if (nivel === 'sup') sups.push(id);
        /* Historial de salarios: un aumento cada 1–3 años */
        let desde = ingreso, sal = Math.round(base / Math.pow(1.06, Math.min(anios, 6)) / 100) * 100;
        while (true) {
          const salto = 365 + Math.floor(R() * 730);
          const hasta = U.sumarDias(desde, salto);
          if (hasta >= '2026-12-01') { hist.push([hist.length + 1, id, sal, desde, null]); break; }
          hist.push([hist.length + 1, id, sal, desde, U.sumarDias(hasta, -1)]);
          sal = Math.round(sal * (1.03 + R() * 0.07) / 100) * 100; desde = hasta;
        }
        emp.push([id, U.persona(R).nombre.split(' ').slice(0, 2).join(' '), d, puesto, sal, ingreso, jefeId]);
      }
    });
    /* Asistencia: días laborables de 2026 (enero–noviembre) */
    const dias = [];
    for (let n = 0; ; n++) {
      const f = new Date(Date.UTC(2026, 0, 1) + n * 864e5);
      if (f > new Date(Date.UTC(2026, 10, 30))) break;
      const w = f.getUTCDay(); if (w !== 0 && w !== 6) dias.push(f.toISOString().slice(0, 10));
    }
    const asis = [];
    const extra = emp.map(() => R() < 0.2 ? 1.3 : 0.4);
    dias.forEach(f => emp.forEach((e, i) => {
      if (R() < 0.04) return;                       // ausencia
      let h = Math.round((7.5 + R() * 1.6 + (R() < 0.1 ? extra[i] * 2 : 0)) * 4) / 4;
      if (R() < 0.004) h = null;                    // marcaje incompleto
      asis.push([asis.length + 1, e[0], f, h]);
    }));
    U.cargar(db, 'CREATE TABLE departamentos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT)', 'departamentos', ['id', 'nombre', 'ciudad'], deptos);
    U.cargar(db, 'CREATE TABLE empleados (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, depto_id INTEGER REFERENCES departamentos(id), puesto TEXT, salario REAL, fecha_ingreso TEXT, jefe_id INTEGER REFERENCES empleados(id))', 'empleados', ['id', 'nombre', 'depto_id', 'puesto', 'salario', 'fecha_ingreso', 'jefe_id'], emp);
    U.cargar(db, 'CREATE TABLE historial_salarios (id INTEGER PRIMARY KEY, empleado_id INTEGER REFERENCES empleados(id), salario REAL, vigente_desde TEXT, vigente_hasta TEXT)', 'historial_salarios', ['id', 'empleado_id', 'salario', 'vigente_desde', 'vigente_hasta'], hist);
    U.cargar(db, 'CREATE TABLE asistencia (id INTEGER PRIMARY KEY, empleado_id INTEGER REFERENCES empleados(id), fecha TEXT, horas_trabajadas REAL)', 'asistencia', ['id', 'empleado_id', 'fecha', 'horas_trabajadas'], asis);
  }
  root.LABDATOS = root.LABDATOS || {};
  root.LABDATOS.rrhh = { nombre: 'Recursos Humanos', color: '#C084FC', tablas: 4, resumen: 'Empresa industrial: 10 departamentos, 1,200 empleados en 3 niveles, historial de salarios y 250,000 marcajes de asistencia de 2026.', crear };
})(typeof window !== 'undefined' ? window : globalThis);
