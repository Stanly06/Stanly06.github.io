/* Temas avanzados del Laboratorio de SQL: análisis avanzado y Data Engineering. */
(function (root) {
  'use strict';
  const LAB = root.LAB || require('./lab-questions.js');
  const rows = (db, sql) => { const r = db.exec(sql); return r.length ? r[0].values : []; };
  const one = (db, sql) => { const r = rows(db, sql); return r.length ? r[0][0] : null; };
  const ok = msg => ({ ok: true, msg: msg || 'Correcto.' });
  const bad = msg => ({ ok: false, msg });
  const has = (sql, re) => re.test(String(sql || '').replace(/--[^\n]*/g, ''));
  const T = (id, topic, nivel, enunciado, pista, expected, ordered) => ({ id, topic, nivel, enunciado, pista, expected, ordered: !!ordered });
  const LINE = 'vd.cantidad * vd.precio_unitario * (1 - vd.descuento)';

  /* Ruta completa: [clave, nombre, descripción, bloque] */
  LAB.topics = [
    ['sel', 'SELECT y filtros', 'SELECT, WHERE, ORDER BY, DISTINCT y LIMIT', 1],
    ['ops', 'Operadores', 'IN, BETWEEN, LIKE, IS NULL, AND / OR', 1],
    ['agg', 'Agregaciones', 'COUNT, SUM, AVG, MIN, MAX y ROUND', 1],
    ['grp', 'GROUP BY y HAVING', 'Agrupar y filtrar grupos', 1],
    ['null', 'Valores NULL', 'COALESCE, NULLIF y COUNT(columna)', 1],
    ['join', 'JOINs', 'INNER, LEFT, varias tablas y auto-JOIN', 2],
    ['case', 'CASE', 'Condiciones y clasificaciones', 2],
    ['fecha', 'Fechas', 'strftime, date, julianday', 2],
    ['texto', 'Texto', 'UPPER, LOWER, TRIM, SUBSTR, INSTR, REPLACE, ||', 2],
    ['sub', 'Subconsultas', 'En WHERE, en FROM y correlacionadas', 2],
    ['exists', 'EXISTS', 'EXISTS y NOT EXISTS', 2],
    ['set', 'Conjuntos', 'UNION, INTERSECT, EXCEPT', 2],
    ['cte', 'CTE (WITH)', 'Consultas por pasos con WITH', 2],
    ['rank', 'Ventanas: ranking', 'ROW_NUMBER, RANK, DENSE_RANK', 3],
    ['anal', 'Ventanas: LAG y acumulados', 'LAG, LEAD, acumulados y promedios móviles', 3],
    ['frame', 'Ventanas: NTILE y marcos', 'NTILE, PERCENT_RANK, FIRST_VALUE, ROWS BETWEEN', 3],
    ['pivot', 'Pivot y GROUP_CONCAT', 'Filas a columnas y listas en una celda', 3],
    ['recur', 'CTE recursiva', 'Jerarquías y calendarios con WITH RECURSIVE', 3],
    ['dml', 'Modificar datos', 'INSERT, UPDATE, DELETE', 4],
    ['ddl', 'Tablas, vistas e índices', 'CREATE, DROP, VIEW, INDEX', 4],
    ['upsert', 'UPSERT y transacciones', 'ON CONFLICT, BEGIN, COMMIT, ROLLBACK', 4],
    ['trigger', 'Triggers', 'Automatizar acciones al insertar o actualizar', 4],
    ['perf', 'Optimización', 'EXPLAIN QUERY PLAN, índices y filtros eficientes', 4],
    ['quality', 'Calidad de datos', 'Nulos, duplicados, huérfanos y reglas de validez', 4],
    ['depat', 'Patrones de Data Engineering', 'Deduplicar, carga incremental, idempotencia y SCD tipo 2', 4]
  ];
  LAB.blocks = [[1, 'Fundamentos', 'Fundamentals'], [2, 'Intermedio', 'Intermediate'], [3, 'Análisis avanzado', 'Advanced analytics'], [4, 'Data Engineering', 'Data Engineering']];

  const add = {
    ecom: [
      T('nu-1', 'null', 'Básico', "Cuenta los pedidos por cupón. Cuando el pedido no tiene cupón, muéstralo como 'Sin cupón'.", "COALESCE(cupon, 'Sin cupón') devuelve el primer valor que no sea NULL.", "SELECT COALESCE(cupon, 'Sin cupón') AS cupon, COUNT(*) FROM pedidos GROUP BY 1"),
      T('nu-3', 'null', 'Intermedio', 'En la tabla envios, muestra en una fila: el total de envíos, cuántos tienen fecha de entrega y cuántos no la tienen.', 'COUNT(*) cuenta filas; COUNT(fecha_entrega) solo cuenta las que no son NULL. La resta da los vacíos.', 'SELECT COUNT(*), COUNT(fecha_entrega), COUNT(*) - COUNT(fecha_entrega) FROM envios'),
      T('ex-1', 'exists', 'Intermedio', 'Lista los clientes (id y nombre) que tienen al menos una devolución. Usa EXISTS.', 'WHERE EXISTS (SELECT 1 FROM devoluciones d JOIN pedidos p ON p.id = d.pedido_id WHERE p.cliente_id = c.id).', 'SELECT c.id, c.nombre FROM clientes c WHERE EXISTS (SELECT 1 FROM devoluciones d JOIN pedidos p ON p.id = d.pedido_id WHERE p.cliente_id = c.id)'),
      T('fr-3', 'frame', 'Avanzado', 'Para los clientes 1 al 10, muestra cada pedido (cliente_id, id, fecha) junto con la fecha del primer pedido de ese cliente, usando FIRST_VALUE. Ordena por cliente, fecha e id.', 'FIRST_VALUE(fecha) OVER (PARTITION BY cliente_id ORDER BY fecha, id).', 'SELECT cliente_id, id, fecha, FIRST_VALUE(fecha) OVER (PARTITION BY cliente_id ORDER BY fecha, id) FROM pedidos WHERE cliente_id BETWEEN 1 AND 10 ORDER BY cliente_id, fecha, id', true),
      T('pv-2', 'pivot', 'Intermedio', 'Haz una tabla dinámica: una fila por canal (Web y App) y una columna con la cantidad de pedidos Entregados, otra con los Cancelados y otra con los Devueltos.', "SUM(CASE WHEN estado = 'Entregado' THEN 1 ELSE 0 END) AS entregados, y así con cada estado.", "SELECT canal, SUM(CASE WHEN estado = 'Entregado' THEN 1 ELSE 0 END), SUM(CASE WHEN estado = 'Cancelado' THEN 1 ELSE 0 END), SUM(CASE WHEN estado = 'Devuelto' THEN 1 ELSE 0 END) FROM pedidos GROUP BY canal"),
      T('pv-3', 'pivot', 'Intermedio', "Para los pedidos 1 al 10, muestra el id del pedido y en una sola celda la lista de sus productos en orden alfabético, separados por ', '.", "GROUP_CONCAT(pr.nombre, ', ' ORDER BY pr.nombre) junta los valores de un grupo en un solo texto.", "SELECT i.pedido_id, GROUP_CONCAT(pr.nombre, ', ' ORDER BY pr.nombre) FROM pedido_items i JOIN productos pr ON pr.id = i.producto_id WHERE i.pedido_id BETWEEN 1 AND 10 GROUP BY i.pedido_id"),
      {
        id: 'tg-3', topic: 'trigger', nivel: 'Intermedio',
        enunciado: "Crea un trigger llamado trg_devolucion que, después de insertar una fila en devoluciones, cambie el estado de ese pedido a 'Devuelto'.",
        pista: "CREATE TRIGGER trg_devolucion AFTER INSERT ON devoluciones BEGIN UPDATE pedidos SET estado = 'Devuelto' WHERE id = NEW.pedido_id; END;",
        solution: "CREATE TRIGGER trg_devolucion\nAFTER INSERT ON devoluciones\nBEGIN\n  UPDATE pedidos SET estado = 'Devuelto' WHERE id = NEW.pedido_id;\nEND;",
        check: function (db) {
          if (!one(db, "SELECT COUNT(*) FROM sqlite_master WHERE type = 'trigger' AND name = 'trg_devolucion'")) return bad('No existe el trigger trg_devolucion.');
          const p = one(db, "SELECT p.id FROM pedidos p JOIN pedido_items i ON i.pedido_id = p.id WHERE p.estado = 'Entregado' ORDER BY p.id LIMIT 1");
          const pr = one(db, 'SELECT producto_id FROM pedido_items WHERE pedido_id = ' + p + ' LIMIT 1');
          try { db.exec("INSERT INTO devoluciones (pedido_id, producto_id, motivo, fecha) VALUES (" + p + ", " + pr + ", 'Prueba', '2026-12-15')"); } catch (e) { return bad('Al probar el trigger con una devolución nueva hubo un error: ' + e.message); }
          if (one(db, 'SELECT estado FROM pedidos WHERE id = ' + p) !== 'Devuelto') return bad("Probé insertando una devolución y el pedido no cambió a 'Devuelto'.");
          return ok('Probé el trigger con una devolución nueva y el pedido cambió a Devuelto.');
        }
      },
      T('pf-3', 'perf', 'Intermedio', 'Cuenta los pedidos de 2026 escribiendo el filtro de forma que pueda usar un índice sobre fecha: compara la columna directamente con un rango, sin aplicar funciones como strftime a la columna.', "WHERE fecha >= '2026-01-01' AND fecha < '2027-01-01'. Si envuelves la columna en una función, el índice no se puede usar.", "SELECT COUNT(*) FROM pedidos WHERE fecha >= '2026-01-01' AND fecha < '2027-01-01'"),
      T('dq-1', 'quality', 'Básico', 'Perfil de nulos: en una sola fila, cuenta cuántos pedidos tienen el cupón vacío y cuántos tienen el canal vacío.', 'SUM(CASE WHEN cupon IS NULL THEN 1 ELSE 0 END) o COUNT(*) - COUNT(cupon).', 'SELECT COUNT(*) - COUNT(cupon), COUNT(*) - COUNT(canal) FROM pedidos'),
      T('dq-2', 'quality', 'Intermedio', 'Integridad referencial: cuenta los pedidos "huérfanos", es decir, cuyo cliente_id no existe en la tabla clientes. (El resultado correcto puede ser 0: también es un hallazgo.)', 'LEFT JOIN clientes y cuenta donde c.id IS NULL, o usa NOT EXISTS.', 'SELECT COUNT(*) FROM pedidos p LEFT JOIN clientes c ON c.id = p.cliente_id WHERE c.id IS NULL'),
      T('dq-4', 'quality', 'Intermedio', 'Regla de validez: cuenta los envíos cuya fecha de entrega es anterior a la fecha de envío (sería un error en los datos).', 'fecha_entrega < fecha_envio. Las filas con fecha_entrega NULL no cumplen la condición.', 'SELECT COUNT(*) FROM envios WHERE fecha_entrega < fecha_envio'),
      T('de-1', 'depat', 'Avanzado', 'Deduplicación: si un cliente reseñó el mismo producto varias veces, quédate solo con su reseña más reciente (si hay empate de fecha, la de mayor id). Muestra producto_id, cliente_id, estrellas y fecha.', 'ROW_NUMBER() OVER (PARTITION BY cliente_id, producto_id ORDER BY fecha DESC, id DESC) y filtra el número 1.', 'WITH r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY cliente_id, producto_id ORDER BY fecha DESC, id DESC) AS rn FROM resenas) SELECT producto_id, cliente_id, estrellas, fecha FROM r WHERE rn = 1')
    ],
    super: [
      T('nu-2', 'null', 'Básico', "Lista id, nombre y email de los clientes de Moca. Si no tienen email, muestra 'sin email'.", "COALESCE(email, 'sin email').", "SELECT id, nombre, COALESCE(email, 'sin email') FROM clientes WHERE ciudad = 'Moca'"),
      T('ex-2', 'exists', 'Intermedio', 'Lista los productos (id y nombre) que NO se vendieron en la tienda 7 durante noviembre de 2026. Usa NOT EXISTS.', "WHERE NOT EXISTS (SELECT 1 FROM venta_detalle vd JOIN ventas v ON v.id = vd.venta_id WHERE vd.producto_id = p.id AND v.tienda_id = 7 AND v.fecha >= '2026-11-01').", "SELECT p.id, p.nombre FROM productos p WHERE NOT EXISTS (SELECT 1 FROM venta_detalle vd JOIN ventas v ON v.id = vd.venta_id WHERE vd.producto_id = p.id AND v.tienda_id = 7 AND v.fecha >= '2026-11-01')"),
      T('fr-1', 'frame', 'Intermedio', 'Divide a los clientes registrados en 4 cuartiles según su gasto total (cuartil 1 = los que más gastan). Si empatan, ordena por cliente_id. Muestra cliente_id, gasto redondeado a 2 y cuartil.', 'NTILE(4) OVER (ORDER BY gasto DESC, cliente_id) sobre una CTE con el gasto por cliente.', 'WITH g AS (SELECT v.cliente_id, SUM(' + LINE + ') AS gasto FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id WHERE v.cliente_id IS NOT NULL GROUP BY v.cliente_id) SELECT cliente_id, ROUND(gasto, 2), NTILE(4) OVER (ORDER BY gasto DESC, cliente_id) FROM g'),
      T('pv-1', 'pivot', 'Intermedio', 'Tabla dinámica: una fila por tienda (tienda_id) con la cantidad de ventas pagadas en Efectivo, con Tarjeta y por Transferencia, cada una en su columna.', "SUM(CASE WHEN metodo_pago = 'Efectivo' THEN 1 ELSE 0 END) AS efectivo, ...", "SELECT tienda_id, SUM(CASE WHEN metodo_pago = 'Efectivo' THEN 1 ELSE 0 END), SUM(CASE WHEN metodo_pago = 'Tarjeta' THEN 1 ELSE 0 END), SUM(CASE WHEN metodo_pago = 'Transferencia' THEN 1 ELSE 0 END) FROM ventas GROUP BY tienda_id"),
      T('rc-3', 'recur', 'Avanzado', 'Genera el calendario completo de noviembre de 2026 con una CTE recursiva y muestra cuántas ventas tuvo la tienda 7 cada día, incluyendo los días sin ventas (con 0). Ordena por fecha.', "WITH RECURSIVE cal(d) AS (SELECT '2026-11-01' UNION ALL SELECT date(d, '+1 day') FROM cal WHERE d < '2026-11-30') y luego LEFT JOIN con las ventas.", "WITH RECURSIVE cal(d) AS (SELECT '2026-11-01' UNION ALL SELECT date(d, '+1 day') FROM cal WHERE d < '2026-11-30') SELECT cal.d, COUNT(v.id) FROM cal LEFT JOIN ventas v ON v.fecha = cal.d AND v.tienda_id = 7 GROUP BY cal.d ORDER BY cal.d", true),
      {
        id: 'up-1', topic: 'upsert', nivel: 'Intermedio',
        enunciado: 'Llegó mercancía a la tienda 1: 50 unidades del producto 1 y 30 del producto 2. Regístralas con INSERT ... ON CONFLICT DO UPDATE, sumando al stock que ya existe.',
        pista: 'INSERT INTO inventario (tienda_id, producto_id, stock, punto_reorden) VALUES (1, 1, 50, 30), (1, 2, 30, 30) ON CONFLICT (tienda_id, producto_id) DO UPDATE SET stock = stock + excluded.stock;',
        solution: 'INSERT INTO inventario (tienda_id, producto_id, stock, punto_reorden)\nVALUES (1, 1, 50, 30), (1, 2, 30, 30)\nON CONFLICT (tienda_id, producto_id)\nDO UPDATE SET stock = stock + excluded.stock;',
        check: function (db, ref, sql) {
          const a = rows(db, 'SELECT producto_id, stock FROM inventario WHERE tienda_id = 1 AND producto_id IN (1, 2) ORDER BY producto_id'), b = rows(ref, 'SELECT producto_id, stock FROM inventario WHERE tienda_id = 1 AND producto_id IN (1, 2) ORDER BY producto_id');
          if (a.length !== 2 || a[0][1] !== b[0][1] + 50 || a[1][1] !== b[1][1] + 30) return bad('El stock del producto 1 debe subir 50 y el del producto 2 debe subir 30.');
          if (one(db, 'SELECT COUNT(*) FROM inventario') !== one(ref, 'SELECT COUNT(*) FROM inventario')) return bad('No deben crearse filas nuevas: esos productos ya existían en la tienda 1.');
          if (!has(sql, /ON\s+CONFLICT/i)) return bad('El resultado está bien, pero el reto pide usar INSERT ... ON CONFLICT.');
          return ok('Stock actualizado con UPSERT.');
        }
      },
      {
        id: 'up-2', topic: 'upsert', nivel: 'Avanzado',
        enunciado: 'Carga idempotente: crea la tabla resumen_diario (fecha como PRIMARY KEY, ventas) y llénala con la cantidad de ventas por día. El script debe poder ejecutarse dos veces seguidas sin error y sin duplicar filas: usa CREATE TABLE IF NOT EXISTS e INSERT ... ON CONFLICT DO UPDATE.',
        pista: 'CREATE TABLE IF NOT EXISTS resumen_diario (fecha TEXT PRIMARY KEY, ventas INTEGER); INSERT INTO resumen_diario (fecha, ventas) SELECT fecha, COUNT(*) FROM ventas WHERE true GROUP BY fecha ON CONFLICT (fecha) DO UPDATE SET ventas = excluded.ventas;',
        solution: 'CREATE TABLE IF NOT EXISTS resumen_diario (fecha TEXT PRIMARY KEY, ventas INTEGER);\nINSERT INTO resumen_diario (fecha, ventas)\nSELECT fecha, COUNT(*) FROM ventas WHERE true GROUP BY fecha\nON CONFLICT (fecha) DO UPDATE SET ventas = excluded.ventas;',
        check: function (db, ref, sql) {
          try { db.exec(sql); } catch (e) { return bad('Ejecuté tu script una segunda vez y falló: ' + e.message + '. Un proceso idempotente debe poder repetirse.'); }
          let a; try { a = rows(db, 'SELECT fecha, ventas FROM resumen_diario ORDER BY fecha'); } catch (e) { return bad('No existe la tabla resumen_diario con columnas fecha y ventas.'); }
          const b = rows(db, 'SELECT fecha, COUNT(*) FROM ventas GROUP BY fecha ORDER BY fecha');
          if (a.length !== b.length) return bad('Después de ejecutar dos veces, la tabla tiene ' + a.length + ' filas y se esperaban ' + b.length + '.');
          for (let i = 0; i < a.length; i++) if (a[i][0] !== b[i][0] || a[i][1] !== b[i][1]) return bad('El día ' + b[i][0] + ' no tiene la cantidad correcta.');
          return ok('Ejecuté tu script dos veces y el resultado no cambió: es idempotente.');
        }
      },
      {
        id: 'tg-1', topic: 'trigger', nivel: 'Avanzado',
        enunciado: 'Auditoría de precios: crea la tabla auditoria_precios (producto_id, precio_anterior, precio_nuevo, fecha) y un trigger trg_auditoria_precio que, después de cada cambio de precio en productos, guarde una fila con el precio viejo (OLD) y el nuevo (NEW).',
        pista: "CREATE TRIGGER trg_auditoria_precio AFTER UPDATE OF precio ON productos BEGIN INSERT INTO auditoria_precios VALUES (NEW.id, OLD.precio, NEW.precio, date('now')); END;",
        solution: "CREATE TABLE auditoria_precios (producto_id INTEGER, precio_anterior REAL, precio_nuevo REAL, fecha TEXT);\nCREATE TRIGGER trg_auditoria_precio\nAFTER UPDATE OF precio ON productos\nBEGIN\n  INSERT INTO auditoria_precios (producto_id, precio_anterior, precio_nuevo, fecha)\n  VALUES (NEW.id, OLD.precio, NEW.precio, date('now'));\nEND;",
        check: function (db) {
          if (!one(db, "SELECT COUNT(*) FROM sqlite_master WHERE type = 'trigger' AND name = 'trg_auditoria_precio'")) return bad('No existe el trigger trg_auditoria_precio.');
          const antes = one(db, 'SELECT precio FROM productos WHERE id = 5');
          let n0; try { n0 = one(db, 'SELECT COUNT(*) FROM auditoria_precios'); } catch (e) { return bad('No existe la tabla auditoria_precios.'); }
          try { db.exec('UPDATE productos SET precio = precio + 10 WHERE id = 5'); } catch (e) { return bad('Al probar el trigger hubo un error: ' + e.message); }
          let r; try { r = rows(db, 'SELECT producto_id, precio_anterior, precio_nuevo FROM auditoria_precios'); } catch (e) { return bad('La tabla debe tener producto_id, precio_anterior y precio_nuevo.'); }
          if (r.length !== n0 + 1) return bad('Probé cambiando un precio y la auditoría no guardó exactamente una fila.');
          const x = r[r.length - 1];
          if (x[0] !== 5 || Math.abs(x[1] - antes) > 0.01 || Math.abs(x[2] - (antes + 10)) > 0.01) return bad('La fila de auditoría no tiene el producto, el precio anterior o el nuevo correctos.');
          return ok('Probé subiendo un precio y la auditoría lo registró.');
        }
      },
      {
        id: 'pf-1', topic: 'perf', nivel: 'Intermedio',
        enunciado: "Haz que esta consulta use un índice en lugar de recorrer toda la tabla: SELECT * FROM ventas WHERE fecha = '2026-11-15'. Crea el índice idx_ventas_fecha y revisa la diferencia con EXPLAIN QUERY PLAN.",
        pista: "CREATE INDEX idx_ventas_fecha ON ventas (fecha); y luego EXPLAIN QUERY PLAN SELECT * FROM ventas WHERE fecha = '2026-11-15'; Antes dice SCAN; después, SEARCH ... USING INDEX.",
        solution: "CREATE INDEX idx_ventas_fecha ON ventas (fecha);\nEXPLAIN QUERY PLAN SELECT * FROM ventas WHERE fecha = '2026-11-15';",
        check: function (db) {
          const p = rows(db, "EXPLAIN QUERY PLAN SELECT * FROM ventas WHERE fecha = '2026-11-15'").map(r => r[r.length - 1]).join(' ');
          if (!/USING INDEX idx_ventas_fecha/i.test(p)) return bad('El plan todavía no usa idx_ventas_fecha. Plan actual: ' + p);
          return ok('Ahora el plan dice: ' + p);
        }
      },
      T('dq-3', 'quality', 'Intermedio', 'Duplicados lógicos: busca nombres de clientes que aparecen más de una vez. Muestra el nombre y cuántas veces se repite.', 'GROUP BY nombre HAVING COUNT(*) > 1.', 'SELECT nombre, COUNT(*) FROM clientes GROUP BY nombre HAVING COUNT(*) > 1'),
      T('de-2', 'depat', 'Intermedio', "Carga incremental con watermark: la última carga llegó hasta el 2026-11-20. En una fila, muestra cuántas ventas nuevas hay después de esa fecha y cuál será el nuevo watermark (la fecha máxima).", "COUNT(*) y MAX(fecha) con WHERE fecha > '2026-11-20'.", "SELECT COUNT(*), MAX(fecha) FROM ventas WHERE fecha > '2026-11-20'"),
      {
        id: 'de-3', topic: 'depat', nivel: 'Avanzado',
        enunciado: 'Tabla de hechos incremental: crea hechos_ventas (venta_id PRIMARY KEY, tienda_id, fecha, monto) y cárgala con las ventas de octubre de 2026. Luego, en el mismo script, carga solo lo nuevo (las ventas con fecha mayor al MAX(fecha) que ya está en hechos_ventas). Al final debe tener octubre y noviembre, sin duplicados.',
        pista: 'Primera carga con WHERE fecha BETWEEN octubre; segunda carga con WHERE v.fecha > (SELECT MAX(fecha) FROM hechos_ventas). El monto de cada venta es la suma de cantidad × precio_unitario × (1 − descuento).',
        solution: "CREATE TABLE hechos_ventas (venta_id INTEGER PRIMARY KEY, tienda_id INTEGER, fecha TEXT, monto REAL);\n\nINSERT INTO hechos_ventas\nSELECT v.id, v.tienda_id, v.fecha, SUM(vd.cantidad * vd.precio_unitario * (1 - vd.descuento))\nFROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id\nWHERE v.fecha BETWEEN '2026-10-01' AND '2026-10-31'\nGROUP BY v.id;\n\nINSERT INTO hechos_ventas\nSELECT v.id, v.tienda_id, v.fecha, SUM(vd.cantidad * vd.precio_unitario * (1 - vd.descuento))\nFROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id\nWHERE v.fecha > (SELECT MAX(fecha) FROM hechos_ventas)\nGROUP BY v.id;",
        check: function (db, ref, sql) {
          let a; try { a = rows(db, 'SELECT COUNT(*), COUNT(DISTINCT venta_id), MIN(fecha), MAX(fecha), ROUND(SUM(monto), 2) FROM hechos_ventas')[0]; } catch (e) { return bad('No existe la tabla hechos_ventas con venta_id, tienda_id, fecha y monto.'); }
          const b = rows(db, "SELECT COUNT(*), COUNT(*), MIN(v.fecha), MAX(v.fecha), ROUND(SUM(" + LINE + "), 2) FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id WHERE v.fecha >= '2026-10-01'")[0];
          const n = one(db, "SELECT COUNT(*) FROM ventas WHERE fecha >= '2026-10-01'");
          if (a[0] !== n) return bad('hechos_ventas tiene ' + a[0] + ' filas y se esperaban ' + n + ' (las ventas de octubre y noviembre).');
          if (a[1] !== a[0]) return bad('Hay ventas duplicadas.');
          if (a[2] !== b[2] || a[3] !== b[3]) return bad('Las fechas deben ir de ' + b[2] + ' a ' + b[3] + '.');
          if (Math.abs(a[4] - b[4]) > 0.05) return bad('La suma de los montos no cuadra con venta_detalle.');
          if ((String(sql).match(/INSERT/gi) || []).length < 2) return bad('El resultado cuadra, pero el reto pide dos cargas: la inicial y la incremental.');
          return ok('Carga inicial e incremental correctas: ' + a[0] + ' ventas, sin duplicados.');
        }
      }
    ],
    clinica: [
      T('nu-4', 'null', 'Avanzado', "Por aseguradora (los pacientes sin aseguradora como 'Sin seguro'), calcula el porcentaje del monto facturado que cubrió el seguro, redondeado a 1. Usa NULLIF para evitar una división entre cero.", 'SUM(cubierto_seguro) * 100.0 / NULLIF(SUM(monto), 0). NULLIF(x, 0) devuelve NULL si x es 0.', "SELECT COALESCE(p.aseguradora, 'Sin seguro') AS ars, ROUND(SUM(f.cubierto_seguro) * 100.0 / NULLIF(SUM(f.monto), 0), 1) FROM facturas f JOIN citas c ON c.id = f.cita_id JOIN pacientes p ON p.id = c.paciente_id GROUP BY ars"),
      T('ex-3', 'exists', 'Básico', 'Lista los médicos (id y nombre) que tienen al menos una cita Programada.', "EXISTS (SELECT 1 FROM citas c WHERE c.medico_id = m.id AND c.estado = 'Programada').", "SELECT m.id, m.nombre FROM medicos m WHERE EXISTS (SELECT 1 FROM citas c WHERE c.medico_id = m.id AND c.estado = 'Programada')"),
      T('fr-4', 'frame', 'Avanzado', 'Cuenta las citas Completadas por mes (YYYY-MM) y, al lado, el máximo mensual alcanzado hasta ese mes (máximo acumulado). Ordena por mes.', 'MAX(n) OVER (ORDER BY mes ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW).', "WITH m AS (SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) AS n FROM citas WHERE estado = 'Completada' GROUP BY mes) SELECT mes, n, MAX(n) OVER (ORDER BY mes ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM m ORDER BY mes", true),
      T('pv-4', 'pivot', 'Avanzado', 'Tabla dinámica por trimestre: una fila por especialidad con las citas Completadas en Q1, Q2, Q3 y Q4 de 2026, cada trimestre en su columna.', "Trimestre = (CAST(strftime('%m', fecha) AS INTEGER) + 2) / 3. Luego SUM(CASE WHEN trimestre = 1 THEN 1 ELSE 0 END) ...", "SELECT m.especialidad, SUM(CASE WHEN (CAST(strftime('%m', c.fecha) AS INTEGER) + 2) / 3 = 1 THEN 1 ELSE 0 END), SUM(CASE WHEN (CAST(strftime('%m', c.fecha) AS INTEGER) + 2) / 3 = 2 THEN 1 ELSE 0 END), SUM(CASE WHEN (CAST(strftime('%m', c.fecha) AS INTEGER) + 2) / 3 = 3 THEN 1 ELSE 0 END), SUM(CASE WHEN (CAST(strftime('%m', c.fecha) AS INTEGER) + 2) / 3 = 4 THEN 1 ELSE 0 END) FROM citas c JOIN medicos m ON m.id = c.medico_id WHERE c.estado = 'Completada' GROUP BY m.especialidad"),
      T('rc-1', 'recur', 'Intermedio', 'Cadena de mando: partiendo del médico 3, sube por jefe_id hasta la directora. Muestra id, nombre y nivel (0 = el médico 3, 1 = su jefe, etc.), en orden de nivel.', 'WITH RECURSIVE cadena AS (SELECT id, nombre, jefe_id, 0 AS nivel FROM medicos WHERE id = 3 UNION ALL SELECT m.id, m.nombre, m.jefe_id, c.nivel + 1 FROM medicos m JOIN cadena c ON m.id = c.jefe_id).', 'WITH RECURSIVE cadena AS (SELECT id, nombre, jefe_id, 0 AS nivel FROM medicos WHERE id = 3 UNION ALL SELECT m.id, m.nombre, m.jefe_id, c.nivel + 1 FROM medicos m JOIN cadena c ON m.id = c.jefe_id) SELECT id, nombre, nivel FROM cadena ORDER BY nivel', true),
      T('rc-4', 'recur', 'Avanzado', 'Organigrama: baja desde la directora (sin jefe, nivel 0) por toda la jerarquía y cuenta cuántos médicos hay en cada nivel.', 'Empieza con WHERE jefe_id IS NULL y en la parte recursiva une medicos m JOIN org o ON m.jefe_id = o.id.', 'WITH RECURSIVE org AS (SELECT id, 0 AS nivel FROM medicos WHERE jefe_id IS NULL UNION ALL SELECT m.id, o.nivel + 1 FROM medicos m JOIN org o ON m.jefe_id = o.id) SELECT nivel, COUNT(*) FROM org GROUP BY nivel ORDER BY nivel', true),
      {
        id: 'tg-2', topic: 'trigger', nivel: 'Avanzado',
        enunciado: "Regla de negocio: crea un trigger trg_cita_valida que, antes de insertar una cita, la rechace con RAISE(ABORT, 'Fecha inválida') si la fecha es anterior a '2026-01-01'.",
        pista: "CREATE TRIGGER trg_cita_valida BEFORE INSERT ON citas WHEN NEW.fecha < '2026-01-01' BEGIN SELECT RAISE(ABORT, 'Fecha inválida'); END;",
        solution: "CREATE TRIGGER trg_cita_valida\nBEFORE INSERT ON citas\nWHEN NEW.fecha < '2026-01-01'\nBEGIN\n  SELECT RAISE(ABORT, 'Fecha inválida');\nEND;",
        check: function (db) {
          if (!one(db, "SELECT COUNT(*) FROM sqlite_master WHERE type = 'trigger' AND name = 'trg_cita_valida'")) return bad('No existe el trigger trg_cita_valida.');
          let fallo = false;
          try { db.exec("INSERT INTO citas (paciente_id, medico_id, fecha, hora, estado) VALUES (1, 2, '2025-12-31', '09:00', 'Programada')"); } catch (e) { fallo = true; }
          if (!fallo) return bad('Probé insertar una cita del 2025-12-31 y el trigger la dejó pasar.');
          try { db.exec("INSERT INTO citas (paciente_id, medico_id, fecha, hora, estado) VALUES (1, 2, '2026-12-20', '09:00', 'Programada')"); } catch (e) { return bad('El trigger también rechazó una cita válida del 2026-12-20.'); }
          return ok('Probé dos inserciones: rechazó la de 2025 y aceptó la de 2026.');
        }
      },
      T('dq-5', 'quality', 'Intermedio', 'Reglas de validez en facturas: cuenta cuántas facturas rompen al menos una de estas reglas: lo cubierto por el seguro es mayor que el monto, o está pagada (pagada = 1) pero no tiene fecha_pago.', 'WHERE cubierto_seguro > monto OR (pagada = 1 AND fecha_pago IS NULL).', 'SELECT COUNT(*) FROM facturas WHERE cubierto_seguro > monto OR (pagada = 1 AND fecha_pago IS NULL)')
    ],
    mlb: [
      T('ex-4', 'exists', 'Avanzado', 'Lista los equipos (nombre) que ganaron al menos un juego por 5 carreras o más de diferencia, ya sea como locales o como visitantes. Usa EXISTS.', 'EXISTS (SELECT 1 FROM juegos g WHERE (g.local_id = e.id AND g.carreras_local - g.carreras_visitante >= 5) OR (g.visitante_id = e.id AND ...)).', 'SELECT e.nombre FROM equipos e WHERE EXISTS (SELECT 1 FROM juegos g WHERE (g.local_id = e.id AND g.carreras_local - g.carreras_visitante >= 5) OR (g.visitante_id = e.id AND g.carreras_visitante - g.carreras_local >= 5))'),
      T('fr-2', 'frame', 'Avanzado', 'Para los jugadores con salario registrado, muestra nombre, salario_usd y su percentil con PERCENT_RANK() (0 = el que menos gana, 1 = el que más), redondeado a 2.', 'ROUND(PERCENT_RANK() OVER (ORDER BY salario_usd), 2) y WHERE salario_usd IS NOT NULL.', 'SELECT nombre, salario_usd, ROUND(PERCENT_RANK() OVER (ORDER BY salario_usd), 2) FROM jugadores WHERE salario_usd IS NOT NULL'),
      T('rc-2', 'recur', 'Básico', 'Genera los números del 1 al 10 con una CTE recursiva, uno por fila.', 'WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 10) SELECT x FROM n;', 'WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 10) SELECT x FROM n', true),
      {
        id: 'pf-2', topic: 'perf', nivel: 'Avanzado',
        enunciado: 'La consulta SELECT SUM(hits) FROM bateo WHERE jugador_id = 10 recorre toda la tabla, porque la llave primaria empieza por juego_id. Crea un índice que permita buscar directamente por jugador_id.',
        pista: 'Un índice sirve cuando la columna filtrada es la primera del índice: CREATE INDEX idx_bateo_jugador ON bateo (jugador_id);',
        solution: 'CREATE INDEX idx_bateo_jugador ON bateo (jugador_id);\nEXPLAIN QUERY PLAN SELECT SUM(hits) FROM bateo WHERE jugador_id = 10;',
        check: function (db) {
          const p = rows(db, 'EXPLAIN QUERY PLAN SELECT SUM(hits) FROM bateo WHERE jugador_id = 10').map(r => r[r.length - 1]).join(' ');
          if (!/USING (COVERING )?INDEX/i.test(p) || /autoindex/i.test(p)) return bad('El plan todavía no usa un índice sobre jugador_id. Plan actual: ' + p);
          return ok('Ahora el plan dice: ' + p);
        }
      }
    ],
    banco: [
      {
        id: 'up-3', topic: 'upsert', nivel: 'Intermedio',
        enunciado: "Dentro de una transacción (BEGIN ... COMMIT), registra el pago final del préstamo 4: un pago de 15000 con fecha '2026-12-15' y 0 días de atraso, y cambia el estado del préstamo a 'Pagado'. O se hacen las dos cosas, o ninguna.",
        pista: "BEGIN; INSERT INTO pagos (prestamo_id, fecha, monto, dias_atraso) VALUES (4, '2026-12-15', 15000, 0); UPDATE prestamos SET estado = 'Pagado' WHERE id = 4; COMMIT;",
        solution: "BEGIN;\nINSERT INTO pagos (prestamo_id, fecha, monto, dias_atraso) VALUES (4, '2026-12-15', 15000, 0);\nUPDATE prestamos SET estado = 'Pagado' WHERE id = 4;\nCOMMIT;",
        check: function (db, ref, sql) {
          if (one(db, "SELECT COUNT(*) FROM pagos WHERE prestamo_id = 4 AND fecha = '2026-12-15' AND monto = 15000 AND dias_atraso = 0") !== 1) return bad('No encuentro el pago de 15000 del 2026-12-15 para el préstamo 4.');
          if (one(db, 'SELECT estado FROM prestamos WHERE id = 4') !== 'Pagado') return bad("El préstamo 4 debe quedar en estado 'Pagado'.");
          if (!has(sql, /\bBEGIN\b/i) || !has(sql, /\b(COMMIT|END)\b/i)) return bad('Los datos están bien, pero el reto pide hacerlo dentro de BEGIN ... COMMIT.');
          return ok('Transacción confirmada: pago y estado guardados juntos.');
        }
      },
      {
        id: 'up-4', topic: 'upsert', nivel: 'Intermedio',
        enunciado: 'Practica deshacer: inicia una transacción, borra todos los pagos con más de 30 días de atraso y luego deshaz el cambio con ROLLBACK. Al final la tabla pagos debe quedar igual que antes.',
        pista: 'BEGIN; DELETE FROM pagos WHERE dias_atraso > 30; SELECT COUNT(*) FROM pagos; ROLLBACK;',
        solution: 'BEGIN;\nDELETE FROM pagos WHERE dias_atraso > 30;\nSELECT COUNT(*) FROM pagos;  -- aquí ya no están\nROLLBACK;\nSELECT COUNT(*) FROM pagos;  -- volvieron',
        check: function (db, ref, sql) {
          if (one(db, 'SELECT COUNT(*) FROM pagos') !== one(ref, 'SELECT COUNT(*) FROM pagos')) return bad('La tabla pagos cambió: el ROLLBACK debe dejarla como estaba.');
          if (!has(sql, /\bDELETE\b/i) || !has(sql, /\bROLLBACK\b/i)) return bad('El reto pide hacer el DELETE dentro de la transacción y luego ROLLBACK.');
          return ok('El borrado se deshizo con ROLLBACK: la tabla quedó intacta.');
        }
      }
    ],
    rrhh: [
      {
        id: 'de-4', topic: 'depat', nivel: 'Avanzado',
        enunciado: "Historial de salarios (SCD tipo 2): crea dim_empleado_hist (empleado_id, salario, desde, hasta, vigente) y cárgala con todos los empleados (desde = fecha_ingreso, hasta = NULL, vigente = 1). Luego registra el aumento del empleado 2 a 50000 desde '2026-12-01': cierra su fila actual (hasta = '2026-11-30', vigente = 0) e inserta la fila nueva vigente.",
        pista: "1) CREATE TABLE ... 2) INSERT INTO dim_empleado_hist SELECT id, salario, fecha_ingreso, NULL, 1 FROM empleados; 3) UPDATE ... SET hasta = '2026-11-30', vigente = 0 WHERE empleado_id = 2 AND vigente = 1; 4) INSERT la fila nueva.",
        solution: "CREATE TABLE dim_empleado_hist (empleado_id INTEGER, salario REAL, desde TEXT, hasta TEXT, vigente INTEGER);\nINSERT INTO dim_empleado_hist (empleado_id, salario, desde, hasta, vigente)\nSELECT id, salario, fecha_ingreso, NULL, 1 FROM empleados;\n\nUPDATE dim_empleado_hist SET hasta = '2026-11-30', vigente = 0\nWHERE empleado_id = 2 AND vigente = 1;\nINSERT INTO dim_empleado_hist (empleado_id, salario, desde, hasta, vigente)\nVALUES (2, 50000, '2026-12-01', NULL, 1);",
        check: function (db) {
          let n; try { n = one(db, 'SELECT COUNT(*) FROM dim_empleado_hist'); } catch (e) { return bad('No existe la tabla dim_empleado_hist con las columnas pedidas.'); }
          const e = one(db, 'SELECT COUNT(*) FROM empleados');
          if (n !== e + 1) return bad('La tabla debe tener una fila por empleado más la fila nueva del empleado 2 (' + (e + 1) + ' filas). Tiene ' + n + '.');
          if (one(db, 'SELECT COUNT(*) FROM dim_empleado_hist WHERE vigente = 1') !== e) return bad('Cada empleado debe tener exactamente una fila vigente.');
          const h = rows(db, 'SELECT salario, desde, hasta, vigente FROM dim_empleado_hist WHERE empleado_id = 2 ORDER BY desde');
          const s0 = one(db, 'SELECT salario FROM empleados WHERE id = 2'), f0 = one(db, 'SELECT fecha_ingreso FROM empleados WHERE id = 2');
          if (h.length !== 2) return bad('El empleado 2 debe tener 2 filas: la vieja cerrada y la nueva.');
          if (h[0][0] !== s0 || h[0][1] !== f0 || h[0][2] !== '2026-11-30' || h[0][3] !== 0) return bad('La fila vieja del empleado 2 debe conservar su salario y fecha de ingreso, con hasta = 2026-11-30 y vigente = 0.');
          if (h[1][0] !== 50000 || h[1][1] !== '2026-12-01' || h[1][2] !== null || h[1][3] !== 1) return bad('La fila nueva debe tener salario 50000, desde 2026-12-01, hasta NULL y vigente 1.');
          return ok('Historial SCD tipo 2 correcto: el cambio quedó registrado sin perder el pasado.');
        }
      }
    ]
  };
  Object.keys(add).forEach(k => { LAB.dbs[k].preguntas = LAB.dbs[k].preguntas.concat(add[k]); });
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
