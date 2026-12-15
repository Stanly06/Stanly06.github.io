/* ============================================================
   retos/fundamentos-acero-rrhh-banco.js
   Retos de las bases Acero, Recursos Humanos y Banco.
   Cada reto tiene: id, enunciado, pista y la consulta esperada
   (expected) o una función check() para retos que modifican datos.
   ============================================================ */
(function (root) {
  'use strict';

  const rows = (db, sql) => { const r = db.exec(sql); return r.length ? r[0].values : []; };
  const one = (db, sql) => { const r = rows(db, sql); return r.length ? r[0][0] : null; };
  const ok = msg => ({ ok: true, msg: msg || 'Correcto.' });
  const bad = msg => ({ ok: false, msg });

  /* ------------------------------------------------------------------ ACERO */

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
      enunciado: 'Muestra los clientes con más de 60 órdenes: nombre y cantidad de órdenes.',
      pista: 'HAVING filtra después de agrupar: HAVING COUNT(*) > 60.',
      expected: 'SELECT c.nombre, COUNT(*) FROM clientes c JOIN ordenes o ON o.cliente_id = c.id GROUP BY c.id HAVING COUNT(*) > 60'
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
      enunciado: 'Muestra los departamentos con más de 100 empleados: nombre y cantidad.',
      pista: 'HAVING COUNT(*) > 100.',
      expected: 'SELECT d.nombre, COUNT(*) FROM departamentos d JOIN empleados e ON e.depto_id = d.id GROUP BY d.id HAVING COUNT(*) > 100'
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
      enunciado: 'Encuentra los empleados con 25 o más días en que trabajaron más de 9 horas. Muestra nombre y cantidad de días.',
      pista: 'Une asistencia con empleados, filtra horas_trabajadas > 9 con WHERE, agrupa y filtra el conteo con HAVING.',
      expected: 'SELECT e.nombre, COUNT(*) FROM asistencia a JOIN empleados e ON e.id = a.empleado_id WHERE a.horas_trabajadas > 9 GROUP BY e.id HAVING COUNT(*) >= 25'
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
      enunciado: "Inserta el cliente id 3001, 'Cliente Demo', ciudad Santiago, ingreso 80000, score 700. Luego inserta para él un préstamo Personal de 100000 a 12 meses, tasa 20, estado Vigente, desembolsado el 2026-12-01.",
      pista: 'Primero el cliente (por la llave foránea) y después el préstamo, con cliente_id = 3001.',
      solution: "INSERT INTO clientes_banco (id, nombre, ciudad, ingreso_mensual, score)\nVALUES (3001, 'Cliente Demo', 'Santiago', 80000, 700);\nINSERT INTO prestamos (cliente_id, monto, tasa_anual, plazo_meses, fecha_desembolso, tipo, estado)\nVALUES (3001, 100000, 20, 12, '2026-12-01', 'Personal', 'Vigente');",
      check: function (db) {
        const c = rows(db, "SELECT nombre, ciudad, ingreso_mensual, score FROM clientes_banco WHERE id = 3001");
        if (!c.length) return bad('No existe el cliente con id 3001.');
        if (c[0][0] !== 'Cliente Demo' || c[0][1] !== 'Santiago' || c[0][2] !== 80000 || c[0][3] !== 700) return bad('Los datos del cliente no coinciden con el enunciado.');
        const p = rows(db, "SELECT monto, tasa_anual, plazo_meses, fecha_desembolso, tipo, estado FROM prestamos WHERE cliente_id = 3001");
        if (!p.length) return bad('El cliente 3001 no tiene préstamo.');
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
        resumen: 'Ventas y producción de una planta siderúrgica: clientes, productos, órdenes, detalle y lotes.', preguntas: qAcero
      },
      rrhh: {
        nombre: 'Recursos Humanos',
        resumen: 'Plantilla de una empresa: departamentos, empleados con jefe, salarios y asistencia diaria.', preguntas: qRRHH
      },
      banco: {
        nombre: 'Banco y riesgo',
        resumen: 'Cartera de préstamos: clientes con score, préstamos por tipo y pagos con días de atraso.', preguntas: qBanco
      }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LAB;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
