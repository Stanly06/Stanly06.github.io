/* ============================================================
   lecciones/comprobacion.js
   Para cada lección: objetivos ("Al terminar podrás…") y
   "Comprueba que entendiste": 2 preguntas de opción múltiple.
   Formato de cada pregunta: [pregunta, [opciones], índice correcto, explicación]
   ============================================================ */
(function (root) {
  'use strict';
  root.LAB.comprobacion = {
    intro: { obj: ['Explicar qué es una base de datos, una tabla, una fila y una columna.', 'Leer una consulta SELECT sencilla y saber qué devuelve.'], q: [
      ['¿Qué representa una fila en la tabla ventas?', ['Una columna de datos', 'Una venta', 'La base de datos completa'], 1, 'Cada fila es un registro: aquí, una venta. Las columnas son sus características (fecha, tienda...).'],
      ['¿Para qué sirve una llave primaria (id)?', ['Para identificar cada fila sin repetirse', 'Para ordenar la tabla', 'Para guardar contraseñas'], 0, 'La llave primaria identifica cada fila de forma única, como una cédula.']] },
    sel: { obj: ['Elegir columnas, filtrar filas con WHERE y ordenar con ORDER BY.', 'Quitar repetidos con DISTINCT y limitar con LIMIT.'], q: [
      ['¿En qué orden se escriben estas cláusulas?', ['SELECT, WHERE, FROM, ORDER BY', 'SELECT, FROM, WHERE, ORDER BY', 'FROM, SELECT, ORDER BY, WHERE'], 1, 'El orden correcto es SELECT → FROM → WHERE → ORDER BY → LIMIT.'],
      ['¿Qué hace ORDER BY precio DESC?', ['Ordena de menor a mayor', 'Ordena de mayor a menor', 'Filtra los precios altos'], 1, 'DESC es descendente: de mayor a menor. Sin DESC, ordena de menor a mayor.']] },
    ops: { obj: ['Combinar condiciones con AND, OR y paréntesis.', 'Usar IN, BETWEEN y LIKE para filtros más cortos.'], q: [
      ["¿Qué filas trae WHERE precio BETWEEN 100 AND 200?", ['De 101 a 199', 'De 100 a 200, incluyendo los extremos', 'Solo 100 y 200'], 1, 'BETWEEN incluye los dos extremos.'],
      ["¿Qué busca LIKE 'Arroz%'?", ['Textos que terminan en Arroz', 'Textos que empiezan con Arroz', "Exactamente 'Arroz%'"], 1, '% significa "cualquier texto". Al final, busca lo que empieza con Arroz.']] },
    agg: { obj: ['Resumir una tabla con COUNT, SUM, AVG, MIN y MAX.', 'Distinguir COUNT(*) de COUNT(columna) y COUNT(DISTINCT).'], q: [
      ['¿Cuál cuenta clientes distintos que compraron?', ['COUNT(*)', 'COUNT(cliente_id)', 'COUNT(DISTINCT cliente_id)'], 2, 'COUNT(DISTINCT x) cuenta valores diferentes, sin repetir.'],
      ['¿Qué hace AVG con los NULL?', ['Los cuenta como 0', 'Los ignora', 'Da error'], 1, 'Las funciones de agregación ignoran los NULL (excepto COUNT(*)).']] },
    grp: { obj: ['Calcular métricas por grupo con GROUP BY.', 'Filtrar grupos con HAVING y saber cuándo usar WHERE.'], q: [
      ['¿Cuál es la diferencia entre WHERE y HAVING?', ['Ninguna', 'WHERE filtra filas antes de agrupar; HAVING filtra grupos después', 'HAVING filtra filas antes de agrupar'], 1, 'WHERE actúa sobre filas; HAVING sobre los resultados de cada grupo.'],
      ['Para "tiendas con más de 2,000 ventas", ¿qué usas?', ['WHERE COUNT(*) > 2000', 'HAVING COUNT(*) > 2000', 'ORDER BY COUNT(*) > 2000'], 1, 'Las condiciones sobre agregados (COUNT, SUM...) van en HAVING.']] },
    null: { obj: ['Detectar valores vacíos con IS NULL.', 'Reemplazar NULL con COALESCE y evitar divisiones entre cero con NULLIF.'], q: [
      ['¿Cómo se buscan los clientes sin correo?', ['WHERE email = NULL', 'WHERE email IS NULL', "WHERE email = ''"], 1, '= NULL nunca es verdadero. Se usa IS NULL.'],
      ["¿Qué devuelve COALESCE(NULL, 'Sin dato')?", ['NULL', "'Sin dato'", 'Error'], 1, 'COALESCE devuelve el primer valor que no es NULL.']] },
    join: { obj: ['Unir tablas con INNER JOIN y LEFT JOIN.', 'Encontrar registros sin pareja (anti-join) y evitar duplicar filas.'], q: [
      ['¿Qué JOIN conserva todos los clientes, aunque no tengan pedidos?', ['INNER JOIN', 'LEFT JOIN desde clientes', 'CROSS JOIN'], 1, 'LEFT JOIN conserva todas las filas de la tabla de la izquierda.'],
      ['¿Cómo encuentras clientes SIN pedidos?', ['LEFT JOIN pedidos y WHERE pedidos.id IS NULL', 'INNER JOIN pedidos', 'WHERE cliente_id = 0'], 0, 'Es un anti-join: los que no encontraron pareja quedan con NULL del lado derecho.']] },
    case: { obj: ['Crear columnas con reglas usando CASE WHEN.', 'Contar condicionalmente con SUM(CASE ...).'], q: [
      ['Si ninguna condición del CASE se cumple y no hay ELSE, ¿qué devuelve?', ['0', 'NULL', 'Error'], 1, 'Sin ELSE, el resultado es NULL.'],
      ['¿Qué cuenta SUM(CASE WHEN estado = \'Mora\' THEN 1 ELSE 0 END)?', ['Todas las filas', 'Las filas en Mora', 'Los montos en Mora'], 1, 'Suma 1 por cada fila en Mora: es un conteo condicional.']] },
    fecha: { obj: ["Sacar año, mes o día de la semana con strftime.", 'Sumar días y calcular diferencias con date y julianday.'], q: [
      ["¿Qué devuelve strftime('%Y-%m', '2026-11-05')?", ["'2026-11'", "'11-2026'", "'2026'"], 0, '%Y es el año y %m el mes.'],
      ['¿Cómo calculas los días entre dos fechas en SQLite?', ['fecha2 - fecha1', 'julianday(fecha2) - julianday(fecha1)', 'DAYS(fecha1, fecha2)'], 1, 'julianday convierte la fecha en número de días; la resta da la diferencia.']] },
    texto: { obj: ['Limpiar textos con TRIM, LOWER y UPPER.', 'Cortar y buscar dentro de textos con SUBSTR e INSTR.'], q: [
      ["¿Qué devuelve LOWER(TRIM('  ANA@X.COM '))?", ["'ANA@X.COM'", "'ana@x.com'", "'  ana@x.com '"], 1, 'TRIM quita los espacios y LOWER pasa a minúsculas.'],
      ['¿Con qué operador se unen textos en SQLite?', ['+', '||', '&'], 1, '|| concatena textos en SQLite (y en el estándar SQL).']] },
    sub: { obj: ['Usar una consulta dentro de otra en WHERE, FROM y SELECT.', 'Comparar cada fila con un valor calculado (por ejemplo, el promedio).'], q: [
      ['"Productos más caros que el promedio" se resuelve con…', ['WHERE precio > AVG(precio)', 'WHERE precio > (SELECT AVG(precio) FROM productos)', 'HAVING precio > AVG(precio)'], 1, 'El promedio se calcula en una subconsulta y se compara en el WHERE.'],
      ['Una subconsulta en FROM debe…', ['Tener un alias', 'Devolver una sola fila', 'Usar GROUP BY'], 0, 'Funciona como una tabla temporal y necesita un nombre (alias).']] },
    exists: { obj: ['Preguntar si existe al menos una fila relacionada con EXISTS.', 'Encontrar lo que no tiene relación con NOT EXISTS.'], q: [
      ['¿Qué importa de las columnas que devuelve la subconsulta de EXISTS?', ['Mucho: deben coincidir', 'Nada: solo importa si hay filas', 'Debe devolver un número'], 1, 'EXISTS solo pregunta si hay al menos una fila; por eso se escribe SELECT 1.'],
      ['¿Por qué NOT EXISTS es más seguro que NOT IN?', ['Es más corto', 'NOT IN falla si la lista tiene un NULL', 'NOT IN no existe en SQLite'], 1, 'Si la subconsulta de NOT IN trae un NULL, el resultado queda vacío.']] },
    set: { obj: ['Juntar resultados con UNION y UNION ALL.', 'Comparar conjuntos con INTERSECT y EXCEPT.'], q: [
      ['¿Diferencia entre UNION y UNION ALL?', ['Ninguna', 'UNION quita repetidos; UNION ALL los deja', 'UNION ALL quita repetidos'], 1, 'UNION ALL es más rápido porque no busca repetidos.'],
      ['"Clientes de 2025 que no compraron en 2026" se resuelve con…', ['INTERSECT', 'EXCEPT', 'UNION'], 1, 'EXCEPT deja lo de la primera consulta que no está en la segunda.']] },
    cte: { obj: ['Escribir consultas por pasos con WITH.', 'Reutilizar un paso intermedio varias veces.'], q: [
      ['¿Qué es una CTE?', ['Una tabla permanente', 'Un paso con nombre que vive solo durante la consulta', 'Un índice'], 1, 'WITH nombre AS (...) crea un resultado temporal que puedes usar por su nombre.'],
      ['¿Ventaja principal de las CTE?', ['Siempre son más rápidas', 'Hacen la consulta más legible, paso a paso', 'Guardan datos para siempre'], 1, 'Su gran ventaja es la claridad: cada paso tiene nombre.']] },
    rank: { obj: ['Numerar y clasificar filas con ROW_NUMBER, RANK y DENSE_RANK.', 'Resolver "el top N por grupo" con PARTITION BY.'], q: [
      ['Con valores 100, 100, 90, ¿qué da RANK()?', ['1, 2, 3', '1, 1, 2', '1, 1, 3'], 2, 'RANK da el mismo puesto a los empates y salta el siguiente número.'],
      ['¿Qué hace PARTITION BY tienda_id?', ['Filtra una tienda', 'Reinicia el cálculo para cada tienda', 'Ordena por tienda'], 1, 'La ventana se calcula por separado en cada grupo.']] },
    anal: { obj: ['Comparar con la fila anterior o siguiente con LAG y LEAD.', 'Calcular acumulados y promedios móviles.'], q: [
      ['¿Qué trae LAG(monto) OVER (ORDER BY mes)?', ['El monto del mes siguiente', 'El monto del mes anterior', 'El total'], 1, 'LAG mira hacia atrás; LEAD hacia adelante.'],
      ['¿Cómo se hace un acumulado?', ['SUM(monto) OVER (ORDER BY mes)', 'SUM(monto) GROUP BY mes', 'COUNT(*) OVER ()'], 0, 'SUM con OVER y ORDER BY va sumando fila por fila.']] },
    frame: { obj: ['Repartir en grupos con NTILE y percentiles con PERCENT_RANK.', 'Controlar la ventana con ROWS BETWEEN.'], q: [
      ['¿Qué hace NTILE(4)?', ['Toma 4 filas', 'Reparte las filas en 4 grupos del mismo tamaño', 'Divide entre 4'], 1, 'Sirve para cuartiles.'],
      ["¿Qué define ROWS BETWEEN 6 PRECEDING AND CURRENT ROW?", ['Las 6 filas siguientes', 'Una ventana de 7 filas: 6 anteriores y la actual', 'Toda la tabla'], 1, 'Es la base de un promedio móvil de 7 días.']] },
    pivot: { obj: ['Pasar filas a columnas con SUM(CASE ...).', 'Juntar valores de un grupo en una celda con GROUP_CONCAT.'], q: [
      ['¿Cómo se hace un pivot en SQLite?', ['Con PIVOT', 'Con SUM(CASE WHEN ... THEN ... END) por cada columna', 'Con UNION'], 1, 'SQLite no tiene PIVOT: se arma una columna por caso con CASE.'],
      ['¿Qué devuelve GROUP_CONCAT(nombre, \', \')?', ['Una fila por nombre', 'Los nombres del grupo en una sola celda separados por comas', 'La cantidad de nombres'], 1, 'Junta los valores del grupo en un texto.']] },
    recur: { obj: ['Recorrer jerarquías (jefe → empleados) con WITH RECURSIVE.', 'Generar secuencias como calendarios.'], q: [
      ['¿Qué dos partes tiene una CTE recursiva?', ['SELECT y FROM', 'Una parte inicial y una parte que se llama a sí misma, unidas con UNION ALL', 'Dos tablas'], 1, 'La parte inicial arranca y la recursiva agrega filas hasta que se cumple la condición de parada.'],
      ['¿Qué pasa si la parte recursiva no tiene condición de parada?', ['Se detiene sola', 'Sigue para siempre (o hasta un límite)', 'Da 0 filas'], 1, 'Siempre incluye una condición (WHERE fecha < ... ) para terminar.']] },
    dml: { obj: ['Insertar, actualizar y borrar filas.', 'Proteger los cambios con WHERE y transacciones.'], q: [
      ['¿Qué pasa con UPDATE productos SET precio = 0; sin WHERE?', ['No hace nada', 'Cambia TODAS las filas', 'Da error'], 1, 'Sin WHERE, UPDATE y DELETE afectan toda la tabla.'],
      ['¿Qué conviene hacer antes de un DELETE importante?', ['Un SELECT con el mismo WHERE para ver qué se borrará', 'Nada', 'Borrar la tabla'], 0, 'Primero mira, después borra. Y mejor dentro de una transacción.']] },
    ddl: { obj: ['Crear tablas con tipos y reglas (PK, NOT NULL, CHECK).', 'Crear vistas e índices y saber para qué sirven.'], q: [
      ['¿Qué guarda una vista?', ['Una copia de los datos', 'Una consulta con nombre', 'Un índice'], 1, 'La vista se recalcula cada vez que la usas.'],
      ['¿Para qué sirve un índice?', ['Para encontrar filas sin leer toda la tabla', 'Para borrar duplicados', 'Para hacer copias'], 0, 'Como el índice de un libro: acelera las búsquedas.']] },
    upsert: { obj: ['Insertar o actualizar en un paso con ON CONFLICT.', 'Agrupar cambios en transacciones (BEGIN / COMMIT / ROLLBACK).'], q: [
      ['¿Qué necesita ON CONFLICT para funcionar?', ['Una llave primaria o índice único', 'Un trigger', 'Un GROUP BY'], 0, 'El "conflicto" se detecta contra una llave única.'],
      ['¿Qué hace ROLLBACK?', ['Guarda los cambios', 'Deshace los cambios desde el BEGIN', 'Borra la tabla'], 1, 'La transacción es de todo o nada.']] },
    trigger: { obj: ['Ejecutar acciones automáticas al insertar, actualizar o borrar.', 'Usar triggers para auditoría y validaciones.'], q: [
      ['¿Cuándo se ejecuta un trigger AFTER INSERT?', ['Cuando tú lo llamas', 'Automáticamente después de cada INSERT en la tabla', 'Una vez al día'], 1, 'Los triggers reaccionan solos a eventos.'],
      ['Un uso común de los triggers es…', ['Guardar un historial de cambios (auditoría)', 'Ordenar resultados', 'Crear índices'], 0, 'Registrar quién cambió qué y cuándo.']] },
    perf: { obj: ['Leer un plan de ejecución con EXPLAIN QUERY PLAN.', 'Crear el índice que necesita una consulta.'], q: [
      ['En el plan, ¿qué significa SCAN ventas?', ['Usa un índice', 'Lee toda la tabla', 'Borra la tabla'], 1, 'SCAN recorre todas las filas; SEARCH ... USING INDEX usa un índice.'],
      ["¿Por qué WHERE strftime('%Y', fecha) = '2026' puede ser lento?", ['Por el texto', 'La función sobre la columna impide usar el índice', 'Porque 2026 es grande'], 1, "Usa un rango: fecha >= '2026-01-01' AND fecha < '2027-01-01'."]] },
    quality: { obj: ['Detectar nulos, duplicados y valores fuera de rango con SQL.', 'Escribir consultas de control que devuelvan 0 cuando todo está bien.'], q: [
      ['¿Cómo detectas correos duplicados?', ['GROUP BY email HAVING COUNT(*) > 1', 'WHERE email IS NULL', 'ORDER BY email'], 0, 'Agrupa por el valor y quédate con los grupos de más de una fila.'],
      ['¿Qué se compara en una reconciliación?', ['Conteos y sumas entre origen y destino', 'Colores del reporte', 'Nombres de columnas'], 0, 'Si entraron 60,000 filas, deben salir 60,000.']] },
    depat: { obj: ['Aplicar carga incremental con watermark.', 'Deduplicar y cargar de forma idempotente.'], q: [
      ['¿Qué es un watermark?', ['Un logo', 'El último valor cargado, desde donde sigue la próxima carga', 'Un índice'], 1, 'Se guarda al final de una carga exitosa.'],
      ['¿Qué significa que una carga sea idempotente?', ['Que es rápida', 'Que repetirla deja el mismo resultado', 'Que no usa índices'], 1, 'Así un reintento no duplica datos.']] },
    modelo: { obj: ['Diseñar un esquema estrella con hechos y dimensiones.', 'Definir la granularidad y evitar la trampa de multiplicación.'], q: [
      ['¿Qué va en una tabla de hechos?', ['Descripciones como nombre y ciudad', 'Medidas (montos, cantidades) y llaves de dimensiones', 'Solo fechas'], 1, 'Las descripciones van en las dimensiones.'],
      ['¿Qué es la granularidad?', ['El tamaño de la tabla', 'Lo que representa una fila de la tabla de hechos', 'La cantidad de índices'], 1, 'Por ejemplo: "una fila por línea de venta".']] },
    scd: { obj: ['Diferenciar SCD tipo 1, 2 y 3.', 'Consultar "en el tiempo" con fechas de vigencia.'], q: [
      ['¿Qué tipo de SCD guarda toda la historia con filas nuevas?', ['Tipo 1', 'Tipo 2', 'Tipo 3'], 1, 'Tipo 2 cierra la fila vieja y agrega una nueva.'],
      ['En un SCD 2, ¿cómo encuentras la fila vigente?', ['vigente_hasta IS NULL', 'id = 1', 'ORDER BY id'], 0, 'La fila abierta (sin fecha de fin) es la vigente.']] },
    merge: { obj: ['Aplicar un lote con MERGE/UPSERT sin duplicar.', 'Reconstruir estados con un registro de cambios (CDC).'], q: [
      ['¿Qué haces antes del MERGE si el lote trae duplicados?', ['Nada', 'Quedarte con la versión más reciente de cada llave (ROW_NUMBER)', 'Borrar el destino'], 1, 'En Databricks y Snowflake el MERGE falla si dos filas del lote chocan con la misma fila.'],
      ['¿Qué es CDC?', ['Un tipo de índice', 'Un registro de cada cambio (insertar, actualizar, borrar)', 'Una vista'], 1, 'Change Data Capture.']] },
    plan: { obj: ['Elegir el orden de columnas de un índice compuesto.', 'Usar índices de cobertura y parciales.'], q: [
      ['Para WHERE tienda_id = 3 AND fecha > ..., el índice ideal es…', ['(fecha, tienda_id)', '(tienda_id, fecha)', '(fecha)'], 1, 'Primero las columnas con =, después la del rango.'],
      ['¿Qué es un índice de cobertura?', ['Uno que tiene todas las columnas que usa la consulta', 'Uno muy grande', 'Uno con WHERE'], 0, 'La consulta se responde sin leer la tabla.']] },
    tests: { obj: ['Escribir pruebas unique, not_null, accepted_values y relationships.', 'Reforzar un contrato de datos con CHECK, UNIQUE y NOT NULL.'], q: [
      ['Una prueba de datos pasa cuando…', ['Devuelve 0 filas que fallan', 'Devuelve muchas filas', 'Tarda poco'], 0, 'La consulta busca filas malas: 0 = todo bien.'],
      ['¿Qué revisa la frescura?', ['Que los datos estén al día', 'Que no haya NULL', 'Que los ids sean únicos'], 0, 'Si la última venta es de hace 5 días, algo falló.']] },
    lake: { obj: ['Explicar bronze, silver y gold.', 'Elegir particiones y detectar archivos pequeños y sesgo.'], q: [
      ['¿Qué capa guarda los datos tal como llegaron?', ['Gold', 'Silver', 'Bronze'], 2, 'Bronze es la copia fiel del origen.'],
      ['¿Por qué no particionar por cliente_id?', ['Porque crea demasiados archivos pequeños', 'Porque es texto', 'Porque Spark no lo permite'], 0, 'Particiona por columnas con pocos valores distintos, como la fecha.']] },
    diseno: { obj: ['Diseñar una carga incremental con tabla de control.', 'Medir un SLA y explicar batch vs streaming.'], q: [
      ['¿Cuándo se actualiza el watermark?', ['Al inicio de la carga', 'Al final, cuando la carga terminó bien', 'Nunca'], 1, 'Si se actualiza antes y la carga falla, se pierden datos.'],
      ['¿Qué es un SLA?', ['Un lenguaje', 'Una promesa medible, por ejemplo "datos listos a las 7:00 a. m."', 'Un tipo de tabla'], 1, 'Service Level Agreement.']] },
    metodo: { obj: ['Seguir un método para resolver un reto de SQL en vivo.', 'Explicar tu razonamiento mientras escribes.'], q: [
      ['¿Qué haces primero en un live coding?', ['Escribir la consulta completa', 'Entender el problema y preguntar por casos raros', 'Optimizar'], 1, 'Entender, ejemplo, plan, código y prueba.'],
      ['Si te trabas, conviene…', ['Quedarte callado', 'Resolver una versión simple que funcione y luego mejorarla', 'Abandonar'], 1, 'Una solución correcta simple vale más que una perfecta sin terminar.']] },
    entrevista: { obj: ['Reconocer los patrones clásicos: top N por grupo, rachas, duplicados.', 'Elegir la herramienta SQL adecuada para cada patrón.'], q: [
      ['"El producto más vendido de cada tienda" se resuelve con…', ['ORDER BY y LIMIT 1', 'ROW_NUMBER() OVER (PARTITION BY tienda ...) = 1', 'MAX(producto)'], 1, 'LIMIT 1 da uno solo en total, no uno por tienda.'],
      ['¿Qué técnica sirve para encontrar días consecutivos?', ['Restar a la fecha un ROW_NUMBER: las rachas quedan con el mismo grupo', 'UNION', 'LIKE'], 0, 'Es el truco de "gaps and islands".']] },
    teoria: { obj: ['Responder preguntas teóricas frecuentes de SQL.', 'Explicar conceptos con ejemplos propios.'], q: [
      ['¿Diferencia entre DELETE y TRUNCATE (en otros motores)?', ['Ninguna', 'TRUNCATE vacía toda la tabla de golpe; DELETE puede filtrar con WHERE', 'DELETE borra la tabla'], 1, 'DROP elimina la tabla completa con su estructura.'],
      ['¿Qué es normalizar?', ['Ordenar datos', 'Separar los datos en tablas para no repetir información', 'Poner todo en minúsculas'], 1, 'Evita repetir datos y errores de actualización.']] },
    sistema: { obj: ['Diseñar una plataforma de datos de punta a punta.', 'Explicar compromisos: volumen, latencia, costos y gobierno.'], q: [
      ['¿Qué preguntas primero en una entrevista de diseño?', ['La herramienta favorita del entrevistador', 'Requisitos: quién usa los datos, cada cuánto y cuánto volumen', 'El salario'], 1, 'Los requisitos guían todas las decisiones.'],
      ['Para BI se recomienda…', ['Copo de nieve siempre', 'Esquema estrella', 'Una sola tabla gigante'], 1, 'Menos JOINs y más fácil para el analista; Power BI recomienda estrella.']] },
    disenosis: { obj: ['Hacer las preguntas correctas al negocio antes de construir (objetivo, fuentes, frecuencia, volumen, calidad, SLA, seguridad).', 'Convertir esas respuestas en decisiones de diseño: batch o streaming, completa o incremental, arquitectura y costos.'], q: [
      ['El gerente revisa el reporte una vez al día a las 8:00 a. m. ¿Qué diseño conviene?', ['Streaming en tiempo real', 'Un proceso batch nocturno con SLA antes de las 8:00', 'Recargar todo cada minuto'], 1, 'La latencia la define la necesidad del negocio; batch es más simple y barato.'],
      ['Una tabla grande cuyos registros se actualizan y se borran con frecuencia se carga mejor con…', ['Carga completa cada hora', 'CDC (captura de cambios) y MERGE', 'Solo INSERT de filas nuevas'], 1, 'CDC captura actualizaciones y borrados sin releer toda la tabla.']] },
    casos: { obj: ['Resolver un caso de diseño completo en 45 minutos y en el orden esperado.', 'Autoevaluarte con una rúbrica y saber qué te falta para el nivel senior.'], q: [
      ['¿Qué haces en los primeros 5 minutos de una entrevista de diseño?', ['Dibujar la arquitectura', 'Preguntar requisitos y decir tus supuestos en voz alta', 'Elegir la herramienta'], 1, 'Sin requisitos no puedes justificar ninguna decisión.'],
      ['En el caso de pagos con fraude, ¿por qué se justifica streaming?', ['Porque es más moderno', 'Porque el valor está en alertar en segundos', 'Porque el volumen es enorme'], 1, 'La latencia la pide el negocio; el volumen era manejable.']] },
    simulador: { obj: ['Resolver retos y un caso de diseño con tiempo y sin ayuda.', 'Medir tu nivel con un puntaje y repasar lo que falló.'], q: [
      ['Si te trabas en un reto durante una entrevista, conviene…', ['Quedarte en él hasta resolverlo', 'Explicar tu enfoque, pasar al siguiente y volver si queda tiempo', 'Abandonar la entrevista'], 1, 'Administrar el tiempo también se evalúa.'],
      ['¿Cuándo subir del nivel semi-senior al senior en el simulador?', ['Después del primer intento', 'Cuando superes 85% dos veces seguidas', 'Nunca'], 1, 'Dos resultados seguidos muestran que no fue suerte.']] },
    preguntas30: { obj: ['Responder las preguntas más frecuentes de Data Engineer y Data Analyst con respuesta, porqué y ejemplo.', 'Contar tu experiencia con estructura (STAR) y evitar los errores típicos.'], q: [
      ['¿Qué significa que un pipeline sea idempotente?', ['Que corre muy rápido', 'Que correrlo varias veces con la misma entrada deja el mismo resultado', 'Que nunca falla'], 1, 'Se logra con MERGE por llave, deduplicación y reemplazo de particiones.'],
      ['Las ventas cayeron 20% esta semana. ¿Qué revisas primero?', ['Que el dato esté completo (carga, días faltantes, definiciones)', 'La competencia', 'Bajar los precios'], 0, 'Primero confirmas que la caída es real; luego descompones y segmentas.']] }
  };
})(typeof window !== 'undefined' ? window : globalThis);
