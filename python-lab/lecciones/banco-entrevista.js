/* ============================================================
   lecciones/banco-entrevista.js  (el mismo archivo en SQL Lab y Python Lab)
   Las 30 preguntas más frecuentes en entrevistas de Data Engineer
   y Data Analyst (nivel intermedio y senior), seleccionadas a partir
   de las guías de entrevista publicadas en 2026 (SQL, Python,
   modelado, pipelines y diseño de sistemas, calidad, negocio y
   preguntas de comportamiento).

   Cada pregunta trae:
   - respuesta: lo que debes decir, con el concepto bien explicado
   - porque:    qué evalúa el entrevistador con esa pregunta
   - ejemplo:   código o un caso concreto
   - contar:    cómo contarlo como una historia breve (ejemplo para
                adaptar a tu propia experiencia, no para copiar)
   - evita:     el error típico que resta puntos
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  root.LABBANCO = {
    categorias: ['SQL', 'Python', 'Modelado', 'Pipelines y sistemas', 'Calidad y gobierno', 'Análisis y negocio', 'Comportamiento'],
    preguntas: [
      /* ---------------- SQL ---------------- */
      { id: 'b1', cat: 'SQL', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: '¿En qué orden ejecuta SQL una consulta? ¿Por qué no puedo usar un alias del SELECT en el WHERE?',
        respuesta: 'Aunque se escribe SELECT → FROM → WHERE…, la base lo ejecuta así: FROM (y JOIN) → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT. Por eso el WHERE no conoce los alias del SELECT: todavía no existen cuando se filtra. En cambio, ORDER BY sí puede usarlos porque va después del SELECT.',
        porque: 'Es la base para entender casi todos los errores de SQL. Quien conoce el orden lógico sabe por qué un filtro sobre un agregado va en HAVING y por qué una función de ventana no se puede filtrar en el mismo nivel.',
        ejemplo: P`-- Error: el WHERE no conoce "total"
SELECT cliente_id, SUM(monto) AS total FROM pagos WHERE total > 1000 GROUP BY cliente_id;

-- Correcto: filtrar el agregado en HAVING
SELECT cliente_id, SUM(monto) AS total
FROM pagos
GROUP BY cliente_id
HAVING SUM(monto) > 1000
ORDER BY total DESC;   -- aquí sí sirve el alias`,
        contar: 'Responde con el orden y remata con la consecuencia práctica: "por eso los filtros sobre agregados van en HAVING y para filtrar una función de ventana uso una CTE o QUALIFY en Databricks/Snowflake".',
        evita: 'Recitar el orden sin explicar para qué sirve saberlo.' },
      { id: 'b2', cat: 'SQL', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: '¿Cuál es la diferencia entre INNER, LEFT, RIGHT y FULL JOIN? ¿Cuándo un JOIN duplica filas?',
        respuesta: 'INNER deja solo las filas con pareja en ambas tablas. LEFT conserva todas las de la izquierda y rellena con NULL lo que no tiene pareja; RIGHT es lo mismo al revés; FULL conserva todo de ambos lados. Un JOIN duplica filas cuando la llave se repite en la tabla derecha: si un pedido tiene 3 ítems, el pedido aparece 3 veces. Por eso, antes de sumar montos del pedido después de un JOIN con ítems, hay que agregar primero o usar la granularidad correcta.',
        porque: 'Los errores de JOIN son la causa número uno de KPIs inflados en reportes. El entrevistador quiere ver que piensas en la granularidad y no solo en la sintaxis.',
        ejemplo: P`-- Mal: el total de envío se multiplica por la cantidad de ítems
SELECT SUM(p.costo_envio) FROM pedidos p JOIN pedido_items i ON i.pedido_id = p.id;

-- Bien: se suma a la granularidad del pedido
SELECT SUM(costo_envio) FROM pedidos
WHERE id IN (SELECT pedido_id FROM pedido_items);`,
        contar: '"En un análisis, el total de un reporte salía 2.6 veces más alto que en el sistema de origen. El JOIN con la tabla de detalle repetía cada encabezado. Lo resolví agregando el detalle antes de unir y agregué una prueba que compara el total con la fuente." Adapta el caso a uno tuyo.',
        evita: 'Decir que RIGHT JOIN "se usa mucho": casi siempre se reescribe como LEFT cambiando el orden de las tablas.' },
      { id: 'b3', cat: 'SQL', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: 'Encuentra el empleado con el salario más alto de cada departamento (o el segundo más alto).',
        respuesta: 'Es el patrón "top N por grupo". Se resuelve con una función de ventana: numero las filas dentro de cada departamento ordenadas por salario y me quedo con la posición 1 (o 2). La decisión clave es el empate: ROW_NUMBER devuelve exactamente una fila; RANK y DENSE_RANK devuelven todos los empatados. Pregunto qué quiere el negocio antes de elegir.',
        porque: 'Es de las preguntas más reportadas en entrevistas de Data Engineer. Mide funciones de ventana, CTE y si haces preguntas sobre los casos borde (empates, departamentos con un solo empleado).',
        ejemplo: P`WITH r AS (
  SELECT d.nombre AS depto, e.nombre, e.salario,
         DENSE_RANK() OVER (PARTITION BY e.depto_id ORDER BY e.salario DESC) AS puesto
  FROM empleados e JOIN departamentos d ON d.id = e.depto_id
)
SELECT depto, nombre, salario FROM r WHERE puesto = 1;   -- = 2 para el segundo`,
        contar: 'Mientras escribes, di en voz alta: "uso DENSE_RANK porque si dos personas empatan en el salario máximo, ambas son el máximo; si solo quieren una, cambio a ROW_NUMBER con un desempate por fecha de ingreso".',
        evita: 'Usar ORDER BY salario DESC LIMIT 1: da uno solo en toda la empresa, no uno por departamento.' },
      { id: 'b4', cat: 'SQL', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: '¿Cómo encuentras y eliminas registros duplicados en una tabla?',
        respuesta: 'Primero defino qué es "duplicado": ¿la fila completa o la misma llave de negocio (por ejemplo, el mismo correo normalizado)? Para encontrarlos: GROUP BY la llave con HAVING COUNT(*) > 1. Para quedarme con uno: ROW_NUMBER() OVER (PARTITION BY llave ORDER BY criterio) y conservo rn = 1, donde el criterio decide cuál gana (el más reciente, el de menor id). En producción no borro a ciegas: creo la versión limpia en otra tabla, comparo conteos y luego reemplazo.',
        porque: 'Mide criterio de calidad de datos: la parte difícil no es la sintaxis, es decidir qué registro es el bueno.',
        ejemplo: P`WITH d AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY LOWER(TRIM(email)) ORDER BY fecha_registro) AS rn
  FROM clientes WHERE email IS NOT NULL
)
SELECT * FROM d WHERE rn = 1;     -- una fila por correo: la más antigua`,
        contar: '"Los correos venían con mayúsculas y espacios: sin normalizar no aparecían como duplicados. Normalicé con LOWER(TRIM()), conservé el registro más antiguo y reporté 150 duplicados al equipo dueño del sistema."',
        evita: 'Usar DISTINCT y decir que "ya no hay duplicados": DISTINCT no resuelve duplicados que difieren en una columna (fecha, mayúsculas).' },
      { id: 'b5', cat: 'SQL', nivel: 'Senior', rol: 'DE',
        pregunta: 'Encuentra los usuarios que iniciaron sesión 3 o más días seguidos (rachas / "gaps and islands").',
        respuesta: 'El truco es restar a cada fecha su número de fila dentro del usuario: en una racha de días consecutivos, fecha − número de fila da siempre el mismo valor, que funciona como identificador del grupo (la "isla"). Luego agrupo por usuario y ese identificador, cuento días y filtro los que tienen 3 o más. Primero quito fechas repetidas del mismo usuario para que no rompan la secuencia.',
        porque: 'Es una pregunta de nivel senior porque requiere ver un patrón, no solo aplicar una función. Aparece en análisis de retención, actividad y SLA.',
        ejemplo: P`WITH d AS (SELECT DISTINCT usuario_id, fecha FROM logins),
g AS (
  SELECT usuario_id, fecha,
         julianday(fecha) - ROW_NUMBER() OVER (PARTITION BY usuario_id ORDER BY fecha) AS isla
  FROM d
)
SELECT usuario_id, MIN(fecha) AS desde, MAX(fecha) AS hasta, COUNT(*) AS dias
FROM g GROUP BY usuario_id, isla HAVING COUNT(*) >= 3;`,
        contar: 'Haz primero el ejemplo a mano con 5 fechas en la pizarra: 1, 2, 3, 5, 6 de noviembre → restas 1, 2, 3, 4, 5 → quedan 0, 0, 0, 1, 1. Dos islas. Así el entrevistador ve que entiendes el truco y no lo memorizaste.',
        evita: 'Resolverlo con un bucle o un self-join por cada día: funciona con pocos datos pero es O(n²).' },
      { id: 'b6', cat: 'SQL', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: '¿Cómo tratas los NULL? ¿Qué pasa con NULL en COUNT, AVG, comparaciones y NOT IN?',
        respuesta: 'NULL significa "desconocido", no cero ni vacío. Comparar con = NULL nunca es verdadero: se usa IS NULL. COUNT(*) cuenta todas las filas, COUNT(columna) ignora los NULL, y AVG también los ignora (el promedio se calcula solo con los que tienen valor). El caso peligroso es NOT IN: si la subconsulta devuelve un solo NULL, el resultado completo queda vacío; por eso prefiero NOT EXISTS.',
        porque: 'Los NULL generan errores silenciosos: el reporte no falla, simplemente da números equivocados. Muestra madurez saber dónde se esconden.',
        ejemplo: P`-- Si algún pedido tiene cliente_id NULL, esto devuelve 0 filas:
SELECT * FROM clientes WHERE id NOT IN (SELECT cliente_id FROM pedidos);

-- Seguro:
SELECT * FROM clientes c
WHERE NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id);`,
        contar: 'Menciona una decisión de negocio: "para el promedio de ingresos, decidí si los NULL se excluyen o se imputan con la mediana; lo dejé documentado porque cambia el resultado".',
        evita: 'Rellenar todo con 0 por costumbre: un ingreso desconocido no es un ingreso de 0.' },
      { id: 'b7', cat: 'SQL', nivel: 'Senior', rol: 'DE',
        pregunta: 'Una consulta tarda 10 minutos. ¿Cómo la optimizas?',
        respuesta: 'Sigo un método en lugar de adivinar: 1) mido y leo el plan de ejecución (EXPLAIN): ¿hay lecturas completas de tablas grandes?, ¿un JOIN multiplica filas?, ¿hay ordenamientos enormes? 2) Reviso filtros que impiden usar índices o particiones (funciones sobre la columna, como YEAR(fecha) = 2026). 3) Leo solo las columnas necesarias (nada de SELECT *). 4) Filtro y agrego antes de unir. 5) Según el motor: índices compuestos en bases transaccionales; particiones, clustering (Z-ORDER / Liquid Clustering) y broadcast joins en Spark o Databricks. 6) Vuelvo a medir.',
        porque: 'No esperan una respuesta mágica; evalúan si tienes un proceso y si conoces cómo funciona el motor por dentro.',
        ejemplo: P`-- No sargable: obliga a leer toda la tabla
SELECT * FROM ventas WHERE strftime('%Y', fecha) = '2026';
-- Sargable: puede usar índice o saltar particiones
SELECT id, monto FROM ventas WHERE fecha >= '2026-01-01' AND fecha < '2027-01-01';`,
        contar: '"Un dashboard tardaba 2 minutos. El plan mostraba que leía 3 años de datos por una función sobre la fecha. Cambié a un rango, creé una tabla gold agregada por día y bajó a 4 segundos." Usa cifras reales tuyas, aunque sean de un proyecto de portafolio.',
        evita: 'Responder "agrego un índice" sin haber mirado el plan.' },
      { id: 'b8', cat: 'SQL', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: '¿Para qué sirven las funciones de ventana? Da un ejemplo con LAG y un acumulado.',
        respuesta: 'Calculan sobre un grupo de filas relacionadas sin juntarlas en una sola, a diferencia de GROUP BY. Así puedo tener el detalle y, en la misma fila, el total del grupo, el valor anterior (LAG), el siguiente (LEAD), un acumulado o un ranking. PARTITION BY define el grupo, ORDER BY el orden dentro del grupo y ROWS BETWEEN qué filas entran en el cálculo.',
        porque: 'Separa a quien sabe SQL básico de quien puede hacer análisis reales (crecimiento mes a mes, acumulados, retención).',
        ejemplo: P`SELECT mes, ventas,
       LAG(ventas) OVER (ORDER BY mes) AS mes_anterior,
       ROUND(100.0 * (ventas - LAG(ventas) OVER (ORDER BY mes)) / LAG(ventas) OVER (ORDER BY mes), 1) AS crec_pct,
       SUM(ventas) OVER (ORDER BY mes) AS acumulado_anio
FROM ventas_mensuales;`,
        contar: 'Conecta con negocio: "así armé la tabla de crecimiento mensual que alimenta el reporte: el gerente veía de un vistazo qué mes cayó y cuánto llevábamos en el año".',
        evita: 'Olvidar que LAG necesita un ORDER BY dentro de OVER.' },

      /* ---------------- Python ---------------- */
      { id: 'b9', cat: 'Python', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: '¿Cuándo usas pandas y cuándo PySpark (u otra herramienta)?',
        respuesta: 'pandas trabaja en una sola máquina y en memoria: es ideal para datos que caben cómodamente (hasta unos pocos GB), análisis exploratorio y prototipos. PySpark reparte el trabajo en un clúster: lo uso cuando los datos no caben en una máquina, cuando el pipeline ya vive en Databricks o Fabric, o cuando necesito procesar de forma incremental y confiable a gran escala. En medio hay opciones como DuckDB o Polars, muy rápidas en una sola máquina. La lógica es la misma; cambia dónde corre.',
        porque: 'Evalúa criterio para elegir herramientas por volumen, costo y equipo, no por moda.',
        ejemplo: P`# pandas
df.groupby("tienda_id")["monto"].sum()
# PySpark (lo mismo, distribuido)
df.groupBy("tienda_id").agg(F.sum("monto").alias("monto"))`,
        contar: '"En mi proyecto de MLB los datos diarios son pequeños, pero lo construí en Databricks con PySpark porque el objetivo era un pipeline Medallion incremental como los de producción." Explica el porqué de tu elección.',
        evita: 'Decir que Spark es "siempre mejor": para datos pequeños es más lento y más caro.' },
      { id: 'b10', cat: 'Python', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: 'Tu script de pandas se queda sin memoria. ¿Qué haces?',
        respuesta: 'Primero mido (df.memory_usage(deep=True)). Después, de lo más barato a lo más caro: leo solo las columnas necesarias (usecols), uso tipos eficientes (category para textos repetidos, enteros pequeños), filtro lo antes posible, proceso por partes (chunksize o generadores) y agrego cada parte. Si aun así no alcanza, muevo el trabajo pesado a SQL en la base de datos o cambio a una herramienta pensada para más volumen (DuckDB, Polars o Spark).',
        porque: 'Es un problema real y frecuente. Muestra si conoces cómo pandas usa la memoria y si sabes escalar sin reescribir todo.',
        ejemplo: P`totales = {}
for chunk in pd.read_csv("ventas.csv", usecols=["tienda_id", "monto"], chunksize=500_000):
    for tienda, monto in chunk.groupby("tienda_id")["monto"].sum().items():
        totales[tienda] = totales.get(tienda, 0) + monto`,
        contar: 'Da números: "convertir 4 columnas de texto a category bajó el DataFrame de 3.1 GB a 900 MB".',
        evita: 'Proponer "una máquina más grande" como primera opción.' },
      { id: 'b11', cat: 'Python', nivel: 'Senior', rol: 'DE',
        pregunta: '¿Cómo pruebas un pipeline de datos escrito en Python?',
        respuesta: 'En tres niveles. 1) Pruebas unitarias de cada transformación con DataFrames pequeños hechos a mano, incluyendo casos borde (vacío, nulos, duplicados), usando pytest. 2) Pruebas de datos en cada capa: esquema, unicidad, nulos, valores aceptados, relaciones y rangos; si fallan, el pipeline se detiene o manda filas a cuarentena. 3) Pruebas de integración en un ambiente de desarrollo con una muestra real, comparando conteos y totales contra la fuente. Para que sea fácil probar, escribo transformaciones como funciones puras que reciben y devuelven DataFrames.',
        porque: 'La diferencia entre un script y un sistema confiable está en las pruebas. Es una señal fuerte de nivel senior.',
        ejemplo: P`def limpiar(df):
    return df.drop_duplicates("id").assign(email=lambda d: d["email"].str.strip().str.lower())

def test_limpiar_quita_duplicados_y_normaliza():
    entrada = pd.DataFrame({"id": [1, 1], "email": [" A@X.COM", " A@X.COM"]})
    salida = limpiar(entrada)
    assert len(salida) == 1
    assert salida["email"].iloc[0] == "a@x.com"`,
        contar: '"Una columna llegó renombrada desde el proveedor. La prueba de esquema detuvo la carga en bronze antes de que el reporte mostrara ceros."',
        evita: 'Decir "lo pruebo corriéndolo y mirando el resultado".' },
      { id: 'b12', cat: 'Python', nivel: 'Intermedio', rol: 'DE',
        pregunta: 'Escribe una función que aplane un JSON anidado / que consuma una API paginada.',
        respuesta: 'Para aplanar uso recursión: recorro las llaves; si el valor es un diccionario, llamo a la misma función con el prefijo; si no, guardo la llave compuesta. Para la API: pido página por página hasta que no haya más (por total de páginas, por un cursor o por respuesta vacía), con timeout, reintentos con espera creciente para errores temporales (429 y 5xx) y registro de cuántos registros traje. En pandas, json_normalize resuelve el aplanado con record_path y meta.',
        porque: 'La ingesta desde APIs es trabajo diario de un Data Engineer. Evalúan recursión, manejo de errores y que no te olvides de la paginación.',
        ejemplo: P`def aplanar(d, prefijo=""):
    plano = {}
    for k, v in d.items():
        llave = f"{prefijo}_{k}" if prefijo else k
        if isinstance(v, dict):
            plano.update(aplanar(v, llave))
        else:
            plano[llave] = v
    return plano

aplanar({"id": 1, "cliente": {"id": 9, "pais": "RD"}})   # {'id': 1, 'cliente_id': 9, 'cliente_pais': 'RD'}`,
        contar: 'Menciona los detalles de producción sin que te los pidan: timeout, reintentos, límites de la API y nunca guardar la clave en el código.',
        evita: 'Pedir solo la primera página.' },

      /* ---------------- Modelado ---------------- */
      { id: 'b13', cat: 'Modelado', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: 'Explica el esquema estrella. ¿Qué es una tabla de hechos y una de dimensiones?',
        respuesta: 'La tabla de hechos guarda lo que se mide (montos, cantidades) y las llaves de las dimensiones; las dimensiones describen el contexto (quién, qué, dónde, cuándo): cliente, producto, tienda, fecha. En la estrella, cada dimensión se une directamente con los hechos, lo que da consultas simples y rápidas; es el modelo que recomiendan Power BI y la mayoría de herramientas de BI. El copo de nieve normaliza las dimensiones en más tablas: ahorra espacio pero agrega JOINs.',
        porque: 'Es la pregunta de modelado más frecuente para analistas y data engineers que alimentan BI.',
        ejemplo: P`fact_ventas(fecha_key, producto_key, tienda_key, cliente_key, cantidad, monto)
dim_producto(producto_key, nombre, categoria, marca)
dim_tienda(tienda_key, nombre, ciudad, provincia)
dim_fecha(fecha_key, fecha, mes, trimestre, anio, es_fin_de_semana)`,
        contar: 'Usa tu proyecto: "en el dashboard de DIGESETT separé un hecho de infracciones de las dimensiones de fecha, provincia y tipo de infracción; las medidas DAX quedaron más simples y el modelo respondía más rápido".',
        evita: 'Una sola tabla gigante "porque es más fácil": duplica datos y complica los filtros.' },
      { id: 'b14', cat: 'Modelado', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: '¿Qué es la granularidad y por qué se define primero?',
        respuesta: 'La granularidad es lo que representa una fila de la tabla de hechos: "una línea de venta", "un pedido", "el total diario por tienda y producto". Se define primero porque decide qué preguntas se pueden responder y qué se puede sumar sin errores. Si mezclas granularidades (líneas y totales del pedido en la misma tabla), los totales se duplican.',
        porque: 'Evalúa si diseñas pensando en las preguntas del negocio y no solo en las tablas de origen.',
        ejemplo: P`-- Granularidad: una fila por línea de venta
SELECT venta_id, producto_id, tienda_id, fecha, cantidad, monto FROM fact_ventas;
-- Con esa granularidad puedo responder "por producto" y "por tienda";
-- con una granularidad diaria por tienda, ya no podría responder "por producto".`,
        contar: 'Empieza siempre así en una pregunta de diseño: "La tabla de hechos tendrá una fila por…". Es la frase que más esperan los entrevistadores.',
        evita: 'Empezar a nombrar columnas sin haber dicho la granularidad.' },
      { id: 'b15', cat: 'Modelado', nivel: 'Senior', rol: 'DE',
        pregunta: '¿Qué es una SCD (Slowly Changing Dimension)? ¿Cuándo usas tipo 1 y cuándo tipo 2?',
        respuesta: 'Es la forma de manejar cambios en los atributos de una dimensión. Tipo 1 sobrescribe el valor: no guarda historia; sirve para correcciones (un error de ortografía). Tipo 2 cierra la fila vigente con una fecha de fin y agrega una nueva fila con el valor nuevo: guarda toda la historia; sirve cuando el análisis necesita saber cómo era algo en el pasado (el segmento del cliente cuando hizo la compra). Tipo 3 guarda solo el valor anterior en otra columna. En Databricks se implementa con MERGE o con APPLY CHANGES ... STORED AS SCD TYPE 2.',
        porque: 'Muestra que entiendes que los datos cambian en el tiempo y que una mala decisión cambia los números históricos.',
        ejemplo: P`-- SCD 2: salario vigente de cada empleado el 30 de junio de 2025
SELECT empleado_id, salario FROM historial_salarios
WHERE vigente_desde <= '2025-06-30'
  AND (vigente_hasta IS NULL OR vigente_hasta >= '2025-06-30');`,
        contar: '"Si el cliente pasó de Plata a Oro en marzo, con tipo 1 todas sus compras de enero aparecerían como Oro y el análisis por segmento quedaría mal. Por eso para el segmento uso tipo 2."',
        evita: 'Hacer tipo 2 de todas las columnas: crece sin control. Solo lo que importa para el análisis histórico.' },
      { id: 'b16', cat: 'Modelado', nivel: 'Senior', rol: 'DE',
        pregunta: '¿Normalizar o desnormalizar? ¿OLTP vs OLAP?',
        respuesta: 'Las bases transaccionales (OLTP: ventas en caja, sistemas de pedidos) se normalizan para escribir rápido y sin inconsistencias: cada dato vive en un solo lugar. Las analíticas (OLAP: data warehouse, lakehouse) se desnormalizan en modelos dimensionales para leer y agregar rápido millones de filas, aceptando repetir datos. El trabajo del data engineer es llevar los datos de un mundo al otro con un pipeline.',
        porque: 'Evalúa si entiendes para qué sirve cada sistema y por qué no se reportan consultas pesadas directamente sobre el sistema de producción.',
        ejemplo: P`OLTP:  pedidos, clientes, productos, direcciones  (3NF, muchas escrituras pequeñas)
OLAP:  fact_pedidos + dim_cliente + dim_producto + dim_fecha  (estrella, lecturas grandes)`,
        contar: 'Conecta con operaciones: "consultar el ERP en horario de producción para un reporte pesado ralentiza a los usuarios; por eso se extrae a un modelo analítico".',
        evita: 'Decir que normalizar es "lo correcto" siempre.' },

      /* ---------------- Pipelines y sistemas ---------------- */
      { id: 'b17', cat: 'Pipelines y sistemas', nivel: 'Intermedio', rol: 'DE',
        pregunta: '¿Cuál es la diferencia entre ETL y ELT? ¿Cuál usas hoy y por qué?',
        respuesta: 'En ETL se transforma antes de cargar al destino, normalmente en un servidor intermedio. En ELT se carga el dato crudo primero y se transforma dentro del warehouse o lakehouse con SQL o Spark. Hoy predomina ELT porque el cómputo en la nube escala, porque conservar el dato crudo (bronze) permite reprocesar y auditar, y porque herramientas como dbt, Databricks y Fabric están hechas para transformar dentro de la plataforma. ETL sigue teniendo sentido cuando hay que filtrar datos sensibles antes de que lleguen al destino.',
        porque: 'Es la pregunta conceptual más frecuente de Data Engineering. Buscan que des el porqué, no solo la definición.',
        ejemplo: P`ELT en Databricks:
1. Auto Loader copia el archivo crudo a bronze (sin transformar)
2. SQL/PySpark limpia y tipa en silver
3. Agregados y modelo estrella en gold para Power BI`,
        contar: 'Cuenta tu propio flujo Medallion en 20 segundos, con nombres de tus tablas.',
        evita: 'Decir que ETL "es viejo" sin matiz.' },
      { id: 'b18', cat: 'Pipelines y sistemas', nivel: 'Senior', rol: 'DE',
        pregunta: '¿Qué significa que un pipeline sea idempotente y cómo lo logras?',
        respuesta: 'Que correrlo una vez o varias veces con la misma entrada deja el mismo resultado. Es clave porque los pipelines fallan y se reintentan, y porque los backfills reprocesan días pasados. Lo logro con: llaves de negocio, deduplicación del lote, MERGE/UPSERT en lugar de INSERT, reemplazo completo de particiones (borrar el día y volver a escribirlo) y watermarks que se guardan solo cuando la carga termina bien.',
        porque: 'Es la pregunta que más separa a un perfil junior de uno senior en Data Engineering.',
        ejemplo: P`MERGE INTO silver.pedidos t
USING (SELECT * FROM stage QUALIFY ROW_NUMBER() OVER (PARTITION BY id ORDER BY cargado_en DESC) = 1) s
ON t.id = s.id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;`,
        contar: '"El job falló a la mitad y se reintentó solo. Como la carga era un MERGE por llave, no se duplicó nada; con un INSERT habríamos tenido el día dos veces."',
        evita: 'Confundir idempotente con "rápido" o con "que no falla".' },
      { id: 'b19', cat: 'Pipelines y sistemas', nivel: 'Senior', rol: 'DE',
        pregunta: '¿Cómo diseñas una carga incremental? ¿Qué pasa con los datos que llegan tarde?',
        respuesta: 'Guardo un watermark (la fecha o id máximo ya cargado) en una tabla de control y en cada corrida traigo lo que sea mayor. Para los datos tardíos (registros que llegan después con fecha vieja), releo una ventana de seguridad, por ejemplo los últimos 3 días, y aplico MERGE para que reprocesar no duplique. Si la fuente no tiene fecha de modificación, uso CDC del log de la base o comparo hashes de las filas. En streaming, uso watermarks de eventos para decidir cuánto esperar.',
        porque: 'La carga incremental es el corazón de casi todos los pipelines reales. Los datos tardíos son el detalle que distingue a quien ya lo hizo en producción.',
        ejemplo: P`SELECT * FROM origen
WHERE actualizado_en > (SELECT ultima_marca FROM etl_control WHERE proceso = 'pedidos') - INTERVAL 3 DAYS;
-- luego MERGE por id y, al final, actualizar ultima_marca con el máximo cargado`,
        contar: 'Explica una decisión: "elegí 3 días de ventana porque el 99% de las correcciones del sistema llegaban en menos de 48 horas".',
        evita: 'Usar la hora actual como watermark.' },
      { id: 'b20', cat: 'Pipelines y sistemas', nivel: 'Senior', rol: 'DE',
        pregunta: 'Diseña un pipeline para cargar las ventas diarias de 500 tiendas y alimentar un dashboard a las 7:00 a. m.',
        respuesta: 'Primero pregunto requisitos: volumen, formato y hora de llegada de los archivos, si hay correcciones posteriores y qué tan frescos deben estar los datos. Propuesta: 1) Ingesta incremental de archivos a bronze (por ejemplo, Auto Loader) con auditoría de archivo y hora. 2) Silver: tipos, deduplicación por llave, reglas de calidad y cuarentena. 3) Gold: hechos de ventas y agregados diarios por tienda y producto en modelo estrella. 4) Orquestación en un DAG con reintentos, alertas y SLA a las 6:30. 5) Pruebas de frescura, volumen y reconciliación contra el total del sistema de caja. 6) Particiones por fecha y reprocesos idempotentes por día. 7) Costos: clúster que se apaga solo y ejecución programada.',
        porque: 'Es la pregunta típica de diseño de sistemas. Evalúan que hagas preguntas, que cubras de punta a punta y que expliques los compromisos.',
        ejemplo: P`Fuentes (CSV por tienda, 5:00 a. m.)
  → bronze.ventas_raw (Auto Loader, _archivo, _cargado_en)
  → silver.ventas (dedupe por venta_id, tipos, reglas → cuarentena)
  → gold.fact_ventas + gold.ventas_dia_tienda
  → Power BI (actualización 6:45) · Alerta si no termina a las 6:30`,
        contar: 'Termina con lo que harías si crece: "si pasaran a cargar cada hora, cambiaría a micro-batch con el mismo diseño de capas".',
        evita: 'Empezar a dibujar sin preguntar nada, o nombrar herramientas sin decir por qué.' },
      { id: 'b21', cat: 'Pipelines y sistemas', nivel: 'Intermedio', rol: 'DE',
        pregunta: 'Explica la arquitectura Medallion (bronze, silver, gold).',
        respuesta: 'Organiza el lakehouse en tres capas. Bronze: los datos tal como llegaron, más columnas de auditoría; nunca se corrigen, para poder reprocesar. Silver: datos limpios, con tipos correctos, sin duplicados y con reglas de calidad. Gold: datos listos para el negocio, como agregados, KPIs y modelos estrella para BI. Cada capa la escribe un proceso idempotente y cada una tiene sus pruebas.',
        porque: 'Es el estándar en Databricks y Microsoft Fabric. Esperan que lo expliques con un ejemplo real, no solo con la definición.',
        ejemplo: P`bronze.tipo_cambio_raw   → archivo del Banco Central tal cual
silver.tipo_cambio       → fechas válidas, compra <= venta, sin duplicados
gold.kpi_tipo_cambio_mes → promedio mensual y variación para Power BI`,
        contar: 'Usa tu proyecto RD Economic & Financial Intelligence: qué guardas en cada capa y cuántas filas rechaza silver y por qué.',
        evita: 'Decir que gold "es una copia limpia de silver": gold está pensado para preguntas de negocio.' },
      { id: 'b22', cat: 'Pipelines y sistemas', nivel: 'Senior', rol: 'DE',
        pregunta: '¿Qué es el shuffle en Spark y cómo optimizas un join lento?',
        respuesta: 'Spark reparte los datos en particiones entre varias máquinas. Algunas operaciones, como groupBy y join, necesitan juntar en la misma máquina las filas con la misma llave: ese movimiento de datos por la red es el shuffle, lo más caro de un job. Para optimizar un join: filtro y selecciono columnas antes de unir; si una tabla es pequeña, uso broadcast join para enviarla a todas las máquinas y evitar el shuffle; reviso si hay sesgo (una llave con muchísimas filas) y lo trato con AQE o salting; y mantengo archivos de buen tamaño con OPTIMIZE.',
        porque: 'Es la pregunta de Spark más común para posiciones con Databricks.',
        ejemplo: P`from pyspark.sql import functions as F
ventas.join(F.broadcast(dim_tienda), "tienda_id")   # dim_tienda es pequeña`,
        contar: 'Si no lo has vivido en producción, dilo con honestidad y explica cómo lo verías en la Spark UI (etapas, tamaño del shuffle, tareas que tardan mucho más que las demás).',
        evita: 'Hacer collect() o toPandas() de una tabla grande.' },
      { id: 'b23', cat: 'Pipelines y sistemas', nivel: 'Intermedio', rol: 'DE',
        pregunta: '¿Qué ventajas tiene Delta Lake (o Parquet) frente a guardar CSV?',
        respuesta: 'Parquet guarda los datos por columnas, comprimidos y con tipos: las consultas leen solo las columnas que necesitan y pueden saltar bloques. Delta Lake agrega sobre Parquet un registro de transacciones: escrituras ACID (no quedan cargas a medias), MERGE/UPDATE/DELETE, historial de versiones (time travel), validación del esquema y optimizaciones como OPTIMIZE y clustering. Un CSV no tiene tipos ni transacciones, y cada lectura recorre todo el archivo.',
        porque: 'Evalúa si entiendes las bases del lakehouse y no solo los nombres.',
        ejemplo: P`-- Delta: ver la tabla como estaba ayer
SELECT * FROM silver.pedidos VERSION AS OF 12;
DESCRIBE HISTORY silver.pedidos;`,
        contar: '"Una carga corrió con un filtro mal puesto; con time travel restauré la versión anterior en minutos."',
        evita: 'Decir que Delta es "un formato de archivo distinto": es Parquet más un registro de transacciones.' },

      /* ---------------- Calidad y gobierno ---------------- */
      { id: 'b24', cat: 'Calidad y gobierno', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: '¿Cómo garantizas la calidad de los datos?',
        respuesta: 'Con pruebas automáticas en cada capa, no revisando a ojo: unicidad de llaves, no nulos en campos obligatorios, valores permitidos, relaciones (cada llave foránea existe), rangos y frescura. Las filas que fallan van a una tabla de cuarentena con su motivo; si superan un umbral, el pipeline se detiene y alerta. Además reconcilio conteos y totales contra la fuente, y documento qué significa cada campo para que todos midan lo mismo.',
        porque: 'Un dato malo en un reporte destruye la confianza en todo el equipo de datos. Buscan un enfoque sistemático.',
        ejemplo: P`SELECT 'unique_pedido_id' AS prueba, COUNT(*) - COUNT(DISTINCT id) AS fallas FROM pedidos
UNION ALL
SELECT 'not_null_fecha', COUNT(*) FROM pedidos WHERE fecha IS NULL
UNION ALL
SELECT 'relationships_cliente', COUNT(*) FROM pedidos p
WHERE NOT EXISTS (SELECT 1 FROM clientes c WHERE c.id = p.cliente_id);`,
        contar: 'Conecta con tu experiencia en control de calidad: "en planta aprendí que la calidad se controla en el proceso y no al final; en datos aplico lo mismo: pruebas en cada capa".',
        evita: 'Decir "los datos vienen bien de la fuente".' },
      { id: 'b25', cat: 'Calidad y gobierno', nivel: 'Senior', rol: 'DE',
        pregunta: '¿Cómo manejas datos sensibles y permisos (gobierno de datos)?',
        respuesta: 'Aplico el principio de mínimo privilegio: cada persona o servicio accede solo a lo que necesita, con permisos por grupo y no por persona. Clasifico las columnas sensibles (cédulas, salarios, datos de salud) y las enmascaro o restrinjo con máscaras de columna o filtros de fila. Las credenciales van en un gestor de secretos, nunca en el código. Mantengo linaje y auditoría para saber quién leyó qué y de dónde viene cada dato. En Databricks esto se centraliza con Unity Catalog.',
        porque: 'Las empresas reguladas (bancos, salud) lo preguntan siempre; un error aquí tiene consecuencias legales.',
        ejemplo: P`-- Unity Catalog: solo RR. HH. ve el salario
CREATE FUNCTION ocultar_salario(s DECIMAL) RETURN CASE WHEN is_account_group_member('rrhh') THEN s ELSE NULL END;
ALTER TABLE silver.empleados ALTER COLUMN salario SET MASK ocultar_salario;`,
        contar: 'Explica el porqué de negocio: "los analistas de ventas no necesitan ver salarios; con la máscara compartimos la misma tabla sin exponer el dato".',
        evita: 'Copiar tablas sensibles a otra carpeta "para trabajar más cómodo".' },

      /* ---------------- Análisis y negocio ---------------- */
      { id: 'b26', cat: 'Análisis y negocio', nivel: 'Intermedio', rol: 'DA',
        pregunta: 'Las ventas cayeron 20% esta semana. ¿Cómo lo investigas?',
        respuesta: 'Con hipótesis ordenadas, no al azar. 1) Confirmo que el dato es real: ¿el pipeline cargó todo?, ¿hay un día faltante o un cambio de definición? 2) Comparo contra la misma semana del año pasado y la tendencia (estacionalidad, feriados). 3) Descompongo: ¿cayó la cantidad de transacciones o el ticket promedio? 4) Segmento por tienda, región, canal, categoría y método de pago para ubicar dónde está la caída. 5) Busco causas externas o internas: precios, inventario agotado, una promoción que terminó, la competencia. 6) Comunico la causa más probable, el nivel de confianza y la acción recomendada.',
        porque: 'Es la pregunta de caso de negocio más común para analistas. Evalúa estructura de pensamiento y comunicación.',
        ejemplo: P`ventas = transacciones × ticket promedio
Semana actual: 8,000 × 1,250 = 10.0 M   Semana anterior: 10,000 × 1,250 = 12.5 M
→ La caída viene de menos transacciones, no del ticket. Siguiente paso: ¿en qué tiendas?`,
        contar: 'Termina con una recomendación concreta, no solo con el diagnóstico.',
        evita: 'Ir directo a "fue la competencia" sin revisar primero si el dato está completo.' },
      { id: 'b27', cat: 'Análisis y negocio', nivel: 'Intermedio', rol: 'DA',
        pregunta: '¿Cómo defines y mides un KPI? Ejemplo: retención de clientes.',
        respuesta: 'Un buen KPI tiene una definición exacta (numerador, denominador, periodo y exclusiones), un responsable, una fuente única y una meta. Para retención: de los clientes que compraron por primera vez en un mes (cohorte), qué porcentaje vuelve a comprar en los meses siguientes. Se presenta como tabla de cohortes para ver si los clientes nuevos se quedan más o menos que antes.',
        porque: 'Evalúa si piensas en el negocio y si evitas ambigüedades que generan reportes contradictorios.',
        ejemplo: P`retención mes 1 = clientes de la cohorte de enero que compraron en febrero
                  ÷ clientes cuya primera compra fue en enero`,
        contar: '"Dos áreas reportaban cifras distintas de clientes activos porque una contaba registros y la otra compradores. Propuse una definición única y la documenté en el modelo."',
        evita: 'Dar el nombre del KPI sin su fórmula exacta.' },
      { id: 'b28', cat: 'Análisis y negocio', nivel: 'Intermedio', rol: 'DA',
        pregunta: '¿Cuál es la diferencia entre una medida y una columna calculada en Power BI? ¿Qué hace CALCULATE?',
        respuesta: 'Una columna calculada se calcula fila por fila al actualizar el modelo y se guarda (ocupa memoria); sirve para clasificar o filtrar. Una medida se calcula al momento según los filtros de la visualización (el contexto de filtro) y no se guarda; es lo correcto para totales, porcentajes y KPIs. CALCULATE evalúa una expresión cambiando ese contexto: por ejemplo, ventas solo de una categoría o del año anterior.',
        porque: 'Es la pregunta de Power BI más frecuente para analistas. Mide si entiendes el contexto de filtro, la base de DAX.',
        ejemplo: P`Ventas = SUM(fact_ventas[monto])
Ventas Bebidas = CALCULATE([Ventas], dim_producto[categoria] = "Bebidas")
Ventas Año Anterior = CALCULATE([Ventas], SAMEPERIODLASTYEAR(dim_fecha[fecha]))`,
        contar: 'Menciona tu proyecto de Power BI y una medida que te costó resolver y cómo la validaste contra un total conocido.',
        evita: 'Crear columnas calculadas para porcentajes: no responden a los filtros como se espera.' },

      /* ---------------- Comportamiento ---------------- */
      { id: 'b29', cat: 'Comportamiento', nivel: 'Intermedio', rol: 'DE y DA',
        pregunta: 'Háblame de un proyecto de datos del que estés orgulloso.',
        respuesta: 'Usa la estructura STAR: Situación (el problema y por qué importaba), Tarea (tu responsabilidad), Acción (lo que hiciste tú, con decisiones técnicas y su porqué) y Resultado (con números). Elige un proyecto donde tomaste decisiones, no uno donde solo seguiste un tutorial. Ten preparada la versión de 1 minuto y la de 5 minutos.',
        porque: 'Es casi seguro que la pregunten. Evalúan si entiendes el impacto de tu trabajo y si sabes explicarlo a alguien que no es técnico.',
        ejemplo: P`S: Los datos del tipo de cambio venían en archivos con formatos distintos y errores.
T: Construir un pipeline confiable y un reporte para seguir los indicadores.
A: Medallion en Databricks, validaciones en silver, cuarentena, pruebas de conciliación.
R: Conciliación exacta con la fuente oficial y el reporte se actualiza solo.`,
        contar: 'Adapta el ejemplo a tu proyecto real con tus cifras reales. Nunca inventes métricas: te van a preguntar cómo las mediste.',
        evita: 'Hablar en plural todo el tiempo ("hicimos"): el entrevistador quiere saber qué hiciste tú.' },
      { id: 'b30', cat: 'Comportamiento', nivel: 'Senior', rol: 'DE y DA',
        pregunta: 'Cuéntame de una vez que un dato o un pipeline falló en producción, o que no estuviste de acuerdo con un requerimiento.',
        respuesta: 'Quieren ver cómo actúas bajo presión y con responsabilidad. Estructura: qué pasó, cómo lo detectaste, qué hiciste primero para contener el impacto (avisar a los usuarios, pausar el reporte), cómo encontraste la causa raíz, cómo lo corregiste y qué cambiaste para que no vuelva a pasar (una prueba, una alerta, un proceso). Si fue un desacuerdo, muestra que lo resolviste con datos y escuchando, no imponiendo.',
        porque: 'Evalúa madurez: todos los sistemas fallan; lo que diferencia a un senior es cómo responde y qué aprende.',
        ejemplo: P`Qué pasó: un reporte mostró ventas en cero un lunes.
Contención: avisé al gerente en 15 minutos y marqué el reporte como "en revisión".
Causa raíz: el proveedor cambió el nombre de una columna.
Corrección: reprocesé el día (carga idempotente).
Prevención: prueba de esquema en bronze + alerta automática.`,
        contar: 'Puedes usar experiencias de operaciones o de calidad: un análisis de causa raíz en planta demuestra la misma habilidad.',
        evita: 'Culpar a otros o decir que "nunca has tenido un error".' }
    ]
  };

  /* ============================================================
     Diseño de sistemas: lo que se hace ANTES de construir.
     Preguntas de entrevista sobre levantar requisitos con el
     negocio y convertirlos en decisiones técnicas.
     ============================================================ */
  root.LABBANCO.sistemas = [
    { id: 's1', cat: 'Requisitos y negocio', nivel: 'Intermedio', rol: 'DE y DA',
      pregunta: 'Antes de construir un pipeline o un dashboard, ¿qué le preguntas al negocio?',
      respuesta: 'Empiezo por el problema y no por la herramienta. Mis preguntas van en este orden: 1) ¿Qué decisión se va a tomar con estos datos y quién la toma? 2) ¿Qué preguntas exactas debe responder y con qué métricas (y cómo se calcula cada una)? 3) ¿De dónde salen los datos, quién es el dueño de cada fuente y cómo puedo acceder? 4) ¿Cada cuánto llegan los datos y qué tan frescos deben estar para el usuario? 5) ¿Cuánto volumen hay hoy y cuánto crecerá? 6) ¿Qué pasa si el dato llega tarde o mal: cuál es el impacto? 7) ¿Hay datos sensibles y quién puede verlos? 8) ¿Dónde se va a consumir (Power BI, Excel, una app, un modelo)? 9) ¿Cómo sabremos que el resultado es correcto: contra qué número lo cuadramos?',
      porque: 'Es la pregunta que muestra si piensas como alguien que resuelve problemas del negocio o como alguien que solo escribe código. Un pipeline perfecto que responde la pregunta equivocada no sirve.',
      ejemplo: `Pedido: "Quiero un dashboard de ventas".
Preguntas que cambian el diseño:
- ¿Ventas brutas o netas de devoluciones?           → definición de la métrica
- ¿Lo revisan una vez al día o durante el día?       → batch diario vs cada hora
- ¿Por tienda, por vendedor o por producto?          → granularidad del modelo
- ¿Contra qué reporte lo validamos? (el de finanzas) → prueba de conciliación`,
      contar: 'Cuenta un caso donde una pregunta cambió el proyecto: "pensaban que necesitaban tiempo real, pero al preguntar descubrí que el gerente revisaba el reporte una vez al día a las 8:00 a. m. Un batch nocturno era suficiente y mucho más barato." Usa un caso tuyo, aunque sea de operaciones.',
      evita: 'Empezar a hablar de Databricks, Spark o Kafka antes de entender para qué son los datos.' },
    { id: 's2', cat: 'Frecuencia y latencia', nivel: 'Intermedio', rol: 'DE',
      pregunta: '¿Batch, micro-batch o streaming (tiempo real)? ¿Cómo decides?',
      respuesta: 'Lo decide la necesidad del negocio, no la moda. La pregunta clave es: "¿qué decisión se toma con este dato y cuánto cuesta que llegue tarde?". Batch (una o pocas veces al día) sirve para reportes de gestión, cierres y la mayoría de los dashboards: es más simple, barato y fácil de reprocesar. Micro-batch (cada 5–15 minutos) sirve cuando se necesita frescura durante el día, como inventario o ventas del día. Streaming (segundos) se justifica cuando hay que actuar de inmediato: detección de fraude, alertas de máquinas, precios dinámicos. Cada paso hacia el tiempo real sube el costo, la complejidad y lo difícil que es operar y corregir.',
      porque: 'Evalúa si sabes equilibrar valor contra costo. Muchos candidatos proponen streaming para todo; un senior explica por qué no hace falta.',
      ejemplo: `Caso                                  Latencia necesaria   Diseño
Reporte de ventas para gerencia       1 día               Batch nocturno
Inventario disponible en tiendas      15 minutos          Micro-batch
Bloquear una transacción sospechosa   < 1 segundo         Streaming
(En Databricks, el mismo código de Structured Streaming puede correr
 con trigger(availableNow=True) como batch, o continuo como streaming.)`,
      contar: '"Propuse micro-batch cada 15 minutos en vez de streaming: cumplía lo que el usuario necesitaba y costaba una fracción. Dejé el diseño preparado para bajar el intervalo si algún día hacía falta."',
      evita: 'Decir "tiempo real" sin preguntar qué significa para el usuario: para muchos, "en tiempo real" significa "actualizado hoy".' },
    { id: 's3', cat: 'Fuentes y carga', nivel: 'Senior', rol: 'DE',
      pregunta: '¿Carga completa, incremental o CDC? ¿Qué necesitas saber de la fuente para decidir?',
      respuesta: 'Necesito saber cómo cambia la fuente. Preguntas: ¿tiene una llave única confiable? ¿tiene una columna de fecha de modificación? ¿los registros se actualizan o se borran, o solo se agregan? ¿cuánto pesa la tabla completa? ¿puedo leer el log de cambios de la base? Con eso decido: carga completa si la tabla es pequeña o no hay forma confiable de saber qué cambió; incremental por watermark si hay fecha de modificación confiable y los borrados no importan; CDC (captura de cambios del log de la base) si hay actualizaciones y borrados frecuentes y la tabla es grande.',
      porque: 'Es una decisión de diseño que define el costo, la frescura y la exactitud del pipeline. Muestra que conoces las fuentes y no solo el destino.',
      ejemplo: `Fuente                         Decisión
Catálogo de 3,000 productos     Carga completa diaria (pequeña, se reemplaza)
Ventas: solo se agregan filas   Incremental por fecha/id
Clientes: cambian y se borran   CDC → MERGE en silver (con borrados lógicos)`,
      contar: 'Explica cómo verificaste lo que te dijeron: "me dijeron que la fecha de modificación siempre se actualizaba, pero al revisar encontré registros editados sin cambio de fecha; por eso agregué una ventana de relectura de 3 días."',
      evita: 'Confiar en una columna de fecha sin comprobar que la fuente la actualiza en todos los casos.' },
    { id: 's4', cat: 'Volumen y capacidad', nivel: 'Senior', rol: 'DE',
      pregunta: '¿Cómo estimas el volumen y el crecimiento antes de diseñar?',
      respuesta: 'Hago una estimación rápida con números redondos: registros por día × tamaño promedio por registro × días que hay que guardar, y le agrego el crecimiento esperado. Con eso decido si alcanza una base tradicional o hace falta un motor distribuido, cómo particionar, cuánto costará el almacenamiento y cuánto tardará reprocesar el histórico. No necesita ser exacto: necesita el orden de magnitud correcto.',
      porque: 'En entrevistas de diseño esperan que hagas este cálculo en voz alta. Demuestra que tus decisiones (Spark sí o no, particiones, costos) tienen fundamento.',
      ejemplo: `500 tiendas × 2,000 tickets/día × 5 líneas = 5 M filas/día
5 M × ~200 bytes ≈ 1 GB/día sin comprimir (≈ 150–250 MB en Parquet)
1 año ≈ 1.8 mil millones de filas, ~70 GB en Parquet
→ Particionar o agrupar por fecha; Spark/lakehouse tiene sentido;
  un reproceso de un día es barato, el de un año hay que planificarlo.`,
      contar: 'Haz el cálculo en la pizarra paso a paso y redondea sin miedo. Al final di qué decisión cambia con ese número.',
      evita: 'Decir "big data" sin cifras, o elegir Spark para unos pocos miles de filas.' },
    { id: 's5', cat: 'Frecuencia y latencia', nivel: 'Senior', rol: 'DE',
      pregunta: '¿Qué es un SLA de datos y cómo lo defines con el negocio?',
      respuesta: 'Es el acuerdo de servicio con quien usa los datos. Lo defino en términos que el negocio entiende: frescura ("los datos de ayer estarán listos a las 7:00 a. m."), disponibilidad ("el dashboard funciona el 99% de los días hábiles"), calidad ("las ventas cuadran con contabilidad con diferencia menor a 0.1%") y tiempo de respuesta ante un incidente ("si falla, aviso antes de las 7:30 y lo corrijo el mismo día"). Luego lo convierto en controles técnicos: hora límite del job, alertas, pruebas y un responsable de guardia.',
      porque: 'Convierte expectativas vagas ("que esté actualizado") en compromisos medibles. Es una conversación típica de nivel senior.',
      ejemplo: `SLA acordado: datos de ayer listos 7:00 a. m., lunes a sábado.
Controles:
- El job empieza 4:00 a. m.; alerta si a las 6:30 no ha terminado
- Prueba de frescura: MAX(fecha) = ayer
- Prueba de volumen: filas de ayer dentro de ±30% del promedio
- Aviso automático a usuarios si se incumple`,
      contar: '"Antes del SLA, los usuarios abrían el reporte a las 6:00 y veían datos viejos sin saberlo. Acordamos la hora, agregué un sello de última actualización en el dashboard y las quejas desaparecieron."',
      evita: 'Prometer disponibilidad del 100% o tiempos que dependen de una fuente que no controlas.' },
    { id: 's6', cat: 'Requisitos y negocio', nivel: 'Intermedio', rol: 'DE y DA',
      pregunta: 'El requerimiento es ambiguo o dos áreas piden cosas distintas. ¿Qué haces?',
      respuesta: 'No adivino. 1) Escribo lo que entendí en un documento corto con ejemplos concretos (una fila de ejemplo, una cifra calculada a mano) y lo valido con quienes lo pidieron. 2) Si dos áreas definen distinto la misma métrica, pongo ambas definiciones lado a lado con su resultado y lo llevo a quien decide (el dueño del dato o el gerente), para que exista una sola definición oficial. 3) Mientras tanto, entrego una primera versión pequeña para obtener opiniones reales, en vez de construir todo y descubrir al final que no era lo que querían.',
      porque: 'Evalúa comunicación y manejo de stakeholders, que en la práctica es tan importante como el SQL.',
      ejemplo: `"Cliente activo"
Ventas:     compró en los últimos 90 días     → 12,400
Marketing:  abrió un correo en 30 días        → 31,900
Propuesta: dos métricas con nombres distintos ("comprador activo" y
"cliente comprometido") y documentadas en el modelo semántico.`,
      contar: 'Usa experiencias de coordinación con varias áreas (producción, ventas, finanzas): el mecanismo es el mismo que en datos.',
      evita: 'Elegir tú la definición sin consultarlo, o esperar a tener todo "perfectamente definido" para empezar.' },
    { id: 's7', cat: 'Requisitos y negocio', nivel: 'Senior', rol: 'DE y DA',
      pregunta: '¿Qué pones en un documento de diseño antes de empezar a construir?',
      respuesta: 'Un documento corto (1–3 páginas) que cualquiera pueda revisar: objetivo y decisión de negocio que apoya; usuarios y cómo consumirán los datos; métricas con su definición exacta; fuentes, dueños y forma de acceso; frecuencia, volumen y SLA; arquitectura propuesta (capas, herramientas) y por qué; reglas de calidad y cómo se validará el resultado; seguridad y permisos; riesgos y supuestos; y, muy importante, lo que queda fuera del alcance. Se revisa con el negocio y con el equipo técnico antes de escribir código.',
      porque: 'Muestra madurez: evita retrabajo, deja las decisiones por escrito y facilita que otros revisen. Las empresas grandes lo exigen.',
      ejemplo: `Diseño: KPIs de tipo de cambio
Objetivo:     seguir la variación diaria y mensual del USD/DOP
Usuarios:     finanzas, en Power BI, cada mañana
Fuente:       archivo oficial del Banco Central, diario
SLA:          listo 8:00 a. m.; prueba de conciliación con la fuente
Fuera de alcance: pronósticos, otras monedas (fase 2)`,
      contar: 'Si tu proyecto de portafolio tiene README con arquitectura y decisiones, menciónalo: es exactamente esto.',
      evita: 'Escribir un documento de 30 páginas que nadie lee, o no dejar nada por escrito.' },
    { id: 's8', cat: 'Arquitectura', nivel: 'Senior', rol: 'DE',
      pregunta: '¿Data warehouse, data lake o lakehouse? ¿Cómo eliges?',
      respuesta: 'Depende de los tipos de datos, los usuarios y el equipo. Un data warehouse (Snowflake, BigQuery, Synapse) es ideal para datos estructurados y consultas SQL de BI, con poco mantenimiento. Un data lake guarda cualquier formato barato, pero sin gobierno se vuelve un "pantano". Un lakehouse (Databricks, Microsoft Fabric) combina ambos: archivos abiertos (Delta/Parquet) con transacciones, gobierno y SQL, y sirve a la vez a BI, ingeniería y machine learning. También pesan lo que la empresa ya usa (si todo es Microsoft, Fabric encaja), el costo y las habilidades del equipo.',
      porque: 'No buscan una respuesta "correcta" sino criterios claros. Muestra que conoces el panorama y que decides por contexto.',
      ejemplo: `Empresa con Power BI y Office 365, datos de ERP y Excel → Fabric
Equipo con Spark, datos semiestructurados y ML            → Databricks
Solo reportes SQL sobre datos estructurados               → warehouse`,
      contar: 'Explica por qué elegiste la plataforma de tu proyecto y qué harías distinto en una empresa con otro contexto.',
      evita: 'Defender una herramienta como si fuera la única opción.' },
    { id: 's9', cat: 'Confiabilidad y operación', nivel: 'Senior', rol: 'DE',
      pregunta: '¿Cómo diseñas un pipeline pensando en que va a fallar?',
      respuesta: 'Asumo que fallará y diseño para recuperarme rápido: tareas idempotentes que se pueden reintentar sin duplicar; reintentos automáticos con espera para errores temporales; registros problemáticos a cuarentena en lugar de detener todo por una fila; alertas con contexto (qué falló, en qué paso, a quién avisar); checkpoints para retomar desde donde quedó; capacidad de backfill por fecha; y un manual corto (runbook) que diga qué hacer en los fallos más comunes.',
      porque: 'Diferencia a quien ha operado pipelines en producción de quien solo los ha construido.',
      ejemplo: `Fallo                         Respuesta del diseño
La API responde 503            Reintento 3 veces con espera 1, 2, 4 min
Una fila con fecha inválida    Va a cuarentena; el resto continúa
El archivo no llegó a las 5:00 Alerta y el dashboard muestra la fecha del último dato
Hay que corregir marzo         Backfill por fecha, idempotente`,
      contar: 'Relaciónalo con tu experiencia en calidad: "en planta no se detiene toda la línea por una pieza defectuosa: se separa, se registra y se analiza la causa".',
      evita: 'Decir "lo monitoreo manualmente cada mañana".' },
    { id: 's10', cat: 'Fuentes y carga', nivel: 'Senior', rol: 'DE',
      pregunta: '¿Qué haces si la fuente cambia su esquema sin avisar? ¿Qué es un contrato de datos?',
      respuesta: 'Primero, me protejo: valido el esquema al entrar (bronze) y, si falta una columna obligatoria o cambia un tipo, el pipeline se detiene antes de contaminar silver y gold, y alerta. Columnas nuevas se registran sin romper nada. Segundo, lo prevengo con un contrato de datos: un acuerdo escrito con el equipo dueño de la fuente que define columnas, tipos, significado, frecuencia y cómo se avisan los cambios. Así un cambio se vuelve una conversación planificada y no un incidente.',
      porque: 'Los cambios de esquema son de los incidentes más comunes. Evalúa si piensas en prevención y en relaciones con otros equipos.',
      ejemplo: `contrato: ventas_diarias
dueño: equipo de sistemas de caja
columnas:
  venta_id:  entero, único, obligatorio
  fecha:     fecha (AAAA-MM-DD), obligatorio
  monto:     decimal(12,2), >= 0
frecuencia: diaria, antes de las 5:00 a. m.
cambios: avisar con 2 semanas; versiones v1, v2…`,
      contar: '"Un proveedor renombró una columna. La validación de esquema detuvo la carga en bronze, nadie vio números en cero y acordamos con ellos avisar los cambios con anticipación."',
      evita: 'Activar la evolución automática del esquema para todo sin revisar lo que entra.' },
    { id: 's11', cat: 'Arquitectura', nivel: 'Intermedio', rol: 'DE',
      pregunta: '¿Cómo tomas en cuenta los costos al diseñar?',
      respuesta: 'Los costos son un requisito más. Los principales factores son el cómputo (cuánto tiempo y qué tamaño de clúster), el almacenamiento y el movimiento de datos. Reduzco costos procesando solo lo nuevo (incremental), leyendo solo columnas y particiones necesarias, pre-agregando en gold lo que el dashboard consulta muchas veces, apagando clústeres inactivos o usando cómputo serverless, ajustando la frecuencia a lo que el negocio necesita y borrando o archivando datos que nadie usa. Y lo mido: costo por ejecución y por tabla.',
      porque: 'En la nube cada decisión técnica tiene un precio. Las empresas valoran a quien diseña pensando en eso.',
      ejemplo: `Antes: el dashboard consultaba 2 años de detalle en cada clic
Después: tabla gold diaria (365 filas por tienda por año)
→ consultas de segundos y mucho menos cómputo`,
      contar: 'Da una cifra si la tienes; si no, explica el razonamiento y cómo lo medirías.',
      evita: 'Ignorar el costo ("la nube escala sola") o sacrificar requisitos del negocio por ahorrar.' },
    { id: 's12', cat: 'Requisitos y negocio', nivel: 'Intermedio', rol: 'DE y DA',
      pregunta: '¿Cómo validas con el negocio que lo que construiste es correcto?',
      respuesta: 'Defino desde el inicio contra qué se compara: un reporte oficial, un cierre contable o un cálculo manual. Al terminar: 1) concilio totales y conteos contra esa referencia; 2) reviso casos concretos con el usuario (un cliente, un día, una tienda que él conoce bien); 3) hago una prueba de aceptación donde el usuario responde sus propias preguntas con la herramienta; 4) documento diferencias conocidas y su explicación. Solo después se declara "listo".',
      porque: 'La confianza en los datos se gana con validación visible. Evalúa si cierras el ciclo con el usuario.',
      ejemplo: `Conciliación de marzo
Fuente (contabilidad):  RD$ 48,215,330.00
Gold (lakehouse):       RD$ 48,215,330.00   Diferencia: 0.00
Caso revisado con el usuario: tienda Santiago Centro, 15/03 ✔`,
      contar: 'En tu proyecto RD Economic puedes mostrar la conciliación con la fuente oficial: es la evidencia de que validaste.',
      evita: 'Entregar sin validar y esperar a que el usuario encuentre los errores.' },
    { id: 's13', cat: 'Arquitectura', nivel: 'Senior', rol: 'DE',
      pregunta: 'Diseña un sistema para mostrar pedidos en tiempo casi real en un tablero operativo.',
      respuesta: 'Primero confirmo requisitos: ¿qué tan fresco (segundos o minutos)?, ¿cuántos eventos por segundo?, ¿qué se hace con el dato (alertar, mirar)? Propuesta típica: la aplicación publica cada pedido como evento en una cola (Kafka, Event Hubs); un proceso de streaming lo lee, lo deduplica por id de pedido, maneja eventos que llegan tarde con un watermark y escribe en una tabla Delta bronze/silver; una tabla gold agrega por ventana de tiempo (pedidos por minuto, por estado) para el tablero. Además, un proceso batch nocturno reconcilia contra la base transaccional y corrige diferencias. Monitoreo de retraso (lag) y alertas.',
      porque: 'Es la variante de streaming de la pregunta de diseño. Evalúan conceptos (eventos, duplicados, datos tardíos, reconciliación) más que herramientas.',
      ejemplo: `App de pedidos → cola de eventos (Event Hubs/Kafka)
  → Structured Streaming: dedupe por pedido_id + watermark 10 min
  → silver.pedidos_eventos (Delta)
  → gold.pedidos_por_minuto → tablero (refresco 1 min)
Batch nocturno: reconciliar contra la base de pedidos`,
      contar: 'Cierra con el compromiso: "si el negocio acepta 15 minutos de retraso, haría lo mismo con micro-batch y bajaría el costo".',
      evita: 'Olvidar los duplicados y los eventos que llegan desordenados: en streaming siempre ocurren.' },
    { id: 's14', cat: 'Seguridad y gobierno', nivel: 'Intermedio', rol: 'DE y DA',
      pregunta: '¿Qué preguntas de seguridad y gobierno haces antes de construir?',
      respuesta: '¿Hay datos personales o sensibles (cédulas, salarios, salud, datos de clientes)? ¿Quién puede ver qué: todos los datos, solo su región, solo agregados? ¿Hay regulación o políticas internas que cumplir (retención, anonimización)? ¿Cuánto tiempo se deben guardar los datos y cuándo se borran? ¿Quién es el dueño de cada dato y quién aprueba accesos? Con las respuestas defino permisos por grupo, máscaras de columnas, filtros por fila, cifrado y auditoría desde el diseño, no al final.',
      porque: 'Agregar seguridad al final es caro y riesgoso. Las empresas reguladas lo evalúan siempre.',
      ejemplo: `Requisito: gerentes regionales ven solo su región; nadie fuera de RR. HH. ve salarios.
Diseño: filtro por fila según el grupo del usuario (RLS en Power BI o
Unity Catalog) + máscara en la columna salario.`,
      contar: 'Menciona la seguridad a nivel de fila (RLS) si la has configurado en Power BI.',
      evita: 'Dar acceso total "mientras tanto" y planear restringirlo después.' }
  ];

  /* Lista de verificación: preguntas antes de construir */
  root.LABBANCO.checklist = [
    ['1. Objetivo de negocio: ', '¿Qué decisión se va a tomar? ¿Quién la toma? ¿Qué pasa hoy sin estos datos?'],
    ['2. Métricas: ', '¿Qué se mide exactamente? Fórmula, filtros, exclusiones y unidad de cada métrica.'],
    ['3. Usuarios y consumo: ', '¿Quién lo usa, en qué herramienta (Power BI, Excel, app, modelo) y cada cuánto lo mira?'],
    ['4. Fuentes: ', '¿Dónde están los datos, en qué formato, quién es el dueño y cómo se accede (base, API, archivos)?'],
    ['5. Frecuencia y latencia: ', '¿Cada cuánto llegan los datos? ¿Qué tan frescos deben estar? ¿Batch, micro-batch o tiempo real?'],
    ['6. Forma de carga: ', '¿Los registros solo se agregan o también cambian y se borran? ¿Hay llave única y fecha de modificación? ¿Completa, incremental o CDC?'],
    ['7. Volumen y crecimiento: ', '¿Cuántas filas por día hoy? ¿Cuánto crecerá? ¿Cuánto histórico se necesita?'],
    ['8. Calidad: ', '¿Qué es un dato válido? ¿Contra qué se concilia? ¿Qué hacemos con los registros malos?'],
    ['9. SLA: ', '¿A qué hora debe estar listo? ¿Qué pasa si falla y quién se entera?'],
    ['10. Seguridad: ', '¿Hay datos sensibles? ¿Quién puede ver qué? ¿Cuánto tiempo se guardan?'],
    ['11. Costo y equipo: ', '¿Qué presupuesto hay? ¿Qué plataforma usa ya la empresa y qué sabe operar el equipo?'],
    ['12. Alcance: ', '¿Qué entra en la primera versión y qué queda para después?']
  ];

  /* ============================================================
     Respuestas por nivel: cómo suena la misma respuesta en
     boca de un junior, un semi-senior y un senior.
     ============================================================ */
  const NIV = {
    b2: ['"INNER deja las filas que coinciden y LEFT conserva todas las de la izquierda." Es correcto, pero se queda en la sintaxis.',
         'Explica los cuatro tipos y advierte que un JOIN de uno a muchos repite filas, así que hay que sumar a la granularidad correcta.',
         'Además revisa la cardinalidad antes de unir (COUNT vs COUNT DISTINCT de la llave), deja una prueba de unicidad en el modelo para que no vuelva a pasar y explica el impacto: un KPI inflado que llega a gerencia.'],
    b3: ['Resuelve con ORDER BY y LIMIT o con MAX en una subconsulta; funciona para un caso, pero no para "uno por departamento".',
         'Usa ROW_NUMBER o DENSE_RANK con PARTITION BY y explica la diferencia cuando hay empates.',
         'Pregunta primero qué quiere el negocio con los empates, cubre NULL y departamentos sin empleados, y menciona el rendimiento (índice por departamento y salario, o QUALIFY en el motor que usen).'],
    b7: ['"Le pondría un índice" o "le daría más recursos", sin haber mirado nada.',
         'Lee el plan de ejecución, quita SELECT *, cambia los filtros que no usan índice y crea los índices adecuados.',
         'Mide antes y después, identifica el cuello de botella (lectura, shuffle, sesgo, archivos pequeños), decide si se arregla la consulta o el modelo (tabla agregada, particiones, clustering) y considera el costo y a quién más afecta el cambio.'],
    b13: ['Define tabla de hechos y de dimensiones.',
          'Empieza por la granularidad, usa llaves sustitutas y una dimensión de fecha, y explica por qué Power BI prefiere la estrella.',
          'Habla de dimensiones compartidas entre varios hechos, de SCD, de tablas de foto periódica (snapshot) y de cómo el modelo apoya la seguridad por fila y el rendimiento.'],
    b15: ['"Tipo 1 sobrescribe y tipo 2 guarda historia."',
          'Implementa el tipo 2 con fechas de vigencia y una bandera de vigente usando MERGE, y sabe consultar "cómo era a una fecha".',
          'Decide qué columnas merecen historia, maneja cambios que llegan tarde o desordenados, conecta el hecho con la versión correcta mediante llaves sustitutas y controla el crecimiento de la tabla.'],
    b17: ['Da las dos definiciones.',
          'Explica por qué hoy predomina ELT (cómputo en la nube, conservar el dato crudo) con su propio flujo Medallion.',
          'Elige según el caso: ETL cuando hay datos sensibles que no deben llegar crudos o el destino es caro; menciona cómo se gobiernan las transformaciones (versiones, pruebas, linaje).'],
    b18: ['Lo confunde con "que no falle" o "que sea rápido".',
          'Lo define bien y lo logra con MERGE por llave o reemplazando la partición del día.',
          'Lo diseña de punta a punta: watermark guardado al final, deduplicación, checkpoints, backfills, efectos externos que no se pueden repetir (correos, llamadas a APIs) y una prueba que demuestra que correr dos veces da lo mismo.'],
    b19: ['"Traigo lo de hoy" usando la fecha actual.',
          'Guarda un watermark en una tabla de control y aplica MERGE.',
          'Agrega una ventana de relectura para datos tardíos justificada con datos, usa CDC si hay borrados, programa una reconciliación completa periódica y planifica el reproceso histórico cuando cambia la lógica.'],
    b20: ['Enumera herramientas: "uso Databricks, Spark y Power BI".',
          'Propone capas bronze, silver y gold, orquestación y pruebas.',
          'Empieza por requisitos y supuestos explícitos, estima el volumen, define el SLA y sus controles, explica compromisos y costos, y cómo evoluciona el diseño si cambian los requisitos.'],
    b24: ['"Reviso los datos antes de publicar."',
          'Pruebas automáticas (unicidad, nulos, relaciones) y cuarentena para lo que falla.',
          'Define dueños y contratos de datos, umbrales que detienen o solo alertan, métricas de calidad visibles para el negocio y análisis de causa raíz para que no se repita.'],
    b26: ['Mira el total por día y dice qué día cayó.',
          'Valida que el dato esté completo, compara con la estacionalidad y segmenta por tienda, canal y producto.',
          'Prioriza hipótesis por impacto, descompone con una fórmula (transacciones × ticket promedio), cuantifica cuánto explica cada causa y termina con una recomendación y su nivel de confianza.'],
    b30: ['Describe el error que ocurrió.',
          'Cuenta cómo lo corrigió.',
          'Primero contención y comunicación, luego causa raíz, después la prevención (prueba, alerta, proceso) y qué cambió en el equipo. Asume responsabilidad sin culpar a nadie.'],
    s1: ['Pregunta qué columnas quieren ver en el reporte.',
         'Pregunta por métricas, fuentes, frecuencia y volumen.',
         'Parte de la decisión de negocio, define cómo se medirá el éxito y contra qué se validará, identifica riesgos, dueños y alcance, y lo deja escrito en un documento corto.'],
    s2: ['"Streaming, porque es lo más moderno."',
         'Elige según la latencia que necesita el usuario.',
         'Compara el valor de la frescura contra su costo, diseña para pasar de micro-batch a streaming sin reescribir y considera la operación: duplicados, eventos tardíos y quién atiende las alertas.'],
    s9: ['Revisa manualmente cuando algo falla.',
         'Reintentos, alertas e idempotencia.',
         'Clasifica los fallos (temporales, de datos, de lógica) y define la respuesta para cada uno, con runbook, backfill, objetivos de servicio y una revisión después de cada incidente.']
  };
  root.LABBANCO.preguntas.concat(root.LABBANCO.sistemas).forEach(q => { if (NIV[q.id]) q.niveles = NIV[q.id]; });

  /* ============================================================
     Casos de diseño resueltos de punta a punta.
     Cada caso sigue el orden que se espera en una entrevista:
     preguntas → supuestos → estimación → arquitectura → modelo →
     calidad → operación → compromisos. Las cifras son supuestos
     del ejercicio, no datos reales.
     ============================================================ */
  root.LABBANCO.casos = [
    { id: 'c1', titulo: 'Ventas diarias de una cadena de 500 tiendas', rol: 'DE', nivel: 'Semi-senior',
      enunciado: 'La gerencia quiere un dashboard con las ventas de ayer por tienda, producto y región, listo cada mañana. Cada tienda envía un archivo con sus tickets al cierre del día. Diseña la solución.',
      preguntas: [
        ['¿Quién usa el dashboard y a qué hora?', 'Gerentes regionales y la dirección, a las 7:30 a. m.'],
        ['¿Cómo y cuándo llegan los archivos?', 'CSV por tienda a un almacenamiento en la nube, entre 11:00 p. m. y 4:00 a. m.'],
        ['¿Las ventas se corrigen después?', 'Sí: devoluciones y anulaciones hasta 3 días después.'],
        ['¿Contra qué se valida?', 'Contra el cierre de caja que recibe finanzas.'],
        ['¿Cuánto histórico se necesita?', 'Tres años, para comparar con el año anterior.']
      ],
      estimacion: `500 tiendas × 2,000 tickets × 5 líneas = 5 M filas/día
5 M × ~200 bytes ≈ 1 GB/día en CSV → ~200 MB/día en Parquet/Delta
3 años ≈ 5,500 M filas ≈ 220 GB en Delta → lakehouse con particiones por fecha`,
      arquitectura: `Archivos CSV (11 p. m. – 4 a. m.)
  → bronze.ventas_raw      Auto Loader, columnas _archivo y _cargado_en
  → silver.ventas          tipos, dedupe por (tienda, ticket, línea), reglas → cuarentena
  → gold.fact_ventas       una fila por línea de venta
  → gold.ventas_dia_tienda agregado diario para el dashboard
  → Power BI (actualización 6:45 a. m.)
Orquestación: job a las 4:15 a. m. con reintentos; alerta si a las 6:30 no terminó.`,
      modelo: `fact_ventas(fecha_key, tienda_key, producto_key, ticket_id, linea, cantidad, monto, es_devolucion)
dim_tienda(tienda_key, nombre, ciudad, region, gerente)
dim_producto(producto_key, sku, nombre, categoria, marca)
dim_fecha(fecha_key, fecha, semana, mes, anio, es_feriado)
Granularidad: una fila por línea de ticket.`,
      calidad: ['Cada tienda activa envió su archivo (si falta, alerta con la lista de tiendas).', 'Llave única tienda + ticket + línea.', 'Montos y cantidades dentro de rangos razonables; fechas del día esperado.', 'Reconciliación diaria del total por tienda contra el cierre de caja (diferencia menor a 0.1%).'],
      operacion: ['Reproceso de los últimos 3 días en cada corrida para capturar devoluciones (MERGE por llave, idempotente).', 'Backfill por rango de fechas para corregir histórico.', 'Sello de "última actualización" visible en el dashboard.', 'Runbook: archivo tardío, archivo duplicado, tienda nueva.'],
      compromisos: ['Batch diario en lugar de streaming: el uso es una vez al día y cuesta mucho menos.', 'Tabla gold agregada para que el dashboard no recorra miles de millones de filas.', 'Si mañana piden ventas cada hora, el mismo diseño pasa a micro-batch cambiando la frecuencia del job.'],
      evalua: 'Que empieces preguntando, que la granularidad esté clara, que resuelvas las correcciones de días anteriores sin duplicar y que propongas una validación contra finanzas.',
      errores: ['Proponer streaming sin necesidad.', 'Cargar con INSERT y duplicar las ventas en cada reproceso.', 'Olvidar las tiendas que no enviaron archivo: el total baja y nadie se entera.'],
      rubrica: ['Hice preguntas de requisitos antes de proponer la arquitectura.', 'Estimé el volumen con números.', 'Definí la granularidad de la tabla de hechos.', 'Propuse capas (bronze, silver, gold) con su propósito.', 'Resolví las correcciones tardías de forma idempotente.', 'Incluí pruebas de calidad y una reconciliación con la fuente.', 'Definí el SLA, las alertas y qué pasa si falla.', 'Expliqué al menos un compromiso (costo vs. frescura u otro).'] },

    { id: 'c2', titulo: 'Pagos con detección de fraude casi en tiempo real', rol: 'DE', nivel: 'Senior',
      enunciado: 'Una fintech procesa pagos con tarjeta. Quieren marcar transacciones sospechosas en menos de un minuto y además tener reportes diarios de volumen y fraude. Diseña el sistema de datos.',
      preguntas: [
        ['¿Qué significa "menos de un minuto": para bloquear o para alertar?', 'Para alertar al equipo de riesgo; el bloqueo lo hace otro sistema.'],
        ['¿Cuántas transacciones por segundo en hora pico?', 'Unas 300 por segundo; 8 millones al día.'],
        ['¿Qué reglas definen "sospechosa"?', 'Por ahora reglas: monto alto, muchos intentos en poco tiempo, país distinto al habitual.'],
        ['¿Pueden llegar eventos duplicados o desordenados?', 'Sí; el proveedor reintenta envíos.'],
        ['¿Qué datos son sensibles?', 'El número de tarjeta: llega ya tokenizado, nunca en claro.']
      ],
      estimacion: `Pico: 300 eventos/s × ~1 KB = 0.3 MB/s (manejable para streaming)
Día: 8 M eventos ≈ 8 GB crudo ≈ 1.5 GB en Delta
Ventanas de 10 minutos por tarjeta → estado acotado en memoria`,
      arquitectura: `Servicio de pagos → cola de eventos (Kafka / Event Hubs)
  → Streaming (Structured Streaming / Lakeflow)
       dedupe por transaccion_id + watermark de 10 min
       reglas por ventana (intentos por tarjeta en 5 min, monto, país)
  → silver.pagos (Delta)  y  gold.alertas_fraude → notificación al equipo de riesgo
Batch nocturno: gold.kpi_pagos_dia y reconciliación contra el procesador de pagos`,
      modelo: `silver.pagos(transaccion_id, tarjeta_token, comercio_id, monto, moneda, pais, ts_evento, ts_ingesta, estado)
gold.alertas_fraude(alerta_id, transaccion_id, regla, puntaje, ts_alerta, revisada_por, resultado)
gold.kpi_pagos_dia(fecha, comercio_id, transacciones, monto, alertas, fraude_confirmado)`,
      calidad: ['Sin duplicados por transaccion_id después del dedupe.', 'Retraso (lag) entre evento e ingesta medido y con alerta si supera 60 s.', 'Reconciliación diaria del total contra el procesador de pagos.', 'Esquema validado al entrar; eventos inválidos a una cola de errores.'],
      operacion: ['Checkpoints del streaming para retomar sin perder ni duplicar.', 'Tablero de salud: eventos por segundo, lag, errores.', 'Guardia definida para alertas fuera de horario.', 'Reprocesar desde la cola si hay que corregir una regla.'],
      compromisos: ['Streaming aquí sí se justifica: el valor está en reaccionar en segundos.', 'Watermark de 10 minutos: equilibrio entre esperar eventos tardíos y usar poca memoria.', 'Reglas primero; un modelo de machine learning después, cuando haya fraudes confirmados para entrenarlo.', 'Solo tokens de tarjeta; acceso a los datos de clientes restringido por grupo y auditado.'],
      evalua: 'Que sepas cuándo el tiempo real es necesario, que manejes duplicados y eventos tardíos, que separes la vía rápida (alertas) de la vía batch (reportes y reconciliación) y que cuides los datos sensibles.',
      errores: ['Ignorar duplicados y desorden de eventos.', 'Guardar números de tarjeta en claro.', 'No tener forma de saber si el streaming se atrasó.'],
      rubrica: ['Aclaré qué significa "tiempo real" para el negocio.', 'Estimé la carga en el pico (eventos por segundo).', 'Usé una cola de eventos y un proceso de streaming.', 'Manejé duplicados y eventos tardíos (dedupe y watermark).', 'Separé alertas en tiempo real de los reportes batch.', 'Incluí la reconciliación contra la fuente.', 'Protegí los datos sensibles (tokens, permisos, auditoría).', 'Expliqué cómo monitorear el lag y qué hacer si falla.'] },

    { id: 'c3', titulo: 'Ingesta diaria desde una API externa con límites', rol: 'DE', nivel: 'Intermedio',
      enunciado: 'Necesitamos traer cada día los datos de una API de un proveedor (por ejemplo, resultados deportivos o tipos de cambio) para análisis. La API pagina los resultados y permite 60 llamadas por minuto. Diseña la ingesta.',
      preguntas: [
        ['¿Cuántos registros por día y cuánto histórico?', 'Unos 20,000 registros diarios; histórico de 5 años para la carga inicial.'],
        ['¿La API permite filtrar por fecha de modificación?', 'Sí, con el parámetro updated_since.'],
        ['¿Los registros se corrigen después?', 'Sí, durante los 2 días siguientes.'],
        ['¿Cómo se autentica?', 'Con una clave de API.'],
        ['¿Qué pasa si la API cambia su formato?', 'El proveedor avisa a veces, pero no siempre.']
      ],
      estimacion: `20,000 registros / 100 por página = 200 llamadas/día → unos 4 minutos con el límite
Carga inicial: 5 años ≈ 36 M registros → 365,000 llamadas ≈ 4–5 días a 60/min
→ se hace por rangos de fechas, en partes, guardando el avance`,
      arquitectura: `Job diario (Python)
  → pide páginas con updated_since = último watermark − 2 días
  → guarda cada respuesta JSON tal cual en bronze (con fecha de carga y página)
  → silver: aplana el JSON, tipa, dedupe por id, MERGE
  → gold: tablas para análisis
Clave de API en un gestor de secretos; reintentos con espera creciente ante 429 y 5xx.`,
      modelo: `bronze.api_raw(_carga_id, _pagina, _cargado_en, payload JSON)
silver.registros(id, fecha_evento, ..., actualizado_en)
etl_control(proceso, ultima_marca, ultima_ejecucion, estado)`,
      calidad: ['Total de registros recibidos igual al total que informa la API.', 'Esquema validado al aplanar: si falta un campo obligatorio, se detiene y alerta.', 'Sin duplicados por id en silver.', 'Frescura: el dato más reciente es de ayer.'],
      operacion: ['Watermark guardado solo cuando la carga termina bien.', 'Reintentos con espera 1, 2, 4 minutos; respeta el límite de 60 llamadas por minuto.', 'La carga inicial guarda su avance para continuar si se corta.', 'Registro por ejecución: páginas, registros, errores, duración.'],
      compromisos: ['Guardar el JSON crudo cuesta poco y permite reprocesar si cambia la lógica.', 'Relectura de 2 días: un poco más de llamadas a cambio de capturar correcciones.', 'Python simple es suficiente para este volumen; no hace falta Spark para la descarga.'],
      evalua: 'Paginación, límites de la API, reintentos, manejo de secretos, carga incremental con datos corregidos y la carga histórica inicial.',
      errores: ['Pedir solo la primera página.', 'Escribir la clave de la API en el código.', 'Actualizar el watermark aunque la carga haya fallado a la mitad.'],
      rubrica: ['Pregunté por volumen, filtros por fecha y correcciones.', 'Calculé cuántas llamadas necesito y cuánto tardan con el límite.', 'Manejé la paginación completa.', 'Incluí reintentos con espera para 429 y errores 5xx.', 'Guardé el dato crudo en bronze antes de transformarlo.', 'Diseñé la carga incremental con watermark y relectura.', 'Planifiqué la carga histórica inicial por partes.', 'Guardé la clave en un gestor de secretos.'] },

    { id: 'c4', titulo: 'Inventario y producción desde un ERP con CDC', rol: 'DE', nivel: 'Senior',
      enunciado: 'Una planta industrial usa un ERP con base de datos relacional. Operaciones quiere ver el inventario y el avance de producción cada 15 minutos, sin afectar el rendimiento del ERP. Diseña la solución.',
      preguntas: [
        ['¿Qué tablas y cuántas filas cambian por día?', 'Movimientos de inventario (~200,000 por día), órdenes de producción, materiales.'],
        ['¿Los registros se actualizan y se borran?', 'Sí, las órdenes cambian de estado y a veces se anulan.'],
        ['¿Podemos consultar el ERP en horario laboral?', 'Solo con cuidado: consultas pesadas lo ralentizan.'],
        ['¿Cuál es la fuente de verdad del inventario?', 'El cierre de inventario del ERP al final del día.'],
        ['¿Quién usa los datos?', 'Supervisores en un tablero y planificación en reportes diarios.']
      ],
      estimacion: `200,000 movimientos/día ≈ 2,100 cada 15 minutos (volumen bajo)
El reto no es el volumen: es leer cambios sin cargar el ERP y reflejar actualizaciones y anulaciones`,
      arquitectura: `ERP (base relacional)
  → CDC desde el log de transacciones (no consultas pesadas a las tablas)
  → bronze.cdc_* (cada cambio con operación I/U/D y su orden)
  → silver: APPLY CHANGES / MERGE en orden → tablas actuales; historial SCD 2 de las órdenes
  → gold.inventario_actual, gold.avance_produccion (cada 15 min)
  → tablero de operaciones; reporte diario conciliado con el cierre del ERP`,
      modelo: `silver.ordenes_produccion (SCD 2: estado y fechas de vigencia)
fact_movimientos_inventario(fecha, material_key, almacen_key, tipo_mov, cantidad)
snapshot_inventario_dia(fecha, material_key, almacen_key, existencia)   ← foto diaria
gold.inventario_actual(material, almacen, existencia, actualizado_en)`,
      calidad: ['Aplicar los cambios en el orden del log (si no, una anulación puede quedar antes que la creación).', 'Existencia nunca negativa salvo que el ERP lo permita (alerta).', 'Conciliación diaria del inventario de gold contra el cierre del ERP.', 'Frescura: ningún tablero con más de 30 minutos de atraso sin alerta.'],
      operacion: ['Micro-batch cada 15 minutos con checkpoint.', 'Si el CDC se cae, se retoma desde la última posición del log.', 'Recarga completa de una tabla como plan de recuperación.', 'Coordinación con TI del ERP: ventanas de mantenimiento y cambios de esquema.'],
      compromisos: ['CDC en vez de consultas repetidas: no carga al ERP y captura borrados.', 'Micro-batch de 15 minutos: suficiente para supervisores y más barato que streaming continuo.', 'Foto diaria del inventario para análisis histórico sin recalcular todos los movimientos.'],
      evalua: 'Que conozcas CDC y sus detalles (orden, borrados), que protejas el sistema de origen, que distingas el estado actual del histórico y que concilies con la fuente de verdad.',
      errores: ['Consultar el ERP completo cada 15 minutos.', 'Ignorar borrados y anulaciones.', 'Aplicar cambios sin respetar el orden.'],
      rubrica: ['Pregunté si los registros se actualizan y se borran.', 'Protegí el sistema de origen (CDC o réplica, no consultas pesadas).', 'Apliqué los cambios en orden con MERGE o APPLY CHANGES.', 'Separé el estado actual del historial (SCD 2 o snapshots).', 'Elegí una frecuencia justificada por el uso.', 'Concilié contra la fuente de verdad del ERP.', 'Definí cómo recuperarme si el CDC falla.', 'Expliqué al menos un compromiso del diseño.'] },

    { id: 'c5', titulo: 'Analista: retención y embudo de un e-commerce', rol: 'DA', nivel: 'Semi-senior',
      enunciado: 'El equipo de producto de una tienda en línea siente que "los clientes nuevos no vuelven". Te piden un análisis y un dashboard para seguir la retención y el embudo de compra. ¿Cómo lo abordas?',
      preguntas: [
        ['¿Qué decisión quieren tomar?', 'Decidir si invertir en un programa de fidelización o en mejorar el proceso de compra.'],
        ['¿Qué es un "cliente nuevo" y qué es "volver"?', 'Primera compra en el mes; volver = otra compra en los 90 días siguientes.'],
        ['¿Qué datos hay?', 'Pedidos, clientes y eventos web (visita, carrito, checkout, compra).'],
        ['¿Hay cambios recientes que expliquen algo?', 'Cambiaron el proceso de pago hace dos meses.'],
        ['¿Quién usará el dashboard?', 'Producto y marketing, una vez por semana.']
      ],
      estimacion: `~40,000 pedidos/mes y ~1.5 M eventos web/mes
Volumen pequeño para un modelo en Power BI con tablas agregadas por día y cohorte`,
      arquitectura: `Fuentes: base de pedidos + eventos web
  → modelo: fact_pedidos, fact_eventos_embudo, dim_cliente (con mes de cohorte), dim_fecha, dim_canal
  → medidas: retención por cohorte (mes 1, 2, 3), conversión por paso del embudo, ticket promedio
  → dashboard: matriz de cohortes, embudo por semana y canal, comparación antes/después del cambio de pago`,
      modelo: `Retención mes 1 = clientes de la cohorte que compraron en el mes siguiente
                  ÷ clientes de la cohorte
Conversión del embudo = usuarios que llegan a cada paso ÷ usuarios del paso anterior
(definiciones escritas y aprobadas por producto antes de construir)`,
      calidad: ['Total de pedidos del modelo igual al del sistema de pedidos.', 'Un cliente pertenece a una sola cohorte (su primera compra).', 'Eventos web sin duplicados por sesión y paso.', 'Revisión con producto de 3 clientes conocidos para validar la lógica.'],
      operacion: ['Actualización diaria; se revisa semanalmente.', 'Definiciones documentadas en el modelo (descripción de cada medida).', 'Alertas simples: caída de conversión mayor a 20% semana contra semana.'],
      compromisos: ['Retención a 90 días es más estable que a 30, pero tarda más en mostrar cambios.', 'El cambio de pago coincide con la caída, pero coincidir no prueba causa: propongo una prueba A/B o comparar cohortes antes y después controlando el canal.', 'Primero un análisis puntual para responder la pregunta; el dashboard después, para seguirla.'],
      evalua: 'Definiciones exactas de las métricas, cohortes bien construidas, pensamiento de hipótesis (no solo describir), cuidado con causalidad y una recomendación para el negocio.',
      errores: ['Calcular retención sin definir cohortes.', 'Concluir que el cambio de pago causó la caída solo porque ocurrieron al mismo tiempo.', 'Entregar un dashboard sin una respuesta concreta a la pregunta.'],
      rubrica: ['Pregunté qué decisión se quiere tomar.', 'Definí "cliente nuevo" y "volver" de forma exacta.', 'Construí la retención por cohortes.', 'Analicé el embudo paso a paso.', 'Formulé hipótesis (por ejemplo, el cambio en el pago).', 'Distinguí correlación de causa y propuse cómo comprobarlo.', 'Validé los números contra la fuente.', 'Terminé con una recomendación concreta.'] }
  ];
  root.LABBANCO.planCaso = [
    ['Minutos 0–5: ', 'Preguntas de requisitos y supuestos dichos en voz alta.'],
    ['Minutos 5–10: ', 'Estimación de volumen y frecuencia.'],
    ['Minutos 10–25: ', 'Arquitectura de punta a punta y modelo de datos.'],
    ['Minutos 25–35: ', 'Calidad, operación (fallos, SLA, backfill) y seguridad.'],
    ['Minutos 35–45: ', 'Compromisos, costos, cómo crecería y preguntas del entrevistador.']
  ];


  /* ---------- Vista de un caso de diseño (la usan "casos" y el simulador) ---------- */
  root.LABBANCO.cuerpoCaso = function (k, opciones) {
    const doc = root.document, o = opciones || {};
    const mk = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const body = mk('div', 'bk-body');
    const sec = (t, nodo, cls) => { const s = mk('div', 'bk-sec ' + (cls || '')); s.appendChild(mk('div', 'bk-h', t)); s.appendChild(nodo); body.appendChild(s); };
    const lista = arr => { const u = mk('ul', 'bk-ul'); arr.forEach(x => u.appendChild(mk('li', '', x))); return u; };
    const pre = t => mk('pre', '', t);
    if (!o.sinEnunciado) sec('📋 Enunciado', mk('p', '', k.enunciado), 'resp');
    const pq = mk('ul', 'bk-ul'); k.preguntas.forEach(x => { const li = mk('li'); li.appendChild(mk('b', '', x[0] + ' ')); li.appendChild(doc.createTextNode('→ ' + x[1])); pq.appendChild(li); });
    sec('❓ Preguntas que harías (y lo que respondería el entrevistador)', pq);
    sec('🔢 Estimación', pre(k.estimacion), 'code');
    sec('🏗️ Arquitectura', pre(k.arquitectura), 'code');
    sec('🧱 Modelo de datos', pre(k.modelo), 'code');
    sec('✅ Calidad', lista(k.calidad));
    sec('⚙️ Operación', lista(k.operacion));
    sec('⚖️ Compromisos y costos', lista(k.compromisos));
    sec('🎯 Qué evalúa el entrevistador', mk('p', '', k.evalua));
    sec('⚠️ Errores a evitar', lista(k.errores), 'evita');
    if (!o.sinRubrica) sec('📝 Rúbrica para autoevaluarte', lista(k.rubrica));
    return body;
  };
  root.LABBANCO.renderCasos = function (c) {
    const B = root.LABBANCO, doc = root.document;
    const mk = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const wrap = mk('div', 'banco');
    wrap.appendChild(mk('h4', '', 'Cómo repartir 45 minutos en una entrevista de diseño'));
    const pl = mk('ol', 'bk-check'); B.planCaso.forEach(x => { const li = mk('li'); li.appendChild(mk('b', '', x[0])); li.appendChild(doc.createTextNode(x[1])); pl.appendChild(li); }); wrap.appendChild(pl);
    wrap.appendChild(mk('h4', '', 'Los 5 casos'));
    B.casos.forEach((k, i) => {
      const d = mk('details', 'bk-card'), s = mk('summary');
      s.appendChild(mk('span', 'bk-n', String(i + 1))); s.appendChild(mk('span', 'bk-q', k.titulo));
      const tags = mk('span', 'bk-tags'); tags.appendChild(mk('span', 'bk-tag ' + (k.nivel === 'Senior' ? 'sr' : 'int'), k.nivel)); tags.appendChild(mk('span', 'bk-tag rol', k.rol)); s.appendChild(tags);
      d.appendChild(s); d.appendChild(B.cuerpoCaso(k)); wrap.appendChild(d);
    });
    c.appendChild(wrap);
  };
  /* ---------- Vista: filtros y tarjetas (la usa la lección "preguntas30") ---------- */
  root.LABBANCO.render = function (c, cual) {
    const B = root.LABBANCO, doc = root.document;
    if (cual === 'casos') return B.renderCasos(c);
    const LISTA = B[cual || 'preguntas'];
    const CATS = [...new Set(LISTA.map(q => q.cat))];
    const mk = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const f = { rol: 'Todos', nivel: 'Todos', cat: 'Todas', txt: '' };
    const wrap = mk('div', 'banco');
    if (cual === 'sistemas') {
      wrap.appendChild(mk('h4', '', 'Lista de verificación: las 12 preguntas antes de construir'));
      const cl = mk('ol', 'bk-check');
      B.checklist.forEach(x => { const li = mk('li'); li.appendChild(mk('b', '', x[0].replace(/^\d+\.\s*/, ''))); li.appendChild(doc.createTextNode(x[1])); cl.appendChild(li); });
      wrap.appendChild(cl);
      wrap.appendChild(mk('h4', '', 'Preguntas de entrevista sobre diseño y requisitos'));
    }
    const bar = mk('div', 'bk-bar');
    const grupo = (nombre, clave, ops) => {
      const g = mk('div', 'bk-grp'); g.appendChild(mk('span', 'bk-lbl', nombre));
      ops.forEach(o => { const b = mk('button', 'bk-chip', o); b.type = 'button'; b.setAttribute('aria-pressed', String(o === f[clave]));
        b.addEventListener('click', () => { f[clave] = o; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); dibujar(); });
        g.appendChild(b); });
      bar.appendChild(g);
    };
    grupo('Rol', 'rol', ['Todos', 'Data Engineer', 'Data Analyst']);
    grupo('Nivel', 'nivel', ['Todos', 'Intermedio', 'Senior']);
    if (CATS.length > 1) grupo('Tema', 'cat', ['Todas'].concat(CATS));
    const fila = mk('div', 'bk-row');
    const inp = mk('input', 'bk-buscar'); inp.type = 'search'; inp.placeholder = cual === 'sistemas' ? 'Buscar: streaming, SLA, CDC, costos…' : 'Buscar: JOIN, SCD, idempotencia, KPI…';
    inp.addEventListener('input', () => { f.txt = inp.value.trim().toLowerCase(); dibujar(); });
    const info = mk('span', 'bk-info');
    const abrir = mk('button', 'bk-chip', 'Abrir todas'); abrir.type = 'button';
    abrir.addEventListener('click', () => { const ds = lista.querySelectorAll('details'); const abiertas = [...ds].every(d => d.open); ds.forEach(d => { d.open = !abiertas; }); abrir.textContent = abiertas ? 'Abrir todas' : 'Cerrar todas'; });
    fila.appendChild(inp); fila.appendChild(info); fila.appendChild(abrir); bar.appendChild(fila);
    wrap.appendChild(bar);
    const lista = mk('div', 'bk-list'); wrap.appendChild(lista);
    const pasa = q => {
      if (f.rol === 'Data Engineer' && q.rol === 'DA') return false;
      if (f.rol === 'Data Analyst' && q.rol === 'DE') return false;
      if (f.nivel !== 'Todos' && q.nivel !== f.nivel) return false;
      if (f.cat !== 'Todas' && q.cat !== f.cat) return false;
      if (f.txt) return [q.pregunta, q.respuesta, q.porque, q.ejemplo, q.contar, q.evita].join(' ').toLowerCase().includes(f.txt);
      return true;
    };
    const seccion = (d, titulo, texto, cls) => { const s = mk('div', 'bk-sec ' + (cls || '')); s.appendChild(mk('div', 'bk-h', titulo)); s.appendChild(mk(cls === 'code' ? 'pre' : 'p', '', texto)); d.appendChild(s); };
    function dibujar() {
      while (lista.firstChild) lista.removeChild(lista.firstChild);
      const qs = LISTA.filter(pasa);
      info.textContent = qs.length + ' de ' + LISTA.length + ' preguntas';
      if (!qs.length) { lista.appendChild(mk('p', 'bk-vacio', 'No hay preguntas con esos filtros.')); return; }
      qs.forEach(q => {
        const n = LISTA.indexOf(q) + 1, d = mk('details', 'bk-card'), s = mk('summary');
        s.appendChild(mk('span', 'bk-n', String(n)));
        s.appendChild(mk('span', 'bk-q', q.pregunta));
        const tags = mk('span', 'bk-tags');
        tags.appendChild(mk('span', 'bk-tag', q.cat));
        tags.appendChild(mk('span', 'bk-tag ' + (q.nivel === 'Senior' ? 'sr' : 'int'), q.nivel));
        tags.appendChild(mk('span', 'bk-tag rol', q.rol === 'DE y DA' ? 'DE · DA' : q.rol));
        if (q.niveles) tags.appendChild(mk('span', 'bk-tag nv', '📈 3 niveles'));
        s.appendChild(tags); d.appendChild(s);
        const body = mk('div', 'bk-body');
        seccion(body, '✅ Respuesta', q.respuesta, 'resp');
        seccion(body, '🎯 Por qué la preguntan', q.porque);
        seccion(body, '🧪 Ejemplo', q.ejemplo, 'code');
        if (q.niveles) {
          const nv = mk('div', 'bk-sec'); nv.appendChild(mk('div', 'bk-h', '📈 Cómo responde cada nivel'));
          const g = mk('div', 'bk-niv');
          ['Junior', 'Semi-senior', 'Senior'].forEach((t, i) => { const f = mk('div', 'bk-nv n' + i); f.appendChild(mk('b', '', t)); f.appendChild(mk('span', '', q.niveles[i])); g.appendChild(f); });
          nv.appendChild(g); body.appendChild(nv);
        }
        seccion(body, '🗣️ Cómo contarlo', q.contar);
        seccion(body, '⚠️ Error a evitar', q.evita, 'evita');
        d.appendChild(body); lista.appendChild(d);
      });
    }
    dibujar();
    c.appendChild(wrap);
  };

  /* ---------- Lección en la ruta: bloque "Entrevista técnica" ---------- */
  const LAB = root.LAB;
  if (LAB && LAB.lessons && LAB.path) {
    LAB.lessons.preguntas30 = {
      titulo: 'Las 30 preguntas más frecuentes (intermedio y senior)',
      facil: [
        'Estas son las preguntas que más se repiten en entrevistas de <b>Data Engineer</b> y <b>Data Analyst</b>. Las elegimos revisando guías de entrevista publicadas en 2026: SQL aparece en casi todas las entrevistas, seguido de Python, diseño de pipelines, modelado de datos, casos de negocio y preguntas de comportamiento.',
        'Cada tarjeta trae cinco partes: la <b>respuesta</b> bien explicada, <b>por qué la preguntan</b> (lo que evalúa el entrevistador), un <b>ejemplo</b> con código o un caso, <b>cómo contarlo</b> como una historia breve y el <b>error que debes evitar</b>.',
        'Úsalas así: lee la pregunta, responde en voz alta sin abrir la tarjeta y después compara. Las historias de "Cómo contarlo" son modelos: cámbialas por casos y cifras reales tuyos.'
      ],
      banco: 'preguntas',
      tip: 'Estructura que funciona para casi cualquier pregunta: definición en una frase, por qué importa, un ejemplo concreto (mejor si es tuyo) y el compromiso o el error típico.'
    };
    LAB.lessons.disenosis = {
      titulo: 'Antes de construir: requisitos y diseño de sistemas',
      facil: [
        'Antes de escribir una sola línea de SQL o Python, un buen Data Engineer o Data Analyst entiende el problema. Este paso se llama <b>levantamiento de requisitos</b> y es la base del <b>diseño de sistemas</b>: reunirse con los <b>stakeholders</b> (las personas que usarán o entregan los datos) y convertir sus respuestas en decisiones técnicas.',
        'Por ejemplo: si los datos llegan una vez al día y el gerente los mira cada mañana, basta con un proceso <b>batch</b> nocturno. Si hay que bloquear un fraude en segundos, hace falta <b>streaming</b>. Si la tabla es pequeña se recarga completa; si es grande y cambia, se carga de forma <b>incremental</b> o con <b>CDC</b>. Todo eso se decide preguntando, no adivinando.',
        'En las entrevistas de nivel intermedio y senior esto se evalúa mucho: antes de dibujar una arquitectura, el entrevistador espera que hagas preguntas. Abajo tienes la lista de verificación y 14 preguntas de entrevista con su respuesta, el porqué, un ejemplo y cómo contarlo.'
      ],
      banco: 'sistemas',
      tip: 'En una entrevista de diseño, dedica los primeros 5 minutos a preguntar: objetivo, usuarios, frecuencia, volumen, calidad y SLA. Luego di en voz alta las suposiciones que tomas y diseña con ellas.'
    };
    LAB.lessons.casos = {
      titulo: 'Casos de diseño resueltos de punta a punta',
      facil: [
        'En una entrevista de diseño no basta con saber las piezas: hay que <b>encadenarlas</b> en 30 a 45 minutos, en voz alta. Aquí tienes 5 casos completos resueltos en el orden que espera el entrevistador: preguntas, estimación, arquitectura, modelo, calidad, operación y compromisos.',
        'Cómo practicar: lee solo el título y el enunciado, pon un cronómetro de 30 minutos y resuélvelo en una hoja o en voz alta. Después abre el caso y califícate con la <b>rúbrica</b> del final. Las cifras de cada caso son supuestos del ejercicio.',
        'Hay 4 casos de Data Engineer (batch, streaming, API y CDC desde un ERP) y 1 de Data Analyst (retención y embudo). También puedes practicarlos en el <b>Simulador de entrevista</b>, que elige uno al azar.'
      ],
      banco: 'casos',
      tip: 'Di tus supuestos en voz alta ("asumo 5 millones de filas por día") y vuelve a ellos al justificar cada decisión. Al final, menciona qué cambiarías si crecen el volumen o la frecuencia.'
    };
    const ent = LAB.path.find(p => p.t === 'Entrevista técnica');
    if (ent) ['disenosis', 'casos', 'preguntas30'].forEach(id => { if (ent.items.indexOf(id) < 0) ent.items.push(id); });
  }
})(typeof window !== 'undefined' ? window : globalThis);
