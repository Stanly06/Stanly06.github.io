/* ============================================================
   retos/3-analisis.js — Retos de análisis avanzado y casos reales.
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  const LAB = root.LAB;
  const R = (id, topic, nivel, db, enunciado, pista, solucion, o) => Object.assign({ id, topic, nivel, db, enunciado, pista, solucion }, o || {});
  const F = (id, topic, nivel, db, enunciado, pista, solucion, pruebas) => ({ id, topic, nivel, db, enunciado, pista, solucion, pruebas, solucion_compara: false });
  const ORD = { ordenado: true };
  const MONTO = P`vd = venta_detalle.merge(ventas, left_on="venta_id", right_on="id")
vd["monto"] = vd["cantidad"] * vd["precio_unitario"] * (1 - vd["descuento"])
`;

  LAB.retos.push(
    /* --- pivot --- */
    R('an-1', 'pivot', 'Intermedio', 'ecom', 'Con crosstab, cuenta los pedidos por canal (filas) y estado (columnas).', 'pd.crosstab(pedidos["canal"], pedidos["estado"])', P`resultado = pd.crosstab(pedidos["canal"], pedidos["estado"])`),
    R('an-2', 'pivot', 'Intermedio', 'super', 'Con pivot_table, suma el monto por tienda (filas) y trimestre de la fecha (columnas, 1 a 4), con fill_value=0 y redondeado a 0.', 'Crea la columna trimestre con pd.to_datetime(...).dt.quarter.', MONTO + P`vd["trimestre"] = pd.to_datetime(vd["fecha"]).dt.quarter
resultado = pd.pivot_table(vd, index="tienda_id", columns="trimestre", values="monto", aggfunc="sum", fill_value=0).round(0)`),
    R('an-3', 'pivot', 'Avanzado', 'clinica', 'Porcentaje de citas por estado dentro de cada especialidad (cada fila suma 100), redondeado a 1.', 'Une citas con medicos y usa pd.crosstab(..., normalize="index") * 100.', P`c = citas.merge(medicos, left_on="medico_id", right_on="id")
resultado = (pd.crosstab(c["especialidad"], c["estado"], normalize="index") * 100).round(1)`),
    R('an-4', 'pivot', 'Avanzado', 'super', 'Convierte a formato largo con melt la tabla de ventas por tienda y método de pago (una fila por tienda y una columna por método). Guarda cuántas filas quedan en formato largo.', 'ancho = ventas.groupby(["tienda_id", "metodo_pago"]).size().unstack().reset_index(); ancho.melt(id_vars="tienda_id")', P`ancho = ventas.groupby(["tienda_id", "metodo_pago"]).size().unstack().reset_index()
resultado = len(ancho.melt(id_vars="tienda_id", var_name="metodo", value_name="ventas"))`),
    /* --- ventanas --- */
    R('an-5', 'ventana', 'Intermedio', 'super', 'Monto vendido por mes (YYYY-MM) y crecimiento % contra el mes anterior, redondeado a 1. Guarda un DataFrame con monto (redondeado a 2) y crec_pct, en orden de mes.', 'groupby(vd["fecha"].str[:7]) y luego pct_change() * 100.', MONTO + P`m = vd.groupby(vd["fecha"].str[:7])["monto"].sum().to_frame("monto")
m["crec_pct"] = (m["monto"].pct_change() * 100).round(1)
m["monto"] = m["monto"].round(2)
resultado = m`, ORD),
    R('an-6', 'ventana', 'Intermedio', 'ecom', 'Para los clientes 1 a 5: cada pedido (cliente_id, fecha) y los días desde su pedido anterior. Ordena por cliente, fecha e id.', 'Ordena, convierte la fecha y usa groupby("cliente_id")["fecha"].diff().dt.days.', P`p = pedidos[pedidos["cliente_id"] <= 5].sort_values(["cliente_id", "fecha", "id"]).copy()
p["fecha"] = pd.to_datetime(p["fecha"])
p["dias"] = p.groupby("cliente_id")["fecha"].diff().dt.days
resultado = p[["cliente_id", "fecha", "dias"]]`, ORD),
    R('an-7', 'ventana', 'Avanzado', 'super', 'Ventas diarias (cantidad de ventas) de la tienda 1 en octubre de 2026 y su promedio móvil de 7 días (redondeado a 2), en orden de fecha.', 'Cuenta por fecha y luego .rolling(7).mean(). Las primeras 6 filas quedan vacías.', P`d = ventas[(ventas["tienda_id"] == 1) & ventas["fecha"].str.startswith("2026-10")].groupby("fecha").size().to_frame("ventas")
d["prom_7"] = d["ventas"].rolling(7).mean().round(2)
resultado = d`, ORD),
    R('an-8', 'ventana', 'Avanzado', 'mlb', 'Para cada equipo, el jugador con más jonrones de la temporada (si empatan, menor jugador_id). Guarda equipo_id, jugador_id y jonrones.', 'Suma por jugador, une equipo_id y usa rank(method="first") dentro de cada equipo, o sort + drop_duplicates.', P`h = bateo.groupby("jugador_id", as_index=False)["jonrones"].sum().merge(jugadores[["id", "equipo_id"]], left_on="jugador_id", right_on="id")
h = h.sort_values(["equipo_id", "jonrones", "jugador_id"], ascending=[True, False, True])
resultado = h.drop_duplicates("equipo_id")[["equipo_id", "jugador_id", "jonrones"]]`),
    R('an-9', 'ventana', 'Intermedio', 'banco', 'Para el préstamo 1: fecha, monto de cada pago y el acumulado pagado, en orden de fecha.', 'pagos[pagos.prestamo_id == 1].sort_values("fecha") y cumsum().', P`p = pagos[pagos["prestamo_id"] == 1].sort_values("fecha").copy()
p["acumulado"] = p["monto"].cumsum()
resultado = p[["fecha", "monto", "acumulado"]]`, ORD),
    /* --- reglas vectorizadas --- */
    R('an-10', 'vector', 'Básico', 'mlb', "Clasifica cada juego con np.select: 'Lleno' (40,000 o más), 'Buena' (25,000 o más) y 'Baja'. Guarda el conteo de cada clase.", 'np.select([cond1, cond2], ["Lleno", "Buena"], default="Baja") y value_counts().', P`clase = np.select([juegos["asistencia"] >= 40000, juegos["asistencia"] >= 25000], ["Lleno", "Buena"], default="Baja")
resultado = pd.Series(clase).value_counts()`),
    R('an-11', 'vector', 'Intermedio', 'clinica', "Agrupa a los pacientes por edad en 2026 (2026 − año de nacimiento) con pd.cut: '0-14', '15-39', '40-64', '65+'. Guarda el conteo de cada grupo en orden.", 'pd.cut(edad, bins=[-1, 14, 39, 64, 200], labels=[...]).value_counts().sort_index()', P`edad = 2026 - pd.to_datetime(pacientes["fecha_nacimiento"]).dt.year
resultado = pd.cut(edad, bins=[-1, 14, 39, 64, 200], labels=["0-14", "15-39", "40-64", "65+"]).value_counts().sort_index()`, ORD),
    R('an-12', 'vector', 'Intermedio', 'super', 'Con map, traduce el método de pago a códigos (Efectivo → EF, Tarjeta → TC, Transferencia → TR) y cuenta cuántas ventas hay de cada código.', 'ventas["metodo_pago"].map({...}).value_counts()', P`resultado = ventas["metodo_pago"].map({"Efectivo": "EF", "Tarjeta": "TC", "Transferencia": "TR"}).value_counts()`),
    R('an-13', 'vector', 'Avanzado', 'banco', "Divide a los clientes con score en 4 cuartiles de score con pd.qcut (etiquetas 'Q1' a 'Q4') y calcula el ingreso mensual promedio de cada cuartil, redondeado a 2.", 'pd.qcut(c["score"], 4, labels=["Q1", "Q2", "Q3", "Q4"]); luego groupby(observed=True).', P`c = clientes_banco.dropna(subset=["score"]).copy()
c["cuartil"] = pd.qcut(c["score"], 4, labels=["Q1", "Q2", "Q3", "Q4"])
resultado = c.groupby("cuartil", observed=True)["ingreso_mensual"].mean().round(2)`),
    /* --- gráficos --- */
    F('an-14', 'graf', 'Básico', 'super', 'Dibuja un gráfico de barras con la cantidad de ventas por tienda y ponle el título "Ventas por tienda". Guarda el eje en una variable llamada ax.', 'fig, ax = plt.subplots(); serie.plot(kind="bar", ax=ax); ax.set_title("Ventas por tienda")', P`import matplotlib.pyplot as plt
fig, ax = plt.subplots(figsize=(8, 4))
ventas.groupby("tienda_id").size().plot(kind="bar", ax=ax)
ax.set_title("Ventas por tienda")`, P`assert "ax" in dir(), "Guarda el eje del gráfico en una variable llamada ax (fig, ax = plt.subplots())."
assert ax.get_title() == "Ventas por tienda", "El título debe ser exactamente 'Ventas por tienda'."
assert len(ax.patches) == 25, f"Debe haber 25 barras (una por tienda) y hay {len(ax.patches)}."`),
    F('an-15', 'graf', 'Intermedio', 'super', 'Dibuja una línea con la cantidad de ventas por mes (YYYY-MM) y ponle etiqueta "Ventas" al eje Y. Guarda el eje en ax.', 'por_mes.plot(ax=ax); ax.set_ylabel("Ventas")', P`import matplotlib.pyplot as plt
fig, ax = plt.subplots(figsize=(8, 3))
ventas.groupby(ventas["fecha"].str[:7]).size().plot(ax=ax, marker="o")
ax.set_ylabel("Ventas")`, P`assert "ax" in dir(), "Guarda el eje en una variable llamada ax."
assert len(ax.get_lines()) >= 1, "El gráfico debe tener una línea."
assert len(ax.get_lines()[0].get_ydata()) == 11, "La línea debe tener 11 puntos (enero a noviembre)."
assert ax.get_ylabel() == "Ventas", "La etiqueta del eje Y debe ser 'Ventas'."`),
    /* --- numpy --- */
    R('an-16', 'numpy', 'Básico', 'ecom', 'Calcula el valor de cada pedido (suma de cantidad × precio_unitario) y guarda [promedio, mediana], ambos redondeados a 2.', 'Agrupa pedido_items por pedido_id, conviértelo con .to_numpy() y usa np.mean y np.median.', P`v = (pedido_items["cantidad"] * pedido_items["precio_unitario"]).groupby(pedido_items["pedido_id"]).sum().to_numpy()
resultado = [round(float(np.mean(v)), 2), round(float(np.median(v)), 2)]`, ORD),
    R('an-17', 'numpy', 'Intermedio', 'banco', 'Percentiles 25, 50, 75 y 90 del monto de los préstamos Personales, redondeados a 2, como lista.', 'np.percentile(arr, [25, 50, 75, 90]).round(2).tolist()', P`resultado = np.percentile(prestamos.loc[prestamos["tipo"] == "Personal", "monto"].to_numpy(), [25, 50, 75, 90]).round(2).tolist()`, ORD),
    /* --- casos reales --- */
    F('an-18', 'eda', 'Intermedio', 'ecom', 'Escribe perfil(df) que devuelva un DataFrame con una fila por columna de df y las columnas nulos (cantidad de NaN) y pct_nulos (redondeado a 1).', 'pd.DataFrame({"nulos": df.isna().sum(), "pct_nulos": (df.isna().mean() * 100).round(1)})', P`def perfil(df):
    return pd.DataFrame({"nulos": df.isna().sum(), "pct_nulos": (df.isna().mean() * 100).round(1)})`, P`r = perfil(clientes)
assert isinstance(r, pd.DataFrame), "perfil debe devolver un DataFrame."
assert len(r) == clientes.shape[1], "Debe haber una fila por columna de la tabla."
assert int(r.loc["email", "nulos"]) == int(clientes["email"].isna().sum()), "La cantidad de nulos de email no cuadra."
assert float(r.loc["email", "pct_nulos"]) == round(clientes["email"].isna().mean() * 100, 1), "El porcentaje de nulos de email no cuadra (redondéalo a 1)."
r2 = perfil(pd.DataFrame({"a": [1, None, 3, None]}))
assert float(r2.loc["a", "pct_nulos"]) == 50.0, "Con 2 nulos de 4 filas, pct_nulos debe ser 50.0."`),
    R('an-19', 'eda', 'Intermedio', 'ecom', 'EDA de integridad: guarda una lista con [pedidos cuyo cliente_id no existe en clientes, productos que nunca se vendieron, pedidos sin ningún ítem].', 'Usa ~serie.isin(otra_serie).sum() para cada uno.', P`resultado = [int((~pedidos["cliente_id"].isin(clientes["id"])).sum()),
             int((~productos["id"].isin(pedido_items["producto_id"])).sum()),
             int((~pedidos["id"].isin(pedido_items["pedido_id"])).sum())]`, ORD),
    R('an-20', 'kpi', 'Intermedio', 'super', 'Tabla de KPIs por mes (YYYY-MM): ventas (monto, redondeado a 2), transacciones (ventas distintas) y ticket promedio (ventas ÷ transacciones, redondeado a 2). En orden de mes.', 'agg(ventas=("monto", "sum"), transacciones=("venta_id", "nunique")); luego divide.', MONTO + P`k = vd.groupby(vd["fecha"].str[:7]).agg(ventas=("monto", "sum"), transacciones=("venta_id", "nunique"))
k["ticket"] = (k["ventas"] / k["transacciones"]).round(2)
k["ventas"] = k["ventas"].round(2)
resultado = k`, ORD),
    R('an-21', 'kpi', 'Avanzado', 'super', 'La meta de noviembre era 25,000,000 de pesos para toda la cadena. Guarda una lista con [ventas de noviembre redondeadas a 2, cumplimiento % redondeado a 1, ventas de octubre redondeadas a 2, crecimiento % noviembre vs octubre redondeado a 1].', 'Filtra por fecha que empiece con "2026-11" y "2026-10"; cumplimiento = real / meta × 100.', MONTO + P`nov = vd.loc[vd["fecha"].str.startswith("2026-11"), "monto"].sum()
oct_ = vd.loc[vd["fecha"].str.startswith("2026-10"), "monto"].sum()
resultado = [round(nov, 2), round(nov / 25_000_000 * 100, 1), round(oct_, 2), round((nov / oct_ - 1) * 100, 1)]`, ORD),
    R('an-22', 'kpi', 'Intermedio', 'super', 'Clientes activos por mes: cantidad de clientes registrados distintos que compraron en cada mes (YYYY-MM), en orden de mes.', 'dropna(subset=["cliente_id"]) y groupby(mes)["cliente_id"].nunique().', P`c = ventas.dropna(subset=["cliente_id"])
resultado = c.groupby(c["fecha"].str[:7])["cliente_id"].nunique()`, ORD),
    R('an-23', 'cohorte', 'Avanzado', 'ecom', 'Cohortes: para cada mes de primera compra de 2026 (YYYY-MM), el tamaño de la cohorte y cuántos de esos clientes volvieron a comprar el mes siguiente. Guarda un DataFrame con cohorte, clientes y volvieron, en orden.', 'Mes por pedido; cohorte = transform("min") por cliente; marca los pedidos con mes == cohorte + 1.', P`p = pedidos.copy()
p["mes"] = pd.to_datetime(p["fecha"]).dt.to_period("M")
p["cohorte"] = p.groupby("cliente_id")["mes"].transform("min")
p = p[p["cohorte"] >= pd.Period("2026-01", "M")]
tam = p.groupby("cohorte")["cliente_id"].nunique()
volv = p[p["mes"] == p["cohorte"] + 1].groupby("cohorte")["cliente_id"].nunique()
r = pd.DataFrame({"clientes": tam, "volvieron": volv}).fillna(0).astype(int).reset_index()
r["cohorte"] = r["cohorte"].astype(str)
resultado = r`, ORD),
    R('an-24', 'cohorte', 'Avanzado', 'ecom', 'Retención a 60 días: de los clientes cuyo primer pedido fue en enero de 2026, ¿qué porcentaje hizo otro pedido dentro de los 60 días siguientes a ese primer pedido? Redondea a 1.', 'Primer pedido por cliente con groupby min; une con pedidos y busca fechas > primera y <= primera + 60 días.', P`p = pedidos.assign(fecha=pd.to_datetime(pedidos["fecha"]))
primera = p.groupby("cliente_id")["fecha"].min().rename("primera").reset_index()
ene = primera[(primera["primera"] >= "2026-01-01") & (primera["primera"] < "2026-02-01")]
m = p.merge(ene, on="cliente_id")
volvieron = m[(m["fecha"] > m["primera"]) & (m["fecha"] <= m["primera"] + pd.Timedelta(days=60))]["cliente_id"].nunique()
resultado = round(volvieron / len(ene) * 100, 1)`),
    R('an-25', 'rfm', 'Avanzado', 'super', 'RFM al 2026-12-01 de los clientes registrados: recencia (días desde la última compra), frecuencia (ventas distintas) y monto (redondeado a 2). Guarda el DataFrame con cliente_id como índice y esas 3 columnas.', 'groupby("cliente_id").agg(recencia=("fecha", lambda f: (hoy - f.max()).days), ...)', MONTO + P`c = vd.dropna(subset=["cliente_id"]).assign(fecha=lambda d: pd.to_datetime(d["fecha"]))
hoy = pd.Timestamp("2026-12-01")
r = c.groupby("cliente_id").agg(recencia=("fecha", lambda f: (hoy - f.max()).days), frecuencia=("venta_id", "nunique"), monto=("monto", "sum"))
r["monto"] = r["monto"].round(2)
resultado = r`),
    R('an-26', 'rfm', 'Avanzado', 'super', "Con el RFM del reto anterior, puntúa la recencia en quintiles (pd.qcut, 5 = más reciente) y cuenta cuántos clientes quedaron en cada puntaje R (1 a 5).", 'pd.qcut(r["recencia"], 5, labels=[5, 4, 3, 2, 1]).value_counts().sort_index()', MONTO + P`c = vd.dropna(subset=["cliente_id"]).assign(fecha=lambda d: pd.to_datetime(d["fecha"]))
hoy = pd.Timestamp("2026-12-01")
rec = c.groupby("cliente_id")["fecha"].max().map(lambda f: (hoy - f).days)
resultado = pd.qcut(rec, 5, labels=[5, 4, 3, 2, 1]).value_counts().sort_index()`, ORD),
    R('an-27', 'pareto', 'Avanzado', 'super', 'Clasificación ABC de productos por monto vendido (A hasta 80% acumulado, B hasta 95%, C el resto). Guarda cuántos productos quedaron en cada clase.', 'Ordena de mayor a menor, cumsum() / sum() * 100 y np.select.', MONTO + P`p = vd.groupby("producto_id")["monto"].sum().sort_values(ascending=False).to_frame()
p["pct_acum"] = p["monto"].cumsum() / p["monto"].sum() * 100
p["clase"] = np.select([p["pct_acum"] <= 80, p["pct_acum"] <= 95], ["A", "B"], default="C")
resultado = p["clase"].value_counts()`),
    R('an-28', 'pareto', 'Intermedio', 'ecom', '¿Qué porcentaje de los clientes que compraron genera el 80% del valor de los pedidos Entregados? Redondea a 1.', 'Gasto por cliente, ordena de mayor a menor, acumulado %, cuenta cuántos clientes hacen falta para llegar a 80.', P`e = pedidos[pedidos["estado"] == "Entregado"][["id", "cliente_id"]].merge(pedido_items, left_on="id", right_on="pedido_id")
g = (e["cantidad"] * e["precio_unitario"]).groupby(e["cliente_id"]).sum().sort_values(ascending=False)
acum = g.cumsum() / g.sum() * 100
resultado = round((acum <= 80).sum() / len(g) * 100, 1)`),
    R('an-29', 'anomalia', 'Intermedio', 'super', 'Ventas por día de la tienda 1: encuentra los días fuera del rango intercuartil (menos de Q1 − 1.5×IQR o más de Q3 + 1.5×IQR). Guarda la Series de esos días.', 'quantile([0.25, 0.75]) y filtra con | entre las dos condiciones.', P`d = ventas[ventas["tienda_id"] == 1].groupby("fecha").size()
q1, q3 = d.quantile([0.25, 0.75])
iqr = q3 - q1
resultado = d[(d < q1 - 1.5 * iqr) | (d > q3 + 1.5 * iqr)]`),
    R('an-30', 'anomalia', 'Avanzado', 'banco', 'Pagos atípicos por z-score: para cada préstamo, calcula el z-score del monto de sus pagos y cuenta cuántos pagos tienen |z| > 3 (ignora los préstamos con un solo pago).', 'groupby("prestamo_id")["monto"].transform("mean") y transform("std").', P`g = pagos.groupby("prestamo_id")["monto"]
z = (pagos["monto"] - g.transform("mean")) / g.transform("std")
resultado = int((z.abs() > 3).sum())`)
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
