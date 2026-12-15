/* ============================================================
   lecciones/3-analisis.js
   Bloque "Análisis avanzado" (pivot, ventanas, apply/np.where,
   gráficos, NumPy) y bloque "Casos reales de análisis": lo que se
   hace en proyectos reales de Data Analysis, de básico a avanzado.
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  const LAB = root.LAB;
  LAB.blocks.push([3, 'Análisis avanzado'], [4, 'Casos reales de análisis']);
  LAB.topics.push(
    ['pivot', 'Pivot y crosstab', 'Tablas dinámicas como en Excel', 3],
    ['ventana', 'Ventanas en pandas', 'shift, cumsum, rolling y rank', 3],
    ['vector', 'apply, map y np.where', 'Reglas de negocio sin bucles', 3],
    ['graf', 'Gráficos con matplotlib', 'Barras, líneas y buenas prácticas', 3],
    ['numpy', 'NumPy', 'Arreglos rápidos y estadística', 3],
    ['eda', 'Caso: análisis exploratorio (EDA)', 'Conocer un dataset nuevo en 15 minutos', 4],
    ['kpi', 'Caso: KPIs y reporte ejecutivo', 'Ventas, ticket, crecimiento y metas', 4],
    ['cohorte', 'Caso: cohortes y retención', '¿Los clientes vuelven a comprar?', 4],
    ['rfm', 'Caso: segmentación RFM', 'Recencia, frecuencia y monto', 4],
    ['pareto', 'Caso: Pareto y ABC', 'El 20% que genera el 80%', 4],
    ['anomalia', 'Caso: anomalías y alertas', 'Detectar lo raro con estadística', 4]
  );
  const L = LAB.lessons;
  const MONTO = P`vd = venta_detalle.merge(ventas, left_on="venta_id", right_on="id")
vd["monto"] = vd["cantidad"] * vd["precio_unitario"] * (1 - vd["descuento"])`;

  L.pivot = {
    titulo: 'Pivot y crosstab: tablas dinámicas',
    facil: [
      'Una <b>tabla dinámica</b> resume datos en filas y columnas: "ventas por tienda (filas) y por mes (columnas)". En pandas se hace con <b>pivot_table</b>.',
      '<b>crosstab</b> es un atajo para contar combinaciones: "cuántos pedidos por canal y estado".',
      '<b>melt</b> hace lo contrario: convierte columnas en filas (de formato "ancho" a "largo"), que es el formato que prefieren Power BI y la mayoría de herramientas.'
    ],
    sintaxis: P`pd.pivot_table(vd, index="tienda_id", columns="mes", values="monto",
               aggfunc="sum", fill_value=0, margins=True)
pd.crosstab(pedidos["canal"], pedidos["estado"], normalize="index")
ancho.melt(id_vars="tienda_id", var_name="mes", value_name="monto")`,
    partes: [['index', 'Lo que va en las filas.'], ['columns', 'Lo que va en las columnas.'], ['values / aggfunc', 'Qué se calcula y cómo (sum, mean, count...).'], ['fill_value=0', 'Rellena las combinaciones sin datos.'], ['margins=True', 'Agrega totales (All).'], ['normalize="index"', 'En crosstab, porcentajes por fila.']],
    ejemplos: [
      { t: 'Monto por tienda y trimestre', db: 'super', code: MONTO + P`
vd["trimestre"] = pd.to_datetime(vd["fecha"]).dt.quarter
pd.pivot_table(vd, index="tienda_id", columns="trimestre", values="monto", aggfunc="sum").round(0).head()` },
      { t: '% de cada estado por canal', db: 'ecom', code: P`(pd.crosstab(pedidos["canal"], pedidos["estado"], normalize="index") * 100).round(1)` }
    ],
    errores: [['Usar pivot (sin _table) con datos repetidos.', 'pivot no agrega y falla con duplicados; pivot_table sí agrega.']],
    equiv: [['SQL', "SELECT tienda_id,\n  SUM(CASE WHEN trimestre = 1 THEN monto END) AS q1,\n  SUM(CASE WHEN trimestre = 2 THEN monto END) AS q2\nFROM vd GROUP BY tienda_id;"], ['PySpark', 'vd.groupBy("tienda_id").pivot("trimestre").sum("monto")']],
    tip: 'Para entregar a negocio, el formato ancho (pivot) se lee mejor. Para cargar a Power BI, el formato largo (melt) es el correcto.'
  };

  L.ventana = {
    titulo: 'Ventanas en pandas: shift, cumsum, rolling y rank',
    facil: [
      'Las funciones de ventana miran filas vecinas sin juntar la tabla. <b>shift(1)</b> trae el valor de la fila anterior (como LAG en SQL): sirve para calcular el crecimiento contra el mes pasado.',
      '<b>cumsum</b> es el acumulado ("cuánto llevamos en el año") y <b>rolling(7)</b> es una ventana móvil ("promedio de los últimos 7 días").',
      '<b>rank</b> numera posiciones. Si antes haces groupby, todo se calcula dentro de cada grupo: "el puesto del producto dentro de su tienda".'
    ],
    sintaxis: P`m = vd.groupby("mes")["monto"].sum().to_frame()
m["anterior"] = m["monto"].shift(1)
m["crec_pct"] = m["monto"].pct_change() * 100
m["acumulado"] = m["monto"].cumsum()
d["prom_7d"] = d["monto"].rolling(7).mean()
vd["puesto"] = vd.groupby("tienda_id")["monto"].rank(method="dense", ascending=False)`,
    partes: [['shift(n)', 'Valor n filas antes (n negativo: después).'], ['pct_change()', 'Cambio porcentual contra la fila anterior.'], ['cumsum / cummax', 'Acumulado / máximo acumulado.'], ['rolling(n).mean()', 'Promedio móvil de n filas.'], ['rank(method=...)', '"first", "min" (como RANK) o "dense" (como DENSE_RANK).'], ['groupby(...).shift()', 'La ventana se reinicia en cada grupo (PARTITION BY).']],
    ejemplos: [
      { t: 'Crecimiento mensual de la cadena', db: 'super', code: MONTO + P`
m = vd.groupby(vd["fecha"].str[:7])["monto"].sum().to_frame("monto")
m["crec_pct"] = (m["monto"].pct_change() * 100).round(1)
m["acumulado"] = m["monto"].cumsum()
m.round(0)` },
      { t: 'Días entre pedidos de cada cliente', db: 'ecom', code: P`p = pedidos.sort_values(["cliente_id", "fecha"]).copy()
p["fecha"] = pd.to_datetime(p["fecha"])
p["dias_desde_anterior"] = p.groupby("cliente_id")["fecha"].diff().dt.days
p[["cliente_id", "fecha", "dias_desde_anterior"]].head(8)` }
    ],
    errores: [['Usar shift sin ordenar antes.', 'La "fila anterior" depende del orden: ordena por fecha primero.'], ['Olvidar el groupby y mezclar clientes en un shift.', 'Haz df.groupby("cliente_id")["fecha"].shift().']],
    equiv: [['SQL', 'SELECT mes, monto, LAG(monto) OVER (ORDER BY mes) AS anterior,\n  SUM(monto) OVER (ORDER BY mes) AS acumulado FROM m;'], ['PySpark', 'from pyspark.sql.window import Window\nw = Window.orderBy("mes")\nm.withColumn("anterior", F.lag("monto").over(w))']],
    tip: 'Crecimiento mes contra mes, acumulado del año y promedio móvil son los tres cálculos de tiempo que más se piden en reportes y en entrevistas.'
  };

  L.vector = {
    titulo: 'Reglas de negocio: np.where, np.select, map y apply',
    facil: [
      'En lugar de recorrer fila por fila con if, en pandas aplicas la regla a toda la columna. <b>np.where(condición, sí, no)</b> es un if/else vectorizado.',
      '<b>np.select</b> sirve para varios casos (como CASE WHEN). <b>map</b> traduce valores con un diccionario. <b>pd.cut</b> crea rangos ("0–14 años", "15–39"...).',
      '<b>apply</b> ejecuta una función tuya en cada fila o valor. Es flexible pero lento: úsalo solo cuando no exista una forma vectorizada.'
    ],
    sintaxis: P`juegos["clase"] = np.select(
    [juegos["asistencia"] >= 40000, juegos["asistencia"] >= 25000],
    ["Lleno", "Buena"], default="Baja")
pedidos["es_app"] = np.where(pedidos["canal"] == "App", 1, 0)
pagos_texto = ventas["metodo_pago"].map({"Efectivo": "EF", "Tarjeta": "TC"})
pd.cut(edades, bins=[0, 14, 39, 64, 120], labels=["0-14", "15-39", "40-64", "65+"])
df["x"].apply(mi_funcion)`,
    partes: [['np.where', 'If/else para columnas.'], ['np.select(condiciones, valores, default)', 'Varios casos; gana la primera condición verdadera.'], ['map(dict)', 'Traduce valores; lo que no está en el dict queda NaN.'], ['pd.cut', 'Rangos con límites que tú defines.'], ['pd.qcut', 'Rangos con la misma cantidad de filas (cuartiles, deciles).'], ['apply', 'Función personalizada (lenta en tablas grandes).']],
    ejemplos: [
      { t: 'Clasificar juegos por asistencia', db: 'mlb', code: P`j = juegos.copy()
j["clase"] = np.select([j["asistencia"] >= 40000, j["asistencia"] >= 25000], ["Lleno", "Buena"], default="Baja")
j["clase"].value_counts()` },
      { t: 'Grupos de edad de pacientes', db: 'clinica', code: P`edad = 2026 - pd.to_datetime(pacientes["fecha_nacimiento"]).dt.year
pd.cut(edad, bins=[-1, 14, 39, 64, 200], labels=["0-14", "15-39", "40-64", "65+"]).value_counts().sort_index()` }
    ],
    errores: [['df.apply(lambda fila: ..., axis=1) sobre 200,000 filas.', 'Puede tardar segundos o minutos. Busca la versión vectorizada (np.where, operaciones de columna).'], ['Olvidar default en np.select.', 'Las filas que no cumplen ninguna condición quedan con 0.']],
    equiv: [['SQL', "CASE WHEN asistencia >= 40000 THEN 'Lleno'\n     WHEN asistencia >= 25000 THEN 'Buena'\n     ELSE 'Baja' END"], ['PySpark', 'F.when(F.col("asistencia") >= 40000, "Lleno").when(F.col("asistencia") >= 25000, "Buena").otherwise("Baja")']],
    tip: '"¿Por qué evitas apply?" Porque corre en Python fila por fila; las operaciones vectorizadas corren en C sobre toda la columna. La diferencia puede ser 100 veces.'
  };

  L.graf = {
    titulo: 'Gráficos con matplotlib',
    facil: [
      'Un buen gráfico responde UNA pregunta. Barras para comparar categorías, líneas para ver cambios en el tiempo, histograma para ver cómo se reparten los valores.',
      'pandas dibuja directo desde una tabla: <code>serie.plot(kind="bar")</code>. Por debajo usa <b>matplotlib</b>, que te deja ajustar títulos, ejes y colores.',
      'Aquí el gráfico aparece debajo del resultado cuando ejecutas el código.'
    ],
    sintaxis: P`import matplotlib.pyplot as plt
fig, ax = plt.subplots(figsize=(8, 4))
serie.plot(kind="bar", ax=ax, color="#19D3C5")
ax.set_title("Ventas por tienda")
ax.set_xlabel("")
ax.set_ylabel("Ventas")
plt.tight_layout()`,
    partes: [['plt.subplots()', 'Crea la figura (fig) y el área del gráfico (ax).'], ['kind', '"bar", "barh", "line", "hist", "scatter"...'], ['set_title / set_ylabel', 'Título y etiquetas.'], ['tight_layout()', 'Acomoda para que nada se corte.']],
    ejemplos: [
      { t: 'Ventas por mes (línea)', db: 'super', code: P`import matplotlib.pyplot as plt
por_mes = ventas.groupby(ventas["fecha"].str[:7]).size()
fig, ax = plt.subplots(figsize=(8, 3.5))
por_mes.plot(ax=ax, marker="o", color="#19D3C5")
ax.set_title("Ventas por mes, 2026")
ax.set_xlabel("")
plt.tight_layout()` },
      { t: 'Top 10 tiendas (barras horizontales)', db: 'super', code: P`import matplotlib.pyplot as plt
top = ventas.groupby("tienda_id").size().nlargest(10).sort_values()
fig, ax = plt.subplots(figsize=(7, 4))
top.plot(kind="barh", ax=ax, color="#FFB547")
ax.set_title("Las 10 tiendas con más ventas")
plt.tight_layout()` }
    ],
    errores: [['Gráficos de pastel con muchas categorías.', 'Usa barras ordenadas: se comparan mucho mejor.'], ['Eje Y que no empieza en 0 en barras.', 'Exagera las diferencias. En barras, empieza en 0.']],
    tip: 'Pon como título la conclusión, no la descripción: "La tienda Naco vende 2 veces más que el promedio" dice más que "Ventas por tienda".'
  };

  L.numpy = {
    titulo: 'NumPy: arreglos rápidos y estadística',
    facil: [
      '<b>NumPy</b> es la base sobre la que está construido pandas. Su pieza es el <b>array</b>: una lista de números del mismo tipo que se opera de golpe y muy rápido.',
      'Con NumPy calculas estadísticas (media, mediana, percentiles, desviación estándar) y haces operaciones con miles de valores sin bucles.',
      'La <b>desviación estándar</b> mide qué tan separados están los datos del promedio. Los <b>percentiles</b> dicen qué valor deja debajo a cierto porcentaje: el percentil 90 deja al 90% por debajo.'
    ],
    sintaxis: P`a = np.array([245, 95, 310, 210])
a * 1.18                    # a todos a la vez
a.mean(), np.median(a), a.std()
np.percentile(a, [25, 50, 75])
np.round(a / a.sum() * 100, 1)   # participación %
np.arange(0, 10, 2)              # [0 2 4 6 8]`,
    partes: [['np.array', 'Arreglo de números.'], ['mean / median', 'Promedio / valor del medio (resiste mejor los valores extremos).'], ['std', 'Desviación estándar.'], ['percentile', 'Percentiles.'], ['.to_numpy()', 'Convierte una columna de pandas en array.']],
    ejemplos: [
      { t: 'Promedio contra mediana del valor de los pedidos', db: 'ecom', code: P`valor = (pedido_items["cantidad"] * pedido_items["precio_unitario"]).groupby(pedido_items["pedido_id"]).sum().to_numpy()
print("Promedio:", round(valor.mean(), 2), "| Mediana:", round(np.median(valor), 2))
np.percentile(valor, [25, 50, 75, 90]).round(2)` }
    ],
    errores: [['Reportar solo el promedio cuando hay valores extremos.', 'Muestra también la mediana: un solo pedido gigante sube el promedio.']],
    tip: 'Si el promedio es mucho mayor que la mediana, los datos están "sesgados a la derecha" (unos pocos valores muy altos). Mencionarlo muestra criterio de analista.'
  };

  /* ---------------- Casos reales de análisis ---------------- */
  L.eda = {
    titulo: 'Caso real: análisis exploratorio (EDA) en 15 minutos',
    facil: [
      'Cuando recibes un dataset nuevo (en un trabajo o en una prueba técnica), lo primero es el <b>EDA</b>: Exploratory Data Analysis. Es conocer los datos antes de sacar conclusiones.',
      'Una lista que siempre funciona: <b>1)</b> tamaño y tipos, <b>2)</b> nulos por columna, <b>3)</b> duplicados, <b>4)</b> rangos (mínimo y máximo de números y fechas), <b>5)</b> valores raros en textos, <b>6)</b> distribución de las métricas principales, <b>7)</b> relaciones entre tablas (¿hay huérfanos?).',
      'El resultado del EDA es una lista corta de <b>hallazgos</b> y <b>problemas de calidad</b> que debes resolver o reportar.'
    ],
    sintaxis: P`def perfil(df):
    """Una fila por columna: tipo, nulos, % nulos y valores distintos."""
    return pd.DataFrame({
        "tipo": df.dtypes.astype(str),
        "nulos": df.isna().sum(),
        "pct_nulos": (df.isna().mean() * 100).round(1),
        "distintos": df.nunique(),
    })
perfil(clientes)`,
    partes: [['Tamaño y tipos', 'shape, dtypes.'], ['Nulos', 'isna().mean() en %.'], ['Duplicados', 'duplicated(subset=llave).'], ['Rangos', 'min / max de fechas y montos: ¿hay fechas del futuro o montos negativos?'], ['Huérfanos', '¿Todo cliente_id de pedidos existe en clientes?']],
    ejemplos: [
      { t: 'Perfil rápido de una tabla', db: 'ecom', code: P`def perfil(df):
    return pd.DataFrame({"tipo": df.dtypes.astype(str), "nulos": df.isna().sum(),
                         "pct_nulos": (df.isna().mean() * 100).round(1), "distintos": df.nunique()})
perfil(clientes)` },
      { t: 'Rangos y huérfanos', db: 'ecom', code: P`print("Fechas de pedidos:", pedidos["fecha"].min(), "→", pedidos["fecha"].max())
print("Pedidos sin cliente válido:", (~pedidos["cliente_id"].isin(clientes["id"])).sum())
print("Productos nunca vendidos:", (~productos["id"].isin(pedido_items["producto_id"])).sum())` }
    ],
    errores: [['Saltar directo a los gráficos bonitos.', 'Si no revisas la calidad primero, tus conclusiones pueden estar mal.']],
    tip: 'En una prueba técnica, escribe tus hallazgos del EDA en 3–5 viñetas antes del análisis. Demuestra orden y criterio.'
  };

  L.kpi = {
    titulo: 'Caso real: KPIs y reporte ejecutivo',
    facil: [
      'Un <b>KPI</b> (indicador clave) es un número que dice si el negocio va bien: ventas, cantidad de transacciones, <b>ticket promedio</b> (venta ÷ transacciones), clientes activos, margen.',
      'Un reporte ejecutivo compara: este mes contra el mes pasado (<b>MoM</b>), contra el mismo mes del año pasado (YoY) y contra la <b>meta</b>.',
      'El trabajo real es armar una tabla limpia de KPIs por periodo, que después alimenta un dashboard (Power BI) o un correo automático.'
    ],
    sintaxis: P`kpi = vd.groupby("mes").agg(ventas=("monto", "sum"),
                            transacciones=("venta_id", "nunique"),
                            clientes=("cliente_id", "nunique"))
kpi["ticket"] = kpi["ventas"] / kpi["transacciones"]
kpi["mom_pct"] = kpi["ventas"].pct_change() * 100
kpi["cumplimiento_pct"] = kpi["ventas"] / meta * 100`,
    partes: [['Ticket promedio', 'Ventas ÷ transacciones.'], ['MoM', 'Month over Month: cambio contra el mes anterior.'], ['YoY', 'Year over Year: contra el mismo mes del año pasado.'], ['Cumplimiento', 'Real ÷ meta × 100.'], ['Clientes activos', 'Clientes distintos que compraron en el periodo.']],
    ejemplos: [
      { t: 'Tabla de KPIs mensuales', db: 'super', code: MONTO + P`
vd["mes"] = vd["fecha"].str[:7]
kpi = vd.groupby("mes").agg(ventas=("monto", "sum"), transacciones=("venta_id", "nunique"), clientes=("cliente_id", "nunique"))
kpi["ticket"] = kpi["ventas"] / kpi["transacciones"]
kpi["mom_pct"] = kpi["ventas"].pct_change() * 100
kpi.round(1)` }
    ],
    errores: [['Calcular el ticket como promedio de líneas.', 'El ticket es por transacción: suma por venta y luego promedia (o ventas ÷ ventas distintas).'], ['Comparar un mes incompleto con uno completo.', 'Marca el mes en curso como parcial o compara días equivalentes.']],
    tip: 'En la entrevista, antes de calcular, define el KPI en palabras: "ticket = monto total ÷ ventas distintas, sin contar devoluciones". Evita malentendidos.'
  };

  L.cohorte = {
    titulo: 'Caso real: cohortes y retención de clientes',
    facil: [
      'Una <b>cohorte</b> es un grupo de clientes que empezó en el mismo momento: "los que hicieron su primera compra en enero".',
      'La <b>retención</b> mide qué porcentaje de esa cohorte vuelve a comprar en los meses siguientes. Si de 100 clientes de enero, 30 compran en febrero, la retención del mes 1 es 30%.',
      'La tabla de cohortes (filas = mes de inicio, columnas = meses después) es de los análisis más pedidos en e-commerce, apps y bancos.'
    ],
    sintaxis: P`p = pedidos.copy()
p["mes"] = pd.to_datetime(p["fecha"]).dt.to_period("M")
p["cohorte"] = p.groupby("cliente_id")["mes"].transform("min")
p["periodo"] = (p["mes"] - p["cohorte"]).apply(lambda x: x.n)
tabla = p.groupby(["cohorte", "periodo"])["cliente_id"].nunique().unstack()
retencion = tabla.div(tabla[0], axis=0) * 100`,
    partes: [['cohorte', 'Mes de la primera compra (transform("min")).'], ['periodo', 'Meses desde la primera compra.'], ['tabla[0]', 'Tamaño de la cohorte (mes 0).'], ['div(..., axis=0)', 'Divide cada fila entre su tamaño de cohorte.']],
    ejemplos: [
      { t: 'Retención de las cohortes de 2026', db: 'ecom', code: P`p = pedidos.copy()
p["mes"] = pd.to_datetime(p["fecha"]).dt.to_period("M")
p["cohorte"] = p.groupby("cliente_id")["mes"].transform("min")
p = p[p["cohorte"] >= pd.Period("2026-01", "M")]
p["periodo"] = (p["mes"] - p["cohorte"]).apply(lambda x: x.n)
tabla = p.groupby(["cohorte", "periodo"])["cliente_id"].nunique().unstack()
(tabla.div(tabla[0], axis=0) * 100).round(1).iloc[:, :6]` }
    ],
    errores: [['Calcular la cohorte con el mes de registro cuando te piden primera compra.', 'Lee bien la definición: registro y primera compra no son lo mismo.']],
    tip: 'Explica la tabla con una frase: "de los clientes que llegaron en marzo, el 18% volvió al mes siguiente". Ese es el insight.'
  };

  L.rfm = {
    titulo: 'Caso real: segmentación RFM',
    facil: [
      '<b>RFM</b> clasifica clientes con tres números: <b>Recencia</b> (hace cuántos días compró por última vez), <b>Frecuencia</b> (cuántas veces compró) y <b>Monto</b> (cuánto gastó).',
      'A cada número se le da un puntaje de 1 a 5 con quintiles (<code>pd.qcut</code>). Un cliente 5-5-5 es tu mejor cliente; uno 1-1-1 está casi perdido.',
      'Con RFM marketing decide a quién premiar, a quién reactivar y a quién no gastarle presupuesto.'
    ],
    sintaxis: P`hoy = pd.Timestamp("2026-12-01")
rfm = compras.groupby("cliente_id").agg(
    recencia=("fecha", lambda f: (hoy - f.max()).days),
    frecuencia=("venta_id", "nunique"),
    monto=("monto", "sum"))
rfm["R"] = pd.qcut(rfm["recencia"], 5, labels=[5, 4, 3, 2, 1])      # menos días = mejor
rfm["F"] = pd.qcut(rfm["frecuencia"].rank(method="first"), 5, labels=[1, 2, 3, 4, 5])
rfm["M"] = pd.qcut(rfm["monto"], 5, labels=[1, 2, 3, 4, 5])`,
    partes: [['Recencia', 'Días desde la última compra: menos es mejor.'], ['Frecuencia', 'Compras distintas.'], ['Monto', 'Gasto total.'], ['qcut', 'Quintiles: 5 grupos del mismo tamaño.'], ['rank(method="first")', 'Desempata para que qcut no falle con valores repetidos.']],
    ejemplos: [
      { t: 'RFM de los clientes del supermercado', db: 'super', code: MONTO + P`
c = vd.dropna(subset=["cliente_id"]).assign(fecha=lambda d: pd.to_datetime(d["fecha"]))
hoy = pd.Timestamp("2026-12-01")
rfm = c.groupby("cliente_id").agg(recencia=("fecha", lambda f: (hoy - f.max()).days),
                                  frecuencia=("venta_id", "nunique"), monto=("monto", "sum"))
rfm["R"] = pd.qcut(rfm["recencia"], 5, labels=[5, 4, 3, 2, 1]).astype(int)
rfm["F"] = pd.qcut(rfm["frecuencia"].rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)
rfm["M"] = pd.qcut(rfm["monto"], 5, labels=[1, 2, 3, 4, 5]).astype(int)
rfm["segmento"] = np.select([(rfm.R >= 4) & (rfm.F >= 4), rfm.R <= 2], ["Campeones", "En riesgo"], default="Regulares")
rfm["segmento"].value_counts()` }
    ],
    errores: [['Dar puntaje alto a la recencia alta.', 'Recencia alta = hace mucho que no compra = malo. Invierte las etiquetas.']],
    tip: 'RFM es un caso clásico de prueba técnica para analistas en retail y banca. Termina siempre con una acción por segmento.'
  };

  L.pareto = {
    titulo: 'Caso real: Pareto y clasificación ABC',
    facil: [
      'El <b>principio de Pareto</b> dice que una minoría causa la mayoría: a menudo el 20% de los productos genera el 80% de las ventas.',
      'La <b>clasificación ABC</b> lo aplica al inventario: <b>A</b> = productos que suman el primer 80% de ventas (los más importantes), <b>B</b> = el siguiente 15%, <b>C</b> = el último 5%.',
      'Se calcula ordenando de mayor a menor, sacando el <b>porcentaje acumulado</b> y poniendo la letra según dónde cae cada producto.'
    ],
    sintaxis: P`p = vd.groupby("producto_id")["monto"].sum().sort_values(ascending=False).to_frame()
p["pct_acum"] = p["monto"].cumsum() / p["monto"].sum() * 100
p["clase"] = np.select([p["pct_acum"] <= 80, p["pct_acum"] <= 95], ["A", "B"], default="C")`,
    partes: [['sort_values(ascending=False)', 'Del que más vende al que menos.'], ['cumsum() / sum()', 'Porcentaje acumulado.'], ['A / B / C', 'Hasta 80%, hasta 95%, el resto.']],
    ejemplos: [
      { t: 'ABC de productos', db: 'super', code: MONTO + P`
p = vd.groupby("producto_id")["monto"].sum().sort_values(ascending=False).to_frame()
p["pct_acum"] = p["monto"].cumsum() / p["monto"].sum() * 100
p["clase"] = np.select([p["pct_acum"] <= 80, p["pct_acum"] <= 95], ["A", "B"], default="C")
resumen = p.groupby("clase").agg(productos=("monto", "size"), ventas=("monto", "sum"))
resumen["pct_productos"] = (resumen["productos"] / resumen["productos"].sum() * 100).round(1)
resumen` }
    ],
    errores: [['Olvidar ordenar antes del acumulado.', 'El porcentaje acumulado solo tiene sentido de mayor a menor.']],
    tip: 'La frase de cierre: "X% de los productos (clase A) generan el 80% de las ventas: no pueden faltar en inventario".'
  };

  L.anomalia = {
    titulo: 'Caso real: detectar anomalías y crear alertas',
    facil: [
      'Una <b>anomalía</b> es un valor muy distinto de lo normal: un día con ventas bajísimas, un pago gigante, un pipeline que trae la mitad de filas.',
      'Dos métodos simples y muy usados: el <b>z-score</b> (cuántas desviaciones estándar se aleja del promedio; más de 3 es raro) y el <b>rango intercuartil (IQR)</b>: lo que queda fuera de Q1 − 1.5×IQR o Q3 + 1.5×IQR.',
      'En proyectos reales esto se vuelve una <b>alerta</b>: si las ventas de hoy caen debajo del límite, se manda un aviso al equipo.'
    ],
    sintaxis: P`z = (s - s.mean()) / s.std()
anomalos = s[z.abs() > 3]

q1, q3 = s.quantile([0.25, 0.75])
iqr = q3 - q1
fuera = s[(s < q1 - 1.5 * iqr) | (s > q3 + 1.5 * iqr)]`,
    partes: [['z-score', '(valor − promedio) ÷ desviación estándar.'], ['IQR', 'Q3 − Q1: el rango del 50% central. Resiste mejor los extremos.'], ['Umbral', 'Límite a partir del cual se dispara la alerta.']],
    ejemplos: [
      { t: 'Días con ventas anormales en la tienda 1', db: 'super', code: P`d = ventas[ventas["tienda_id"] == 1].groupby("fecha").size()
q1, q3 = d.quantile([0.25, 0.75]); iqr = q3 - q1
print("Normal entre", q1 - 1.5 * iqr, "y", q3 + 1.5 * iqr)
d[(d < q1 - 1.5 * iqr) | (d > q3 + 1.5 * iqr)]` }
    ],
    errores: [['Usar z-score en datos muy sesgados.', 'El promedio y la desviación se distorsionan: prefiere IQR o la mediana.']],
    tip: 'Este es el puente entre análisis y data engineering: las mismas reglas se usan para monitorear la calidad de los pipelines (volumen de filas, nulos, valores).'
  };

  LAB.path.push(
    { b: 3, t: 'Análisis avanzado', items: ['pivot', 'ventana', 'vector', 'graf', 'numpy'] },
    { b: 4, t: 'Casos reales de análisis', items: ['eda', 'kpi', 'cohorte', 'rfm', 'pareto', 'anomalia'] }
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
