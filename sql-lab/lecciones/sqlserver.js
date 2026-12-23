/* ============================================================
   lecciones/sqlserver.js
   Bloque "SQL Server en la práctica". Cada lección empieza por el
   "porque": qué problema resuelve y para qué se usa, antes del código.
   Los ejemplos con tsql: true los ejecuta motor/tsql.js.
   ============================================================ */
(function (root) {
  'use strict';
  const LAB = root.LAB, L = LAB.lessons;
  const nota = 'Solo de referencia: en este bloque el editor usa T-SQL. Conocer las otras formas te ayuda cuando cambias de empresa o de motor.';

  L.ssms = {
    titulo: 'SQL Server y SSMS: conocer una base nueva',
    porque: ['Llegas a un trabajo nuevo y te dan acceso a una base con 300 tablas. Nadie tiene un documento actualizado. Lo primero no es escribir consultas complicadas: es saber <b>qué hay, dónde está y cómo se llama</b>.', 'Para eso sirve esta lección: aprenderás a leer el mapa de cualquier base de SQL Server, con el mouse y con código.'],
    facil: ['<b>SQL</b> es el idioma. <b>SQL Server</b> es el programa de Microsoft que guarda las tablas y entiende ese idioma. <b>SSMS</b>, SQL Server Management Studio, es la ventana donde escribes. Piensa en un almacén: SQL Server es el almacén con su encargado, y SSMS es el mostrador donde pides.',
      'Al abrir SSMS eliges un <b>servidor</b> y entras. A la izquierda está el <b>Explorador de objetos</b>: un árbol con Bases de datos, y dentro de cada una sus Tablas, Vistas, Programación y Seguridad. Con <b>Nueva consulta</b> se abre el editor y con F5 se ejecuta.',
      'Lo que ves en ese árbol también se puede consultar con SQL. SQL Server guarda la lista de sus propias tablas y columnas en el <b>catálogo</b>, que se lee con <b>INFORMATION_SCHEMA</b> o con las vistas <b>sys</b>. Es la forma rápida de buscar una columna entre cientos de tablas.',
      '<b>dbo</b> es el esquema por defecto: una carpeta dentro de la base. Por eso verás dbo.ventas en lugar de solo ventas.'],
    sintaxis: "-- ¿Qué tablas hay?\nSELECT TABLE_NAME, TABLE_TYPE\nFROM INFORMATION_SCHEMA.TABLES;\n\n-- ¿Qué columnas tiene una tabla?\nSELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE\nFROM INFORMATION_SCHEMA.COLUMNS\nWHERE TABLE_NAME = 'ventas'\nORDER BY ORDINAL_POSITION;\n\n-- Un vistazo a los datos\nSELECT TOP 10 * FROM dbo.ventas;",
    pasos: [['Instala el motor. ', 'Express es gratis y suficiente para aprender. Developer también es gratis y trae todas las funciones, pero no se permite usarla en producción.'], ['Instala SSMS. ', 'Es una descarga aparte, gratis y solo para Windows. En Mac o Linux puedes usar Visual Studio Code con la extensión MSSQL.'], ['Conéctate. ', 'En tu computadora el servidor suele llamarse localhost o .\\SQLEXPRESS. Elige Autenticación de Windows.'], ['Explora. ', 'Abre Bases de datos, luego la tuya, luego Tablas. Clic derecho sobre una tabla para ver sus primeras filas o su diseño.'], ['Confirma dónde estás. ', 'La lista desplegable de arriba dice en qué base se ejecutará tu consulta. Muchos errores vienen de tener ahí master.']],
    partes: [['INFORMATION_SCHEMA.TABLES', 'Una fila por tabla o vista.'], ['INFORMATION_SCHEMA.COLUMNS', 'Una fila por columna, con su tipo, su largo y si acepta NULL.'], ['sys.tables, sys.procedures', 'El catálogo propio de SQL Server, con más detalle.'], ["EXEC sp_help 'ventas'", 'Resumen de una tabla en una sola instrucción.'], ['USE nombre', 'Cambia la base en la que trabajas.'], ['GO', 'Separa el script en lotes. No es SQL: lo entiende SSMS.']],
    ejemplos: [
      { t: 'El mapa de la base', db: 'super', sql: 'SELECT TABLE_NAME, TABLE_TYPE\nFROM INFORMATION_SCHEMA.TABLES\nORDER BY TABLE_NAME;' },
      { t: 'La ficha de una tabla con sp_help', db: 'banco', sql: "EXEC sp_help 'prestamos';" },
      { t: 'Buscar una columna en toda la base', db: 'rrhh', sql: "SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE\nFROM INFORMATION_SCHEMA.COLUMNS\nWHERE COLUMN_NAME LIKE '%salario%'\nORDER BY TABLE_NAME;" }
    ],
    equiv: [['PostgreSQL', "SELECT table_name\nFROM information_schema.tables\nWHERE table_schema = 'public';"], ['Databricks', 'SHOW TABLES IN mi_catalogo.mi_esquema;\nDESCRIBE TABLE ventas;'], ['SQLite', "SELECT name FROM sqlite_master WHERE type = 'table';\nPRAGMA table_info('ventas');"]],
    errores: [['Ejecutar todo el archivo cuando solo querías una consulta.', 'En SSMS, selecciona el texto que quieres correr y presiona F5: ejecuta solo lo seleccionado.'], ['Recibir "nombre de objeto no válido" con una tabla que sí existe.', 'Casi siempre estás en la base equivocada. Revisa la lista desplegable o escribe USE tu_base.'], ['Hacer SELECT * en una tabla de millones de filas para conocerla.', 'Usa SELECT TOP 10 *.']],
    tip: 'En una prueba con SQL Server, dedica el primer minuto a INFORMATION_SCHEMA.COLUMNS. Te da el modelo completo sin abrir tabla por tabla y demuestra que sabes moverte en una base desconocida.'
  };

  L.tsql = {
    titulo: 'T-SQL: el dialecto de SQL Server',
    porque: ['Copias una consulta de internet que funciona perfecto, la pegas en SQL Server y da error. No está mal escrita: está escrita en <b>otro dialecto</b>.', 'El 90% del SQL es igual en todos los motores. Esta lección se concentra en el 10% que cambia y que aparece todos los días: limitar filas, trabajar con fechas, unir textos y convertir tipos.'],
    facil: ['El español de Santiago y el de Madrid se entienden, aunque cambien algunas palabras. Con SQL pasa igual. El dialecto de SQL Server se llama <b>T-SQL</b>, de Transact-SQL.',
      'Las primeras filas se piden con <b>TOP</b>, pegado al SELECT, en lugar de LIMIT al final. La fecha de hoy es <b>GETDATE()</b>. Los días entre dos fechas los da <b>DATEDIFF</b> y para sumar o restar tiempo está <b>DATEADD</b>.',
      'Los textos se unen con <b>+</b>. Cuidado: si uno de los dos es NULL, el resultado completo es NULL. <b>CONCAT</b> no tiene ese problema porque trata el NULL como texto vacío.',
      'La trampa más famosa es la <b>división entera</b>: 5 / 2 da 2, no 2.5, porque los dos números son enteros. Se arregla con 5 * 1.0 / 2.',
      'En este laboratorio GETDATE() siempre devuelve el 15 de diciembre de 2026. Así los retos tienen una sola respuesta correcta.'],
    sintaxis: "SELECT TOP 10\n       nombre + ' de ' + ciudad                AS etiqueta,\n       ISNULL(email, 'Sin correo')            AS correo,\n       DATEDIFF(day, fecha_registro, GETDATE()) AS dias,\n       LEN(nombre)                            AS letras\nFROM clientes\nORDER BY fecha_registro;",
    partes: [['TOP 10', 'Las primeras 10 filas según el ORDER BY. En otros motores: LIMIT 10.'], ['GETDATE()', 'Fecha y hora de hoy. CAST(GETDATE() AS DATE) deja solo la fecha.'], ['DATEDIFF(unidad, a, b)', 'Cuántos límites de esa unidad hay entre a y b. Va primero la fecha vieja.'], ['DATEADD(unidad, n, fecha)', 'Suma n unidades. Con n negativo, resta.'], ['ISNULL(x, y)', 'Si x es NULL usa y. COALESCE hace lo mismo y acepta más de dos valores.'], ['LEN, CHARINDEX, SUBSTRING', 'Largo de un texto, posición de algo dentro de él y cortar un pedazo.'], ['CAST y TRY_CAST', 'Convierten el tipo. Si no se puede, CAST da error y TRY_CAST da NULL.'], ['OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY', 'Paginación: salta 20 filas y trae 10. Necesita ORDER BY.']],
    ejemplos: [
      { t: 'TOP y fechas: los clientes más antiguos', db: 'super', sql: 'SELECT TOP 5 nombre, fecha_registro,\n       DATEDIFF(day, fecha_registro, GETDATE()) AS dias_con_nosotros\nFROM clientes\nORDER BY fecha_registro, id;' },
      { t: 'La trampa de la división entera', db: 'super', sql: 'SELECT 5 / 2         AS entera,\n       5 * 1.0 / 2   AS con_decimales,\n       CAST(5 AS DECIMAL(10,2)) / 2 AS con_cast;' },
      { t: 'El signo + con NULL contra CONCAT', db: 'super', sql: "SELECT TOP 5 nombre,\n       nombre + ' / ' + email       AS con_mas,\n       CONCAT(nombre, ' / ', email) AS con_concat\nFROM clientes\nORDER BY id;" },
      { t: 'CAST falla, TRY_CAST avisa con NULL', db: 'super', sql: "SELECT TRY_CAST('250' AS INT)  AS numero_valido,\n       TRY_CAST('N/D' AS INT)  AS numero_invalido;" }
    ],
    equiv: [['PostgreSQL', "SELECT nombre || ' de ' || ciudad,\n       COALESCE(email, 'Sin correo'),\n       CURRENT_DATE - fecha_registro AS dias,\n       LENGTH(nombre)\nFROM clientes\nORDER BY fecha_registro\nLIMIT 10;"], ['Databricks', "SELECT nombre || ' de ' || ciudad,\n       COALESCE(email, 'Sin correo'),\n       datediff(current_date(), fecha_registro) AS dias,\n       length(nombre)\nFROM clientes\nORDER BY fecha_registro\nLIMIT 10;"], ['SQLite', "SELECT nombre || ' de ' || ciudad,\n       COALESCE(email, 'Sin correo'),\n       julianday('now') - julianday(fecha_registro) AS dias,\n       LENGTH(nombre)\nFROM clientes\nORDER BY fecha_registro\nLIMIT 10;"]],
    errores: [['Escribir LIMIT 5 al final.', 'En SQL Server es SELECT TOP 5.'], ['Calcular un porcentaje con SUM(...) / COUNT(*) y obtener siempre 0.', 'Multiplica por 100.0 antes de dividir. El .0 obliga a usar decimales.'], ['Usar TOP sin ORDER BY.', 'Devuelve 10 filas cualquiera. El orden no está garantizado.'], ['Contar años con DATEDIFF(year, nacimiento, GETDATE()).', 'Cuenta cambios de año, no años cumplidos: del 31 de diciembre al 1 de enero da 1.']],
    tip: 'Si te preguntan la diferencia entre ISNULL y COALESCE: ISNULL es de SQL Server y acepta dos valores; COALESCE es estándar y acepta varios. Si tu código podría pasar a otro motor, usa COALESCE.'
  };

  L.tablasms = {
    titulo: 'Crear y alterar tablas en SQL Server',
    porque: ['Los datos malos casi nunca se corrigen después: se propagan a cada reporte. La forma más barata de evitarlos es que <b>la tabla misma los rechace</b> al entrar.', 'Además, las tablas cambian. El negocio pide una columna nueva o un campo que ahora es obligatorio, y hay que hacerlo sobre una tabla que ya tiene datos y gente usándola.'],
    facil: ['Crear una tabla es diseñar un formulario. Decides qué casillas tiene, qué se puede escribir en cada una y cuáles son obligatorias.',
      '<b>IDENTITY</b> es el numerador automático, como los tickets de turno en un banco: tú no escribes el número, la máquina lo da. <b>DEFAULT</b> llena la casilla si la dejas vacía. <b>CHECK</b> revisa una regla, por ejemplo que el precio sea mayor que cero.',
      'La <b>llave foránea</b> impide registros huérfanos: no puedes guardar una venta de un cliente que no existe.',
      'Con <b>ALTER TABLE</b> cambias una tabla que ya existe sin perder sus datos. Antes de volver obligatoria una columna, llena primero sus NULL. Si no, SQL Server rechaza el cambio.'],
    sintaxis: "CREATE TABLE empleados_nuevos (\n  id      INT IDENTITY(1,1) PRIMARY KEY,\n  nombre  NVARCHAR(100) NOT NULL,\n  salario DECIMAL(10,2) CHECK (salario > 0),\n  depto_id INT REFERENCES departamentos(id),\n  alta    DATE DEFAULT GETDATE()\n);\n\nALTER TABLE empleados_nuevos ADD telefono NVARCHAR(20);\nALTER TABLE empleados_nuevos ALTER COLUMN telefono NVARCHAR(30);\nALTER TABLE empleados_nuevos DROP COLUMN telefono;\nALTER TABLE empleados_nuevos ADD CONSTRAINT ck_nombre CHECK (LEN(nombre) > 1);",
    partes: [['IDENTITY(1,1)', 'Empieza en 1 y sube de 1 en 1. No se escribe en el INSERT.'], ['NVARCHAR(100)', 'Texto de hasta 100 caracteres con tildes, eñes y cualquier alfabeto. VARCHAR ocupa menos, pero depende del idioma configurado.'], ['DECIMAL(10,2)', '10 dígitos en total y 2 después del punto. Es el tipo correcto para dinero; FLOAT es aproximado.'], ['ADD', 'Agrega una columna. En SQL Server no lleva la palabra COLUMN.'], ['ALTER COLUMN', 'Cambia el tipo o si acepta NULL.'], ['CONSTRAINT nombre', 'Ponle nombre a tus reglas: el error dirá cuál se rompió y podrás borrarla fácil.'], ['DROP, TRUNCATE y DELETE', 'DROP elimina la tabla. TRUNCATE la vacía de golpe. DELETE borra filas y acepta WHERE.']],
    ejemplos: [
      { t: 'IDENTITY y DEFAULT trabajando', db: 'super', sql: "CREATE TABLE promociones (\n  id     INT IDENTITY(1,1) PRIMARY KEY,\n  nombre NVARCHAR(80) NOT NULL,\n  pct    DECIMAL(5,2) CHECK (pct BETWEEN 1 AND 50),\n  creada DATE DEFAULT GETDATE()\n);\n\nINSERT INTO promociones (nombre, pct)\nVALUES ('Navidad', 20), ('Fin de año', 35);\n\nSELECT * FROM promociones;" },
      { t: 'Agregar columnas a una tabla con datos', db: 'super', sql: 'ALTER TABLE tiendas\nADD telefono NVARCHAR(20),\n    abierta BIT NOT NULL DEFAULT 1;\n\nSELECT TOP 5 nombre, telefono, abierta\nFROM tiendas;' },
      { t: 'Una regla que protege la tabla (da error a propósito)', db: 'super', falla: true, sql: "ALTER TABLE productos\nADD CONSTRAINT ck_precio CHECK (precio > 0);\n\nINSERT INTO productos (id, nombre, precio)\nVALUES (9001, 'Producto mal digitado', -50);" }
    ],
    equiv: [['PostgreSQL', 'CREATE TABLE promociones (\n  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  nombre VARCHAR(80) NOT NULL\n);\nALTER TABLE promociones ADD COLUMN pct NUMERIC(5,2);\nALTER TABLE promociones ALTER COLUMN nombre TYPE VARCHAR(120);'], ['Databricks', 'CREATE TABLE promociones (\n  id BIGINT GENERATED ALWAYS AS IDENTITY,\n  nombre STRING NOT NULL\n);\nALTER TABLE promociones ADD COLUMNS (pct DECIMAL(5,2));']],
    errores: [['ALTER TABLE clientes ADD COLUMN telefono ...', 'En SQL Server es ADD telefono, sin COLUMN.'], ['Volver NOT NULL una columna que tiene NULL.', 'Primero UPDATE para llenarlos, después ALTER COLUMN.'], ['Agregar una columna NOT NULL sin DEFAULT a una tabla con filas.', 'SQL Server no sabe qué poner en las filas viejas. Agrega un DEFAULT.'], ['Guardar dinero en FLOAT.', 'Aparecen diferencias de centavos al sumar. Usa DECIMAL.']],
    tip: 'Antes de alterar una tabla en producción, di en voz alta tres cosas: quién la usa, cuántas filas tiene y cómo lo reviertes. Esa respuesta vale más que recordar la sintaxis.'
  };

  L.fulljoin = {
    titulo: 'RIGHT, FULL y CROSS JOIN',
    porque: ['INNER JOIN solo te muestra lo que cuadra. Pero en el trabajo muchas preguntas son sobre <b>lo que no cuadra</b>: qué producto no se vende, qué pago no tiene factura, qué registro está en un sistema y falta en el otro.', 'Comparar dos fuentes se llama <b>conciliar</b> y es una tarea diaria en finanzas, inventario e ingeniería de datos. FULL JOIN es la herramienta hecha para eso.'],
    facil: ['Imagina dos listas de invitados, la tuya y la de tu hermana. <b>INNER JOIN</b> son los que están en las dos. <b>LEFT JOIN</b> es tu lista completa. <b>RIGHT JOIN</b> es la lista completa de ella. <b>FULL JOIN</b> es todo el mundo, y donde alguien falta en una lista aparece NULL.',
      'RIGHT JOIN es un LEFT JOIN al revés. Casi todos los equipos prefieren LEFT porque se lee en orden, pero tienes que saber leer RIGHT cuando lo encuentres.',
      '<b>CROSS JOIN</b> es distinto: combina todo con todo. Con 3 camisas y 4 pantalones salen 12 conjuntos. Sirve para armar calendarios y plantillas donde cada combinación debe existir aunque no tenga datos.'],
    sintaxis: "-- Conciliar dos fuentes\nSELECT COALESCE(a.id, b.id) AS id,\n       CASE WHEN b.id IS NULL THEN 'Solo en A'\n            WHEN a.id IS NULL THEN 'Solo en B'\n            ELSE 'En ambas' END AS situacion\nFROM fuente_a a\nFULL JOIN fuente_b b ON b.id = a.id;\n\n-- Todas las combinaciones\nSELECT t.nombre, c.nombre\nFROM tiendas t\nCROSS JOIN categorias c;",
    partes: [['RIGHT JOIN', 'Conserva todas las filas de la tabla de la derecha, la que va después de JOIN.'], ['FULL JOIN', 'Conserva todas las filas de los dos lados. También se escribe FULL OUTER JOIN.'], ['CROSS JOIN', 'Todas las combinaciones. No lleva ON.'], ['COALESCE(a.id, b.id)', 'En un FULL JOIN la llave puede faltar de cualquier lado: toma la que exista.'], ['WHERE a.id IS NULL OR b.id IS NULL', 'Deja solo las diferencias.']],
    ejemplos: [
      { t: 'RIGHT JOIN: productos sin ventas', db: 'ecom', sql: 'SELECT p.id, p.nombre, COUNT(i.pedido_id) AS veces_vendido\nFROM pedido_items i\nRIGHT JOIN productos p ON p.id = i.producto_id\nGROUP BY p.id, p.nombre\nORDER BY veces_vendido, p.id;' },
      { t: 'FULL JOIN: productos de dos tiendas, lado a lado', db: 'super', sql: 'SELECT a.producto_id AS en_tienda_1, b.producto_id AS en_tienda_2\nFROM (SELECT producto_id FROM inventario WHERE tienda_id = 1) a\nFULL JOIN (SELECT producto_id FROM inventario WHERE tienda_id = 2) b\n       ON b.producto_id = a.producto_id\nORDER BY COALESCE(a.producto_id, b.producto_id);' },
      { t: 'CROSS JOIN: cuántas combinaciones salen', db: 'super', sql: 'SELECT (SELECT COUNT(*) FROM tiendas)    AS tiendas,\n       (SELECT COUNT(*) FROM categorias) AS categorias,\n       COUNT(*)                          AS combinaciones\nFROM tiendas\nCROSS JOIN categorias;' }
    ],
    equiv: [['MySQL', '-- MySQL no tiene FULL JOIN: se arma con LEFT + RIGHT\nSELECT a.id, b.id FROM a LEFT JOIN b ON b.id = a.id\nUNION\nSELECT a.id, b.id FROM a RIGHT JOIN b ON b.id = a.id;'], ['PostgreSQL', 'SELECT COALESCE(a.id, b.id)\nFROM a\nFULL JOIN b ON b.id = a.id;'], ['Databricks', 'SELECT COALESCE(a.id, b.id)\nFROM a\nFULL OUTER JOIN b ON b.id = a.id;\n-- También existe LEFT ANTI JOIN: lo que está en a y no en b']],
    errores: [['Filtrar la tabla que puede quedar NULL en el WHERE.', 'WHERE e.salario > 100000 elimina las filas sin pareja y el RIGHT JOIN se vuelve INNER. Pon esa condición en el ON.'], ['Conciliar sin quitar duplicados antes.', 'Un id repetido en un lado multiplica filas. Usa DISTINCT o agrupa primero.'], ['CROSS JOIN entre dos tablas grandes.', 'Un millón por un millón es un billón de filas. Úsalo solo con tablas pequeñas.']],
    tip: 'Si te piden comparar un archivo contra una tabla, responde: quito duplicados, hago FULL JOIN por la llave y clasifico cada fila en ambos, solo origen o solo destino. Es la respuesta que espera quien ha hecho conciliaciones.'
  };

  L.procs = {
    titulo: 'Vistas y procedimientos almacenados',
    porque: ['Tienes una consulta de 40 líneas que diez personas copian en sus reportes. Un día cambia la regla del negocio y hay que corregir diez copias. Siempre se olvida una, y dos reportes dejan de cuadrar.', 'Una <b>vista</b> guarda la consulta en un solo lugar. Un <b>procedimiento almacenado</b> guarda un proceso completo con sus validaciones. Se corrige una vez y todos usan la versión buena.'],
    facil: ['Una vista es una consulta con nombre. Se usa como si fuera una tabla, pero no guarda datos: se calcula cada vez.',
      'Un procedimiento es una receta. Le das los ingredientes, que son los <b>parámetros</b>, y ejecuta todos los pasos: revisar, actualizar, insertar y devolver un resultado. Se llama con <b>EXEC</b>.',
      'La diferencia práctica: a una vista le haces SELECT y puedes unirla con otras tablas. Un procedimiento se ejecuta y sí puede cambiar datos.',
      'Un buen procedimiento <b>valida antes de tocar algo</b>. Si el dato está mal, lanza un error con <b>THROW</b> y no hace nada más. Con <b>TRY y CATCH</b> decides qué pasa cuando algo falla.'],
    sintaxis: "CREATE VIEW v_resumen AS\nSELECT depto_id, COUNT(*) AS empleados\nFROM empleados\nGROUP BY depto_id;\nGO\n\nCREATE OR ALTER PROCEDURE usp_buscar_empleados\n  @depto_id   INT,\n  @salario_min DECIMAL(10,2) = 0\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  IF @salario_min < 0\n    THROW 50001, 'El salario no puede ser negativo.', 1;\n\n  SELECT nombre, salario\n  FROM empleados\n  WHERE depto_id = @depto_id AND salario >= @salario_min;\nEND;\nGO\n\nEXEC usp_buscar_empleados @depto_id = 1, @salario_min = 90000;",
    partes: [['GO', 'Cierra un lote. CREATE VIEW y CREATE PROCEDURE deben ir primeros en el suyo.'], ['@parametro', 'Un dato que recibe el procedimiento. Lleva tipo y puede tener un valor por defecto.'], ['SET NOCOUNT ON', 'Apaga el mensaje de filas afectadas. Es una buena costumbre.'], ['THROW 50001, mensaje, 1', 'Detiene todo y devuelve un error propio. El número empieza en 50000.'], ['EXEC', 'Ejecuta el procedimiento. Escribir @nombre = valor evita confundir el orden.'], ['CREATE OR ALTER', 'Lo crea o lo reemplaza si ya existe.'], ['usp_', 'Prefijo común para tus procedimientos. Evita sp_, que es del sistema.']],
    ejemplos: [
      { t: 'Una vista y su uso', db: 'rrhh', sql: 'CREATE OR ALTER VIEW v_nomina AS\nSELECT d.nombre AS departamento, COUNT(*) AS empleados, SUM(e.salario) AS nomina\nFROM empleados e\nJOIN departamentos d ON d.id = e.depto_id\nGROUP BY d.nombre;\nGO\n\nSELECT TOP 3 *\nFROM v_nomina\nORDER BY nomina DESC;' },
      { t: 'Un procedimiento con parámetro opcional', db: 'rrhh', sql: 'CREATE OR ALTER PROCEDURE usp_buscar_empleados\n  @depto_id    INT,\n  @salario_min DECIMAL(10,2) = 0\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  SELECT nombre, puesto, salario\n  FROM empleados\n  WHERE depto_id = @depto_id AND salario >= @salario_min\n  ORDER BY salario DESC;\nEND;\nGO\n\nEXEC usp_buscar_empleados @depto_id = 6, @salario_min = 80000;' },
      { t: 'Atrapar un error con TRY y CATCH', db: 'rrhh', sql: "CREATE OR ALTER PROCEDURE usp_validar @monto INT\nAS\nBEGIN\n  IF @monto <= 0\n    THROW 50001, 'El monto debe ser mayor que cero.', 1;\n  SELECT 'Monto aceptado' AS resultado;\nEND;\nGO\n\nBEGIN TRY\n  EXEC usp_validar @monto = -5;\nEND TRY\nBEGIN CATCH\n  SELECT ERROR_MESSAGE() AS que_paso;\nEND CATCH;" }
    ],
    equiv: [['PostgreSQL', 'CREATE FUNCTION buscar_empleados(p_depto INT)\nRETURNS TABLE (nombre TEXT, salario NUMERIC)\nLANGUAGE sql AS $$\n  SELECT nombre, salario FROM empleados WHERE depto_id = p_depto;\n$$;\n\nSELECT * FROM buscar_empleados(1);'], ['Snowflake', 'CREATE PROCEDURE buscar_empleados(p_depto INT)\nRETURNS TABLE()\nLANGUAGE SQL AS\nBEGIN\n  LET r RESULTSET := (SELECT nombre, salario FROM empleados WHERE depto_id = :p_depto);\n  RETURN TABLE(r);\nEND;\n\nCALL buscar_empleados(1);']],
    errores: [['Escribir CREATE PROCEDURE y su EXEC en el mismo lote.', 'Sin GO en medio, el EXEC queda guardado dentro del procedimiento.'], ['Validar después del UPDATE.', 'El daño ya está hecho. Valida al principio.'], ['Dejar un valor fijo dentro del procedimiento.', 'Si escribes WHERE depto_id = 1, el parámetro no sirve de nada.'], ['Vistas encima de vistas encima de vistas.', 'Se vuelven lentas y nadie sabe de dónde sale el dato. Uno o dos niveles bastan.']],
    tip: 'Pregunta clásica: vista o procedimiento. Vista cuando necesitas leer datos y combinarlos con otras tablas. Procedimiento cuando hay pasos, validaciones o cambios en los datos.'
  };

  L.seguridad = {
    titulo: 'Usuarios, roles y permisos',
    porque: ['Un practicante ejecuta un DELETE sin WHERE. Un consultor descarga los salarios de toda la empresa. En los dos casos la pregunta es la misma: <b>¿por qué podía hacerlo?</b>', 'Los permisos existen para que cada persona pueda hacer su trabajo y nada más. Se llama <b>mínimo privilegio</b> y te lo van a preguntar en cualquier entrevista donde se manejen datos sensibles.'],
    facil: ['Piensa en un edificio de oficinas. El <b>login</b> es el carnet que te deja pasar por la puerta de la calle, que es el servidor. El <b>usuario</b> es la llave de una oficina, que es una base de datos. Los <b>permisos</b> dicen qué gavetas puedes abrir dentro.',
      'Por eso tener login no basta. Sin usuario no entras a la base, y sin permisos entras pero no ves nada.',
      '<b>GRANT</b> da un permiso, <b>DENY</b> lo prohíbe y <b>REVOKE</b> retira lo que habías dado o prohibido. Si alguien recibe un GRANT por un lado y un DENY por otro, <b>gana el DENY</b>.',
      'Dar permisos persona por persona se vuelve inmanejable. Mejor creas un <b>rol</b>, le das los permisos al rol y agregas a las personas. Cuando alguien cambia de puesto, solo cambias su rol.',
      'Aquí puedes probarlo de verdad: <b>EXECUTE AS USER</b> te convierte en ese usuario y REVERT te devuelve a administrador.'],
    sintaxis: "CREATE LOGIN ana WITH PASSWORD = 'Segura#2026';  -- entra al servidor\nCREATE USER ana FOR LOGIN ana;                 -- entra a la base\n\nCREATE ROLE rol_analistas;\nGRANT SELECT ON prestamos TO rol_analistas;\nALTER ROLE rol_analistas ADD MEMBER ana;\n\nDENY SELECT ON clientes_banco TO ana;          -- prohibido, aunque un rol lo permita\nREVOKE SELECT ON clientes_banco FROM ana;      -- retira la prohibición\n\nEXECUTE AS USER = 'ana';                       -- probar como ella\nSELECT COUNT(*) FROM prestamos;\nREVERT;",
    partes: [['LOGIN', 'Identidad en el servidor. Se crea una vez por persona o por aplicación.'], ['USER', 'Identidad dentro de una base. Se asocia a un login.'], ['ROLE', 'Grupo de usuarios que comparte permisos.'], ['GRANT ... TO', 'Concede: SELECT, INSERT, UPDATE, DELETE o EXECUTE.'], ['DENY ... TO', 'Prohíbe. Gana sobre cualquier GRANT.'], ['REVOKE ... FROM', 'Retira un GRANT o un DENY anterior. No es una prohibición.'], ['db_datareader, db_datawriter', 'Roles que ya vienen hechos: leer todo y escribir en todo.'], ['db_owner', 'Control total de la base. No se lo des a una aplicación ni a un analista.']],
    ejemplos: [
      { t: 'Un usuario nuevo no puede leer nada (da error a propósito)', db: 'banco', falla: true, sql: "CREATE USER ana WITHOUT LOGIN;\n\nEXECUTE AS USER = 'ana';\nSELECT COUNT(*) FROM prestamos;" },
      { t: 'Ahora con permiso', db: 'banco', sql: "DROP USER IF EXISTS luis;\nCREATE USER luis WITHOUT LOGIN;\nGRANT SELECT ON prestamos TO luis;\n\nEXECUTE AS USER = 'luis';\nSELECT COUNT(*) AS prestamos_que_ve_luis FROM prestamos;\nREVERT;" },
      { t: 'DENY le gana al rol (da error a propósito)', db: 'banco', falla: true, sql: "CREATE USER eva WITHOUT LOGIN;\nALTER ROLE db_datareader ADD MEMBER eva;\nDENY SELECT ON clientes_banco TO eva;\n\nEXECUTE AS USER = 'eva';\nSELECT COUNT(*) FROM prestamos;       -- puede\nSELECT COUNT(*) FROM clientes_banco;  -- no puede" }
    ],
    equiv: [['PostgreSQL', "-- En PostgreSQL usuario y rol son lo mismo\nCREATE ROLE rol_analistas;\nCREATE USER ana WITH PASSWORD '...';\nGRANT SELECT ON prestamos TO rol_analistas;\nGRANT rol_analistas TO ana;\n-- No existe DENY"], ['Databricks', '-- Unity Catalog\nGRANT USE CATALOG ON CATALOG banco TO `analistas`;\nGRANT USE SCHEMA ON SCHEMA banco.gold TO `analistas`;\nGRANT SELECT ON TABLE banco.gold.prestamos TO `analistas`;'], ['Snowflake', 'CREATE ROLE rol_analistas;\nGRANT USAGE ON DATABASE banco TO ROLE rol_analistas;\nGRANT USAGE ON SCHEMA banco.gold TO ROLE rol_analistas;\nGRANT SELECT ON TABLE banco.gold.prestamos TO ROLE rol_analistas;\nGRANT ROLE rol_analistas TO USER ana;']],
    errores: [['Crear el login y pensar que ya puede consultar.', 'Falta el usuario en la base y falta el GRANT.'], ['Usar REVOKE para prohibir algo que viene de un rol.', 'REVOKE solo quita lo que diste directamente. Para prohibir usa DENY.'], ['Hacer db_owner a todo el mundo para que no moleste.', 'Un error de una persona puede borrar la base completa.'], ['Dar acceso a la tabla cuando solo necesitan tres columnas.', 'Crea una vista con esas columnas y da permiso solo a la vista.']],
    tip: 'Cuando te pregunten cómo darías acceso a un analista nuevo, contesta en orden: login, usuario, rol con permisos de lectura, y una vista si hay datos sensibles. Termina diciendo que lo probarías con EXECUTE AS USER.'
  };

  ['ssms', 'tsql', 'tablasms', 'fulljoin', 'procs', 'seguridad'].forEach(k => { L[k].equivNota = nota; L[k].ejemplos.forEach(e => { e.tsql = true; }); });

  /* Va después de Data Engineering y antes del bloque senior */
  const i = LAB.path.findIndex(p => p.t === 'Data Engineering senior');
  LAB.path.splice(i, 0, { b: 5, t: 'SQL Server en la práctica', items: ['ssms', 'tsql', 'tablasms', 'fulljoin', 'procs', 'seguridad'] });
  LAB.path.forEach((p, n) => { p.b = n; });

  /* Glosario */
  Object.assign(LAB.glosario, {
    'sql server': 'Motor de base de datos de Microsoft: el programa que guarda las tablas y responde consultas.',
    'ssms': 'SQL Server Management Studio: la aplicación gratuita para conectarse a SQL Server y escribir consultas.',
    't-sql': 'Transact-SQL: el dialecto de SQL que usa SQL Server.',
    'information_schema': 'Vistas estándar que describen la propia base: sus tablas, columnas y tipos.',
    'dbo': 'Esquema por defecto en SQL Server. Significa database owner.',
    'identity': 'Propiedad que numera las filas automáticamente en SQL Server.',
    'check': 'Regla que debe cumplir un valor para poder guardarse.',
    'procedimiento almacenado': 'Conjunto de instrucciones SQL guardado en la base, que recibe parámetros y se ejecuta con EXEC.',
    'parámetros': 'Datos que recibe un procedimiento. En T-SQL empiezan con @.',
    'login': 'Identidad que permite entrar al servidor de SQL Server.',
    'rol': 'Grupo de usuarios que comparte los mismos permisos.',
    'grant': 'Concede un permiso.', 'deny': 'Prohíbe un permiso. Gana sobre cualquier GRANT.', 'revoke': 'Retira un GRANT o un DENY anterior.',
    'mínimo privilegio': 'Dar a cada persona solo los permisos que necesita para su trabajo.',
    'conciliar': 'Comparar dos fuentes para encontrar qué coincide y qué falta en cada una.',
    'división entera': 'Al dividir dos enteros, SQL Server descarta los decimales: 5 / 2 da 2.'
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
