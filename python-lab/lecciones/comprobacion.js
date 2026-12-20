/* ============================================================
   lecciones/comprobacion.js
   Para cada lección: objetivos ("Al terminar podrás…") y
   "Comprueba que entendiste": 2 preguntas de opción múltiple.
   Formato de cada pregunta: [pregunta, [opciones], índice correcto, explicación]
   ============================================================ */
(function (root) {
  'use strict';
  root.LAB.comprobacion = {
    intro: { obj: ['Ejecutar tu primer código y ver el resultado.', 'Saber qué tablas tienes disponibles como DataFrames.'], q: [
      ['¿Qué se muestra automáticamente al ejecutar?', ['Todas las variables', 'El valor de la última línea, si es una expresión', 'Nada, siempre hay que usar print'], 1, 'Como en Jupyter: la última línea se muestra sola.'],
      ['¿Cómo entregas la respuesta de un reto?', ['Con print', 'Guardándola en la variable resultado', 'Copiándola al chat'], 1, 'El laboratorio compara tu variable resultado con la esperada.']] },
    var: { obj: ['Reconocer los tipos int, float, str y bool.', 'Convertir textos a números y hacer operaciones.'], q: [
      ['¿Qué devuelve int("12") + 3?', ['"123"', '15', 'Error'], 1, 'int convierte el texto en número antes de sumar.'],
      ['¿Qué da 7 // 2?', ['3.5', '3', '1'], 1, '// es división entera; % da el residuo (1).']] },
    texto: { obj: ['Limpiar textos con strip, lower y replace.', 'Armar mensajes con f-strings.'], q: [
      ['Después de correo.lower(), ¿cambió la variable correo?', ['Sí', 'No: devuelve un texto nuevo que hay que guardar', 'Solo si es mayúscula'], 1, 'Los textos no se modifican; guarda el resultado: correo = correo.lower().'],
      ['¿Qué imprime f"{1234.5:,.2f}"?', ['1234.5', '1,234.50', '1.234,50'], 1, ', agrega separador de miles y .2f deja 2 decimales.']] },
    listas: { obj: ['Crear, recorrer y ordenar listas.', 'Usar posiciones y rebanadas.'], q: [
      ['¿Cuál es el último elemento de lista?', ['lista[0]', 'lista[-1]', 'lista[len(lista)]'], 1, 'Las posiciones negativas cuentan desde el final.'],
      ['¿Qué devuelve sorted(lista)?', ['La misma lista ordenada', 'Una lista nueva ordenada', 'None'], 1, 'sorted crea una copia; lista.sort() ordena la misma lista.']] },
    dict: { obj: ['Buscar valores por llave en un diccionario.', 'Quitar repetidos y comparar grupos con conjuntos.'], q: [
      ['¿Qué hace d.get("sal", 0) si "sal" no existe?', ['Da KeyError', 'Devuelve 0', 'Agrega "sal"'], 1, 'get lee sin error y devuelve el valor por defecto.'],
      ['¿Qué devuelve {1, 2, 3} - {2, 3, 4}?', ['{1}', '{4}', '{1, 4}'], 0, 'La diferencia deja lo que está en el primero y no en el segundo.']] },
    cond: { obj: ['Tomar decisiones con if, elif y else.', 'Combinar condiciones con and, or y not.'], q: [
      ['¿Qué define qué líneas pertenecen a un if?', ['Las llaves {}', 'La sangría (espacios al inicio)', 'El punto y coma'], 1, 'En Python la sangría es parte del código.'],
      ['Con elif, si se cumplen dos condiciones, ¿cuántos bloques corren?', ['Los dos', 'Solo el primero que se cumple', 'Ninguno'], 1, 'Por eso se ordenan de la más estricta a la más amplia.']] },
    bucles: { obj: ['Repetir acciones con for y while.', 'Usar range, enumerate, break y continue.'], q: [
      ['¿Qué números genera range(3)?', ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3'], 1, 'Empieza en 0 y termina antes del 3.'],
      ['¿Cuál es el riesgo de un while?', ['Que sea lento', 'Que nunca termine si la condición no cambia', 'Ninguno'], 1, 'Algo dentro del bucle debe hacer que la condición deje de cumplirse.']] },
    func: { obj: ['Escribir funciones con parámetros y return.', 'Usar valores por defecto y lambdas.'], q: [
      ['¿Qué devuelve una función sin return?', ['0', 'None', 'Error'], 1, 'Sin return, Python devuelve None.'],
      ['¿Diferencia entre print y return?', ['Ninguna', 'print muestra; return entrega el valor para usarlo después', 'return muestra en pantalla'], 1, 'Las funciones útiles devuelven valores.']] },
    compr: { obj: ['Crear listas y diccionarios en una línea.', 'Filtrar dentro de una comprensión.'], q: [
      ['¿Qué devuelve [x * 2 for x in [1, 2, 3] if x > 1]?', ['[2, 4, 6]', '[4, 6]', '[2, 3]'], 1, 'Filtra los mayores que 1 y los multiplica por 2.'],
      ['¿Cuándo NO usar una comprensión?', ['Nunca', 'Cuando la lógica es larga y deja de leerse en una línea', 'Con números'], 1, 'Si no se entiende de un vistazo, usa un for normal.']] },
    errores: { obj: ['Atrapar errores esperados con try / except.', 'Lanzar errores propios con raise.'], q: [
      ['¿Por qué no usar except: sin tipo?', ['Es lento', 'Atrapa todo y esconde errores reales', 'No funciona'], 1, 'Atrapa solo los errores que esperas, como ValueError.'],
      ['¿Cuándo se ejecuta finally?', ['Solo si hubo error', 'Siempre', 'Nunca'], 1, 'Sirve para cerrar archivos o conexiones.']] },
    fechas: { obj: ['Convertir textos en fechas.', 'Sumar días y calcular diferencias.'], q: [
      ['¿Qué devuelve (date(2026, 12, 15) - date(2026, 12, 1)).days?', ['14', '15', '"14 days"'], 0, 'La resta da un timedelta; .days da el número de días.'],
      ['¿Qué formato es el más seguro para guardar fechas?', ['DD/MM/AAAA', 'AAAA-MM-DD (ISO)', 'MM/DD/AA'], 1, 'Se ordena bien como texto y no tiene ambigüedad.']] },
    df: { obj: ['Conocer una tabla con shape, dtypes, head y describe.', 'Contar valores con value_counts y nunique.'], q: [
      ['¿Cómo pides dos columnas de un DataFrame?', ['df["a", "b"]', 'df[["a", "b"]]', 'df.a.b'], 1, 'Se pasan como una lista: dobles corchetes.'],
      ['¿Qué devuelve df.shape?', ['Las columnas', '(filas, columnas)', 'Los tipos'], 1, 'Una tupla con la cantidad de filas y de columnas.']] },
    filtro: { obj: ['Filtrar filas con máscaras, loc y query.', 'Combinar condiciones con &, | y ~.'], q: [
      ['¿Cómo se escribe "tienda 3 Y método Tarjeta"?', ['df[df.tienda_id == 3 and df.metodo_pago == "Tarjeta"]', 'df[(df.tienda_id == 3) & (df.metodo_pago == "Tarjeta")]', 'df[df.tienda_id == 3, df.metodo_pago == "Tarjeta"]'], 1, 'En pandas se usa & con paréntesis en cada condición.'],
      ['¿Cómo filtras las celdas vacías de email?', ['df[df.email == None]', 'df[df["email"].isna()]', 'df[df.email == ""]'], 1, 'Se usa isna(); comparar con None no funciona.']] },
    cols: { obj: ['Crear columnas calculadas sin bucles.', 'Ordenar, renombrar y encadenar pasos con assign.'], q: [
      ['¿Qué es vectorizar?', ['Usar un for', 'Operar toda la columna de una vez', 'Convertir a lista'], 1, 'Es mucho más rápido que recorrer fila por fila.'],
      ['¿sort_values cambia el DataFrame original?', ['Sí', 'No, devuelve uno nuevo que hay que guardar', 'Solo con ascending=False'], 1, 'Guarda el resultado: df = df.sort_values(...).']] },
    grupo: { obj: ['Calcular métricas por grupo con groupby y agg.', 'Usar transform para devolver un valor por fila.'], q: [
      ['¿Qué hace as_index=False en groupby?', ['Quita el índice', 'Deja el grupo como columna normal', 'Ordena'], 1, 'Igual que hacer reset_index() después.'],
      ['¿Para qué sirve transform?', ['Para cambiar tipos', 'Para tener el resultado del grupo en cada fila original', 'Para unir tablas'], 1, 'Es como una función de ventana con PARTITION BY.']] },
    merge: { obj: ['Unir tablas con merge y elegir el tipo de unión.', 'Detectar multiplicación de filas y anti-joins.'], q: [
      ['¿Qué how conserva todas las filas de la tabla izquierda?', ['inner', 'left', 'outer'], 1, 'how="left" es el LEFT JOIN.'],
      ['¿Qué revisas después de un merge?', ['El color', 'La cantidad de filas antes y después', 'Nada'], 1, 'Si crecieron sin razón, la llave se repetía.']] },
    limpieza: { obj: ['Tratar nulos y duplicados.', 'Normalizar textos y convertir tipos sin errores.'], q: [
      ['¿Qué hace pd.to_numeric(s, errors="coerce")?', ['Da error con textos', 'Convierte y deja NaN lo que no es número', 'Borra la columna'], 1, 'Así una celda rara no detiene todo.'],
      ['¿Por qué no rellenar ingresos vacíos con 0 sin pensar?', ['Ocupa memoria', 'Distorsiona promedios: un dato desconocido no es 0', 'No se puede'], 1, 'Decide según el significado del dato.']] },
    tiempo: { obj: ['Convertir fechas con to_datetime y usar .dt.', 'Agrupar por periodos con resample.'], q: [
      ['¿Qué necesita resample?', ['Que la fecha sea el índice', 'Un groupby antes', 'Una columna de texto'], 0, 'Se usa set_index("fecha") antes.'],
      ['¿Qué da (fecha2 - fecha1).dt.days en una columna?', ['Los días entre fechas', 'El día del mes', 'Un error'], 0, 'La resta da Timedelta; .dt.days lo vuelve número.']] },
    pivot: { obj: ['Armar tablas dinámicas con pivot_table y crosstab.', 'Pasar de formato ancho a largo con melt.'], q: [
      ['¿Qué parámetro va en las filas de pivot_table?', ['columns', 'index', 'values'], 1, 'index = filas, columns = columnas, values = qué se calcula.'],
      ['¿Qué formato prefiere Power BI?', ['Ancho (pivot)', 'Largo (una fila por combinación)', 'Ninguno'], 1, 'melt lo convierte a formato largo.']] },
    ventana: { obj: ['Comparar con la fila anterior con shift y pct_change.', 'Calcular acumulados, promedios móviles y rankings.'], q: [
      ['¿Qué debes hacer antes de shift?', ['Nada', 'Ordenar por fecha', 'Quitar nulos'], 1, 'La "fila anterior" depende del orden.'],
      ['¿Equivalente de LAG en pandas?', ['shift(1)', 'diff()', 'cumsum()'], 0, 'shift(1) trae el valor de la fila anterior.']] },
    vector: { obj: ['Aplicar reglas de negocio con np.where y np.select.', 'Crear rangos con pd.cut y traducir valores con map.'], q: [
      ['¿Por qué evitar apply en tablas grandes?', ['No existe', 'Corre fila por fila en Python y es lento', 'No acepta funciones'], 1, 'Las operaciones vectorizadas corren en C.'],
      ['¿Qué pasa con un valor que no está en el diccionario de map?', ['Queda igual', 'Queda NaN', 'Da error'], 1, 'Revisa los NaN después de un map.']] },
    graf: { obj: ['Elegir el gráfico correcto para cada pregunta.', 'Poner títulos que digan la conclusión.'], q: [
      ['Para ver cambios en el tiempo usas…', ['Pastel', 'Línea', 'Histograma'], 1, 'Barras para comparar categorías; líneas para el tiempo.'],
      ['¿Un buen título de gráfico…', ['Describe los ejes', 'Dice la conclusión', 'Es corto siempre'], 1, '"Naco vende el doble que el promedio" comunica más.']] },
    numpy: { obj: ['Operar arreglos de NumPy.', 'Calcular promedio, mediana, percentiles y desviación.'], q: [
      ['Si el promedio es mucho mayor que la mediana…', ['Los datos son simétricos', 'Hay pocos valores muy altos (sesgo a la derecha)', 'Hay un error'], 1, 'Reporta también la mediana.'],
      ['¿Qué dice el percentil 90?', ['El 90% de los datos queda por debajo de ese valor', 'El 90% del total', 'El valor máximo'], 0, 'Sirve para entender los extremos.']] },
    eda: { obj: ['Explorar un dataset nuevo con una lista de revisión.', 'Reportar hallazgos y problemas de calidad.'], q: [
      ['¿Qué haces primero con un dataset nuevo?', ['Un gráfico bonito', 'Revisar tamaño, tipos, nulos y duplicados', 'Entrenar un modelo'], 1, 'Sin conocer la calidad, las conclusiones pueden estar mal.'],
      ['¿Qué es un registro "huérfano"?', ['Una fila sin columnas', 'Una fila cuya llave foránea no existe en la otra tabla', 'Un duplicado'], 1, 'Por ejemplo, un pedido con un cliente_id que no está en clientes.']] },
    kpi: { obj: ['Calcular KPIs: ventas, transacciones, ticket y crecimiento.', 'Comparar contra el mes anterior y contra la meta.'], q: [
      ['¿Cómo se calcula el ticket promedio?', ['Promedio de las líneas', 'Ventas ÷ transacciones', 'Ventas ÷ clientes'], 1, 'Es el valor promedio por transacción.'],
      ['¿Qué significa MoM?', ['Month over Month: cambio contra el mes anterior', 'Meta del mes', 'Mediana'], 0, 'YoY compara contra el mismo mes del año pasado.']] },
    cohorte: { obj: ['Agrupar clientes por mes de inicio.', 'Medir la retención en los meses siguientes.'], q: [
      ['¿Qué es una cohorte?', ['Un tipo de gráfico', 'Un grupo de clientes que empezó en el mismo periodo', 'Una tabla dinámica'], 1, 'Por ejemplo, los que compraron por primera vez en enero.'],
      ['¿Cómo se calcula la cohorte de cada cliente?', ['groupby("cliente_id")["mes"].transform("min")', 'max de la fecha', 'value_counts'], 0, 'Es el mes de su primera compra.']] },
    rfm: { obj: ['Calcular recencia, frecuencia y monto por cliente.', 'Puntuar con quintiles y convertirlo en segmentos.'], q: [
      ['¿Una recencia alta es buena o mala?', ['Buena', 'Mala: hace mucho que no compra', 'No importa'], 1, 'Por eso las etiquetas de R se invierten.'],
      ['¿Qué hace pd.qcut(x, 5)?', ['5 rangos del mismo ancho', '5 grupos con la misma cantidad de filas', 'Toma 5 filas'], 1, 'Son quintiles.']] },
    pareto: { obj: ['Ordenar y calcular el porcentaje acumulado.', 'Clasificar en A, B y C.'], q: [
      ['¿Qué productos son clase A?', ['Los más baratos', 'Los que suman el primer 80% de las ventas', 'Los primeros del catálogo'], 1, 'B hasta 95% y C el resto.'],
      ['¿Qué hay que hacer antes del acumulado?', ['Ordenar de mayor a menor', 'Ordenar alfabéticamente', 'Nada'], 0, 'El acumulado solo tiene sentido de mayor a menor.']] },
    anomalia: { obj: ['Detectar valores raros con z-score e IQR.', 'Convertir una regla en una alerta.'], q: [
      ['¿Qué método resiste mejor los valores extremos?', ['z-score', 'Rango intercuartil (IQR)', 'Promedio'], 1, 'El IQR usa cuartiles, que no se mueven tanto con extremos.'],
      ['Un z-score de 3.5 significa…', ['Valor normal', 'Valor muy alejado del promedio', 'Error de cálculo'], 1, 'Más de 3 desviaciones suele considerarse raro.']] },
    archivos: { obj: ['Leer CSV con separador, decimales y tipos correctos.', 'Escribir archivos sin perder datos.'], q: [
      ['¿Qué pasa si guardas un CSV sin index=False?', ['Nada', 'Aparece una columna extra con el índice', 'Se borra'], 1, 'Al releerlo verás "Unnamed: 0".'],
      ['¿Por qué Parquet es mejor que CSV en un data lake?', ['Es texto', 'Es columnar, comprimido y guarda los tipos', 'Lo abre Excel'], 1, 'Lee solo las columnas que necesitas.']] },
    api: { obj: ['Recorrer una API paginada.', 'Aplanar JSON anidado con json_normalize.'], q: [
      ['¿Hasta cuándo pides páginas?', ['Solo la primera', 'Hasta la última (total_paginas) o una respuesta vacía', 'Hasta 10'], 1, 'Si no, pierdes datos.'],
      ['¿Para qué sirve record_path en json_normalize?', ['Para elegir la lista interna que se convierte en filas', 'Para el nombre del archivo', 'Para ordenar'], 0, 'Por ejemplo, los ítems de cada pedido.']] },
    calidad: { obj: ['Validar esquema y reglas de un lote.', 'Separar filas malas en cuarentena con su motivo.'], q: [
      ['¿Qué haces con las filas que no pasan las reglas?', ['Borrarlas sin decir nada', 'Mandarlas a cuarentena con el motivo', 'Cargarlas igual'], 1, 'Y si son demasiadas, detener el pipeline y alertar.'],
      ['¿Dónde conviene validar?', ['En el reporte final', 'Lo antes posible, en la ingesta', 'Nunca'], 1, 'Mientras antes, más barato es corregir.']] },
    incremental: { obj: ['Cargar solo lo nuevo con un watermark.', 'Hacer UPSERT idempotente en pandas.'], q: [
      ['¿Qué keep usas para quedarte con la versión más reciente después de ordenar?', ['first', 'last', 'False'], 1, 'Ordenado por fecha de carga, la última es la más reciente.'],
      ['¿Qué demuestra que un UPSERT es idempotente?', ['Que es rápido', 'Que aplicarlo dos veces da el mismo resultado', 'Que usa concat'], 1, 'Así un reintento no duplica datos.']] },
    etl: { obj: ['Separar un pipeline en extract, transform y load.', 'Escribir transformaciones puras y fáciles de probar.'], q: [
      ['¿Qué debe recibir transform?', ['Una ruta de archivo', 'El DataFrame como parámetro', 'Nada'], 1, 'Así se puede probar con datos pequeños.'],
      ['¿Qué devuelve normalmente load?', ['Nada', 'Cuántas filas escribió', 'El archivo'], 1, 'Sirve para las métricas de la ejecución.']] },
    sqlpy: { obj: ['Ejecutar SQL desde Python y traer DataFrames.', 'Usar parámetros para evitar inyección SQL.'], q: [
      ['¿Cómo pasas un valor a un SQL de forma segura?', ['Con un f-string', 'Con ? y params=(...)', 'Concatenando'], 1, 'Los parámetros evitan la inyección SQL.'],
      ['¿Dónde conviene filtrar millones de filas?', ['En pandas', 'En la base de datos, con SQL', 'En Excel'], 1, 'Trae a Python solo el resultado.']] },
    logtest: { obj: ['Registrar lo que pasa con logging y niveles.', 'Escribir pruebas con assert.'], q: [
      ['¿Por qué logging y no print?', ['Es más corto', 'Tiene niveles, hora y se puede enviar a archivos o monitoreo', 'No hay diferencia'], 1, 'Un pipeline nocturno necesita registros útiles.'],
      ['¿Qué casos debe cubrir una prueba?', ['Solo el caso feliz', 'También vacíos, nulos, duplicados y límites', 'Ninguno'], 1, 'Los errores viven en los casos raros.']] },
    rendimiento: { obj: ['Reducir memoria con tipos correctos.', 'Procesar archivos grandes por chunks o generadores.'], q: [
      ['¿Qué hace yield?', ['Termina la función', 'Entrega un valor y pausa la función (generador)', 'Imprime'], 1, 'Permite procesar sin guardar todo en memoria.'],
      ['Una columna de texto con pocos valores distintos ahorra memoria como…', ['float', 'category', 'object'], 1, 'Guarda los textos como códigos.']] },
    tipado: { obj: ['Anotar tipos en funciones.', 'Agrupar configuración en una dataclass.'], q: [
      ['¿Python obliga a cumplir las anotaciones de tipo?', ['Sí', 'No, pero el editor y mypy las usan para encontrar errores', 'Solo en funciones'], 1, 'Documentan y ayudan a revisar el código.'],
      ['¿Dónde van las rutas y contraseñas?', ['Escritas en el código', 'En configuración y gestores de secretos', 'En el log'], 1, 'Así el mismo código corre en desarrollo y producción.']] },
    reintentos: { obj: ['Reintentar errores temporales con backoff.', 'Escribir decoradores.'], q: [
      ['¿Qué errores se reintentan?', ['Todos', 'Solo temporales: timeouts, 429, 5xx', 'Ninguno'], 1, 'Un error de datos no se arregla reintentando.'],
      ['Con backoff exponencial base 1, las esperas son…', ['1, 1, 1', '1, 2, 4', '1, 3, 5'], 1, 'Se duplican en cada intento.']] },
    pyspark: { obj: ['Traducir operaciones de pandas a PySpark.', 'Explicar evaluación perezosa, particiones y shuffle.'], q: [
      ['¿Cuándo ejecuta Spark las transformaciones?', ['De inmediato', 'Cuando pides una acción (show, count, write)', 'Nunca'], 1, 'Es evaluación perezosa (lazy).'],
      ['¿Qué es lo más caro en Spark?', ['filter', 'El shuffle (mover datos entre máquinas)', 'select'], 1, 'groupBy y join provocan shuffle.']] },
    medallion: { obj: ['Construir bronze, silver y gold con funciones.', 'Agregar columnas de auditoría.'], q: [
      ['¿Por qué leer todo como texto en bronze?', ['Es más rápido', 'Para no perder información por una conversión mal hecha', 'Porque Parquet lo exige'], 1, 'Las conversiones van en silver.'],
      ['¿De qué capa lee gold?', ['Bronze', 'Silver', 'Del archivo original'], 1, 'Gold siempre parte de datos ya validados.']] },
    scd2: { obj: ['Detectar nuevos, cambiados e iguales.', 'Cerrar filas y abrir versiones nuevas.'], q: [
      ['En SCD 2, ¿qué haces con un registro que cambió?', ['Sobrescribirlo', 'Cerrar la fila vigente y agregar una nueva', 'Borrarlo'], 1, 'Así se conserva la historia.'],
      ['¿Por qué cuidado al comparar NaN?', ['Porque NaN != NaN es True', 'Porque NaN es 0', 'No hay problema'], 0, 'Rellena o compara con hash.']] },
    orquesta: { obj: ['Ordenar tareas con un DAG.', 'Hacer backfill reemplazando particiones.'], q: [
      ['¿Qué es un DAG?', ['Un archivo', 'Tareas con dependencias y sin ciclos', 'Una base de datos'], 1, 'El orquestador lo ejecuta en orden.'],
      ['¿Qué hace idempotente un backfill por día?', ['Agregar filas', 'Reemplazar completa la partición de ese día', 'Correrlo de noche'], 1, 'Repetir un día no duplica.']] },
    observa: { obj: ['Registrar métricas por ejecución.', 'Reconciliar y alertar por volumen y frescura.'], q: [
      ['Un job "en verde" pero con la mitad de filas, ¿cómo se detecta?', ['No se puede', 'Con métricas de volumen y reconciliación', 'Mirando el código'], 1, 'Mide cada corrida.'],
      ['¿Qué alerta es mejor?', ['La que suena todos los días', 'La accionable, con umbral bien ajustado', 'Ninguna'], 1, 'Las alertas ruidosas se ignoran.']] },
    metodo: { obj: ['Seguir los 6 pasos de un live coding.', 'Explicar complejidad y cómo escalar.'], q: [
      ['¿Primer paso de un live coding?', ['Escribir código', 'Entender y preguntar por casos borde', 'Optimizar'], 1, 'Luego ejemplo, plan, código, prueba y mejora.'],
      ['¿Qué complejidad tiene un bucle dentro de otro sobre la misma lista?', ['O(n)', 'O(n²)', 'O(1)'], 1, 'Evítalo con dict o set.']] },
    clasicos: { obj: ['Resolver problemas de Python puro con dict, set y Counter.', 'Elegir la estructura de datos correcta.'], q: [
      ['¿Para buscar si algo existe rápidamente usas…', ['list', 'set', 'tuple'], 1, 'Buscar en un set es O(1).'],
      ['¿Qué hace defaultdict(list)?', ['Crea una lista vacía cuando la llave no existe', 'Ordena', 'Quita duplicados'], 0, 'Ideal para agrupar.']] },
    teoria: { obj: ['Responder preguntas de teoría de Python para datos.', 'Explicar con ejemplos y compromisos.'], q: [
      ['¿Diferencia entre lista y tupla?', ['Ninguna', 'La tupla no se puede modificar', 'La lista es más rápida siempre'], 1, 'Por eso una tupla puede ser llave de diccionario.'],
      ['¿pandas o PySpark para 500 GB?', ['pandas', 'PySpark (o motores distribuidos)', 'Excel'], 1, 'pandas trabaja en una máquina y en memoria.']] },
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
