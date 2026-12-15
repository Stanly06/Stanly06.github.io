/* Lecciones del Laboratorio de SQL: teoría explicada fácil, sintaxis, ejemplos ejecutables y errores comunes. */
(function (root) {
  'use strict';
  const LAB = root.LAB || require('./lab-advanced.js');
  const L = {};

  L.intro = {
    titulo: '¿Qué es SQL y cómo piensa una base de datos?',
    facil: [
      'Imagina una hoja de Excel muy ordenada. Cada hoja es una <b>tabla</b>, cada fila es un <b>registro</b> (un cliente, una venta, un juego) y cada columna es un <b>dato</b> de ese registro (nombre, fecha, precio).',
      '<b>SQL</b> es el idioma para hacerle preguntas a esas tablas. Tú no le dices a la base <i>cómo</i> buscar; le dices <i>qué</i> quieres ver, y ella se encarga del resto.',
      'Las tablas se conectan entre sí con <b>llaves</b>: la <b>llave primaria</b> (PK) identifica cada fila sin repetirse, como la cédula de una persona; la <b>llave foránea</b> (FK) es una columna que apunta a la llave de otra tabla, como el <code>cliente_id</code> dentro de una venta.'
    ],
    sintaxis: 'SELECT   columnas      -- 5. qué columnas quiero ver\nFROM     tabla         -- 1. de dónde\nWHERE    condición     -- 2. qué filas pasan\nGROUP BY columnas      -- 3. cómo agrupo\nHAVING   condición     -- 4. qué grupos pasan\nORDER BY columnas      -- 6. en qué orden\nLIMIT    n;            -- 7. cuántas filas',
    partes: [['Orden en que se escribe', 'SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT'], ['Orden en que se ejecuta', 'FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT'], ['Por qué importa', 'Explica muchos errores: por ejemplo, un alias creado en SELECT no existe todavía en WHERE, porque WHERE se ejecuta antes.']],
    ejemplos: [
      { t: 'Ver 5 filas de una tabla para conocerla', db: 'super', sql: 'SELECT *\nFROM productos\nLIMIT 5;' },
      { t: 'Ver las columnas y tipos de una tabla', db: 'super', sql: "PRAGMA table_info('ventas');" }
    ],
    errores: [['Olvidar el punto y coma al final cuando escribes varias sentencias.', 'Cada sentencia termina en ;'], ['Escribir nombres de tablas o columnas que no existen.', 'Revisa siempre el panel Tablas antes de escribir.']],
    tip: 'En una prueba técnica, lo primero que hace un buen analista es mirar las tablas: qué columnas tienen, cuál es la llave y cómo se unen. Dedica el primer minuto a eso.'
  };
  L.sel = {
    titulo: 'SELECT, WHERE, ORDER BY, DISTINCT y LIMIT',
    facil: ['<b>SELECT</b> es como decir "enséñame estas columnas". <b>WHERE</b> es un colador: solo deja pasar las filas que cumplen la condición. <b>ORDER BY</b> las ordena y <b>LIMIT</b> corta la lista a las primeras N.', '<b>DISTINCT</b> quita filas repetidas: si diez jugadores son de República Dominicana, el país aparece una sola vez.'],
    sintaxis: "SELECT DISTINCT columna1, columna2\nFROM tabla\nWHERE columna = 'valor'\nORDER BY columna1 DESC, columna2\nLIMIT 10;",
    partes: [['SELECT *', 'Todas las columnas. Úsalo para explorar, no en la respuesta final.'], ["WHERE x = 'texto'", 'El texto va entre comillas simples. Los números, sin comillas.'], ['ORDER BY ... DESC', 'DESC = de mayor a menor. ASC (por defecto) = de menor a mayor.'], ['LIMIT n', 'Las primeras n filas. En SQL Server se escribe SELECT TOP n.'], ['AS', 'Pone un alias (otro nombre) a una columna: precio * 1.18 AS precio_con_itbis.']],
    ejemplos: [
      { t: 'Productos más caros primero', db: 'super', sql: 'SELECT nombre, precio\nFROM productos\nORDER BY precio DESC\nLIMIT 5;' },
      { t: 'Una columna calculada con alias', db: 'super', sql: 'SELECT nombre, precio, ROUND(precio * 1.18, 2) AS precio_con_itbis\nFROM productos\nWHERE categoria_id = 2;' },
      { t: 'Valores únicos con DISTINCT', db: 'mlb', sql: 'SELECT DISTINCT posicion\nFROM jugadores\nORDER BY posicion;' }
    ],
    errores: [['Usar comillas dobles para textos: WHERE pais = "Cuba".', "En SQL estándar el texto va con comillas simples: WHERE pais = 'Cuba'."], ['Usar el alias en WHERE: WHERE precio_con_itbis > 100.', 'WHERE se ejecuta antes que SELECT: repite la expresión o usa una CTE.'], ['Usar LIMIT sin ORDER BY y esperar "los mejores".', 'Sin ORDER BY, el orden no está garantizado.']],
    tip: 'Si te piden "los 3 mayores" y hay empates, pregunta cómo desempatar. Mostrar que piensas en los empates suma puntos en una entrevista.'
  };
  L.ops = {
    titulo: 'Operadores: AND, OR, IN, BETWEEN, LIKE e IS NULL',
    facil: ['Los operadores son las reglas del colador. <b>AND</b> exige que se cumplan las dos cosas; <b>OR</b> acepta cualquiera. <b>IN</b> es una lista de opciones válidas, <b>BETWEEN</b> un rango (incluye los extremos) y <b>LIKE</b> busca patrones de texto.', '<b>%</b> en LIKE significa "cualquier cantidad de letras" y <b>_</b> significa "exactamente una letra".'],
    sintaxis: "WHERE estado IN ('Pendiente', 'Enviado')\n  AND fecha BETWEEN '2026-01-01' AND '2026-03-31'\n  AND nombre LIKE 'Libro%'\n  AND cupon IS NULL",
    partes: [['IN (...)', 'Igual que varios OR seguidos, pero más limpio.'], ['BETWEEN a AND b', 'Incluye a y b.'], ["LIKE '%lb%'", 'Contiene "lb" en cualquier parte.'], ['IS NULL / IS NOT NULL', 'La única forma correcta de preguntar si algo está vacío.'], ['NOT', 'Invierte: NOT IN, NOT LIKE, NOT BETWEEN.']],
    ejemplos: [
      { t: 'IN y BETWEEN juntos', db: 'ecom', sql: "SELECT id, fecha, estado\nFROM pedidos\nWHERE estado IN ('Cancelado', 'Devuelto')\n  AND fecha BETWEEN '2026-06-01' AND '2026-06-30';" },
      { t: 'LIKE para buscar texto', db: 'ecom', sql: "SELECT nombre, precio\nFROM productos\nWHERE nombre LIKE 'Libro%';" },
      { t: 'Paréntesis para mezclar AND y OR', db: 'mlb', sql: "SELECT nombre, pais, posicion\nFROM jugadores\nWHERE (pais = 'Cuba' OR pais = 'Venezuela')\n  AND posicion = 'P';" }
    ],
    errores: [['WHERE cupon = NULL', 'Nunca es verdadero. Se escribe WHERE cupon IS NULL.'], ["WHERE pais = 'Cuba' OR pais = 'Venezuela' AND posicion = 'P'", 'AND se evalúa antes que OR. Usa paréntesis para decir exactamente lo que quieres.']],
    tip: 'En pruebas técnicas, los NULL son una trampa común: NOT IN con una subconsulta que trae un NULL devuelve cero filas. Usa NOT EXISTS en esos casos.'
  };
  L.agg = {
    titulo: 'Agregaciones: COUNT, SUM, AVG, MIN, MAX y ROUND',
    facil: ['Las funciones de agregación convierten muchas filas en <b>un solo número</b>: cuántas hay (COUNT), cuánto suman (SUM), el promedio (AVG), el menor (MIN) y el mayor (MAX).', 'Es como cuando en el supermercado la caja junta todos tus productos y te da un total.'],
    sintaxis: 'SELECT COUNT(*)                AS filas,\n       COUNT(DISTINCT cliente_id) AS clientes,\n       SUM(monto)                 AS total,\n       ROUND(AVG(monto), 2)       AS promedio,\n       MIN(fecha), MAX(fecha)\nFROM tabla;',
    partes: [['COUNT(*)', 'Cuenta filas, incluidas las que tienen NULL.'], ['COUNT(columna)', 'Cuenta solo los valores que no son NULL.'], ['COUNT(DISTINCT x)', 'Cuenta valores diferentes.'], ['AVG', 'Ignora los NULL: no los cuenta como cero.'], ['ROUND(x, 2)', 'Redondea a 2 decimales.']],
    ejemplos: [
      { t: 'Resumen de toda la tabla de juegos', db: 'mlb', sql: 'SELECT COUNT(*) AS juegos,\n       SUM(asistencia) AS asistencia_total,\n       ROUND(AVG(asistencia), 0) AS promedio,\n       MAX(asistencia) AS maxima\nFROM juegos;' },
      { t: 'Calcular dentro de la agregación', db: 'super', sql: 'SELECT ROUND(SUM(cantidad * precio_unitario * (1 - descuento)), 2) AS ventas_netas\nFROM venta_detalle;' }
    ],
    errores: [['SELECT nombre, MAX(precio) FROM productos;', 'Mezclar una columna normal con una agregación sin GROUP BY da resultados engañosos. Agrupa o usa una subconsulta.'], ['Dividir enteros: SUM(hits) / SUM(turnos) da 0.', 'Multiplica por 1.0 para obtener decimales: SUM(hits) * 1.0 / SUM(turnos).']],
    tip: 'En análisis de datos, siempre valida un total contra una fuente conocida antes de presentarlo. Es lo que se llama conciliación.'
  };
  L.grp = {
    titulo: 'GROUP BY y HAVING',
    facil: ['<b>GROUP BY</b> es como separar tus medias por color antes de contarlas: primero haces montones (grupos) y luego cuentas o sumas dentro de cada uno.', '<b>HAVING</b> es el colador de los montones: se aplica después de agrupar. WHERE filtra filas; HAVING filtra grupos.'],
    sintaxis: 'SELECT categoria, COUNT(*) AS productos, AVG(precio) AS precio_prom\nFROM productos\nWHERE activo = 1           -- filtra filas antes de agrupar\nGROUP BY categoria\nHAVING COUNT(*) >= 5       -- filtra grupos después\nORDER BY productos DESC;',
    partes: [['Regla de oro', 'Toda columna del SELECT que no esté dentro de una agregación debe estar en el GROUP BY.'], ['WHERE', 'Antes de agrupar. No puede usar SUM, COUNT, etc.'], ['HAVING', 'Después de agrupar. Sí puede usar SUM, COUNT, etc.']],
    ejemplos: [
      { t: 'Jugadores por país', db: 'mlb', sql: 'SELECT pais, COUNT(*) AS jugadores\nFROM jugadores\nGROUP BY pais\nORDER BY jugadores DESC;' },
      { t: 'Solo los grupos grandes con HAVING', db: 'ecom', sql: 'SELECT cliente_id, COUNT(*) AS pedidos\nFROM pedidos\nGROUP BY cliente_id\nHAVING COUNT(*) >= 10\nORDER BY pedidos DESC;' }
    ],
    errores: [['WHERE COUNT(*) > 5', 'Las agregaciones van en HAVING, no en WHERE.'], ['Agrupar por una columna y mostrar otra sin agregarla.', 'Agrégala al GROUP BY o envuélvela en una agregación.']],
    tip: '"¿Cuál es la diferencia entre WHERE y HAVING?" es una de las preguntas teóricas más comunes en entrevistas. Responde con el orden de ejecución.'
  };
  L.null = {
    titulo: 'Valores NULL: COALESCE, NULLIF y COUNT(columna)',
    facil: ['<b>NULL</b> no es cero ni texto vacío: significa "no sé" o "no hay dato". Por eso cualquier cuenta con NULL da NULL (5 + NULL = NULL) y comparar con = NULL nunca es verdad.', '<b>COALESCE</b> es un plan B: "dame el primer valor que no esté vacío". <b>NULLIF(a, b)</b> devuelve NULL si a es igual a b; sirve para no dividir entre cero.'],
    sintaxis: "COALESCE(email, 'sin email')          -- valor por defecto\nNULLIF(total, 0)                       -- 0 se vuelve NULL\nventas * 100.0 / NULLIF(total, 0)      -- división segura\nCOUNT(*) - COUNT(columna)              -- cuántos NULL hay",
    partes: [['IS NULL', 'Pregunta si está vacío.'], ['COALESCE(a, b, c)', 'Primer valor no nulo de la lista.'], ['NULLIF(a, b)', 'NULL si a = b; si no, a.'], ['Agregaciones', 'SUM, AVG, MIN y MAX ignoran los NULL.']],
    ejemplos: [
      { t: 'Reemplazar vacíos por un texto', db: 'ecom', sql: "SELECT COALESCE(cupon, 'Sin cupón') AS cupon, COUNT(*) AS pedidos\nFROM pedidos\nGROUP BY 1\nORDER BY pedidos DESC;" },
      { t: 'Contar vacíos de una columna', db: 'mlb', sql: 'SELECT COUNT(*) AS jugadores,\n       COUNT(salario_usd) AS con_salario,\n       COUNT(*) - COUNT(salario_usd) AS sin_salario\nFROM jugadores;' }
    ],
    errores: [['AVG(salario) creyendo que los vacíos cuentan como 0.', 'AVG ignora los NULL. Si quieres tratarlos como 0: AVG(COALESCE(salario, 0)).'], ['x / total cuando total puede ser 0.', 'x / NULLIF(total, 0).']],
    tip: 'En Data Engineering, perfilar los NULL de cada columna es el primer chequeo de calidad cuando llega una fuente nueva.'
  };
  L.join = {
    titulo: 'JOINs: unir tablas',
    facil: ['Un <b>JOIN</b> pega dos tablas usando una columna que tienen en común, como unir la lista de ventas con la lista de clientes usando el <code>cliente_id</code>.', '<b>INNER JOIN</b> (o solo JOIN) se queda con las filas que tienen pareja en las dos tablas. <b>LEFT JOIN</b> se queda con todas las filas de la tabla izquierda, tengan pareja o no; donde no hay pareja, pone NULL.', 'Un <b>auto-JOIN</b> es unir una tabla consigo misma, por ejemplo empleados con sus jefes, que están en la misma tabla.'],
    sintaxis: 'SELECT v.id, c.nombre, t.nombre AS tienda\nFROM ventas v\nJOIN clientes c      ON c.id = v.cliente_id\nLEFT JOIN tiendas t  ON t.id = v.tienda_id;',
    partes: [['Alias (v, c, t)', 'Nombres cortos para no repetir el nombre de la tabla.'], ['ON', 'La condición de unión: qué columna de una tabla corresponde a cuál de la otra.'], ['LEFT JOIN + IS NULL', 'Patrón para encontrar "los que no tienen": clientes sin compras, productos sin ventas.'], ['Granularidad', 'Si una tabla tiene varias filas por cada fila de la otra, el JOIN multiplica filas. Cuidado al sumar.']],
    ejemplos: [
      { t: 'INNER JOIN de tres tablas', db: 'clinica', sql: "SELECT c.fecha, p.nombre AS paciente, m.nombre AS medico, m.especialidad\nFROM citas c\nJOIN pacientes p ON p.id = c.paciente_id\nJOIN medicos m   ON m.id = c.medico_id\nWHERE c.fecha = '2026-03-02';" },
      { t: 'LEFT JOIN para encontrar lo que falta', db: 'ecom', sql: 'SELECT p.id, p.nombre\nFROM productos p\nLEFT JOIN pedido_items i ON i.producto_id = p.id\nWHERE i.producto_id IS NULL;' },
      { t: 'Auto-JOIN: cada médico con su jefe', db: 'clinica', sql: 'SELECT m.nombre AS medico, j.nombre AS jefe\nFROM medicos m\nLEFT JOIN medicos j ON j.id = m.jefe_id;' }
    ],
    errores: [['Olvidar el ON y hacer un producto cartesiano (todas las combinaciones).', 'Cada JOIN necesita su condición ON.'], ['Poner el filtro de la tabla derecha en WHERE después de un LEFT JOIN.', 'Eso lo convierte en INNER JOIN. Si quieres conservar las filas sin pareja, pon la condición dentro del ON.'], ['Sumar montos después de unir con una tabla de detalle.', 'El JOIN repite filas. Agrega primero y une después.']],
    tip: 'En un modelo estrella, la tabla de hechos (ventas) se une con dimensiones (cliente, producto, fecha). Entender eso es básico tanto para BI como para Data Engineering.'
  };
  L.case = {
    titulo: 'CASE: si pasa esto, entonces aquello',
    facil: ['<b>CASE</b> es el "si... entonces..." de SQL. Revisa las condiciones en orden y se queda con la primera que se cumple, como un semáforo: si está en rojo, para; si está en amarillo, cuidado; si no, sigue.', 'Se usa para clasificar (alto, medio, bajo), para traducir códigos y, dentro de SUM, para contar solo lo que cumple una condición.'],
    sintaxis: "CASE\n  WHEN condición_1 THEN 'resultado 1'\n  WHEN condición_2 THEN 'resultado 2'\n  ELSE 'otro'\nEND AS nueva_columna",
    partes: [['Orden', 'Gana la primera condición verdadera. Escribe de la más estricta a la más general.'], ['ELSE', 'Si ninguna se cumple. Sin ELSE el resultado es NULL.'], ['SUM(CASE ...)', 'Contar con condición: SUM(CASE WHEN estado = \'Cancelado\' THEN 1 ELSE 0 END).']],
    ejemplos: [
      { t: 'Clasificar clientes por score', db: 'banco', sql: "SELECT nombre, score,\n  CASE WHEN score >= 750 THEN 'A'\n       WHEN score >= 650 THEN 'B'\n       ELSE 'C' END AS segmento\nFROM clientes_banco\nORDER BY score DESC;" },
      { t: 'Porcentaje con SUM(CASE ...)', db: 'ecom', sql: "SELECT canal,\n       COUNT(*) AS pedidos,\n       ROUND(SUM(CASE WHEN estado = 'Cancelado' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) AS pct_cancelado\nFROM pedidos\nGROUP BY canal;" }
    ],
    errores: [['Poner primero la condición general: WHEN score >= 650 antes de WHEN score >= 750.', 'Nunca llegaría a la A. Ordena de la más estricta a la menos.'], ['Olvidar el END.', 'Todo CASE termina con END.']],
    tip: 'SUM(CASE ...) aparece en casi todas las pruebas técnicas: tasas de conversión, porcentajes de cancelación, pivotes.'
  };
  L.fecha = {
    titulo: 'Fechas: strftime, date y julianday',
    facil: ['En SQLite las fechas se guardan como texto con formato <b>AAAA-MM-DD</b>. Gracias a ese formato se pueden comparar y ordenar directamente: \'2026-03-01\' es menor que \'2026-10-01\'.', '<b>strftime</b> saca partes de una fecha (año, mes, día de la semana), <b>date</b> suma o resta días y <b>julianday</b> convierte la fecha en un número para restar fechas.'],
    sintaxis: "strftime('%Y-%m', fecha)              -- '2026-03' (año-mes)\nstrftime('%w', fecha)                 -- 0 = domingo ... 6 = sábado\ndate(fecha, '+7 day')                 -- sumar días\njulianday(fin) - julianday(inicio)    -- días entre dos fechas",
    partes: [['%Y %m %d', 'Año, mes y día.'], ["date('now')", 'La fecha de hoy.'], ['En SQL Server', 'YEAR(fecha), MONTH(fecha), DATEADD, DATEDIFF. La idea es la misma.']],
    ejemplos: [
      { t: 'Pedidos por mes', db: 'ecom', sql: "SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) AS pedidos\nFROM pedidos\nGROUP BY mes\nORDER BY mes;" },
      { t: 'Días de entrega por transportista', db: 'ecom', sql: 'SELECT transportista,\n       ROUND(AVG(julianday(fecha_entrega) - julianday(fecha_envio)), 1) AS dias_promedio\nFROM envios\nWHERE fecha_entrega IS NOT NULL\nGROUP BY transportista;' }
    ],
    errores: [["WHERE strftime('%Y', fecha) = '2026' en tablas grandes.", "Funciona, pero impide usar índices. Mejor: WHERE fecha >= '2026-01-01' AND fecha < '2027-01-01'."], ['Restar fechas de texto directamente.', 'Usa julianday para convertirlas en números primero.']],
    tip: 'Agrupar por mes, comparar periodos y medir tiempos entre eventos (entrega, respuesta, pago) es el pan de cada día de un analista.'
  };
  L.texto = {
    titulo: 'Texto: UPPER, LOWER, TRIM, SUBSTR, INSTR, REPLACE y ||',
    facil: ['Los datos reales llegan sucios: espacios de más, mayúsculas mezcladas, códigos pegados. Las funciones de texto son la escoba para limpiarlos.', '<b>||</b> pega textos (en otros motores se usa CONCAT o +).'],
    sintaxis: "UPPER(x), LOWER(x)            -- mayúsculas / minúsculas\nTRIM(x)                       -- quita espacios a los lados\nSUBSTR(x, inicio, largo)      -- un pedazo del texto\nINSTR(x, '@')                 -- posición de un carácter\nREPLACE(x, 'viejo', 'nuevo')  -- reemplaza\nLENGTH(x)                     -- cantidad de caracteres\nnombre || ' (' || ciudad || ')'",
    partes: [['SUBSTR + INSTR', "Combinación clásica para cortar: lo que está antes de '@' es SUBSTR(email, 1, INSTR(email, '@') - 1)."], ['LOWER(TRIM(x))', 'Normalizar antes de comparar o agrupar.']],
    ejemplos: [
      { t: 'Limpiar emails', db: 'ecom', sql: "SELECT email AS original, LOWER(TRIM(email)) AS limpio\nFROM clientes\nWHERE email <> LOWER(TRIM(email))\nLIMIT 10;" },
      { t: 'Separar el dominio del email', db: 'ecom', sql: "SELECT SUBSTR(LOWER(TRIM(email)), INSTR(LOWER(TRIM(email)), '@') + 1) AS dominio, COUNT(*)\nFROM clientes\nGROUP BY dominio;" }
    ],
    errores: [["Agrupar por email sin limpiar: 'ANA@X.COM' y 'ana@x.com' cuentan como dos.", 'Normaliza con LOWER(TRIM(...)) antes de agrupar.']],
    tip: 'En Data Engineering esta limpieza se hace en la capa Silver del Medallion, para que todos los reportes usen el mismo dato limpio.'
  };
  L.sub = {
    titulo: 'Subconsultas: una consulta dentro de otra',
    facil: ['Una <b>subconsulta</b> es una pregunta dentro de otra pregunta: "¿quiénes ganan más que <i>el promedio</i>?". Primero se calcula el promedio (la subconsulta) y luego se usa para filtrar.', 'Una subconsulta <b>correlacionada</b> se recalcula para cada fila: "¿quién gana más que el promedio <i>de su propio equipo</i>?".'],
    sintaxis: '-- en WHERE (un valor)\nWHERE salario > (SELECT AVG(salario) FROM empleados)\n\n-- en WHERE (una lista)\nWHERE id IN (SELECT cliente_id FROM pedidos)\n\n-- en FROM (una tabla temporal)\nFROM (SELECT cliente_id, SUM(monto) AS gasto FROM ... GROUP BY cliente_id) g',
    partes: [['Escalar', 'Devuelve un solo valor: se puede comparar con =, >, <.'], ['De lista', 'Se usa con IN / NOT IN.'], ['En FROM', 'Se le pone alias y se trata como una tabla.'], ['Correlacionada', 'Usa una columna de la consulta de afuera (j2.equipo_id = j.equipo_id).']],
    ejemplos: [
      { t: 'Más que el promedio general', db: 'mlb', sql: 'SELECT nombre, salario_usd\nFROM jugadores\nWHERE salario_usd > (SELECT AVG(salario_usd) FROM jugadores)\nORDER BY salario_usd DESC;' },
      { t: 'Correlacionada: más que el promedio de su equipo', db: 'mlb', sql: 'SELECT nombre, equipo_id, salario_usd\nFROM jugadores j\nWHERE salario_usd > (SELECT AVG(salario_usd)\n                     FROM jugadores j2\n                     WHERE j2.equipo_id = j.equipo_id);' }
    ],
    errores: [['Una subconsulta escalar que devuelve varias filas.', 'Debe devolver un solo valor. Agrega una agregación o usa IN.'], ['NOT IN con una lista que contiene NULL.', 'Devuelve cero filas. Usa NOT EXISTS.']],
    tip: 'Cuando la subconsulta crece, pásala a una CTE: se lee mejor y en una entrevista te deja explicar paso a paso.'
  };
  L.exists = {
    titulo: 'EXISTS y NOT EXISTS',
    facil: ['<b>EXISTS</b> responde sí o no: "¿existe al menos una fila que cumpla esto?". En cuanto encuentra una, deja de buscar.', '<b>NOT EXISTS</b> es la forma más segura de encontrar "los que no tienen": clientes sin devoluciones, productos sin ventas.'],
    sintaxis: 'SELECT c.id, c.nombre\nFROM clientes c\nWHERE EXISTS (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.cliente_id = c.id     -- se conecta con la fila de afuera\n);',
    partes: [['SELECT 1', 'Da igual qué columnas devuelva la subconsulta: solo importa si hay filas.'], ['vs IN', 'Con NULL, NOT IN falla; NOT EXISTS funciona bien.'], ['vs JOIN', 'EXISTS no duplica filas aunque haya muchas coincidencias.']],
    ejemplos: [
      { t: 'Clientes que tuvieron devoluciones', db: 'ecom', sql: 'SELECT c.id, c.nombre\nFROM clientes c\nWHERE EXISTS (SELECT 1\n              FROM devoluciones d\n              JOIN pedidos p ON p.id = d.pedido_id\n              WHERE p.cliente_id = c.id);' },
      { t: 'Pacientes que nunca vinieron', db: 'clinica', sql: 'SELECT p.id, p.nombre\nFROM pacientes p\nWHERE NOT EXISTS (SELECT 1 FROM citas c WHERE c.paciente_id = p.id);' }
    ],
    errores: [['Olvidar la condición que conecta con la consulta de afuera.', 'Sin ella, EXISTS es verdadero para todas las filas o para ninguna.']],
    tip: 'Para el patrón "anti-join" (los que no tienen), menciona en la entrevista que NOT EXISTS es más seguro que NOT IN por los NULL.'
  };
  L.set = {
    titulo: 'UNION, INTERSECT y EXCEPT',
    facil: ['Piensa en dos listas de invitados. <b>UNION</b> junta las dos sin repetir nombres; <b>UNION ALL</b> las junta tal cual, con repetidos. <b>INTERSECT</b> deja solo los que están en las dos y <b>EXCEPT</b> los de la primera que no están en la segunda.'],
    sintaxis: 'SELECT columna FROM tabla_a\nUNION            -- o UNION ALL, INTERSECT, EXCEPT\nSELECT columna FROM tabla_b;',
    partes: [['Regla', 'Los dos SELECT deben tener la misma cantidad de columnas, en el mismo orden y de tipos compatibles.'], ['UNION vs UNION ALL', 'UNION quita duplicados (más lento); UNION ALL no.'], ['ORDER BY', 'Va una sola vez, al final de todo.']],
    ejemplos: [
      { t: 'Equipos que jugaron un día (como local o visitante)', db: 'mlb', sql: "SELECT local_id AS equipo FROM juegos WHERE fecha = '2026-04-04'\nUNION\nSELECT visitante_id FROM juegos WHERE fecha = '2026-04-04';" },
      { t: 'UNION ALL para apilar registros', db: 'mlb', sql: "SELECT local_id AS equipo, carreras_local AS carreras FROM juegos\nUNION ALL\nSELECT visitante_id, carreras_visitante FROM juegos\nLIMIT 10;" }
    ],
    errores: [['Usar UNION cuando quieres sumar después.', 'UNION borra filas repetidas y te cambia los totales. Usa UNION ALL.']],
    tip: 'Pregunta clásica: "¿diferencia entre UNION y UNION ALL?". Respuesta: los duplicados y el rendimiento.'
  };
  L.cte = {
    titulo: 'CTE: consultas por pasos con WITH',
    facil: ['Una <b>CTE</b> es como escribir una receta por pasos: primero preparas los ingredientes (paso 1), luego los mezclas (paso 2) y al final sirves. Cada paso tiene nombre y el siguiente lo puede usar.', 'Hace que las consultas largas se lean de arriba hacia abajo, como un cuento.'],
    sintaxis: 'WITH paso1 AS (\n  SELECT cliente_id, SUM(monto) AS gasto\n  FROM ventas\n  GROUP BY cliente_id\n),\npaso2 AS (\n  SELECT * FROM paso1 WHERE gasto > 10000\n)\nSELECT COUNT(*) FROM paso2;',
    partes: [['WITH nombre AS (...)', 'Define un paso con nombre.'], ['Varias CTE', 'Se separan con coma; solo la primera lleva WITH.'], ['Vida', 'Solo existen durante esa consulta.']],
    ejemplos: [
      { t: 'Ticket promedio por método de pago', db: 'super', sql: 'WITH tickets AS (\n  SELECT venta_id, SUM(cantidad * precio_unitario * (1 - descuento)) AS monto\n  FROM venta_detalle\n  GROUP BY venta_id\n)\nSELECT v.metodo_pago, ROUND(AVG(t.monto), 2) AS ticket_promedio\nFROM tickets t\nJOIN ventas v ON v.id = t.venta_id\nGROUP BY v.metodo_pago;' }
    ],
    errores: [['Poner WITH antes de cada CTE.', 'WITH va una sola vez; las demás se separan con coma.']],
    tip: 'En live coding, construir la respuesta con CTE paso a paso y ejecutar cada paso te permite mostrar tu razonamiento y encontrar errores rápido.'
  };
  L.rank = {
    titulo: 'Funciones de ventana: ROW_NUMBER, RANK y DENSE_RANK',
    facil: ['Una <b>función de ventana</b> calcula algo mirando un grupo de filas <i>sin juntarlas</i>: cada fila se queda en su sitio, pero recibe un dato extra, como su puesto en una carrera.', 'Con 3 corredores empatados en el segundo lugar: <b>ROW_NUMBER</b> da 1, 2, 3, 4 (sin empates); <b>RANK</b> da 1, 2, 2, 4 (salta); <b>DENSE_RANK</b> da 1, 2, 2, 3 (no salta).'],
    sintaxis: 'ROW_NUMBER() OVER (\n  PARTITION BY grupo        -- reinicia el conteo en cada grupo\n  ORDER BY valor DESC       -- quién va primero\n) AS puesto',
    partes: [['OVER', 'Convierte la función en función de ventana.'], ['PARTITION BY', 'Como un GROUP BY, pero sin juntar filas.'], ['Top N por grupo', 'Calcula el puesto en una CTE y filtra WHERE puesto <= N afuera (no se puede filtrar una ventana en el mismo WHERE).']],
    ejemplos: [
      { t: 'El producto más caro de cada categoría', db: 'super', sql: 'WITH r AS (\n  SELECT categoria_id, nombre, precio,\n         ROW_NUMBER() OVER (PARTITION BY categoria_id ORDER BY precio DESC) AS puesto\n  FROM productos\n)\nSELECT * FROM r WHERE puesto = 1;' },
      { t: 'RANK vs DENSE_RANK lado a lado', db: 'mlb', sql: 'SELECT pais, COUNT(*) AS jugadores,\n       RANK()       OVER (ORDER BY COUNT(*) DESC) AS rank,\n       DENSE_RANK() OVER (ORDER BY COUNT(*) DESC) AS dense_rank\nFROM jugadores\nGROUP BY pais;' }
    ],
    errores: [['WHERE ROW_NUMBER() OVER (...) = 1', 'No se puede filtrar una ventana en el mismo nivel. Usa una CTE o subconsulta.'], ['Usar ROW_NUMBER cuando piden "todos los empatados".', 'En ese caso usa RANK o DENSE_RANK.']],
    tip: '"Top N por grupo" es probablemente el reto de entrevista más repetido. Domina este patrón.'
  };
  L.anal = {
    titulo: 'Ventanas: LAG, LEAD, acumulados y promedios móviles',
    facil: ['<b>LAG</b> mira la fila anterior y <b>LEAD</b> la siguiente, como mirar hacia atrás y hacia adelante en una fila de personas. Sirven para comparar con el periodo anterior.', 'Un <b>acumulado</b> es como la alcancía: cada día suma lo nuevo a lo que ya había. Un <b>promedio móvil</b> suaviza los altibajos mirando los últimos N días.'],
    sintaxis: 'LAG(valor) OVER (ORDER BY fecha)                         -- fila anterior\nSUM(valor) OVER (ORDER BY fecha)                         -- acumulado\nAVG(valor) OVER (ORDER BY fecha\n                 ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) -- móvil de 7',
    partes: [['LAG(x, 1, 0)', 'Fila anterior; si no hay, devuelve 0.'], ['Crecimiento %', '(actual - anterior) * 100.0 / anterior.'], ['PARTITION BY', 'Para que el anterior sea del mismo cliente, equipo, etc.']],
    ejemplos: [
      { t: 'Crecimiento mes contra mes', db: 'ecom', sql: "WITH m AS (\n  SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) AS pedidos\n  FROM pedidos GROUP BY mes\n)\nSELECT mes, pedidos,\n       LAG(pedidos) OVER (ORDER BY mes) AS mes_anterior,\n       ROUND((pedidos - LAG(pedidos) OVER (ORDER BY mes)) * 100.0\n             / LAG(pedidos) OVER (ORDER BY mes), 1) AS crecimiento_pct\nFROM m ORDER BY mes;" },
      { t: 'Asistencia acumulada', db: 'mlb', sql: 'SELECT fecha, asistencia,\n       SUM(asistencia) OVER (ORDER BY fecha) AS acumulado\nFROM juegos\nWHERE local_id = 1\nORDER BY fecha;' }
    ],
    errores: [['LAG sin ORDER BY dentro del OVER.', 'Sin orden, "la fila anterior" no tiene sentido.']],
    tip: 'Mes contra mes (MoM), año contra año (YoY) y días entre compras son preguntas típicas de entrevistas de análisis.'
  };
  L.frame = {
    titulo: 'Ventanas: NTILE, PERCENT_RANK, FIRST_VALUE y marcos',
    facil: ['<b>NTILE(4)</b> reparte las filas en 4 grupos del mismo tamaño (cuartiles), como dividir una clase en 4 equipos según sus notas.', '<b>PERCENT_RANK</b> dice en qué posición relativa está cada fila, de 0 a 1. <b>FIRST_VALUE</b> trae el primer valor de la ventana, por ejemplo la fecha del primer pedido de cada cliente.', 'El <b>marco</b> (ROWS BETWEEN ...) dice exactamente qué filas mira la ventana.'],
    sintaxis: 'NTILE(4) OVER (ORDER BY gasto DESC)\nPERCENT_RANK() OVER (ORDER BY salario)\nFIRST_VALUE(fecha) OVER (PARTITION BY cliente_id ORDER BY fecha)\nMAX(n) OVER (ORDER BY mes ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)',
    partes: [['UNBOUNDED PRECEDING', 'Desde la primera fila.'], ['N PRECEDING', 'Las N filas anteriores.'], ['CURRENT ROW', 'Hasta la fila actual.'], ['LAST_VALUE', 'Ojo: con el marco por defecto llega solo hasta la fila actual. Usa ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING.']],
    ejemplos: [
      { t: 'Cuartiles de clientes por gasto', db: 'super', sql: 'WITH g AS (\n  SELECT cliente_id, SUM(cantidad * precio_unitario) AS gasto\n  FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id\n  WHERE cliente_id IS NOT NULL GROUP BY cliente_id\n)\nSELECT cliente_id, ROUND(gasto, 2) AS gasto,\n       NTILE(4) OVER (ORDER BY gasto DESC) AS cuartil\nFROM g LIMIT 15;' }
    ],
    errores: [['Esperar que LAST_VALUE traiga el último de todo el grupo sin definir el marco.', 'Define ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING.']],
    tip: 'La segmentación RFM y los cuartiles de clientes salen directo de NTILE. Es un clásico en roles de análisis.'
  };
  L.pivot = {
    titulo: 'Pivot (filas a columnas) y GROUP_CONCAT',
    facil: ['Un <b>pivot</b> gira la tabla: en vez de una fila por cada combinación (tienda + método de pago), tienes una fila por tienda y una columna por método. Es la tabla dinámica de Excel hecha con SQL.', '<b>GROUP_CONCAT</b> junta los valores de un grupo en un solo texto, como escribir en una celda la lista de productos de un pedido.'],
    sintaxis: "SELECT tienda_id,\n  SUM(CASE WHEN metodo_pago = 'Efectivo' THEN 1 ELSE 0 END) AS efectivo,\n  SUM(CASE WHEN metodo_pago = 'Tarjeta'  THEN 1 ELSE 0 END) AS tarjeta\nFROM ventas\nGROUP BY tienda_id;\n\nGROUP_CONCAT(nombre, ', ' ORDER BY nombre)",
    partes: [['Pivot', 'Una columna SUM(CASE ...) por cada valor que quieras volver columna.'], ['GROUP_CONCAT', 'En SQL Server y Postgres se llama STRING_AGG.']],
    ejemplos: [
      { t: 'Pedidos por canal y estado', db: 'ecom', sql: "SELECT canal,\n  SUM(CASE WHEN estado = 'Entregado' THEN 1 ELSE 0 END) AS entregados,\n  SUM(CASE WHEN estado = 'Cancelado' THEN 1 ELSE 0 END) AS cancelados,\n  SUM(CASE WHEN estado = 'Devuelto'  THEN 1 ELSE 0 END) AS devueltos\nFROM pedidos\nGROUP BY canal;" },
      { t: 'Productos de cada pedido en una celda', db: 'ecom', sql: "SELECT i.pedido_id, GROUP_CONCAT(pr.nombre, ', ' ORDER BY pr.nombre) AS productos\nFROM pedido_items i JOIN productos pr ON pr.id = i.producto_id\nGROUP BY i.pedido_id\nLIMIT 10;" }
    ],
    errores: [['Olvidar el ELSE 0 en el pivot.', 'Sin ELSE, SUM ignora los NULL y funciona, pero COUNT(CASE ...) sin ELSE es la otra forma: no mezcles las dos.']],
    tip: 'Los reportes de negocio casi siempre se piden en formato pivot: meses como columnas, regiones como filas.'
  };
  L.recur = {
    titulo: 'CTE recursiva: jerarquías y calendarios',
    facil: ['Una <b>CTE recursiva</b> se llama a sí misma, como una escalera: empiezas en un escalón (la parte inicial) y repites "sube uno más" hasta que se cumple la condición de parada.', 'Sirve para organigramas (jefe del jefe del jefe), para generar números o fechas seguidas y para rellenar días sin datos.'],
    sintaxis: "WITH RECURSIVE cal(d) AS (\n  SELECT '2026-11-01'                 -- 1. punto de partida\n  UNION ALL\n  SELECT date(d, '+1 day')            -- 2. siguiente paso\n  FROM cal\n  WHERE d < '2026-11-30'              -- 3. cuándo parar\n)\nSELECT d FROM cal;",
    partes: [['Ancla', 'La primera consulta: dónde empieza.'], ['Parte recursiva', 'Usa la misma CTE para dar el siguiente paso.'], ['Condición de parada', 'Sin ella, la consulta nunca termina.']],
    ejemplos: [
      { t: 'Organigrama de la clínica por niveles', db: 'clinica', sql: 'WITH RECURSIVE org AS (\n  SELECT id, nombre, 0 AS nivel FROM medicos WHERE jefe_id IS NULL\n  UNION ALL\n  SELECT m.id, m.nombre, o.nivel + 1\n  FROM medicos m JOIN org o ON m.jefe_id = o.id\n)\nSELECT nivel, nombre FROM org ORDER BY nivel, nombre;' },
      { t: 'Calendario con días sin ventas', db: 'super', sql: "WITH RECURSIVE cal(d) AS (\n  SELECT '2026-11-01' UNION ALL SELECT date(d, '+1 day') FROM cal WHERE d < '2026-11-30'\n)\nSELECT cal.d, COUNT(v.id) AS ventas\nFROM cal LEFT JOIN ventas v ON v.fecha = cal.d AND v.tienda_id = 7\nGROUP BY cal.d ORDER BY cal.d;" }
    ],
    errores: [['Olvidar la condición de parada.', 'La consulta se queda dando vueltas. Siempre pon un WHERE en la parte recursiva.']],
    tip: 'Rellenar fechas faltantes con un calendario es muy común en reportes y en pipelines de datos.'
  };
  L.dml = {
    titulo: 'Modificar datos: INSERT, UPDATE y DELETE',
    facil: ['Hasta ahora solo mirábamos datos. Con <b>INSERT</b> agregas filas, con <b>UPDATE</b> cambias valores y con <b>DELETE</b> borras filas.', 'UPDATE y DELETE sin WHERE afectan <b>toda</b> la tabla. Es como borrar el pizarrón completo cuando solo querías borrar una palabra.'],
    sintaxis: "INSERT INTO tabla (col1, col2) VALUES ('a', 1), ('b', 2);\nINSERT INTO tabla (col1, col2) SELECT ... FROM otra;\nUPDATE tabla SET col2 = col2 * 1.05 WHERE col1 = 'a';\nDELETE FROM tabla WHERE fecha < '2025-01-01';",
    partes: [['Truco de seguridad', 'Antes de un UPDATE o DELETE, ejecuta un SELECT con el mismo WHERE para ver qué filas vas a tocar.'], ['Llaves foráneas', 'Borra primero las filas hijas (detalle) y después las padres.']],
    ejemplos: [
      { t: 'Primero mira, después cambia', db: 'super', sql: "-- 1) ¿qué voy a cambiar?\nSELECT id, nombre, precio FROM productos WHERE categoria_id = 2;\n-- 2) cambiarlo (en Modo libre o en un reto)\n-- UPDATE productos SET precio = precio * 1.03 WHERE categoria_id = 2;" }
    ],
    errores: [['UPDATE productos SET precio = 0;', 'Sin WHERE cambia todos los productos.'], ['Insertar sin nombrar las columnas.', 'Siempre nómbralas: si la tabla cambia, tu INSERT no se rompe.']],
    tip: 'Aquí puedes practicar sin miedo: "Reiniciar base" devuelve todo a su estado original.'
  };
  L.ddl = {
    titulo: 'Tablas, vistas e índices: CREATE, DROP, VIEW e INDEX',
    facil: ['<b>CREATE TABLE</b> construye una tabla nueva: decides sus columnas, sus tipos y su llave primaria. <b>DROP</b> la elimina por completo.', 'Una <b>vista</b> (VIEW) es una consulta guardada con nombre: no guarda datos, guarda la pregunta. Un <b>índice</b> es como el índice de un libro: ayuda a encontrar filas sin leer todas las páginas.'],
    sintaxis: 'CREATE TABLE clientes (\n  id INTEGER PRIMARY KEY,\n  nombre TEXT NOT NULL,\n  ciudad TEXT\n);\nCREATE VIEW v_resumen AS SELECT ... ;\nCREATE INDEX idx_ventas_fecha ON ventas (fecha);\nDROP TABLE IF EXISTS temporal;',
    partes: [['PRIMARY KEY', 'Identifica cada fila; no se repite.'], ['NOT NULL', 'La columna no puede quedar vacía.'], ['REFERENCES', 'Crea una llave foránea hacia otra tabla.'], ['IF EXISTS / IF NOT EXISTS', 'Evita errores si ya existe o no existe.']],
    ejemplos: [
      { t: 'Ver todo lo que existe en la base', db: 'ecom', sql: "SELECT type, name FROM sqlite_master\nWHERE name NOT LIKE 'sqlite_%'\nORDER BY type, name;" }
    ],
    errores: [['Crear un índice en cada columna "por si acaso".', 'Cada índice acelera lecturas pero hace más lentas las escrituras. Créalos donde se filtra o se une mucho.']],
    tip: 'En Data Engineering las vistas se usan para exponer la capa Gold a los analistas sin darles acceso a las tablas crudas.'
  };
  L.upsert = {
    titulo: 'UPSERT y transacciones',
    facil: ['Un <b>UPSERT</b> dice: "si no existe, insértalo; si ya existe, actualízalo". Así puedes recargar datos sin crear duplicados.', 'Una <b>transacción</b> es un paquete de todo o nada, como una transferencia bancaria: se descuenta de una cuenta y se suma a la otra, o no pasa ninguna de las dos. <b>COMMIT</b> confirma y <b>ROLLBACK</b> deshace.'],
    sintaxis: 'INSERT INTO inventario (tienda_id, producto_id, stock)\nVALUES (1, 1, 50)\nON CONFLICT (tienda_id, producto_id)\nDO UPDATE SET stock = stock + excluded.stock;\n\nBEGIN;\n  UPDATE ...;\n  INSERT ...;\nCOMMIT;      -- o ROLLBACK;',
    partes: [['excluded', 'El valor que intentabas insertar.'], ['ON CONFLICT', 'Necesita una llave primaria o un índice único.'], ['En otros motores', 'SQL Server y Databricks usan MERGE INTO para lo mismo.'], ['ACID', 'Atomicidad, Consistencia, Aislamiento y Durabilidad: lo que garantiza una transacción.']],
    ejemplos: [
      { t: 'Ver ROLLBACK en acción (Modo libre)', db: 'banco', sql: 'BEGIN;\nDELETE FROM pagos WHERE dias_atraso > 30;\nSELECT COUNT(*) AS durante FROM pagos;\nROLLBACK;\nSELECT COUNT(*) AS despues FROM pagos;' }
    ],
    errores: [['Cargar los mismos datos dos veces con INSERT normal.', 'Se duplican. Usa UPSERT o MERGE para que la carga sea idempotente.']],
    tip: '"¿Qué es la idempotencia?" Que puedas ejecutar el mismo proceso varias veces y el resultado final sea el mismo. Es clave en pipelines de datos.'
  };
  L.trigger = {
    titulo: 'Triggers: acciones automáticas',
    facil: ['Un <b>trigger</b> es una alarma que se dispara sola: "cada vez que alguien cambie un precio, anótalo en la libreta de auditoría".', 'Dentro del trigger, <b>OLD</b> es la fila como estaba antes y <b>NEW</b> como quedó después.'],
    sintaxis: 'CREATE TRIGGER nombre\nAFTER UPDATE OF precio ON productos      -- BEFORE / AFTER, INSERT / UPDATE / DELETE\nBEGIN\n  INSERT INTO auditoria VALUES (NEW.id, OLD.precio, NEW.precio);\nEND;',
    partes: [['BEFORE', 'Se ejecuta antes: sirve para validar o rechazar con RAISE(ABORT, \'mensaje\').'], ['AFTER', 'Se ejecuta después: sirve para auditar o actualizar otras tablas.'], ['WHEN', 'Condición para que el trigger se active.']],
    ejemplos: [
      { t: 'Ver los triggers que existen', db: 'super', sql: "SELECT name, sql FROM sqlite_master WHERE type = 'trigger';" }
    ],
    errores: [['Poner lógica de negocio pesada en triggers.', 'Es difícil de depurar. Úsalos para auditoría y validaciones simples.']],
    tip: 'Las tablas de auditoría y el CDC (captura de cambios) son temas frecuentes en entrevistas de Data Engineering.'
  };
  L.perf = {
    titulo: 'Optimización: EXPLAIN QUERY PLAN e índices',
    facil: ['Sin índice, la base lee toda la tabla para encontrar lo que pides (<b>SCAN</b>), como buscar un nombre leyendo toda la guía telefónica. Con índice va directo (<b>SEARCH ... USING INDEX</b>).', '<b>EXPLAIN QUERY PLAN</b> te muestra el plan que va a seguir la base, sin ejecutar la consulta.'],
    sintaxis: "EXPLAIN QUERY PLAN\nSELECT * FROM ventas WHERE fecha = '2026-11-15';\n\nCREATE INDEX idx_ventas_fecha ON ventas (fecha);",
    partes: [['SCAN', 'Recorre toda la tabla.'], ['SEARCH USING INDEX', 'Usa el índice.'], ['Sargable', 'Un filtro que puede usar índice: compara la columna "limpia", sin funciones encima.'], ['Índice compuesto', 'Sirve cuando el filtro usa la primera columna del índice.']],
    ejemplos: [
      { t: 'Ver el plan sin índice', db: 'super', sql: "EXPLAIN QUERY PLAN\nSELECT * FROM ventas WHERE fecha = '2026-11-15';" },
      { t: 'Filtro sargable vs no sargable', db: 'ecom', sql: "-- no sargable (función sobre la columna)\nSELECT COUNT(*) FROM pedidos WHERE strftime('%Y', fecha) = '2026';\n-- sargable (rango directo)\nSELECT COUNT(*) FROM pedidos WHERE fecha >= '2026-01-01' AND fecha < '2027-01-01';" }
    ],
    errores: [['SELECT * en tablas grandes.', 'Trae solo las columnas que necesitas.'], ['Funciones sobre la columna filtrada.', 'Impiden usar el índice.']],
    tip: 'En Databricks y otros motores de big data, el equivalente es particionar, ordenar los datos (Z-ORDER, clustering) y filtrar por la columna de partición.'
  };
  L.quality = {
    titulo: 'Calidad de datos con SQL',
    facil: ['Antes de confiar en un dato hay que revisarlo, como revisar la fecha de vencimiento antes de comer algo. Los chequeos básicos son cuatro: <b>nulos</b>, <b>duplicados</b>, <b>huérfanos</b> (llaves que apuntan a algo que no existe) y <b>reglas de validez</b> (fechas imposibles, montos negativos).'],
    sintaxis: '-- nulos\nSELECT COUNT(*) - COUNT(columna) FROM tabla;\n-- duplicados\nSELECT llave, COUNT(*) FROM tabla GROUP BY llave HAVING COUNT(*) > 1;\n-- huérfanos\nSELECT COUNT(*) FROM hija h LEFT JOIN padre p ON p.id = h.padre_id WHERE p.id IS NULL;\n-- reglas\nSELECT COUNT(*) FROM tabla WHERE fecha_fin < fecha_inicio;',
    partes: [['Resultado esperado', 'Muchos chequeos deben dar 0. Un 0 también es un hallazgo: confirma que el dato está sano.'], ['Automatizar', 'En un pipeline, si un chequeo falla, el proceso se detiene o lanza una alerta.']],
    ejemplos: [
      { t: 'Tablero de calidad en una sola consulta', db: 'ecom', sql: "SELECT 'pedidos sin cliente' AS chequeo, COUNT(*) AS problemas\nFROM pedidos p LEFT JOIN clientes c ON c.id = p.cliente_id WHERE c.id IS NULL\nUNION ALL\nSELECT 'entregas antes del envío', COUNT(*) FROM envios WHERE fecha_entrega < fecha_envio\nUNION ALL\nSELECT 'emails sin limpiar', COUNT(*) FROM clientes WHERE email <> LOWER(TRIM(email));" }
    ],
    errores: [['Asumir que los datos de la fuente están bien.', 'Siempre perfila una fuente nueva antes de construir reportes encima.']],
    tip: 'Contar en una entrevista cómo detectaste y corregiste un problema de calidad vale tanto como escribir el query perfecto.'
  };
  L.depat = {
    titulo: 'Patrones de Data Engineering',
    facil: ['Estos son los "trucos de oficio" que usa un ingeniero de datos todos los días:', '<b>Deduplicar</b>: quedarse con una sola versión de cada registro (la más reciente) usando ROW_NUMBER. <b>Carga incremental</b>: traer solo lo nuevo desde la última carga, usando una marca de agua (<i>watermark</i>) como la fecha máxima. <b>Idempotencia</b>: que repetir la carga no duplique nada. <b>SCD tipo 2</b>: guardar el historial de cambios con fechas desde y hasta, en vez de sobrescribir.'],
    sintaxis: "-- deduplicar\nWITH r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY llave ORDER BY actualizado DESC) rn FROM t)\nSELECT * FROM r WHERE rn = 1;\n\n-- carga incremental\nINSERT INTO destino\nSELECT * FROM origen\nWHERE fecha > (SELECT MAX(fecha) FROM destino);",
    partes: [['Watermark', 'El último valor cargado (fecha o id). La próxima carga empieza desde ahí.'], ['SCD 1', 'Se sobrescribe: no guarda historia.'], ['SCD 2', 'Nueva fila por cada cambio, con desde, hasta y vigente.'], ['Medallion', 'Bronze (crudo) → Silver (limpio y deduplicado) → Gold (listo para negocio).']],
    ejemplos: [
      { t: 'Deduplicar reseñas: la más reciente por cliente y producto', db: 'ecom', sql: 'WITH r AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY cliente_id, producto_id\n                                ORDER BY fecha DESC, id DESC) AS rn\n  FROM resenas\n)\nSELECT producto_id, cliente_id, estrellas, fecha\nFROM r WHERE rn = 1\nLIMIT 10;' },
      { t: 'Calcular el watermark y lo nuevo', db: 'super', sql: "SELECT MAX(fecha) AS nuevo_watermark,\n       COUNT(*) AS filas_nuevas\nFROM ventas\nWHERE fecha > '2026-11-20';" }
    ],
    errores: [['Recargar todo cada día "por si acaso".', 'Es lento y caro. Diseña cargas incrementales e idempotentes.']],
    tip: 'Si en la entrevista te preguntan por un pipeline, menciona: incremental, idempotente, chequeos de calidad y manejo de historial (SCD).'
  };
  L.metodo = {
    titulo: 'Cómo resolver un reto de SQL en vivo (live coding)',
    facil: ['En una prueba en vivo no solo importa el resultado: importa cómo piensas. Este método te ordena y te calma:'],
    pasos: [
      ['1. Entiende la pregunta', 'Repítela con tus palabras. Pregunta lo que no esté claro: ¿qué pasa con los empates?, ¿incluyo los NULL?, ¿qué periodo?'],
      ['2. Mira las tablas', 'Columnas, llaves y cómo se unen. ¿Cuál es la granularidad? (una fila = una venta, un producto de una venta, un día…).'],
      ['3. Dibuja el resultado', 'Escribe qué columnas y qué filas esperas ver al final. Eso te dice si necesitas GROUP BY, ventanas o un JOIN.'],
      ['4. Construye por pasos', 'Empieza con un SELECT simple, ejecútalo y ve agregando: JOIN, filtro, agregación. Usa CTE con nombres claros.'],
      ['5. Prueba los bordes', 'Empates, NULL, duplicados por el JOIN, divisiones entre cero, fechas en los límites.'],
      ['6. Habla en voz alta', 'Explica lo que haces y por qué. Si te atascas, di lo que estás intentando: el entrevistador puede ayudarte.'],
      ['7. Revisa y mejora', 'Al final, comenta qué optimizarías (índices, evitar SELECT *, filtros sargables).']
    ],
    patrones: [['Top N por grupo', 'ROW_NUMBER / RANK en una CTE + WHERE puesto <= N'], ['Segundo valor más alto', 'DENSE_RANK = 2, o MAX con subconsulta'], ['Duplicados', 'GROUP BY ... HAVING COUNT(*) > 1'], ['Los que no tienen', 'LEFT JOIN ... IS NULL o NOT EXISTS'], ['Acumulados', 'SUM(...) OVER (ORDER BY ...)'], ['Mes contra mes', 'LAG sobre una CTE mensual'], ['Días consecutivos', 'fecha − ROW_NUMBER() forma "islas"'], ['Retención', 'Fecha del primer evento por cliente + JOIN con eventos posteriores'], ['Pivot', 'SUM(CASE WHEN ...) por columna'], ['Mediana', 'ROW_NUMBER y COUNT para tomar la fila del medio']],
    tip: 'Practica los retos del bloque Entrevista con el cronómetro activado: así entrenas también el manejo del tiempo.'
  };
  L.teoria = {
    titulo: 'Preguntas teóricas frecuentes en entrevistas',
    facil: ['Respuestas cortas y claras para las preguntas que más se repiten. Apréndelas con tus palabras, no de memoria.'],
    qa: [
      ['¿Diferencia entre WHERE y HAVING?', 'WHERE filtra filas antes de agrupar; HAVING filtra grupos después de agrupar y puede usar SUM, COUNT, etc.'],
      ['¿Tipos de JOIN?', 'INNER (solo coincidencias), LEFT (todo lo de la izquierda), RIGHT (todo lo de la derecha), FULL OUTER (todo de ambas) y CROSS (todas las combinaciones).'],
      ['¿UNION vs UNION ALL?', 'UNION elimina duplicados y es más lento; UNION ALL los conserva.'],
      ['¿ROW_NUMBER vs RANK vs DENSE_RANK?', 'Ante empates: ROW_NUMBER no repite números; RANK repite y salta; DENSE_RANK repite sin saltar.'],
      ['¿Qué es un índice?', 'Una estructura que acelera las búsquedas, como el índice de un libro. Acelera lecturas y hace un poco más lentas las escrituras.'],
      ['¿Llave primaria vs foránea?', 'La primaria identifica cada fila sin repetirse; la foránea apunta a la primaria de otra tabla y mantiene la relación.'],
      ['¿Qué es normalizar?', 'Organizar las tablas para no repetir datos (cada dato en un solo lugar). En analítica a veces se desnormaliza a propósito para consultar más rápido.'],
      ['¿OLTP vs OLAP?', 'OLTP son sistemas transaccionales (muchas escrituras pequeñas: ventas, citas). OLAP son sistemas analíticos (lecturas grandes: reportes, tendencias).'],
      ['¿Modelo estrella?', 'Una tabla de hechos en el centro (ventas, con medidas numéricas) rodeada de dimensiones (cliente, producto, fecha) que la describen.'],
      ['¿ETL vs ELT?', 'En ETL se transforma antes de cargar. En ELT se carga crudo y se transforma dentro del data warehouse o lakehouse, que es lo común hoy.'],
      ['¿Qué es la idempotencia?', 'Que un proceso pueda ejecutarse varias veces y deje el mismo resultado, sin duplicados.'],
      ['¿SCD tipo 1 vs tipo 2?', 'El tipo 1 sobrescribe el valor; el tipo 2 guarda una fila nueva por cada cambio con fechas de vigencia.'],
      ['¿Qué es una CTE y para qué sirve?', 'Una consulta con nombre dentro de otra (WITH). Hace que las consultas largas se lean por pasos y permite recursión.'],
      ['¿Qué es una transacción y ACID?', 'Un conjunto de operaciones de todo o nada. ACID: Atomicidad, Consistencia, Aislamiento y Durabilidad.'],
      ['¿DELETE vs TRUNCATE vs DROP?', 'DELETE borra filas (se puede filtrar), TRUNCATE vacía la tabla completa rápido y DROP elimina la tabla entera.']
    ],
    tip: 'Cuando respondas, da la definición corta y un ejemplo de tu experiencia o de tus proyectos. Eso convence más que una definición de libro.'
  };
  L.entrevista = {
    titulo: 'Retos clásicos de entrevista',
    facil: ['Estos son los problemas que más se repiten en pruebas técnicas de Data Analyst y Data Engineer. Resuélvelos sin pista primero, con el cronómetro activado, y después compara con la solución.'],
    sintaxis: '-- Islas de días consecutivos\nWITH d AS (SELECT DISTINCT fecha FROM eventos),\nr AS (SELECT fecha, julianday(fecha) - ROW_NUMBER() OVER (ORDER BY fecha) AS grupo FROM d)\nSELECT MIN(fecha) AS inicio, MAX(fecha) AS fin, COUNT(*) AS dias\nFROM r GROUP BY grupo;',
    partes: [['Gaps and islands', 'Si restas a cada fecha su número de fila, las fechas consecutivas quedan con el mismo valor: esa es la "isla".'], ['Mediana', 'Ordena con ROW_NUMBER, cuenta las filas y toma la del medio (o el promedio de las dos del medio).']],
    ejemplos: [
      { t: 'El segundo salario más alto (sin repetir)', db: 'rrhh', sql: 'SELECT MAX(salario) AS segundo\nFROM empleados\nWHERE salario < (SELECT MAX(salario) FROM empleados);' }
    ],
    errores: [['Resolver todo en una sola consulta gigante.', 'Divide con CTE: es más fácil de explicar y de corregir.']],
    tip: 'Activa el cronómetro en los retos: la mayoría de pruebas dan entre 15 y 45 minutos para 2 a 4 problemas.'
  };

  LAB.lessons = L;
  LAB.path = [
    { b: 0, t: 'Empieza aquí', items: ['intro'] },
    { b: 1, t: 'Fundamentos', items: ['sel', 'ops', 'agg', 'grp', 'null'] },
    { b: 2, t: 'Intermedio', items: ['join', 'case', 'fecha', 'texto', 'sub', 'exists', 'set', 'cte'] },
    { b: 3, t: 'Análisis avanzado', items: ['rank', 'anal', 'frame', 'pivot', 'recur'] },
    { b: 4, t: 'Data Engineering', items: ['dml', 'ddl', 'upsert', 'trigger', 'perf', 'quality', 'depat'] },
    { b: 5, t: 'Entrevista técnica', items: ['metodo', 'entrevista', 'teoria'] }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
