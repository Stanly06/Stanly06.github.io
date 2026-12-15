/* ============================================================
   retos/mlb-super-ecom-clinica.js
   Retos de las bases MLB, Supermercado, E-commerce y Clínica,
   retos extra de las bases originales y la lista de temas.
   ============================================================ */
(function (root) {
  'use strict';
  const LAB = root.LAB;
  const rows = (db, sql) => { const r = db.exec(sql); return r.length ? r[0].values : []; };
  const one = (db, sql) => { const r = rows(db, sql); return r.length ? r[0][0] : null; };
  const ok = msg => ({ ok: true, msg: msg || 'Correcto.' });
  const bad = msg => ({ ok: false, msg });
  const near = (a, b) => Math.abs(a - b) < 0.011;

  const TOPICS = [
    ['sel', 'SELECT y filtros', 'SELECT, WHERE, ORDER BY, DISTINCT y LIMIT'],
    ['ops', 'Operadores', 'IN, BETWEEN, LIKE, IS NULL, AND / OR'],
    ['agg', 'Agregaciones', 'COUNT, SUM, AVG, MIN, MAX y ROUND'],
    ['grp', 'GROUP BY y HAVING', 'Agrupar y filtrar grupos'],
    ['join', 'JOINs', 'INNER, LEFT, varias tablas y auto-JOIN'],
    ['sub', 'Subconsultas', 'En WHERE, en FROM y correlacionadas'],
    ['cte', 'CTE (WITH)', 'Consultas por pasos con WITH'],
    ['case', 'CASE', 'Condiciones y clasificaciones'],
    ['fecha', 'Fechas', 'strftime, date, julianday'],
    ['texto', 'Texto', 'UPPER, LOWER, TRIM, SUBSTR, INSTR, REPLACE, ||'],
    ['rank', 'Ventanas: ranking', 'ROW_NUMBER, RANK, DENSE_RANK'],
    ['anal', 'Ventanas: análisis', 'LAG, LEAD, acumulados y promedios móviles'],
    ['set', 'Conjuntos', 'UNION, INTERSECT, EXCEPT'],
    ['dml', 'Modificar datos', 'INSERT, UPDATE, DELETE'],
    ['ddl', 'Tablas, vistas e índices', 'CREATE, DROP, VIEW, INDEX']
  ];

  /* Tema de los retos originales */
  const MAP = {
    'ac-1': 'sel', 'ac-2': 'sel', 'ac-3': 'join', 'ac-4': 'grp', 'ac-5': 'join', 'ac-6': 'grp', 'ac-7': 'join', 'ac-8': 'agg', 'ac-9': 'sub', 'ac-10': 'cte', 'ac-11': 'rank', 'ac-12': 'ddl', 'ac-13': 'dml', 'ac-14': 'dml', 'ac-15': 'ddl', 'ac-16': 'ddl',
    'rh-1': 'sel', 'rh-2': 'join', 'rh-3': 'grp', 'rh-4': 'grp', 'rh-5': 'join', 'rh-6': 'case', 'rh-7': 'sub', 'rh-8': 'rank', 'rh-9': 'grp', 'rh-10': 'dml', 'rh-11': 'dml',
    'bk-1': 'sel', 'bk-2': 'join', 'bk-3': 'grp', 'bk-4': 'join', 'bk-5': 'grp', 'bk-6': 'case', 'bk-7': 'grp', 'bk-8': 'cte', 'bk-9': 'anal', 'bk-10': 'dml', 'bk-11': 'dml'
  };
  const T = (id, topic, nivel, enunciado, pista, expected, ordered) => ({ id, topic, nivel, enunciado, pista, expected, ordered: !!ordered });

  /* ---------------------------------------------------------- extras: bases originales */
  const extraAcero = [
    T('ac-17', 'ops', 'Básico', 'Lista las órdenes de octubre y noviembre de 2026 (fecha entre 2026-10-01 y 2026-11-30) que estén Pendientes o En producción: id, fecha y estado.', "Combina BETWEEN para la fecha con IN ('Pendiente', 'En producción') para el estado.", "SELECT id, fecha, estado FROM ordenes WHERE fecha BETWEEN '2026-10-01' AND '2026-11-30' AND estado IN ('Pendiente', 'En producción')"),
    T('ac-18', 'fecha', 'Intermedio', 'Cuenta cuántas órdenes hubo en cada mes. Muestra el mes con formato YYYY-MM y la cantidad, en orden de mes.', "strftime('%Y-%m', fecha) extrae año y mes. Agrupa por esa expresión.", "SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) FROM ordenes GROUP BY mes ORDER BY mes", true),
    T('ac-19', 'texto', 'Básico', "Muestra cada cliente como 'NOMBRE EN MAYÚSCULAS (Ciudad)', por ejemplo 'CONSTRUCTORA YAQUE (Santiago)'. Una sola columna, ordenada por id.", "UPPER(nombre) || ' (' || ciudad || ')'", "SELECT UPPER(nombre) || ' (' || ciudad || ')' FROM clientes ORDER BY id", true),
    T('ac-20', 'case', 'Intermedio', "Clasifica cada lote por su tasa de defectos (defectuosas / producidas): menos de 1% 'Excelente', menos de 3% 'Aceptable' y el resto 'Revisar'. Cuenta cuántos lotes hay en cada clase.", 'Calcula la tasa con toneladas_defectuosas * 1.0 / toneladas_producidas dentro de un CASE y agrupa por el resultado.', "SELECT CASE WHEN toneladas_defectuosas * 1.0 / toneladas_producidas < 0.01 THEN 'Excelente' WHEN toneladas_defectuosas * 1.0 / toneladas_producidas < 0.03 THEN 'Aceptable' ELSE 'Revisar' END AS clase, COUNT(*) FROM lotes_produccion GROUP BY clase"),
    T('ac-21', 'anal', 'Avanzado', 'Para el producto 1, muestra la fecha de cada lote, sus toneladas producidas y las del lote anterior del mismo producto (LAG), en orden de fecha.', 'LAG(toneladas_producidas) OVER (ORDER BY fecha). El primer lote no tiene anterior: queda en NULL.', 'SELECT fecha, toneladas_producidas, LAG(toneladas_producidas) OVER (ORDER BY fecha) FROM lotes_produccion WHERE producto_id = 1 ORDER BY fecha', true),
    T('ac-22', 'set', 'Básico', 'Lista, sin repetir, las ciudades donde hay clientes del sector Industria o del sector Ferretería usando UNION.', 'Dos SELECT ciudad ... unidos con UNION (UNION quita los repetidos).', "SELECT ciudad FROM clientes WHERE sector = 'Industria' UNION SELECT ciudad FROM clientes WHERE sector = 'Ferretería'")
  ];
  const extraRRHH = [
    T('rh-12', 'ops', 'Básico', 'Muestra los empleados que no tienen jefe (jefe_id vacío): id, nombre y puesto.', 'Para comparar con NULL se usa IS NULL, nunca = NULL.', 'SELECT id, nombre, puesto FROM empleados WHERE jefe_id IS NULL'),
    T('rh-13', 'agg', 'Básico', 'Calcula la nómina mensual total, el salario más bajo, el más alto y el promedio redondeado a 2 decimales.', 'SUM, MIN, MAX y ROUND(AVG(salario), 2) en la misma consulta.', 'SELECT SUM(salario), MIN(salario), MAX(salario), ROUND(AVG(salario), 2) FROM empleados'),
    T('rh-14', 'fecha', 'Intermedio', 'Calcula los años de antigüedad que cumple cada empleado en 2026 (2026 menos el año de ingreso): nombre y años, del más antiguo al más nuevo (empate por id).', "strftime('%Y', fecha_ingreso) devuelve el año como texto; conviértelo con CAST(... AS INTEGER).", "SELECT nombre, 2026 - CAST(strftime('%Y', fecha_ingreso) AS INTEGER) AS anios FROM empleados ORDER BY fecha_ingreso, id", true),
    T('rh-15', 'texto', 'Intermedio', 'Muestra el primer nombre de cada empleado (lo que está antes del primer espacio) y cuántos empleados comparten ese primer nombre.', "SUBSTR(nombre, 1, INSTR(nombre, ' ') - 1) da el primer nombre.", "SELECT SUBSTR(nombre, 1, INSTR(nombre, ' ') - 1) AS primer_nombre, COUNT(*) FROM empleados GROUP BY primer_nombre"),
    T('rh-16', 'anal', 'Avanzado', 'Para el empleado 2, muestra cada fecha, las horas trabajadas y las horas acumuladas del mes, en orden de fecha.', 'SUM(horas_trabajadas) OVER (ORDER BY fecha) da un total acumulado.', 'SELECT fecha, horas_trabajadas, SUM(horas_trabajadas) OVER (ORDER BY fecha) FROM asistencia WHERE empleado_id = 2 ORDER BY fecha', true),
    T('rh-17', 'set', 'Intermedio', 'Lista los ids de los empleados que son jefes de alguien y además ganan más de 100,000 (INTERSECT).', 'Un SELECT con los jefe_id usados, otro con los empleados de salario > 100000, unidos con INTERSECT.', 'SELECT jefe_id FROM empleados WHERE jefe_id IS NOT NULL INTERSECT SELECT id FROM empleados WHERE salario > 100000')
  ];
  const extraBanco = [
    T('bk-12', 'ops', 'Básico', 'Lista los préstamos con tasa anual entre 10% y 12% (inclusive) que no estén Cancelados: id, tipo, tasa_anual.', "BETWEEN 10 AND 12 incluye los extremos; usa estado <> 'Cancelado'.", "SELECT id, tipo, tasa_anual FROM prestamos WHERE tasa_anual BETWEEN 10 AND 12 AND estado <> 'Cancelado'"),
    T('bk-13', 'fecha', 'Intermedio', 'Cuenta los préstamos desembolsados por año y suma su monto: año, cantidad y monto total, en orden de año.', "strftime('%Y', fecha_desembolso) para el año.", "SELECT strftime('%Y', fecha_desembolso) AS anio, COUNT(*), SUM(monto) FROM prestamos GROUP BY anio ORDER BY anio", true),
    T('bk-14', 'case', 'Intermedio', "Segmenta a los clientes por score: 750 o más 'A', de 650 a 749 'B', de 550 a 649 'C' y menos de 550 'D'. Cuenta clientes por segmento.", 'CASE con condiciones en orden de mayor a menor score.', "SELECT CASE WHEN score >= 750 THEN 'A' WHEN score >= 650 THEN 'B' WHEN score >= 550 THEN 'C' ELSE 'D' END AS segmento, COUNT(*) FROM clientes_banco GROUP BY segmento"),
    T('bk-15', 'anal', 'Avanzado', 'Para el préstamo 1, muestra la fecha de cada pago, el monto y la diferencia contra el pago anterior (monto - pago anterior), en orden de fecha.', 'monto - LAG(monto) OVER (ORDER BY fecha). El primer pago queda en NULL.', 'SELECT fecha, monto, monto - LAG(monto) OVER (ORDER BY fecha) FROM pagos WHERE prestamo_id = 1 ORDER BY fecha', true),
    T('bk-16', 'set', 'Intermedio', 'Lista los ids de clientes que tienen al menos un préstamo Hipotecario y también uno Personal.', "Dos SELECT cliente_id (uno por tipo) unidos con INTERSECT.", "SELECT cliente_id FROM prestamos WHERE tipo = 'Hipotecario' INTERSECT SELECT cliente_id FROM prestamos WHERE tipo = 'Personal'"),
    T('bk-17', 'texto', 'Básico', 'Muestra el nombre de cada cliente y la longitud de su nombre en caracteres (LENGTH), del más largo al más corto (empate por id).', 'LENGTH(nombre) cuenta caracteres.', 'SELECT nombre, LENGTH(nombre) FROM clientes_banco ORDER BY LENGTH(nombre) DESC, id', true)
  ];

  /* ------------------------------------------------------------------------- MLB */
  const qMLB = [
    T('ml-1', 'sel', 'Básico', 'Lista el nombre y la posición de los jugadores de República Dominicana, ordenados por nombre.', "WHERE pais = 'República Dominicana' ORDER BY nombre.", "SELECT nombre, posicion FROM jugadores WHERE pais = 'República Dominicana' ORDER BY nombre", true),
    T('ml-2', 'sel', 'Básico', '¿De qué países hay jugadores? Muestra cada país una sola vez, en orden alfabético.', 'SELECT DISTINCT pais ... ORDER BY pais.', 'SELECT DISTINCT pais FROM jugadores ORDER BY pais', true),
    T('ml-3', 'sel', 'Básico', 'Muestra los 5 juegos con mayor asistencia: id, fecha y asistencia. Si hay empate, primero el de menor id.', 'ORDER BY asistencia DESC, id y LIMIT 5.', 'SELECT id, fecha, asistencia FROM juegos ORDER BY asistencia DESC, id LIMIT 5', true),
    T('ml-4', 'ops', 'Básico', 'Lista nombre y país de los jugadores de Venezuela, Cuba o Puerto Rico.', "pais IN ('Venezuela', 'Cuba', 'Puerto Rico').", "SELECT nombre, pais FROM jugadores WHERE pais IN ('Venezuela', 'Cuba', 'Puerto Rico')"),
    T('ml-5', 'ops', 'Básico', 'Muestra los jugadores que no tienen salario registrado: nombre y equipo_id.', 'salario_usd IS NULL.', 'SELECT nombre, equipo_id FROM jugadores WHERE salario_usd IS NULL'),
    T('ml-6', 'ops', 'Intermedio', 'Lista los juegos de junio de 2026 en los que el equipo local anotó 8 carreras o más: id, fecha y carreras_local.', "fecha BETWEEN '2026-06-01' AND '2026-06-30' AND carreras_local >= 8.", "SELECT id, fecha, carreras_local FROM juegos WHERE fecha BETWEEN '2026-06-01' AND '2026-06-30' AND carreras_local >= 8"),
    T('ml-7', 'agg', 'Básico', 'Calcula la asistencia total de la temporada, la asistencia promedio por juego (redondeada a 0 decimales) y la máxima.', 'SUM(asistencia), ROUND(AVG(asistencia), 0), MAX(asistencia).', 'SELECT SUM(asistencia), ROUND(AVG(asistencia), 0), MAX(asistencia) FROM juegos'),
    T('ml-8', 'grp', 'Básico', 'Cuenta los jugadores por país, de mayor a menor cantidad (empate: país en orden alfabético).', 'GROUP BY pais y ORDER BY COUNT(*) DESC, pais.', 'SELECT pais, COUNT(*) AS jugadores FROM jugadores GROUP BY pais ORDER BY jugadores DESC, pais', true),
    T('ml-9', 'grp', 'Intermedio', 'Muestra los países con al menos 5 jugadores y su salario promedio redondeado a 0 decimales (AVG ignora los salarios vacíos).', 'HAVING COUNT(*) >= 5 después de agrupar por país.', 'SELECT pais, ROUND(AVG(salario_usd), 0) FROM jugadores GROUP BY pais HAVING COUNT(*) >= 5'),
    T('ml-10', 'join', 'Básico', 'Muestra el nombre de cada jugador de la Liga Nacional junto con el nombre de su equipo.', 'JOIN equipos e ON e.id = j.equipo_id y WHERE e.liga = \'Nacional\'.', "SELECT j.nombre, e.nombre FROM jugadores j JOIN equipos e ON e.id = j.equipo_id WHERE e.liga = 'Nacional'"),
    T('ml-11', 'join', 'Intermedio', 'Para cada juego del 2026-04-01 muestra el nombre del equipo local, el del visitante y el marcador (carreras_local, carreras_visitante).', 'Une juegos dos veces con equipos, con alias distintos: una para el local y otra para el visitante.', "SELECT l.nombre, v.nombre, g.carreras_local, g.carreras_visitante FROM juegos g JOIN equipos l ON l.id = g.local_id JOIN equipos v ON v.id = g.visitante_id WHERE g.fecha = '2026-04-01'"),
    T('ml-12', 'join', 'Intermedio', 'Calcula el promedio de bateo (hits / turnos, redondeado a 3) de los jugadores con al menos 400 turnos: nombre, hits, turnos y promedio. Ordena por promedio descendente y luego por nombre.', 'Multiplica por 1.0 para no hacer división entera: ROUND(SUM(hits) * 1.0 / SUM(turnos), 3). Usa HAVING SUM(turnos) >= 400.', 'SELECT j.nombre, SUM(b.hits), SUM(b.turnos), ROUND(SUM(b.hits) * 1.0 / SUM(b.turnos), 3) AS prom FROM bateo b JOIN jugadores j ON j.id = b.jugador_id GROUP BY j.id HAVING SUM(b.turnos) >= 400 ORDER BY prom DESC, j.nombre', true),
    T('ml-13', 'sub', 'Intermedio', 'Lista los jugadores que ganan más que el salario promedio de toda la liga: nombre y salario_usd.', 'WHERE salario_usd > (SELECT AVG(salario_usd) FROM jugadores).', 'SELECT nombre, salario_usd FROM jugadores WHERE salario_usd > (SELECT AVG(salario_usd) FROM jugadores)'),
    T('ml-14', 'sub', 'Avanzado', 'Lista los jugadores que ganan más que el promedio de su propio equipo: nombre, equipo_id y salario_usd.', 'Subconsulta correlacionada: compara con (SELECT AVG(salario_usd) FROM jugadores j2 WHERE j2.equipo_id = j.equipo_id).', 'SELECT nombre, equipo_id, salario_usd FROM jugadores j WHERE salario_usd > (SELECT AVG(salario_usd) FROM jugadores j2 WHERE j2.equipo_id = j.equipo_id)'),
    T('ml-15', 'cte', 'Intermedio', 'Con una CTE calcula los jonrones totales de cada equipo y muestra el nombre del equipo y su total, solo para los equipos por encima del promedio de jonrones por equipo.', 'WITH hr AS (SELECT equipo_id, SUM(jonrones) ...) y luego compara con (SELECT AVG(total) FROM hr).', 'WITH hr AS (SELECT j.equipo_id, SUM(b.jonrones) AS total FROM bateo b JOIN jugadores j ON j.id = b.jugador_id GROUP BY j.equipo_id) SELECT e.nombre, hr.total FROM hr JOIN equipos e ON e.id = hr.equipo_id WHERE hr.total > (SELECT AVG(total) FROM hr)'),
    T('ml-16', 'cte', 'Avanzado', 'Calcula el récord de cada equipo: nombre, juegos ganados y perdidos, contando sus juegos como local y como visitante.', 'Arma una CTE con UNION ALL: una fila por equipo y juego con 1 si ganó. Luego agrupa por equipo.', 'WITH r AS (SELECT local_id AS eq, CASE WHEN carreras_local > carreras_visitante THEN 1 ELSE 0 END AS g FROM juegos UNION ALL SELECT visitante_id, CASE WHEN carreras_visitante > carreras_local THEN 1 ELSE 0 END FROM juegos) SELECT e.nombre, SUM(r.g), COUNT(*) - SUM(r.g) FROM r JOIN equipos e ON e.id = r.eq GROUP BY e.id'),
    T('ml-17', 'case', 'Intermedio', "Clasifica cada juego por asistencia: 'Lleno' (40,000 o más), 'Buena' (25,000 a 39,999) y 'Baja' (menos de 25,000). Cuenta los juegos de cada clase.", 'CASE WHEN asistencia >= 40000 THEN ... y agrupa por la clase.', "SELECT CASE WHEN asistencia >= 40000 THEN 'Lleno' WHEN asistencia >= 25000 THEN 'Buena' ELSE 'Baja' END AS clase, COUNT(*) FROM juegos GROUP BY clase"),
    T('ml-18', 'fecha', 'Básico', 'Calcula la edad que cumplen en 2026 los jugadores dominicanos (2026 menos su año de nacimiento): nombre y edad, del más joven al mayor (empate por nombre).', "CAST(strftime('%Y', fecha_nacimiento) AS INTEGER).", "SELECT nombre, 2026 - CAST(strftime('%Y', fecha_nacimiento) AS INTEGER) AS edad FROM jugadores WHERE pais = 'República Dominicana' ORDER BY edad, nombre", true),
    T('ml-19', 'fecha', 'Intermedio', 'Muestra la asistencia promedio por mes (YYYY-MM), redondeada a 0 decimales, en orden de mes.', "GROUP BY strftime('%Y-%m', fecha).", "SELECT strftime('%Y-%m', fecha) AS mes, ROUND(AVG(asistencia), 0) FROM juegos GROUP BY mes ORDER BY mes", true),
    T('ml-20', 'texto', 'Básico', "Muestra cada equipo con el formato 'Ciudad Nombre (ABR)', por ejemplo 'Nueva York Yankees (NYY)', ordenado por id.", "ciudad || ' ' || nombre || ' (' || abreviatura || ')'.", "SELECT ciudad || ' ' || nombre || ' (' || abreviatura || ')' FROM equipos ORDER BY id", true),
    T('ml-21', 'rank', 'Avanzado', 'Para cada equipo, encuentra al jugador con más jonrones de la temporada (si empatan, el de menor id): equipo, jugador y jonrones.', 'ROW_NUMBER() OVER (PARTITION BY equipo_id ORDER BY total DESC, id) sobre una CTE con los totales, y filtra el puesto 1.', 'WITH t AS (SELECT j.id, j.nombre, j.equipo_id, SUM(b.jonrones) AS hr FROM bateo b JOIN jugadores j ON j.id = b.jugador_id GROUP BY j.id), r AS (SELECT t.*, ROW_NUMBER() OVER (PARTITION BY equipo_id ORDER BY hr DESC, id) AS rn FROM t) SELECT e.nombre, r.nombre, r.hr FROM r JOIN equipos e ON e.id = r.equipo_id WHERE rn = 1'),
    T('ml-22', 'rank', 'Intermedio', 'Ordena a los jugadores dominicanos por carreras impulsadas totales con DENSE_RANK(): nombre, impulsadas y puesto.', 'DENSE_RANK() OVER (ORDER BY SUM(impulsadas) DESC) funciona junto con GROUP BY.', "SELECT j.nombre, SUM(b.impulsadas) AS ci, DENSE_RANK() OVER (ORDER BY SUM(b.impulsadas) DESC) FROM bateo b JOIN jugadores j ON j.id = b.jugador_id WHERE j.pais = 'República Dominicana' GROUP BY j.id"),
    T('ml-23', 'anal', 'Avanzado', 'Muestra la asistencia de los Yankees como locales y la asistencia acumulada, en orden de fecha: fecha, asistencia y acumulado.', 'SUM(asistencia) OVER (ORDER BY fecha). Los Yankees tienen id 1.', 'SELECT fecha, asistencia, SUM(asistencia) OVER (ORDER BY fecha) FROM juegos WHERE local_id = 1 ORDER BY fecha', true),
    T('ml-24', 'anal', 'Avanzado', 'Para los juegos de los Dodgers (id 9) como locales: fecha, carreras_local y las carreras que anotaron en su juego local anterior (LAG), en orden de fecha.', 'LAG(carreras_local) OVER (ORDER BY fecha).', 'SELECT fecha, carreras_local, LAG(carreras_local) OVER (ORDER BY fecha) FROM juegos WHERE local_id = 9 ORDER BY fecha', true),
    T('ml-25', 'set', 'Intermedio', 'Lista sin repetir los ids de los equipos que jugaron el 2026-04-04, ya sea como local o como visitante.', 'SELECT local_id ... UNION SELECT visitante_id ... (UNION quita duplicados).', "SELECT local_id FROM juegos WHERE fecha = '2026-04-04' UNION SELECT visitante_id FROM juegos WHERE fecha = '2026-04-04'"),
    T('ml-26', 'set', 'Avanzado', 'Lista los ids de los jugadores que conectaron jonrón en abril y también en septiembre de 2026.', "Dos SELECT jugador_id (uno por mes, uniendo bateo con juegos) combinados con INTERSECT.", "SELECT b.jugador_id FROM bateo b JOIN juegos g ON g.id = b.juego_id WHERE b.jonrones > 0 AND strftime('%m', g.fecha) = '04' INTERSECT SELECT b.jugador_id FROM bateo b JOIN juegos g ON g.id = b.juego_id WHERE b.jonrones > 0 AND strftime('%m', g.fecha) = '09'"),
    T('ml-29', 'agg', 'Básico', 'Calcula el promedio de carreras por juego (sumando las de ambos equipos), redondeado a 2, y la mayor cantidad de carreras en un solo juego.', 'Puedes sumar columnas dentro de la agregación: AVG(carreras_local + carreras_visitante).', 'SELECT ROUND(AVG(carreras_local + carreras_visitante), 2), MAX(carreras_local + carreras_visitante) FROM juegos'),
    {
      id: 'ml-27', topic: 'ddl', nivel: 'Intermedio',
      enunciado: 'Crea una vista llamada v_bateo_temporada con jugador_id, nombre, hits y jonrones totales de cada jugador que haya bateado.',
      pista: 'CREATE VIEW v_bateo_temporada AS SELECT ... GROUP BY jugador. Una vista guarda la consulta, no los datos.',
      solution: 'CREATE VIEW v_bateo_temporada AS\nSELECT j.id AS jugador_id, j.nombre, SUM(b.hits) AS hits, SUM(b.jonrones) AS jonrones\nFROM bateo b JOIN jugadores j ON j.id = b.jugador_id\nGROUP BY j.id;',
      check: function (db) {
        if (!one(db, "SELECT COUNT(*) FROM sqlite_master WHERE type = 'view' AND name = 'v_bateo_temporada'")) return bad('No existe la vista v_bateo_temporada.');
        let r; try { r = db.exec('SELECT jugador_id, nombre, hits, jonrones FROM v_bateo_temporada'); } catch (e) { return bad('La vista debe tener las columnas jugador_id, nombre, hits y jonrones.'); }
        const n = r.length ? r[0].values.length : 0;
        const esp = one(db, 'SELECT COUNT(DISTINCT jugador_id) FROM bateo');
        if (n !== esp) return bad('La vista tiene ' + n + ' filas y se esperaban ' + esp + ' (una por jugador).');
        const hr = one(db, 'SELECT SUM(jonrones) FROM v_bateo_temporada');
        if (hr !== one(db, 'SELECT SUM(jonrones) FROM bateo')) return bad('Los jonrones de la vista no cuadran con la tabla bateo.');
        return ok('Vista creada. Ahora puedes consultarla como si fuera una tabla.');
      }
    },
    {
      id: 'ml-28', topic: 'dml', nivel: 'Básico',
      enunciado: "Agrega al jugador 'Elly Batista', dominicano, campocorto (SS), de los Mets (equipo 6), nacido el 2002-03-14, salario 760000 y batea a ambas manos ('A'). Usa el id 781.",
      pista: 'INSERT INTO jugadores (id, nombre, pais, posicion, equipo_id, fecha_nacimiento, salario_usd, mano_bateo) VALUES (...);',
      solution: "INSERT INTO jugadores (id, nombre, pais, posicion, equipo_id, fecha_nacimiento, salario_usd, mano_bateo)\nVALUES (781, 'Elly Batista', 'República Dominicana', 'SS', 6, '2002-03-14', 760000, 'A');",
      check: function (db, ref) {
        const r = rows(db, 'SELECT nombre, pais, posicion, equipo_id, fecha_nacimiento, salario_usd, mano_bateo FROM jugadores WHERE id = 781');
        if (!r.length) return bad('No existe un jugador con id 781.');
        const x = r[0];
        if (x[0] !== 'Elly Batista' || x[1] !== 'República Dominicana' || x[2] !== 'SS' || x[3] !== 6 || x[4] !== '2002-03-14' || x[5] !== 760000 || x[6] !== 'A') return bad('Algún dato no coincide con el enunciado. Revisa mayúsculas, acentos y números.');
        if (one(db, 'SELECT COUNT(*) FROM jugadores') !== one(ref, 'SELECT COUNT(*) FROM jugadores') + 1) return bad('Debes agregar exactamente un jugador.');
        return ok('Jugador agregado.');
      }
    }
  ];

  /* ----------------------------------------------------------------- SUPERMERCADO */
  const LINE = 'vd.cantidad * vd.precio_unitario * (1 - vd.descuento)';
  const qSuper = [
    T('su-1', 'sel', 'Básico', "Lista los productos de la marca 'Del campo' con su precio, del más barato al más caro (empate por nombre).", "WHERE marca = 'Del campo' ORDER BY precio, nombre.", "SELECT nombre, precio FROM productos WHERE marca = 'Del campo' ORDER BY precio, nombre", true),
    T('su-2', 'sel', 'Básico', 'Muestra las tiendas abiertas desde 2018 en adelante: nombre, ciudad y fecha_apertura, de la más antigua a la más nueva.', "Las fechas en formato YYYY-MM-DD se comparan como texto: fecha_apertura >= '2018-01-01'.", "SELECT nombre, ciudad, fecha_apertura FROM tiendas WHERE fecha_apertura >= '2018-01-01' ORDER BY fecha_apertura", true),
    T('su-3', 'ops', 'Básico', "Lista los productos que se venden por libra: los que tienen ' lb' en el nombre. Muestra id y nombre.", "LIKE '% lb%': % representa cualquier texto.", "SELECT id, nombre FROM productos WHERE nombre LIKE '% lb%'"),
    T('su-4', 'ops', 'Básico', '¿Cuántas ventas se hicieron sin cliente registrado (cliente_id vacío) y pagadas en Efectivo?', "cliente_id IS NULL AND metodo_pago = 'Efectivo'.", "SELECT COUNT(*) FROM ventas WHERE cliente_id IS NULL AND metodo_pago = 'Efectivo'"),
    T('su-5', 'ops', 'Intermedio', 'Lista los clientes de nivel Oro o Plata que no tienen email: nombre y nivel.', "nivel IN ('Oro', 'Plata') AND email IS NULL.", "SELECT nombre, nivel FROM clientes WHERE nivel IN ('Oro', 'Plata') AND email IS NULL"),
    T('su-6', 'agg', 'Básico', 'Calcula el monto total vendido en el año: cantidad × precio_unitario × (1 − descuento) sumado en todo venta_detalle, redondeado a 2 decimales.', 'ROUND(SUM(cantidad * precio_unitario * (1 - descuento)), 2).', 'SELECT ROUND(SUM(cantidad * precio_unitario * (1 - descuento)), 2) FROM venta_detalle'),
    T('su-7', 'grp', 'Básico', 'Muestra las ventas totales por tienda: nombre de la tienda y monto redondeado a 2, de mayor a menor.', 'Une ventas, venta_detalle y tiendas; agrupa por tienda.', 'SELECT t.nombre, ROUND(SUM(' + LINE + '), 2) AS total FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id JOIN tiendas t ON t.id = v.tienda_id GROUP BY t.id ORDER BY total DESC', true),
    T('su-8', 'grp', 'Intermedio', 'Muestra las categorías que vendieron más de 15,000,000 de pesos: nombre de la categoría y total redondeado a 2.', 'Agrupa por categoría y filtra con HAVING SUM(...) > 15000000.', 'SELECT c.nombre, ROUND(SUM(' + LINE + '), 2) FROM venta_detalle vd JOIN productos p ON p.id = vd.producto_id JOIN categorias c ON c.id = p.categoria_id GROUP BY c.id HAVING SUM(' + LINE + ') > 15000000'),
    T('su-9', 'join', 'Básico', 'Para cada producto muestra su nombre, la categoría y el margen (precio − costo, redondeado a 2). Ordena por margen descendente y luego por nombre.', 'JOIN categorias c ON c.id = p.categoria_id.', 'SELECT p.nombre, c.nombre, ROUND(p.precio - p.costo, 2) AS margen FROM productos p JOIN categorias c ON c.id = p.categoria_id ORDER BY margen DESC, p.nombre', true),
    T('su-10', 'join', 'Intermedio', 'Lista los clientes registrados que nunca han comprado: id y nombre.', 'LEFT JOIN ventas y quédate con las filas donde la venta es NULL.', 'SELECT c.id, c.nombre FROM clientes c LEFT JOIN ventas v ON v.cliente_id = c.id WHERE v.id IS NULL'),
    T('su-11', 'sub', 'Avanzado', 'Lista los productos cuyo precio es mayor que el precio promedio de su categoría: nombre y precio.', 'Subconsulta correlacionada: precio > (SELECT AVG(precio) FROM productos p2 WHERE p2.categoria_id = p.categoria_id).', 'SELECT nombre, precio FROM productos p WHERE precio > (SELECT AVG(precio) FROM productos p2 WHERE p2.categoria_id = p.categoria_id)'),
    T('su-12', 'cte', 'Intermedio', 'Con una CTE calcula el monto de cada venta y luego el ticket promedio por método de pago, redondeado a 2.', 'WITH t AS (SELECT venta_id, SUM(...) AS monto FROM venta_detalle GROUP BY venta_id) y luego únela con ventas.', 'WITH t AS (SELECT vd.venta_id, SUM(' + LINE + ') AS monto FROM venta_detalle vd GROUP BY vd.venta_id) SELECT v.metodo_pago, ROUND(AVG(t.monto), 2) FROM t JOIN ventas v ON v.id = t.venta_id GROUP BY v.metodo_pago'),
    T('su-13', 'case', 'Intermedio', "Clasifica cada venta por la hora: 'Mañana' (antes de 12:00), 'Tarde' (12:00 a 17:59) y 'Noche' (18:00 en adelante). Cuenta las ventas de cada franja.", "La hora es texto 'HH:MM': hora < '12:00' funciona.", "SELECT CASE WHEN hora < '12:00' THEN 'Mañana' WHEN hora < '18:00' THEN 'Tarde' ELSE 'Noche' END AS franja, COUNT(*) FROM ventas GROUP BY franja"),
    T('su-14', 'fecha', 'Intermedio', 'Muestra las ventas totales por mes (YYYY-MM) de la tienda 3, redondeadas a 2, en orden de mes.', "strftime('%Y-%m', v.fecha) y filtra v.tienda_id = 3.", "SELECT strftime('%Y-%m', v.fecha) AS mes, ROUND(SUM(" + LINE + "), 2) FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id WHERE v.tienda_id = 3 GROUP BY mes ORDER BY mes", true),
    T('su-15', 'fecha', 'Intermedio', "Cuenta las ventas por día de la semana usando strftime('%w', fecha) (0 = domingo, 6 = sábado), en orden del 0 al 6.", "strftime('%w', fecha) devuelve el día de la semana como texto.", "SELECT strftime('%w', fecha) AS dia, COUNT(*) FROM ventas GROUP BY dia ORDER BY dia", true),
    T('su-16', 'texto', 'Intermedio', 'Para los clientes con email, muestra id y el usuario del email (lo que va antes de la @).', "SUBSTR(email, 1, INSTR(email, '@') - 1).", "SELECT id, SUBSTR(email, 1, INSTR(email, '@') - 1) FROM clientes WHERE email IS NOT NULL"),
    T('su-17', 'texto', 'Básico', 'Muestra el nombre de cada tienda en mayúsculas y su ciudad en minúsculas, ordenado por id.', 'UPPER(nombre), LOWER(ciudad).', 'SELECT UPPER(nombre), LOWER(ciudad) FROM tiendas ORDER BY id', true),
    T('su-18', 'rank', 'Avanzado', 'Encuentra los 3 productos más vendidos (en unidades) de cada tienda con ROW_NUMBER(); si empatan, primero el de menor producto_id. Muestra tienda_id, producto_id, unidades y puesto.', 'CTE con unidades por tienda y producto; ROW_NUMBER() OVER (PARTITION BY tienda_id ORDER BY unidades DESC, producto_id); filtra puesto <= 3.', 'WITH u AS (SELECT v.tienda_id, vd.producto_id, SUM(vd.cantidad) AS unidades FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id GROUP BY v.tienda_id, vd.producto_id), r AS (SELECT u.*, ROW_NUMBER() OVER (PARTITION BY tienda_id ORDER BY unidades DESC, producto_id) AS puesto FROM u) SELECT tienda_id, producto_id, unidades, puesto FROM r WHERE puesto <= 3'),
    T('su-19', 'anal', 'Avanzado', 'Muestra las ventas diarias de la tienda 1 en octubre de 2026 y su promedio móvil de 7 días (el día y los 6 días con venta anteriores), ambos redondeados a 2, en orden de fecha.', 'AVG(total) OVER (ORDER BY fecha ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) sobre una CTE con el total por día.', "WITH d AS (SELECT v.fecha, SUM(" + LINE + ") AS total FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id WHERE v.tienda_id = 1 AND v.fecha BETWEEN '2026-10-01' AND '2026-10-31' GROUP BY v.fecha) SELECT fecha, ROUND(total, 2), ROUND(AVG(total) OVER (ORDER BY fecha ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 2) FROM d ORDER BY fecha", true),
    T('su-20', 'anal', 'Avanzado', 'Calcula el crecimiento mensual de toda la cadena: mes (YYYY-MM), ventas del mes, ventas del mes anterior y variación % redondeada a 1 (las ventas redondeadas a 2).', 'CTE por mes y LAG(total) OVER (ORDER BY mes). Variación = (total − anterior) × 100.0 / anterior.', "WITH m AS (SELECT strftime('%Y-%m', v.fecha) AS mes, SUM(" + LINE + ") AS total FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id GROUP BY mes) SELECT mes, ROUND(total, 2), ROUND(LAG(total) OVER (ORDER BY mes), 2), ROUND((total - LAG(total) OVER (ORDER BY mes)) * 100.0 / LAG(total) OVER (ORDER BY mes), 1) FROM m ORDER BY mes", true),
    T('su-21', 'set', 'Intermedio', 'Lista los ids de los productos que se vendieron tanto en la tienda 1 como en la tienda 8 durante noviembre de 2026.', 'INTERSECT entre los productos vendidos en cada tienda en noviembre.', "SELECT vd.producto_id FROM venta_detalle vd JOIN ventas v ON v.id = vd.venta_id WHERE v.tienda_id = 1 AND v.fecha >= '2026-11-01' INTERSECT SELECT vd.producto_id FROM venta_detalle vd JOIN ventas v ON v.id = vd.venta_id WHERE v.tienda_id = 8 AND v.fecha >= '2026-11-01'"),
    T('su-24', 'cte', 'Avanzado', 'Con una CTE calcula el gasto total de cada cliente registrado y luego muestra, por nivel (Bronce, Plata, Oro), cuántos clientes gastaron más de 50,000.', 'WITH g AS (SELECT cliente_id, SUM(...) AS gasto ...) y luego une con clientes y agrupa por nivel.', 'WITH g AS (SELECT v.cliente_id, SUM(' + LINE + ') AS gasto FROM ventas v JOIN venta_detalle vd ON vd.venta_id = v.id WHERE v.cliente_id IS NOT NULL GROUP BY v.cliente_id) SELECT c.nivel, COUNT(*) FROM g JOIN clientes c ON c.id = g.cliente_id WHERE g.gasto > 50000 GROUP BY c.nivel'),
    {
      id: 'su-22', topic: 'dml', nivel: 'Intermedio',
      enunciado: 'Sube 3% el precio de todos los productos de la categoría Bebidas. Los demás productos no deben cambiar.',
      pista: 'UPDATE productos SET precio = precio * 1.03 WHERE categoria_id = (SELECT id FROM categorias WHERE nombre = \'Bebidas\');',
      solution: "UPDATE productos SET precio = precio * 1.03\nWHERE categoria_id = (SELECT id FROM categorias WHERE nombre = 'Bebidas');",
      check: function (db, ref) {
        const a = rows(db, 'SELECT id, precio FROM productos ORDER BY id'), b = rows(ref, 'SELECT p.id, p.precio, c.nombre FROM productos p JOIN categorias c ON c.id = p.categoria_id ORDER BY p.id');
        if (a.length !== b.length) return bad('Cambió la cantidad de productos.');
        for (let i = 0; i < a.length; i++) { const e = b[i][2] === 'Bebidas' ? b[i][1] * 1.03 : b[i][1]; if (!near(a[i][1], e)) return bad('El producto ' + a[i][0] + ' no tiene el precio esperado.'); }
        return ok('Solo las Bebidas subieron 3%.');
      }
    },
    {
      id: 'su-23', topic: 'ddl', nivel: 'Avanzado',
      enunciado: 'Crea la tabla pedidos_reorden (tienda_id, producto_id, cantidad) y llénala con INSERT ... SELECT con todo lo que está por debajo del punto de reorden (stock < punto_reorden). La cantidad a pedir es punto_reorden × 2 − stock.',
      pista: 'Primero CREATE TABLE pedidos_reorden (...); después INSERT INTO pedidos_reorden SELECT tienda_id, producto_id, punto_reorden * 2 - stock FROM inventario WHERE ...;',
      solution: 'CREATE TABLE pedidos_reorden (tienda_id INTEGER, producto_id INTEGER, cantidad INTEGER);\nINSERT INTO pedidos_reorden (tienda_id, producto_id, cantidad)\nSELECT tienda_id, producto_id, punto_reorden * 2 - stock\nFROM inventario\nWHERE stock < punto_reorden;',
      check: function (db) {
        let a; try { a = rows(db, 'SELECT tienda_id, producto_id, cantidad FROM pedidos_reorden ORDER BY tienda_id, producto_id'); } catch (e) { return bad('No existe la tabla pedidos_reorden con las columnas tienda_id, producto_id y cantidad.'); }
        const b = rows(db, 'SELECT tienda_id, producto_id, punto_reorden * 2 - stock FROM inventario WHERE stock < punto_reorden ORDER BY tienda_id, producto_id');
        if (a.length !== b.length) return bad('La tabla tiene ' + a.length + ' filas y se esperaban ' + b.length + '.');
        for (let i = 0; i < a.length; i++) if (a[i].join() !== b[i].join()) return bad('La fila ' + (i + 1) + ' no coincide. Revisa la fórmula de la cantidad.');
        return ok('Tabla creada con ' + a.length + ' pedidos de reorden.');
      }
    }
  ];

  /* ------------------------------------------------------------------ E-COMMERCE */
  const qEcom = [
    T('ec-1', 'sel', 'Básico', 'Lista los productos de la categoría Libros: nombre y precio, del más caro al más barato (empate por nombre).', "WHERE categoria = 'Libros' ORDER BY precio DESC, nombre.", "SELECT nombre, precio FROM productos WHERE categoria = 'Libros' ORDER BY precio DESC, nombre", true),
    T('ec-2', 'sel', 'Básico', 'Muestra los pedidos hechos por la App con el cupón VERANO15: id, cliente_id y fecha.', "canal = 'App' AND cupon = 'VERANO15'.", "SELECT id, cliente_id, fecha FROM pedidos WHERE canal = 'App' AND cupon = 'VERANO15'"),
    T('ec-3', 'ops', 'Básico', '¿Cuántos pedidos Cancelados no usaron cupón?', "cupon IS NULL AND estado = 'Cancelado'.", "SELECT COUNT(*) FROM pedidos WHERE cupon IS NULL AND estado = 'Cancelado'"),
    T('ec-4', 'ops', 'Básico', 'Lista los productos activos (activo = 1) con precio entre 1,000 y 2,500: nombre, categoría y precio.', 'precio BETWEEN 1000 AND 2500 AND activo = 1.', 'SELECT nombre, categoria, precio FROM productos WHERE precio BETWEEN 1000 AND 2500 AND activo = 1'),
    T('ec-5', 'agg', 'Básico', 'Calcula el total de pedidos, cuántos clientes distintos han comprado y la fecha del primer y del último pedido.', 'COUNT(*), COUNT(DISTINCT cliente_id), MIN(fecha), MAX(fecha).', 'SELECT COUNT(*), COUNT(DISTINCT cliente_id), MIN(fecha), MAX(fecha) FROM pedidos'),
    T('ec-6', 'grp', 'Básico', 'Cuenta los pedidos por estado, de mayor a menor cantidad (empate por estado).', 'GROUP BY estado ORDER BY COUNT(*) DESC, estado.', 'SELECT estado, COUNT(*) AS n FROM pedidos GROUP BY estado ORDER BY n DESC, estado', true),
    T('ec-7', 'grp', 'Intermedio', 'Lista los clientes con 10 pedidos o más: cliente_id y cantidad de pedidos.', 'HAVING COUNT(*) >= 10.', 'SELECT cliente_id, COUNT(*) FROM pedidos GROUP BY cliente_id HAVING COUNT(*) >= 10'),
    T('ec-8', 'join', 'Intermedio', 'Calcula los ingresos por categoría de los pedidos Entregados: categoría y suma de cantidad × precio_unitario, redondeada a 2.', 'Une pedido_items con pedidos (para el estado) y con productos (para la categoría).', "SELECT pr.categoria, ROUND(SUM(i.cantidad * i.precio_unitario), 2) FROM pedido_items i JOIN pedidos p ON p.id = i.pedido_id JOIN productos pr ON pr.id = i.producto_id WHERE p.estado = 'Entregado' GROUP BY pr.categoria"),
    T('ec-9', 'join', 'Intermedio', 'Lista los productos que nunca han recibido una reseña: id y nombre.', 'LEFT JOIN resenas y filtra donde la reseña es NULL.', 'SELECT p.id, p.nombre FROM productos p LEFT JOIN resenas r ON r.producto_id = p.id WHERE r.id IS NULL'),
    T('ec-10', 'fecha', 'Intermedio', 'Para cada transportista calcula los pedidos entregados y los días promedio de entrega (fecha_entrega − fecha_envio), redondeados a 1.', 'julianday(fecha_entrega) − julianday(fecha_envio) da los días. Solo filas con fecha_entrega.', 'SELECT transportista, COUNT(*), ROUND(AVG(julianday(fecha_entrega) - julianday(fecha_envio)), 1) FROM envios WHERE fecha_entrega IS NOT NULL GROUP BY transportista'),
    T('ec-11', 'sub', 'Intermedio', 'Lista los clientes cuyo gasto total en pedidos Entregados supera 50,000: nombre y gasto redondeado a 2.', 'Calcula el gasto por cliente en una subconsulta dentro del FROM y luego únela con clientes.', "SELECT c.nombre, ROUND(g.gasto, 2) FROM (SELECT p.cliente_id, SUM(i.cantidad * i.precio_unitario) AS gasto FROM pedidos p JOIN pedido_items i ON i.pedido_id = p.id WHERE p.estado = 'Entregado' GROUP BY p.cliente_id) g JOIN clientes c ON c.id = g.cliente_id WHERE g.gasto > 50000"),
    T('ec-12', 'cte', 'Avanzado', '¿Cuántos clientes hicieron su primer pedido en 2025 y volvieron a comprar en 2026?', 'Una CTE con la fecha del primer pedido de cada cliente; luego cuenta los que tienen algún pedido en 2026.', "WITH primero AS (SELECT cliente_id, MIN(fecha) AS f FROM pedidos GROUP BY cliente_id) SELECT COUNT(*) FROM primero WHERE f LIKE '2025%' AND cliente_id IN (SELECT cliente_id FROM pedidos WHERE fecha LIKE '2026%')"),
    T('ec-13', 'case', 'Básico', "Clasifica las reseñas: 4 o 5 estrellas 'Positiva', 3 'Neutral', 1 o 2 'Negativa'. Cuenta las reseñas de cada clase.", 'CASE WHEN estrellas >= 4 THEN ... GROUP BY clase.', "SELECT CASE WHEN estrellas >= 4 THEN 'Positiva' WHEN estrellas = 3 THEN 'Neutral' ELSE 'Negativa' END AS clase, COUNT(*) FROM resenas GROUP BY clase"),
    T('ec-14', 'case', 'Intermedio', 'Para cada canal (Web y App) muestra el total de pedidos y el porcentaje cancelado, redondeado a 1.', "SUM(CASE WHEN estado = 'Cancelado' THEN 1 ELSE 0 END) * 100.0 / COUNT(*).", "SELECT canal, COUNT(*), ROUND(SUM(CASE WHEN estado = 'Cancelado' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) FROM pedidos GROUP BY canal"),
    T('ec-15', 'fecha', 'Básico', 'Cuenta los pedidos de cada mes de 2026 (YYYY-MM), en orden de mes.', "strftime('%Y-%m', fecha) y WHERE fecha >= '2026-01-01'.", "SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) FROM pedidos WHERE fecha >= '2026-01-01' GROUP BY mes ORDER BY mes", true),
    T('ec-16', 'fecha', 'Intermedio', 'Lista los envíos que todavía no tienen fecha de entrega y los días que llevan en tránsito al 2026-12-01: pedido_id, fecha_envio y días (entero).', "CAST(julianday('2026-12-01') - julianday(fecha_envio) AS INTEGER).", "SELECT pedido_id, fecha_envio, CAST(julianday('2026-12-01') - julianday(fecha_envio) AS INTEGER) FROM envios WHERE fecha_entrega IS NULL"),
    T('ec-17', 'texto', 'Intermedio', 'Algunos emails tienen espacios y mayúsculas. Muestra el id y el email limpio (sin espacios a los lados y en minúsculas) solo de los clientes cuyo email necesita limpieza.', 'LOWER(TRIM(email)) y compara: WHERE email <> LOWER(TRIM(email)).', 'SELECT id, LOWER(TRIM(email)) FROM clientes WHERE email <> LOWER(TRIM(email))'),
    T('ec-18', 'texto', 'Avanzado', 'Cuenta los clientes por dominio de email (lo que va después de la @), usando el email ya limpio.', "SUBSTR(e, INSTR(e, '@') + 1) sobre LOWER(TRIM(email)).", "SELECT SUBSTR(LOWER(TRIM(email)), INSTR(LOWER(TRIM(email)), '@') + 1) AS dominio, COUNT(*) FROM clientes GROUP BY dominio"),
    T('ec-19', 'rank', 'Avanzado', 'Con RANK(), encuentra el producto más vendido (en unidades) de cada categoría. Si hay empate, muestra todos los empatados: categoría, nombre y unidades.', 'RANK() OVER (PARTITION BY categoria ORDER BY unidades DESC) y filtra rango = 1.', 'WITH u AS (SELECT pr.categoria, pr.nombre, SUM(i.cantidad) AS unidades FROM pedido_items i JOIN productos pr ON pr.id = i.producto_id GROUP BY pr.id), r AS (SELECT u.*, RANK() OVER (PARTITION BY categoria ORDER BY unidades DESC) AS rk FROM u) SELECT categoria, nombre, unidades FROM r WHERE rk = 1'),
    T('ec-20', 'anal', 'Avanzado', 'Para los clientes 1 a 5, muestra cada pedido (cliente_id, fecha) y los días transcurridos desde su pedido anterior (LAG). Ordena por cliente, fecha e id del pedido.', 'julianday(fecha) − julianday(LAG(fecha) OVER (PARTITION BY cliente_id ORDER BY fecha, id)).', 'SELECT cliente_id, fecha, julianday(fecha) - julianday(LAG(fecha) OVER (PARTITION BY cliente_id ORDER BY fecha, id)) FROM pedidos WHERE cliente_id BETWEEN 1 AND 5 ORDER BY cliente_id, fecha, id', true),
    T('ec-21', 'set', 'Intermedio', 'Lista los ids de los clientes que han escrito reseñas pero nunca han hecho una devolución (EXCEPT).', 'SELECT cliente_id FROM resenas EXCEPT SELECT cliente_id de los pedidos que tienen devolución.', 'SELECT cliente_id FROM resenas EXCEPT SELECT p.cliente_id FROM devoluciones d JOIN pedidos p ON p.id = d.pedido_id'),
    T('ec-25', 'agg', 'Intermedio', 'Calcula cuántas reseñas hay, el promedio de estrellas redondeado a 2 y cuántas reseñas tienen comentario.', 'COUNT(comentario) solo cuenta los valores que no son NULL; COUNT(*) cuenta todas las filas.', 'SELECT COUNT(*), ROUND(AVG(estrellas), 2), COUNT(comentario) FROM resenas'),
    T('ec-26', 'sub', 'Avanzado', 'Lista los pedidos cuyo valor (suma de cantidad × precio_unitario) es mayor que el valor promedio de todos los pedidos: pedido_id y valor redondeado a 2.', 'Calcula el valor por pedido en una subconsulta y compara con el promedio de esa misma subconsulta.', 'SELECT pedido_id, ROUND(SUM(cantidad * precio_unitario), 2) FROM pedido_items GROUP BY pedido_id HAVING SUM(cantidad * precio_unitario) > (SELECT AVG(v) FROM (SELECT SUM(cantidad * precio_unitario) AS v FROM pedido_items GROUP BY pedido_id))'),
    T('ec-27', 'cte', 'Intermedio', 'Con una CTE calcula el valor de cada pedido y luego el valor promedio del pedido (AOV) por mes de 2026, redondeado a 2, en orden de mes.', 'WITH v AS (SELECT pedido_id, SUM(...) AS valor FROM pedido_items GROUP BY pedido_id) y únela con pedidos para el mes.', "WITH v AS (SELECT pedido_id, SUM(cantidad * precio_unitario) AS valor FROM pedido_items GROUP BY pedido_id) SELECT strftime('%Y-%m', p.fecha) AS mes, ROUND(AVG(v.valor), 2) FROM v JOIN pedidos p ON p.id = v.pedido_id WHERE p.fecha >= '2026-01-01' GROUP BY mes ORDER BY mes", true),
    {
      id: 'ec-22', topic: 'dml', nivel: 'Intermedio',
      enunciado: 'Normaliza los emails en la tabla: actualiza todos los clientes para que el email quede sin espacios a los lados y en minúsculas.',
      pista: 'UPDATE clientes SET email = LOWER(TRIM(email));',
      solution: 'UPDATE clientes SET email = LOWER(TRIM(email));',
      check: function (db, ref) {
        if (one(db, 'SELECT COUNT(*) FROM clientes WHERE email <> LOWER(TRIM(email))') > 0) return bad('Todavía hay emails con espacios o mayúsculas.');
        const a = rows(db, 'SELECT email FROM clientes ORDER BY id'), b = rows(ref, 'SELECT LOWER(TRIM(email)) FROM clientes ORDER BY id');
        if (a.length !== b.length) return bad('Cambió la cantidad de clientes.');
        for (let i = 0; i < a.length; i++) if (a[i][0] !== b[i][0]) return bad('El email del cliente ' + (i + 1) + ' no es el esperado.');
        return ok('Todos los emails quedaron limpios.');
      }
    },
    {
      id: 'ec-23', topic: 'dml', nivel: 'Básico',
      enunciado: 'Borra las reseñas sin comentario (comentario vacío) que tengan menos de 3 estrellas. Las demás deben quedarse.',
      pista: 'DELETE FROM resenas WHERE comentario IS NULL AND estrellas < 3;',
      solution: 'DELETE FROM resenas WHERE comentario IS NULL AND estrellas < 3;',
      check: function (db, ref) {
        if (one(db, 'SELECT COUNT(*) FROM resenas WHERE comentario IS NULL AND estrellas < 3') > 0) return bad('Todavía quedan reseñas que cumplen la condición.');
        if (one(db, 'SELECT COUNT(*) FROM resenas') !== one(ref, 'SELECT COUNT(*) FROM resenas WHERE NOT (comentario IS NULL AND estrellas < 3)')) return bad('Se borraron reseñas que no debían borrarse.');
        return ok('Reseñas borradas correctamente.');
      }
    },
    {
      id: 'ec-24', topic: 'ddl', nivel: 'Intermedio',
      enunciado: 'Crea un índice compuesto llamado idx_pedidos_cliente_fecha sobre las columnas cliente_id y fecha de la tabla pedidos, en ese orden.',
      pista: 'CREATE INDEX idx_pedidos_cliente_fecha ON pedidos (cliente_id, fecha);',
      solution: 'CREATE INDEX idx_pedidos_cliente_fecha ON pedidos (cliente_id, fecha);',
      check: function (db) {
        if (!rows(db, 'PRAGMA index_list(pedidos)').some(r => r[1] === 'idx_pedidos_cliente_fecha')) return bad('No existe el índice idx_pedidos_cliente_fecha en pedidos.');
        const c = rows(db, 'PRAGMA index_info(idx_pedidos_cliente_fecha)').map(r => r[2]);
        if (c.join() !== 'cliente_id,fecha') return bad('El índice debe tener cliente_id y fecha, en ese orden.');
        return ok('Índice compuesto creado.');
      }
    }
  ];

  /* --------------------------------------------------------------------- CLÍNICA */
  const qClin = [
    T('cl-1', 'sel', 'Básico', 'Lista los médicos de Cardiología: nombre y tarifa_consulta.', "WHERE especialidad = 'Cardiología'.", "SELECT nombre, tarifa_consulta FROM medicos WHERE especialidad = 'Cardiología'"),
    T('cl-2', 'sel', 'Básico', 'Muestra los pacientes de Santiago con SENASA: nombre y fecha_nacimiento, del mayor al menor (empate por id).', "provincia = 'Santiago' AND aseguradora = 'SENASA' ORDER BY fecha_nacimiento, id.", "SELECT nombre, fecha_nacimiento FROM pacientes WHERE provincia = 'Santiago' AND aseguradora = 'SENASA' ORDER BY fecha_nacimiento, id", true),
    T('cl-3', 'ops', 'Básico', '¿Cuántos pacientes no tienen aseguradora?', 'aseguradora IS NULL.', 'SELECT COUNT(*) FROM pacientes WHERE aseguradora IS NULL'),
    T('cl-4', 'ops', 'Intermedio', 'Lista las citas Completadas de enero de 2026 entre las 08:00 y las 10:00 (inclusive): id, fecha y hora.', "fecha LIKE '2026-01%' y hora BETWEEN '08:00' AND '10:00'.", "SELECT id, fecha, hora FROM citas WHERE estado = 'Completada' AND fecha LIKE '2026-01%' AND hora BETWEEN '08:00' AND '10:00'"),
    T('cl-5', 'ops', 'Básico', "Lista sin repetir los diagnósticos respiratorios (código que empieza por 'J'): código y descripción.", "codigo_cie LIKE 'J%' con SELECT DISTINCT.", "SELECT DISTINCT codigo_cie, descripcion FROM diagnosticos WHERE codigo_cie LIKE 'J%'"),
    T('cl-6', 'agg', 'Intermedio', 'De las facturas pagadas, calcula el total facturado, lo cubierto por seguros y lo que pagaron los pacientes (monto − cubierto). Redondea a 2.', 'ROUND(SUM(monto), 2), ROUND(SUM(cubierto_seguro), 2), ROUND(SUM(monto - cubierto_seguro), 2) WHERE pagada = 1.', 'SELECT ROUND(SUM(monto), 2), ROUND(SUM(cubierto_seguro), 2), ROUND(SUM(monto - cubierto_seguro), 2) FROM facturas WHERE pagada = 1'),
    T('cl-7', 'grp', 'Básico', 'Cuenta las citas por estado.', 'GROUP BY estado.', 'SELECT estado, COUNT(*) FROM citas GROUP BY estado'),
    T('cl-8', 'grp', 'Intermedio', 'Lista los médicos con más de 400 citas Completadas: nombre y cantidad.', "Une citas con medicos, filtra estado = 'Completada' y usa HAVING COUNT(*) > 400.", "SELECT m.nombre, COUNT(*) FROM citas c JOIN medicos m ON m.id = c.medico_id WHERE c.estado = 'Completada' GROUP BY m.id HAVING COUNT(*) > 400"),
    T('cl-9', 'join', 'Intermedio', 'Muestra cada médico con el nombre de su jefe. Incluye a la directora, que no tiene jefe.', 'Auto-JOIN: medicos m LEFT JOIN medicos j ON j.id = m.jefe_id.', 'SELECT m.nombre, j.nombre FROM medicos m LEFT JOIN medicos j ON j.id = m.jefe_id'),
    T('cl-10', 'join', 'Intermedio', 'Calcula la facturación total por especialidad (suma de monto), de mayor a menor.', 'facturas → citas → medicos, agrupa por especialidad.', 'SELECT m.especialidad, SUM(f.monto) AS total FROM facturas f JOIN citas c ON c.id = f.cita_id JOIN medicos m ON m.id = c.medico_id GROUP BY m.especialidad ORDER BY total DESC', true),
    T('cl-11', 'sub', 'Intermedio', 'Lista los pacientes que nunca han tenido una cita: id y nombre.', 'WHERE id NOT IN (SELECT paciente_id FROM citas) o NOT EXISTS.', 'SELECT id, nombre FROM pacientes WHERE id NOT IN (SELECT paciente_id FROM citas)'),
    T('cl-12', 'cte', 'Avanzado', "Con una CTE calcula, para cada médico, las citas pasadas (sin contar las Programadas), cuántas fueron 'No asistió' y el porcentaje de inasistencia redondeado a 1: nombre, citas, ausencias y porcentaje.", "WITH t AS (SELECT medico_id, COUNT(*) AS citas, SUM(CASE WHEN estado = 'No asistió' THEN 1 ELSE 0 END) AS aus FROM citas WHERE estado <> 'Programada' GROUP BY medico_id).", "WITH t AS (SELECT medico_id, COUNT(*) AS citas, SUM(CASE WHEN estado = 'No asistió' THEN 1 ELSE 0 END) AS aus FROM citas WHERE estado <> 'Programada' GROUP BY medico_id) SELECT m.nombre, t.citas, t.aus, ROUND(t.aus * 100.0 / t.citas, 1) FROM t JOIN medicos m ON m.id = t.medico_id"),
    T('cl-13', 'case', 'Intermedio', "Agrupa a los pacientes por la edad que cumplen en 2026 (2026 menos el año de nacimiento): '0-14', '15-39', '40-64' y '65+'. Cuenta los pacientes de cada grupo.", "CASE con la edad calculada: 2026 - CAST(strftime('%Y', fecha_nacimiento) AS INTEGER).", "SELECT CASE WHEN 2026 - CAST(strftime('%Y', fecha_nacimiento) AS INTEGER) < 15 THEN '0-14' WHEN 2026 - CAST(strftime('%Y', fecha_nacimiento) AS INTEGER) < 40 THEN '15-39' WHEN 2026 - CAST(strftime('%Y', fecha_nacimiento) AS INTEGER) < 65 THEN '40-64' ELSE '65+' END AS grupo, COUNT(*) FROM pacientes GROUP BY grupo"),
    T('cl-14', 'fecha', 'Avanzado', "Para las facturas pagadas, calcula los días promedio entre la cita y el pago por aseguradora, redondeados a 1. Los pacientes sin aseguradora deben aparecer como 'Sin seguro'.", "COALESCE(p.aseguradora, 'Sin seguro') y julianday(f.fecha_pago) − julianday(c.fecha).", "SELECT COALESCE(p.aseguradora, 'Sin seguro') AS ars, ROUND(AVG(julianday(f.fecha_pago) - julianday(c.fecha)), 1) FROM facturas f JOIN citas c ON c.id = f.cita_id JOIN pacientes p ON p.id = c.paciente_id WHERE f.pagada = 1 GROUP BY ars"),
    T('cl-15', 'fecha', 'Básico', 'Lista los pacientes nacidos en la década de 1980 (de 1980 a 1989): nombre y fecha_nacimiento.', "fecha_nacimiento BETWEEN '1980-01-01' AND '1989-12-31'.", "SELECT nombre, fecha_nacimiento FROM pacientes WHERE fecha_nacimiento BETWEEN '1980-01-01' AND '1989-12-31'"),
    T('cl-16', 'texto', 'Intermedio', "Muestra el id y el nombre de cada médico sin el título 'Dr. ' o 'Dra. ' al inicio.", "REPLACE(REPLACE(nombre, 'Dra. ', ''), 'Dr. ', ''). Reemplaza primero 'Dra. '.", "SELECT id, REPLACE(REPLACE(nombre, 'Dra. ', ''), 'Dr. ', '') FROM medicos"),
    T('cl-17', 'rank', 'Avanzado', 'Para cada especialidad, encuentra al médico con más citas Completadas con ROW_NUMBER() (empate: menor id): especialidad, nombre y citas.', 'CTE con citas por médico; ROW_NUMBER() OVER (PARTITION BY especialidad ORDER BY citas DESC, id).', "WITH t AS (SELECT m.id, m.nombre, m.especialidad, COUNT(*) AS citas FROM citas c JOIN medicos m ON m.id = c.medico_id WHERE c.estado = 'Completada' GROUP BY m.id), r AS (SELECT t.*, ROW_NUMBER() OVER (PARTITION BY especialidad ORDER BY citas DESC, id) AS rn FROM t) SELECT especialidad, nombre, citas FROM r WHERE rn = 1"),
    T('cl-18', 'anal', 'Intermedio', 'Cuenta las citas Completadas por mes (YYYY-MM) y muestra también el acumulado del año, en orden de mes.', 'CTE por mes y SUM(n) OVER (ORDER BY mes).', "WITH m AS (SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) AS n FROM citas WHERE estado = 'Completada' GROUP BY mes) SELECT mes, n, SUM(n) OVER (ORDER BY mes) FROM m ORDER BY mes", true),
    T('cl-19', 'anal', 'Avanzado', 'Para el paciente 1, muestra la fecha de cada cita y los días desde su cita anterior (LAG), en orden de fecha y hora.', 'julianday(fecha) − julianday(LAG(fecha) OVER (ORDER BY fecha, hora)).', 'SELECT fecha, julianday(fecha) - julianday(LAG(fecha) OVER (ORDER BY fecha, hora)) FROM citas WHERE paciente_id = 1 ORDER BY fecha, hora', true),
    T('cl-20', 'set', 'Intermedio', 'Lista los códigos CIE que se diagnosticaron tanto en Medicina general como en Pediatría (INTERSECT).', 'Dos SELECT codigo_cie (uniendo diagnosticos → citas → medicos), uno por especialidad.', "SELECT d.codigo_cie FROM diagnosticos d JOIN citas c ON c.id = d.cita_id JOIN medicos m ON m.id = c.medico_id WHERE m.especialidad = 'Medicina general' INTERSECT SELECT d.codigo_cie FROM diagnosticos d JOIN citas c ON c.id = d.cita_id JOIN medicos m ON m.id = c.medico_id WHERE m.especialidad = 'Pediatría'"),
    T('cl-24', 'sub', 'Básico', 'Lista los médicos cuya tarifa de consulta es mayor que la tarifa promedio: nombre y tarifa_consulta.', 'tarifa_consulta > (SELECT AVG(tarifa_consulta) FROM medicos).', 'SELECT nombre, tarifa_consulta FROM medicos WHERE tarifa_consulta > (SELECT AVG(tarifa_consulta) FROM medicos)'),
    T('cl-25', 'rank', 'Intermedio', 'Con RANK(), muestra los pacientes que están entre los 5 primeros por cantidad de citas Completadas (si hay empate pueden salir más de 5): nombre, citas y puesto.', 'RANK() OVER (ORDER BY COUNT(*) DESC) junto con GROUP BY, dentro de una CTE; luego filtra puesto <= 5.', "WITH t AS (SELECT p.nombre, COUNT(*) AS citas, RANK() OVER (ORDER BY COUNT(*) DESC) AS puesto FROM citas c JOIN pacientes p ON p.id = c.paciente_id WHERE c.estado = 'Completada' GROUP BY p.id) SELECT nombre, citas, puesto FROM t WHERE puesto <= 5"),
    {
      id: 'cl-21', topic: 'dml', nivel: 'Básico',
      enunciado: "Registra una cita Programada para el paciente 25 con el médico 4 el 2026-12-22 a las 09:20. Usa el id 30001.",
      pista: "INSERT INTO citas (id, paciente_id, medico_id, fecha, hora, estado) VALUES (30001, 25, 4, '2026-12-22', '09:20', 'Programada');",
      solution: "INSERT INTO citas (id, paciente_id, medico_id, fecha, hora, estado)\nVALUES (30001, 25, 4, '2026-12-22', '09:20', 'Programada');",
      check: function (db) {
        const r = rows(db, 'SELECT paciente_id, medico_id, fecha, hora, estado FROM citas WHERE id = 30001');
        if (!r.length) return bad('No existe la cita 30001.');
        if (r[0].join('|') !== '25|4|2026-12-22|09:20|Programada') return bad('Algún dato de la cita no coincide con el enunciado.');
        return ok('Cita registrada.');
      }
    },
    {
      id: 'cl-22', topic: 'dml', nivel: 'Intermedio',
      enunciado: "Marca como pagadas todas las facturas pendientes (pagada = 0) con fecha de pago '2026-12-15'. Las que ya estaban pagadas no deben cambiar.",
      pista: "UPDATE facturas SET pagada = 1, fecha_pago = '2026-12-15' WHERE pagada = 0;",
      solution: "UPDATE facturas SET pagada = 1, fecha_pago = '2026-12-15' WHERE pagada = 0;",
      check: function (db, ref) {
        if (one(db, 'SELECT COUNT(*) FROM facturas WHERE pagada = 0') > 0) return bad('Todavía hay facturas pendientes.');
        const pend = rows(ref, 'SELECT id FROM facturas WHERE pagada = 0').map(r => r[0]);
        if (one(db, "SELECT COUNT(*) FROM facturas WHERE fecha_pago = '2026-12-15'") !== pend.length + one(ref, "SELECT COUNT(*) FROM facturas WHERE pagada = 1 AND fecha_pago = '2026-12-15'")) return bad("La fecha '2026-12-15' debe ponerse solo en las facturas que estaban pendientes.");
        const a = rows(db, 'SELECT id, fecha_pago FROM facturas WHERE id NOT IN (' + (pend.join(',') || '0') + ') ORDER BY id'), b = rows(ref, 'SELECT id, fecha_pago FROM facturas WHERE pagada = 1 ORDER BY id');
        for (let i = 0; i < a.length; i++) if (a[i][1] !== b[i][1]) return bad('Cambiaste la fecha de una factura que ya estaba pagada.');
        return ok(pend.length + ' facturas marcadas como pagadas.');
      }
    },
    {
      id: 'cl-23', topic: 'ddl', nivel: 'Intermedio',
      enunciado: 'Crea la vista v_citas_completadas con id, fecha, paciente (nombre del paciente), medico (nombre del médico) y especialidad, solo de las citas Completadas.',
      pista: 'CREATE VIEW v_citas_completadas AS SELECT c.id, c.fecha, p.nombre AS paciente, m.nombre AS medico, m.especialidad FROM ...',
      solution: "CREATE VIEW v_citas_completadas AS\nSELECT c.id, c.fecha, p.nombre AS paciente, m.nombre AS medico, m.especialidad\nFROM citas c\nJOIN pacientes p ON p.id = c.paciente_id\nJOIN medicos m ON m.id = c.medico_id\nWHERE c.estado = 'Completada';",
      check: function (db) {
        if (!one(db, "SELECT COUNT(*) FROM sqlite_master WHERE type = 'view' AND name = 'v_citas_completadas'")) return bad('No existe la vista v_citas_completadas.');
        let n; try { n = one(db, 'SELECT COUNT(*) FROM (SELECT id, fecha, paciente, medico, especialidad FROM v_citas_completadas)'); } catch (e) { return bad('La vista debe tener las columnas id, fecha, paciente, medico y especialidad.'); }
        const e = one(db, "SELECT COUNT(*) FROM citas WHERE estado = 'Completada'");
        if (n !== e) return bad('La vista tiene ' + n + ' filas y se esperaban ' + e + '.');
        return ok('Vista creada con ' + n + ' citas completadas.');
      }
    }
  ];

  /* ------------------------------------------------------------------- ensamblar */
  const D = LAB.dbs;
  D.acero.preguntas = D.acero.preguntas.concat(extraAcero);
  D.rrhh.preguntas = D.rrhh.preguntas.concat(extraRRHH);
  D.banco.preguntas = D.banco.preguntas.concat(extraBanco);
  Object.values(D).forEach(db => db.preguntas.forEach(q => { if (!q.topic) q.topic = MAP[q.id] || 'sel'; }));
  D.mlb = { nombre: 'Béisbol MLB', resumen: 'Temporada 2026 de ejemplo: equipos, jugadores, 300 juegos, bateo y pitcheo por juego.', preguntas: qMLB };
  D.super = { nombre: 'Supermercado RD', resumen: 'Cadena de 8 tiendas en RD: productos, clientes de fidelidad, 2,600 ventas e inventario.', preguntas: qSuper };
  D.ecom = { nombre: 'E-commerce', resumen: 'Tienda en línea: clientes de 7 países, pedidos, envíos, devoluciones y reseñas.', preguntas: qEcom };
  D.clinica = { nombre: 'Clínica', resumen: 'Centro médico en Santiago: médicos, pacientes, 2,200 citas, diagnósticos y facturas.', preguntas: qClin };
  D.acero.nombre = 'Planta de acero'; D.rrhh.nombre = 'Recursos humanos'; D.banco.nombre = 'Banco y riesgo';
  /* El nombre y la descripción de cada base salen de datos/*.js */
  Object.keys(D).forEach(k => { const d = root.LABDATOS && root.LABDATOS[k]; if (d) { D[k].nombre = d.nombre; D[k].resumen = d.resumen; D[k].color = d.color; } });
  LAB.order = ['mlb', 'super', 'ecom', 'clinica', 'banco', 'rrhh', 'acero'];
  LAB.topics = TOPICS;
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
