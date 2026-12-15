"""Prueba todos los retos y ejemplos del Python Lab con Python normal.
Uso: node pruebas/exportar_bases.js /tmp/pylab_datos
     node pruebas/exportar_retos.js /tmp/pylab_lab.json
     LAB_DATOS=/tmp/pylab_datos python3 pruebas/probar_todo.py /tmp/pylab_lab.json"""
import json, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "motor"))
import matplotlib; matplotlib.use("Agg")
import lab

LABJ = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "/tmp/pylab_lab.json", encoding="utf-8"))
solo = sys.argv[2] if len(sys.argv) > 2 else None
fallas, t0, ids = 0, time.time(), set()
topics = {t[0] for t in LABJ["topics"]}
for r in LABJ["retos"]:
    if solo and not r["id"].startswith(solo) and r["topic"] != solo:
        continue
    if r["id"] in ids:
        fallas += 1; print("DUP", r["id"])
    ids.add(r["id"])
    if r["topic"] not in topics:
        fallas += 1; print("TEMA?", r["id"], r["topic"])
    res = json.loads(lab.verificar(r["db"], r["solucion"], json.dumps(r)))
    if not res["ok"]:
        fallas += 1; print("FAIL", r["id"], res["msg"]); continue
    vacio = json.loads(lab.verificar(r["db"], "x = 1", json.dumps(r)))
    if vacio["ok"]:
        fallas += 1; print("VACIO-PASA", r["id"])
    if "-v" in sys.argv:
        print(r["id"], res["msg"])
for k, l in LABJ["lessons"].items():
    for i, e in enumerate(l.get("ejemplos", [])):
        if solo and solo != k:
            continue
        out = json.loads(lab.ejecutar(e["db"], e["code"], "ejemplo"))
        if out["error"] and not e.get("falla"):
            fallas += 1; print("LECCION", k, i, out["error"])
for p in LABJ["path"]:
    for it in p["items"]:
        if it not in LABJ["lessons"]:
            fallas += 1; print("SIN LECCION", it)
for t in topics:
    if t not in LABJ["lessons"]:
        fallas += 1; print("TEMA SIN LECCION", t)
print(len(LABJ["retos"]), "retos", len(LABJ["lessons"]), "lecciones", fallas, "problemas", round(time.time() - t0, 1), "s")
