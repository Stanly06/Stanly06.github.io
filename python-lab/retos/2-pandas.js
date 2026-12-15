/* ============================================================
   retos/2-pandas.js — Retos del bloque "Datos con pandas".
   Guarda tu respuesta en la variable resultado (DataFrame, Series,
   número o lista). Se compara con la solución: el nombre de las
   columnas no importa, sí su cantidad, sus valores y (cuando el
   reto lo dice) el orden.
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  const LAB = root.LAB;
  const R = (id, topic, nivel, db, enunciado, pista, solucion, o) => Object.assign({ id, topic, nivel, db, enunciado, pista, solucion }, o || {});
  const ORD = { ordenado: true };

  LAB.retos.push(
    /* --- DataFrame --- */
    R('pd-1', 'df', 'Básico', 'super', 'Guarda en resultado la forma (shape) de la tabla venta_detalle como lista [filas, columnas].', 'list(venta_detalle.shape)', P`resultado = list(venta_detalle.shape)`, ORD),
    R('pd-2', 'df', 'Básico', 'super', '¿Cuántas ventas hubo con cada método de pago? Usa value_counts.', 'ventas["metodo_pago"].value_counts()', P`resultado = ventas["metodo_pago"].value_counts()`),
    R('pd-3', 'df', 'Básico', 'mlb', '¿Cuántos países distintos hay en la tabla jugadores?', 'nunique()', P`resultado = jugadores["pais"].nunique()`),
    R('pd-4', 'df', 'Intermedio', 'super', 'Porcentaje de ventas por método de pago, redondeado a 1 (por ejemplo 45.1 para 45.1%).', 'value_counts(normalize=True) * 100 y luego .round(1)', P`resultado = (ventas["metodo_pago"].value_counts(normalize=True) * 100).round(1)`),
    R('pd-5', 'df', 'Intermedio', 'super', 'Cuenta los valores vacíos de cada columna de clientes (incluye las que tienen 0).', 'clientes.isna().sum()', P`resultado = clientes.isna().sum()`),
    /* --- filtrar --- */
    R('pd-6', 'filtro', 'Básico', 'super', 'Filtra las tiendas de la provincia Santiago: guarda el DataFrame con nombre y ciudad.', 'tiendas.loc[tiendas["provincia"] == "Santiago", ["nombre", "ciudad"]]', P`resultado = tiendas.loc[tiendas["provincia"] == "Santiago", ["nombre", "ciudad"]]`),
    R('pd-7', 'filtro', 'Básico', 'super', '¿Cuántas ventas pagadas con Tarjeta tuvo la tienda 3?', 'Dos condiciones con & y paréntesis; luego len().', P`resultado = len(ventas[(ventas["tienda_id"] == 3) & (ventas["metodo_pago"] == "Tarjeta")])`),
    R('pd-8', 'filtro', 'Básico', 'super', 'Filtra los productos con precio entre 100 y 200 (inclusive): id, nombre y precio.', 'productos[productos["precio"].between(100, 200)]', P`resultado = productos.loc[productos["precio"].between(100, 200), ["id", "nombre", "precio"]]`),
    R('pd-9', 'filtro', 'Básico', 'ecom', '¿Cuántos pedidos están en estado Pendiente o Enviado? Usa isin.', 'pedidos["estado"].isin(["Pendiente", "Enviado"]).sum()', P`resultado = int(pedidos["estado"].isin(["Pendiente", "Enviado"]).sum())`),
    R('pd-10', 'filtro', 'Intermedio', 'super', 'Clientes sin correo (email vacío) del nivel Oro: id y nombre.', 'clientes["email"].isna() & (clientes["nivel"] == "Oro")', P`resultado = clientes.loc[clientes["email"].isna() & (clientes["nivel"] == "Oro"), ["id", "nombre"]]`),
    R('pd-11', 'filtro', 'Intermedio', 'super', 'Con query, filtra las ventas de la tienda 5 hechas en noviembre de 2026 (fecha desde 2026-11-01). Guarda id y fecha.', "ventas.query(\"tienda_id == 5 and fecha >= '2026-11-01'\")[['id', 'fecha']]", P`resultado = ventas.query("tienda_id == 5 and fecha >= '2026-11-01'")[["id", "fecha"]]`),
    R('pd-12', 'filtro', 'Intermedio', 'super', 'Productos cuyo nombre contiene la palabra "Arroz": id y nombre.', 'productos["nombre"].str.contains("Arroz")', P`resultado = productos.loc[productos["nombre"].str.contains("Arroz"), ["id", "nombre"]]`),
    /* --- columnas y orden --- */
    R('pd-13', 'cols', 'Básico', 'super', 'Agrega a productos la columna margen (precio − costo, redondeada a 2) y guarda los 5 productos con mayor margen: nombre y margen, de mayor a menor.', 'productos.assign(margen=...).nlargest(5, "margen")', P`p = productos.assign(margen=(productos["precio"] - productos["costo"]).round(2))
resultado = p.nlargest(5, "margen")[["nombre", "margen"]]`, ORD),
    R('pd-14', 'cols', 'Intermedio', 'super', 'Calcula el monto de cada línea de venta_detalle (cantidad × precio_unitario × (1 − descuento)) y guarda la suma total redondeada a 2.', 'Crea la columna y luego .sum(); redondea al final.', P`vd = venta_detalle.copy()
vd["monto"] = vd["cantidad"] * vd["precio_unitario"] * (1 - vd["descuento"])
resultado = round(vd["monto"].sum(), 2)`),
    R('pd-15', 'cols', 'Básico', 'mlb', 'Ordena los jugadores por salario de mayor a menor y guarda nombre y salario_usd de los 10 primeros (sin contar los que no tienen salario).', 'dropna(subset=["salario_usd"]).sort_values("salario_usd", ascending=False).head(10)', P`resultado = jugadores.dropna(subset=["salario_usd"]).sort_values("salario_usd", ascending=False).head(10)[["nombre", "salario_usd"]]`, ORD),
    R('pd-16', 'cols', 'Intermedio', 'mlb', 'Agrega a juegos la columna total_carreras (local + visitante) y la columna diferencia (valor absoluto de local − visitante). Guarda los 5 juegos con mayor diferencia (si empatan, menor id primero): id, total_carreras y diferencia.', '(a - b).abs(); sort_values(["diferencia", "id"], ascending=[False, True])', P`j = juegos.assign(total_carreras=juegos["carreras_local"] + juegos["carreras_visitante"],
                 diferencia=(juegos["carreras_local"] - juegos["carreras_visitante"]).abs())
resultado = j.sort_values(["diferencia", "id"], ascending=[False, True]).head(5)[["id", "total_carreras", "diferencia"]]`, ORD),
    /* --- agrupar --- */
    R('pd-17', 'grupo', 'Básico', 'super', 'Cuenta las ventas de cada tienda.', 'ventas.groupby("tienda_id").size()', P`resultado = ventas.groupby("tienda_id").size()`),
    R('pd-18', 'grupo', 'Básico', 'super', 'Precio promedio por categoria_id de productos, redondeado a 2.', 'groupby("categoria_id")["precio"].mean().round(2)', P`resultado = productos.groupby("categoria_id")["precio"].mean().round(2)`),
    R('pd-19', 'grupo', 'Intermedio', 'super', 'Por producto: unidades vendidas (suma de cantidad) y cantidad de ventas distintas (nunique de venta_id). Usa agg con nombres.', 'agg(unidades=("cantidad", "sum"), ventas=("venta_id", "nunique"))', P`resultado = venta_detalle.groupby("producto_id").agg(unidades=("cantidad", "sum"), ventas=("venta_id", "nunique"))`),
    R('pd-20', 'grupo', 'Intermedio', 'mlb', 'Jonrones totales por jugador; guarda los 10 mayores (jugador_id y jonrones). Si empatan, menor jugador_id primero.', 'groupby + sum, luego sort_values con dos columnas.', P`h = bateo.groupby("jugador_id", as_index=False)["jonrones"].sum()
resultado = h.sort_values(["jonrones", "jugador_id"], ascending=[False, True]).head(10)`, ORD),
    R('pd-21', 'grupo', 'Intermedio', 'super', 'Tabla cruzada: una fila por tienda y una columna por método de pago, con la cantidad de ventas.', 'groupby(["tienda_id", "metodo_pago"]).size().unstack()', P`resultado = ventas.groupby(["tienda_id", "metodo_pago"]).size().unstack()`),
    R('pd-22', 'grupo', 'Avanzado', 'super', 'Con transform, agrega a cada línea de venta_detalle la participación (%) de su cantidad dentro de su venta (cantidad / suma de cantidades de esa venta × 100, redondeada a 1). Guarda venta_id, producto_id y la participación de las ventas 1 a 3.', 'vd.groupby("venta_id")["cantidad"].transform("sum")', P`vd = venta_detalle.copy()
vd["pct"] = (vd["cantidad"] / vd.groupby("venta_id")["cantidad"].transform("sum") * 100).round(1)
resultado = vd.loc[vd["venta_id"] <= 3, ["venta_id", "producto_id", "pct"]]`),
    R('pd-23', 'grupo', 'Avanzado', 'banco', 'Por tipo de préstamo: cantidad, monto total, monto promedio (redondeado a 2) y porcentaje en Mora (redondeado a 1).', 'agg con varias métricas; para la mora: (estado == "Mora").mean() * 100.', P`p = prestamos.assign(en_mora=prestamos["estado"] == "Mora")
resultado = p.groupby("tipo").agg(cantidad=("id", "count"), total=("monto", "sum"),
                                  promedio=("monto", "mean"), mora_pct=("en_mora", "mean"))
resultado["promedio"] = resultado["promedio"].round(2)
resultado["mora_pct"] = (resultado["mora_pct"] * 100).round(1)`),
    /* --- merge --- */
    R('pd-24', 'merge', 'Básico', 'mlb', 'Une jugadores con equipos para mostrar el nombre del jugador y el nombre de su equipo (todas las filas de jugadores).', 'jugadores.merge(equipos, left_on="equipo_id", right_on="id", suffixes=("_jugador", "_equipo"))', P`m = jugadores.merge(equipos, left_on="equipo_id", right_on="id", suffixes=("_jugador", "_equipo"))
resultado = m[["nombre_jugador", "nombre_equipo"]]`),
    R('pd-25', 'merge', 'Intermedio', 'super', 'Monto vendido por categoría (nombre de la categoría), redondeado a 2. Necesitas unir venta_detalle → productos → categorias.', 'Dos merges; renombra las columnas de categorias para no chocar con productos.', P`d = (venta_detalle
     .merge(productos[["id", "categoria_id"]], left_on="producto_id", right_on="id")
     .merge(categorias.rename(columns={"id": "categoria_id", "nombre": "categoria"}), on="categoria_id"))
d["monto"] = d["cantidad"] * d["precio_unitario"] * (1 - d["descuento"])
resultado = d.groupby("categoria")["monto"].sum().round(2)`),
    R('pd-26', 'merge', 'Intermedio', 'super', '¿Cuántos clientes nunca compraron? Usa merge con indicator=True (anti-join).', 'how="left", indicator=True y cuenta las filas con _merge == "left_only".', P`compradores = ventas[["cliente_id"]].dropna().drop_duplicates()
m = clientes.merge(compradores, left_on="id", right_on="cliente_id", how="left", indicator=True)
resultado = int((m["_merge"] == "left_only").sum())`),
    R('pd-27', 'merge', 'Básico', 'super', 'Junta en una sola tabla las ventas de la tienda 1 y las de la tienda 2 con concat (ignore_index=True). Guarda cuántas filas tiene.', 'pd.concat([a, b], ignore_index=True)', P`a = ventas[ventas["tienda_id"] == 1]
b = ventas[ventas["tienda_id"] == 2]
resultado = len(pd.concat([a, b], ignore_index=True))`),
    R('pd-28', 'merge', 'Avanzado', 'ecom', 'Para cada país, cuántos clientes hicieron al menos un pedido Entregado. Cuenta clientes distintos.', 'Filtra pedidos Entregados, merge con clientes y nunique del cliente por país.', P`e = pedidos[pedidos["estado"] == "Entregado"].merge(clientes, left_on="cliente_id", right_on="id")
resultado = e.groupby("pais")["cliente_id"].nunique()`),
    /* --- limpieza --- */
    R('pd-29', 'limpieza', 'Básico', 'super', 'Normaliza la columna ciudad de clientes (sin espacios, formato Título y "Stgo" → "Santiago") y guarda cuántas ciudades distintas quedan.', '.str.strip().str.title().replace({"Stgo": "Santiago"}).nunique()', P`resultado = clientes["ciudad"].str.strip().str.title().replace({"Stgo": "Santiago"}).nunique()`),
    R('pd-30', 'limpieza', 'Intermedio', 'ecom', '¿Cuántos correos de clientes se repiten después de limpiarlos (minúsculas y sin espacios)? Cuenta las filas repetidas, sin contar los vacíos.', 'limpio = clientes["email"].str.strip().str.lower(); limpio.dropna().duplicated().sum()', P`limpio = clientes["email"].str.strip().str.lower()
resultado = int(limpio.dropna().duplicated().sum())`),
    R('pd-31', 'limpieza', 'Intermedio', 'ecom', 'Deja un solo registro por correo limpio: el de menor id. Quita los clientes sin correo. Guarda id y el email limpio.', 'Crea email_limpio, dropna, sort_values("id") y drop_duplicates(subset="email_limpio", keep="first").', P`c = clientes.assign(email_limpio=clientes["email"].str.strip().str.lower()).dropna(subset=["email_limpio"])
resultado = c.sort_values("id").drop_duplicates(subset="email_limpio", keep="first")[["id", "email_limpio"]]`),
    R('pd-32', 'limpieza', 'Intermedio', 'banco', 'Rellena el score vacío de los clientes con la mediana del score y guarda el promedio del score resultante, redondeado a 2.', 'fillna(clientes_banco["score"].median())', P`s = clientes_banco["score"].fillna(clientes_banco["score"].median())
resultado = round(s.mean(), 2)`),
    R('pd-33', 'limpieza', 'Avanzado', 'super', 'Convierte a número los textos ["1,250.5", "abc", "300", None, "N/A"] con pd.to_numeric (quitando antes las comas) y guarda cuántos valores quedaron vacíos (NaN).', 'pd.to_numeric(serie.str.replace(",", ""), errors="coerce").isna().sum()', P`s = pd.Series(["1,250.5", "abc", "300", None, "N/A"])
resultado = int(pd.to_numeric(s.str.replace(",", ""), errors="coerce").isna().sum())`),
    /* --- fechas --- */
    R('pd-34', 'tiempo', 'Básico', 'super', 'Cuenta las ventas por mes (usa to_datetime y dt.to_period("M")). Guarda la Series en orden de mes.', 'ventas.groupby(pd.to_datetime(ventas["fecha"]).dt.to_period("M")).size()', P`resultado = ventas.groupby(pd.to_datetime(ventas["fecha"]).dt.to_period("M")).size()`, ORD),
    R('pd-35', 'tiempo', 'Intermedio', 'ecom', 'Días promedio de entrega (fecha_entrega − fecha_envio) por transportista, redondeados a 1. Ignora los envíos sin entrega.', 'Convierte las dos columnas con to_datetime; la resta da Timedelta → .dt.days.', P`e = envios.dropna(subset=["fecha_entrega"]).copy()
e["dias"] = (pd.to_datetime(e["fecha_entrega"]) - pd.to_datetime(e["fecha_envio"])).dt.days
resultado = e.groupby("transportista")["dias"].mean().round(1)`),
    R('pd-36', 'tiempo', 'Intermedio', 'super', 'Cuenta las ventas por día de la semana (dt.dayofweek, 0 = lunes) en orden del 0 al 6.', 'pd.to_datetime(ventas["fecha"]).dt.dayofweek.value_counts().sort_index()', P`resultado = pd.to_datetime(ventas["fecha"]).dt.dayofweek.value_counts().sort_index()`, ORD),
    R('pd-37', 'tiempo', 'Avanzado', 'super', 'Con resample, cuenta las ventas por semana (W) de la tienda 1 y guarda las 5 semanas con más ventas (fecha de la semana y cantidad), de mayor a menor; si empatan, la más antigua primero.', 'v.set_index("fecha").resample("W").size(); luego reset_index y sort_values por dos columnas.', P`v = ventas[ventas["tienda_id"] == 1].assign(fecha=lambda d: pd.to_datetime(d["fecha"]))
s = v.set_index("fecha").resample("W").size().reset_index(name="ventas")
resultado = s.sort_values(["ventas", "fecha"], ascending=[False, True]).head(5)`, ORD)
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
