/* ============================================================
   retos/1-python-base.js
   Retos de Python base. Dos tipos de reto:
   - Con "solucion": tu variable resultado se compara con la de la solución.
   - Con "pruebas": se llama a la función que escribiste con varios casos.
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  const LAB = root.LAB;
  /* R(id, tema, nivel, base, enunciado, pista, solución, opciones) */
  const R = (id, topic, nivel, db, enunciado, pista, solucion, o) => Object.assign({ id, topic, nivel, db, enunciado, pista, solucion }, o || {});
  /* F: reto de función. Las pruebas son asserts de Python con un mensaje claro. */
  const F = (id, topic, nivel, db, enunciado, pista, solucion, pruebas) => ({ id, topic, nivel, db, enunciado, pista, solucion, pruebas, solucion_compara: false });

  LAB.retos.push(
    /* --- variables --- */
    R('py-1', 'var', 'Básico', 'super', '¿Cuántas ventas hay registradas? Guarda el número en resultado.', 'len(ventas) cuenta las filas de la tabla.', P`resultado = len(ventas)`),
    R('py-2', 'var', 'Básico', 'super', 'Un producto cuesta 245 pesos. Calcula su precio con ITBIS (18%) redondeado a 2 decimales.', 'round(245 * 1.18, 2)', P`resultado = round(245 * 1.18, 2)`),
    R('py-3', 'var', 'Básico', 'super', "Convierte el texto '1,250.75' en un número decimal (float).", 'Quita la coma con replace y luego usa float().', P`resultado = float("1,250.75".replace(",", ""))`),
    R('py-4', 'var', 'Básico', 'super', 'Las fechas de ventas, ¿son texto o fecha? Guarda en resultado el nombre del tipo del primer valor de la columna fecha (por ejemplo "int").', 'type(ventas["fecha"][0]).__name__', P`resultado = type(ventas["fecha"][0]).__name__`),
    R('py-5', 'var', 'Intermedio', 'super', 'Usa // y % para convertir 1,000 minutos en horas y minutos. Guarda una lista [horas, minutos].', '1000 // 60 da las horas completas y 1000 % 60 los minutos que sobran.', P`resultado = [1000 // 60, 1000 % 60]`),
    /* --- textos --- */
    R('py-6', 'texto', 'Básico', 'ecom', "Limpia el correo '  ANA.PEREZ@Correo.COM ' para que quede en minúsculas y sin espacios.", 'Encadena strip() y lower().', P`resultado = "  ANA.PEREZ@Correo.COM ".strip().lower()`),
    R('py-7', 'texto', 'Básico', 'ecom', "Saca el dominio (lo que va después de @) del correo 'luis.perez@gmail.com'.", 'split("@") devuelve una lista; el dominio está en la posición 1.', P`resultado = "luis.perez@gmail.com".split("@")[1]`),
    R('py-8', 'texto', 'Básico', 'super', "Con un f-string arma el texto 'La tienda Súper Cibao Centro está en Santiago' usando la primera fila de tiendas.", 'tiendas.loc[0, "nombre"] y tiendas.loc[0, "ciudad"] dentro de f"...{...}..."', P`resultado = f"La tienda {tiendas.loc[0, 'nombre']} está en {tiendas.loc[0, 'ciudad']}"`),
    R('py-9', 'texto', 'Intermedio', 'super', 'Formatea el total de unidades vendidas (la suma de la columna cantidad de venta_detalle) como texto con separador de miles, por ejemplo "1,234,567".', 'f"{numero:,}" agrega las comas de miles.', P`resultado = f"{venta_detalle['cantidad'].sum():,}"`),
    R('py-10', 'texto', 'Intermedio', 'ecom', 'Une con " | " los nombres de las 3 primeras categorías distintas de productos (en el orden en que aparecen).', 'productos["categoria"].unique() da las categorías sin repetir; toma las 3 primeras y usa " | ".join(...).', P`resultado = " | ".join(list(productos["categoria"].unique())[:3])`),
    /* --- listas --- */
    R('py-11', 'listas', 'Básico', 'super', 'Haz una lista de las ciudades de las tiendas, sin repetir y en orden alfabético.', 'sorted(set(tiendas["ciudad"]))', P`resultado = sorted(set(tiendas["ciudad"]))`, { ordenado: true }),
    R('py-12', 'listas', 'Básico', 'super', 'Dada la lista precios = [245, 95, 310, 210, 55], guarda una lista con [suma, mayor, menor].', 'sum(), max() y min().', P`precios = [245, 95, 310, 210, 55]
resultado = [sum(precios), max(precios), min(precios)]`, { ordenado: true }),
    R('py-13', 'listas', 'Intermedio', 'super', 'Sin usar pandas para ordenar: con zip y sorted, haz la lista de los nombres de los 3 productos más caros (del más caro al menos caro).', 'pares = list(zip(nombres, precios)); sorted(pares, key=lambda p: p[1], reverse=True).', P`pares = list(zip(productos["nombre"], productos["precio"]))
resultado = [n for n, p in sorted(pares, key=lambda par: par[1], reverse=True)[:3]]`, { ordenado: true }),
    R('py-14', 'listas', 'Básico', 'mlb', 'Guarda en una lista los ids de los últimos 5 juegos de la tabla juegos (en el mismo orden de la tabla).', 'juegos["id"].tolist()[-5:]', P`resultado = juegos["id"].tolist()[-5:]`, { ordenado: true }),
    /* --- diccionarios y conjuntos --- */
    R('py-15', 'dict', 'Básico', 'super', 'Crea un diccionario ciudad → cantidad de tiendas, contando con un for (sin groupby).', 'conteo[ciudad] = conteo.get(ciudad, 0) + 1', P`conteo = {}
for c in tiendas["ciudad"]:
    conteo[c] = conteo.get(c, 0) + 1
resultado = conteo`),
    R('py-16', 'dict', 'Básico', 'super', 'Crea un diccionario id → precio de los productos y úsalo para guardar en resultado el precio del producto 5.', 'dict(zip(productos["id"], productos["precio"]))[5]', P`precio = dict(zip(productos["id"], productos["precio"]))
resultado = precio[5]`),
    R('py-17', 'dict', 'Básico', 'super', 'Guarda en resultado el conjunto de métodos de pago distintos de ventas.', 'set(ventas["metodo_pago"])', P`resultado = set(ventas["metodo_pago"])`),
    R('py-18', 'dict', 'Intermedio', 'ecom', 'Con conjuntos, encuentra los ids de productos que existen en productos pero nunca aparecen en pedido_items. Guárdalos como lista ordenada.', 'set(productos["id"]) - set(pedido_items["producto_id"])', P`resultado = sorted(set(productos["id"]) - set(pedido_items["producto_id"]))`, { ordenado: true }),
    R('py-19', 'dict', 'Intermedio', 'banco', 'Usa collections.Counter para contar los préstamos por tipo y guarda en resultado el diccionario.', 'from collections import Counter; dict(Counter(prestamos["tipo"]))', P`from collections import Counter
resultado = dict(Counter(prestamos["tipo"]))`),
    /* --- condicionales --- */
    F('py-20', 'cond', 'Básico', 'mlb', "Escribe la función clase_asistencia(n) que devuelva 'Lleno' si n es 40,000 o más, 'Buena' de 25,000 a 39,999 y 'Baja' si es menos.", 'if n >= 40000: ... elif n >= 25000: ... else: ...', P`def clase_asistencia(n):
    if n >= 40000:
        return "Lleno"
    elif n >= 25000:
        return "Buena"
    else:
        return "Baja"`, P`assert clase_asistencia(45000) == "Lleno", "Con 45,000 debe dar 'Lleno'."
assert clase_asistencia(40000) == "Lleno", "Con 40,000 (justo en el límite) debe dar 'Lleno'."
assert clase_asistencia(25000) == "Buena", "Con 25,000 debe dar 'Buena'."
assert clase_asistencia(39999) == "Buena", "Con 39,999 debe dar 'Buena'."
assert clase_asistencia(1200) == "Baja", "Con 1,200 debe dar 'Baja'."`),
    F('py-21', 'cond', 'Intermedio', 'banco', "Escribe segmento(score) que devuelva 'A' (750 o más), 'B' (650–749), 'C' (550–649), 'D' (menos de 550) y 'Sin score' si score es None.", 'Revisa primero si es None: if score is None: return "Sin score".', P`def segmento(score):
    if score is None:
        return "Sin score"
    if score >= 750:
        return "A"
    if score >= 650:
        return "B"
    if score >= 550:
        return "C"
    return "D"`, P`assert segmento(None) == "Sin score", "Con None debe dar 'Sin score'."
assert segmento(800) == "A" and segmento(750) == "A", "750 o más es 'A'."
assert segmento(700) == "B" and segmento(650) == "B", "De 650 a 749 es 'B'."
assert segmento(600) == "C", "De 550 a 649 es 'C'."
assert segmento(549) == "D", "Menos de 550 es 'D'."`),
    R('py-22', 'cond', 'Básico', 'super', 'Recorre la columna nivel de clientes con un for y un if, y cuenta cuántos clientes son Oro.', 'contador = 0; for n in clientes["nivel"]: if n == "Oro": contador += 1', P`contador = 0
for n in clientes["nivel"]:
    if n == "Oro":
        contador += 1
resultado = contador`),
    /* --- bucles --- */
    R('py-23', 'bucles', 'Básico', 'mlb', 'Con un for, suma la asistencia de los 10 primeros juegos.', 'for a in juegos["asistencia"].head(10): total += a', P`total = 0
for a in juegos["asistencia"].head(10):
    total += a
resultado = total`),
    R('py-24', 'bucles', 'Intermedio', 'banco', 'Un ahorro de 1,000 crece 2% cada mes. Con un while, ¿cuántos meses tarda en llegar a 2,000 o más?', 'Mientras ahorro < 2000: ahorro *= 1.02 y meses += 1.', P`ahorro, meses = 1000, 0
while ahorro < 2000:
    ahorro *= 1.02
    meses += 1
resultado = meses`),
    R('py-25', 'bucles', 'Intermedio', 'super', 'Con enumerate, arma una lista de textos "1. Nombre" para las 3 primeras tiendas (por ejemplo "1. Súper Cibao Centro").', 'for i, n in enumerate(tiendas["nombre"].head(3), start=1)', P`resultado = [f"{i}. {n}" for i, n in enumerate(tiendas["nombre"].head(3), start=1)]`, { ordenado: true }),
    R('py-26', 'bucles', 'Avanzado', 'mlb', 'Recorre los juegos en orden y encuentra la racha más larga de juegos seguidos en los que ganó el equipo local. Guarda ese número.', 'Lleva un contador actual y un máximo: si ganó el local, actual += 1; si no, actual = 0.', P`actual = mejor = 0
for cl, cv in zip(juegos["carreras_local"], juegos["carreras_visitante"]):
    if cl > cv:
        actual += 1
        mejor = max(mejor, actual)
    else:
        actual = 0
resultado = mejor`),
    /* --- funciones --- */
    F('py-27', 'func', 'Básico', 'super', "Escribe iniciales(nombre) que devuelva las iniciales en mayúscula. Ejemplo: iniciales('stanly fernández') → 'SF'.", 'split() separa las palabras; toma la primera letra de cada una con p[0].', P`def iniciales(nombre):
    return "".join(p[0].upper() for p in nombre.split())`, P`assert iniciales("stanly fernández") == "SF", "iniciales('stanly fernández') debe dar 'SF'."
assert iniciales("Ana María Pérez") == "AMP", "iniciales('Ana María Pérez') debe dar 'AMP'."
assert iniciales("luis") == "L", "Con un solo nombre debe dar una letra."`),
    F('py-28', 'func', 'Básico', 'super', 'Escribe con_itbis(monto, tasa=0.18) que devuelva el monto con impuesto redondeado a 2 decimales.', 'return round(monto * (1 + tasa), 2)', P`def con_itbis(monto, tasa=0.18):
    return round(monto * (1 + tasa), 2)`, P`assert con_itbis(100) == 118.0, "con_itbis(100) debe dar 118.0 (usa 0.18 por defecto)."
assert con_itbis(100, 0.16) == 116.0, "con_itbis(100, 0.16) debe dar 116.0."
assert con_itbis(99.99) == 117.99, "con_itbis(99.99) debe dar 117.99 (redondeado a 2)."`),
    F('py-29', 'func', 'Intermedio', 'super', "Escribe resumen(numeros) que devuelva un diccionario con 'min', 'max' y 'promedio' (redondeado a 2). Si la lista está vacía, devuelve None.", 'if not numeros: return None', P`def resumen(numeros):
    if not numeros:
        return None
    return {"min": min(numeros), "max": max(numeros), "promedio": round(sum(numeros) / len(numeros), 2)}`, P`assert resumen([]) is None, "Con una lista vacía debe devolver None."
assert resumen([2, 4, 9]) == {"min": 2, "max": 9, "promedio": 5.0}, "resumen([2, 4, 9]) debe dar {'min': 2, 'max': 9, 'promedio': 5.0}."
assert resumen([1, 2]) == {"min": 1, "max": 2, "promedio": 1.5}, "resumen([1, 2]) debe dar promedio 1.5."`),
    F('py-30', 'func', 'Intermedio', 'ecom', 'Escribe limpiar_email(texto) que quite espacios y pase a minúsculas. Si el texto es None o queda vacío, devuelve None.', 'Revisa None primero; después de limpiar, si queda "" devuelve None.', P`def limpiar_email(texto):
    if texto is None:
        return None
    t = texto.strip().lower()
    return t or None`, P`assert limpiar_email("  ANA@X.COM ") == "ana@x.com", "Debe quitar espacios y pasar a minúsculas."
assert limpiar_email(None) is None, "Con None debe devolver None."
assert limpiar_email("   ") is None, "Si solo hay espacios debe devolver None."`),
    /* --- comprensiones --- */
    R('py-31', 'compr', 'Básico', 'super', 'Con una comprensión de lista, guarda los nombres en MAYÚSCULAS de los productos de la categoría 2 (Bebidas).', '[n.upper() for n, c in zip(productos["nombre"], productos["categoria_id"]) if c == 2]', P`resultado = [n.upper() for n, c in zip(productos["nombre"], productos["categoria_id"]) if c == 2]`),
    R('py-32', 'compr', 'Intermedio', 'mlb', 'Con una comprensión de diccionario, crea id → nombre de los equipos de la Liga Nacional.', '{i: n for i, n, l in zip(...) if l == "Nacional"}', P`resultado = {i: n for i, n, l in zip(equipos["id"], equipos["nombre"], equipos["liga"]) if l == "Nacional"}`),
    R('py-33', 'compr', 'Intermedio', 'super', 'Con una comprensión, calcula el precio con ITBIS (× 1.18, redondeado a 2) de los productos que cuestan menos de 50.', '[round(p * 1.18, 2) for p in productos["precio"] if p < 50]', P`resultado = [round(p * 1.18, 2) for p in productos["precio"] if p < 50]`),
    /* --- errores --- */
    F('py-34', 'errores', 'Intermedio', 'super', "Escribe a_numero(texto) que convierta a float textos como '1,250.5'. Si no se puede (por ejemplo 'N/A'), devuelve None en lugar de dar error.", 'try: return float(str(texto).replace(",", "")) except ValueError: return None', P`def a_numero(texto):
    try:
        return float(str(texto).replace(",", ""))
    except ValueError:
        return None`, P`assert a_numero("1,250.5") == 1250.5, "a_numero('1,250.5') debe dar 1250.5."
assert a_numero(300) == 300.0, "Con un número debe devolverlo como float."
assert a_numero("N/A") is None, "Con 'N/A' debe devolver None."
assert a_numero("abc") is None, "Con 'abc' debe devolver None."`),
    F('py-35', 'errores', 'Intermedio', 'banco', 'Escribe validar_monto(monto) que lance ValueError si el monto es negativo y devuelva el mismo monto si está bien.', 'if monto < 0: raise ValueError("monto negativo")', P`def validar_monto(monto):
    if monto < 0:
        raise ValueError("monto negativo")
    return monto`, P`assert validar_monto(100) == 100, "Un monto positivo se devuelve igual."
try:
    validar_monto(-5)
    assert False, "Con -5 debe lanzar ValueError."
except ValueError:
    pass`),
    /* --- fechas --- */
    R('py-36', 'fechas', 'Básico', 'super', '¿Cuántos días hay entre el 2026-01-15 y el 2026-12-15?', 'from datetime import date; (date(2026, 12, 15) - date(2026, 1, 15)).days', P`from datetime import date
resultado = (date(2026, 12, 15) - date(2026, 1, 15)).days`),
    R('py-37', 'fechas', 'Intermedio', 'super', '¿Qué día de la semana fue la primera venta del año? Guarda el número de weekday() (0 = lunes).', 'date.fromisoformat(ventas["fecha"].min()).weekday()', P`from datetime import date
resultado = date.fromisoformat(ventas["fecha"].min()).weekday()`),
    F('py-38', 'fechas', 'Intermedio', 'super', "Escribe formato_dominicano(fecha_iso) que convierta '2026-11-05' en '05/11/2026'.", 'date.fromisoformat(fecha_iso).strftime("%d/%m/%Y")', P`from datetime import date
def formato_dominicano(fecha_iso):
    return date.fromisoformat(fecha_iso).strftime("%d/%m/%Y")`, P`assert formato_dominicano("2026-11-05") == "05/11/2026", "'2026-11-05' debe dar '05/11/2026'."
assert formato_dominicano("2025-01-31") == "31/01/2025", "'2025-01-31' debe dar '31/01/2025'."`)
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
