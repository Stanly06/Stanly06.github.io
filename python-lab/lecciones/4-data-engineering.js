/* ============================================================
   lecciones/4-data-engineering.js
   Bloque "Data Engineering con Python": archivos, APIs, calidad,
   carga incremental, funciones ETL, Python + SQL, logging y pruebas,
   rendimiento, tipado y configuración, reintentos y PySpark.
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  const LAB = root.LAB;
  LAB.blocks.push([5, 'Data Engineering con Python']);
  LAB.topics.push(
    ['archivos', 'Archivos: CSV, JSON y Parquet', 'Leer y escribir sin perder datos', 5],
    ['api', 'APIs y JSON anidado', 'Paginación y json_normalize', 5],
    ['calidad', 'Calidad y validación de datos', 'Esquemas, reglas y cuarentena', 5],
    ['incremental', 'Carga incremental y UPSERT', 'Watermark, deduplicar y MERGE en pandas', 5],
    ['etl', 'Funciones ETL', 'extract, transform, load e idempotencia', 5],
    ['sqlpy', 'Python + SQL', 'sqlite3, read_sql, to_sql y parámetros', 5],
    ['logtest', 'Logging y pruebas', 'logging, assert y pruebas unitarias', 5],
    ['rendimiento', 'Rendimiento y memoria', 'Chunks, generadores, tipos y vectorizar', 5],
    ['tipado', 'Tipado, dataclasses y configuración', 'Código mantenible de nivel senior', 5],
    ['reintentos', 'Reintentos y decoradores', 'Fallas temporales sin romper el pipeline', 5],
    ['pyspark', 'De pandas a PySpark', 'Lo mismo en Databricks y Spark', 5]
  );
  const L = LAB.lessons;

  L.archivos = {
    titulo: 'Archivos: CSV, JSON y Parquet',
    facil: [
      'Gran parte del trabajo de un data engineer es <b>mover archivos</b>: llegan CSV del ERP, JSON de una API, Parquet del data lake. Leerlos bien es el primer paso de cualquier pipeline.',
      'Un CSV no guarda tipos: todo llega como texto y pandas adivina. Para no llevarte sorpresas indica el separador (<code>sep</code>), los decimales (<code>decimal</code>), la codificación (<code>encoding</code>) y los tipos (<code>dtype</code>).',
      '<b>Parquet</b> guarda los datos por columnas, comprimidos y con sus tipos. Es el formato estándar de los data lakes (Databricks, Fabric, Snowflake).',
      'Aquí tienes archivos de práctica en la carpeta <code>ARCHIVOS</code>: <code>ventas_2026-10.csv</code>, <code>ventas_2026-11.csv</code>, <code>productos_proveedor.csv</code> (separador ; y decimales con coma), <code>clientes.json</code>, <code>api_pedidos_p1.json</code> a <code>p3</code> y <code>pipeline.log</code>.'
    ],
    sintaxis: P`import os
os.listdir(ARCHIVOS)                                   # qué archivos hay
v = pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv", dtype={"cliente_id": "Int64"})
p = pd.read_csv(f"{ARCHIVOS}/productos_proveedor.csv", sep=";", decimal=",")
c = pd.read_json(f"{ARCHIVOS}/clientes.json")
v.to_csv("/tmp/salida.csv", index=False)               # index=False: sin columna extra
v.to_json("/tmp/salida.json", orient="records", force_ascii=False)
# v.to_parquet("ruta.parquet")  /  pd.read_parquet(...)  (necesita pyarrow)`,
    partes: [['sep / decimal', 'Separador de columnas y de decimales.'], ['encoding', '"utf-8" casi siempre; archivos viejos de Windows pueden ser "latin-1".'], ['dtype', 'Fuerza tipos al leer. "Int64" (con I mayúscula) es entero que acepta vacíos.'], ['usecols', 'Lee solo las columnas que necesitas.'], ['index=False', 'Al escribir CSV, no guarda el índice como columna.'], ['orient="records"', 'JSON como lista de objetos, el formato más común.']],
    ejemplos: [
      { t: 'Ver los archivos y leer uno', db: 'super', code: P`import os
print(sorted(os.listdir(ARCHIVOS)))
nov = pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv")
print(nov.dtypes)
nov.head(3)` },
      { t: 'El CSV "europeo": mal y bien leído', db: 'super', code: P`mal = pd.read_csv(f"{ARCHIVOS}/productos_proveedor.csv")
print("Mal:", mal.shape, "columnas")
bien = pd.read_csv(f"{ARCHIVOS}/productos_proveedor.csv", sep=";", decimal=",")
print(bien.dtypes)
bien.head(3)` }
    ],
    errores: [['Leer un CSV y confiar en los tipos que pandas adivinó.', 'Revisa dtypes. Un id con ceros a la izquierda ("00123") debe leerse como texto.'], ['Guardar CSV con el índice (columna "Unnamed: 0" al releerlo).', 'Usa index=False.'], ['Guardar el resultado final en CSV en un data lake.', 'Usa Parquet o Delta: tipos, compresión y lectura por columnas.']],
    equiv: [['PySpark', 'df = spark.read.option("header", True).option("sep", ";").csv("/Volumes/raw/productos/")\ndf.write.mode("overwrite").parquet("/Volumes/silver/productos/")'], ['SQL (Databricks)', "SELECT * FROM read_files('/Volumes/raw/ventas/', format => 'csv', header => true);"]],
    tip: 'Pregunta típica: "¿Por qué Parquet y no CSV?". Respuesta: columnar (lee solo lo que necesitas), comprimido, guarda el esquema y los tipos, y permite saltar bloques con estadísticas.'
  };

  L.api = {
    titulo: 'APIs y JSON anidado',
    facil: [
      'Una <b>API</b> es una puerta para pedir datos a otro sistema por internet. Respondes con JSON: diccionarios dentro de listas dentro de diccionarios.',
      'Las APIs casi nunca devuelven todo de una vez: lo hacen por <b>páginas</b>. Tu código pide la página 1, luego la 2... hasta que no hay más.',
      'Para convertir JSON anidado en tabla se usa <b>pd.json_normalize</b>: "aplana" los objetos internos (cliente.id → cliente_id) y con <code>record_path</code> expande las listas (los ítems de cada pedido).',
      'En este laboratorio no hay internet, así que simulamos la API con archivos: <code>api_pedidos_p1.json</code>, <code>p2</code> y <code>p3</code>. En la vida real usarías <code>requests.get(url, params=...)</code>.'
    ],
    sintaxis: P`import json
with open(f"{ARCHIVOS}/api_pedidos_p1.json", encoding="utf-8") as f:
    pagina = json.load(f)
pagina.keys()          # pagina, total_paginas, datos

pd.json_normalize(pagina["datos"], sep="_")                  # cliente_id, cliente_canal
pd.json_normalize(pagina["datos"], record_path="items",      # una fila por ítem
                  meta=["id", "fecha"], meta_prefix="pedido_")

# En la vida real:
# r = requests.get("https://api.tienda.com/pedidos", params={"page": 1}, timeout=30)
# r.raise_for_status(); pagina = r.json()`,
    partes: [['json.load(f)', 'Lee un archivo JSON a dict/list.'], ['json_normalize', 'JSON anidado → tabla.'], ['record_path', 'La lista interna que se convierte en filas.'], ['meta', 'Campos del padre que se repiten en cada fila hija.'], ['timeout', 'En requests: nunca esperes para siempre.'], ['raise_for_status()', 'Lanza error si la API respondió 4xx/5xx.']],
    ejemplos: [
      { t: 'Leer todas las páginas de la "API"', db: 'ecom', code: P`import json
todas, pag = [], 1
while True:
    with open(f"{ARCHIVOS}/api_pedidos_p{pag}.json", encoding="utf-8") as f:
        r = json.load(f)
    todas.extend(r["datos"])
    if pag >= r["total_paginas"]:
        break
    pag += 1
print(len(todas), "pedidos")
pd.json_normalize(todas, sep="_").head(3)` },
      { t: 'Una fila por ítem', db: 'ecom', code: P`import json
with open(f"{ARCHIVOS}/api_pedidos_p1.json", encoding="utf-8") as f:
    datos = json.load(f)["datos"]
pd.json_normalize(datos, record_path="items", meta=["id", "fecha"], meta_prefix="pedido_").head()` }
    ],
    errores: [['Pedir solo la primera página.', 'Recorre hasta total_paginas o hasta que la respuesta venga vacía.'], ['No poner timeout ni reintentos.', 'Una API lenta puede colgar todo el pipeline. Usa timeout y reintentos (lección de reintentos).'], ['Guardar el API key en el código.', 'Léelo de una variable de entorno o de un gestor de secretos (Key Vault, Databricks secrets).']],
    equiv: [['PySpark', 'raw = spark.read.json("/Volumes/raw/api_pedidos/")\nitems = raw.select("id", F.explode("datos").alias("p")).select("p.id", "p.cliente.id", F.explode("p.items"))']],
    tip: 'En entrevistas te pueden pedir "aplana este JSON" en Python puro. Practica también la versión con una función recursiva (está en los retos de entrevista).'
  };

  L.calidad = {
    titulo: 'Calidad y validación de datos',
    facil: [
      'Antes de cargar un lote, el pipeline lo <b>valida</b>: ¿tiene las columnas esperadas? ¿Los tipos son correctos? ¿Hay nulos donde no debe? ¿Los valores están en rango?',
      'Las filas malas no se borran en silencio: se separan en una tabla de <b>cuarentena</b> con el motivo, y se cuentan. Si son demasiadas, el pipeline se detiene y avisa.',
      'Un <b>esquema</b> es la lista de columnas con su tipo esperado: el "contrato" del archivo. Si el proveedor cambia una columna, tu validación lo detecta antes de que se rompa el reporte.'
    ],
    sintaxis: P`ESQUEMA = {"id": "int64", "tienda_id": "int64", "fecha": "str", "metodo_pago": "str"}
faltan = set(ESQUEMA) - set(df.columns)

reglas = {
    "fecha_vacia": df["fecha"].isna(),
    "metodo_invalido": ~df["metodo_pago"].isin(["Efectivo", "Tarjeta", "Transferencia"]),
    "id_duplicado": df["id"].duplicated(keep="first"),
}
malas = pd.concat({motivo: df[mascara] for motivo, mascara in reglas.items()}, names=["motivo"])
buenas = df[~np.logical_or.reduce(list(reglas.values()))]`,
    partes: [['Esquema', 'Columnas y tipos esperados.'], ['Regla', 'Una máscara True/False por problema.'], ['Cuarentena', 'Filas que fallan, con su motivo.'], ['Umbral', 'Si más de X% falla, detener el pipeline.'], ['np.logical_or.reduce', 'Combina varias máscaras con "o".']],
    ejemplos: [
      { t: 'Validar el CSV de noviembre', db: 'super', code: P`v = pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv")
reglas = {
    "tienda_fuera_de_rango": ~v["tienda_id"].between(1, 25),
    "metodo_invalido": ~v["metodo_pago"].isin(["Efectivo", "Tarjeta", "Transferencia"]),
    "fecha_fuera_de_mes": ~v["fecha"].str.startswith("2026-11"),
    "id_duplicado": v["id"].duplicated(),
}
{motivo: int(m.sum()) for motivo, m in reglas.items()}` }
    ],
    errores: [['Borrar las filas malas sin dejar rastro.', 'Guárdalas en cuarentena con el motivo y la fecha de carga.'], ['Validar solo al final, en el reporte.', 'Valida en la ingesta (bronze → silver): mientras antes, más barato es corregir.']],
    equiv: [['PySpark / Databricks', '@dlt.expect_or_drop("metodo_valido", "metodo_pago IN (\'Efectivo\', \'Tarjeta\', \'Transferencia\')")\n# o Great Expectations / dbt tests'], ['Librerías Python', 'pandera, Great Expectations y pydantic validan esquemas y reglas.']],
    tip: 'Nombra herramientas, pero explica el principio: "valido esquema, nulos, rangos, duplicados y relaciones; lo malo va a cuarentena; si supera el 1%, el job falla y alerta".'
  };

  L.incremental = {
    titulo: 'Carga incremental, deduplicación y UPSERT en pandas',
    facil: [
      'Cargar todo cada día es lento y caro. La <b>carga incremental</b> trae solo lo nuevo, usando un <b>watermark</b>: la fecha (o id) más alta que ya cargaste.',
      'Los lotes llegan con <b>duplicados</b> (la misma fila enviada dos veces). Antes de cargar te quedas con la versión más reciente de cada llave: ordenas por fecha de carga y usas <code>drop_duplicates(keep="last")</code>.',
      'Un <b>UPSERT</b> (MERGE) actualiza lo que ya existe e inserta lo nuevo. En pandas se hace juntando destino + lote y quedándote con la última versión por llave.',
      'Todo esto debe ser <b>idempotente</b>: si corres el mismo lote dos veces, el resultado no cambia.'
    ],
    sintaxis: P`# 1) Watermark
ultima = destino["fecha"].max()
nuevas = origen[origen["fecha"] > ultima]

# 2) Deduplicar el lote (la versión más reciente por llave)
lote = lote.sort_values(["pedido_id", "cargado_en", "fila"]).drop_duplicates("pedido_id", keep="last")

# 3) UPSERT: lo del lote gana sobre lo del destino
def upsert(destino, lote, llave):
    return (pd.concat([destino, lote])
              .drop_duplicates(subset=llave, keep="last")
              .sort_values(llave)
              .reset_index(drop=True))`,
    partes: [['watermark', 'El último valor cargado; se guarda al final de una carga exitosa.'], ['keep="last"', 'Conserva la última aparición (la más reciente si ordenaste).'], ['concat + drop_duplicates', 'Forma simple de UPSERT en pandas.'], ['update parcial', 'Si el lote trae solo algunas columnas, une con merge y combina con combine_first.']],
    ejemplos: [
      { t: 'Ventas nuevas desde el watermark', db: 'super', code: P`destino = ventas[ventas["fecha"] <= "2026-11-20"]
watermark = destino["fecha"].max()
nuevas = ventas[ventas["fecha"] > watermark]
print("Watermark:", watermark, "| filas nuevas:", len(nuevas), "| nuevo watermark:", nuevas["fecha"].max())` },
      { t: 'UPSERT del lote de pedidos (idempotente)', db: 'ecom', code: P`lote = (pedidos_stage.sort_values(["pedido_id", "cargado_en", "fila"])
                     .drop_duplicates("pedido_id", keep="last")
                     .rename(columns={"pedido_id": "id"})[["id", "cliente_id", "fecha", "estado", "canal"]])
def upsert(destino, lote, llave):
    return pd.concat([destino, lote]).drop_duplicates(subset=llave, keep="last").sort_values(llave).reset_index(drop=True)
una = upsert(pedidos, lote, "id")
dos = upsert(una, lote, "id")
print(len(pedidos), "→", len(una), "→", len(dos), "(la segunda vez no cambia)")` }
    ],
    errores: [['Guardar el watermark antes de terminar la carga.', 'Si falla a la mitad, pierdes datos. Guárdalo solo al final.'], ['Usar la hora actual como watermark.', 'Usa el máximo real que cargaste; los datos pueden llegar con atraso.'], ['Con UPSERT por concat, perder columnas que el lote no trae.', 'Si el lote es parcial, haz merge y combina columna por columna.']],
    equiv: [['PySpark (Delta)', 'from delta.tables import DeltaTable\n(DeltaTable.forName(spark, "silver.pedidos").alias("t")\n  .merge(lote.alias("s"), "t.id = s.id")\n  .whenMatchedUpdateAll().whenNotMatchedInsertAll().execute())'], ['SQL', 'MERGE INTO pedidos t USING lote s ON t.id = s.id\nWHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT *;']],
    tip: 'La pregunta "¿cómo evitas duplicados si el job se re-ejecuta?" se responde con tres palabras: llave, deduplicar y MERGE. Y el watermark se guarda al final.'
  };

  L.etl = {
    titulo: 'Funciones ETL: extract, transform, load',
    facil: [
      'Un pipeline profesional no es un script largo de arriba abajo: son <b>funciones pequeñas</b>, cada una con un solo trabajo. <b>extract</b> lee, <b>transform</b> limpia y calcula, <b>load</b> guarda.',
      'Cada función recibe datos y <b>devuelve</b> datos, sin depender de variables de afuera. Así puedes probar cada paso por separado y reutilizarlo.',
      'La función principal (<code>run</code> o <code>main</code>) solo llama a las demás en orden y registra qué pasó: filas leídas, filas escritas, duración.'
    ],
    sintaxis: P`def extract(ruta: str) -> pd.DataFrame:
    return pd.read_csv(ruta)

def transform(df: pd.DataFrame) -> pd.DataFrame:
    return (df.dropna(subset=["fecha"])
              .assign(fecha=lambda d: pd.to_datetime(d["fecha"]),
                      metodo_pago=lambda d: d["metodo_pago"].str.upper()))

def load(df: pd.DataFrame, ruta: str) -> int:
    df.to_csv(ruta, index=False)
    return len(df)

def run(origen, destino):
    filas = load(transform(extract(origen)), destino)
    return {"leidas": ..., "escritas": filas}`,
    partes: [['extract', 'Solo lee. No transforma.'], ['transform', 'Función pura: mismo dato de entrada → mismo resultado.'], ['load', 'Escribe y devuelve cuántas filas escribió.'], ['run / main', 'Orquesta los pasos y registra métricas.'], ['if __name__ == "__main__":', 'Ejecuta run solo si corres el archivo directamente, no al importarlo.']],
    ejemplos: [
      { t: 'Un mini pipeline completo', db: 'super', code: P`import time
def extract(ruta):
    return pd.read_csv(ruta)

def transform(df):
    return (df.drop_duplicates("id")
              .assign(fecha=lambda d: pd.to_datetime(d["fecha"]), anio_mes=lambda d: d["fecha"].dt.strftime("%Y-%m")))

def load(df, ruta):
    df.to_csv(ruta, index=False)
    return len(df)

def run(origen, destino):
    t0 = time.time()
    crudo = extract(origen)
    escritas = load(transform(crudo), destino)
    return {"leidas": len(crudo), "escritas": escritas, "segundos": round(time.time() - t0, 3)}

run(f"{ARCHIVOS}/ventas_2026-11.csv", "/tmp/silver_ventas_2026-11.csv")` }
    ],
    errores: [['Un solo script de 500 líneas sin funciones.', 'Imposible de probar y de reutilizar. Divide en pasos.'], ['transform que lee archivos o variables globales.', 'Pásale el DataFrame como parámetro.']],
    equiv: [['PySpark', 'def transform(df):\n    return df.dropDuplicates(["id"]).withColumn("fecha", F.to_date("fecha"))\n# Las mismas funciones se pueden probar con un DataFrame pequeño en pytest']],
    tip: 'Si en una prueba de live coding organizas tu solución en extract / transform / load con nombres claros, ya estás por encima de la mayoría de candidatos.'
  };

  L.sqlpy = {
    titulo: 'Python + SQL: sqlite3, read_sql y to_sql',
    facil: [
      'En el trabajo real Python y SQL van juntos: Python orquesta y SQL hace el trabajo pesado dentro de la base de datos.',
      'Con <b>sqlite3</b> (o el conector de tu base: pyodbc, psycopg, databricks-sql) abres una conexión, ejecutas SQL y lees resultados. <b>pd.read_sql</b> trae el resultado directo a un DataFrame y <b>to_sql</b> escribe un DataFrame como tabla.',
      'Nunca armes el SQL pegando textos con los valores del usuario: usa <b>parámetros</b> (<code>?</code>). Así evitas errores y ataques de <b>inyección SQL</b>.',
      'La variable <code>BASE</code> tiene la ruta de la base SQLite que estás usando.'
    ],
    sintaxis: P`import sqlite3
con = sqlite3.connect(BASE)
df = pd.read_sql("SELECT * FROM ventas WHERE tienda_id = ? AND fecha >= ?", con, params=(3, "2026-11-01"))

resumen.to_sql("gold_ventas_tienda", con, if_exists="replace", index=False)

with con:                       # transacción: COMMIT si todo sale bien, ROLLBACK si falla
    con.execute("UPDATE productos SET precio = precio * 1.03 WHERE categoria_id = ?", (2,))
con.close()`,
    partes: [['connect', 'Abre la conexión.'], ['params=(...)', 'Valores seguros para los ? del SQL.'], ['to_sql(if_exists=...)', '"fail", "replace" o "append".'], ['with con:', 'Transacción automática.'], ['close()', 'Cierra la conexión (o usa contextlib.closing).']],
    ejemplos: [
      { t: 'SQL que devuelve un DataFrame', db: 'super', code: P`import sqlite3
con = sqlite3.connect(BASE)
q = """SELECT t.nombre, COUNT(*) AS ventas
       FROM ventas v JOIN tiendas t ON t.id = v.tienda_id
       WHERE v.fecha >= ?
       GROUP BY t.nombre ORDER BY ventas DESC LIMIT 5"""
df = pd.read_sql(q, con, params=("2026-11-01",))
con.close()
df` },
      { t: 'Escribir una tabla gold y leerla de nuevo', db: 'super', code: P`import sqlite3
con = sqlite3.connect(":memory:")       # base temporal en memoria
gold = ventas.groupby("tienda_id", as_index=False).size()
gold.to_sql("gold_ventas_tienda", con, index=False)
pd.read_sql("SELECT * FROM gold_ventas_tienda ORDER BY size DESC LIMIT 3", con)` }
    ],
    errores: [['f"SELECT * FROM clientes WHERE nombre = \'{nombre}\'"', 'Inyección SQL. Usa ? y params.'], ['Traer millones de filas a pandas para filtrarlas.', 'Filtra y agrega en SQL; trae a Python solo el resultado.']],
    equiv: [['PySpark', 'spark.sql("SELECT tienda_id, COUNT(*) FROM ventas GROUP BY tienda_id")\ndf.write.mode("overwrite").saveAsTable("gold.ventas_tienda")'], ['SQL Server / Postgres', 'import pyodbc / psycopg\nengine = sqlalchemy.create_engine(url)\npd.read_sql(sql, engine)']],
    tip: 'Regla de oro: "empuja el cómputo hacia la base de datos". Python para orquestar, SQL para agregar y filtrar grandes volúmenes.'
  };

  L.logtest = {
    titulo: 'Logging y pruebas',
    facil: [
      'Un pipeline corre de madrugada sin nadie mirando. El <b>logging</b> deja un registro de lo que pasó: cuándo empezó, cuántas filas leyó, si hubo advertencias o errores. Es mucho mejor que print porque tiene niveles (INFO, WARNING, ERROR) y se puede enviar a archivos o a sistemas de monitoreo.',
      'Las <b>pruebas</b> verifican que tu código hace lo que dices. Una prueba unitaria llama a una función con un caso pequeño y comprueba el resultado con <b>assert</b>. En proyectos reales se usa <b>pytest</b>.',
      'Escribe pruebas para los casos difíciles: tabla vacía, nulos, duplicados, valores fuera de rango.'
    ],
    sintaxis: P`import logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("pipeline_ventas")
log.info("Leídas %s filas", len(df))
log.warning("%s filas duplicadas", dup)
log.error("Falló la carga: %s", e)

def test_limpiar_email():
    assert limpiar_email("  A@B.COM ") == "a@b.com"
    assert limpiar_email(None) is None`,
    partes: [['DEBUG / INFO / WARNING / ERROR / CRITICAL', 'Niveles de gravedad.'], ['getLogger(nombre)', 'Un logger por módulo o pipeline.'], ['log.exception(...)', 'Dentro de except: registra el error con el detalle completo.'], ['assert', 'Si la condición es falsa, la prueba falla.'], ['pytest', 'Encuentra y corre las funciones test_*.']],
    ejemplos: [
      { t: 'Leer el log de un pipeline', db: 'ecom', code: P`with open(f"{ARCHIVOS}/pipeline.log", encoding="utf-8") as f:
    lineas = [l.strip() for l in f]
errores = [l for l in lineas if " ERROR " in l]
print(len(lineas), "líneas,", len(errores), "errores")
errores` },
      { t: 'Una prueba que falla a propósito', db: 'super', code: P`def con_itbis(m):
    return round(m * 1.18, 2)

def test_con_itbis():
    assert con_itbis(100) == 118.0
    assert con_itbis(0) == 0
    assert con_itbis(10) == 11.0, "10 con ITBIS es 11.8, no 11.0"

test_con_itbis()`, falla: true }
    ],
    errores: [['Usar print para todo.', 'print no tiene niveles ni hora y se pierde. Usa logging.'], ['Registrar datos sensibles (contraseñas, cédulas).', 'Nunca. Registra conteos e ids técnicos.'], ['Probar solo el caso feliz.', 'Prueba vacíos, nulos, duplicados y límites.']],
    equiv: [['Databricks', '# Los logs del notebook/job quedan en el driver log.\n# Para métricas: tablas de auditoría + alertas de Databricks SQL o Lakeflow.']],
    tip: 'Si te preguntan cómo sabes que tu pipeline funciona: "pruebas unitarias de cada transformación, pruebas de datos en cada capa y logs con métricas de cada ejecución".'
  };

  L.rendimiento = {
    titulo: 'Rendimiento y memoria',
    facil: [
      'Cuando los datos crecen, el código que funcionaba con mil filas se vuelve lento con diez millones. Tres reglas resuelven casi todo: <b>vectoriza</b> (operaciones de columna, no bucles), <b>usa los tipos correctos</b> y <b>no cargues todo a la vez</b>.',
      'Una columna de texto con pocos valores distintos (tienda, método de pago) ocupa mucho menos como tipo <b>category</b>. Los enteros pequeños pueden ser int32 o int16.',
      'Si un archivo no cabe en memoria, léelo por <b>chunks</b> (pedazos): <code>pd.read_csv(..., chunksize=100_000)</code> y agrega cada pedazo.',
      'Un <b>generador</b> (función con <b>yield</b>) entrega los datos uno a uno sin guardarlos todos: ideal para leer archivos enormes línea por línea.'
    ],
    sintaxis: P`df.memory_usage(deep=True).sum() / 1e6        # MB
df["metodo_pago"] = df["metodo_pago"].astype("category")

total = 0
for chunk in pd.read_csv(ruta, chunksize=5000):
    total += chunk["monto"].sum()

def leer_lineas(ruta):
    with open(ruta, encoding="utf-8") as f:
        for linea in f:
            yield linea.rstrip("\n")`,
    partes: [['memory_usage(deep=True)', 'Memoria real, incluyendo textos.'], ['category', 'Texto repetido guardado como códigos.'], ['chunksize', 'Lee por pedazos.'], ['yield', 'Convierte la función en generador.'], ['%timeit / time.perf_counter()', 'Mide antes de optimizar.']],
    ejemplos: [
      { t: 'Ahorro de memoria con category', db: 'super', code: P`antes = ventas["metodo_pago"].memory_usage(deep=True)
despues = ventas["metodo_pago"].astype("category").memory_usage(deep=True)
print(f"{antes/1e6:.2f} MB → {despues/1e6:.2f} MB")` },
      { t: 'Bucle contra vectorizado', db: 'super', code: P`import time
vd = venta_detalle
t = time.perf_counter()
lento = [c * p * (1 - d) for c, p, d in zip(vd["cantidad"], vd["precio_unitario"], vd["descuento"])]
t_bucle = time.perf_counter() - t
t = time.perf_counter()
rapido = vd["cantidad"] * vd["precio_unitario"] * (1 - vd["descuento"])
t_vector = time.perf_counter() - t
print(f"Bucle: {t_bucle:.3f} s | Vectorizado: {t_vector:.4f} s")` }
    ],
    errores: [['Optimizar sin medir.', 'Mide primero; optimiza solo lo que de verdad es lento.'], ['Usar pandas para 500 GB.', 'Cambia de herramienta: Spark, Polars, DuckDB o SQL en el warehouse.']],
    equiv: [['PySpark', '# Spark reparte el trabajo en un clúster; no hace falta chunksize.\ndf.repartition(200).write.parquet(...)\n# Polars / DuckDB: alternativas rápidas en una sola máquina']],
    tip: 'Pregunta senior: "tu script de pandas se quedó sin memoria, ¿qué haces?". Respuesta: medir, tipos correctos, leer solo columnas necesarias, chunks, y si no alcanza, Spark/DuckDB o empujar el trabajo a SQL.'
  };

  L.tipado = {
    titulo: 'Tipado, dataclasses y configuración',
    facil: [
      'Las <b>anotaciones de tipo</b> (type hints) dicen qué recibe y qué devuelve una función: <code>def cargar(ruta: str) -> pd.DataFrame</code>. Python no las obliga, pero tu editor y herramientas como mypy las usan para encontrar errores antes de correr.',
      'Una <b>dataclass</b> es una forma corta de crear un objeto que agrupa datos con nombre: por ejemplo, la configuración de un pipeline (origen, destino, llave, fecha de corte).',
      'La <b>configuración</b> (rutas, nombres de tablas, umbrales) no va escrita dentro del código: va en un archivo (YAML, JSON) o en variables de entorno. Así el mismo código corre en desarrollo y en producción.'
    ],
    sintaxis: P`from dataclasses import dataclass, field
from typing import Optional

@dataclass(frozen=True)
class ConfigCarga:
    tabla: str
    llave: str
    watermark_col: str = "fecha"
    umbral_errores: float = 0.01
    columnas: list[str] = field(default_factory=list)

cfg = ConfigCarga(tabla="pedidos", llave="id")

def filtrar_nuevos(df: pd.DataFrame, desde: Optional[str]) -> pd.DataFrame:
    return df if desde is None else df[df["fecha"] > desde]`,
    partes: [['x: int', 'Anotación de tipo.'], ['-> tipo', 'Tipo que devuelve la función.'], ['Optional[str]', 'Puede ser str o None.'], ['@dataclass', 'Crea __init__ y otros métodos automáticamente.'], ['frozen=True', 'No se puede modificar después de creada.'], ['os.environ.get("X")', 'Lee variables de entorno (secretos, ambiente).']],
    ejemplos: [
      { t: 'Configuración con dataclass', db: 'ecom', code: P`from dataclasses import dataclass, asdict

@dataclass(frozen=True)
class ConfigCarga:
    tabla: str
    llave: str
    umbral_errores: float = 0.01

cfg = ConfigCarga("pedidos", "id")
print(cfg)
asdict(cfg)` }
    ],
    errores: [['Rutas y contraseñas escritas en el código.', 'Configuración en archivos/variables; secretos en un gestor de secretos.'], ['Diccionarios de configuración con llaves mal escritas.', 'Una dataclass da error de inmediato si falta un campo.']],
    tip: 'En revisiones de código senior se nota la diferencia: funciones tipadas, configuración separada y objetos claros en lugar de diccionarios sueltos.'
  };

  L.reintentos = {
    titulo: 'Reintentos y decoradores',
    facil: [
      'En la nube las fallas temporales son normales: una API que tarda, una conexión que se corta. En lugar de que el pipeline completo falle, se <b>reintenta</b> unas pocas veces, esperando un poco más cada vez (<b>backoff exponencial</b>: 1 s, 2 s, 4 s...).',
      'Solo se reintentan errores temporales (timeout, error 503). Un error de datos (columna faltante) no se arregla reintentando.',
      'Un <b>decorador</b> envuelve una función para agregarle comportamiento sin cambiarla. Se escribe con <b>@</b> encima de la función: <code>@reintentar(3)</code>.'
    ],
    sintaxis: P`import time, functools

def reintentar(veces=3, espera=1.0, errores=(TimeoutError, ConnectionError)):
    def decorador(func):
        @functools.wraps(func)
        def envoltura(*args, **kwargs):
            for intento in range(1, veces + 1):
                try:
                    return func(*args, **kwargs)
                except errores:
                    if intento == veces:
                        raise
                    time.sleep(espera * 2 ** (intento - 1))   # 1, 2, 4...
        return envoltura
    return decorador

@reintentar(veces=4)
def pedir_pagina(n): ...`,
    partes: [['@decorador', 'Envuelve la función que está debajo.'], ['*args, **kwargs', 'Recibe cualquier argumento y lo pasa tal cual.'], ['functools.wraps', 'Conserva el nombre y la documentación de la función original.'], ['2 ** intento', 'Espera exponencial.'], ['raise', 'En el último intento, deja pasar el error.']],
    ejemplos: [
      { t: 'Una "API" que falla dos veces', db: 'ecom', code: P`import functools

def reintentar(veces=3):
    def decorador(func):
        @functools.wraps(func)
        def envoltura(*args, **kwargs):
            for intento in range(1, veces + 1):
                try:
                    return func(*args, **kwargs)
                except TimeoutError as e:
                    print(f"Intento {intento} falló: {e}")
                    if intento == veces:
                        raise
        return envoltura
    return decorador

llamadas = {"n": 0}
@reintentar(veces=3)
def api_inestable():
    llamadas["n"] += 1
    if llamadas["n"] < 3:
        raise TimeoutError("la API tardó demasiado")
    return {"estado": "ok"}

api_inestable()` }
    ],
    errores: [['Reintentar para siempre.', 'Pon un máximo y alerta cuando se agote.'], ['Reintentar errores de datos.', 'Solo errores temporales: timeouts, 429, 5xx.'], ['Reintentar una escritura que no es idempotente.', 'Podrías duplicar datos. Haz la carga idempotente (MERGE) antes de reintentarla.']],
    equiv: [['Librerías', 'tenacity: @retry(stop=stop_after_attempt(3), wait=wait_exponential())'], ['Orquestadores', 'Databricks Jobs, Airflow y Data Factory tienen reintentos por tarea configurables.']],
    tip: 'Junta los conceptos: "reintento con backoff + carga idempotente + alertas cuando se agotan los intentos". Esa frase resume la resiliencia de un pipeline.'
  };

  L.pyspark = {
    titulo: 'De pandas a PySpark',
    facil: [
      'pandas trabaja en <b>una sola máquina</b> y en memoria. Cuando los datos son demasiados (cientos de GB o más), se usa <b>Spark</b>, que reparte el trabajo entre muchas máquinas. PySpark es Spark con sintaxis de Python, y es lo que usas en Databricks y en Microsoft Fabric.',
      'Las ideas son las mismas que ya aprendiste: filtrar, agrupar, unir, ventanas. Cambia la forma de escribirlo.',
      'Spark es <b>perezoso</b> (lazy): las transformaciones (filter, groupBy) solo arman un plan. Nada se ejecuta hasta una <b>acción</b> (show, count, write). Así Spark puede optimizar todo el plan de una vez.',
      'Este laboratorio no corre Spark (necesita un clúster), pero cada lección de pandas te muestra su equivalente. Esta tabla resume los más usados.'
    ],
    sintaxis: P`# pandas                                  # PySpark
df[df["x"] > 5]                           # df.filter(F.col("x") > 5)
df[["a", "b"]]                            # df.select("a", "b")
df.assign(c=df.a * 2)                     # df.withColumn("c", F.col("a") * 2)
df.groupby("g")["v"].sum()                # df.groupBy("g").agg(F.sum("v"))
a.merge(b, on="id", how="left")           # a.join(b, "id", "left")
df.drop_duplicates(["id"])                # df.dropDuplicates(["id"])
df.sort_values("v", ascending=False)      # df.orderBy(F.desc("v"))
df.groupby("g")["v"].shift(1)             # F.lag("v").over(Window.partitionBy("g").orderBy("fecha"))
pd.read_csv(...)                          # spark.read.csv(..., header=True)
df.to_parquet(...)                        # df.write.format("delta").saveAsTable(...)`,
    partes: [['Transformación', 'filter, select, groupBy, join: arman el plan.'], ['Acción', 'show, count, collect, write: ejecutan.'], ['Partición', 'Pedazo de datos que procesa cada máquina.'], ['Shuffle', 'Mover datos entre máquinas (groupBy, join). Es lo más caro.'], ['Broadcast join', 'Enviar una tabla pequeña a todas las máquinas para evitar el shuffle.']],
    ejemplos: [
      { t: 'El mismo cálculo en pandas (que en Spark sería un groupBy)', db: 'super', code: P`# En PySpark:
#   ventas.groupBy("tienda_id").agg(F.countDistinct("cliente_id").alias("clientes"))
ventas.groupby("tienda_id")["cliente_id"].nunique().sort_values(ascending=False).head()` }
    ],
    errores: [['Usar collect() o toPandas() con millones de filas.', 'Trae todo al driver y lo tumba. Agrega en Spark y trae solo el resultado.'], ['Usar UDFs de Python para todo.', 'Son lentas. Prefiere las funciones nativas de pyspark.sql.functions.']],
    equiv: [['PySpark', 'from pyspark.sql import functions as F, Window\nw = Window.partitionBy("cliente_id").orderBy("fecha")\n(pedidos\n  .withColumn("anterior", F.lag("fecha").over(w))\n  .withColumn("dias", F.datediff("fecha", "anterior"))\n  .groupBy("cliente_id").agg(F.avg("dias").alias("dias_promedio")))']],
    tip: 'Para entrevistas de Databricks: sabe explicar lazy evaluation, particiones, shuffle, broadcast join, y por qué Delta Lake permite MERGE y time travel.'
  };

  LAB.path.push({ b: 5, t: 'Data Engineering con Python', items: ['archivos', 'api', 'calidad', 'incremental', 'etl', 'sqlpy', 'logtest', 'rendimiento', 'tipado', 'reintentos', 'pyspark'] });
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
