# Laboratorio de Python

Plataforma para aprender Python para **Data Analysis y Data Engineering**, desde cero hasta el nivel de una entrevista de Data Engineer senior. Corre completa en el navegador con [Pyodide](https://pyodide.org) (Python 3.14, pandas 3, NumPy y matplotlib): no necesita servidor ni instalación.

**En vivo:** https://stanly06.github.io/python-lab/

## Qué incluye

| | |
|---|---|
| Lecciones | 47 en 8 bloques |
| Retos | 160 que se revisan solos: comparan tu `resultado` o prueban tu función con varios casos |
| Datos | Las mismas 7 bases del SQL Lab (cientos de miles de filas), cargadas como DataFrames, y archivos de práctica (CSV, CSV "europeo", JSON, API paginada y un log) |
| Seguimiento | Progreso por bloque, por lección y por reto, con porcentaje y un tablero "Mi progreso" |
| Ayudas | Explicación línea por línea, glosario, equivalencias con SQL y PySpark, modo entrevista con cronómetro y guía rápida |

### Bloques

1. **Empieza aquí** y **Python base:** variables, textos, listas, diccionarios, condicionales, bucles, funciones, comprensiones, errores y fechas.
2. **Datos con pandas:** DataFrame, filtros, columnas, groupby, merge, limpieza y fechas.
3. **Análisis avanzado:** pivot, ventanas (shift, rolling, rank), reglas vectorizadas, gráficos y NumPy.
4. **Casos reales de análisis:** EDA, KPIs y reporte ejecutivo, cohortes y retención, RFM, Pareto/ABC y anomalías.
5. **Data Engineering con Python:** archivos, APIs y JSON anidado, calidad y cuarentena, carga incremental y UPSERT, funciones ETL, Python + SQL, logging y pruebas, rendimiento, tipado y configuración, reintentos y PySpark.
6. **Data Engineering senior, proyecto real:** pipeline Medallion, SCD tipo 2, orquestación y backfill, observabilidad.
7. **Entrevista técnica:** método de live coding, problemas clásicos y preguntas de teoría.

## Cómo se mide el aprendizaje

- **Objetivos por lección:** "Al terminar podrás…", tiempo estimado de lectura, ejemplos y retos de esa lección.
- **Comprueba que entendiste:** 2 preguntas de opción múltiple al final de cada una de las 47 lecciones, con la explicación de cada respuesta.
- **Estado de cada lección:** Nuevo, En curso o Dominado (leída + comprobación aprobada + todos sus retos resueltos).
- **Puntos:** leer = 1, aprobar la comprobación = 1, cada reto resuelto = 1. El porcentaje sale por lección, por bloque y total.
- **Métricas:** intentos por reto, % resuelto al primer intento, pistas y soluciones vistas, tiempo típico por reto, días de práctica, racha y actividad de los últimos 28 días.
- **Exportar e importar** el progreso de los dos laboratorios en un archivo, para usarlo en otra computadora o en el celular. Importar suma, nunca borra.

El progreso se guarda en el navegador (localStorage) con las mismas claves de siempre: las mejoras solo agregan campos nuevos, así que nadie pierde lo que ya había hecho.

## Estructura del código

```
python-lab/
├── index.html
├── datos/            Generadores de las 7 bases (los mismos del SQL Lab)
├── lecciones/        Lecciones por bloque y glosario
├── retos/            Retos por bloque
├── motor/
│   ├── worker.js     Corre Python en un trabajador aparte (la página no se congela)
│   ├── python.js     Puente entre la página y el trabajador; permite detener bucles infinitos
│   ├── lab.py        Ejecuta, muestra y verifica el código del estudiante
│   └── explicar.js   Explicación línea por línea (reglas, sin IA)
├── ui/               Interfaz y estilos
└── pruebas/          Prueba automática de todos los retos y ejemplos
```

## Cómo se verifica un reto

- **Retos de resultado:** tu código y la solución corren en entornos separados y se compara la variable `resultado` (tablas, números, listas o diccionarios). Los decimales se redondean a 2 y el orden de las filas solo cuenta cuando el reto lo pide.
- **Retos de función:** se llama a la función que escribiste con varios casos de prueba (`assert`), incluidos casos borde e idempotencia.

## Pruebas

```bash
npm install sql.js
node pruebas/exportar_bases.js /tmp/pylab_datos
node pruebas/exportar_retos.js /tmp/pylab_lab.json
LAB_DATOS=/tmp/pylab_datos python3 pruebas/probar_todo.py /tmp/pylab_lab.json
```

Los 160 retos y todos los ejemplos se probaron con Python normal y también dentro de Pyodide.

---

Hecho por [Stanly Fernández](https://stanly06.github.io).
