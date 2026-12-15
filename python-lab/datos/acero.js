/* ============================================================
   datos/acero.js — Base "Acero"
   Fábrica de acero en RD (2025–2026): 300 clientes, 40
   productos, 8,000 órdenes con ~20,000 líneas y 30,000 lotes
   de producción por turno. Incluye una tabla vieja
   (temp_pruebas) para practicar DROP.
   Suciedad a propósito: lotes sin dato de defectos (NULL) y
   clientes que nunca compraron.
   ============================================================ */
(function (root) {
  'use strict';
  function crear(db, U) {
    const R = U.semilla(2026);
    const ciudades = ['Santiago', 'Santiago', 'Santo Domingo', 'Santo Domingo', 'La Vega', 'Puerto Plata', 'Bonao', 'Moca', 'Baní', 'San Francisco de Macorís', 'Samaná', 'Azua', 'La Romana', 'Higüey', 'San Cristóbal'];
    const sectores = [['Construcción', 45], ['Ferretería', 30], ['Industria', 18], ['Gobierno', 7]];
    const pref = { 'Construcción': ['Constructora', 'Ingeniería', 'Edificaciones', 'Obras', 'Desarrollos'], 'Ferretería': ['Ferretería', 'Ferrocentro', 'Depósito', 'Materiales'], 'Industria': ['Metalmecánica', 'Industrias', 'Talleres', 'Estructuras'], 'Gobierno': ['Obras Públicas', 'Ayuntamiento', 'INAPA'] };
    const suf = ['Yaque', 'Central', 'Norte', 'del Valle', 'Atlántico', 'Cibao', 'del Este', 'Sur', 'Los Jardines', 'Bella Vista', 'Real', 'Caribe', 'Dominicana', 'Quisqueya', 'Duarte', 'Las Américas', 'Mella', 'Nacional', 'El Ensueño', 'Gurabo'];
    const clientes = [], vistos = new Set();
    for (let i = 1; i <= 300; i++) {
      const s = U.elegirPeso(R, sectores); const c = U.elegir(R, ciudades); let n;
      do { n = U.elegir(R, pref[s]) + ' ' + U.elegir(R, suf) + (R() < 0.5 ? ' SRL' : ''); if (vistos.has(n)) n += ' ' + c; } while (vistos.has(n));
      vistos.add(n); clientes.push([i, n, c, s]);
    }
    const P = [['Varilla', 'Varillas', 745, ['3/8 pulg', '1/2 pulg', '5/8 pulg', '3/4 pulg', '1 pulg', '1/4 pulg']], ['Alambrón', 'Alambrón', 690, ['5.5 mm', '6.5 mm', '8 mm']], ['Perfil angular', 'Perfiles', 812, ['1 pulg', '1 1/2 pulg', '2 pulg', '3 pulg']], ['Perfil tubular', 'Perfiles', 889, ['2x2', '3x3', '4x4', '2x4']], ['Malla electrosoldada', 'Mallas', 725, ['15x15', '20x20', 'D-4', 'D-6']], ['Viga IPE', 'Perfiles', 934, ['100', '160', '200', '300']], ['Plancha lisa', 'Planchas', 980, ['1/8 pulg', '3/16 pulg', '1/4 pulg', '1/2 pulg']], ['Alambre galvanizado', 'Alambrón', 760, ['calibre 12', 'calibre 14', 'calibre 16']], ['Clavos', 'Clavos', 1100, ['2 pulg', '3 pulg', '4 pulg']], ['Lámina de zinc', 'Planchas', 1050, ['calibre 26', 'calibre 28']], ['Tubo galvanizado', 'Perfiles', 1020, ['1/2 pulg', '1 pulg', '2 pulg']]];
    const productos = [];
    P.forEach(p => p[3].forEach((m, k) => { if (productos.length < 40) productos.push([productos.length + 1, p[0] + ' ' + m, p[1], U.r2(p[2] * (1 + k * 0.012) + R() * 20)]); }));
    const est = () => U.elegirPeso(R, [['Entregada', 62], ['Pendiente', 12], ['En producción', 14], ['Cancelada', 12]]);
    const ords = [];
    for (let i = 0; i < 8000; i++) ords.push([1 + Math.floor(Math.pow(R(), 1.5) * 280), U.dia(2025, 1, 1, Math.floor(R() * 698)), null]);
    ords.sort((a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[0] - b[0]);
    const ordenes = ords.map((o, i) => [i + 1, o[0], o[1], o[1] > '2026-11-15' ? U.elegir(R, ['Pendiente', 'En producción']) : est()]);
    const detalle = [];
    ordenes.forEach(o => {
      const n = 1 + Math.floor(Math.pow(R(), 1.7) * 5); const ya = new Set();
      for (let k = 0; k < n; k++) { let p; do { p = 1 + Math.floor(R() * productos.length); } while (ya.has(p)); ya.add(p); detalle.push([detalle.length + 1, o[0], p, Math.round((5 + R() * 45) * 10) / 10]); }
    });
    const lotes = [];
    for (let d = 0; d < 698; d++) {
      const fecha = U.dia(2025, 1, 1, d);
      ['Mañana', 'Tarde', 'Noche'].forEach(turno => {
        const n = 12 + Math.floor(R() * 5);
        for (let k = 0; k < n; k++) {
          const p = 1 + Math.floor(R() * productos.length);
          const prod = U.r2(20 + R() * 60);
          const tasa = (turno === 'Noche' ? 0.012 : 0.005) + R() * 0.035;
          lotes.push([lotes.length + 1, p, fecha, turno, prod, R() < 0.01 ? null : U.r2(prod * tasa)]);
        }
      });
    }
    U.cargar(db, 'CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT, sector TEXT)', 'clientes', ['id', 'nombre', 'ciudad', 'sector'], clientes);
    U.cargar(db, 'CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, categoria TEXT, precio_tonelada REAL)', 'productos', ['id', 'nombre', 'categoria', 'precio_tonelada'], productos);
    U.cargar(db, 'CREATE TABLE ordenes (id INTEGER PRIMARY KEY, cliente_id INTEGER REFERENCES clientes(id), fecha TEXT, estado TEXT)', 'ordenes', ['id', 'cliente_id', 'fecha', 'estado'], ordenes);
    U.cargar(db, 'CREATE TABLE orden_detalle (id INTEGER PRIMARY KEY, orden_id INTEGER REFERENCES ordenes(id), producto_id INTEGER REFERENCES productos(id), toneladas REAL)', 'orden_detalle', ['id', 'orden_id', 'producto_id', 'toneladas'], detalle);
    U.cargar(db, 'CREATE TABLE lotes_produccion (id INTEGER PRIMARY KEY, producto_id INTEGER REFERENCES productos(id), fecha TEXT, turno TEXT, toneladas_producidas REAL, toneladas_defectuosas REAL)', 'lotes_produccion', ['id', 'producto_id', 'fecha', 'turno', 'toneladas_producidas', 'toneladas_defectuosas'], lotes);
    U.cargar(db, 'CREATE TABLE temp_pruebas (id INTEGER PRIMARY KEY, nota TEXT)', 'temp_pruebas', ['id', 'nota'], [[1, 'prueba de carga'], [2, 'borrar luego'], [3, 'tabla temporal']]);
  }
  root.LABDATOS = root.LABDATOS || {};
  root.LABDATOS.acero = { nombre: 'Acero', color: '#94A3B8', tablas: 6, resumen: 'Fábrica de acero 2025–2026: 300 clientes, 40 productos, 8,000 órdenes con 20,000 líneas y 30,000 lotes de producción por turno.', crear };
})(typeof window !== 'undefined' ? window : globalThis);
