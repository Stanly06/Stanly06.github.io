# Laboratorio de SQL

Plataforma para aprender SQL desde cero hasta el nivel de una entrevista técnica de **Data Engineer senior**. Corre completa en el navegador, con SQLite compilado a WebAssembly ([sql.js](https://sql.js.org)): no necesita servidor ni instalación.

**En vivo:** https://stanly06.github.io/sql-lab/

## Qué incluye

| | |
|---|---|
| Lecciones | 47, en 8 bloques: Empieza aquí, Fundamentos, Intermedio, Análisis avanzado, Data Engineering, SQL Server en la práctica, Data Engineering senior y Entrevista técnica |
| Retos | 269, que se verifican solos (30 en T-SQL) |
| Bases de datos | 7, con cientos de miles de filas y "suciedad" realista (nulos, duplicados, formatos mezclados) |
| Ayudas | Explicación línea por línea, glosario con definiciones al pasar el mouse, equivalencias con Databricks, Snowflake y SQL Server, modo entrevista con cronómetro y guía rápida |

Cada lección sigue el mismo orden: **explicado fácil → sintaxis → qué significa cada parte → ejemplos para probar → lo mismo en otros motores → errores comunes → consejo de entrevista**.

## Bases de datos

| Base | Tablas principales | Filas (aprox.) |
|---|---|---|
| Béisbol MLB | equipos, jugadores, juegos, bateo, pitcheo | 2,430 juegos · 43,740 bateo |
| Supermercado RD | tiendas, productos, clientes, ventas, venta_detalle, inventario | 60,000 ventas · 180,000 líneas |
| E-commerce | clientes, pedidos, pedido_items, envíos, devoluciones, reseñas, cambios_pedidos (CDC), pedidos_stage (lote para MERGE) | 25,000 pedidos |
| Clínica | médicos (3 niveles), pacientes, citas, diagnósticos, facturas | 30,000 citas |
| Banco | clientes_banco, préstamos, pagos | 141,000 pagos |
| Recursos Humanos | departamentos, empleados, historial_salarios (SCD 2), asistencia | 274,000 marcajes |
| Acero | clientes, productos, órdenes, orden_detalle, lotes_produccion | 29,000 lotes |

Todos los datos son sintéticos. Se generan en el navegador con una semilla fija, así que siempre salen iguales y cada reto tiene una sola respuesta correcta.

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
sql-lab/
├── index.html              Página y orden de carga de los scripts
├── datos/                  Generadores de las 7 bases (uno por archivo)
│   └── util.js             Semilla, nombres, fechas y carga rápida por lotes
├── retos/                  Retos por base y por nivel
│   ├── acero-rrhh-banco.js
│   ├── mlb-super-ecom-clinica.js
│   ├── avanzados.js        Nulos, EXISTS, ventanas, pivot, recursivas, UPSERT, triggers…
│   ├── entrevista.js       Problemas clásicos de pruebas técnicas
│   ├── senior.js           Modelado, SCD, MERGE/CDC, planes, pruebas, lakehouse, pipelines
│   └── sqlserver.js        Retos en T-SQL: catálogo, dialecto, tablas, joins, procedimientos y permisos
├── lecciones/
│   ├── lecciones.js        Fundamentos a Data Engineering
│   ├── senior.js           Bloque senior y diseño de sistemas
│   ├── sqlserver.js        Bloque SQL Server en la práctica
│   └── glosario.js
├── motor/
│   ├── sql-wasm.js/.wasm   SQLite en WebAssembly
│   ├── tsql.js             Intérprete de T-SQL
│   ├── motor.js            Crea cada base una vez, la clona y verifica respuestas
│   └── explicar.js         Explicación línea por línea (reglas, sin IA)
├── ui/
│   ├── app.js              Interfaz: Aprender, Practicar y Libre
│   └── estilos.css
└── pruebas/
    └── probar-todo.js      Prueba automática de los 269 retos y todos los ejemplos
```

## Cómo se verifica un reto

- **Retos de consulta:** se ejecuta tu SQL y la solución sobre dos copias limpias de la base y se comparan los resultados (los decimales se redondean a 2 y el orden solo cuenta cuando el reto lo pide).
- **Retos que modifican datos** (INSERT, MERGE, SCD, índices): la solución oficial se aplica en una copia de referencia y se comparan las tablas. Los retos de MERGE ejecutan tu script **dos veces** para comprobar que es idempotente. Los de índices leen `EXPLAIN QUERY PLAN`.

Para que sea rápido con muchos datos, cada base se construye una sola vez (entre 0.1 y 0.6 segundos), se guarda en memoria como bytes y se clona en unos 2 ms cada vez que hace falta una copia limpia.

## SQL Server en el navegador

El bloque de SQL Server se escribe en **T-SQL**. Como SQL Server no corre en un navegador, `motor/tsql.js` hace de intérprete:

- Traduce a SQLite lo que cambia de nombre: TOP, GETDATE, DATEDIFF, LEN, ISNULL, IDENTITY, ALTER COLUMN y más.
- Ejecuta procedimientos con parámetros, variables, IF, THROW y TRY/CATCH, y respeta los lotes separados por GO.
- Simula logins, usuarios, roles, GRANT, DENY y REVOKE, y los hace cumplir con EXECUTE AS USER.

Límites: cubre lo que enseñan las lecciones, no todo SQL Server. No hay MERGE, funciones propias, triggers de T-SQL ni planes de ejecución de SQL Server. La comparación de textos distingue mayúsculas y SQLite no obliga a respetar el tipo ni el largo de cada columna. GETDATE() devuelve siempre 2026-12-15.

## Pruebas

```bash
npm install sql.js
node pruebas/probar-todo.js
```

La prueba resuelve cada reto con su solución, revisa que ningún resultado esperado esté vacío, que un script vacío no apruebe los retos de modificación y que todos los ejemplos de las lecciones se ejecuten.

---

Hecho por [Stanly Fernández](https://stanly06.github.io).
