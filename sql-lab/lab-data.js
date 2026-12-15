/* Datos y retos del Laboratorio de SQL. Corre en el navegador y en Node (para pruebas). */
(function (root) {
  'use strict';

  function mulberry(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const Q = v => v === null ? 'NULL' : (typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
  function ins(table, cols, rows) {
    const out = [];
    for (let i = 0; i < rows.length; i += 40) {
      const ch = rows.slice(i, i + 40);
      out.push('INSERT INTO ' + table + ' (' + cols.join(', ') + ') VALUES\n' + ch.map(r => '(' + r.map(Q).join(', ') + ')').join(',\n') + ';');
    }
    return out.join('\n');
  }
  const dayFrom = (y, m, d, n) => new Date(Date.UTC(y, m - 1, d) + n * 864e5).toISOString().slice(0, 10);
  const r1 = x => Math.round(x * 10) / 10;
  const r2 = x => Math.round(x * 100) / 100;
  const rows = (db, sql) => { const r = db.exec(sql); return r.length ? r[0].values : []; };
  const one = (db, sql) => { const r = rows(db, sql); return r.length ? r[0][0] : null; };
  const ok = msg => ({ ok: true, msg: msg || 'Correcto.' });
  const bad = msg => ({ ok: false, msg });

  /* ------------------------------------------------------------------ ACERO */
  function seedAcero() {
    const R = mulberry(2026);
    const clientes = [
      [1, 'Constructora Yaque', 'Santiago', 'Construcción'],
      [2, 'Ferretería Central Santiago', 'Santiago', 'Ferretería'],
      [3, 'Ingeniería Norte SRL', 'Santiago', 'Construcción'],
      [4, 'Aceros del Valle', 'La Vega', 'Industria'],
      [5, 'Grupo Vial Atlántico', 'Puerto Plata', 'Construcción'],
      [6, 'Edificaciones Bonao', 'Bonao', 'Construcción'],
      [7, 'Metalmecánica Moca', 'Moca', 'Industria'],
      [8, 'Ferrocentro Baní', 'Baní', 'Ferretería'],
      [9, 'Obras Públicas Regionales', 'Santo Domingo', 'Gobierno'],
      [10, 'Industrias Los Jardines', 'San Francisco de Macorís', 'Industria'],
      [11, 'Construcciones Samaná', 'Samaná', 'Construcción'],
      [12, 'Depósito Sur', 'Azua', 'Ferretería']
    ];
    const productos = [
      [1, 'Varilla 3/8 pulg', 'Varillas', 745.5],
      [2, 'Varilla 1/2 pulg', 'Varillas', 752.0],
      [3, 'Varilla 5/8 pulg', 'Varillas', 768.25],
      [4, 'Alambrón 5.5 mm', 'Alambrón', 690.0],
      [5, 'Perfil angular 2 pulg', 'Perfiles', 812.4],
      [6, 'Perfil tubular 4x4', 'Perfiles', 889.9],
      [7, 'Malla electrosoldada', 'Mallas', 725.3],
      [8, 'Viga IPE 200', 'Perfiles', 934.75]
    ];
    const estadoDe = r => r < 0.6 ? 'Entregada' : r < 0.75 ? 'Pendiente' : r < 0.9 ? 'En producción' : 'Cancelada';
    let ords = [];
    for (let i = 0; i < 60; i++) {
      ords.push([1 + Math.floor(R() * 10), dayFrom(2026, 1, 1, Math.floor(R() * 330)), estadoDe(R())]);
    }
    ords.sort((a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);
    const ordenes = ords.map((o, i) => [i + 1, o[0], o[1], o[2]]);
    const detalle = [];
    let did = 1;
    ordenes.forEach(o => {
      const n = 1 + Math.floor(R() * 4);
      const pool = [1, 2, 3, 4, 5, 6, 7, 8];
      for (let k = 0; k < n; k++) {
        const idx = Math.floor(R() * pool.length);
        const p = pool.splice(idx, 1)[0];
        detalle.push([did++, o[0], p, r1(5 + R() * 45)]);
      }
    });
    const lotes = [];
    let lid = 1;
    for (let p = 1; p <= 8; p++) {
      for (let k = 0; k < 12; k++) {
        const prod = r2(20 + R() * 60);
        lotes.push([lid++, p, dayFrom(2026, 8, 1, k * 7 + p), ['Mañana', 'Tarde', 'Noche'][(k + p) % 3], prod, r2(prod * (0.005 + R() * 0.04))]);
      }
    }
    return [
      'CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT, sector TEXT);',
      'CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, categoria TEXT, precio_tonelada REAL);',
      'CREATE TABLE ordenes (id INTEGER PRIMARY KEY, cliente_id INTEGER REFERENCES clientes(id), fecha TEXT, estado TEXT);',
      'CREATE TABLE orden_detalle (id INTEGER PRIMARY KEY, orden_id INTEGER REFERENCES ordenes(id), producto_id INTEGER REFERENCES productos(id), toneladas REAL);',
      'CREATE TABLE lotes_produccion (id INTEGER PRIMARY KEY, producto_id INTEGER REFERENCES productos(id), fecha TEXT, turno TEXT, toneladas_producidas REAL, toneladas_defectuosas REAL);',
      'CREATE TABLE temp_pruebas (id INTEGER PRIMARY KEY, nota TEXT);',
      ins('clientes', ['id', 'nombre', 'ciudad', 'sector'], clientes),
      ins('productos', ['id', 'nombre', 'categoria', 'precio_tonelada'], productos),
      ins('ordenes', ['id', 'cliente_id', 'fecha', 'estado'], ordenes),
      ins('orden_detalle', ['id', 'orden_id', 'producto_id', 'toneladas'], detalle),
      ins('lotes_produccion', ['id', 'producto_id', 'fecha', 'turno', 'toneladas_producidas', 'toneladas_defectuosas'], lotes),
      ins('temp_pruebas', ['id', 'nota'], [[1, 'borrar'], [2, 'borrar'], [3, 'borrar']])
    ].join('\n');
  }

  const qAcero = [
    {
      id: 'ac-1', nivel: 'Básico', tema: 'SELECT, WHERE, ORDER BY',
      enunciado: 'Lista el nombre y la ciudad de los clientes del sector Construcción, ordenados por nombre.',
      pista: 'Filtra con WHERE sector = \'Construcción\' y ordena con ORDER BY nombre.',
      expected: "SELECT nombre, ciudad FROM clientes WHERE sector = 'Construcción' ORDER BY nombre", ordered: true
    },
    {
      id: 'ac-2', nivel: 'Básico', tema: 'WHERE con números',
      enunciado: 'Muestra el nombre y el precio por tonelada de los productos que cuestan más de 800, del más caro al más barato.',
      pista: 'WHERE precio_tonelada > 800 y ORDER BY precio_tonelada DESC.',
      expected: 'SELECT nombre, precio_tonelada FROM productos WHERE precio_tonelada > 800 ORDER BY precio_tonelada DESC', ordered: true
    },
    {
      id: 'ac-3', nivel: 'Básico', tema: 'JOIN',
      enunciado: 'Lista el id de cada orden Entregada con el nombre de su cliente y la fecha.',
      pista: 'Une ordenes con clientes: ON clientes.id = ordenes.cliente_id.',
      expected: "SELECT o.id, c.nombre, o.fecha FROM ordenes o JOIN clientes c ON c.id = o.cliente_id WHERE o.estado = 'Entregada'"
    },
    {
      id: 'ac-4', nivel: 'Básico', tema: 'GROUP BY',
      enunciado: 'Cuenta cuántas órdenes hay en cada estado.',
      pista: 'SELECT estado, COUNT(*) ... GROUP BY estado.',
      expected: 'SELECT estado, COUNT(*) FROM ordenes GROUP BY estado'
    },
    {
      id: 'ac-5', nivel: 'Intermedio', tema: 'JOIN de varias tablas y SUM',
      enunciado: 'Calcula las toneladas totales vendidas por producto (nombre y total), sin contar las órdenes Canceladas.',
      pista: 'Une orden_detalle con productos y con ordenes. Filtra estado <> \'Cancelada\' y agrupa por producto.',
      expected: "SELECT p.nombre, SUM(od.toneladas) FROM orden_detalle od JOIN productos p ON p.id = od.producto_id JOIN ordenes o ON o.id = od.orden_id WHERE o.estado <> 'Cancelada' GROUP BY p.id"
    },
    {
      id: 'ac-6', nivel: 'Intermedio', tema: 'HAVING',
      enunciado: 'Muestra los clientes con más de 6 órdenes: nombre y cantidad de órdenes.',
      pista: 'HAVING filtra después de agrupar: HAVING COUNT(*) > 6.',
      expected: 'SELECT c.nombre, COUNT(*) FROM clientes c JOIN ordenes o ON o.cliente_id = c.id GROUP BY c.id HAVING COUNT(*) > 6'
    },
    {
      id: 'ac-7', nivel: 'Intermedio', tema: 'LEFT JOIN',
      enunciado: 'Encuentra los clientes que nunca han hecho una orden (solo el nombre).',
      pista: 'LEFT JOIN desde clientes hacia ordenes y filtra donde ordenes.id IS NULL.',
      expected: 'SELECT c.nombre FROM clientes c LEFT JOIN ordenes o ON o.cliente_id = c.id WHERE o.id IS NULL'
    },
    {
      id: 'ac-8', nivel: 'Intermedio', tema: 'Cálculos y ROUND',
      enunciado: 'Calcula el porcentaje de defectos por producto: toneladas defectuosas / toneladas producidas x 100, redondeado a 2 decimales. Muestra nombre y porcentaje.',
      pista: 'ROUND(SUM(toneladas_defectuosas) * 100.0 / SUM(toneladas_producidas), 2), agrupando por producto.',
      expected: 'SELECT p.nombre, ROUND(SUM(l.toneladas_defectuosas) * 100.0 / SUM(l.toneladas_producidas), 2) FROM lotes_produccion l JOIN productos p ON p.id = l.producto_id GROUP BY p.id'
    },
    {
      id: 'ac-9', nivel: 'Intermedio', tema: 'Subconsulta',
      enunciado: 'Lista los productos (nombre) cuyo precio por tonelada es mayor que el precio promedio de todos los productos.',
      pista: 'WHERE precio_tonelada > (SELECT AVG(precio_tonelada) FROM productos).',
      expected: 'SELECT nombre FROM productos WHERE precio_tonelada > (SELECT AVG(precio_tonelada) FROM productos)'
    },
    {
      id: 'ac-10', nivel: 'Avanzado', tema: 'CTE',
      enunciado: 'Con una CTE calcula el ingreso de cada orden (toneladas x precio) y devuelve las 3 órdenes de mayor ingreso: id de la orden e ingreso redondeado a 2 decimales.',
      pista: 'WITH ingresos AS (SELECT orden_id, SUM(toneladas * precio_tonelada) ... GROUP BY orden_id) SELECT ... ORDER BY ... LIMIT 3.',
      expected: 'WITH t AS (SELECT od.orden_id, SUM(od.toneladas * p.precio_tonelada) AS ingreso FROM orden_detalle od JOIN productos p ON p.id = od.producto_id GROUP BY od.orden_id) SELECT orden_id, ROUND(ingreso, 2) FROM t ORDER BY ingreso DESC LIMIT 3', ordered: true
    },
    {
      id: 'ac-11', nivel: 'Avanzado', tema: 'Función de ventana',
      enunciado: 'Para cada producto, encuentra el lote de mayor producción usando ROW_NUMBER(). Muestra producto_id, fecha y toneladas_producidas.',
      pista: 'ROW_NUMBER() OVER (PARTITION BY producto_id ORDER BY toneladas_producidas DESC), luego filtra la posición 1 en una CTE o subconsulta.',
      expected: 'WITH r AS (SELECT producto_id, fecha, toneladas_producidas, ROW_NUMBER() OVER (PARTITION BY producto_id ORDER BY toneladas_producidas DESC) AS rn FROM lotes_produccion) SELECT producto_id, fecha, toneladas_producidas FROM r WHERE rn = 1'
    },
    {
      id: 'ac-12', nivel: 'Avanzado', tema: 'CREATE TABLE e INSERT',
      enunciado: 'Escribe un script que cree la tabla proveedores (id entero como clave primaria, nombre, pais) y le inserte 3 proveedores.',
      pista: 'CREATE TABLE proveedores (id INTEGER PRIMARY KEY, nombre TEXT, pais TEXT); y luego INSERT INTO proveedores (id, nombre, pais) VALUES (...), (...), (...);',
      solution: "CREATE TABLE proveedores (id INTEGER PRIMARY KEY, nombre TEXT, pais TEXT);\nINSERT INTO proveedores (id, nombre, pais) VALUES\n  (1, 'Siderúrgica Antillana', 'República Dominicana'),\n  (2, 'Mineral del Norte', 'México'),\n  (3, 'Hierros Andinos', 'Colombia');",
      check: function (db) {
        const t = db.exec('PRAGMA table_info(proveedores)');
        if (!t.length) return bad('No existe la tabla proveedores.');
        const cols = t[0].values.map(r => r[1]);
        for (const c of ['id', 'nombre', 'pais']) if (cols.indexOf(c) < 0) return bad('Falta la columna ' + c + '.');
        if (!t[0].values.some(r => r[1] === 'id' && r[5] > 0)) return bad('La columna id debe ser la clave primaria.');
        const n = one(db, 'SELECT COUNT(*) FROM proveedores');
        if (n < 3) return bad('La tabla tiene ' + n + ' filas; inserta al menos 3.');
        return ok('La tabla existe, tiene clave primaria y ' + n + ' proveedores.');
      }
    },
    {
      id: 'ac-13', nivel: 'Avanzado', tema: 'UPDATE',
      enunciado: 'Sube 5% el precio por tonelada de todos los productos de la categoría Varillas. Los demás no deben cambiar.',
      pista: 'UPDATE productos SET precio_tonelada = precio_tonelada * 1.05 WHERE categoria = \'Varillas\';',
      solution: "UPDATE productos SET precio_tonelada = precio_tonelada * 1.05 WHERE categoria = 'Varillas';",
      check: function (db, ref) {
        const a = rows(db, 'SELECT id, categoria, precio_tonelada FROM productos ORDER BY id');
        const b = rows(ref, 'SELECT id, categoria, precio_tonelada FROM productos ORDER BY id');
        if (a.length !== b.length) return bad('Cambió la cantidad de productos.');
        for (let i = 0; i < a.length; i++) {
          const esperado = b[i][1] === 'Varillas' ? b[i][2] * 1.05 : b[i][2];
          if (Math.abs(a[i][2] - esperado) > 0.011) return bad('El producto ' + a[i][0] + ' no tiene el precio esperado.');
        }
        return ok('Solo las Varillas subieron 5%.');
      }
    },
    {
      id: 'ac-14', nivel: 'Avanzado', tema: 'DELETE y llaves foráneas',
      enunciado: 'Elimina las órdenes Canceladas junto con sus líneas de detalle. Las llaves foráneas están activas, así que el orden de los DELETE importa.',
      pista: 'Primero borra de orden_detalle las líneas cuyas órdenes están canceladas; después borra las órdenes.',
      solution: "DELETE FROM orden_detalle WHERE orden_id IN (SELECT id FROM ordenes WHERE estado = 'Cancelada');\nDELETE FROM ordenes WHERE estado = 'Cancelada';",
      check: function (db, ref) {
        if (one(db, "SELECT COUNT(*) FROM ordenes WHERE estado = 'Cancelada'") > 0) return bad('Todavía quedan órdenes Canceladas.');
        if (one(db, 'SELECT COUNT(*) FROM orden_detalle WHERE orden_id NOT IN (SELECT id FROM ordenes)') > 0) return bad('Quedaron líneas de detalle huérfanas.');
        const esperadasO = one(ref, "SELECT COUNT(*) FROM ordenes WHERE estado <> 'Cancelada'");
        if (one(db, 'SELECT COUNT(*) FROM ordenes') !== esperadasO) return bad('Se borraron órdenes que no eran Canceladas.');
        const esperadasD = one(ref, "SELECT COUNT(*) FROM orden_detalle WHERE orden_id IN (SELECT id FROM ordenes WHERE estado <> 'Cancelada')");
        if (one(db, 'SELECT COUNT(*) FROM orden_detalle') !== esperadasD) return bad('Se borraron líneas de órdenes válidas.');
        return ok('Borraste solo lo que correspondía, en el orden correcto.');
      }
    },
    {
      id: 'ac-15', nivel: 'Avanzado', tema: 'DROP TABLE',
      enunciado: 'La tabla temp_pruebas ya no se usa. Elimínala sin tocar ninguna otra tabla.',
      pista: 'DROP TABLE temp_pruebas;',
      solution: 'DROP TABLE temp_pruebas;',
      check: function (db, ref) {
        if (one(db, "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'temp_pruebas'") > 0) return bad('temp_pruebas todavía existe.');
        const a = one(db, "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table'");
        const b = one(ref, "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table'");
        if (a !== b - 1) return bad('Se eliminó más de una tabla.');
        return ok('Tabla eliminada. Las demás siguen intactas.');
      }
    },
    {
      id: 'ac-16', nivel: 'Avanzado', tema: 'Índices',
      enunciado: 'Crea un índice llamado idx_ordenes_cliente sobre la columna cliente_id de la tabla ordenes.',
      pista: 'CREATE INDEX nombre ON tabla (columna);',
      solution: 'CREATE INDEX idx_ordenes_cliente ON ordenes (cliente_id);',
      check: function (db) {
        const l = rows(db, 'PRAGMA index_list(ordenes)');
        if (!l.some(r => r[1] === 'idx_ordenes_cliente')) return bad('No existe un índice llamado idx_ordenes_cliente en ordenes.');
        const c = rows(db, 'PRAGMA index_info(idx_ordenes_cliente)');
        if (!c.length || c[0][2] !== 'cliente_id') return bad('El índice debe estar sobre cliente_id.');
        return ok('Índice creado. Prueba EXPLAIN QUERY PLAN para ver cómo lo usa SQLite.');
      }
    }
  ];

  /* ------------------------------------------------------------------- RRHH */
  function seedRRHH() {
    const R = mulberry(77);
    const deptos = [
      [1, 'Producción', 'Santiago'], [2, 'Calidad', 'Santiago'], [3, 'Mantenimiento', 'Santiago'],
      [4, 'Logística', 'La Vega'], [5, 'Finanzas', 'Santo Domingo'], [6, 'Datos y TI', 'Santiago']
    ];
    const plan = [[1, 9], [2, 6], [3, 5], [4, 4], [5, 3], [6, 3]];
    const puestos = {
      1: ['Supervisor de producción', 'Operador de línea', 'Operador de corte', 'Soldador', 'Auxiliar de producción'],
      2: ['Gerente de calidad', 'Inspector de calidad', 'Auditor de calidad', 'Analista de laboratorio'],
      3: ['Jefe de mantenimiento', 'Técnico mecánico', 'Técnico eléctrico'],
      4: ['Coordinador de logística', 'Despachador', 'Chofer', 'Auxiliar de almacén'],
      5: ['Gerente financiero', 'Contador', 'Analista de costos'],
      6: ['Líder de datos', 'Analista de datos', 'Soporte técnico']
    };
    const nombres = ['Carlos', 'María', 'José', 'Ana', 'Luis', 'Carmen', 'Pedro', 'Rosa', 'Juan', 'Laura', 'Miguel', 'Sofía', 'Rafael', 'Elena', 'Andrés', 'Patricia', 'Fernando', 'Daniela', 'Ricardo', 'Yaneris', 'Héctor', 'Lucía', 'Víctor', 'Mariela', 'Samuel', 'Noelia', 'Omar', 'Karla', 'Esteban', 'Idalia'];
    const apellidos = ['Pérez', 'Rodríguez', 'Martínez', 'García', 'Santos', 'Díaz', 'Reyes', 'Peña', 'Cruz', 'Almonte', 'Rosario', 'Núñez', 'Taveras', 'Polanco', 'Guzmán', 'Báez', 'Disla', 'Ventura', 'Mejía', 'Tejada', 'Colón', 'Batista', 'Cabrera', 'Jiménez', 'Ramírez'];
    const emp = [];
    let id = 1;
    plan.forEach(([d, n]) => {
      const headId = id;
      for (let k = 0; k < n; k++) {
        const salario = 28000 + ((id * 7919) % 152000) + (k === 0 ? 40000 : 0);
        const ingreso = dayFrom(2015, 1, 1, Math.floor(R() * 4000));
        emp.push([id, nombres[(id - 1) % nombres.length] + ' ' + apellidos[(id * 7) % apellidos.length], d, puestos[d][k === 0 ? 0 : 1 + ((k - 1) % (puestos[d].length - 1))], salario, ingreso, k === 0 ? null : headId]);
        id++;
      }
    });
    const asis = [];
    let aid = 1;
    const dias = [];
    for (let n = 0; dias.length < 20; n++) {
      const f = new Date(Date.UTC(2026, 10, 2) + n * 864e5);
      const w = f.getUTCDay();
      if (w !== 0 && w !== 6) dias.push(f.toISOString().slice(0, 10));
    }
    emp.forEach(e => dias.forEach(f => asis.push([aid++, e[0], f, 7 + Math.floor(R() * 8) * 0.5])));
    return [
      'CREATE TABLE departamentos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT);',
      'CREATE TABLE empleados (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, depto_id INTEGER REFERENCES departamentos(id), puesto TEXT, salario REAL, fecha_ingreso TEXT, jefe_id INTEGER REFERENCES empleados(id));',
      'CREATE TABLE asistencia (id INTEGER PRIMARY KEY, empleado_id INTEGER REFERENCES empleados(id), fecha TEXT, horas_trabajadas REAL);',
      ins('departamentos', ['id', 'nombre', 'ciudad'], deptos),
      ins('empleados', ['id', 'nombre', 'depto_id', 'puesto', 'salario', 'fecha_ingreso', 'jefe_id'], emp),
      ins('asistencia', ['id', 'empleado_id', 'fecha', 'horas_trabajadas'], asis)
    ].join('\n');
  }

  const qRRHH = [
    {
      id: 'rh-1', nivel: 'Básico', tema: 'WHERE y ORDER BY',
      enunciado: 'Muestra nombre, puesto y salario de los empleados que ganan más de 90000, del mayor al menor salario.',
      pista: 'WHERE salario > 90000 ORDER BY salario DESC.',
      expected: 'SELECT nombre, puesto, salario FROM empleados WHERE salario > 90000 ORDER BY salario DESC', ordered: true
    },
    {
      id: 'rh-2', nivel: 'Básico', tema: 'JOIN',
      enunciado: 'Lista cada empleado con el nombre de su departamento.',
      pista: 'JOIN departamentos ON departamentos.id = empleados.depto_id.',
      expected: 'SELECT e.nombre, d.nombre FROM empleados e JOIN departamentos d ON d.id = e.depto_id'
    },
    {
      id: 'rh-3', nivel: 'Básico', tema: 'AVG y GROUP BY',
      enunciado: 'Calcula el salario promedio por departamento (nombre del departamento y promedio redondeado a 2 decimales).',
      pista: 'ROUND(AVG(salario), 2) y GROUP BY el departamento.',
      expected: 'SELECT d.nombre, ROUND(AVG(e.salario), 2) FROM departamentos d JOIN empleados e ON e.depto_id = d.id GROUP BY d.id'
    },
    {
      id: 'rh-4', nivel: 'Intermedio', tema: 'HAVING',
      enunciado: 'Muestra los departamentos con más de 4 empleados: nombre y cantidad.',
      pista: 'HAVING COUNT(*) > 4.',
      expected: 'SELECT d.nombre, COUNT(*) FROM departamentos d JOIN empleados e ON e.depto_id = d.id GROUP BY d.id HAVING COUNT(*) > 4'
    },
    {
      id: 'rh-5', nivel: 'Intermedio', tema: 'Auto-JOIN',
      enunciado: 'Lista a cada empleado con el nombre de su jefe. Los jefes de departamento no tienen jefe: deben aparecer igual, con el jefe vacío.',
      pista: 'Une empleados consigo misma con LEFT JOIN, usando alias distintos: ON j.id = e.jefe_id.',
      expected: 'SELECT e.nombre, j.nombre FROM empleados e LEFT JOIN empleados j ON j.id = e.jefe_id'
    },
    {
      id: 'rh-6', nivel: 'Intermedio', tema: 'CASE',
      enunciado: 'Cuenta los empleados por categoría salarial: Alto (100000 o más), Medio (de 50000 a 99999) y Bajo (menos de 50000). Usa exactamente esas etiquetas.',
      pista: "CASE WHEN salario >= 100000 THEN 'Alto' WHEN ... END, y agrupa por esa expresión.",
      expected: "SELECT CASE WHEN salario >= 100000 THEN 'Alto' WHEN salario >= 50000 THEN 'Medio' ELSE 'Bajo' END AS categoria, COUNT(*) FROM empleados GROUP BY categoria"
    },
    {
      id: 'rh-7', nivel: 'Avanzado', tema: 'Subconsulta correlacionada',
      enunciado: 'Encuentra los empleados que ganan más que el salario promedio de su propio departamento. Muestra nombre y salario.',
      pista: 'WHERE salario > (SELECT AVG(salario) FROM empleados WHERE depto_id = e.depto_id) usando alias e en la consulta externa.',
      expected: 'SELECT e.nombre, e.salario FROM empleados e WHERE e.salario > (SELECT AVG(salario) FROM empleados WHERE depto_id = e.depto_id)'
    },
    {
      id: 'rh-8', nivel: 'Avanzado', tema: 'Función de ventana',
      enunciado: 'Asigna a cada empleado su posición salarial dentro de su departamento con DENSE_RANK() (1 = el mejor pagado). Muestra nombre, depto_id, salario y la posición.',
      pista: 'DENSE_RANK() OVER (PARTITION BY depto_id ORDER BY salario DESC).',
      expected: 'SELECT nombre, depto_id, salario, DENSE_RANK() OVER (PARTITION BY depto_id ORDER BY salario DESC) FROM empleados'
    },
    {
      id: 'rh-9', nivel: 'Avanzado', tema: 'JOIN, WHERE y HAVING juntos',
      enunciado: 'Encuentra los empleados con 9 o más días en que trabajaron más de 9 horas. Muestra nombre y cantidad de días.',
      pista: 'Une asistencia con empleados, filtra horas_trabajadas > 9 con WHERE, agrupa y filtra el conteo con HAVING.',
      expected: 'SELECT e.nombre, COUNT(*) FROM asistencia a JOIN empleados e ON e.id = a.empleado_id WHERE a.horas_trabajadas > 9 GROUP BY e.id HAVING COUNT(*) >= 9'
    },
    {
      id: 'rh-10', nivel: 'Avanzado', tema: 'UPDATE con subconsulta',
      enunciado: 'Da un aumento de 8% a todos los empleados del departamento Calidad. Los demás no cambian.',
      pista: "UPDATE empleados SET salario = salario * 1.08 WHERE depto_id = (SELECT id FROM departamentos WHERE nombre = 'Calidad');",
      solution: "UPDATE empleados SET salario = salario * 1.08\nWHERE depto_id = (SELECT id FROM departamentos WHERE nombre = 'Calidad');",
      check: function (db, ref) {
        const a = rows(db, 'SELECT id, salario FROM empleados ORDER BY id');
        const b = rows(ref, "SELECT e.id, e.salario, d.nombre FROM empleados e JOIN departamentos d ON d.id = e.depto_id ORDER BY e.id");
        if (a.length !== b.length) return bad('Cambió la cantidad de empleados.');
        for (let i = 0; i < a.length; i++) {
          const esperado = b[i][2] === 'Calidad' ? b[i][1] * 1.08 : b[i][1];
          if (Math.abs(a[i][1] - esperado) > 0.51) return bad('El salario del empleado ' + a[i][0] + ' no es el esperado.');
        }
        return ok('Solo Calidad recibió el 8%.');
      }
    },
    {
      id: 'rh-11', nivel: 'Avanzado', tema: 'DELETE con fechas',
      enunciado: "Borra los registros de asistencia anteriores al 2026-11-09 (sin incluir esa fecha).",
      pista: "DELETE FROM asistencia WHERE fecha < '2026-11-09';",
      solution: "DELETE FROM asistencia WHERE fecha < '2026-11-09';",
      check: function (db, ref) {
        if (one(db, "SELECT COUNT(*) FROM asistencia WHERE fecha < '2026-11-09'") > 0) return bad('Todavía quedan registros anteriores a esa fecha.');
        const esperado = one(ref, "SELECT COUNT(*) FROM asistencia WHERE fecha >= '2026-11-09'");
        if (one(db, 'SELECT COUNT(*) FROM asistencia') !== esperado) return bad('Se borraron registros que debían quedarse.');
        return ok('Borraste solo los registros anteriores a esa fecha.');
      }
    }
  ];

  /* ------------------------------------------------------------------ BANCO */
  function seedBanco() {
    const R = mulberry(515);
    const nombres = ['Ana Beltré', 'Carlos Medina', 'Luisa Fermín', 'Pedro Santana', 'Rosa Veras', 'Juan Del Rosario', 'Marta Lantigua', 'Raúl Espinal', 'Daniela Ortiz', 'Félix Acosta', 'Carolina Paulino', 'Héctor Matos', 'Yadira Féliz', 'Samuel Pichardo', 'Noelia Castillo', 'Rubén Tavárez', 'Ivelisse Germán', 'Orlando Franco', 'Milagros Henríquez', 'Edwin Valdez', 'Josefina Abreu', 'Ramón Lora', 'Gisela Montero', 'Teófilo Brito', 'Nancy Sención'];
    const ciudades = ['Santiago', 'Santo Domingo', 'La Vega', 'Puerto Plata', 'Moca', 'San Francisco de Macorís'];
    const clientes = nombres.map((n, i) => [i + 1, n, ciudades[i % ciudades.length], Math.round((25000 + R() * 155000) / 100) * 100, 450 + Math.floor(R() * 370)]);
    const tipos = [['Personal', 50000, 350000, 18, 28], ['Vehículo', 400000, 1100000, 11, 16], ['Hipotecario', 2000000, 5500000, 8, 11]];
    const prest = [];
    const pagos = [];
    let pid = 1;
    let gid = 1;
    let forzados = 0;
    for (let i = 0; i < 40; i++) {
      const cli = clientes[Math.floor(R() * 22)];
      const t = tipos[Math.floor(R() * 3)];
      const monto = Math.round((t[1] + R() * (t[2] - t[1])) / 1000) * 1000;
      const tasa = r2(t[3] + R() * (t[4] - t[3]));
      const plazo = [12, 24, 36, 48, 60][Math.floor(R() * 5)] * (t[0] === 'Hipotecario' ? 4 : 1);
      const base = Math.floor(R() * 600);
      const desde = dayFrom(2024, 3, 1, base);
      const pm = (600 - cli[4] + 450) / 1200; // mayor probabilidad de mora con score bajo
      const rr = R();
      const estado = rr < pm * 0.35 ? 'Mora' : (rr > 0.8 ? 'Pagado' : 'Vigente');
      prest.push([pid, cli[0], monto, tasa, plazo, desde, t[0], estado]);
      const n = 4 + Math.floor(R() * 8);
      const forzar = estado !== 'Mora' && forzados < 2 && pid >= 5;
      if (forzar) forzados++;
      const cuota = r2(monto / plazo + monto * tasa / 1200);
      for (let k = 1; k <= n; k++) {
        let atraso = 0;
        const x = R();
        if (estado === 'Mora') atraso = x < 0.55 ? Math.floor(R() * 75) + 5 : 0;
        else atraso = x < 0.12 ? Math.floor(R() * 8) : 0;
        if (forzar && k === 2) atraso = 45;
        pagos.push([gid++, pid, dayFrom(2024, 3, 1, base + 30 * k + atraso), r2(cuota * (0.98 + R() * 0.04)), atraso]);
      }
      pid++;
    }
    return [
      'CREATE TABLE clientes_banco (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT, ingreso_mensual REAL, score INTEGER);',
      'CREATE TABLE prestamos (id INTEGER PRIMARY KEY, cliente_id INTEGER REFERENCES clientes_banco(id), monto REAL, tasa_anual REAL, plazo_meses INTEGER, fecha_desembolso TEXT, tipo TEXT, estado TEXT);',
      'CREATE TABLE pagos (id INTEGER PRIMARY KEY, prestamo_id INTEGER REFERENCES prestamos(id), fecha TEXT, monto REAL, dias_atraso INTEGER);',
      ins('clientes_banco', ['id', 'nombre', 'ciudad', 'ingreso_mensual', 'score'], clientes),
      ins('prestamos', ['id', 'cliente_id', 'monto', 'tasa_anual', 'plazo_meses', 'fecha_desembolso', 'tipo', 'estado'], prest),
      ins('pagos', ['id', 'prestamo_id', 'fecha', 'monto', 'dias_atraso'], pagos)
    ].join('\n');
  }

  const qBanco = [
    {
      id: 'bk-1', nivel: 'Básico', tema: 'WHERE y ORDER BY',
      enunciado: 'Lista el nombre y el score de los clientes con score menor a 600, del más bajo al más alto.',
      pista: 'WHERE score < 600 ORDER BY score ASC.',
      expected: 'SELECT nombre, score FROM clientes_banco WHERE score < 600 ORDER BY score ASC', ordered: true
    },
    {
      id: 'bk-2', nivel: 'Básico', tema: 'JOIN',
      enunciado: 'Muestra el id del préstamo, el nombre del cliente y el monto de los préstamos en estado Mora.',
      pista: "Une prestamos con clientes_banco y filtra estado = 'Mora'.",
      expected: "SELECT p.id, c.nombre, p.monto FROM prestamos p JOIN clientes_banco c ON c.id = p.cliente_id WHERE p.estado = 'Mora'"
    },
    {
      id: 'bk-3', nivel: 'Básico', tema: 'SUM y GROUP BY',
      enunciado: 'Calcula el monto total desembolsado por tipo de préstamo.',
      pista: 'SELECT tipo, SUM(monto) FROM prestamos GROUP BY tipo.',
      expected: 'SELECT tipo, SUM(monto) FROM prestamos GROUP BY tipo'
    },
    {
      id: 'bk-4', nivel: 'Intermedio', tema: 'LEFT JOIN',
      enunciado: 'Encuentra los clientes que no tienen ningún préstamo (solo el nombre).',
      pista: 'LEFT JOIN desde clientes_banco hacia prestamos y filtra prestamos.id IS NULL.',
      expected: 'SELECT c.nombre FROM clientes_banco c LEFT JOIN prestamos p ON p.cliente_id = c.id WHERE p.id IS NULL'
    },
    {
      id: 'bk-5', nivel: 'Intermedio', tema: 'HAVING',
      enunciado: 'Muestra los clientes con más de un préstamo: nombre y cantidad de préstamos.',
      pista: 'GROUP BY cliente y HAVING COUNT(*) > 1.',
      expected: 'SELECT c.nombre, COUNT(*) FROM clientes_banco c JOIN prestamos p ON p.cliente_id = c.id GROUP BY c.id HAVING COUNT(*) > 1'
    },
    {
      id: 'bk-6', nivel: 'Intermedio', tema: 'CASE dentro de una agregación',
      enunciado: 'Calcula la tasa de mora por tipo de préstamo: porcentaje de préstamos en estado Mora, redondeado a 2 decimales. Muestra tipo y porcentaje.',
      pista: "SUM(CASE WHEN estado = 'Mora' THEN 1 ELSE 0 END) * 100.0 / COUNT(*).",
      expected: "SELECT tipo, ROUND(100.0 * SUM(CASE WHEN estado = 'Mora' THEN 1 ELSE 0 END) / COUNT(*), 2) FROM prestamos GROUP BY tipo"
    },
    {
      id: 'bk-7', nivel: 'Intermedio', tema: 'AVG con HAVING',
      enunciado: 'Muestra los préstamos con más de 5 días de atraso promedio en sus pagos: prestamo_id y promedio redondeado a 2 decimales.',
      pista: 'GROUP BY prestamo_id y HAVING AVG(dias_atraso) > 5.',
      expected: 'SELECT prestamo_id, ROUND(AVG(dias_atraso), 2) FROM pagos GROUP BY prestamo_id HAVING AVG(dias_atraso) > 5'
    },
    {
      id: 'bk-8', nivel: 'Avanzado', tema: 'CTE',
      enunciado: 'Con una CTE calcula el total pagado por préstamo y devuelve los 5 préstamos con mayor total pagado: id del préstamo y total redondeado a 2 decimales.',
      pista: 'WITH t AS (SELECT prestamo_id, SUM(monto) AS total FROM pagos GROUP BY prestamo_id) SELECT ... ORDER BY total DESC LIMIT 5.',
      expected: 'WITH t AS (SELECT prestamo_id, SUM(monto) AS total FROM pagos GROUP BY prestamo_id) SELECT prestamo_id, ROUND(total, 2) FROM t ORDER BY total DESC LIMIT 5', ordered: true
    },
    {
      id: 'bk-9', nivel: 'Avanzado', tema: 'Suma acumulada con ventana',
      enunciado: 'Para el préstamo 1, muestra fecha, monto y el acumulado pagado hasta cada fecha, en orden de fecha.',
      pista: 'SUM(monto) OVER (ORDER BY fecha) AS acumulado, filtrando prestamo_id = 1.',
      expected: 'SELECT fecha, monto, SUM(monto) OVER (ORDER BY fecha) FROM pagos WHERE prestamo_id = 1 ORDER BY fecha', ordered: true
    },
    {
      id: 'bk-10', nivel: 'Avanzado', tema: 'UPDATE con subconsulta',
      enunciado: 'Marca como Mora todos los préstamos que tengan algún pago con más de 30 días de atraso. Los demás no deben cambiar.',
      pista: "UPDATE prestamos SET estado = 'Mora' WHERE id IN (SELECT prestamo_id FROM pagos WHERE dias_atraso > 30);",
      solution: "UPDATE prestamos SET estado = 'Mora'\nWHERE id IN (SELECT prestamo_id FROM pagos WHERE dias_atraso > 30);",
      check: function (db, ref) {
        const a = rows(db, 'SELECT id, estado FROM prestamos ORDER BY id');
        const afectados = {};
        rows(ref, 'SELECT DISTINCT prestamo_id FROM pagos WHERE dias_atraso > 30').forEach(r => { afectados[r[0]] = true; });
        const b = rows(ref, 'SELECT id, estado FROM prestamos ORDER BY id');
        for (let i = 0; i < a.length; i++) {
          const esperado = afectados[b[i][0]] ? 'Mora' : b[i][1];
          if (a[i][1] !== esperado) return bad('El préstamo ' + a[i][0] + ' debería estar en ' + esperado + '.');
        }
        return ok('Se marcaron en Mora solo los préstamos con atrasos de más de 30 días.');
      }
    },
    {
      id: 'bk-11', nivel: 'Avanzado', tema: 'INSERT en dos tablas',
      enunciado: "Inserta el cliente id 100, 'Cliente Demo', ciudad Santiago, ingreso 80000, score 700. Luego inserta para él un préstamo Personal de 100000 a 12 meses, tasa 20, estado Vigente, desembolsado el 2026-12-01.",
      pista: 'Primero el cliente (por la llave foránea) y después el préstamo, con cliente_id = 100.',
      solution: "INSERT INTO clientes_banco (id, nombre, ciudad, ingreso_mensual, score)\nVALUES (100, 'Cliente Demo', 'Santiago', 80000, 700);\nINSERT INTO prestamos (cliente_id, monto, tasa_anual, plazo_meses, fecha_desembolso, tipo, estado)\nVALUES (100, 100000, 20, 12, '2026-12-01', 'Personal', 'Vigente');",
      check: function (db) {
        const c = rows(db, "SELECT nombre, ciudad, ingreso_mensual, score FROM clientes_banco WHERE id = 100");
        if (!c.length) return bad('No existe el cliente con id 100.');
        if (c[0][0] !== 'Cliente Demo' || c[0][1] !== 'Santiago' || c[0][2] !== 80000 || c[0][3] !== 700) return bad('Los datos del cliente no coinciden con el enunciado.');
        const p = rows(db, "SELECT monto, tasa_anual, plazo_meses, fecha_desembolso, tipo, estado FROM prestamos WHERE cliente_id = 100");
        if (!p.length) return bad('El cliente 100 no tiene préstamo.');
        const x = p[0];
        if (x[0] !== 100000 || x[1] !== 20 || x[2] !== 12 || x[3] !== '2026-12-01' || x[4] !== 'Personal' || x[5] !== 'Vigente') return bad('Los datos del préstamo no coinciden con el enunciado.');
        return ok('Cliente y préstamo insertados correctamente.');
      }
    }
  ];

  root.LAB = {
    dbs: {
      acero: {
        nombre: 'Acero Industrial',
        resumen: 'Ventas y producción de una planta siderúrgica: clientes, productos, órdenes, detalle y lotes.',
        seed: seedAcero, preguntas: qAcero
      },
      rrhh: {
        nombre: 'Recursos Humanos',
        resumen: 'Plantilla de una empresa: departamentos, empleados con jefe, salarios y asistencia diaria.',
        seed: seedRRHH, preguntas: qRRHH
      },
      banco: {
        nombre: 'Banco y riesgo',
        resumen: 'Cartera de préstamos: clientes con score, préstamos por tipo y pagos con días de atraso.',
        seed: seedBanco, preguntas: qBanco
      }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LAB;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
