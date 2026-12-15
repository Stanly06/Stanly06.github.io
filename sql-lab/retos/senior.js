/* ============================================================
   retos/senior.js
   Retos de nivel senior de Data Engineering:
   modelado dimensional, SCD, MERGE/CDC, planes de ejecución,
   pruebas de datos, lakehouse y diseño de pipelines.

   Muchos retos modifican la base. Para revisarlos, el motor
   ejecuta la solución oficial en una copia limpia ("ref") y
   compara las tablas resultantes con las del usuario.
   ============================================================ */
(function (root) {
  'use strict';
  const LAB = root.LAB;
  const rows = (db, sql) => { const r = db.exec(sql); return r.length ? r[0].values : []; };
  const one = (db, sql) => { const r = rows(db, sql); return r.length ? r[0][0] : null; };
  const ok = msg => ({ ok: true, msg: msg || 'Correcto.' });
  const bad = msg => ({ ok: false, msg });
  const norm = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v);
  const firma = (db, q) => JSON.stringify(rows(db, q).map(r => r.map(norm)));
  const plan = (db, q) => rows(db, 'EXPLAIN QUERY PLAN ' + q).map(r => r[3]).join(' | ');
  const LINE = 'vd.cantidad * vd.precio_unitario * (1 - vd.descuento)';

  /* Reto que se responde con una consulta (se compara el resultado) */
  const T = (id, topic, nivel, enunciado, pista, expected, ordered) => ({ id, topic, nivel, enunciado, pista, expected, ordered: !!ordered });

  /* Reto que modifica la base: compara las consultas "revisar" entre tu base y la de referencia.
     Si idem = true, ejecuta tu script una segunda vez para comprobar que es idempotente. */
  function C(id, topic, nivel, enunciado, pista, solution, revisar, opciones) {
    const o = opciones || {};
    return {
      id, topic, nivel, enunciado, pista, solution,
      check: function (db, ref, sql) {
        ref.exec(this.solution);
        for (const [q, msg] of revisar) {
          let a;
          try { a = firma(db, q); } catch (e) { return bad(msg + ' (' + e.message + ')'); }
          if (a !== firma(ref, q)) return bad(msg);
        }
        if (o.extra) { const r = o.extra(db, sql); if (r) return bad(r); }
        if (o.idem) {
          try { db.exec(sql); } catch (e) { return bad('Tu script funciona una vez, pero al repetirlo da error: ' + e.message + '. Un proceso idempotente se puede ejecutar varias veces sin romperse.'); }
          for (const [q] of revisar) if (firma(db, q) !== firma(ref, q)) return bad('Tu script funciona una vez, pero al repetirlo cambia el resultado (duplica o altera filas). No es idempotente.');
        }
        return ok(o.okMsg || 'Correcto. Tus tablas quedaron igual que las de la solución.');
      }
    };
  }

  LAB.topics.push(
    ['modelo', 'Modelado dimensional', 'Hechos, dimensiones, estrella, copo de nieve y granularidad', 5],
    ['scd', 'Historia: SCD 1, 2 y 3', 'Guardar cómo cambian los datos con el tiempo', 5],
    ['merge', 'MERGE, idempotencia y CDC', 'Cargar lotes sin duplicar y leer registros de cambios', 5],
    ['plan', 'Planes de ejecución avanzados', 'Índices compuestos, de cobertura y parciales', 5],
    ['tests', 'Pruebas y contratos de datos', 'unique, not_null, accepted_values, relaciones y frescura', 5],
    ['lake', 'Lakehouse y particiones', 'Medallion (bronze, silver, gold), particiones y sesgo', 5],
    ['diseno', 'Diseño de pipelines', 'Watermarks, tablas de control y métricas de SLA', 5]
  );
  LAB.blocks.push([5, 'Data Engineering senior', 'Senior Data Engineering']);

  const add = {
    super: [
      C('mo-1', 'modelo', 'Intermedio', 'Esquema estrella: crea la dimensión dim_producto (producto_id, nombre, categoria, marca, precio) uniendo productos con categorias, para que la categoría quede como texto dentro de la misma tabla.', 'CREATE TABLE dim_producto AS SELECT p.id AS producto_id, p.nombre, c.nombre AS categoria, ... FROM productos p JOIN categorias c ON ...',
        'CREATE TABLE dim_producto AS\nSELECT p.id AS producto_id, p.nombre, c.nombre AS categoria, p.marca, p.precio\nFROM productos p\nJOIN categorias c ON c.id = p.categoria_id;',
        [['SELECT producto_id, nombre, categoria, marca, precio FROM dim_producto ORDER BY producto_id', 'dim_producto debe tener una fila por producto con las columnas producto_id, nombre, categoria (el nombre de la categoría), marca y precio.']]),
      C('mo-2', 'modelo', 'Avanzado', 'Crea la dimensión de fechas dim_fecha con un día por fila de todo 2026 y las columnas fecha, anio, mes, trimestre, dia_semana (0 = domingo) y es_fin_de_semana (1 o 0). Usa una CTE recursiva.', "WITH RECURSIVE d(fecha) AS (SELECT '2026-01-01' UNION ALL SELECT date(fecha, '+1 day') FROM d WHERE fecha < '2026-12-31'). Los números salen de strftime con CAST(... AS INTEGER).",
        "CREATE TABLE dim_fecha AS\nWITH RECURSIVE d(fecha) AS (\n  SELECT '2026-01-01'\n  UNION ALL\n  SELECT date(fecha, '+1 day') FROM d WHERE fecha < '2026-12-31'\n)\nSELECT fecha,\n       CAST(strftime('%Y', fecha) AS INTEGER) AS anio,\n       CAST(strftime('%m', fecha) AS INTEGER) AS mes,\n       (CAST(strftime('%m', fecha) AS INTEGER) + 2) / 3 AS trimestre,\n       CAST(strftime('%w', fecha) AS INTEGER) AS dia_semana,\n       CASE WHEN strftime('%w', fecha) IN ('0', '6') THEN 1 ELSE 0 END AS es_fin_de_semana\nFROM d;",
        [['SELECT COUNT(*), MIN(fecha), MAX(fecha) FROM dim_fecha', 'dim_fecha debe tener los 365 días de 2026, del 2026-01-01 al 2026-12-31.'],
          ['SELECT SUM(anio), SUM(mes), SUM(trimestre), SUM(dia_semana), SUM(es_fin_de_semana) FROM dim_fecha', 'Las fechas están bien, pero alguna columna (anio, mes, trimestre, dia_semana o es_fin_de_semana) no tiene los valores correctos. Revisa que sean números y no texto.']]),
      C('mo-3', 'modelo', 'Avanzado', 'Crea la tabla de hechos fact_ventas con granularidad de una fila por línea de venta: venta_id, producto_id, tienda_id, cliente_id, fecha, cantidad y monto (cantidad × precio_unitario × (1 − descuento), sin redondear).', 'La granularidad la manda venta_detalle; de ventas traes tienda_id, cliente_id y fecha con un JOIN.',
        'CREATE TABLE fact_ventas AS\nSELECT vd.venta_id, vd.producto_id, v.tienda_id, v.cliente_id, v.fecha, vd.cantidad,\n       ' + LINE + ' AS monto\nFROM venta_detalle vd\nJOIN ventas v ON v.id = vd.venta_id;',
        [['SELECT COUNT(*), COUNT(DISTINCT venta_id), SUM(cantidad), SUM(cliente_id IS NULL), MIN(fecha), MAX(fecha) FROM fact_ventas', 'fact_ventas debe tener exactamente una fila por línea de venta_detalle, con venta_id, producto_id, tienda_id, cliente_id, fecha y cantidad.'],
          ['SELECT ROUND(SUM(monto), 0), SUM(tienda_id) FROM fact_ventas', 'Las filas cuadran, pero el monto o la tienda no. Revisa la fórmula del monto (sin redondear).']]),
      T('mo-4', 'modelo', 'Intermedio', 'Granularidad: muestra en una fila cuántas líneas tiene venta_detalle y cuántas filas tendría un hecho resumido a una fila por (fecha, tienda, producto).', 'Cuenta las combinaciones distintas con SELECT DISTINCT v.fecha, v.tienda_id, vd.producto_id dentro de una subconsulta.', 'SELECT (SELECT COUNT(*) FROM venta_detalle), COUNT(*) FROM (SELECT DISTINCT v.fecha, v.tienda_id, vd.producto_id FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id)'),
      T('mo-5', 'modelo', 'Intermedio', 'Trampa de multiplicación (fan-out): por tienda, muestra cuántas ventas hubo y cuántas unidades se vendieron, en una sola consulta con JOIN a venta_detalle. Ojo: el JOIN repite cada venta una vez por línea.', 'COUNT(*) contaría líneas, no ventas. Usa COUNT(DISTINCT v.id) para las ventas y SUM(vd.cantidad) para las unidades.', 'SELECT v.tienda_id, COUNT(DISTINCT v.id), SUM(vd.cantidad) FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id GROUP BY v.tienda_id'),
      {
        id: 'pl-1', topic: 'plan', nivel: 'Avanzado',
        enunciado: 'Índice de cobertura: haz que esta consulta se responda solo con un índice, sin leer la tabla: SELECT producto_id, SUM(cantidad) FROM venta_detalle GROUP BY producto_id. El plan debe decir COVERING INDEX.',
        pista: 'Un índice "cubre" una consulta cuando trae todas las columnas que ella usa. Crea un índice sobre (producto_id, cantidad) y mira EXPLAIN QUERY PLAN.',
        solution: 'CREATE INDEX idx_vd_producto_cantidad ON venta_detalle (producto_id, cantidad);\n\nEXPLAIN QUERY PLAN\nSELECT producto_id, SUM(cantidad) FROM venta_detalle GROUP BY producto_id;',
        check: function (db) {
          const p = plan(db, 'SELECT producto_id, SUM(cantidad) FROM venta_detalle GROUP BY producto_id');
          if (!/COVERING INDEX/.test(p)) return bad('El plan todavía es: ' + p + '. Necesitas un índice que tenga producto_id y cantidad.');
          return ok('El plan ahora es: ' + p + '. La consulta no toca la tabla.');
        }
      },
      {
        id: 'pl-2', topic: 'plan', nivel: 'Avanzado',
        enunciado: "Índice compuesto en el orden correcto: haz que esta consulta busque por tienda Y por fecha dentro del índice: SELECT COUNT(*) FROM ventas WHERE tienda_id = 3 AND fecha >= '2026-11-01' AND fecha < '2026-12-01'.",
        pista: 'Regla: primero las columnas que se comparan con =, después la del rango. El índice va sobre (tienda_id, fecha), no al revés.',
        solution: "CREATE INDEX idx_ventas_tienda_fecha ON ventas (tienda_id, fecha);\n\nEXPLAIN QUERY PLAN\nSELECT COUNT(*) FROM ventas WHERE tienda_id = 3 AND fecha >= '2026-11-01' AND fecha < '2026-12-01';",
        check: function (db) {
          const p = plan(db, "SELECT COUNT(*) FROM ventas WHERE tienda_id = 3 AND fecha >= '2026-11-01' AND fecha < '2026-12-01'");
          if (!/tienda_id=\? AND fecha>\?/.test(p)) return bad('El plan es: ' + p + '. Debe usar un índice con tienda_id=? AND fecha>? AND fecha<?. Revisa el orden de las columnas.');
          return ok('Plan correcto: ' + p);
        }
      },
      T('lk-3', 'lake', 'Avanzado', "Problema de archivos pequeños: si particionas ventas por tienda y por mes (YYYY-MM), ¿cuántas particiones habría y cuántas tendrían menos de 150 filas? Muestra ambos números en una fila.", "Agrupa por tienda_id y strftime('%Y-%m', fecha) en una CTE y luego cuenta. SUM(n < 150) cuenta las pequeñas.", "WITH p AS (SELECT tienda_id, strftime('%Y-%m', fecha) AS mes, COUNT(*) AS n FROM ventas GROUP BY tienda_id, mes) SELECT COUNT(*), SUM(n < 150) FROM p"),
      T('lk-4', 'lake', 'Intermedio', 'Sesgo de datos (skew): muestra las 3 tiendas con mayor porcentaje del total de ventas: tienda_id y porcentaje redondeado a 2, de mayor a menor.', 'COUNT(*) * 100.0 / (SELECT COUNT(*) FROM ventas), agrupando por tienda, ORDER BY ... DESC LIMIT 3.', 'SELECT tienda_id, ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM ventas), 2) AS pct FROM ventas GROUP BY tienda_id ORDER BY pct DESC LIMIT 3', true),
      C('lk-2', 'lake', 'Intermedio', 'Capa gold: crea la tabla gold_ventas_mes con una fila por mes (YYYY-MM) y tienda: mes, tienda_id y monto (suma de cantidad × precio_unitario × (1 − descuento), redondeada a 2).', "Agrupa por strftime('%Y-%m', v.fecha) y v.tienda_id. Usa CREATE TABLE ... AS SELECT.",
        "CREATE TABLE gold_ventas_mes AS\nSELECT strftime('%Y-%m', v.fecha) AS mes, v.tienda_id, ROUND(SUM(" + LINE + "), 2) AS monto\nFROM ventas v\nJOIN venta_detalle vd ON vd.venta_id = v.id\nGROUP BY mes, v.tienda_id;",
        [['SELECT mes, tienda_id, monto FROM gold_ventas_mes ORDER BY mes, tienda_id', 'gold_ventas_mes debe tener una fila por mes y tienda con mes, tienda_id y monto redondeado a 2.']]),
      C('ds-1', 'diseno', 'Avanzado', "Pipeline con tabla de control: crea etl_control (proceso TEXT PRIMARY KEY, ultima_marca TEXT) con la fila ('ventas', '2026-11-20'). Luego crea stg_ventas con las ventas posteriores a esa marca (leyéndola de etl_control, sin escribir la fecha a mano) y al final actualiza ultima_marca con la fecha máxima cargada.", 'Tres pasos: CREATE + INSERT del control; CREATE TABLE stg_ventas AS SELECT * FROM ventas WHERE fecha > (SELECT ultima_marca ...); UPDATE etl_control SET ultima_marca = (SELECT MAX(fecha) FROM stg_ventas).',
        "CREATE TABLE etl_control (proceso TEXT PRIMARY KEY, ultima_marca TEXT);\nINSERT INTO etl_control VALUES ('ventas', '2026-11-20');\n\nCREATE TABLE stg_ventas AS\nSELECT * FROM ventas\nWHERE fecha > (SELECT ultima_marca FROM etl_control WHERE proceso = 'ventas');\n\nUPDATE etl_control\nSET ultima_marca = (SELECT MAX(fecha) FROM stg_ventas)\nWHERE proceso = 'ventas';",
        [['SELECT proceso, ultima_marca FROM etl_control', "etl_control debe tener una sola fila ('ventas', ...) con ultima_marca igual a la fecha máxima cargada."],
          ['SELECT COUNT(*), MIN(fecha), MAX(fecha), SUM(id) FROM stg_ventas', 'stg_ventas debe tener solo las ventas posteriores al 2026-11-20.']])
    ],
    ecom: [
      T('mg-1', 'merge', 'Intermedio', 'El lote pedidos_stage trae filas repetidas. Quédate con la versión más reciente de cada pedido (la de mayor cargado_en y, si empatan, la de mayor fila): muestra pedido_id y estado.', 'ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY cargado_en DESC, fila DESC) y filtra rn = 1.', 'SELECT pedido_id, estado FROM (SELECT pedido_id, estado, ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY cargado_en DESC, fila DESC) AS rn FROM pedidos_stage) WHERE rn = 1'),
      C('mg-2', 'merge', 'Avanzado', 'MERGE idempotente: aplica pedidos_stage sobre pedidos. Los pedidos nuevos se insertan (id, cliente_id, fecha, estado, canal) y los que ya existen solo cambian su estado. Usa la versión más reciente de cada pedido. Tu script debe poder ejecutarse dos veces sin duplicar nada.', 'INSERT INTO pedidos (...) SELECT ... FROM (subconsulta con ROW_NUMBER) WHERE rn = 1 ON CONFLICT (id) DO UPDATE SET estado = excluded.estado; El WHERE antes de ON CONFLICT es necesario en SQLite.',
        'INSERT INTO pedidos (id, cliente_id, fecha, estado, canal)\nSELECT pedido_id, cliente_id, fecha, estado, canal\nFROM (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY cargado_en DESC, fila DESC) AS rn\n  FROM pedidos_stage\n)\nWHERE rn = 1\nON CONFLICT (id) DO UPDATE SET estado = excluded.estado;',
        [['SELECT COUNT(*), MAX(id) FROM pedidos', 'La cantidad de pedidos no cuadra: deben entrar solo los pedidos nuevos, una vez cada uno.'],
          ['SELECT id, cliente_id, fecha, estado, canal, cupon FROM pedidos WHERE id IN (SELECT pedido_id FROM pedidos_stage) ORDER BY id', 'Algún pedido del lote no quedó con su estado más reciente, o cambiaste columnas que no debías (como el cupón).']],
        { idem: true, okMsg: 'MERGE correcto e idempotente: lo ejecutamos dos veces y el resultado no cambió.' }),
      T('mg-3', 'merge', 'Intermedio', 'CDC: usando solo cambios_pedidos, calcula el estado final de cada pedido (su último cambio por cambiado_en; si empatan, el de mayor id) y cuenta cuántos pedidos quedaron en cada estado.', 'ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY cambiado_en DESC, id DESC) en una CTE; luego GROUP BY estado con rn = 1.', 'WITH u AS (SELECT pedido_id, estado, ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY cambiado_en DESC, id DESC) AS rn FROM cambios_pedidos) SELECT estado, COUNT(*) FROM u WHERE rn = 1 GROUP BY estado'),
      T('mg-4', 'merge', 'Avanzado', 'Reconciliación CDC: en una fila, cuenta (1) los pedidos de noviembre de 2026 que no aparecen en cambios_pedidos y (2) los pedidos cuyo estado final en el CDC no coincide con su estado en pedidos.', 'Dos subconsultas en el SELECT. Para la segunda, calcula el último estado del CDC con ROW_NUMBER y únelo con pedidos.', "WITH u AS (SELECT pedido_id, estado FROM (SELECT pedido_id, estado, ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY cambiado_en DESC, id DESC) AS rn FROM cambios_pedidos) WHERE rn = 1) SELECT (SELECT COUNT(*) FROM pedidos p WHERE p.fecha >= '2026-11-01' AND NOT EXISTS (SELECT 1 FROM cambios_pedidos c WHERE c.pedido_id = p.id)), (SELECT COUNT(*) FROM u JOIN pedidos p ON p.id = u.pedido_id WHERE u.estado <> p.estado)"),
      T('mg-5', 'merge', 'Avanzado', "Con el CDC calcula, por canal, las horas promedio entre que el pedido se creó (operacion = 'INSERT') y se entregó (primer cambio a 'Entregado'), redondeadas a 1.", '(julianday(t_entregado) - julianday(t_creado)) * 24 da horas. Saca cada momento con MIN(cambiado_en) en su propia CTE.', "WITH i AS (SELECT pedido_id, MIN(cambiado_en) AS t0 FROM cambios_pedidos WHERE operacion = 'INSERT' GROUP BY pedido_id), e AS (SELECT pedido_id, MIN(cambiado_en) AS t1 FROM cambios_pedidos WHERE estado = 'Entregado' GROUP BY pedido_id) SELECT p.canal, ROUND(AVG((julianday(e.t1) - julianday(i.t0)) * 24), 1) FROM i JOIN e ON e.pedido_id = i.pedido_id JOIN pedidos p ON p.id = i.pedido_id GROUP BY p.canal"),
      {
        id: 'pl-3', topic: 'plan', nivel: 'Avanzado',
        enunciado: "Índice parcial: la consulta SELECT id, fecha FROM pedidos WHERE estado = 'Pendiente' ORDER BY fecha se ejecuta cada minuto. Crea un índice que solo guarde los pedidos Pendientes (con WHERE) y que la consulta lo use.",
        pista: "CREATE INDEX nombre ON pedidos (fecha) WHERE estado = 'Pendiente'; es pequeño porque deja fuera los pedidos entregados.",
        solution: "CREATE INDEX idx_pedidos_pendientes ON pedidos (fecha) WHERE estado = 'Pendiente';\n\nEXPLAIN QUERY PLAN\nSELECT id, fecha FROM pedidos WHERE estado = 'Pendiente' ORDER BY fecha;",
        check: function (db) {
          const idx = rows(db, "SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'pedidos' AND sql LIKE '%WHERE%'");
          if (!idx.length) return bad('No encontré un índice parcial (con WHERE) sobre pedidos.');
          const p = plan(db, "SELECT id, fecha FROM pedidos WHERE estado = 'Pendiente' ORDER BY fecha");
          if (!idx.some(r => p.indexOf(r[0]) >= 0)) return bad('El índice existe, pero la consulta no lo usa. Plan: ' + p + '. El WHERE del índice debe ser igual al de la consulta.');
          return ok('El plan usa tu índice parcial: ' + p);
        }
      },
      T('ts-1', 'tests', 'Intermedio', 'Prueba unique: lista los correos que se repiten en clientes después de limpiarlos (minúsculas y sin espacios): el correo limpio y cuántas veces aparece.', "LOWER(TRIM(email)) en el SELECT y en el GROUP BY, con HAVING COUNT(*) > 1. Ignora los NULL.", 'SELECT LOWER(TRIM(email)) AS email, COUNT(*) FROM clientes WHERE email IS NOT NULL GROUP BY LOWER(TRIM(email)) HAVING COUNT(*) > 1'),
      T('ts-2', 'tests', 'Avanzado', "Suite de pruebas en una consulta (como dbt): devuelve 4 filas con el nombre de la prueba y las filas que fallan: 'not_null_email' (clientes sin email), 'accepted_values_estado' (pedidos con estado fuera de Pendiente, Enviado, Entregado, Cancelado, Devuelto), 'relationships_items' (pedido_items cuyo pedido no existe) y 'unique_pedido_id' (ids de pedido repetidos).", 'Une cuatro SELECT con UNION ALL. Para unique: COUNT(*) - COUNT(DISTINCT id).', "SELECT 'not_null_email', COUNT(*) FROM clientes WHERE email IS NULL UNION ALL SELECT 'accepted_values_estado', COUNT(*) FROM pedidos WHERE estado NOT IN ('Pendiente', 'Enviado', 'Entregado', 'Cancelado', 'Devuelto') UNION ALL SELECT 'relationships_items', COUNT(*) FROM pedido_items i LEFT JOIN pedidos p ON p.id = i.pedido_id WHERE p.id IS NULL UNION ALL SELECT 'unique_pedido_id', COUNT(*) - COUNT(DISTINCT id) FROM pedidos"),
      C('ts-5', 'tests', 'Avanzado', "Contrato de datos: crea clientes_contrato (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, email TEXT NOT NULL UNIQUE, pais TEXT NOT NULL, fecha_registro TEXT NOT NULL) con dos CHECK: el email debe estar limpio (email = LOWER(TRIM(email))) y el país debe ser uno de los 7 de la tienda. Cárgala con una fila por correo limpio: la del cliente de menor id.", "CHECK (email = LOWER(TRIM(email))) y CHECK (pais IN ('República Dominicana', 'Colombia', 'México', 'Perú', 'Chile', 'Estados Unidos', 'España')). Para cargar: WHERE id IN (SELECT MIN(id) ... GROUP BY LOWER(TRIM(email))).",
        "CREATE TABLE clientes_contrato (\n  id INTEGER PRIMARY KEY,\n  nombre TEXT NOT NULL,\n  email TEXT NOT NULL UNIQUE CHECK (email = LOWER(TRIM(email))),\n  pais TEXT NOT NULL CHECK (pais IN ('República Dominicana', 'Colombia', 'México', 'Perú', 'Chile', 'Estados Unidos', 'España')),\n  fecha_registro TEXT NOT NULL\n);\n\nINSERT INTO clientes_contrato (id, nombre, email, pais, fecha_registro)\nSELECT id, nombre, LOWER(TRIM(email)), pais, fecha_registro\nFROM clientes\nWHERE id IN (SELECT MIN(id) FROM clientes WHERE email IS NOT NULL GROUP BY LOWER(TRIM(email)));",
        [['SELECT id, nombre, email, pais, fecha_registro FROM clientes_contrato ORDER BY id', 'clientes_contrato debe tener una fila por correo limpio (la del menor id), con el email ya en minúsculas y sin espacios.']],
        { extra: function (db) {
          const intenta = s => { try { db.exec('SAVEPOINT t; ' + s + '; ROLLBACK TO t; RELEASE t;'); return true; } catch (e) { try { db.exec('ROLLBACK TO t; RELEASE t;'); } catch (x) { /* nada */ } return false; } };
          if (intenta("INSERT INTO clientes_contrato VALUES (900001, 'Prueba', ' MAL@CORREO.COM', 'Colombia', '2026-01-01')")) return 'El contrato aceptó un email sucio (\' MAL@CORREO.COM\'). Falta el CHECK del email.';
          if (intenta("INSERT INTO clientes_contrato VALUES (900002, 'Prueba', 'bien@correo.com', 'Marte', '2026-01-01')")) return "El contrato aceptó el país 'Marte'. Falta el CHECK del país.";
          const e = one(db, 'SELECT email FROM clientes_contrato LIMIT 1');
          if (intenta("INSERT INTO clientes_contrato VALUES (900003, 'Prueba', '" + e + "', 'Chile', '2026-01-01')")) return 'El contrato aceptó un email repetido. Falta UNIQUE en email.';
          return null;
        }, okMsg: 'Contrato correcto: la tabla rechaza emails sucios, países inválidos y correos repetidos.' }),
      C('lk-1', 'lake', 'Intermedio', 'Capa silver: crea la vista silver_clientes con id, nombre, email limpio (minúsculas y sin espacios), pais y fecha_registro, dejando un solo registro por correo (el de menor id) y sin correos vacíos.', 'CREATE VIEW silver_clientes AS SELECT id, nombre, LOWER(TRIM(email)) AS email, ... WHERE id IN (SELECT MIN(id) ... GROUP BY LOWER(TRIM(email))).',
        'CREATE VIEW silver_clientes AS\nSELECT id, nombre, LOWER(TRIM(email)) AS email, pais, fecha_registro\nFROM clientes\nWHERE id IN (\n  SELECT MIN(id) FROM clientes\n  WHERE email IS NOT NULL\n  GROUP BY LOWER(TRIM(email))\n);',
        [["SELECT COUNT(*) FROM sqlite_master WHERE type = 'view' AND name = 'silver_clientes'", 'silver_clientes debe ser una vista (CREATE VIEW), no una tabla.'],
          ['SELECT id, nombre, email, pais, fecha_registro FROM silver_clientes ORDER BY id', 'La vista existe, pero sus filas no cuadran: un registro por correo limpio (el de menor id), sin NULL.']]),
      T('ds-2', 'diseno', 'Intermedio', 'Métrica de SLA: por transportista, muestra los envíos entregados y el porcentaje que tardó más de 7 días (fecha_entrega − fecha_envio), redondeado a 1.', 'julianday(fecha_entrega) - julianday(fecha_envio) > 7 vale 1 o 0; súmalo y divide entre COUNT(*).', 'SELECT transportista, COUNT(*), ROUND(100.0 * SUM(julianday(fecha_entrega) - julianday(fecha_envio) > 7) / COUNT(*), 1) FROM envios WHERE fecha_entrega IS NOT NULL GROUP BY transportista')
    ],
    rrhh: [
      T('sc-1', 'scd', 'Intermedio', 'Consulta "en el tiempo" (point-in-time): con historial_salarios, muestra el salario vigente de cada empleado el 2025-06-30: empleado_id y salario.', "Una fila está vigente en una fecha si vigente_desde <= fecha y (vigente_hasta IS NULL o vigente_hasta >= fecha).", "SELECT empleado_id, salario FROM historial_salarios WHERE vigente_desde <= '2025-06-30' AND (vigente_hasta IS NULL OR vigente_hasta >= '2025-06-30')"),
      T('sc-2', 'scd', 'Avanzado', 'Prueba de un SCD tipo 2: en una fila, cuenta (1) los huecos o solapes (cuando el siguiente vigente_desde no es el día después de vigente_hasta) y (2) los empleados que no tienen exactamente una fila vigente (vigente_hasta IS NULL).', "LEAD(vigente_desde) OVER (PARTITION BY empleado_id ORDER BY vigente_desde) y compáralo con date(vigente_hasta, '+1 day').", "WITH x AS (SELECT vigente_hasta, LEAD(vigente_desde) OVER (PARTITION BY empleado_id ORDER BY vigente_desde) AS sig FROM historial_salarios) SELECT (SELECT COUNT(*) FROM x WHERE sig IS NOT NULL AND sig <> date(vigente_hasta, '+1 day')), (SELECT COUNT(*) FROM empleados e WHERE (SELECT COUNT(*) FROM historial_salarios h WHERE h.empleado_id = e.id AND h.vigente_hasta IS NULL) <> 1)"),
      C('sc-3', 'scd', 'Avanzado', "SCD tipo 2 en la práctica: el departamento Calidad (depto_id 2) recibe 10% de aumento desde el 2026-12-01. En historial_salarios cierra la fila vigente de esos empleados (vigente_hasta = '2026-11-30') y agrega la nueva con ROUND(salario × 1.10, 2). Actualiza también empleados.salario. Todo dentro de una transacción.", 'Orden: 1) UPDATE para cerrar las filas vigentes, 2) INSERT ... SELECT usando el salario actual de empleados, 3) UPDATE de empleados. Envuelve todo con BEGIN y COMMIT.',
        "BEGIN;\nUPDATE historial_salarios\nSET vigente_hasta = '2026-11-30'\nWHERE vigente_hasta IS NULL\n  AND empleado_id IN (SELECT id FROM empleados WHERE depto_id = 2);\n\nINSERT INTO historial_salarios (empleado_id, salario, vigente_desde, vigente_hasta)\nSELECT id, ROUND(salario * 1.10, 2), '2026-12-01', NULL\nFROM empleados WHERE depto_id = 2;\n\nUPDATE empleados SET salario = ROUND(salario * 1.10, 2) WHERE depto_id = 2;\nCOMMIT;",
        [['SELECT empleado_id, salario, vigente_desde, vigente_hasta FROM historial_salarios ORDER BY empleado_id, vigente_desde', 'historial_salarios no quedó como se esperaba: cada empleado de Calidad debe tener su fila anterior cerrada el 2026-11-30 y una nueva desde el 2026-12-01. Nadie más cambia.'],
          ['SELECT id, salario FROM empleados ORDER BY id', 'El historial está bien, pero empleados.salario no tiene el nuevo salario de Calidad.']]),
      C('sc-4', 'scd', 'Intermedio', 'SCD tipo 3: agrega a empleados la columna salario_anterior y llénala con el salario de la fila cerrada más reciente del historial (NULL si nunca ha tenido aumento).', 'ALTER TABLE empleados ADD COLUMN salario_anterior REAL; y un UPDATE con subconsulta correlacionada: ... WHERE h.vigente_hasta IS NOT NULL ORDER BY h.vigente_desde DESC LIMIT 1.',
        'ALTER TABLE empleados ADD COLUMN salario_anterior REAL;\n\nUPDATE empleados\nSET salario_anterior = (\n  SELECT h.salario FROM historial_salarios h\n  WHERE h.empleado_id = empleados.id AND h.vigente_hasta IS NOT NULL\n  ORDER BY h.vigente_desde DESC\n  LIMIT 1\n);',
        [['SELECT id, salario_anterior FROM empleados ORDER BY id', 'salario_anterior debe tener el salario de la fila cerrada más reciente de cada empleado, o NULL si no tiene.']]),
      T('sc-5', 'scd', 'Avanzado', 'Con el historial, calcula por departamento el aumento promedio (%) entre el primer salario de cada empleado y su salario actual, redondeado a 1: nombre del departamento y porcentaje.', 'Saca el primer salario con FIRST_VALUE(salario) OVER (PARTITION BY empleado_id ORDER BY vigente_desde) o con MIN(vigente_desde). Luego (actual − primero) × 100.0 / primero.', 'WITH p AS (SELECT DISTINCT empleado_id, FIRST_VALUE(salario) OVER (PARTITION BY empleado_id ORDER BY vigente_desde) AS s0 FROM historial_salarios) SELECT d.nombre, ROUND(AVG((e.salario - p.s0) * 100.0 / p.s0), 1) FROM empleados e JOIN p ON p.empleado_id = e.id JOIN departamentos d ON d.id = e.depto_id GROUP BY d.id')
    ],
    banco: [
      T('ts-3', 'tests', 'Intermedio', "Prueba de frescura (freshness): para cada tabla con fecha (prestamos con fecha_desembolso y pagos con fecha) muestra el nombre de la tabla, su fecha máxima y los días de atraso contra el 2026-12-01 (entero).", "Dos SELECT unidos con UNION ALL. CAST(julianday('2026-12-01') - julianday(MAX(fecha)) AS INTEGER).", "SELECT 'prestamos', MAX(fecha_desembolso), CAST(julianday('2026-12-01') - julianday(MAX(fecha_desembolso)) AS INTEGER) FROM prestamos UNION ALL SELECT 'pagos', MAX(fecha), CAST(julianday('2026-12-01') - julianday(MAX(fecha)) AS INTEGER) FROM pagos"),
      T('ts-4', 'tests', 'Avanzado', 'Reconciliación: por tipo de préstamo, muestra cuántos préstamos hay, cuántos tienen al menos un pago y cuántos están en estado Pagado pero tienen menos pagos que su plazo en meses.', 'Usa una CTE con el conteo de pagos por préstamo y únela con LEFT JOIN para no perder los que no tienen pagos.', "WITH n AS (SELECT prestamo_id, COUNT(*) AS pagos FROM pagos GROUP BY prestamo_id) SELECT p.tipo, COUNT(*), SUM(n.pagos IS NOT NULL), SUM(p.estado = 'Pagado' AND COALESCE(n.pagos, 0) < p.plazo_meses) FROM prestamos p LEFT JOIN n ON n.prestamo_id = p.id GROUP BY p.tipo")
    ]
  };
  Object.keys(add).forEach(k => { LAB.dbs[k].preguntas = LAB.dbs[k].preguntas.concat(add[k]); });
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
