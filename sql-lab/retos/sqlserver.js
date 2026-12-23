/* ============================================================
   retos/sqlserver.js
   Retos del bloque "SQL Server en la práctica". Se escriben en T-SQL
   y los ejecuta motor/tsql.js.
   plantilla: consulta con espacios ___ para completar.
   pruebas:   scripts que se corren sobre tu solución y la oficial.
   ============================================================ */
(function (root) {
  'use strict';
  const LAB = root.LAB;
  LAB.topics.push(
    ['ssms', 'SSMS y catálogo', 'Explorar una base de SQL Server con INFORMATION_SCHEMA y sys', 5],
    ['tsql', 'T-SQL: el dialecto', 'TOP, GETDATE, DATEDIFF, ISNULL, LEN y conversiones', 5],
    ['tablasms', 'Crear y alterar tablas', 'IDENTITY, ALTER TABLE, CHECK y llaves foráneas', 5],
    ['fulljoin', 'RIGHT, FULL y CROSS JOIN', 'Conservar lo que no tiene pareja y comparar dos fuentes', 5],
    ['procs', 'Vistas y procedimientos', 'CREATE VIEW, CREATE PROCEDURE, parámetros y errores', 5],
    ['seguridad', 'Usuarios y permisos', 'LOGIN, USER, ROLE, GRANT, DENY y REVOKE', 5]
  );
  const T = (id, topic, nivel, enunciado, pista, expected, mas) => Object.assign({ id, topic, nivel, enunciado, pista, expected, tsql: true, ordered: false }, mas);
  const C = (id, topic, nivel, enunciado, pista, solution, mas) => Object.assign({ id, topic, nivel, enunciado, pista, solution, tsql: true }, mas);

  const add = {
    banco: [
      T('sm-1', 'ssms', 'Básico', 'Completa la consulta: es tu primer día y quieres la lista de tablas del banco, sin vistas, en orden alfabético. Devuelve solo el nombre.',
        'El catálogo de tablas es INFORMATION_SCHEMA.TABLES. Las tablas normales tienen TABLE_TYPE igual a BASE TABLE.',
        "SELECT TABLE_NAME\nFROM INFORMATION_SCHEMA.TABLES\nWHERE TABLE_TYPE = 'BASE TABLE'\nORDER BY TABLE_NAME;",
        { ordered: true, plantilla: "SELECT ___\nFROM INFORMATION_SCHEMA.___\nWHERE TABLE_TYPE = '___'\nORDER BY TABLE_NAME;" }),
      T('sm-5', 'ssms', 'Intermedio', 'Caso real: te piden documentar la base del banco. Muestra cada tabla, cuántas columnas tiene y cuántas de ellas son de texto (tipo nvarchar). Ordena de la tabla con más columnas a la que tiene menos y, si empatan, por nombre.',
        'Agrupa INFORMATION_SCHEMA.COLUMNS por TABLE_NAME. Para contar solo las de texto usa SUM(CASE WHEN DATA_TYPE = \'nvarchar\' THEN 1 ELSE 0 END).',
        "SELECT TABLE_NAME,\n       COUNT(*) AS columnas,\n       SUM(CASE WHEN DATA_TYPE = 'nvarchar' THEN 1 ELSE 0 END) AS de_texto\nFROM INFORMATION_SCHEMA.COLUMNS\nGROUP BY TABLE_NAME\nORDER BY columnas DESC, TABLE_NAME;", { ordered: true }),
      T('tq-4', 'tsql', 'Intermedio', 'Por año de desembolso, muestra el año, cuántos préstamos se dieron y qué porcentaje está en Mora con 2 decimales. Ordena por año. Cuidado con la división entera.',
        'YEAR(fecha_desembolso) saca el año. Si divides INT entre INT, SQL Server bota los decimales: multiplica por 100.0 antes de dividir.',
        "SELECT YEAR(fecha_desembolso) AS anio,\n       COUNT(*) AS prestamos,\n       ROUND(SUM(CASE WHEN estado = 'Mora' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) AS pct_mora\nFROM prestamos\nGROUP BY YEAR(fecha_desembolso)\nORDER BY anio;", { ordered: true }),
      C('dt-5', 'tablasms', 'Avanzado', 'Caso real: el banco abrirá cuentas de ahorro. Crea dos tablas. cuentas: id con IDENTITY como llave primaria, cliente_id obligatorio que apunte a clientes_banco(id) y saldo DECIMAL(12,2) obligatorio con valor por defecto 0. movimientos: id con IDENTITY como llave primaria, cuenta_id obligatorio que apunte a cuentas(id), monto DECIMAL(12,2) obligatorio que no pueda ser 0, y fecha DATE con la fecha de hoy por defecto.',
        'Crea primero cuentas, porque movimientos depende de ella. La llave foránea va en la columna: REFERENCES cuentas(id). La regla del monto es CHECK (monto <> 0).',
        "CREATE TABLE cuentas (\n  id         INT IDENTITY(1,1) PRIMARY KEY,\n  cliente_id INT NOT NULL REFERENCES clientes_banco(id),\n  saldo      DECIMAL(12,2) NOT NULL DEFAULT 0\n);\n\nCREATE TABLE movimientos (\n  id        INT IDENTITY(1,1) PRIMARY KEY,\n  cuenta_id INT NOT NULL REFERENCES cuentas(id),\n  monto     DECIMAL(12,2) NOT NULL CHECK (monto <> 0),\n  fecha     DATE DEFAULT GETDATE()\n);",
        { pruebas: [
          ['INSERT INTO cuentas (cliente_id) VALUES (1);\nSELECT id, cliente_id, saldo FROM cuentas;', 'Una cuenta nueva con solo cliente_id debe recibir id 1 y saldo 0.'],
          ['INSERT INTO cuentas (cliente_id) VALUES (999999);', 'La tabla cuentas acepta un cliente que no existe: falta la llave foránea hacia clientes_banco.'],
          ['INSERT INTO cuentas (saldo) VALUES (5);', 'cliente_id debe ser obligatorio (NOT NULL).'],
          ['INSERT INTO movimientos (cuenta_id, monto) VALUES (1, 500);\nSELECT id, cuenta_id, monto, YEAR(fecha) FROM movimientos;', 'Un movimiento con cuenta_id y monto debe guardarse con id automático y la fecha de hoy.'],
          ['INSERT INTO movimientos (cuenta_id, monto) VALUES (1, 0);', 'La tabla acepta un movimiento de 0: falta la regla CHECK.'],
          ['INSERT INTO movimientos (cuenta_id, monto) VALUES (77, 10);', 'La tabla movimientos acepta una cuenta que no existe: falta su llave foránea.']],
          bien: 'Correcto. Intenté meter un cliente inexistente, un monto en 0 y una cuenta fantasma, y tus reglas los rechazaron.' }),
      C('pr-4', 'procs', 'Intermedio', 'Crea el procedimiento usp_registrar_pago con los parámetros @prestamo_id INT y @monto DECIMAL(12,2). Si el monto es 0 o negativo, debe lanzar un error con THROW y no guardar nada. Si es válido, inserta en pagos el préstamo, la fecha de hoy, el monto y 0 días de atraso.',
        "IF @monto <= 0 THROW 50001, 'mensaje', 1; y después el INSERT. Para la fecha usa CAST(GETDATE() AS DATE).",
        "CREATE PROCEDURE usp_registrar_pago\n  @prestamo_id INT,\n  @monto       DECIMAL(12,2)\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  IF @monto <= 0\n    THROW 50001, 'El monto debe ser mayor que cero.', 1;\n\n  INSERT INTO pagos (prestamo_id, fecha, monto, dias_atraso)\n  VALUES (@prestamo_id, CAST(GETDATE() AS DATE), @monto, 0);\nEND;",
        { pruebas: [
          ['EXEC usp_registrar_pago @prestamo_id = 1, @monto = 1500;\nSELECT TOP 1 prestamo_id, fecha, monto, dias_atraso FROM pagos ORDER BY id DESC;', 'Registré un pago de 1,500 al préstamo 1 y la fila no quedó como se esperaba.'],
          ['EXEC usp_registrar_pago @prestamo_id = 1, @monto = -20;', 'El procedimiento debe lanzar un error cuando el monto es negativo.'],
          ['EXEC usp_registrar_pago @prestamo_id = 1, @monto = 0;', 'El procedimiento debe lanzar un error cuando el monto es 0.'],
          ['SELECT COUNT(*) FROM pagos;', 'Se guardó un pago que debía rechazarse.']],
          bien: 'Correcto. Registré un pago válido y dos inválidos: guardó el primero y rechazó los otros dos.' }),
      C('sg-1', 'seguridad', 'Básico', 'Completa el script: entra una analista nueva al banco. Crea su login lucia, su usuario lucia dentro de la base y dale permiso para leer la tabla prestamos.',
        'Son tres puertas en orden: LOGIN para entrar al servidor, USER para entrar a la base y GRANT para leer la tabla.',
        "CREATE LOGIN lucia WITH PASSWORD = 'Entrada#2026';\nCREATE USER lucia FOR LOGIN lucia;\nGRANT SELECT ON prestamos TO lucia;",
        { plantilla: "CREATE ___ lucia WITH PASSWORD = 'Entrada#2026';\nCREATE ___ lucia FOR LOGIN lucia;\n___ SELECT ON prestamos TO lucia;",
          permisos: [['lucia', 'SELECT', 'prestamos'], ['lucia', 'SELECT', 'clientes_banco'], ['lucia', 'DELETE', 'prestamos']] }),
      C('sg-4', 'seguridad', 'Intermedio', 'Crea el rol rol_cajeros. El rol puede leer prestamos, y puede leer e insertar en pagos, pero no modificar ni borrar. Crea los usuarios pedro y marta sin login (WITHOUT LOGIN) y mételos en el rol.',
        'Los permisos se dan al rol, no a cada persona. Para meter a alguien: ALTER ROLE rol_cajeros ADD MEMBER pedro;',
        "CREATE ROLE rol_cajeros;\nGRANT SELECT ON prestamos TO rol_cajeros;\nGRANT SELECT, INSERT ON pagos TO rol_cajeros;\n\nCREATE USER pedro WITHOUT LOGIN;\nCREATE USER marta WITHOUT LOGIN;\nALTER ROLE rol_cajeros ADD MEMBER pedro;\nALTER ROLE rol_cajeros ADD MEMBER marta;",
        { exige: [[/CREATE\s+ROLE\s+\[?rol_cajeros/i, 'Falta crear el rol rol_cajeros.'], [/ADD\s+MEMBER/i, 'Da los permisos al rol y agrega a pedro y marta con ADD MEMBER, en lugar de darlos uno por uno.']],
          permisos: ['pedro', 'marta'].reduce((r, u) => r.concat([[u, 'SELECT', 'prestamos'], [u, 'SELECT', 'pagos'], [u, 'INSERT', 'pagos'], [u, 'UPDATE', 'pagos'], [u, 'DELETE', 'pagos'], [u, 'INSERT', 'prestamos'], [u, 'SELECT', 'clientes_banco']]), []) }),
      C('sg-5', 'seguridad', 'Avanzado', 'Caso real: un consultor externo necesita analizar clientes, pero no puede ver nombres ni ingresos. Crea la vista v_clientes_anonimos con id, ciudad y score de clientes_banco. Crea el usuario consultor sin login y dale lectura solo en la vista, nunca en la tabla.',
        'CREATE VIEW debe ir sola en su lote: escribe GO en una línea aparte antes de crear el usuario. El GRANT va sobre la vista.',
        "CREATE VIEW v_clientes_anonimos AS\nSELECT id, ciudad, score\nFROM clientes_banco;\nGO\n\nCREATE USER consultor WITHOUT LOGIN;\nGRANT SELECT ON v_clientes_anonimos TO consultor;",
        { permisos: [['consultor', 'SELECT', 'v_clientes_anonimos'], ['consultor', 'SELECT', 'clientes_banco'], ['consultor', 'SELECT', 'prestamos']],
          pruebas: [["SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'v_clientes_anonimos' ORDER BY COLUMN_NAME;", 'La vista debe tener solo id, ciudad y score.'], ['SELECT COUNT(*), SUM(score) FROM v_clientes_anonimos;', 'La vista debe incluir a todos los clientes.']],
          bien: 'Correcto. El consultor puede leer la vista y la base le niega la tabla con nombres e ingresos.' })
    ],
    super: [
      T('sm-2', 'ssms', 'Básico', 'Muestra el nombre y el tipo de dato de cada columna de la tabla ventas, en el orden en que están en la tabla.',
        'INFORMATION_SCHEMA.COLUMNS tiene una fila por columna. Filtra por TABLE_NAME y ordena por ORDINAL_POSITION.',
        "SELECT COLUMN_NAME, DATA_TYPE\nFROM INFORMATION_SCHEMA.COLUMNS\nWHERE TABLE_NAME = 'ventas'\nORDER BY ORDINAL_POSITION;", { ordered: true }),
      T('sm-4', 'ssms', 'Intermedio', 'Van a cambiar el código de los productos y necesitas saber qué tablas se afectan. Lista las tablas que tienen una columna llamada producto_id, en orden alfabético.',
        "Busca en INFORMATION_SCHEMA.COLUMNS con WHERE COLUMN_NAME = 'producto_id'.",
        "SELECT TABLE_NAME\nFROM INFORMATION_SCHEMA.COLUMNS\nWHERE COLUMN_NAME = 'producto_id'\nORDER BY TABLE_NAME;", { ordered: true }),
      T('tq-1', 'tsql', 'Básico', 'Completa la consulta en T-SQL: el nombre y el precio de los 5 productos más caros. Si empatan, ordena por nombre.',
        'En SQL Server no existe LIMIT. Se escribe TOP 5 justo después de SELECT.',
        'SELECT TOP 5 nombre, precio\nFROM productos\nORDER BY precio DESC, nombre;', { ordered: true, plantilla: 'SELECT ___ 5 nombre, precio\nFROM productos\nORDER BY precio ___, nombre;' }),
      T('tq-3', 'tsql', 'Básico', 'Para los clientes con id del 1 al 20, muestra el id, una columna con el nombre y la ciudad separados por una coma y un espacio, y el correo. Si no tiene correo, escribe Sin correo.',
        "En T-SQL los textos se unen con +, y ISNULL(email, 'Sin correo') cambia el NULL por un texto.",
        "SELECT id,\n       nombre + ', ' + ciudad AS cliente,\n       ISNULL(email, 'Sin correo') AS correo\nFROM clientes\nWHERE id BETWEEN 1 AND 20;"),
      T('tq-5', 'tsql', 'Avanzado', 'Caso real: el gerente quiere un reporte que siempre muestre los últimos 30 días sin cambiar la fecha a mano. Muestra el nombre de la tienda y su cantidad de ventas con fecha desde 30 días antes de hoy. Solo las 5 tiendas con más ventas; si empatan, por nombre.',
        'DATEADD(day, -30, CAST(GETDATE() AS DATE)) calcula la fecha de inicio. Une ventas con tiendas, agrupa y usa TOP 5.',
        'SELECT TOP 5 t.nombre, COUNT(*) AS ventas\nFROM ventas v\nJOIN tiendas t ON t.id = v.tienda_id\nWHERE v.fecha >= DATEADD(day, -30, CAST(GETDATE() AS DATE))\nGROUP BY t.nombre\nORDER BY ventas DESC, t.nombre;',
        { ordered: true, exige: [[/GETDATE|SYSDATETIME|CURRENT_TIMESTAMP/i, 'El resultado depende de una fecha escrita a mano. Usa GETDATE() para que el reporte se actualice solo.']] }),
      C('dt-1', 'tablasms', 'Básico', 'Completa el script: crea la tabla proveedores. El id se genera solo empezando en 1, el nombre es obligatorio y la fecha de registro toma la fecha de hoy si no la escriben.',
        'IDENTITY(1,1) genera el número, NOT NULL obliga a llenar la columna y DEFAULT da un valor cuando no lo escriben.',
        'CREATE TABLE proveedores (\n  id             INT IDENTITY(1,1) PRIMARY KEY,\n  nombre         NVARCHAR(100) NOT NULL,\n  ciudad         NVARCHAR(50),\n  fecha_registro DATE DEFAULT GETDATE()\n);',
        { plantilla: 'CREATE TABLE proveedores (\n  id             INT ___(1,1) PRIMARY KEY,\n  nombre         NVARCHAR(100) ___,\n  ciudad         NVARCHAR(50),\n  fecha_registro DATE ___ GETDATE()\n);',
          pruebas: [["INSERT INTO proveedores (nombre, ciudad) VALUES ('Molinos del Norte', 'Santiago'), ('Lácteos RD', NULL);\nSELECT id, nombre, ciudad, YEAR(fecha_registro) FROM proveedores ORDER BY id;", 'Inserté dos proveedores y no quedaron como se esperaba: revisa IDENTITY y DEFAULT.'], ["INSERT INTO proveedores (ciudad) VALUES ('Moca');", 'La tabla acepta un proveedor sin nombre: falta NOT NULL.']] }),
      C('dt-3', 'tablasms', 'Intermedio', "La tabla clientes tiene correos vacíos y desde hoy el correo es obligatorio. Primero cambia los NULL por el texto pendiente y después modifica la columna email a NVARCHAR(150) NOT NULL.",
        'El orden importa: si haces el ALTER COLUMN antes del UPDATE, falla porque todavía hay NULL.',
        "UPDATE clientes\nSET email = 'pendiente'\nWHERE email IS NULL;\n\nALTER TABLE clientes\nALTER COLUMN email NVARCHAR(150) NOT NULL;",
        { pruebas: [["SELECT COUNT(*), SUM(CASE WHEN email = 'pendiente' THEN 1 ELSE 0 END), COUNT(DISTINCT email) FROM clientes;", 'Los correos no quedaron como se esperaba: solo debían cambiar los que estaban en NULL.'], ["SELECT IS_NULLABLE, CHARACTER_MAXIMUM_LENGTH FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'clientes' AND COLUMN_NAME = 'email';", 'La columna email debe ser NVARCHAR(150) y NOT NULL.']] }),
      T('fj-2', 'fulljoin', 'Intermedio', 'Compara el inventario de la tienda 1 con el de la tienda 2. Muestra producto_id y una columna que diga Solo tienda 1 o Solo tienda 2, únicamente para los productos que faltan en una de las dos.',
        'Haz un FULL JOIN entre dos subconsultas, una por tienda. Usa COALESCE para el producto_id y filtra donde alguno de los dos lados sea NULL.',
        "SELECT COALESCE(a.producto_id, b.producto_id) AS producto_id,\n       CASE WHEN b.producto_id IS NULL THEN 'Solo tienda 1' ELSE 'Solo tienda 2' END AS donde\nFROM (SELECT producto_id FROM inventario WHERE tienda_id = 1) a\nFULL JOIN (SELECT producto_id FROM inventario WHERE tienda_id = 2) b\n       ON b.producto_id = a.producto_id\nWHERE a.producto_id IS NULL OR b.producto_id IS NULL;"),
      T('fj-4', 'fulljoin', 'Intermedio', 'Para una plantilla de presupuesto, genera todas las combinaciones de tiendas de la ciudad de Santiago con todas las categorías. Muestra el nombre de la tienda y el de la categoría.',
        'CROSS JOIN no lleva ON: combina cada fila con todas las de la otra tabla. El filtro de ciudad va en WHERE.',
        "SELECT t.nombre AS tienda, c.nombre AS categoria\nFROM tiendas t\nCROSS JOIN categorias c\nWHERE t.ciudad = 'Santiago';"),
      C('pr-3', 'procs', 'Intermedio', 'Crea el procedimiento usp_top_productos con @categoria_id INT y @n INT, que vale 5 si no lo escriben. Devuelve nombre y precio de los @n productos más caros de esa categoría; si empatan, por nombre.',
        'El valor por defecto va en el parámetro: @n INT = 5. Para usar una variable en TOP necesitas paréntesis: TOP (@n).',
        'CREATE PROCEDURE usp_top_productos\n  @categoria_id INT,\n  @n            INT = 5\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  SELECT TOP (@n) nombre, precio\n  FROM productos\n  WHERE categoria_id = @categoria_id\n  ORDER BY precio DESC, nombre;\nEND;',
        { pruebas: [['EXEC usp_top_productos @categoria_id = 1;', 'Al ejecutarlo solo con la categoría 1 debe devolver los 5 más caros.'], ['EXEC usp_top_productos @categoria_id = 2, @n = 3;', 'Con la categoría 2 y @n = 3 el resultado no es el esperado.']] })
    ],
    rrhh: [
      T('sm-3', 'ssms', 'Básico', 'Al hacer clic derecho en una tabla, SSMS ofrece ver las primeras 1000 filas y escribe la consulta por ti. Escribe tú la versión corta: todas las columnas de los primeros 10 empleados según su id.',
        'SELECT TOP 10 * y no olvides ORDER BY id: sin él, el orden no está garantizado.',
        'SELECT TOP 10 *\nFROM dbo.empleados\nORDER BY id;', { ordered: true }),
      C('dt-2', 'tablasms', 'Básico', 'Recursos Humanos quiere guardar más datos. Agrega a la tabla empleados la columna correo de tipo NVARCHAR(120) y la columna activo de tipo BIT, obligatoria y con valor 1 por defecto.',
        'En SQL Server es ADD, sin la palabra COLUMN. Puedes agregar varias separadas por coma.',
        'ALTER TABLE empleados\nADD correo NVARCHAR(120),\n    activo BIT NOT NULL DEFAULT 1;',
        { pruebas: [["SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'empleados' AND COLUMN_NAME IN ('correo', 'activo') ORDER BY COLUMN_NAME;", 'Las columnas correo y activo no tienen el tipo o la regla que se pide.'], ['SELECT COUNT(*), SUM(activo), COUNT(correo) FROM empleados;', 'Los empleados que ya existían deben quedar con activo en 1 y correo en NULL.']] }),
      T('fj-3', 'fulljoin', 'Básico', 'Muestra todos los departamentos con la cantidad de empleados que ganan más de 180,000. Los departamentos sin ninguno deben salir con 0. Empieza el FROM con empleados y usa RIGHT JOIN.',
        'La condición del salario va dentro del ON, no en el WHERE, para no perder departamentos. Cuenta con COUNT(e.id), que no cuenta los NULL.',
        'SELECT d.nombre, COUNT(e.id) AS empleados\nFROM empleados e\nRIGHT JOIN departamentos d\n        ON d.id = e.depto_id AND e.salario > 180000\nGROUP BY d.nombre;', { exige: [[/RIGHT\s+(OUTER\s+)?JOIN/i, 'El resultado puede ser correcto, pero este reto es para practicar RIGHT JOIN.']] }),
      C('pr-1', 'procs', 'Básico', 'Completa el script: crea la vista v_empleados con el nombre del empleado, su puesto y el nombre de su departamento.',
        'Una vista es CREATE VIEW nombre AS y después un SELECT normal.',
        'CREATE VIEW v_empleados AS\nSELECT e.nombre, e.puesto, d.nombre AS departamento\nFROM empleados e\nJOIN departamentos d ON d.id = e.depto_id;',
        { plantilla: 'CREATE ___ v_empleados ___\nSELECT e.nombre, e.puesto, d.nombre AS departamento\nFROM empleados e\nJOIN departamentos d ON d.id = ___;', pruebas: [['SELECT * FROM v_empleados ORDER BY nombre, puesto, departamento;', 'La vista v_empleados no devuelve lo esperado.']] }),
      C('pr-2', 'procs', 'Básico', 'Crea el procedimiento usp_empleados_depto que reciba @depto_id INT y devuelva nombre, puesto y salario de los empleados de ese departamento, del salario más alto al más bajo y luego por nombre.',
        'CREATE PROCEDURE usp_empleados_depto @depto_id INT AS BEGIN ... END. Dentro, usa el parámetro en el WHERE.',
        'CREATE PROCEDURE usp_empleados_depto\n  @depto_id INT\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  SELECT nombre, puesto, salario\n  FROM empleados\n  WHERE depto_id = @depto_id\n  ORDER BY salario DESC, nombre;\nEND;',
        { pruebas: [['EXEC usp_empleados_depto @depto_id = 2;', 'Probé con el departamento 2 y el resultado no es el esperado.'], ['EXEC usp_empleados_depto @depto_id = 7;', 'Probé con el departamento 7 y el resultado no es el esperado. ¿Dejaste un número fijo en el WHERE?']] }),
      C('pr-5', 'procs', 'Avanzado', 'Caso real: crea usp_aumento_salarial con @depto_id INT y @porcentaje DECIMAL(5,2). Si el porcentaje no está entre 0.01 y 20, lanza un error sin cambiar nada. Si es válido, sube el salario de ese departamento y al final devuelve una fila con cuántos empleados tiene y su salario promedio nuevo con 2 decimales.',
        'Valida primero con IF y THROW. El aumento es salario * (1 + @porcentaje / 100). Termina con el SELECT de COUNT(*) y ROUND(AVG(salario), 2).',
        "CREATE PROCEDURE usp_aumento_salarial\n  @depto_id   INT,\n  @porcentaje DECIMAL(5,2)\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  IF @porcentaje < 0.01 OR @porcentaje > 20\n    THROW 50001, 'El porcentaje debe estar entre 0.01 y 20.', 1;\n\n  UPDATE empleados\n  SET salario = salario * (1 + @porcentaje / 100.0)\n  WHERE depto_id = @depto_id;\n\n  SELECT COUNT(*) AS empleados, ROUND(AVG(salario), 2) AS promedio\n  FROM empleados\n  WHERE depto_id = @depto_id;\nEND;",
        { pruebas: [['EXEC usp_aumento_salarial @depto_id = 2, @porcentaje = 10;', 'Con un aumento de 10% al departamento 2, la fila final no es la esperada.'], ['EXEC usp_aumento_salarial @depto_id = 2, @porcentaje = 50;', 'Un aumento de 50% debe dar error.'], ['EXEC usp_aumento_salarial @depto_id = 2, @porcentaje = 0;', 'Un aumento de 0% debe dar error.'], ['SELECT depto_id, ROUND(SUM(salario), 0) FROM empleados GROUP BY depto_id ORDER BY depto_id;', 'Los salarios finales no cuadran: revisa que solo cambie el departamento indicado y que el error salga antes del UPDATE.']],
          bien: 'Correcto. El aumento de 10% se aplicó solo a su departamento, y los de 50% y 0% fueron rechazados sin tocar nada.' }),
      C('sg-2', 'seguridad', 'Básico', 'Crea el usuario auditor sin login. Debe poder leer todas las tablas de la base, sin dar permiso tabla por tabla, y no debe poder cambiar nada.',
        'SQL Server trae un rol listo para leer todo: db_datareader. Agrega al usuario con ALTER ROLE.',
        'CREATE USER auditor WITHOUT LOGIN;\nALTER ROLE db_datareader ADD MEMBER auditor;',
        { permisos: [['auditor', 'SELECT', 'empleados'], ['auditor', 'SELECT', 'asistencia'], ['auditor', 'SELECT', 'historial_salarios'], ['auditor', 'UPDATE', 'empleados'], ['auditor', 'INSERT', 'asistencia']] }),
      C('sg-3', 'seguridad', 'Intermedio', 'Crea el usuario practicante sin login y mételo en db_datareader para que lea la base. Pero no puede ver salarios: niégale la lectura de empleados y de historial_salarios.',
        'DENY gana siempre, aunque el permiso venga de un rol. REVOKE no sirve aquí porque solo quita un permiso dado directamente.',
        'CREATE USER practicante WITHOUT LOGIN;\nALTER ROLE db_datareader ADD MEMBER practicante;\nDENY SELECT ON empleados TO practicante;\nDENY SELECT ON historial_salarios TO practicante;',
        { permisos: [['practicante', 'SELECT', 'departamentos'], ['practicante', 'SELECT', 'asistencia'], ['practicante', 'SELECT', 'empleados'], ['practicante', 'SELECT', 'historial_salarios']] })
    ],
    ecom: [
      T('tq-2', 'tsql', 'Intermedio', 'Atención al cliente quiere los pedidos Pendientes que llevan más tiempo esperando. Muestra id, fecha y los días que han pasado hasta hoy. Solo los 10 más viejos; si empatan, el id menor primero.',
        'DATEDIFF(day, fecha, GETDATE()) da los días. Los más viejos son los de fecha menor.',
        "SELECT TOP 10 id, fecha,\n       DATEDIFF(day, fecha, GETDATE()) AS dias_esperando\nFROM pedidos\nWHERE estado = 'Pendiente'\nORDER BY fecha, id;", { ordered: true }),
      C('dt-4', 'tablasms', 'Intermedio', 'Alguien guardó un producto con precio negativo y descuadró un reporte. Agrega a la tabla productos una restricción llamada ck_precio_positivo que solo permita precios mayores que 0.',
        'ALTER TABLE productos ADD CONSTRAINT ck_precio_positivo CHECK (condición);',
        'ALTER TABLE productos\nADD CONSTRAINT ck_precio_positivo CHECK (precio > 0);',
        { exige: [[/CONSTRAINT\s+\[?ck_precio_positivo/i, 'La restricción debe llamarse ck_precio_positivo. Con un nombre claro, el error se entiende.']],
          pruebas: [["INSERT INTO productos (id, nombre, categoria, precio, activo) VALUES (901, 'Prueba', 'Hogar', -5, 1);", 'La tabla todavía acepta un precio negativo.'], ["INSERT INTO productos (id, nombre, categoria, precio, activo) VALUES (902, 'Prueba', 'Hogar', 0, 1);", 'La tabla todavía acepta un precio de 0.'], ["INSERT INTO productos (id, nombre, categoria, precio, activo) VALUES (903, 'Prueba', 'Hogar', 50, 1);\nSELECT COUNT(*) FROM productos;", 'La restricción no debe bloquear un precio válido.']] }),
      T('fj-1', 'fulljoin', 'Básico', 'Completa la consulta: muestra el id y el nombre de los productos que nunca se han vendido, conservando la tabla de la derecha.',
        'RIGHT JOIN conserva todos los productos. Los que no tienen ventas quedan con NULL en las columnas de pedido_items.',
        'SELECT p.id, p.nombre\nFROM pedido_items i\nRIGHT JOIN productos p ON p.id = i.producto_id\nWHERE i.producto_id IS NULL;', { plantilla: 'SELECT p.id, p.nombre\nFROM pedido_items i\n___ JOIN productos p ON p.id = i.producto_id\nWHERE i.producto_id IS ___;' }),
      T('fj-5', 'fulljoin', 'Avanzado', "Caso real: concilia el lote pedidos_stage con la tabla pedidos. Compara los pedidos únicos del lote contra los pedidos con fecha desde el 2026-11-23 y muestra cuántos hay en cada situación: En ambos, Solo en el lote y Solo en pedidos.",
        'El lote trae repetidos: usa SELECT DISTINCT pedido_id en una CTE. Une las dos listas con FULL JOIN y clasifica con CASE según qué lado quedó en NULL.',
        "WITH lote AS (\n  SELECT DISTINCT pedido_id FROM pedidos_stage\n),\nactual AS (\n  SELECT id FROM pedidos WHERE fecha >= '2026-11-23'\n),\ncruce AS (\n  SELECT CASE WHEN a.id IS NULL THEN 'Solo en el lote'\n              WHEN l.pedido_id IS NULL THEN 'Solo en pedidos'\n              ELSE 'En ambos' END AS situacion\n  FROM lote l\n  FULL JOIN actual a ON a.id = l.pedido_id\n)\nSELECT situacion, COUNT(*) AS pedidos\nFROM cruce\nGROUP BY situacion;")
    ]
  };
  Object.keys(add).forEach(k => { LAB.dbs[k].preguntas = LAB.dbs[k].preguntas.concat(add[k]); });
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
