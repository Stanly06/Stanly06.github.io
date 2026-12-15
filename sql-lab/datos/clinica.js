/* ============================================================
   datos/clinica.js — Base "Clínica"
   Centro médico en Santiago durante 2026: 60 médicos en
   3 niveles (directora → jefes de especialidad → médicos),
   6,000 pacientes, 30,000 citas, diagnósticos y facturas.
   Suciedad a propósito: pacientes sin aseguradora (NULL),
   facturas sin pagar y citas canceladas o sin asistencia.
   ============================================================ */
(function (root) {
  'use strict';
  function crear(db, U) {
    const R = U.semilla(311);
    const esp = [['Medicina general', 1500, 10], ['Pediatría', 2000, 7], ['Cardiología', 3500, 5], ['Ginecología', 2800, 6], ['Dermatología', 2500, 4], ['Traumatología', 3000, 5], ['Endocrinología', 3200, 4], ['Neumología', 3000, 3], ['Gastroenterología', 3300, 4], ['Oftalmología', 2700, 4], ['Psicología', 2200, 4], ['Urología', 3100, 3]];
    const med = [[1, 'Dra. Altagracia Medina', 'Medicina general', null, '2008-02-01', 1800]];
    const usados = new Set();
    esp.forEach(([e, t, n]) => {
      let jefe = null;
      for (let j = 0; j < n; j++) {
        let nombre; do { const p = U.persona(R); nombre = (p.sexo === 'F' ? 'Dra. ' : 'Dr. ') + p.nombre.split(' ').slice(0, 2).join(' '); } while (usados.has(nombre));
        usados.add(nombre);
        const id = med.length + 1;
        med.push([id, nombre, e, j === 0 ? 1 : jefe, U.dia(2010, 1, 1, Math.floor(R() * 5000)), t + (j === 0 ? 300 : Math.floor(R() * 3) * 100)]);
        if (j === 0) jefe = id;
      }
    });
    const ars = [['ARS Humano', 25], ['SENASA', 30], ['ARS Universal', 15], ['ARS Palic', 10], ['ARS Mapfre', 5], [null, 15]];
    const prov = ['Santiago', 'Santiago', 'Santiago', 'Santiago', 'Espaillat', 'La Vega', 'Puerto Plata', 'Valverde', 'Distrito Nacional', 'Duarte', 'Montecristi'];
    const pac = [];
    for (let i = 1; i <= 6000; i++) {
      const p = U.persona(R, R() < 0.55 ? 'F' : 'M');
      pac.push([i, p.nombre, p.sexo, U.dia(1940, 1, 1, Math.floor(R() * 30000)), U.elegir(R, prov), U.elegirPeso(R, ars)]);
    }
    const DX = { 'Medicina general': [['J06', 'Infección respiratoria aguda'], ['A09', 'Gastroenteritis'], ['I10', 'Hipertensión esencial'], ['R51', 'Cefalea']], 'Pediatría': [['J06', 'Infección respiratoria aguda'], ['A09', 'Gastroenteritis'], ['J45', 'Asma']], 'Cardiología': [['I10', 'Hipertensión esencial'], ['I25', 'Cardiopatía isquémica'], ['I48', 'Fibrilación auricular']], 'Ginecología': [['N76', 'Vaginitis'], ['Z34', 'Control de embarazo'], ['N92', 'Menstruación irregular']], 'Dermatología': [['L70', 'Acné'], ['L20', 'Dermatitis atópica'], ['B35', 'Micosis']], 'Traumatología': [['M54', 'Dolor de espalda'], ['S93', 'Esguince de tobillo'], ['M17', 'Artrosis de rodilla']], 'Endocrinología': [['E11', 'Diabetes tipo 2'], ['E03', 'Hipotiroidismo'], ['E66', 'Obesidad']], 'Neumología': [['J45', 'Asma'], ['J44', 'EPOC'], ['J18', 'Neumonía']], 'Gastroenterología': [['K21', 'Reflujo gastroesofágico'], ['K29', 'Gastritis'], ['K58', 'Colon irritable']], 'Oftalmología': [['H52', 'Defecto de refracción'], ['H10', 'Conjuntivitis'], ['H40', 'Glaucoma']], 'Psicología': [['F41', 'Ansiedad'], ['F32', 'Episodio depresivo'], ['Z73', 'Estrés laboral']], 'Urología': [['N39', 'Infección urinaria'], ['N40', 'Hiperplasia prostática'], ['N20', 'Cálculo renal']] };
    const porEsp = {}; med.forEach(m => { (porEsp[m[2]] = porEsp[m[2]] || []).push(m); });
    const adultosF = med.filter(x => x[2] !== 'Pediatría'), adultosM = adultosF.filter(x => x[2] !== 'Ginecología');
    const adultosM2 = adultosM, adultosF2 = adultosF.filter(x => x[2] !== 'Urología');
    const citas = [];
    for (let k = 0; k < 30000; k++) {
      const p = pac[Math.floor(Math.pow(R(), 1.3) * pac.length)];
      const edad = 2026 - +p[3].slice(0, 4);
      const lista = p[2] === 'M' ? adultosM2 : adultosF2;
      const m = edad < 15 ? U.elegir(R, porEsp['Pediatría']) : (R() < 0.35 ? U.elegir(R, porEsp['Medicina general']) : U.elegir(R, lista));
      const fecha = U.dia(2026, 1, 5, Math.floor(R() * 345));
      const hora = String(8 + Math.floor(R() * 9)).padStart(2, '0') + ':' + U.elegir(R, ['00', '20', '40']);
      const est = fecha > '2026-12-14' ? 'Programada' : U.elegirPeso(R, [['Completada', 80], ['Cancelada', 11], ['No asistió', 9]]);
      citas.push([k, p, m, fecha, hora, est]);
    }
    citas.sort((a, b) => a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : (a[4] < b[4] ? -1 : a[4] > b[4] ? 1 : a[0] - b[0]));
    const filasCitas = [], dx = [], fac = [];
    citas.forEach((c, i) => {
      const id = i + 1, p = c[1], m = c[2];
      filasCitas.push([id, p[0], m[0], c[3], c[4], c[5]]);
      if (c[5] === 'Completada') {
        const d = U.elegir(R, DX[m[2]]); dx.push([dx.length + 1, id, d[0], d[1]]);
        const monto = m[5] + (R() < 0.3 ? U.elegir(R, [800, 1200, 2500, 4500]) : 0);
        const cub = p[5] ? U.r2(monto * (0.5 + Math.floor(R() * 4) * 0.1)) : 0;
        const pag = R() < 0.88 ? 1 : 0;
        fac.push([fac.length + 1, id, monto, cub, pag, pag ? U.sumarDias(c[3], Math.floor(R() * 20)) : null]);
      }
    });
    U.cargar(db, 'CREATE TABLE medicos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, especialidad TEXT, jefe_id INTEGER REFERENCES medicos(id), fecha_ingreso TEXT, tarifa_consulta REAL)', 'medicos', ['id', 'nombre', 'especialidad', 'jefe_id', 'fecha_ingreso', 'tarifa_consulta'], med);
    U.cargar(db, 'CREATE TABLE pacientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, sexo TEXT, fecha_nacimiento TEXT, provincia TEXT, aseguradora TEXT)', 'pacientes', ['id', 'nombre', 'sexo', 'fecha_nacimiento', 'provincia', 'aseguradora'], pac);
    U.cargar(db, 'CREATE TABLE citas (id INTEGER PRIMARY KEY, paciente_id INTEGER REFERENCES pacientes(id), medico_id INTEGER REFERENCES medicos(id), fecha TEXT, hora TEXT, estado TEXT)', 'citas', ['id', 'paciente_id', 'medico_id', 'fecha', 'hora', 'estado'], filasCitas);
    U.cargar(db, 'CREATE TABLE diagnosticos (id INTEGER PRIMARY KEY, cita_id INTEGER REFERENCES citas(id), codigo_cie TEXT, descripcion TEXT)', 'diagnosticos', ['id', 'cita_id', 'codigo_cie', 'descripcion'], dx);
    U.cargar(db, 'CREATE TABLE facturas (id INTEGER PRIMARY KEY, cita_id INTEGER REFERENCES citas(id), monto REAL, cubierto_seguro REAL, pagada INTEGER, fecha_pago TEXT)', 'facturas', ['id', 'cita_id', 'monto', 'cubierto_seguro', 'pagada', 'fecha_pago'], fac);
  }
  root.LABDATOS = root.LABDATOS || {};
  root.LABDATOS.clinica = { nombre: 'Clínica', color: '#7C9CFF', tablas: 5, resumen: 'Centro médico en Santiago: 60 médicos en 3 niveles, 6,000 pacientes, 30,000 citas, diagnósticos y facturas.', crear };
})(typeof window !== 'undefined' ? window : globalThis);
