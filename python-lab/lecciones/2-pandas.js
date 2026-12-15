/* ============================================================
   lecciones/2-pandas.js
   Bloque "Datos con pandas": DataFrame, filtrar, columnas nuevas,
   agrupar, unir tablas, limpieza y fechas.
   El campo "equiv" muestra lo mismo en SQL y en PySpark.
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  const LAB = root.LAB;
  LAB.blocks.push([2, 'Datos con pandas']);
  LAB.topics.push(
    ['df', 'DataFrame y Series', 'Ver, contar y describir una tabla', 2],
    ['filtro', 'Seleccionar y filtrar', 'Columnas, máscaras, loc y query', 2],
    ['cols', 'Columnas nuevas y orden', 'Cálculos, assign, sort_values y rename', 2],
    ['grupo', 'Agrupar: groupby y agg', 'Totales, promedios y conteos por grupo', 2],
    ['merge', 'Unir tablas: merge y concat', 'El JOIN de pandas', 2],
    ['limpieza', 'Limpieza de datos', 'Nulos, duplicados, textos y tipos', 2],
    ['tiempo', 'Fechas en pandas', 'to_datetime, .dt y resample', 2]
  );
  const L = LAB.lessons;

  L.df = {
    titulo: 'DataFrame y Series: tu tabla en Python',
    facil: [
      '<b>pandas</b> es la librería más usada para analizar datos en Python. Su pieza principal es el <b>DataFrame</b>: una tabla con filas y columnas, como una hoja de Excel pero mucho más rápida.',
      'Cada columna de un DataFrame es una <b>Series</b>: una lista de valores con nombre. <code>ventas["fecha"]</code> es una Series.',
      'Lo primero que haces con cualquier tabla nueva es <b>conocerla</b>: cuántas filas tiene, qué columnas, de qué tipo y cómo se ven las primeras filas.',
      'El <b>índice</b> es la "etiqueta" de cada fila (por defecto 0, 1, 2...). Después de un groupby, el índice pasa a ser el grupo.'
    ],
    sintaxis: P`ventas.head(5)          # primeras 5 filas
ventas.shape            # (filas, columnas)
ventas.columns          # nombres de las columnas
ventas.dtypes           # tipo de cada columna
ventas.info()           # resumen: tipos y nulos
ventas.describe()       # estadísticas de las columnas numéricas
ventas["metodo_pago"].value_counts()   # cuántas veces aparece cada valor
ventas["tienda_id"].nunique()          # cuántos valores distintos`,
    partes: [['df["col"]', 'Una columna (Series).'], ['df[["a", "b"]]', 'Varias columnas (DataFrame). Fíjate en los dobles corchetes.'], ['shape', 'Tupla (filas, columnas).'], ['describe()', 'Conteo, promedio, desviación, mínimo, cuartiles y máximo.'], ['value_counts()', 'Frecuencia de cada valor, de mayor a menor. normalize=True da porcentajes.']],
    ejemplos: [
      { t: 'Conocer la tabla de ventas', db: 'super', code: P`print(ventas.shape)
print(ventas.dtypes)
ventas.head()` },
      { t: '¿Cómo pagan los clientes?', db: 'super', code: P`ventas["metodo_pago"].value_counts(normalize=True).round(3)` },
      { t: 'Estadísticas rápidas de precios', db: 'super', code: P`productos[["precio", "costo"]].describe().round(2)` }
    ],
    errores: [['Escribir df["a", "b"] para pedir dos columnas.', 'Se usan dobles corchetes: df[["a", "b"]].'], ['Imprimir una tabla de 180,000 filas completa.', 'Usa head(), sample() o value_counts() para mirar.']],
    equiv: [['SQL', 'SELECT * FROM ventas LIMIT 5;\nSELECT metodo_pago, COUNT(*) FROM ventas GROUP BY metodo_pago;'], ['PySpark', 'ventas.show(5)\nventas.printSchema()\nventas.groupBy("metodo_pago").count().show()']],
    tip: 'En una prueba técnica, empieza SIEMPRE explorando: shape, dtypes, nulos (isna().sum()) y duplicados. Dilo en voz alta: muestra método.'
  };

  L.filtro = {
    titulo: 'Seleccionar y filtrar filas',
    facil: [
      'Para filtrar, pandas usa una <b>máscara</b>: una columna de True/False que dice qué filas se quedan. <code>ventas["tienda_id"] == 3</code> crea la máscara; <code>ventas[mascara]</code> aplica el filtro.',
      'Para combinar condiciones se usan <b>&amp;</b> (y), <b>|</b> (o) y <b>~</b> (no), y cada condición va entre paréntesis.',
      '<b>loc</b> elige filas y columnas por nombre: <code>df.loc[filas, columnas]</code>. <b>iloc</b> lo hace por posición. <b>query</b> permite escribir el filtro como texto, parecido a SQL.'
    ],
    sintaxis: P`ventas[ventas["tienda_id"] == 3]
ventas[(ventas["tienda_id"] == 3) & (ventas["metodo_pago"] == "Tarjeta")]
ventas[ventas["metodo_pago"].isin(["Tarjeta", "Transferencia"])]
ventas[ventas["fecha"].between("2026-11-01", "2026-11-30")]
ventas.loc[ventas["tienda_id"] == 3, ["id", "fecha"]]
ventas.query("tienda_id == 3 and metodo_pago == 'Tarjeta'")
ventas.iloc[0:5, 0:3]     # filas 0-4, columnas 0-2`,
    partes: [['&  |  ~', 'Y, o, no (en pandas NO se usan and / or).'], ['isin([...])', 'Como IN de SQL.'], ['between(a, b)', 'Incluye los extremos.'], ['str.contains("x")', 'Como LIKE "%x%".'], ['isna() / notna()', 'Celdas vacías / con valor.'], ['loc / iloc', 'Por etiqueta / por posición.']],
    ejemplos: [
      { t: 'Ventas con tarjeta de la tienda 3 en noviembre', db: 'super', code: P`filtro = (ventas["tienda_id"] == 3) & (ventas["metodo_pago"] == "Tarjeta") & ventas["fecha"].str.startswith("2026-11")
ventas[filtro].head()` },
      { t: 'Lo mismo con query', db: 'super', code: P`ventas.query("tienda_id == 3 and metodo_pago == 'Tarjeta' and fecha >= '2026-11-01'").shape` }
    ],
    errores: [['ventas[ventas.tienda_id == 3 and ventas.metodo_pago == "Tarjeta"]', 'Da error: usa & y paréntesis en cada condición.'], ['Comparar con None: df[df.email == None].', 'Usa df[df["email"].isna()].']],
    equiv: [['SQL', "SELECT id, fecha FROM ventas\nWHERE tienda_id = 3 AND metodo_pago IN ('Tarjeta', 'Transferencia');"], ['PySpark', 'from pyspark.sql import functions as F\nventas.filter((F.col("tienda_id") == 3) & F.col("metodo_pago").isin("Tarjeta", "Transferencia")).select("id", "fecha")']],
    tip: 'Guarda las máscaras con nombre (filtro_noviembre = ...). El código se lee mejor y puedes reutilizarlas.'
  };

  L.cols = {
    titulo: 'Columnas nuevas, ordenar y renombrar',
    facil: [
      'Crear una columna es tan simple como asignarla: <code>df["monto"] = df["cantidad"] * df["precio_unitario"]</code>. La operación se aplica a todas las filas a la vez: eso se llama <b>vectorizar</b>.',
      'Para ordenar usa <b>sort_values</b>; para quedarte con los mayores, <b>nlargest</b>. Para cambiar nombres de columnas, <b>rename</b>.',
      '<b>assign</b> crea columnas dentro de una cadena de pasos (method chaining), un estilo muy limpio que se usa mucho en proyectos.'
    ],
    sintaxis: P`vd = venta_detalle.copy()
vd["monto"] = vd["cantidad"] * vd["precio_unitario"] * (1 - vd["descuento"])
vd.sort_values("monto", ascending=False).head(10)
vd.nlargest(5, "monto")
vd.rename(columns={"precio_unitario": "precio"})
vd.drop(columns=["descuento"])
productos.assign(margen=lambda d: d["precio"] - d["costo"]).sort_values("margen")`,
    partes: [['df["nueva"] = ...', 'Crea o reemplaza una columna.'], ['sort_values(col, ascending=False)', 'Ordena; puedes pasar una lista de columnas.'], ['nlargest / nsmallest', 'Los N mayores / menores.'], ['rename(columns={...})', 'Cambia nombres.'], ['drop(columns=[...])', 'Quita columnas.'], ['assign(nueva=...)', 'Columna nueva en una cadena de pasos.']],
    ejemplos: [
      { t: 'Monto por línea y las 5 líneas más grandes', db: 'super', code: P`vd = venta_detalle.copy()
vd["monto"] = (vd["cantidad"] * vd["precio_unitario"] * (1 - vd["descuento"])).round(2)
vd.nlargest(5, "monto")` },
      { t: 'Margen de cada producto, encadenando pasos', db: 'super', code: P`(productos
   .assign(margen=lambda d: d["precio"] - d["costo"],
           margen_pct=lambda d: ((d["precio"] - d["costo"]) / d["precio"] * 100).round(1))
   .sort_values("margen_pct", ascending=False)
   .head(5))` }
    ],
    errores: [['Recorrer filas con for para calcular una columna.', 'Opera la columna completa: es cientos de veces más rápido.'], ['Olvidar que sort_values no cambia el DataFrame original.', 'Guárdalo: df = df.sort_values(...).']],
    equiv: [['SQL', 'SELECT *, cantidad * precio_unitario * (1 - descuento) AS monto\nFROM venta_detalle ORDER BY monto DESC LIMIT 5;'], ['PySpark', 'vd.withColumn("monto", F.col("cantidad") * F.col("precio_unitario") * (1 - F.col("descuento"))).orderBy(F.desc("monto")).limit(5)']],
    tip: 'El method chaining (paréntesis + un paso por línea) hace que tu análisis se lea como una receta. Los revisores de código lo valoran mucho.'
  };

  L.grupo = {
    titulo: 'Agrupar: groupby y agg',
    facil: [
      '<b>groupby</b> separa la tabla en grupos (por tienda, por mes, por categoría), calcula algo en cada grupo y junta los resultados. Es el GROUP BY de SQL.',
      'Con <b>agg</b> calculas varias cosas a la vez y les pones nombre: total, promedio, cantidad...',
      'El resultado trae el grupo como <b>índice</b>. Con <code>as_index=False</code> o <code>.reset_index()</code> lo vuelves columna normal, que es más cómodo para seguir trabajando.',
      '<b>transform</b> calcula por grupo pero devuelve un valor para cada fila original: sirve para "el total de su tienda" al lado de cada venta.'
    ],
    sintaxis: P`ventas.groupby("tienda_id").size()                      # filas por grupo
vd.groupby("producto_id")["cantidad"].sum()
vd.groupby("producto_id", as_index=False).agg(
    unidades=("cantidad", "sum"),
    lineas=("venta_id", "count"),
    precio_prom=("precio_unitario", "mean"))
ventas.groupby(["tienda_id", "metodo_pago"]).size().unstack()   # tabla cruzada
vd["pct_venta"] = vd["cantidad"] / vd.groupby("venta_id")["cantidad"].transform("sum")`,
    partes: [['size()', 'Cuenta filas (incluye nulos).'], ['count()', 'Cuenta valores no nulos.'], ['agg(nombre=(col, función))', 'Varias métricas con nombre.'], ['nunique', 'Valores distintos por grupo.'], ['as_index=False', 'Deja el grupo como columna.'], ['transform', 'Resultado del grupo repetido en cada fila.'], ['unstack()', 'Pasa un nivel del índice a columnas.']],
    ejemplos: [
      { t: 'Ventas por tienda con varias métricas', db: 'super', code: P`vd = venta_detalle.merge(ventas[["id", "tienda_id"]], left_on="venta_id", right_on="id")
vd["monto"] = vd["cantidad"] * vd["precio_unitario"] * (1 - vd["descuento"])
(vd.groupby("tienda_id", as_index=False)
   .agg(ventas=("venta_id", "nunique"), unidades=("cantidad", "sum"), monto=("monto", "sum"))
   .sort_values("monto", ascending=False)
   .round(2)
   .head())` },
      { t: 'Método de pago por tienda (tabla cruzada)', db: 'super', code: P`ventas.groupby(["tienda_id", "metodo_pago"]).size().unstack().head()` }
    ],
    errores: [['Contar ventas con count() sobre líneas de detalle.', 'Cada venta tiene varias líneas: usa nunique("venta_id").'], ['Olvidar reset_index() y luego no encontrar la columna del grupo.', 'El grupo quedó en el índice. Usa as_index=False o reset_index().']],
    equiv: [['SQL', 'SELECT tienda_id, COUNT(DISTINCT venta_id) AS ventas, SUM(cantidad) AS unidades\nFROM detalle GROUP BY tienda_id;'], ['PySpark', 'vd.groupBy("tienda_id").agg(F.countDistinct("venta_id").alias("ventas"), F.sum("cantidad").alias("unidades"))']],
    tip: 'transform es una pregunta favorita: "agrega a cada fila el promedio de su grupo sin perder filas". En SQL sería una función de ventana con PARTITION BY.'
  };

  L.merge = {
    titulo: 'Unir tablas: merge y concat',
    facil: [
      '<b>merge</b> une dos tablas por una columna en común, igual que un JOIN en SQL. Con <code>how=</code> eliges el tipo: "inner" (solo las que tienen pareja), "left" (todas las de la izquierda), "right" u "outer" (todas).',
      'Si las columnas se llaman distinto en cada tabla, usas <code>left_on</code> y <code>right_on</code>.',
      '<b>concat</b> pega tablas una debajo de otra (como UNION ALL) o una al lado de otra.',
      'Cuidado con la <b>multiplicación</b>: si la llave se repite en las dos tablas, las filas se multiplican. Con <code>validate="many_to_one"</code> pandas te avisa si eso pasa.'
    ],
    sintaxis: P`vd.merge(productos, left_on="producto_id", right_on="id", how="left")
pedidos.merge(clientes, left_on="cliente_id", right_on="id", how="inner",
              suffixes=("_pedido", "_cliente"), validate="many_to_one")
pd.concat([ventas_oct, ventas_nov], ignore_index=True)
# anti-join: clientes sin pedidos
m = clientes.merge(pedidos, left_on="id", right_on="cliente_id", how="left", indicator=True)
m[m["_merge"] == "left_only"]`,
    partes: [['how', 'inner, left, right, outer o cross.'], ['on / left_on / right_on', 'Columnas para emparejar.'], ['suffixes', 'Qué agregar a columnas con el mismo nombre.'], ['indicator=True', 'Columna _merge que dice de qué tabla vino cada fila: ideal para anti-joins.'], ['validate', 'Revisa la relación (one_to_one, many_to_one...) y da error si no se cumple.']],
    ejemplos: [
      { t: 'Ventas por categoría (dos merges)', db: 'super', code: P`d = (venta_detalle
     .merge(productos[["id", "categoria_id"]], left_on="producto_id", right_on="id")
     .merge(categorias.rename(columns={"id": "categoria_id", "nombre": "categoria"}), on="categoria_id"))
d["monto"] = d["cantidad"] * d["precio_unitario"] * (1 - d["descuento"])
d.groupby("categoria")["monto"].sum().sort_values(ascending=False).round(0)` },
      { t: 'Anti-join: clientes que nunca compraron', db: 'super', code: P`m = clientes.merge(ventas[["cliente_id"]].drop_duplicates(), left_on="id", right_on="cliente_id", how="left", indicator=True)
sin_compras = m[m["_merge"] == "left_only"]
len(sin_compras)` }
    ],
    errores: [['Hacer merge por una columna con duplicados en ambas tablas.', 'Las filas se multiplican. Revisa con validate o deduplica antes.'], ['Usar how="inner" cuando necesitas conservar todos los clientes.', 'Usa how="left" y luego trata los NaN.']],
    equiv: [['SQL', 'SELECT c.*, p.id AS pedido_id FROM clientes c\nLEFT JOIN pedidos p ON p.cliente_id = c.id;'], ['PySpark', 'clientes.join(pedidos, clientes.id == pedidos.cliente_id, "left")\n# anti-join directo:\nclientes.join(pedidos, clientes.id == pedidos.cliente_id, "left_anti")']],
    tip: 'Después de cada merge revisa el número de filas: len(antes) vs len(después). Es la forma más rápida de detectar una multiplicación por error.'
  };

  L.limpieza = {
    titulo: 'Limpieza de datos: nulos, duplicados, textos y tipos',
    facil: [
      'Los datos reales siempre vienen sucios: celdas vacías, filas repetidas, textos con espacios y mayúsculas mezcladas, números guardados como texto. Limpiar es el 60–80% del trabajo de un analista.',
      'Para los <b>nulos</b>: <code>isna().sum()</code> los cuenta, <code>fillna()</code> los rellena y <code>dropna()</code> quita las filas que los tienen. Antes de decidir, pregunta: ¿por qué falta el dato?',
      'Para los <b>duplicados</b>: <code>duplicated()</code> los marca y <code>drop_duplicates()</code> los quita. Puedes decidir qué columnas definen un duplicado (subset) y cuál conservar (keep).',
      'Los métodos de texto en pandas van con <b>.str</b>: <code>df["email"].str.strip().str.lower()</code>. Para tipos: <code>astype()</code> y <code>pd.to_numeric(..., errors="coerce")</code>.'
    ],
    sintaxis: P`clientes.isna().sum()                               # nulos por columna
clientes["email"] = clientes["email"].str.strip().str.lower()
clientes.duplicated(subset=["email"]).sum()          # cuántos repetidos
clientes.sort_values("id").drop_duplicates(subset=["email"], keep="first")
clientes["email"].fillna("sin_correo")
pd.to_numeric(serie, errors="coerce")                # lo que no sea número → NaN
df["ciudad"].str.strip().str.title().replace({"Stgo": "Santiago"})`,
    partes: [['isna / notna', 'Detectar vacíos.'], ['fillna(valor)', 'Rellenar vacíos.'], ['dropna(subset=[...])', 'Quitar filas con vacíos en esas columnas.'], ['duplicated / drop_duplicates', 'Marcar / quitar repetidos.'], ['.str.strip().str.lower()', 'Normalizar textos.'], ['to_numeric(errors="coerce")', 'Convertir a número sin que se caiga.'], ['replace({...})', 'Corregir valores puntuales.']],
    ejemplos: [
      { t: 'Ciudades escritas de varias formas', db: 'super', code: P`print(clientes["ciudad"].nunique(), "formas distintas")
limpia = clientes["ciudad"].str.strip().str.title().replace({"Stgo": "Santiago"})
print(limpia.nunique(), "ciudades reales")
limpia.value_counts().head()` },
      { t: 'Clientes registrados dos veces', db: 'ecom', code: P`c = clientes.copy()
c["email_limpio"] = c["email"].str.strip().str.lower()
print("Correos repetidos:", c["email_limpio"].dropna().duplicated().sum())
c[c.duplicated(subset=["email_limpio"], keep=False) & c["email_limpio"].notna()].sort_values("email_limpio").head(6)` }
    ],
    errores: [['Borrar todas las filas con algún nulo (dropna() sin subset).', 'Puedes perder mucha información. Decide columna por columna.'], ['Rellenar nulos con 0 sin pensar.', 'Un ingreso desconocido no es un ingreso de 0: puede distorsionar promedios.'], ['Comparar textos sin normalizarlos.', '"Santiago", " SANTIAGO" y "Stgo" son la misma ciudad.']],
    equiv: [['SQL', "SELECT LOWER(TRIM(email)) AS email, COUNT(*) FROM clientes\nGROUP BY 1 HAVING COUNT(*) > 1;"], ['PySpark', 'clientes.withColumn("email", F.lower(F.trim("email"))).dropDuplicates(["email"]).na.fill({"ciudad": "Desconocida"})']],
    tip: 'Documenta cada decisión de limpieza ("rellené 18% de correos vacíos con NULL, no los borré"). En entrevistas importa tanto el porqué como el código.'
  };

  L.tiempo = {
    titulo: 'Fechas en pandas',
    facil: [
      'Convierte las fechas de texto a fecha real con <b>pd.to_datetime</b>. Desde ahí, con <b>.dt</b> sacas año, mes, día de la semana o el inicio del mes.',
      '<b>resample</b> agrupa por periodos de tiempo ("ME" = fin de mes, "W" = semana, "D" = día) cuando la fecha es el índice. Es perfecto para series de tiempo.',
      'Restar dos fechas da un <b>Timedelta</b>; con <code>.dt.days</code> lo conviertes en número de días.'
    ],
    sintaxis: P`v = ventas.copy()
v["fecha"] = pd.to_datetime(v["fecha"])
v["mes"] = v["fecha"].dt.to_period("M")      # 2026-11
v["dia_semana"] = v["fecha"].dt.day_name()
v.groupby("mes").size()
v.set_index("fecha").resample("W").size()   # ventas por semana
(pd.to_datetime(envios["fecha_entrega"]) - pd.to_datetime(envios["fecha_envio"])).dt.days`,
    partes: [['to_datetime', 'Texto → fecha. format= acelera y evita confusiones (día/mes).'], ['.dt.year / .dt.month', 'Partes de la fecha.'], ['.dt.to_period("M")', 'El mes como periodo (ideal para agrupar).'], ['.dt.day_name()', 'Nombre del día (en inglés).'], ['resample("ME")', 'Agrupar por mes con la fecha como índice.'], ['.dt.days', 'Días de un Timedelta.']],
    ejemplos: [
      { t: 'Ventas por mes', db: 'super', code: P`v = ventas.assign(fecha=pd.to_datetime(ventas["fecha"]))
v.groupby(v["fecha"].dt.to_period("M")).size()` },
      { t: 'Días de entrega por transportista', db: 'ecom', code: P`e = envios.dropna(subset=["fecha_entrega"]).copy()
e["dias"] = (pd.to_datetime(e["fecha_entrega"]) - pd.to_datetime(e["fecha_envio"])).dt.days
e.groupby("transportista")["dias"].agg(["mean", "median", "max"]).round(1)` }
    ],
    errores: [['Agrupar por la fecha con hora cuando quieres el día.', 'Usa .dt.date o .dt.normalize() antes de agrupar.'], ['Leer "05/11/2026" sin format y que pandas lo tome como 11 de mayo.', 'Indica format="%d/%m/%Y" o dayfirst=True.']],
    equiv: [['SQL', "SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) FROM ventas GROUP BY mes;"], ['PySpark', 'ventas.groupBy(F.date_trunc("month", "fecha").alias("mes")).count()']],
    tip: 'En series de tiempo revisa siempre si faltan días (huecos). resample + fillna(0) te muestra los días sin ventas, que también son información.'
  };

  LAB.path.push({ b: 2, t: 'Datos con pandas', items: ['df', 'filtro', 'cols', 'grupo', 'merge', 'limpieza', 'tiempo'] });
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
