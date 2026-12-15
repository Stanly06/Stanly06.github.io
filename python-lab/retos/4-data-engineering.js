/* ============================================================
   retos/4-data-engineering.js — Retos de Data Engineering con Python.
   Muchos piden escribir una función: se prueba con varios casos,
   como en una entrevista de live coding.
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  const LAB = root.LAB;
  const R = (id, topic, nivel, db, enunciado, pista, solucion, o) => Object.assign({ id, topic, nivel, db, enunciado, pista, solucion }, o || {});
  const F = (id, topic, nivel, db, enunciado, pista, solucion, pruebas) => ({ id, topic, nivel, db, enunciado, pista, solucion, pruebas, solucion_compara: false });
  const ORD = { ordenado: true };

  LAB.retos.push(
    /* --- archivos --- */
    R('de-1', 'archivos', 'Básico', 'super', 'Lee el archivo ventas_2026-11.csv de la carpeta ARCHIVOS y guarda cuántas filas tiene.', 'pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv")', P`resultado = len(pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv"))`),
    R('de-2', 'archivos', 'Intermedio', 'super', 'Lee productos_proveedor.csv (separador ; y decimales con coma) y guarda el precio promedio redondeado a 2.', 'sep=";", decimal=","', P`p = pd.read_csv(f"{ARCHIVOS}/productos_proveedor.csv", sep=";", decimal=",")
resultado = round(p["precio"].mean(), 2)`),
    R('de-3', 'archivos', 'Intermedio', 'super', 'Une los archivos de octubre y noviembre (ventas_2026-10.csv y ventas_2026-11.csv) en un solo DataFrame y cuenta las ventas por mes (YYYY-MM).', 'pd.concat([pd.read_csv(a), pd.read_csv(b)], ignore_index=True)', P`df = pd.concat([pd.read_csv(f"{ARCHIVOS}/ventas_2026-{m}.csv") for m in ["10", "11"]], ignore_index=True)
resultado = df.groupby(df["fecha"].str[:7]).size()`, ORD),
    R('de-4', 'archivos', 'Intermedio', 'ecom', 'Lee clientes.json y guarda cuántos clientes hay por país.', 'pd.read_json(f"{ARCHIVOS}/clientes.json")', P`resultado = pd.read_json(f"{ARCHIVOS}/clientes.json")["pais"].value_counts()`),
    F('de-5', 'archivos', 'Intermedio', 'super', 'Escribe guardar_csv(df, ruta) que guarde el DataFrame sin índice y devuelva cuántas filas escribió. Al releer el archivo, las columnas deben ser las mismas.', 'df.to_csv(ruta, index=False); return len(df)', P`def guardar_csv(df, ruta):
    df.to_csv(ruta, index=False)
    return len(df)`, P`n = guardar_csv(tiendas, "/tmp/prueba_tiendas.csv")
assert n == len(tiendas), "Debe devolver la cantidad de filas escritas."
leido = pd.read_csv("/tmp/prueba_tiendas.csv")
assert list(leido.columns) == list(tiendas.columns), "Al releerlo sobra o falta una columna: ¿guardaste el índice? Usa index=False."`),
    /* --- APIs y JSON --- */
    R('de-6', 'api', 'Intermedio', 'ecom', 'Lee las 3 páginas de la API simulada (api_pedidos_p1.json a p3) recorriéndolas hasta total_paginas, junta la lista "datos" y guarda cuántos pedidos hay.', 'Bucle while con json.load; usa r["total_paginas"] para saber cuándo parar.', P`import json
todos, pag = [], 1
while True:
    with open(f"{ARCHIVOS}/api_pedidos_p{pag}.json", encoding="utf-8") as f:
        r = json.load(f)
    todos.extend(r["datos"])
    if pag >= r["total_paginas"]:
        break
    pag += 1
resultado = len(todos)`),
    R('de-7', 'api', 'Intermedio', 'ecom', 'Aplana la página 1 de la API con json_normalize (sep="_") y cuenta los pedidos por cliente_canal.', 'pd.json_normalize(datos, sep="_")["cliente_canal"].value_counts()', P`import json
with open(f"{ARCHIVOS}/api_pedidos_p1.json", encoding="utf-8") as f:
    datos = json.load(f)["datos"]
resultado = pd.json_normalize(datos, sep="_")["cliente_canal"].value_counts()`),
    R('de-8', 'api', 'Avanzado', 'ecom', 'Con las 3 páginas, crea una tabla con una fila por ítem (record_path="items") que incluya el id del pedido (meta) y calcula el valor total (cantidad × precio) de todos los ítems, redondeado a 2.', 'pd.json_normalize(todos, record_path="items", meta=["id"])', P`import json
todos = []
for pag in [1, 2, 3]:
    with open(f"{ARCHIVOS}/api_pedidos_p{pag}.json", encoding="utf-8") as f:
        todos.extend(json.load(f)["datos"])
items = pd.json_normalize(todos, record_path="items", meta=["id"])
resultado = round((items["cantidad"] * items["precio"]).sum(), 2)`),
    F('de-9', 'api', 'Avanzado', 'ecom', 'Escribe aplanar(d) que convierta un diccionario anidado en uno plano uniendo las llaves con "_". Ejemplo: {"a": 1, "b": {"c": 2, "d": {"e": 3}}} → {"a": 1, "b_c": 2, "b_d_e": 3}. Usa recursión.', 'Recorre los items; si el valor es dict, llama a aplanar con el prefijo y combina.', P`def aplanar(d, prefijo=""):
    plano = {}
    for k, v in d.items():
        llave = f"{prefijo}_{k}" if prefijo else k
        if isinstance(v, dict):
            plano.update(aplanar(v, llave))
        else:
            plano[llave] = v
    return plano`, P`assert aplanar({"a": 1}) == {"a": 1}, "Un diccionario plano debe quedar igual."
assert aplanar({"a": 1, "b": {"c": 2, "d": {"e": 3}}}) == {"a": 1, "b_c": 2, "b_d_e": 3}, "No aplanó bien los niveles anidados."
assert aplanar({"cliente": {"id": 5, "canal": "App"}}) == {"cliente_id": 5, "cliente_canal": "App"}, "cliente.id debe quedar como cliente_id."
assert aplanar({}) == {}, "Un diccionario vacío debe devolver {}."`),
    /* --- calidad --- */
    F('de-10', 'calidad', 'Intermedio', 'super', 'Escribe validar_esquema(df, esperado) que reciba un DataFrame y una lista de columnas esperadas y devuelva un diccionario {"faltan": [...], "sobran": [...]} con listas ordenadas.', 'Usa conjuntos: set(esperado) - set(df.columns) y al revés.', P`def validar_esquema(df, esperado):
    return {"faltan": sorted(set(esperado) - set(df.columns)), "sobran": sorted(set(df.columns) - set(esperado))}`, P`r = validar_esquema(tiendas, ["id", "nombre", "ciudad", "provincia", "metros2", "fecha_apertura"])
assert r == {"faltan": [], "sobran": []}, "Con las columnas exactas no debe faltar ni sobrar nada."
r = validar_esquema(tiendas, ["id", "nombre", "gerente"])
assert r["faltan"] == ["gerente"], "Debe detectar que falta 'gerente'."
assert r["sobran"] == ["ciudad", "fecha_apertura", "metros2", "provincia"], "Las columnas que sobran deben ir ordenadas alfabéticamente."`),
    F('de-11', 'calidad', 'Avanzado', 'super', 'Escribe separar_cuarentena(df) para ventas: devuelve (buenas, malas). Una fila es mala si su metodo_pago no es Efectivo, Tarjeta o Transferencia, si tienda_id no está entre 1 y 25, o si su id está repetido (la segunda aparición en adelante). malas debe tener una columna motivo con el primer problema encontrado en ese orden.', 'Crea una máscara por regla; usa np.select para el motivo y ~(m1 | m2 | m3) para las buenas.', P`def separar_cuarentena(df):
    m1 = ~df["metodo_pago"].isin(["Efectivo", "Tarjeta", "Transferencia"])
    m2 = ~df["tienda_id"].between(1, 25)
    m3 = df["id"].duplicated(keep="first")
    malas_mask = m1 | m2 | m3
    malas = df[malas_mask].copy()
    malas["motivo"] = np.select([m1[malas_mask], m2[malas_mask], m3[malas_mask]], ["metodo_invalido", "tienda_invalida", "id_duplicado"], default="otro")
    return df[~malas_mask], malas`, P`prueba = pd.DataFrame({"id": [1, 2, 2, 3, 4], "tienda_id": [1, 2, 2, 99, 5], "metodo_pago": ["Efectivo", "Tarjeta", "Tarjeta", "Tarjeta", "Cheque"]})
b, m = separar_cuarentena(prueba)
assert list(b["id"]) == [1, 2], f"Las buenas deben ser los ids [1, 2] y salieron {list(b['id'])}."
assert len(m) == 3, f"Deben ir 3 filas a cuarentena y salieron {len(m)}."
assert "motivo" in m.columns, "La tabla de cuarentena debe tener la columna motivo."
assert sorted(m["motivo"]) == ["id_duplicado", "metodo_invalido", "tienda_invalida"], "Los motivos no son correctos."
b2, m2 = separar_cuarentena(ventas)
assert len(m2) == 0 and len(b2) == len(ventas), "Con la tabla ventas real no debería haber filas malas."`),
    R('de-12', 'calidad', 'Intermedio', 'banco', 'Regla de rango: calcula el porcentaje de clientes_banco con score fuera del rango 300–850 o vacío, redondeado a 2.', '~score.between(300, 850) incluye los NaN como fuera de rango.', P`fuera = ~clientes_banco["score"].between(300, 850)
resultado = round(fuera.mean() * 100, 2)`),
    R('de-13', 'calidad', 'Intermedio', 'clinica', 'Prueba de integridad: guarda una lista con [facturas cuya cita no existe, facturas de citas que no están Completadas, facturas con cubierto_seguro mayor que el monto].', 'isin para la primera; merge con citas para la segunda; comparación de columnas para la tercera.', P`f = facturas.merge(citas[["id", "estado"]], left_on="cita_id", right_on="id", how="left", suffixes=("", "_cita"))
resultado = [int((~facturas["cita_id"].isin(citas["id"])).sum()),
             int((f["estado"] != "Completada").sum()),
             int((facturas["cubierto_seguro"] > facturas["monto"]).sum())]`, ORD),
    /* --- incremental --- */
    R('de-14', 'incremental', 'Básico', 'super', 'Carga incremental: el destino tiene las ventas hasta el 2026-11-20. Calcula el watermark del destino y guarda una lista [cantidad de ventas nuevas, nuevo watermark].', 'watermark = destino["fecha"].max(); nuevas = ventas[ventas["fecha"] > watermark].', P`destino = ventas[ventas["fecha"] <= "2026-11-20"]
w = destino["fecha"].max()
nuevas = ventas[ventas["fecha"] > w]
resultado = [len(nuevas), nuevas["fecha"].max()]`, ORD),
    R('de-15', 'incremental', 'Intermedio', 'ecom', 'Deduplica pedidos_stage quedándote con la versión más reciente de cada pedido_id (mayor cargado_en y, si empatan, mayor fila). Guarda pedido_id y estado.', 'sort_values(["pedido_id", "cargado_en", "fila"]).drop_duplicates("pedido_id", keep="last")', P`s = pedidos_stage.sort_values(["pedido_id", "cargado_en", "fila"]).drop_duplicates("pedido_id", keep="last")
resultado = s[["pedido_id", "estado"]]`),
    F('de-16', 'incremental', 'Avanzado', 'ecom', 'Escribe upsert(destino, lote, llave) que devuelva el destino con el lote aplicado: las filas del lote reemplazan las del destino con la misma llave y las nuevas se agregan. El resultado debe quedar ordenado por la llave, con índice 0..n-1, y ser idempotente.', 'pd.concat([destino, lote]).drop_duplicates(subset=llave, keep="last").sort_values(llave).reset_index(drop=True)', P`def upsert(destino, lote, llave):
    return (pd.concat([destino, lote])
              .drop_duplicates(subset=llave, keep="last")
              .sort_values(llave)
              .reset_index(drop=True))`, P`d = pd.DataFrame({"id": [1, 2, 3], "estado": ["A", "A", "A"]})
l = pd.DataFrame({"id": [2, 4], "estado": ["B", "B"]})
r = upsert(d, l, "id")
assert list(r["id"]) == [1, 2, 3, 4], f"Los ids deben ser [1, 2, 3, 4] y quedaron {list(r['id'])}."
assert list(r["estado"]) == ["A", "B", "A", "B"], "El id 2 debe quedar con el estado del lote (B)."
assert list(r.index) == [0, 1, 2, 3], "El índice debe quedar 0..n-1 (reset_index(drop=True))."
r2 = upsert(r, l, "id")
assert r2.equals(r), "No es idempotente: aplicar el mismo lote dos veces cambió el resultado."`),
    R('de-17', 'incremental', 'Avanzado', 'ecom', 'Aplica el lote pedidos_stage (deduplicado, versión más reciente) sobre pedidos con un UPSERT por id, actualizando solo el estado de los existentes e insertando los nuevos (id, cliente_id, fecha, estado, canal). Guarda cuántos pedidos hay en total y cuántos están Pendientes, como lista.', 'Renombra pedido_id → id; los existentes conservan su cupón: usa set_index("id") y combine/update, o concat cuidando las columnas.', P`lote = (pedidos_stage.sort_values(["pedido_id", "cargado_en", "fila"]).drop_duplicates("pedido_id", keep="last")
                     .rename(columns={"pedido_id": "id"})[["id", "cliente_id", "fecha", "estado", "canal"]])
d = pedidos.set_index("id")
l = lote.set_index("id")
d.loc[d.index.intersection(l.index), "estado"] = l["estado"]
nuevos = l.loc[l.index.difference(d.index)]
final = pd.concat([d, nuevos]).reset_index()
resultado = [len(final), int((final["estado"] == "Pendiente").sum())]`, ORD),
    /* --- ETL --- */
    F('de-18', 'etl', 'Intermedio', 'super', 'Escribe transform(df) para el CSV de ventas: quita ids duplicados, crea la columna anio_mes (YYYY-MM, texto) a partir de fecha y deja metodo_pago en MAYÚSCULAS. No debe modificar el DataFrame original.', 'df.drop_duplicates("id").assign(anio_mes=..., metodo_pago=...)', P`def transform(df):
    return df.drop_duplicates("id").assign(anio_mes=lambda d: d["fecha"].str[:7], metodo_pago=lambda d: d["metodo_pago"].str.upper())`, P`crudo = pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv")
copia = crudo.copy()
t = transform(pd.concat([crudo, crudo.head(3)]))
assert len(t) == len(crudo), "Debe quitar los ids duplicados."
assert (t["anio_mes"] == "2026-11").all(), "anio_mes debe ser '2026-11' en todas las filas."
assert set(t["metodo_pago"]) <= {"EFECTIVO", "TARJETA", "TRANSFERENCIA"}, "metodo_pago debe quedar en mayúsculas."
assert crudo.equals(copia), "transform no debe modificar el DataFrame que recibe."`),
    F('de-19', 'etl', 'Avanzado', 'super', 'Escribe run(origen, destino) que lea el CSV origen, quite ids duplicados, guarde el resultado como CSV en destino (sin índice) y devuelva {"leidas": n, "escritas": m}.', 'Tres pasos: extract (read_csv), transform (drop_duplicates), load (to_csv). Devuelve el diccionario.', P`def run(origen, destino):
    crudo = pd.read_csv(origen)
    limpio = crudo.drop_duplicates("id")
    limpio.to_csv(destino, index=False)
    return {"leidas": len(crudo), "escritas": len(limpio)}`, P`sucio = pd.concat([ventas.head(50), ventas.head(10)])
sucio.to_csv("/tmp/origen_prueba.csv", index=False)
r = run("/tmp/origen_prueba.csv", "/tmp/destino_prueba.csv")
assert r == {"leidas": 60, "escritas": 50}, f"Debe devolver {{'leidas': 60, 'escritas': 50}} y devolvió {r}."
assert len(pd.read_csv("/tmp/destino_prueba.csv")) == 50, "El archivo destino debe tener 50 filas."
r2 = run("/tmp/origen_prueba.csv", "/tmp/destino_prueba.csv")
assert len(pd.read_csv("/tmp/destino_prueba.csv")) == 50, "Al correrlo dos veces el destino debe seguir con 50 filas (idempotente)."`),
    /* --- Python + SQL --- */
    R('de-20', 'sqlpy', 'Básico', 'super', 'Con sqlite3 y pd.read_sql, consulta en la base (variable BASE) cuántas ventas tiene cada tienda en noviembre de 2026 (fecha >= "2026-11-01"), usando un parámetro ? para la fecha. Guarda el DataFrame tienda_id, ventas.', 'pd.read_sql("SELECT tienda_id, COUNT(*) AS ventas FROM ventas WHERE fecha >= ? GROUP BY tienda_id", con, params=("2026-11-01",))', P`import sqlite3
con = sqlite3.connect(BASE)
resultado = pd.read_sql("SELECT tienda_id, COUNT(*) AS ventas FROM ventas WHERE fecha >= ? GROUP BY tienda_id", con, params=("2026-11-01",))
con.close()`),
    F('de-21', 'sqlpy', 'Intermedio', 'super', 'Escribe ventas_de_tienda(con, tienda_id) que devuelva un DataFrame con las ventas de esa tienda usando un parámetro (sin pegar el valor en el texto del SQL).', 'pd.read_sql("SELECT * FROM ventas WHERE tienda_id = ?", con, params=(tienda_id,))', P`def ventas_de_tienda(con, tienda_id):
    return pd.read_sql("SELECT * FROM ventas WHERE tienda_id = ?", con, params=(tienda_id,))`, P`import sqlite3, inspect
con = sqlite3.connect(BASE)
assert len(ventas_de_tienda(con, 3)) == int((ventas["tienda_id"] == 3).sum()), "La cantidad de ventas de la tienda 3 no cuadra."
assert len(ventas_de_tienda(con, "3 OR 1=1")) == 0, "Con '3 OR 1=1' no debe devolver filas: usa parámetros (?) para evitar inyección SQL."
con.close()`),
    R('de-22', 'sqlpy', 'Intermedio', 'super', 'Crea una base en memoria (sqlite3.connect(":memory:")), guarda con to_sql la tabla gold_tiendas (ventas por tienda) y léela con read_sql ordenada de mayor a menor. Guarda las 3 primeras filas.', 'gold.to_sql("gold_tiendas", con, index=False); pd.read_sql("SELECT ... ORDER BY ventas DESC LIMIT 3", con)', P`import sqlite3
con = sqlite3.connect(":memory:")
gold = ventas.groupby("tienda_id", as_index=False).size().rename(columns={"size": "ventas"})
gold.to_sql("gold_tiendas", con, index=False)
resultado = pd.read_sql("SELECT tienda_id, ventas FROM gold_tiendas ORDER BY ventas DESC, tienda_id LIMIT 3", con)`, ORD),
    /* --- logging y pruebas --- */
    R('de-23', 'logtest', 'Básico', 'ecom', 'Lee pipeline.log y cuenta cuántas líneas hay de cada nivel (INFO, WARNING, ERROR). Guarda un diccionario.', 'El nivel es la tercera palabra de cada línea: linea.split()[2].', P`from collections import Counter
with open(f"{ARCHIVOS}/pipeline.log", encoding="utf-8") as f:
    resultado = dict(Counter(l.split()[2] for l in f if l.strip()))`),
    R('de-24', 'logtest', 'Intermedio', 'ecom', 'Del log, guarda la lista de mensajes de ERROR (solo el texto después del nivel), en orden.', 'linea.split(" ", 3)[3] da el mensaje.', P`with open(f"{ARCHIVOS}/pipeline.log", encoding="utf-8") as f:
    resultado = [l.strip().split(" ", 3)[3] for l in f if " ERROR " in l]`, ORD),
    F('de-25', 'logtest', 'Intermedio', 'super', 'Escribe procesar(df, log) que registre con log.info "filas: N" (N = filas de df) y, si hay ids duplicados, log.warning "duplicados: D". Devuelve df sin duplicados de id.', 'log.info("filas: %s", len(df)); usa df["id"].duplicated().sum().', P`def procesar(df, log):
    log.info("filas: %s", len(df))
    d = int(df["id"].duplicated().sum())
    if d:
        log.warning("duplicados: %s", d)
    return df.drop_duplicates("id")`, P`import logging
class Lista(logging.Handler):
    def __init__(self):
        super().__init__(); self.msgs = []
    def emit(self, record):
        self.msgs.append((record.levelname, record.getMessage()))
h = Lista(); log = logging.getLogger("prueba_procesar"); log.handlers = [h]; log.setLevel(logging.INFO); log.propagate = False
r = procesar(pd.concat([tiendas, tiendas.head(2)]), log)
assert ("INFO", "filas: 27") in h.msgs, f"Debe registrar INFO 'filas: 27'. Registró: {h.msgs}"
assert ("WARNING", "duplicados: 2") in h.msgs, f"Debe registrar WARNING 'duplicados: 2'. Registró: {h.msgs}"
assert len(r) == 25, "Debe devolver la tabla sin duplicados."
h.msgs.clear(); procesar(tiendas, log)
assert not any(n == "WARNING" for n, _ in h.msgs), "Sin duplicados no debe registrar WARNING."`),
    Object.assign(F('de-26', 'logtest', 'Intermedio', 'super', 'Escribe la prueba test_con_itbis() que use assert para comprobar con_itbis(100) == 118.0 y con_itbis(0) == 0. La función con_itbis ya está escrita abajo: solo completa la prueba.', 'Dentro de la función de prueba, dos assert.', P`def con_itbis(m):
    return round(m * 1.18, 2)

def test_con_itbis():
    assert con_itbis(100) == 118.0
    assert con_itbis(0) == 0`, P`assert "test_con_itbis" in dir(), "Define una función llamada test_con_itbis."
test_con_itbis()
assert __codigo__.count("assert") >= 2, "La prueba debe tener al menos 2 assert."
original = con_itbis
con_itbis = lambda m: 0
try:
    test_con_itbis()
    raise RuntimeError("tu prueba no detecta errores")
except AssertionError:
    pass
except RuntimeError as e:
    assert False, "Tu prueba pasa aunque con_itbis esté mal: revisa los valores de los assert."
finally:
    con_itbis = original`), { inicial: 'def con_itbis(m):\n    return round(m * 1.18, 2)\n\ndef test_con_itbis():\n    # escribe aquí tus assert\n    pass\n' }),
    /* --- rendimiento --- */
    R('de-27', 'rendimiento', 'Intermedio', 'super', '¿Cuántos MB ahorras al convertir la columna metodo_pago de ventas a category? Usa memory_usage(deep=True) y redondea a 2.', '(antes - despues) / 1e6', P`antes = ventas["metodo_pago"].memory_usage(deep=True)
despues = ventas["metodo_pago"].astype("category").memory_usage(deep=True)
resultado = round((antes - despues) / 1e6, 2)`),
    F('de-28', 'rendimiento', 'Intermedio', 'super', 'Escribe total_por_chunks(ruta, tamano) que lea el CSV en pedazos de "tamano" filas y devuelva un diccionario metodo_pago → cantidad de ventas, sumando pedazo por pedazo.', 'for chunk in pd.read_csv(ruta, chunksize=tamano): acumula value_counts() en un diccionario.', P`def total_por_chunks(ruta, tamano):
    total = {}
    for chunk in pd.read_csv(ruta, chunksize=tamano):
        for metodo, n in chunk["metodo_pago"].value_counts().items():
            total[metodo] = total.get(metodo, 0) + int(n)
    return total`, P`ruta = f"{ARCHIVOS}/ventas_2026-11.csv"
esperado = pd.read_csv(ruta)["metodo_pago"].value_counts().to_dict()
r = total_por_chunks(ruta, 500)
assert {k: int(v) for k, v in r.items()} == {k: int(v) for k, v in esperado.items()}, "Los totales por método no cuadran con el archivo completo."
assert "chunksize" in __codigo__, "Lee el archivo con chunksize."`),
    F('de-29', 'rendimiento', 'Avanzado', 'ecom', 'Escribe el generador leer_errores(ruta) que lea el log línea por línea y entregue (yield) solo las líneas de ERROR, sin el salto de línea. Debe ser un generador, no una lista.', 'with open(...) as f: for linea in f: if " ERROR " in linea: yield linea.rstrip("\\n")', P`def leer_errores(ruta):
    with open(ruta, encoding="utf-8") as f:
        for linea in f:
            if " ERROR " in linea:
                yield linea.rstrip("\n")`, P`import types
g = leer_errores(f"{ARCHIVOS}/pipeline.log")
assert isinstance(g, types.GeneratorType), "leer_errores debe ser un generador (usa yield)."
lista = list(g)
assert len(lista) == 2, f"El log tiene 2 errores y salieron {len(lista)}."
assert lista[0].endswith("timeout api clientes"), "El primer error debe ser el timeout de la API."
assert not lista[0].endswith("\n"), "Quita el salto de línea al final."`),
    R('de-30', 'rendimiento', 'Intermedio', 'super', 'Sin bucles, calcula el monto de cada línea de venta_detalle con operaciones de columna y guarda la suma de las líneas con descuento mayor que 0, redondeada a 2.', 'monto = cantidad * precio_unitario * (1 - descuento); filtra descuento > 0 antes de sumar.', P`vd = venta_detalle
monto = vd["cantidad"] * vd["precio_unitario"] * (1 - vd["descuento"])
resultado = round(monto[vd["descuento"] > 0].sum(), 2)`),
    /* --- tipado y configuración --- */
    F('de-31', 'tipado', 'Intermedio', 'ecom', 'Crea una dataclass inmutable (frozen=True) llamada ConfigCarga con tabla (str), llave (str) y umbral_errores (float, por defecto 0.01).', '@dataclass(frozen=True) class ConfigCarga: ...', P`from dataclasses import dataclass

@dataclass(frozen=True)
class ConfigCarga:
    tabla: str
    llave: str
    umbral_errores: float = 0.01`, P`import dataclasses
c = ConfigCarga("pedidos", "id")
assert c.umbral_errores == 0.01, "umbral_errores debe valer 0.01 por defecto."
assert ConfigCarga("a", "b", 0.05).umbral_errores == 0.05, "Debe aceptar otro umbral."
try:
    c.tabla = "otra"
    assert False, "La configuración debe ser inmutable (frozen=True)."
except dataclasses.FrozenInstanceError:
    pass`),
    F('de-32', 'tipado', 'Intermedio', 'ecom', 'Escribe filtrar_nuevos(df: pd.DataFrame, desde: Optional[str]) -> pd.DataFrame con anotaciones de tipo: si desde es None devuelve todo; si no, las filas con fecha mayor a desde.', 'from typing import Optional; anota los parámetros y el retorno.', P`from typing import Optional

def filtrar_nuevos(df: pd.DataFrame, desde: Optional[str]) -> pd.DataFrame:
    return df if desde is None else df[df["fecha"] > desde]`, P`import inspect
assert len(filtrar_nuevos(pedidos, None)) == len(pedidos), "Con desde=None debe devolver todo."
assert len(filtrar_nuevos(pedidos, "2026-11-25")) == int((pedidos["fecha"] > "2026-11-25").sum()), "El filtro por fecha no cuadra."
firma = inspect.signature(filtrar_nuevos)
assert firma.return_annotation is not inspect.Signature.empty, "Falta la anotación del tipo de retorno (-> pd.DataFrame)."
assert all(p.annotation is not inspect.Parameter.empty for p in firma.parameters.values()), "Anota el tipo de cada parámetro."`),
    /* --- reintentos --- */
    F('de-33', 'reintentos', 'Avanzado', 'ecom', 'Escribe el decorador reintentar(veces) que vuelva a llamar a la función cuando lance TimeoutError, hasta "veces" intentos en total. Si todos fallan, debe dejar pasar el error. (Sin esperas, para la prueba.)', 'Decorador con tres niveles: reintentar(veces) → decorador(func) → envoltura(*args, **kwargs). En el último intento usa raise.', P`import functools

def reintentar(veces=3):
    def decorador(func):
        @functools.wraps(func)
        def envoltura(*args, **kwargs):
            for intento in range(1, veces + 1):
                try:
                    return func(*args, **kwargs)
                except TimeoutError:
                    if intento == veces:
                        raise
        return envoltura
    return decorador`, P`llamadas = {"n": 0}
@reintentar(veces=3)
def falla_dos_veces():
    llamadas["n"] += 1
    if llamadas["n"] < 3:
        raise TimeoutError("lenta")
    return "ok"
assert falla_dos_veces() == "ok", "Con 3 intentos, una función que falla 2 veces debe terminar bien."
assert llamadas["n"] == 3, f"Debió llamarse 3 veces y se llamó {llamadas['n']}."
@reintentar(veces=2)
def siempre_falla():
    raise TimeoutError("caída")
try:
    siempre_falla()
    assert False, "Si todos los intentos fallan, debe lanzar el TimeoutError."
except TimeoutError:
    pass
@reintentar(veces=5)
def error_de_datos():
    llamadas["n"] += 1
    raise KeyError("columna")
llamadas["n"] = 0
try:
    error_de_datos()
except KeyError:
    pass
assert llamadas["n"] == 1, "Un KeyError (error de datos) no debe reintentarse."`),
    F('de-34', 'reintentos', 'Intermedio', 'ecom', 'Escribe esperas(veces, base) que devuelva la lista de segundos de espera de un backoff exponencial: base × 2^0, base × 2^1, ... (una espera menos que los intentos). Ejemplo: esperas(4, 1) → [1, 2, 4].', '[base * 2 ** i for i in range(veces - 1)]', P`def esperas(veces, base):
    return [base * 2 ** i for i in range(veces - 1)]`, P`assert esperas(4, 1) == [1, 2, 4], "esperas(4, 1) debe dar [1, 2, 4]."
assert esperas(3, 0.5) == [0.5, 1.0], "esperas(3, 0.5) debe dar [0.5, 1.0]."
assert esperas(1, 1) == [], "Con 1 intento no hay esperas."`),
    /* --- PySpark --- */
    R('de-35', 'pyspark', 'Intermedio', 'super', 'Traduce a pandas este PySpark: ventas.filter(F.col("metodo_pago") == "Tarjeta").groupBy("tienda_id").agg(F.countDistinct("cliente_id").alias("clientes")). Guarda la Series o DataFrame resultante.', 'filter → máscara; groupBy + countDistinct → groupby(...)["cliente_id"].nunique().', P`resultado = ventas[ventas["metodo_pago"] == "Tarjeta"].groupby("tienda_id")["cliente_id"].nunique()`),
    R('de-36', 'pyspark', 'Avanzado', 'ecom', 'Traduce a pandas: w = Window.partitionBy("cliente_id").orderBy("fecha", "id"); pedidos.withColumn("n", F.row_number().over(w)).filter("n = 1").select("cliente_id", "id", "fecha"). (El primer pedido de cada cliente.)', 'Ordena por cliente_id, fecha e id y usa groupby("cliente_id").cumcount() + 1, o drop_duplicates.', P`p = pedidos.sort_values(["cliente_id", "fecha", "id"])
resultado = p.drop_duplicates("cliente_id")[["cliente_id", "id", "fecha"]]`)
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
