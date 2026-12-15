/* ============================================================
   retos/5-senior-entrevista.js
   Retos del proyecto real de Data Engineering y de entrevista.
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;
  const LAB = root.LAB;
  const R = (id, topic, nivel, db, enunciado, pista, solucion, o) => Object.assign({ id, topic, nivel, db, enunciado, pista, solucion }, o || {});
  const F = (id, topic, nivel, db, enunciado, pista, solucion, pruebas, o) => Object.assign({ id, topic, nivel, db, enunciado, pista, solucion, pruebas, solucion_compara: false }, o || {});
  const ORD = { ordenado: true };

  LAB.retos.push(
    /* --- Medallion --- */
    F('sr-1', 'medallion', 'Intermedio', 'super', 'Escribe a_bronze(ruta) que lea el CSV con todas las columnas como texto (dtype=str) y agregue la columna _archivo con solo el nombre del archivo (sin la carpeta).', 'pd.read_csv(ruta, dtype=str).assign(_archivo=os.path.basename(ruta))', P`import os
def a_bronze(ruta):
    return pd.read_csv(ruta, dtype=str).assign(_archivo=os.path.basename(ruta))`, P`b = a_bronze(f"{ARCHIVOS}/ventas_2026-11.csv")
assert "_archivo" in b.columns, "Falta la columna _archivo."
assert (b["_archivo"] == "ventas_2026-11.csv").all(), "_archivo debe ser solo el nombre: 'ventas_2026-11.csv'."
assert all(str(t) in ("object", "str", "string") for t in b.drop(columns="_archivo").dtypes), "En bronze todas las columnas deben leerse como texto (dtype=str)."`),
    F('sr-2', 'medallion', 'Avanzado', 'super', 'Escribe a_silver(bronze) que: quite ids duplicados, convierta id y tienda_id a enteros, quite las filas sin cliente_id y deje solo métodos de pago válidos (Efectivo, Tarjeta, Transferencia).', 'drop_duplicates("id"), dropna(subset=["cliente_id"]), astype({...}) y filtro con isin.', P`def a_silver(b):
    return (b.drop_duplicates("id")
             .dropna(subset=["cliente_id"])
             .astype({"id": "int64", "tienda_id": "int64"})
             .loc[lambda d: d["metodo_pago"].isin(["Efectivo", "Tarjeta", "Transferencia"])])`, P`b = pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv", dtype=str)
b = pd.concat([b, b.head(5)], ignore_index=True)
b.loc[b.index[b["cliente_id"].notna()][0], "metodo_pago"] = "Cheque"
s = a_silver(b)
esperadas = int(pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv")["cliente_id"].notna().sum()) - 1
assert s["id"].is_unique, "Quedaron ids duplicados."
assert s["cliente_id"].notna().all(), "Quedaron filas sin cliente_id."
assert str(s["id"].dtype) == "int64" and str(s["tienda_id"].dtype) == "int64", "id y tienda_id deben ser enteros (int64)."
assert set(s["metodo_pago"]) <= {"Efectivo", "Tarjeta", "Transferencia"}, "Quedó un método de pago inválido."
assert len(s) == esperadas, f"silver debe tener {esperadas} filas y tiene {len(s)}."`),
    R('sr-3', 'medallion', 'Avanzado', 'super', 'Capa gold desde los archivos de octubre y noviembre: lee los dos CSV, quita ids duplicados y cuenta las ventas por mes (YYYY-MM) y método de pago, con un mes por fila y un método por columna.', 'concat de los dos archivos, drop_duplicates("id"), groupby([mes, metodo]).size().unstack().', P`b = pd.concat([pd.read_csv(f"{ARCHIVOS}/ventas_2026-{m}.csv") for m in ["10", "11"]], ignore_index=True)
s = b.drop_duplicates("id")
resultado = s.groupby([s["fecha"].str[:7], "metodo_pago"]).size().unstack()`),
    /* --- SCD 2 --- */
    R('sr-4', 'scd2', 'Intermedio', 'rrhh', 'Point-in-time: salario vigente de cada empleado el 2025-06-30 según historial_salarios. Guarda empleado_id y salario.', 'vigente_desde <= fecha y (vigente_hasta es nulo o >= fecha).', P`f = "2025-06-30"
h = historial_salarios
resultado = h[(h["vigente_desde"] <= f) & (h["vigente_hasta"].isna() | (h["vigente_hasta"] >= f))][["empleado_id", "salario"]]`),
    R('sr-5', 'scd2', 'Avanzado', 'rrhh', 'Prueba de calidad del SCD 2: guarda una lista con [empleados que no tienen exactamente una fila vigente, cantidad de huecos o solapes entre periodos consecutivos (el siguiente vigente_desde debe ser el día después de vigente_hasta)].', 'Para lo segundo: ordena, usa groupby("empleado_id")["vigente_desde"].shift(-1) y compara con vigente_hasta + 1 día.', P`h = historial_salarios.sort_values(["empleado_id", "vigente_desde"]).copy()
vigentes = h[h["vigente_hasta"].isna()].groupby("empleado_id").size().reindex(empleados["id"], fill_value=0)
h["siguiente"] = h.groupby("empleado_id")["vigente_desde"].shift(-1)
con_sig = h.dropna(subset=["siguiente"])
esperado = (pd.to_datetime(con_sig["vigente_hasta"]) + pd.Timedelta(days=1)).dt.strftime("%Y-%m-%d")
resultado = [int((vigentes != 1).sum()), int((con_sig["siguiente"] != esperado).sum())]`, ORD),
    F('sr-6', 'scd2', 'Avanzado', 'super', 'Escribe aplicar_scd2(dim, foto, hoy) para una dimensión de clientes con columnas id, nivel, vigente_desde, vigente_hasta (None = vigente). foto tiene id y nivel. Cierra (vigente_hasta = hoy) las filas vigentes cuyo nivel cambió, agrega filas nuevas vigentes desde hoy para los cambiados y los nuevos, y no toques a los iguales. Devuelve la dimensión ordenada por id y vigente_desde con índice 0..n-1.', 'merge de foto con las filas vigentes (how="left", indicator=True); cambiados = both y nivel distinto; nuevos = left_only.', P`def aplicar_scd2(dim, foto, hoy):
    dim = dim.copy()
    vig = dim[dim["vigente_hasta"].isna()]
    m = foto.merge(vig[["id", "nivel"]], on="id", how="left", suffixes=("", "_dim"), indicator=True)
    nuevos = m[m["_merge"] == "left_only"]
    cambiados = m[(m["_merge"] == "both") & (m["nivel"] != m["nivel_dim"])]
    cerrar = dim["id"].isin(cambiados["id"]) & dim["vigente_hasta"].isna()
    dim.loc[cerrar, "vigente_hasta"] = hoy
    altas = pd.concat([nuevos, cambiados])[["id", "nivel"]].assign(vigente_desde=hoy, vigente_hasta=None)
    return pd.concat([dim, altas], ignore_index=True).sort_values(["id", "vigente_desde"]).reset_index(drop=True)`, P`dim = pd.DataFrame({"id": [1, 2, 3], "nivel": ["Bronce", "Plata", "Oro"],
                    "vigente_desde": ["2025-01-01"] * 3, "vigente_hasta": [None, None, None]}).astype({"vigente_hasta": object})
foto = pd.DataFrame({"id": [1, 2, 3, 4], "nivel": ["Bronce", "Oro", "Oro", "Bronce"]})
r = aplicar_scd2(dim, foto, "2026-12-01")
assert len(r) == 5, f"Deben quedar 5 filas (3 originales + 1 cambio + 1 nuevo) y quedaron {len(r)}."
c2 = r[r["id"] == 2].reset_index(drop=True)
assert len(c2) == 2, "El cliente 2 cambió de nivel: debe tener 2 filas."
assert c2.loc[0, "vigente_hasta"] == "2026-12-01" and c2.loc[0, "nivel"] == "Plata", "La fila vieja del cliente 2 (Plata) debe cerrarse el 2026-12-01."
assert pd.isna(c2.loc[1, "vigente_hasta"]) and c2.loc[1, "nivel"] == "Oro", "La fila nueva del cliente 2 (Oro) debe quedar vigente."
assert len(r[r["id"] == 1]) == 1 and len(r[r["id"] == 3]) == 1, "Los clientes que no cambiaron no se tocan."
assert len(r[r["id"] == 4]) == 1, "El cliente 4 es nuevo: debe tener una fila vigente."
assert list(r.index) == list(range(5)), "El índice debe quedar 0..n-1."
r2 = aplicar_scd2(r, foto, "2026-12-02")
assert len(r2) == 5, "Con la misma foto al día siguiente no debe cambiar nada (idempotente)."`),
    /* --- orquestación --- */
    F('sr-7', 'orquesta', 'Intermedio', 'super', 'Escribe orden_dag(dag) que reciba un diccionario tarea → conjunto de tareas de las que depende y devuelva una lista con un orden válido de ejecución (cada tarea después de sus dependencias). Puedes usar graphlib.', 'from graphlib import TopologicalSorter; list(TopologicalSorter(dag).static_order())', P`from graphlib import TopologicalSorter
def orden_dag(dag):
    return list(TopologicalSorter(dag).static_order())`, P`dag = {"silver_ventas": {"bronze_ventas"}, "silver_clientes": {"bronze_clientes"},
       "gold_kpis": {"silver_ventas", "silver_clientes"}, "reporte": {"gold_kpis"}}
o = orden_dag(dag)
assert set(o) == {"bronze_ventas", "bronze_clientes", "silver_ventas", "silver_clientes", "gold_kpis", "reporte"}, "Deben aparecer todas las tareas, incluidas las que no tienen dependencias."
for tarea, deps in dag.items():
    for d in deps:
        assert o.index(d) < o.index(tarea), f"{d} debe ir antes que {tarea}."`),
    F('sr-8', 'orquesta', 'Avanzado', 'super', 'Escribe cargar_dia(destino, origen, fecha) que reemplace en destino todas las filas de esa fecha por las del origen (idempotente). Luego haz un backfill del 2026-10-01 al 2026-10-07 partiendo de un destino vacío con las columnas de ventas, y guarda el resultado en la variable destino.', 'pd.concat([destino[destino["fecha"] != fecha], origen[origen["fecha"] == fecha]]); recorre pd.date_range(...).strftime("%Y-%m-%d").', P`def cargar_dia(destino, origen, fecha):
    return pd.concat([destino[destino["fecha"] != fecha], origen[origen["fecha"] == fecha]], ignore_index=True)

destino = ventas.head(0)
for f in pd.date_range("2026-10-01", "2026-10-07").strftime("%Y-%m-%d"):
    destino = cargar_dia(destino, ventas, f)`, P`assert "destino" in dir(), "Guarda el backfill en una variable llamada destino."
esperado = int(ventas["fecha"].between("2026-10-01", "2026-10-07").sum())
assert len(destino) == esperado, f"El backfill debe tener {esperado} ventas y tiene {len(destino)}."
otra = cargar_dia(destino, ventas, "2026-10-03")
assert len(otra) == esperado, "Recargar el 2026-10-03 no debe duplicar filas (idempotente)."
assert destino["id"].is_unique, "Quedaron ventas duplicadas."`),
    /* --- observabilidad --- */
    F('sr-9', 'observa', 'Intermedio', 'super', 'Escribe reconciliar(origen, destino, llave) que devuelva {"faltan": ids del origen que no están en destino (cantidad), "sobran": ids del destino que no están en el origen (cantidad), "ok": True si ambos son 0}.', 'Usa conjuntos de la columna llave.', P`def reconciliar(origen, destino, llave):
    a, b = set(origen[llave]), set(destino[llave])
    faltan, sobran = len(a - b), len(b - a)
    return {"faltan": faltan, "sobran": sobran, "ok": faltan == 0 and sobran == 0}`, P`assert reconciliar(tiendas, tiendas, "id") == {"faltan": 0, "sobran": 0, "ok": True}, "Con las mismas tablas todo debe cuadrar."
r = reconciliar(tiendas, tiendas.head(20), "id")
assert r == {"faltan": 5, "sobran": 0, "ok": False}, f"Si el destino solo tiene 20 tiendas, faltan 5. Salió {r}."
extra = pd.concat([tiendas, pd.DataFrame({"id": [99]})])
assert reconciliar(tiendas, extra, "id")["sobran"] == 1, "Debe detectar ids que sobran en el destino."`),
    R('sr-10', 'observa', 'Intermedio', 'super', 'Métricas de una corrida: con el CSV de noviembre, guarda un diccionario con leidas (filas del archivo), escritas (filas sin id duplicado y con cliente_id), rechazadas (leidas − escritas) y max_fecha.', 'Lee, limpia con drop_duplicates y dropna, y arma el diccionario.', P`crudo = pd.read_csv(f"{ARCHIVOS}/ventas_2026-11.csv")
limpio = crudo.drop_duplicates("id").dropna(subset=["cliente_id"])
resultado = {"leidas": len(crudo), "escritas": len(limpio), "rechazadas": len(crudo) - len(limpio), "max_fecha": limpio["fecha"].max()}`),
    F('sr-11', 'observa', 'Avanzado', 'super', 'Escribe alerta_volumen(serie, factor=0.5) que reciba una Series de filas por día (en orden de fecha) y devuelva True si el último día tiene menos que factor × el promedio de los 7 días anteriores. Si hay menos de 8 días, devuelve False.', 'if len(serie) < 8: return False; compara serie.iloc[-1] con serie.iloc[-8:-1].mean() * factor.', P`def alerta_volumen(serie, factor=0.5):
    if len(serie) < 8:
        return False
    return bool(serie.iloc[-1] < serie.iloc[-8:-1].mean() * factor)`, P`normal = pd.Series([100, 98, 105, 99, 101, 97, 103, 95])
assert alerta_volumen(normal) is False, "Un día normal no debe alertar."
caida = pd.Series([100, 98, 105, 99, 101, 97, 103, 30])
assert alerta_volumen(caida) is True, "Si el último día cae a 30 debe alertar."
assert alerta_volumen(pd.Series([1, 2, 3])) is False, "Con menos de 8 días debe devolver False."
assert alerta_volumen(caida, factor=0.2) is False, "Con factor 0.2, 30 no es menor que 20: no alerta."`),
    /* --- entrevista: problemas clásicos --- */
    F('iv-1', 'clasicos', 'Básico', 'super', 'Escribe unicos(xs) que quite los duplicados de una lista conservando el orden de la primera aparición.', 'Usa un set de vistos y una lista de salida.', P`def unicos(xs):
    vistos, salida = set(), []
    for x in xs:
        if x not in vistos:
            vistos.add(x)
            salida.append(x)
    return salida`, P`assert unicos([3, 1, 3, 2, 1]) == [3, 1, 2], "unicos([3, 1, 3, 2, 1]) debe dar [3, 1, 2]."
assert unicos([]) == [], "Con lista vacía debe dar []."
assert unicos(["a", "A", "a"]) == ["a", "A"], "Distingue mayúsculas."`),
    F('iv-2', 'clasicos', 'Básico', 'super', 'Escribe top_k(palabras, k) que devuelva las k palabras más frecuentes; si empatan, en orden alfabético.', 'Counter y sorted(conteo.items(), key=lambda x: (-x[1], x[0])).', P`from collections import Counter
def top_k(palabras, k):
    c = Counter(palabras)
    return [p for p, _ in sorted(c.items(), key=lambda x: (-x[1], x[0]))[:k]]`, P`assert top_k(["b", "a", "b", "c", "a", "b"], 2) == ["b", "a"], "Debe dar ['b', 'a']."
assert top_k(["x", "y", "z"], 2) == ["x", "y"], "Si empatan, orden alfabético."
assert top_k([], 3) == [], "Con lista vacía debe dar []."`),
    F('iv-3', 'clasicos', 'Intermedio', 'super', 'Escribe dos_suma(nums, objetivo) que devuelva los índices [i, j] (i < j) de los dos números que suman el objetivo, en O(n) con un diccionario. Si no existen, devuelve [].', 'Guarda en un dict valor → índice; para cada número busca objetivo − número.', P`def dos_suma(nums, objetivo):
    vistos = {}
    for j, n in enumerate(nums):
        if objetivo - n in vistos:
            return [vistos[objetivo - n], j]
        vistos[n] = j
    return []`, P`assert dos_suma([2, 7, 11, 15], 9) == [0, 1], "dos_suma([2, 7, 11, 15], 9) debe dar [0, 1]."
assert dos_suma([3, 2, 4], 6) == [1, 2], "dos_suma([3, 2, 4], 6) debe dar [1, 2]."
assert dos_suma([1, 2], 10) == [], "Si no hay pareja debe dar []."`),
    F('iv-4', 'clasicos', 'Intermedio', 'super', 'Escribe unir_intervalos(intervalos) que una los rangos que se solapan. Ejemplo: [[1, 3], [2, 6], [8, 10], [9, 12]] → [[1, 6], [8, 12]]. Puede venir desordenado.', 'Ordena por inicio; si el inicio del actual <= fin del último unido, extiende el fin.', P`def unir_intervalos(intervalos):
    salida = []
    for a, b in sorted(intervalos):
        if salida and a <= salida[-1][1]:
            salida[-1][1] = max(salida[-1][1], b)
        else:
            salida.append([a, b])
    return salida`, P`assert unir_intervalos([[1, 3], [2, 6], [8, 10], [9, 12]]) == [[1, 6], [8, 12]], "Debe dar [[1, 6], [8, 12]]."
assert unir_intervalos([[5, 7], [1, 2]]) == [[1, 2], [5, 7]], "Debe ordenar antes de unir."
assert unir_intervalos([[1, 4], [4, 5]]) == [[1, 5]], "Intervalos que se tocan se unen."
assert unir_intervalos([]) == [], "Vacío da []."`),
    F('iv-5', 'clasicos', 'Intermedio', 'super', 'Escribe max_suma_ventana(nums, k) que devuelva la mayor suma de k elementos consecutivos, en O(n) (ventana deslizante). Si la lista tiene menos de k elementos, devuelve None.', 'Suma los primeros k; luego, en cada paso, suma el que entra y resta el que sale.', P`def max_suma_ventana(nums, k):
    if len(nums) < k:
        return None
    actual = mejor = sum(nums[:k])
    for i in range(k, len(nums)):
        actual += nums[i] - nums[i - k]
        mejor = max(mejor, actual)
    return mejor`, P`assert max_suma_ventana([1, 4, 2, 10, 2, 3, 1, 0, 20], 4) == 24, "Debe dar 24 (3 + 1 + 0 + 20)."
assert max_suma_ventana([5], 2) is None, "Con menos de k elementos debe dar None."
assert max_suma_ventana([-1, -2, -3], 2) == -3, "Funciona con negativos."`),
    F('iv-6', 'clasicos', 'Avanzado', 'super', 'Escribe racha_maxima(fechas) que reciba una lista de fechas "AAAA-MM-DD" (con repetidas y desordenadas) y devuelva la mayor cantidad de días consecutivos.', 'Convierte a date, quita repetidas con set y ordena; cuenta seguidos cuando la diferencia es 1 día.', P`from datetime import date
def racha_maxima(fechas):
    dias = sorted({date.fromisoformat(f) for f in fechas})
    if not dias:
        return 0
    mejor = actual = 1
    for a, b in zip(dias, dias[1:]):
        actual = actual + 1 if (b - a).days == 1 else 1
        mejor = max(mejor, actual)
    return mejor`, P`assert racha_maxima(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-05"]) == 3, "Debe dar 3."
assert racha_maxima(["2026-11-03", "2026-11-01", "2026-11-02", "2026-11-02"]) == 3, "Debe funcionar desordenado y con repetidas."
assert racha_maxima(["2026-02-28", "2026-03-01"]) == 2, "Cuenta bien el cambio de mes."
assert racha_maxima([]) == 0, "Vacío da 0."`),
    F('iv-7', 'clasicos', 'Avanzado', 'ecom', 'Sesiones: escribe sesiones(eventos, minutos=30) que reciba una lista de (usuario, "AAAA-MM-DD HH:MM") y devuelva un diccionario usuario → cantidad de sesiones. Una sesión nueva empieza cuando pasan más de 30 minutos desde el evento anterior del mismo usuario.', 'Agrupa por usuario, ordena los tiempos y cuenta los saltos mayores a 30 minutos (+1 por la primera sesión).', P`from datetime import datetime
from collections import defaultdict
def sesiones(eventos, minutos=30):
    por_usuario = defaultdict(list)
    for u, t in eventos:
        por_usuario[u].append(datetime.strptime(t, "%Y-%m-%d %H:%M"))
    salida = {}
    for u, ts in por_usuario.items():
        ts.sort()
        salida[u] = 1 + sum((b - a).total_seconds() > minutos * 60 for a, b in zip(ts, ts[1:]))
    return salida`, P`ev = [("ana", "2026-12-01 10:00"), ("ana", "2026-12-01 10:20"), ("ana", "2026-12-01 11:00"),
      ("luis", "2026-12-01 09:00"), ("ana", "2026-12-01 11:10"), ("luis", "2026-12-01 09:31")]
assert sesiones(ev) == {"ana": 2, "luis": 2}, f"Debe dar {{'ana': 2, 'luis': 2}} y dio {sesiones(ev)}."
assert sesiones(ev, minutos=60) == {"ana": 1, "luis": 1}, "Con 60 minutos, cada uno tiene 1 sesión."
assert sesiones([]) == {}, "Sin eventos da {}."`),
    F('iv-8', 'clasicos', 'Intermedio', 'super', 'Escribe agrupar_por(registros, llave) que reciba una lista de diccionarios y devuelva un diccionario valor_de_llave → lista de registros, sin pandas.', 'defaultdict(list); for r in registros: grupos[r[llave]].append(r)', P`from collections import defaultdict
def agrupar_por(registros, llave):
    grupos = defaultdict(list)
    for r in registros:
        grupos[r[llave]].append(r)
    return dict(grupos)`, P`regs = [{"tienda": 1, "monto": 10}, {"tienda": 2, "monto": 5}, {"tienda": 1, "monto": 7}]
g = agrupar_por(regs, "tienda")
assert set(g) == {1, 2}, "Las llaves deben ser 1 y 2."
assert [r["monto"] for r in g[1]] == [10, 7], "La tienda 1 debe tener los montos [10, 7] en orden."
assert agrupar_por([], "x") == {}, "Vacío da {}."`)
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
