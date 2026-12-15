/* ============================================================
   lecciones/5-senior-entrevista.js
   Bloque "Data Engineering senior: proyecto real" (Medallion,
   SCD tipo 2, orquestación y backfill, observabilidad) y bloque
   "Entrevista técnica" (método, problemas clásicos y teoría).
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  const LAB = root.LAB;
  LAB.blocks.push([6, 'Data Engineering senior: proyecto real'], [7, 'Entrevista técnica']);
  LAB.topics.push(
    ['medallion', 'Pipeline Medallion completo', 'Bronze → silver → gold con auditoría', 6],
    ['scd2', 'SCD tipo 2 en Python', 'Historial de cambios de una dimensión', 6],
    ['orquesta', 'Orquestación y backfill', 'Dependencias, DAG y reprocesos por fecha', 6],
    ['observa', 'Observabilidad y métricas', 'Reconciliación, frescura, volumen y SLA', 6],
    ['clasicos', 'Problemas clásicos de entrevista', 'Python puro, como en el live coding', 7]
  );
  const L = LAB.lessons;

  L.medallion = {
    titulo: 'Proyecto real: pipeline Medallion completo',
    facil: [
      'Juntemos todo en un proyecto como los de una empresa. Los datos pasan por tres capas: <b>bronze</b> (crudo, tal como llegó, con columnas de auditoría), <b>silver</b> (limpio, con tipos, sin duplicados, con reglas de calidad) y <b>gold</b> (listo para el negocio: KPIs y tablas para Power BI).',
      'Cada capa la escribe una función distinta. Cada función es <b>idempotente</b>: si la vuelves a correr para el mismo archivo, el resultado es el mismo.',
      'Las columnas de <b>auditoría</b> (archivo de origen, fecha y hora de carga) te permiten saber de dónde vino cada fila y reprocesar si algo sale mal.'
    ],
    sintaxis: P`def a_bronze(ruta):
    df = pd.read_csv(ruta, dtype=str)                  # crudo: todo como texto
    return df.assign(_archivo=os.path.basename(ruta), _cargado_en=pd.Timestamp.now(tz="UTC"))

def a_silver(bronze):
    return (bronze.drop_duplicates("id")
                  .astype({"id": "int64", "tienda_id": "int64"})
                  .assign(fecha=lambda d: pd.to_datetime(d["fecha"]))
                  .query("metodo_pago in ['Efectivo', 'Tarjeta', 'Transferencia']"))

def a_gold(silver):
    return silver.groupby(["tienda_id", silver["fecha"].dt.to_period("M")]).size().reset_index(name="ventas")`,
    partes: [['dtype=str en bronze', 'Nunca pierdes información por una conversión mal hecha.'], ['_archivo / _cargado_en', 'Auditoría: origen y momento de la carga.'], ['silver', 'Tipos, duplicados, reglas de calidad.'], ['gold', 'Agregados con nombres de negocio.'], ['idempotencia', 'Reemplazar la partición o hacer MERGE, nunca "append" a ciegas.']],
    ejemplos: [
      { t: 'Bronze → silver → gold con los archivos de octubre y noviembre', db: 'super', code: P`import os
def a_bronze(ruta):
    return pd.read_csv(ruta, dtype=str).assign(_archivo=os.path.basename(ruta))

def a_silver(b):
    return (b.drop_duplicates("id")
             .astype({"id": "int64", "tienda_id": "int64"})
             .assign(fecha=lambda d: pd.to_datetime(d["fecha"]))
             .query("metodo_pago in ['Efectivo', 'Tarjeta', 'Transferencia']"))

def a_gold(s):
    return (s.assign(mes=s["fecha"].dt.strftime("%Y-%m"))
             .groupby(["mes", "metodo_pago"]).size().unstack())

bronze = pd.concat([a_bronze(f"{ARCHIVOS}/ventas_2026-{m}.csv") for m in ["10", "11"]], ignore_index=True)
silver = a_silver(bronze)
print("bronze:", len(bronze), "| silver:", len(silver))
a_gold(silver)` }
    ],
    errores: [['Aplicar reglas de negocio en bronze.', 'Bronze es la copia fiel. Las reglas van en silver.'], ['Gold que se calcula desde bronze.', 'Gold siempre lee de silver, ya validado.']],
    equiv: [['Databricks', '# Lakeflow / DLT\n@dlt.table\ndef bronze_ventas(): return spark.readStream.format("cloudFiles").load("/Volumes/raw/ventas")\n@dlt.table\n@dlt.expect_or_drop("metodo", "metodo_pago IN (...)")\ndef silver_ventas(): return dlt.read_stream("bronze_ventas").dropDuplicates(["id"])']],
    tip: 'Cuenta tus proyectos así en la entrevista: fuente → bronze (con auditoría) → silver (reglas, cuántas filas rechazadas) → gold (qué KPIs) → consumo (Power BI). Con números reales.'
  };

  L.scd2 = {
    titulo: 'SCD tipo 2 en Python',
    facil: [
      'Una dimensión tipo 2 guarda la historia: cuando cambia un dato importante (el nivel de un cliente, el salario), no lo sobrescribes. <b>Cierras</b> la fila vieja (le pones fecha de fin) y <b>agregas</b> una nueva vigente.',
      'El proceso compara la dimensión actual (solo las filas vigentes) con la foto nueva del sistema de origen: <b>nuevos</b> (no existían) → insertar; <b>cambiados</b> → cerrar la vieja e insertar la nueva; <b>iguales</b> → no tocar.',
      'Para comparar muchas columnas a la vez se usa un <b>hash</b>: una "huella" de los valores. Si la huella cambia, algo cambió.'
    ],
    sintaxis: P`vig = dim[dim["vigente_hasta"].isna()]
m = foto.merge(vig, on="id", how="left", suffixes=("", "_dim"), indicator=True)
nuevos = m[m["_merge"] == "left_only"]
cambiados = m[(m["_merge"] == "both") & (m["nivel"] != m["nivel_dim"])]

dim.loc[dim["id"].isin(cambiados["id"]) & dim["vigente_hasta"].isna(), "vigente_hasta"] = hoy
altas = pd.concat([nuevos, cambiados])[["id", "nivel"]].assign(vigente_desde=hoy, vigente_hasta=None)
dim = pd.concat([dim, altas], ignore_index=True)`,
    partes: [['Filas vigentes', 'vigente_hasta vacío (o es_actual = True).'], ['Nuevos', 'Están en la foto y no en la dimensión.'], ['Cambiados', 'Están en las dos con valores distintos.'], ['Cerrar', 'Poner vigente_hasta en las filas vigentes que cambiaron.'], ['Hash', 'pd.util.hash_pandas_object o hashlib para comparar muchas columnas.']],
    ejemplos: [
      { t: 'Historial de salarios de un empleado', db: 'rrhh', code: P`historial_salarios[historial_salarios["empleado_id"] == 2]` },
      { t: 'Salario vigente de todos el 2025-06-30', db: 'rrhh', code: P`f = "2025-06-30"
h = historial_salarios
vig = h[(h["vigente_desde"] <= f) & (h["vigente_hasta"].isna() | (h["vigente_hasta"] >= f))]
vig.head()` }
    ],
    errores: [['Comparar NaN con != (NaN != NaN es True).', 'Rellena los nulos antes de comparar, o compara con hash.'], ['Olvidar actualizar solo las filas vigentes al cerrar.', 'Filtra por vigente_hasta.isna(); si no, cierras también filas históricas.']],
    equiv: [['Databricks', 'APPLY CHANGES INTO silver.dim_cliente FROM STREAM(bronze.clientes)\nKEYS (id) SEQUENCE BY actualizado_en STORED AS SCD TYPE 2;'], ['dbt', 'snapshots: strategy: check, check_cols: [nivel]']],
    tip: 'Si te piden SCD 2 en live coding, dibuja primero los tres casos (nuevo, cambiado, igual). Después el código sale solo.'
  };

  L.orquesta = {
    titulo: 'Orquestación, dependencias y backfill',
    facil: [
      'Un pipeline real tiene muchas tareas que dependen unas de otras: no puedes calcular gold antes de silver. Ese mapa de dependencias es un <b>DAG</b> (grafo dirigido sin ciclos), y el <b>orquestador</b> (Databricks Jobs, Airflow, Data Factory) lo ejecuta en el orden correcto.',
      'Si una tarea falla, el orquestador reintenta y, si sigue fallando, detiene las que dependen de ella y avisa.',
      'Un <b>backfill</b> es reprocesar el pasado: "vuelve a cargar todo octubre porque la fuente corrigió datos". Si tus tareas son <b>idempotentes</b> y trabajan por <b>partición</b> (por día o por mes), un backfill es solo correrlas para esas fechas.'
    ],
    sintaxis: P`from graphlib import TopologicalSorter
dag = {"silver_ventas": {"bronze_ventas"},
       "silver_clientes": {"bronze_clientes"},
       "gold_kpis": {"silver_ventas", "silver_clientes"}}
orden = list(TopologicalSorter(dag).static_order())

def cargar_particion(fecha):           # idempotente: reemplaza solo ese día
    global destino
    nuevo = origen[origen["fecha"] == fecha]
    destino = pd.concat([destino[destino["fecha"] != fecha], nuevo])

for f in pd.date_range("2026-10-01", "2026-10-31").strftime("%Y-%m-%d"):
    cargar_particion(f)                # backfill de octubre`,
    partes: [['DAG', 'Tareas y sus dependencias, sin ciclos.'], ['Orden topológico', 'Un orden en que cada tarea va después de las que necesita.'], ['Partición', 'Pedazo de datos por fecha que se puede reemplazar entero.'], ['Backfill', 'Reprocesar un rango de fechas pasadas.'], ['Reemplazar partición', 'Borrar el día y volver a escribirlo: idempotente por diseño.']],
    ejemplos: [
      { t: 'Orden de ejecución de un DAG', db: 'super', code: P`from graphlib import TopologicalSorter
dag = {"silver_ventas": {"bronze_ventas"}, "silver_clientes": {"bronze_clientes"},
       "gold_kpis": {"silver_ventas", "silver_clientes"}, "reporte": {"gold_kpis"}}
list(TopologicalSorter(dag).static_order())` },
      { t: 'Backfill idempotente por día', db: 'super', code: P`destino = ventas[ventas["fecha"] < "2026-10-01"].copy()
def cargar_dia(destino, fecha):
    return pd.concat([destino[destino["fecha"] != fecha], ventas[ventas["fecha"] == fecha]])
for f in pd.date_range("2026-10-01", "2026-10-07").strftime("%Y-%m-%d"):
    destino = cargar_dia(destino, f)
antes = len(destino)
destino = cargar_dia(destino, "2026-10-03")      # repetir un día no duplica
print(antes, len(destino))` }
    ],
    errores: [['Tareas que agregan filas sin borrar la partición.', 'Un reintento o backfill duplica datos.'], ['Dependencias "escondidas" (una tarea lee una tabla que otra escribe, sin declararlo).', 'Declara todas las dependencias en el DAG.']],
    equiv: [['Databricks Jobs', 'tasks:\n  - task_key: silver_ventas\n    depends_on: [{task_key: bronze_ventas}]\n    max_retries: 2'], ['Airflow', 'bronze >> silver >> gold']],
    tip: 'Diseño senior en una línea: "tareas pequeñas, idempotentes, por partición de fecha, con reintentos y alertas, orquestadas en un DAG".'
  };

  L.observa = {
    titulo: 'Observabilidad: métricas, reconciliación y alertas',
    facil: [
      'Un pipeline puede "terminar bien" y aun así entregar datos malos: la mitad de las filas, un día faltante, montos duplicados. La <b>observabilidad</b> es medir cada ejecución para darte cuenta.',
      'Las métricas básicas de cada corrida: filas leídas, escritas y rechazadas, duración, y el máximo de fecha cargado. Se guardan en una <b>tabla de auditoría</b>.',
      '<b>Reconciliación</b>: comparar origen contra destino (conteos y sumas). <b>Frescura</b>: ¿la última fecha es la esperada? <b>Volumen</b>: ¿la cantidad de filas de hoy es normal comparada con los días anteriores?'
    ],
    sintaxis: P`metricas = {"tarea": "silver_ventas", "leidas": len(bronze), "escritas": len(silver),
            "rechazadas": len(bronze) - len(silver), "max_fecha": silver["fecha"].max()}

def reconciliar(origen, destino, llave, monto):
    return {"faltan": len(set(origen[llave]) - set(destino[llave])),
            "dif_monto": round(origen[monto].sum() - destino[monto].sum(), 2)}

diario = destino.groupby("fecha").size()
alerta = diario.iloc[-1] < diario.iloc[-8:-1].mean() * 0.5     # cayó a menos de la mitad`,
    partes: [['Tabla de auditoría', 'Una fila por ejecución con sus métricas.'], ['Reconciliación', 'Conteos y sumas origen vs destino.'], ['Frescura', 'Fecha máxima vs fecha esperada.'], ['Volumen', 'Filas de hoy vs promedio reciente.'], ['SLA', 'Hora límite en la que los datos deben estar listos.']],
    ejemplos: [
      { t: 'Reconciliación entre ventas y su detalle', db: 'super', code: P`sin_detalle = (~ventas["id"].isin(venta_detalle["venta_id"])).sum()
huerfanas = (~venta_detalle["venta_id"].isin(ventas["id"])).sum()
{"ventas_sin_detalle": int(sin_detalle), "lineas_huerfanas": int(huerfanas)}` },
      { t: 'Alerta de volumen por tienda', db: 'super', code: P`d = ventas[ventas["tienda_id"] == 3].groupby("fecha").size()
ultimo, base = d.iloc[-1], d.iloc[-8:-1].mean()
print(f"Último día: {ultimo} ventas | promedio 7 días: {base:.1f}")
"ALERTA" if ultimo < base * 0.5 else "OK"` }
    ],
    errores: [['Confiar en que "el job terminó en verde".', 'Mide filas, frescura y sumas en cada corrida.'], ['Alertas que suenan todos los días.', 'La gente las ignora. Ajusta umbrales y alerta solo lo accionable.']],
    equiv: [['Databricks', '# Lakehouse Monitoring + alertas de Databricks SQL sobre la tabla de auditoría\n# event_log de Lakeflow/DLT con métricas de expectations']],
    tip: 'Frase para la entrevista: "cada tarea escribe sus métricas en una tabla de auditoría; tengo pruebas de frescura, volumen y reconciliación con alertas en Slack o Teams".'
  };

  /* ---------------- Entrevista técnica ---------------- */
  L.metodo = {
    titulo: 'Cómo resolver un live coding de Python',
    facil: [
      'En una prueba en vivo te evalúan tanto cómo piensas como el código final. Habla en voz alta y sigue siempre los mismos pasos.',
      '<b>1. Entiende</b>: repite el problema con tus palabras y pregunta por los casos raros (¿lista vacía?, ¿nulos?, ¿duplicados?). <b>2. Ejemplo</b>: resuelve un caso pequeño a mano. <b>3. Plan</b>: di la idea antes de escribir. <b>4. Código</b> simple y claro, con nombres buenos. <b>5. Prueba</b>: corre tu ejemplo y los casos raros. <b>6. Mejora</b>: comenta la complejidad (O(n)) y cómo escalaría.',
      'Para problemas de datos, la pregunta de escalar siempre llega: "¿y si fueran 1,000 millones de filas?". Respuesta: procesar por partes (chunks / generadores), empujar a SQL o usar Spark.'
    ],
    sintaxis: P`# Plantilla mental
def resolver(entrada):
    # 1. casos borde
    if not entrada:
        return ...
    # 2. estructura que ayuda (dict / set / Counter / heap)
    # 3. un recorrido O(n)
    # 4. devolver el resultado
    ...

assert resolver([...]) == ...      # tu ejemplo
assert resolver([]) == ...         # caso borde`,
    partes: [['dict / Counter', 'Contar y agrupar en O(n).'], ['set', 'Buscar si algo existe en O(1); quitar duplicados.'], ['heapq', 'Los K mayores sin ordenar todo.'], ['sorted(key=...)', 'Ordenar por un criterio.'], ['Complejidad', 'O(n) recorre una vez; O(n log n) ordenar; O(n²) bucle dentro de bucle (evítalo).']],
    ejemplos: [
      { t: 'Los 3 métodos de pago más usados sin pandas', db: 'super', code: P`from collections import Counter
conteo = Counter(ventas["metodo_pago"].tolist())
conteo.most_common(3)` }
    ],
    errores: [['Escribir código en silencio por 15 minutos.', 'Explica tu plan primero; el entrevistador puede guiarte.'], ['No probar tu código.', 'Siempre corre al menos tu ejemplo y un caso borde.']],
    tip: 'Si te trabas, resuelve primero la versión "fuerza bruta" que funciona y luego mejórala. Una solución correcta lenta vale más que una rápida que no termina.'
  };

  L.clasicos = {
    titulo: 'Problemas clásicos de entrevista (Python puro)',
    facil: [
      'Muchas empresas hacen preguntas de Python puro aunque el trabajo sea de datos. Las más comunes giran alrededor de <b>contar</b>, <b>agrupar</b>, <b>quitar duplicados</b>, <b>ordenar</b>, <b>ventanas</b> y <b>JSON</b>.',
      'Los retos de este tema son de ese estilo: escribes una función y se prueba con varios casos, igual que en HackerRank o CoderPad.'
    ],
    sintaxis: P`# Quitar duplicados conservando el orden
def unicos(xs):
    vistos, salida = set(), []
    for x in xs:
        if x not in vistos:
            vistos.add(x); salida.append(x)
    return salida

# Agrupar sin pandas
from collections import defaultdict
grupos = defaultdict(list)
for cliente, monto in pares:
    grupos[cliente].append(monto)`,
    partes: [['defaultdict(list)', 'Diccionario que crea una lista vacía cuando la llave no existe.'], ['Counter.most_common(k)', 'Los k más frecuentes.'], ['zip / enumerate', 'Recorrer en pares / con posición.'], ['Dos punteros', 'Recorrer una lista ordenada desde los extremos.'], ['Ventana deslizante', 'Mantener una suma al mover una ventana fija.']],
    ejemplos: [
      { t: 'Agrupar montos por cliente sin pandas', db: 'ecom', code: P`from collections import defaultdict
pares = list(zip(pedidos["cliente_id"].head(30), pedidos["id"].head(30)))
grupos = defaultdict(list)
for cliente, pedido in pares:
    grupos[cliente].append(pedido)
dict(list(grupos.items())[:5])` }
    ],
    errores: [['Buscar con "in" dentro de una lista grande en un bucle.', 'Es O(n²). Convierte la lista a set primero.']],
    tip: 'Antes de escribir, menciona la estructura de datos que vas a usar y por qué: "uso un set porque buscar ahí es O(1)".'
  };

  L.teoria = {
    titulo: 'Preguntas de teoría para Data Engineer (Python)',
    facil: ['Estas preguntas salen en casi todas las entrevistas de Data Engineer y Data Analyst con Python. Lee la pregunta, piensa tu respuesta y después abre la respuesta sugerida.'],
    sintaxis: '',
    qa: [
      ['¿Diferencia entre lista y tupla?', 'La lista se puede modificar; la tupla no (es inmutable), por eso puede usarse como llave de diccionario y es un poco más liviana.'],
      ['¿Qué es un generador y cuándo lo usas?', 'Una función con yield que entrega valores uno a uno sin guardarlos todos en memoria. Para leer archivos o resultados enormes por partes.'],
      ['¿Copia superficial vs profunda?', 'copy() copia el contenedor pero comparte los objetos internos; deepcopy copia todo. En pandas, df.copy() es profunda por defecto para los datos.'],
      ['¿Qué es el GIL?', 'El Global Interpreter Lock: en CPython solo un hilo ejecuta Python a la vez. Para trabajo de CPU se usa multiprocessing o librerías en C (NumPy, pandas, Spark); para esperar red o disco, los hilos sí ayudan.'],
      ['¿Por qué vectorizar en pandas?', 'Las operaciones de columna corren en C sobre arreglos completos; un bucle en Python procesa fila por fila y puede ser 100 veces más lento.'],
      ['¿merge vs join vs concat?', 'merge une por columnas (como JOIN de SQL); join une por índice; concat pega tablas una debajo de otra o una al lado de otra.'],
      ['¿apply vs map vs transform?', 'map traduce valores de una Series; apply aplica una función por valor, fila o grupo; transform devuelve un resultado del mismo tamaño que el original (útil con groupby).'],
      ['¿Cómo manejas datos que no caben en memoria?', 'Leer solo columnas necesarias, tipos eficientes, chunks o generadores, empujar el trabajo a SQL, o cambiar a Spark / DuckDB / Polars.'],
      ['¿Qué es idempotencia y cómo la logras?', 'Que correr un proceso varias veces deje el mismo resultado. Con llaves, deduplicación, MERGE/UPSERT, reemplazo de particiones y watermarks guardados al final.'],
      ['¿pandas o PySpark?', 'pandas para datos que caben en una máquina y análisis rápido; PySpark para volúmenes grandes, procesamiento distribuido y pipelines en Databricks/Fabric. Las ideas son las mismas.'],
      ['¿Cómo pruebas un pipeline?', 'Pruebas unitarias de cada transformación con datos pequeños (pytest), pruebas de datos en cada capa (esquema, nulos, unicidad, relaciones) y métricas por ejecución.'],
      ['¿Qué harías si un archivo llega con una columna nueva o renombrada?', 'Validar el esquema en la ingesta: si falta una columna obligatoria, fallar y alertar; si hay una nueva, registrarla y decidir (schema evolution) sin romper silver/gold.'],
      ['¿Cómo guardas credenciales?', 'Nunca en el código ni en el repositorio: variables de entorno o gestores de secretos (Azure Key Vault, Databricks secrets, AWS Secrets Manager).'],
      ['¿Qué es un decorador?', 'Una función que envuelve a otra para agregarle comportamiento (reintentos, tiempos, logging) sin modificar su código.']
    ],
    tip: 'Responde con estructura: definición en una frase, un ejemplo de tu experiencia o de tus proyectos y, si aplica, el compromiso (trade-off).'
  };

  LAB.path.push(
    { b: 6, t: 'Data Engineering senior: proyecto real', items: ['medallion', 'scd2', 'orquesta', 'observa'] },
    { b: 7, t: 'Entrevista técnica', items: ['metodo', 'clasicos', 'teoria'] }
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
