/* ============================================================
   lecciones/senior.js
   Lecciones del bloque "Data Engineering senior".
   Cada lección sigue el mismo orden que el resto del laboratorio:
   explicado fácil → sintaxis → partes → ejemplos ejecutables →
   errores comunes → consejo de entrevista.
   El campo "equiv" muestra cómo se escribe lo mismo en otros
   motores (Databricks / Spark SQL, Snowflake y SQL Server), porque
   SQLite no tiene todas esas funciones.
   ============================================================ */
(function (root) {
  'use strict';
  const LAB = root.LAB;
  const L = LAB.lessons;

  L.modelo = {
    titulo: 'Modelado dimensional: hechos, dimensiones y granularidad',
    facil: [
      'Piensa en un recibo del supermercado. Lo que se <b>mide</b> (cantidad, monto) va en la <b>tabla de hechos</b>. Lo que <b>describe</b> la compra (qué producto, qué tienda, qué día, qué cliente) va en las <b>tablas de dimensiones</b>.',
      'En un <b>esquema estrella</b> la tabla de hechos está en el centro y cada dimensión se une a ella directamente, como las puntas de una estrella. En un <b>copo de nieve</b> las dimensiones se dividen en más tablas (producto → categoría), lo que ahorra espacio pero obliga a hacer más JOINs.',
      'La <b>granularidad</b> responde a la pregunta "¿qué representa UNA fila?". Por ejemplo: una línea de un recibo, o el total de un producto por tienda y por día. Es lo primero que debes decidir, y lo primero que te van a preguntar en una entrevista.',
      'Cuidado con la <b>trampa de multiplicación</b> (fan-out): si unes una venta con sus 3 líneas, la venta aparece 3 veces. Si después cuentas ventas con COUNT(*), el número sale inflado.'
    ],
    sintaxis: '-- Dimensión: una fila por producto, descrita con texto\nCREATE TABLE dim_producto AS\nSELECT p.id AS producto_id, p.nombre, c.nombre AS categoria\nFROM productos p\nJOIN categorias c ON c.id = p.categoria_id;\n\n-- Hechos: una fila por línea de venta (la granularidad)\nCREATE TABLE fact_ventas AS\nSELECT vd.venta_id, vd.producto_id, v.tienda_id, v.fecha,\n       vd.cantidad, vd.cantidad * vd.precio_unitario AS monto\nFROM venta_detalle vd\nJOIN ventas v ON v.id = vd.venta_id;',
    partes: [
      ['Tabla de hechos', 'Números que se suman (monto, cantidad) más las llaves de las dimensiones. Suele ser la tabla más grande.'],
      ['Dimensión', 'Texto que describe: nombre, categoría, ciudad. Responde a quién, qué, dónde y cuándo.'],
      ['Llave sustituta (surrogate key)', 'Un id propio del warehouse (1, 2, 3...) en lugar del id del sistema de origen. Permite guardar historia (SCD 2) y combinar datos de varios sistemas.'],
      ['dim_fecha', 'Una fila por día con año, mes, trimestre y fin de semana. Evita calcular fechas en cada consulta.'],
      ['Hecho aditivo', 'Se puede sumar en cualquier dimensión (monto). Un saldo o un inventario no se puede sumar a lo largo del tiempo: es semi-aditivo.']
    ],
    ejemplos: [
      { t: 'Granularidad: líneas contra resumen diario', db: 'super', sql: "SELECT\n  (SELECT COUNT(*) FROM venta_detalle) AS lineas,\n  (SELECT COUNT(*) FROM (SELECT DISTINCT v.fecha, v.tienda_id, vd.producto_id\n                         FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id)) AS filas_diarias;" },
      { t: 'La trampa de multiplicación en vivo', db: 'super', sql: "SELECT COUNT(*) AS cuenta_mal, COUNT(DISTINCT v.id) AS ventas_reales\nFROM ventas v\nJOIN venta_detalle vd ON vd.venta_id = v.id\nWHERE v.tienda_id = 1;" },
      { t: 'Consulta típica de estrella: ventas por categoría y trimestre', db: 'super', sql: "SELECT c.nombre AS categoria,\n       (CAST(strftime('%m', v.fecha) AS INTEGER) + 2) / 3 AS trimestre,\n       ROUND(SUM(vd.cantidad * vd.precio_unitario), 0) AS monto\nFROM venta_detalle vd\nJOIN ventas v     ON v.id = vd.venta_id\nJOIN productos p  ON p.id = vd.producto_id\nJOIN categorias c ON c.id = p.categoria_id\nGROUP BY categoria, trimestre\nORDER BY categoria, trimestre;" }
    ],
    errores: [
      ['Mezclar granularidades en la misma tabla de hechos (líneas y totales del pedido).', 'Una tabla de hechos tiene una sola granularidad. Si necesitas otra, crea otra tabla o un agregado.'],
      ['Contar con COUNT(*) después de un JOIN uno-a-muchos.', 'Usa COUNT(DISTINCT llave) o agrega primero y une después.'],
      ['Guardar la categoría como un id sin descripción en la dimensión.', 'Las dimensiones deben ser legibles: guarda el texto, aunque se repita.']
    ],
    equiv: [
      ['Databricks', '-- Llave sustituta automática en Delta Lake\nCREATE TABLE dim_producto (\n  producto_sk BIGINT GENERATED ALWAYS AS IDENTITY,\n  producto_id INT, nombre STRING, categoria STRING\n);'],
      ['Snowflake', 'CREATE TABLE dim_producto (\n  producto_sk INT AUTOINCREMENT,\n  producto_id INT, nombre STRING, categoria STRING\n);'],
      ['SQL Server', 'CREATE TABLE dim_producto (\n  producto_sk INT IDENTITY(1,1) PRIMARY KEY,\n  producto_id INT, nombre NVARCHAR(100), categoria NVARCHAR(50)\n);']
    ],
    tip: 'En una entrevista empieza siempre por la granularidad: "la tabla de hechos tiene una fila por línea de venta". Luego nombra las dimensiones y, por último, las métricas.'
  };

  L.scd = {
    titulo: 'Guardar la historia: SCD tipo 1, 2 y 3',
    facil: [
      'Los datos cambian: un empleado recibe un aumento, un cliente se muda. <b>SCD</b> (Slowly Changing Dimension, o dimensión que cambia lentamente) es la forma de decidir qué hacer con el valor viejo.',
      '<b>Tipo 1</b>: borras lo viejo y escribes lo nuevo, como corregir con lápiz y goma. No queda historia.',
      '<b>Tipo 2</b>: cierras la fila vieja (le pones fecha de fin) y agregas una fila nueva. Es como un álbum de fotos: tienes una foto de cada momento. Es el más usado.',
      '<b>Tipo 3</b>: agregas una columna "valor_anterior". Solo recuerdas el cambio más reciente.',
      'Con el tipo 2 puedes hacer consultas <b>en el tiempo</b>: "¿cuánto ganaba Ana el 30 de junio de 2025?".'
    ],
    sintaxis: "-- Fila vigente en una fecha (SCD tipo 2)\nSELECT empleado_id, salario\nFROM historial_salarios\nWHERE vigente_desde <= '2025-06-30'\n  AND (vigente_hasta IS NULL OR vigente_hasta >= '2025-06-30');\n\n-- Aplicar un cambio tipo 2\nUPDATE historial_salarios SET vigente_hasta = '2026-11-30'\nWHERE empleado_id = 5 AND vigente_hasta IS NULL;      -- 1) cerrar la fila vieja\nINSERT INTO historial_salarios (empleado_id, salario, vigente_desde)\nVALUES (5, 95000, '2026-12-01');                       -- 2) abrir la nueva",
    partes: [
      ['vigente_desde / vigente_hasta', 'El periodo en que la fila fue verdad. vigente_hasta NULL significa "hasta hoy".'],
      ['Bandera es_actual', 'Muchas empresas agregan una columna 1/0 para encontrar rápido la fila vigente.'],
      ['Regla de oro', 'Cada empleado tiene exactamente una fila vigente y los periodos no se solapan ni dejan huecos.'],
      ['Hash de cambios', 'En pipelines grandes se compara un hash de las columnas para saber si algo cambió, en lugar de comparar columna por columna.']
    ],
    ejemplos: [
      { t: 'La historia completa de un empleado', db: 'rrhh', sql: 'SELECT empleado_id, salario, vigente_desde, vigente_hasta\nFROM historial_salarios\nWHERE empleado_id = 2\nORDER BY vigente_desde;' },
      { t: 'Salario de todos el 2025-06-30', db: 'rrhh', sql: "SELECT e.nombre, h.salario\nFROM historial_salarios h\nJOIN empleados e ON e.id = h.empleado_id\nWHERE h.vigente_desde <= '2025-06-30'\n  AND (h.vigente_hasta IS NULL OR h.vigente_hasta >= '2025-06-30')\nLIMIT 20;" },
      { t: 'Probar la regla de oro (debe dar 0)', db: 'rrhh', sql: "SELECT COUNT(*) AS empleados_con_problemas\nFROM empleados e\nWHERE (SELECT COUNT(*) FROM historial_salarios h\n       WHERE h.empleado_id = e.id AND h.vigente_hasta IS NULL) <> 1;" }
    ],
    errores: [
      ['Insertar la fila nueva sin cerrar la vieja.', 'Quedan dos filas vigentes. Cierra primero y abre después, dentro de una transacción.'],
      ['Usar BETWEEN con vigente_hasta NULL.', 'BETWEEN con NULL nunca es verdadero. Trata el NULL aparte: (vigente_hasta IS NULL OR ...).'],
      ['Hacer SCD 2 de todas las columnas.', 'Solo las que importan para el negocio. Un error de ortografía se corrige con tipo 1.']
    ],
    equiv: [
      ['Databricks', '-- Delta Lake: MERGE para SCD 2 (paso 1: cerrar las filas que cambiaron)\nMERGE INTO dim_empleado d\nUSING cambios c ON d.empleado_id = c.empleado_id AND d.es_actual = true\nWHEN MATCHED AND d.salario <> c.salario THEN\n  UPDATE SET es_actual = false, vigente_hasta = current_date()\nWHEN NOT MATCHED THEN INSERT *;\n-- También: APPLY CHANGES INTO ... STORED AS SCD TYPE 2 (Lakeflow / DLT)'],
      ['Snowflake', '-- Streams + MERGE, o dbt snapshots (strategy: check)\nMERGE INTO dim_empleado d USING cambios c\n  ON d.empleado_id = c.empleado_id AND d.es_actual\nWHEN MATCHED AND d.salario <> c.salario THEN UPDATE SET es_actual = FALSE;'],
      ['SQL Server', '-- Tablas temporales con historia automática\nCREATE TABLE empleados (\n  id INT PRIMARY KEY, salario DECIMAL(12,2),\n  desde DATETIME2 GENERATED ALWAYS AS ROW START,\n  hasta DATETIME2 GENERATED ALWAYS AS ROW END,\n  PERIOD FOR SYSTEM_TIME (desde, hasta)\n) WITH (SYSTEM_VERSIONING = ON);']
    ],
    tip: 'Pregunta típica: "¿Cómo guardarías el historial de direcciones de un cliente?". Responde con SCD tipo 2, explica las columnas de vigencia y menciona la regla de una sola fila vigente.'
  };

  L.merge = {
    titulo: 'MERGE, idempotencia y CDC',
    facil: [
      'Cada noche llega un <b>lote</b> de datos nuevos. Algunos registros son nuevos y otros son cambios de registros que ya tienes. <b>MERGE</b> (o UPSERT) hace las dos cosas: inserta lo nuevo y actualiza lo existente.',
      'Un proceso es <b>idempotente</b> cuando ejecutarlo 1 vez o 10 veces deja el mismo resultado. Es como presionar el botón del ascensor: por más que lo presiones, el ascensor viene una sola vez. Si un pipeline falla y lo vuelves a correr, no debe duplicar datos.',
      'Los lotes casi siempre traen <b>duplicados</b>. Antes del MERGE te quedas con la versión más reciente de cada llave, usando ROW_NUMBER().',
      '<b>CDC</b> (Change Data Capture, o captura de cambios) es un registro de todo lo que pasó: "a las 9:00 se creó el pedido, a las 14:00 se envió". Con ese registro puedes reconstruir el estado de cualquier fila en cualquier momento.'
    ],
    sintaxis: "-- 1) Deduplicar el lote  2) MERGE (UPSERT en SQLite)\nINSERT INTO pedidos (id, cliente_id, fecha, estado, canal)\nSELECT pedido_id, cliente_id, fecha, estado, canal\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n           PARTITION BY pedido_id\n           ORDER BY cargado_en DESC, fila DESC) AS rn\n  FROM pedidos_stage\n)\nWHERE rn = 1                       -- solo la versión más reciente\nON CONFLICT (id) DO UPDATE\n  SET estado = excluded.estado;    -- si ya existe, actualiza",
    partes: [
      ['pedidos_stage', 'La tabla de "aterrizaje" donde llega el lote sin tocar todavía la tabla final.'],
      ['ROW_NUMBER ... rn = 1', 'Deja una sola fila por llave: la más reciente.'],
      ['ON CONFLICT ... DO UPDATE', 'La forma de SQLite y PostgreSQL de hacer MERGE. Necesita una llave primaria o un índice único.'],
      ['excluded', 'La fila que intentabas insertar.'],
      ['WHERE antes de ON CONFLICT', 'En SQLite, un INSERT ... SELECT con ON CONFLICT necesita un WHERE (aunque sea WHERE true) para no confundirse con un JOIN.']
    ],
    ejemplos: [
      { t: 'Ver los duplicados del lote', db: 'ecom', sql: 'SELECT pedido_id, COUNT(*) AS veces\nFROM pedidos_stage\nGROUP BY pedido_id\nHAVING COUNT(*) > 1;' },
      { t: 'La historia de un pedido en el CDC', db: 'ecom', sql: "SELECT pedido_id, operacion, estado, cambiado_en\nFROM cambios_pedidos\nWHERE pedido_id = (SELECT MIN(pedido_id) FROM cambios_pedidos WHERE estado = 'Devuelto')\nORDER BY cambiado_en;" },
      { t: 'Prueba de idempotencia: el mismo MERGE dos veces', db: 'ecom', sql: "SELECT COUNT(*) AS antes FROM pedidos;\n\nINSERT INTO pedidos (id, cliente_id, fecha, estado, canal)\nSELECT pedido_id, cliente_id, fecha, estado, canal FROM pedidos_stage WHERE true\nON CONFLICT (id) DO UPDATE SET estado = excluded.estado;\n\nINSERT INTO pedidos (id, cliente_id, fecha, estado, canal)\nSELECT pedido_id, cliente_id, fecha, estado, canal FROM pedidos_stage WHERE true\nON CONFLICT (id) DO UPDATE SET estado = excluded.estado;\n\nSELECT COUNT(*) AS despues FROM pedidos;   -- solo sube por los 80 pedidos nuevos" }
    ],
    errores: [
      ['Cargar el lote con INSERT normal.', 'Si el pipeline se repite, todo se duplica. Usa MERGE/UPSERT con una llave.'],
      ['Hacer MERGE sin deduplicar el lote.', 'En Databricks y Snowflake el MERGE falla si dos filas del lote coinciden con la misma fila destino. Deduplica primero.'],
      ['Ordenar el CDC solo por fecha.', 'Dos cambios pueden tener la misma hora. Agrega un desempate (id o número de secuencia).']
    ],
    equiv: [
      ['Databricks', 'MERGE INTO pedidos t\nUSING (SELECT * FROM stage QUALIFY ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY cargado_en DESC) = 1) s\nON t.id = s.pedido_id\nWHEN MATCHED THEN UPDATE SET t.estado = s.estado\nWHEN NOT MATCHED THEN INSERT (id, cliente_id, fecha, estado) VALUES (s.pedido_id, s.cliente_id, s.fecha, s.estado);\n-- CDC nativo: Change Data Feed (table_changes(\'pedidos\', 5))'],
      ['Snowflake', 'MERGE INTO pedidos t USING stage s ON t.id = s.pedido_id\nWHEN MATCHED THEN UPDATE SET estado = s.estado\nWHEN NOT MATCHED THEN INSERT VALUES (s.pedido_id, s.cliente_id, s.fecha, s.estado);\n-- CDC nativo: STREAMS sobre la tabla'],
      ['SQL Server', 'MERGE pedidos AS t USING stage AS s ON t.id = s.pedido_id\nWHEN MATCHED THEN UPDATE SET estado = s.estado\nWHEN NOT MATCHED THEN INSERT (id, cliente_id, fecha, estado) VALUES (s.pedido_id, s.cliente_id, s.fecha, s.estado);\n-- CDC nativo: sys.sp_cdc_enable_table']
    ],
    tip: '"¿Qué pasa si tu job falla a la mitad y lo vuelves a correr?" La respuesta senior es: "es idempotente: uso MERGE por llave, deduplico el lote y guardo un watermark solo cuando la carga termina bien".'
  };

  L.plan = {
    titulo: 'Planes de ejecución avanzados e índices',
    facil: [
      'Un índice es como el índice de un libro: en lugar de leer las 500 páginas, vas directo a la página 312. Pero cada índice ocupa espacio y hace más lentos los INSERT y UPDATE, así que se crean con intención.',
      'Un <b>índice compuesto</b> (dos o más columnas) funciona como una guía telefónica ordenada por apellido y luego por nombre: sirve para buscar por apellido, o por apellido y nombre, pero no solo por nombre. Por eso el <b>orden de las columnas</b> importa: primero las que comparas con =, después la del rango.',
      'Un <b>índice de cobertura</b> trae todas las columnas que la consulta necesita, así la base ni siquiera abre la tabla (COVERING INDEX).',
      'Un <b>índice parcial</b> solo guarda algunas filas (por ejemplo, los pedidos pendientes). Es pequeño y muy rápido para consultas que se repiten mucho.'
    ],
    sintaxis: "EXPLAIN QUERY PLAN SELECT ...;                 -- ver el plan sin ejecutar\n\nCREATE INDEX idx_ventas_tienda_fecha\n  ON ventas (tienda_id, fecha);                 -- compuesto: = primero, rango después\n\nCREATE INDEX idx_vd_prod_cant\n  ON venta_detalle (producto_id, cantidad);     -- de cobertura\n\nCREATE INDEX idx_pendientes\n  ON pedidos (fecha) WHERE estado = 'Pendiente'; -- parcial",
    partes: [
      ['SCAN tabla', 'Lee toda la tabla. Está bien en tablas pequeñas o cuando necesitas casi todas las filas.'],
      ['SEARCH ... USING INDEX', 'Usa el índice para saltar directo a las filas.'],
      ['USING COVERING INDEX', 'Responde solo con el índice: lo más rápido.'],
      ['USE TEMP B-TREE FOR ORDER BY', 'Tuvo que ordenar en memoria; un índice con el orden correcto lo evita.'],
      ['Selectividad', 'Un índice sirve cuando el filtro deja pocas filas. Indexar una columna con 2 valores (Sí/No) casi nunca ayuda.']
    ],
    ejemplos: [
      { t: 'Antes y después de un índice compuesto', db: 'super', sql: "EXPLAIN QUERY PLAN\nSELECT COUNT(*) FROM ventas\nWHERE tienda_id = 3 AND fecha >= '2026-11-01' AND fecha < '2026-12-01';\n\nCREATE INDEX idx_ventas_tienda_fecha ON ventas (tienda_id, fecha);\n\nEXPLAIN QUERY PLAN\nSELECT COUNT(*) FROM ventas\nWHERE tienda_id = 3 AND fecha >= '2026-11-01' AND fecha < '2026-12-01';" },
      { t: 'El orden equivocado (fecha, tienda_id)', db: 'super', sql: "CREATE INDEX idx_malo ON ventas (fecha, tienda_id);\nEXPLAIN QUERY PLAN\nSELECT COUNT(*) FROM ventas\nWHERE tienda_id = 3 AND fecha >= '2026-11-01' AND fecha < '2026-12-01';" },
      { t: 'Un JOIN grande: ¿usa índices?', db: 'banco', sql: "EXPLAIN QUERY PLAN\nSELECT c.nombre, SUM(p.monto)\nFROM pagos p\nJOIN prestamos pr ON pr.id = p.prestamo_id\nJOIN clientes_banco c ON c.id = pr.cliente_id\nGROUP BY c.id;" }
    ],
    errores: [
      ['Crear un índice para cada columna "por si acaso".', 'Cada índice hace más lentas las escrituras. Crea índices para las consultas reales más frecuentes.'],
      ["Filtrar con funciones sobre la columna: WHERE strftime('%Y', fecha) = '2026'.", "No puede usar el índice. Usa un rango: fecha >= '2026-01-01' AND fecha < '2027-01-01'."],
      ['Usar SELECT * cuando solo necesitas dos columnas.', 'Impide los índices de cobertura y mueve más datos de los necesarios.']
    ],
    equiv: [
      ['Databricks', '-- No hay índices B-tree: se usa Z-ORDER / Liquid Clustering y estadísticas\nOPTIMIZE ventas ZORDER BY (tienda_id, fecha);\nALTER TABLE ventas CLUSTER BY (tienda_id, fecha);\nEXPLAIN FORMATTED SELECT ...;'],
      ['Snowflake', '-- Micro-particiones automáticas + clustering key\nALTER TABLE ventas CLUSTER BY (tienda_id, fecha);\n-- El plan se ve en el Query Profile'],
      ['SQL Server', 'CREATE NONCLUSTERED INDEX ix_ventas ON ventas (tienda_id, fecha) INCLUDE (monto);\nCREATE INDEX ix_pend ON pedidos (fecha) WHERE estado = \'Pendiente\';  -- índice filtrado\nSET SHOWPLAN_TEXT ON;']
    ],
    tip: 'Si te preguntan "¿cómo optimizarías una consulta lenta?": 1) mira el plan, 2) revisa filtros no sargables y SELECT *, 3) crea el índice que necesita esa consulta, 4) vuelve a medir. En la nube agrega particiones y clustering.'
  };

  L.tests = {
    titulo: 'Pruebas y contratos de datos',
    facil: [
      'Igual que un programador prueba su código, un data engineer <b>prueba sus datos</b>. Una prueba de datos es una consulta que busca filas malas: si devuelve 0, la prueba pasa.',
      'Las 4 pruebas básicas (las mismas de dbt): <b>unique</b> (no hay repetidos), <b>not_null</b> (no hay vacíos), <b>accepted_values</b> (solo valores permitidos) y <b>relationships</b> (toda llave foránea existe en su tabla).',
      'La <b>frescura</b> (freshness) revisa que los datos estén al día: si la última venta es de hace 5 días, algo falló.',
      'Un <b>contrato de datos</b> es un acuerdo escrito: "esta tabla siempre tendrá estas columnas, con estos tipos y estas reglas". En SQL se refuerza con NOT NULL, UNIQUE, CHECK y llaves foráneas, para que la tabla misma rechace los datos malos.'
    ],
    sintaxis: "-- Prueba: devuelve las filas que fallan (0 = pasa)\nSELECT 'unique_email' AS prueba, COUNT(*) - COUNT(DISTINCT email) AS fallas FROM clientes\nUNION ALL\nSELECT 'not_null_email', COUNT(*) FROM clientes WHERE email IS NULL;\n\n-- Contrato: la tabla rechaza datos malos\nCREATE TABLE clientes_ok (\n  id INTEGER PRIMARY KEY,\n  email TEXT NOT NULL UNIQUE CHECK (email = LOWER(TRIM(email))),\n  pais TEXT NOT NULL CHECK (pais IN ('Chile', 'Perú'))\n);",
    partes: [
      ['Severidad', 'Algunas pruebas detienen el pipeline (error) y otras solo avisan (warning).'],
      ['Reconciliación', 'Comparar conteos y sumas entre el origen y el destino: "entraron 60,000 ventas y salieron 60,000".'],
      ['Cuarentena', 'Las filas que fallan se guardan en otra tabla para revisarlas, en lugar de perderlas o dejarlas pasar.'],
      ['Shift-left', 'Probar lo antes posible: en la ingesta, no cuando el reporte ya salió mal.']
    ],
    ejemplos: [
      { t: 'Correos repetidos que solo se ven al limpiarlos', db: 'ecom', sql: 'SELECT COUNT(*) AS emails_crudos_repetidos FROM (\n  SELECT email FROM clientes WHERE email IS NOT NULL GROUP BY email HAVING COUNT(*) > 1\n);\nSELECT COUNT(*) AS emails_limpios_repetidos FROM (\n  SELECT LOWER(TRIM(email)) FROM clientes WHERE email IS NOT NULL\n  GROUP BY LOWER(TRIM(email)) HAVING COUNT(*) > 1\n);' },
      { t: 'Un CHECK que rechaza datos malos', db: 'ecom', sql: "CREATE TABLE prueba_contrato (email TEXT CHECK (email = LOWER(TRIM(email))));\nINSERT INTO prueba_contrato VALUES ('ana@correo.com');   -- entra\nINSERT INTO prueba_contrato VALUES (' ANA@CORREO.COM');  -- falla: mira el mensaje de error", falla: true },
      { t: 'Frescura de las tablas', db: 'super', sql: "SELECT 'ventas' AS tabla, MAX(fecha) AS ultima,\n       CAST(julianday('2026-12-01') - julianday(MAX(fecha)) AS INTEGER) AS dias_atraso\nFROM ventas;" }
    ],
    errores: [
      ['Probar los datos a ojo, revisando unas pocas filas.', 'Escribe la prueba como consulta y ejecútala en cada carga.'],
      ['Borrar las filas que fallan sin guardar nada.', 'Mándalas a cuarentena y cuenta cuántas fueron: también es un dato importante.'],
      ['Comparar correos sin limpiarlos.', 'ANA@X.COM y " ana@x.com " son el mismo correo. Normaliza antes de probar unique.']
    ],
    equiv: [
      ['Databricks', '-- Expectations en Lakeflow / DLT\nCREATE OR REFRESH STREAMING TABLE clientes_silver (\n  CONSTRAINT email_ok EXPECT (email IS NOT NULL) ON VIOLATION DROP ROW\n) AS SELECT * FROM STREAM(clientes_bronze);\n-- Delta: ALTER TABLE t ADD CONSTRAINT c CHECK (monto >= 0);'],
      ['dbt (cualquier motor)', 'models:\n  - name: clientes\n    columns:\n      - name: email\n        tests: [unique, not_null]\n      - name: pais\n        tests:\n          - accepted_values: {values: [\'Chile\', \'Perú\']}'],
      ['SQL Server', 'ALTER TABLE clientes ADD CONSTRAINT ck_email CHECK (email = LOWER(LTRIM(RTRIM(email))));']
    ],
    tip: 'Si te preguntan "¿cómo garantizas la calidad de un pipeline?", menciona: pruebas automáticas en cada capa (unique, not_null, relaciones), frescura, reconciliación de conteos, cuarentena y alertas.'
  };

  L.lake = {
    titulo: 'Lakehouse, Medallion y particiones',
    facil: [
      'Un <b>data lake</b> guarda archivos (CSV, JSON, Parquet) en la nube. Un <b>lakehouse</b> (Databricks, Fabric) le agrega a esos archivos lo que tiene una base de datos: transacciones, MERGE e historial, gracias a formatos como <b>Delta Lake</b> o Iceberg.',
      'La arquitectura <b>Medallion</b> ordena los datos en tres capas, como una fábrica: <b>bronze</b> (materia prima tal como llegó), <b>silver</b> (limpia, deduplicada y con tipos correctos) y <b>gold</b> (lista para el negocio: totales, KPIs y modelos estrella).',
      '<b>Parquet</b> guarda los datos por columnas y comprimidos. Si consultas 2 columnas de 50, solo lee esas 2. Por eso es mucho más rápido que CSV para análisis.',
      'Las <b>particiones</b> dividen una tabla en carpetas (por ejemplo, una por mes). Si filtras por mes, el motor solo abre esa carpeta (<b>partition pruning</b>). Pero demasiadas particiones crean miles de <b>archivos pequeños</b>, y eso es lento.',
      'El <b>sesgo</b> (skew) pasa cuando una partición tiene muchísimos más datos que las demás: un solo trabajador hace casi todo el trabajo mientras los otros esperan.'
    ],
    sintaxis: "-- silver: limpiar y deduplicar\nCREATE VIEW silver_clientes AS\nSELECT id, LOWER(TRIM(email)) AS email, pais\nFROM clientes\nWHERE id IN (SELECT MIN(id) FROM clientes\n             WHERE email IS NOT NULL\n             GROUP BY LOWER(TRIM(email)));\n\n-- gold: listo para el negocio\nCREATE TABLE gold_ventas_mes AS\nSELECT strftime('%Y-%m', fecha) AS mes, tienda_id, COUNT(*) AS ventas\nFROM ventas GROUP BY mes, tienda_id;",
    partes: [
      ['Bronze', 'Copia fiel del origen, con columnas de auditoría (archivo, hora de carga). Nunca se corrige: se reprocesa desde aquí.'],
      ['Silver', 'Tipos correctos, nulos tratados, duplicados fuera y reglas de calidad.'],
      ['Gold', 'Agregados, tablas de hechos y dimensiones para Power BI o para ciencia de datos.'],
      ['Partición', 'Elige columnas con pocos valores distintos y que se usen mucho en filtros (fecha, país). Nunca un id.'],
      ['Tamaño de archivo', 'La guía común es apuntar a archivos de 128 MB a 1 GB. OPTIMIZE junta los archivos pequeños.']
    ],
    ejemplos: [
      { t: '¿Cuántas particiones saldrían por tienda y mes?', db: 'super', sql: "SELECT tienda_id, strftime('%Y-%m', fecha) AS mes, COUNT(*) AS filas\nFROM ventas\nGROUP BY tienda_id, mes\nORDER BY filas\nLIMIT 10;" },
      { t: 'Medir el sesgo entre tiendas', db: 'super', sql: 'SELECT tienda_id, COUNT(*) AS ventas,\n       ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM ventas), 2) AS pct\nFROM ventas\nGROUP BY tienda_id\nORDER BY ventas DESC;' },
      { t: 'De bronze a silver en un paso', db: 'ecom', sql: "SELECT COUNT(*) AS bronze,\n       (SELECT COUNT(DISTINCT LOWER(TRIM(email))) FROM clientes WHERE email IS NOT NULL) AS silver\nFROM clientes;" }
    ],
    errores: [
      ['Particionar por una columna con muchos valores (cliente_id).', 'Crea millones de archivos pequeños. Particiona por fecha o región, o usa clustering.'],
      ['Corregir datos directamente en bronze.', 'Bronze es el respaldo. Las correcciones van en silver, para poder reprocesar siempre.'],
      ['Usar CSV como formato final.', 'Usa Parquet o Delta: columnar, comprimido, con tipos y esquema.']
    ],
    equiv: [
      ['Databricks', "CREATE TABLE silver.ventas (venta_id INT, fecha DATE, tienda_id INT, monto DECIMAL(12,2))\nUSING DELTA PARTITIONED BY (fecha);\n-- Ingesta incremental de archivos\nCOPY INTO bronze.ventas FROM '/Volumes/raw/ventas' FILEFORMAT = PARQUET;\nOPTIMIZE silver.ventas;   -- junta archivos pequeños"],
      ['Snowflake', "CREATE STAGE raw URL = 's3://bucket/ventas/';\nCOPY INTO bronze_ventas FROM @raw FILE_FORMAT = (TYPE = PARQUET);\n-- Particiones automáticas (micro-partitions) + CLUSTER BY"],
      ['Microsoft Fabric', '-- Lakehouse con tablas Delta; carga con notebooks, pipelines o Dataflows Gen2\n-- El SQL analytics endpoint consulta las mismas tablas con T-SQL']
    ],
    tip: 'Explica Medallion con un ejemplo concreto de tu proyecto: "en bronze guardo el archivo del Banco Central tal como llega; en silver valido tipos y rechazo filas malas; en gold calculo los KPIs para Power BI".'
  };

  L.diseno = {
    titulo: 'Diseño de pipelines',
    facil: [
      'Un <b>pipeline</b> es una cadena de pasos que mueve datos: extraer → cargar → transformar → probar → publicar. Diseñarlo bien es pensar qué pasa cuando algo sale mal.',
      '<b>Carga completa</b>: borras todo y vuelves a cargar. Es simple pero lenta con tablas grandes. <b>Carga incremental</b>: solo traes lo nuevo desde la última vez, usando un <b>watermark</b> (marca de agua): la fecha o id más alto ya cargado.',
      'El watermark se guarda en una <b>tabla de control</b> y se actualiza solo cuando la carga termina bien. Así, si falla, la próxima ejecución vuelve a intentar desde el mismo punto.',
      '<b>Batch</b> procesa por lotes (cada noche). <b>Streaming</b> procesa continuamente (cada segundo). La mayoría de los negocios necesita batch o micro-batch; el streaming es más caro y complejo.',
      'Un <b>SLA</b> es una promesa medible: "el reporte de ventas estará listo a las 7:00 a. m. con los datos de ayer".'
    ],
    sintaxis: "-- Tabla de control + carga incremental\nCREATE TABLE etl_control (proceso TEXT PRIMARY KEY, ultima_marca TEXT);\nINSERT INTO etl_control VALUES ('ventas', '2026-11-20');\n\nCREATE TABLE stg_ventas AS\nSELECT * FROM ventas\nWHERE fecha > (SELECT ultima_marca FROM etl_control WHERE proceso = 'ventas');\n\nUPDATE etl_control                         -- solo si todo salió bien\nSET ultima_marca = (SELECT MAX(fecha) FROM stg_ventas)\nWHERE proceso = 'ventas';",
    partes: [
      ['Watermark', 'Hasta dónde ya cargaste. Se lee al inicio y se guarda al final.'],
      ['Datos tardíos (late-arriving)', 'Registros que llegan después con fecha vieja. Por eso muchas cargas releen una ventana (por ejemplo, los últimos 3 días) y hacen MERGE.'],
      ['Backfill', 'Volver a procesar un periodo pasado (por ejemplo, después de corregir un error). Un pipeline idempotente lo hace sin miedo.'],
      ['Orquestador', 'La herramienta que ejecuta los pasos en orden y reintenta si fallan: Databricks Jobs / Lakeflow, Airflow, Data Factory, Fabric Pipelines.'],
      ['Observabilidad', 'Registrar filas leídas y escritas, duración y errores de cada ejecución, y alertar cuando algo se sale de lo normal.']
    ],
    ejemplos: [
      { t: 'Ventas nuevas desde un watermark', db: 'super', sql: "SELECT COUNT(*) AS nuevas, MIN(fecha) AS desde, MAX(fecha) AS nuevo_watermark\nFROM ventas\nWHERE fecha > '2026-11-20';" },
      { t: 'SLA de entrega por transportista', db: 'ecom', sql: 'SELECT transportista, COUNT(*) AS entregas,\n       ROUND(AVG(julianday(fecha_entrega) - julianday(fecha_envio)), 1) AS dias_promedio\nFROM envios\nWHERE fecha_entrega IS NOT NULL\nGROUP BY transportista;' },
      { t: 'Volumen diario: ¿cuánto procesa el pipeline?', db: 'super', sql: 'SELECT fecha, COUNT(*) AS ventas\nFROM ventas\nGROUP BY fecha\nORDER BY fecha DESC\nLIMIT 10;' }
    ],
    errores: [
      ['Actualizar el watermark antes de terminar la carga.', 'Si falla después, pierdes datos para siempre. Actualízalo al final, en la misma transacción si puedes.'],
      ['Usar la hora actual como watermark.', 'Usa el valor máximo que realmente cargaste, no la hora del reloj.'],
      ['Elegir streaming "porque es moderno".', 'Pregunta primero qué tan frescos necesita el negocio los datos.']
    ],
    equiv: [
      ['Databricks', "-- Auto Loader: incremental sobre archivos, con checkpoint propio\nspark.readStream.format('cloudFiles')\n  .option('cloudFiles.format', 'parquet')\n  .load('/Volumes/raw/ventas')\n  .writeStream.option('checkpointLocation', '/chk/ventas')\n  .trigger(availableNow=True).toTable('bronze.ventas')"],
      ['Snowflake', '-- Streams + Tasks: procesa solo los cambios cada X minutos\nCREATE STREAM ventas_stream ON TABLE ventas;\nCREATE TASK carga_ventas WAREHOUSE = wh SCHEDULE = \'15 MINUTE\'\nAS INSERT INTO hechos SELECT * FROM ventas_stream;'],
      ['Azure Data Factory / Fabric', '-- Actividad Lookup (lee el watermark) → Copy (filtra > watermark) → Stored Procedure (actualiza el watermark)']
    ],
    tip: 'En una entrevista de diseño, sigue este orden: fuentes y volumen → frecuencia (batch o streaming) → capas (bronze, silver, gold) → carga incremental e idempotencia → calidad y pruebas → orquestación y monitoreo → costos.'
  };

  L.sistema = {
    titulo: 'Entrevista senior: diseño de sistemas de datos',
    facil: [
      'En las entrevistas senior te dan un problema abierto: "diseña la plataforma de datos de una cadena de supermercados". No hay una sola respuesta correcta: evalúan cómo piensas, qué preguntas haces y qué compromisos (trade-offs) explicas.',
      'Usa siempre el mismo método: <b>1)</b> pregunta los requisitos (qué decisiones se tomarán con los datos, qué tan frescos y cuánto volumen), <b>2)</b> dibuja el flujo de punta a punta, <b>3)</b> profundiza en una parte difícil y <b>4)</b> habla de fallas, calidad, seguridad y costos.'
    ],
    sintaxis: 'Fuentes → Ingesta (batch / CDC / streaming)\n       → Bronze (crudo) → Silver (limpio) → Gold (modelo estrella)\n       → Consumo (Power BI, APIs, ML)\nTransversal: orquestación · pruebas de calidad · linaje · seguridad · costos',
    partes: [
      ['Volumen', '¿Miles, millones o miles de millones de filas al día? Cambia el motor, las particiones y el costo.'],
      ['Latencia', '¿Diario, cada hora o en segundos? Define batch, micro-batch o streaming.'],
      ['Gobierno', 'Quién puede ver qué (Unity Catalog, roles), datos sensibles enmascarados y linaje.'],
      ['Costos', 'Apaga clústeres que no usas, particiona bien y evita reprocesar todo cada día.']
    ],
    ejemplos: [
      { t: 'Dimensionar: filas por día en la tabla más grande', db: 'super', sql: 'SELECT ROUND(COUNT(*) * 1.0 / COUNT(DISTINCT v.fecha), 0) AS lineas_por_dia\nFROM venta_detalle vd\nJOIN ventas v ON v.id = vd.venta_id;' }
    ],
    errores: [
      ['Empezar a dibujar sin preguntar requisitos.', 'Haz 3 o 4 preguntas primero: quién usa los datos, cada cuánto, cuánto volumen y qué pasa si llegan tarde.'],
      ['Nombrar herramientas sin explicar por qué.', 'Cada decisión necesita su razón y su costo: "Delta porque necesito MERGE e historial".']
    ],
    qa: [
      ['¿Cuál es la diferencia entre ETL y ELT?', 'En ETL transformas antes de cargar al warehouse. En ELT cargas crudo y transformas dentro del warehouse o lakehouse con SQL (dbt, Databricks). Hoy domina ELT porque el cómputo en la nube es barato y escalable.'],
      ['¿Cómo harías una carga incremental de una tabla sin fecha de modificación?', 'Opciones: CDC del log de la base (Debezium, CDC de SQL Server), comparar hashes de las filas contra el destino o, si es pequeña, carga completa con MERGE. Explico el costo de cada una.'],
      ['¿Qué haces si llegan datos tardíos?', 'Releo una ventana (por ejemplo, 3 días) en cada carga y aplico MERGE por llave, para que sea idempotente. En streaming uso watermarks de eventos.'],
      ['¿Cómo eliges las particiones de una tabla?', 'Por la columna que más se filtra y que tiene pocos valores distintos (normalmente la fecha), cuidando que cada partición tenga un tamaño razonable. Si hay mucha variedad, uso clustering (Z-ORDER o Liquid Clustering).'],
      ['¿Estrella o copo de nieve?', 'Estrella para BI: menos JOINs y más fácil para el analista. Copo de nieve cuando las dimensiones son enormes o se comparten mucho. En Power BI se recomienda estrella.'],
      ['¿Cómo garantizas que un pipeline no duplique datos?', 'Llaves de negocio, deduplicación con ROW_NUMBER, MERGE en lugar de INSERT, watermark guardado solo al final y pruebas de unique en cada capa.'],
      ['¿Cómo monitoreas la calidad?', 'Pruebas automáticas (unique, not_null, relaciones, valores aceptados), frescura, reconciliación de conteos origen-destino, cuarentena de filas malas y alertas.'],
      ['Una consulta del dashboard tarda 2 minutos. ¿Qué haces?', 'Miro el plan; reviso filtros no sargables, SELECT * y JOINs que multiplican filas; creo agregados en gold, particiono o hago clustering por los filtros más usados; vuelvo a medir.']
    ],
    tip: 'Practica en voz alta: explica el diseño de uno de tus proyectos (por ejemplo, la plataforma MLB) en 5 minutos, siguiendo el método de 4 pasos.'
  };

  /* Ruta de aprendizaje: se agrega el bloque senior antes de la entrevista */
  const entrevista = LAB.path.find(p => p.t === 'Entrevista técnica');
  const i = LAB.path.indexOf(entrevista);
  LAB.path.splice(i, 0, { b: 5, t: 'Data Engineering senior', items: ['modelo', 'scd', 'merge', 'plan', 'tests', 'lake', 'diseno'] });
  entrevista.b = 6;
  entrevista.items.push('sistema');
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
