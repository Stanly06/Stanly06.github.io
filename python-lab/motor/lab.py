"""
motor/lab.py
Código Python que corre dentro del navegador (Pyodide).

- entorno(base): prepara las variables que ve el estudiante: pd, np y
  un DataFrame por cada tabla de la base (ventas, clientes, ...).
- ejecutar(...): corre el código del estudiante y devuelve lo que imprimió,
  el valor de la última línea (tabla, número, texto) y los gráficos.
- verificar(...): corre el código del estudiante y la solución en entornos
  separados y compara la variable `resultado`, o ejecuta las pruebas del reto.
"""
import ast
import os
os.environ.setdefault("MPLBACKEND", "Agg")   # gráficos como imagen (sin ventana)
import base64
import contextlib
import io
import json
import math
import sqlite3
import traceback
import warnings

import numpy as np
import pandas as pd

pd.set_option("display.width", 120)
warnings.filterwarnings("ignore", category=DeprecationWarning)   # avisos internos que no ayudan al estudiante
DATOS = os.environ.get("LAB_DATOS", "/datos")
_CACHE = {}
_LIBRE = {}


# ------------------------------------------------------------------ datos
def _tablas(base):
    """Lee cada tabla de la base SQLite una sola vez y la guarda en memoria."""
    if base not in _CACHE:
        con = sqlite3.connect(f"{DATOS}/{base}.db")
        nombres = [r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")]
        _CACHE[base] = {n: pd.read_sql(f'SELECT * FROM "{n}"', con) for n in nombres}
        con.close()
        _preparar_archivos(base)
    return _CACHE[base]


def _preparar_archivos(base):
    """Crea archivos de ejemplo (CSV, JSON, logs) para practicar lectura y escritura."""
    carpeta = f"{DATOS}/archivos"
    os.makedirs(carpeta, exist_ok=True)
    t = _CACHE[base]
    if base == "super":
        v = t["ventas"]
        v[v["fecha"].str.startswith("2026-11")].to_csv(f"{carpeta}/ventas_2026-11.csv", index=False)
        v[v["fecha"].str.startswith("2026-10")].to_csv(f"{carpeta}/ventas_2026-10.csv", index=False)
        # Un archivo "europeo": separador ; y decimales con coma
        p = t["productos"].head(40).copy()
        p["precio"] = p["precio"].map(lambda x: f"{x:.2f}".replace(".", ","))
        p.to_csv(f"{carpeta}/productos_proveedor.csv", sep=";", index=False)
    if base == "ecom":
        c = t["clientes"].head(300)
        with open(f"{carpeta}/clientes.json", "w", encoding="utf-8") as f:
            json.dump(c.to_dict(orient="records"), f, ensure_ascii=False)
        # Respuesta de una "API" paginada con JSON anidado
        ped = t["pedidos"].head(120)
        items = t["pedido_items"]
        paginas = []
        for i in range(0, len(ped), 40):
            datos = []
            for _, r in ped.iloc[i:i + 40].iterrows():
                it = items[items["pedido_id"] == r["id"]]
                datos.append({"id": int(r["id"]), "fecha": r["fecha"], "estado": r["estado"],
                              "cliente": {"id": int(r["cliente_id"]), "canal": r["canal"]},
                              "items": [{"producto_id": int(x.producto_id), "cantidad": int(x.cantidad), "precio": float(x.precio_unitario)} for x in it.itertuples()]})
            paginas.append({"pagina": i // 40 + 1, "total_paginas": math.ceil(len(ped) / 40), "datos": datos})
        for p in paginas:
            with open(f"{carpeta}/api_pedidos_p{p['pagina']}.json", "w", encoding="utf-8") as f:
                json.dump(p, f, ensure_ascii=False)
        # Un log de un pipeline
        with open(f"{carpeta}/pipeline.log", "w", encoding="utf-8") as f:
            f.write("2026-12-01 06:00:01 INFO inicio carga pedidos\n2026-12-01 06:00:05 INFO leidas 225 filas\n"
                    "2026-12-01 06:00:06 WARNING 25 filas duplicadas\n2026-12-01 06:00:07 ERROR timeout api clientes\n"
                    "2026-12-01 06:00:37 INFO reintento 1 ok\n2026-12-01 06:00:40 INFO fin carga pedidos\n"
                    "2026-12-02 06:00:02 INFO inicio carga pedidos\n2026-12-02 06:00:09 ERROR columna estado vacia\n")


def entorno(base):
    """Variables disponibles para el estudiante: pd, np y una copia de cada tabla."""
    ns = {"pd": pd, "np": np, "sqlite3": sqlite3, "json": json, "math": math,
          "BASE": f"{DATOS}/{base}.db", "ARCHIVOS": f"{DATOS}/archivos", "__name__": "__main__"}
    for nombre, df in _tablas(base).items():
        ns[nombre] = df.copy()
    return ns


# --------------------------------------------------------------- ejecutar
def _correr(codigo, ns):
    """Ejecuta el código; si la última línea es una expresión, devuelve su valor (como en Jupyter)."""
    arbol = ast.parse(codigo, mode="exec")
    ultimo = None
    if arbol.body and isinstance(arbol.body[-1], ast.Expr):
        ultimo = ast.Expression(arbol.body.pop().value)
    exec(compile(arbol, "<tu código>", "exec"), ns)
    if ultimo is not None:
        return eval(compile(ultimo, "<tu código>", "eval"), ns)
    return None


def _celda(v):
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return None
    if isinstance(v, (np.bool_, bool)):
        return bool(v)
    if isinstance(v, (np.integer, int)):
        return int(v)
    if isinstance(v, (np.floating, float)):
        return round(float(v), 4)
    if v is pd.NaT:
        return None
    return str(v)


def _mostrar(valor):
    """Convierte el valor de la última línea en algo que la página sepa dibujar."""
    if valor is None:
        return None
    if isinstance(valor, pd.Series):
        valor = valor.to_frame(name=valor.name if valor.name is not None else "valor")
    if isinstance(valor, pd.DataFrame):
        df = valor
        # El índice se muestra solo si tiene nombre (por ejemplo, después de un groupby)
        if isinstance(df.index, pd.MultiIndex) or df.index.name is not None:
            df = df.reset_index()
        cols = [" / ".join(map(str, c)) if isinstance(c, tuple) else str(c) for c in df.columns]
        filas = [[_celda(x) for x in fila] for fila in df.head(300).itertuples(index=False)]
        return {"tipo": "tabla", "columnas": cols, "filas": filas, "total": int(len(df)), "forma": list(valor.shape)}
    return {"tipo": "texto", "texto": repr(valor) if not isinstance(valor, str) else repr(valor)}


def _figuras():
    try:
        import matplotlib.pyplot as plt
    except Exception:
        return []
    salida = []
    for n in plt.get_fignums():
        buf = io.BytesIO()
        plt.figure(n).savefig(buf, format="png", dpi=110, bbox_inches="tight")
        salida.append(base64.b64encode(buf.getvalue()).decode())
    plt.close("all")
    return salida


def _error_amigable(e):
    nombre = type(e).__name__
    msg = str(e)
    pistas = {
        "NameError": "Usaste un nombre que no existe. Revisa que la variable esté creada antes y que esté bien escrita (mayúsculas cuentan).",
        "KeyError": "Esa columna o llave no existe. Revisa el nombre exacto con df.columns o dict.keys().",
        "SyntaxError": "Hay un error de escritura: revisa paréntesis, comillas, dos puntos (:) al final de if/for/def y la sangría.",
        "IndentationError": "La sangría (los espacios al inicio de la línea) no cuadra. Dentro de if, for o def usa 4 espacios.",
        "TypeError": "Estás mezclando tipos que no combinan (por ejemplo, texto + número) o llamando una función con argumentos equivocados.",
        "AttributeError": "Ese objeto no tiene ese método o atributo. Revisa el tipo con type(x) y la ortografía.",
        "ValueError": "El tipo está bien pero el valor no sirve (por ejemplo, convertir 'abc' a número).",
        "ZeroDivisionError": "Estás dividiendo entre cero.",
        "IndexError": "Pediste una posición que no existe en la lista.",
        "FileNotFoundError": "Ese archivo no existe. Los archivos de práctica están en la carpeta ARCHIVOS.",
        "MergeError": "El merge no pudo unir las tablas: revisa las columnas de on=.",
    }
    return {"nombre": nombre, "mensaje": msg, "pista": pistas.get(nombre, "")}


def ejecutar(base, codigo, modo="libre"):
    """Corre código en un entorno que se conserva entre ejecuciones (como un cuaderno)."""
    if modo == "libre":
        if base not in _LIBRE:
            _LIBRE[base] = entorno(base)
        ns = _LIBRE[base]
    else:                                   # retos y ejemplos: siempre un entorno limpio
        ns = entorno(base)
    out = io.StringIO()
    res = {"stdout": "", "valor": None, "figuras": [], "error": None}
    try:
        with contextlib.redirect_stdout(out):
            valor = _correr(codigo, ns)
        res["valor"] = _mostrar(valor)
    except Exception as e:  # noqa: BLE001 - mostramos cualquier error al estudiante
        res["error"] = _error_amigable(e)
        tb = traceback.extract_tb(e.__traceback__)
        lineas = [f.lineno for f in tb if f.filename == "<tu código>"]
        if isinstance(e, SyntaxError):
            lineas = [e.lineno]
        res["error"]["linea"] = lineas[-1] if lineas else None
    res["stdout"] = out.getvalue()[-20000:]
    res["figuras"] = _figuras()
    return json.dumps(res, ensure_ascii=False)


def reiniciar(base):
    _LIBRE.pop(base, None)


# --------------------------------------------------------------- verificar
def _norm(v):
    """Lleva cualquier valor a una forma comparable: números redondeados a 2 decimales."""
    if isinstance(v, (pd.Series, pd.DataFrame)):
        return v
    if isinstance(v, (bool, np.bool_)):
        return bool(v)
    if isinstance(v, (int, float, np.integer, np.floating)):
        f = float(v)
        return None if math.isnan(f) else round(f, 2)
    if isinstance(v, dict):
        return {str(k): _norm(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [_norm(x) for x in v]
    if isinstance(v, set):
        return sorted(_norm(x) for x in v)
    if v is None or v is pd.NaT:
        return None
    return str(v)


def _tabla_texto(df):
    if isinstance(df, pd.Series):
        df = df.to_frame()
    # El índice cuenta como columna solo si tiene nombre (por ejemplo, después de un groupby)
    if isinstance(df.index, pd.MultiIndex) or df.index.name is not None:
        df = df.reset_index()
    else:
        df = df.reset_index(drop=True)
    filas = []
    for fila in df.itertuples(index=False):
        filas.append(tuple("NULL" if (x is None or (isinstance(x, float) and math.isnan(x)) or x is pd.NaT) else
                           str(round(float(x), 2)) if isinstance(x, (float, np.floating, int, np.integer)) and not isinstance(x, (bool, np.bool_)) else str(x)
                           for x in fila))
    return df.shape, filas


def comparar(tuyo, esperado, ordenado=False):
    """Devuelve (True, '') si coinciden, o (False, explicación)."""
    if isinstance(esperado, (pd.DataFrame, pd.Series)):
        if not isinstance(tuyo, (pd.DataFrame, pd.Series)):
            return False, f"Se esperaba una tabla (DataFrame o Series) y tu resultado es {type(tuyo).__name__}."
        (fa, a), (fb, b) = _tabla_texto(tuyo), _tabla_texto(esperado)
        if fa[1] != fb[1]:
            return False, f"Tu tabla tiene {fa[1]} columna(s) y se esperaban {fb[1]} (contando el índice si tiene nombre). Revisa qué columnas pide el enunciado."
        if fa[0] != fb[0]:
            return False, f"Tu tabla tiene {fa[0]:,} fila(s) y se esperaban {fb[0]:,}. Revisa los filtros, los merge y los duplicados."
        if not ordenado:
            a, b = sorted(a), sorted(b)
        if a != b:
            return False, "La forma coincide, pero los valores no. Revisa los cálculos, el redondeo" + (" y el orden." if ordenado else ".")
        return True, ""
    x, y = _norm(tuyo), _norm(esperado)
    if isinstance(y, list) and isinstance(x, list) and not ordenado:
        try:
            x, y = sorted(x, key=str), sorted(y, key=str)
        except TypeError:
            pass
    if x != y:
        corto = repr(tuyo)
        return False, f"Tu resultado es {corto[:120]}{'…' if len(corto) > 120 else ''}, pero no es el esperado. Revisa el cálculo y el tipo de dato."
    return True, ""


def verificar(base, codigo, reto_json):
    """Corre tu código y la solución por separado y compara."""
    reto = json.loads(reto_json)
    ns = entorno(base)
    ns["__codigo__"] = codigo          # las pruebas pueden revisar el texto (por ejemplo, que use chunksize)
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(codigo, "<tu código>", "exec"), ns)
    except Exception as e:  # noqa: BLE001
        err = _error_amigable(e)
        return json.dumps({"ok": False, "msg": f"Tu código dio error: {err['nombre']}: {err['mensaje']}. {err['pista']}"}, ensure_ascii=False)
    finally:
        _figuras()
    if reto.get("pruebas"):
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                exec(compile(reto["pruebas"], "<pruebas>", "exec"), ns)
        except AssertionError as e:
            return json.dumps({"ok": False, "msg": str(e) or "Una de las pruebas falló."}, ensure_ascii=False)
        except Exception as e:  # noqa: BLE001
            return json.dumps({"ok": False, "msg": f"Las pruebas no pudieron correr: {type(e).__name__}: {e}"}, ensure_ascii=False)
        if not reto.get("solucion_compara", True):
            return json.dumps({"ok": True, "msg": reto.get("ok") or "Todas las pruebas pasaron."}, ensure_ascii=False)
    if "resultado" not in ns:
        return json.dumps({"ok": False, "msg": "No encontré la variable resultado. Guarda tu respuesta así: resultado = ..."}, ensure_ascii=False)
    ref = entorno(base)
    with contextlib.redirect_stdout(io.StringIO()):
        exec(compile(reto["solucion"], "<solución>", "exec"), ref)
    _figuras()
    bien, msg = comparar(ns["resultado"], ref["resultado"], reto.get("ordenado", False))
    if bien:
        r = ns["resultado"]
        cuanto = f" ({len(r):,} fila(s))" if isinstance(r, (pd.DataFrame, pd.Series)) else ""
        return json.dumps({"ok": True, "msg": (reto.get("ok") or "Correcto. Tu resultado coincide con el esperado") + cuanto + "."}, ensure_ascii=False)
    return json.dumps({"ok": False, "msg": msg}, ensure_ascii=False)


def describir(base):
    """Lista de tablas con columnas y tipos, para el panel de datos."""
    t = _tablas(base)
    return json.dumps([{"nombre": n, "filas": int(len(df)), "columnas": [[c, str(df[c].dtype)] for c in df.columns]} for n, df in t.items()], ensure_ascii=False)


def archivos():
    c = f"{DATOS}/archivos"
    return json.dumps(sorted(os.listdir(c)) if os.path.isdir(c) else [])
