/* ============================================================
   lecciones/1-python-base.js
   Crea el objeto LAB y agrega el bloque "Empieza aquí" y
   "Python base": variables, textos, listas, diccionarios,
   condicionales, bucles, funciones, comprensiones, errores y fechas.
   Cada lección: explicado fácil → sintaxis → partes → ejemplos →
   errores comunes → consejo de entrevista.
   ============================================================ */
(function (root) {
  'use strict';
  const P = String.raw;   // permite escribir código Python con \n sin que JavaScript lo cambie
  const LAB = root.LAB = root.LAB || { topics: [], lessons: {}, path: [], retos: [], blocks: [] };
  LAB.order = ['super', 'mlb', 'ecom', 'clinica', 'banco', 'rrhh', 'acero'];
  LAB.blocks.push([0, 'Empieza aquí'], [1, 'Python base']);
  LAB.topics.push(
    ['var', 'Variables y tipos', 'int, float, str, bool y conversiones', 1],
    ['texto', 'Textos y f-strings', 'Métodos de texto y formato', 1],
    ['listas', 'Listas y tuplas', 'Guardar varios valores en orden', 1],
    ['dict', 'Diccionarios y conjuntos', 'Pares llave-valor y valores únicos', 1],
    ['cond', 'Condicionales', 'if, elif, else', 1],
    ['bucles', 'Bucles', 'for, while, range y enumerate', 1],
    ['func', 'Funciones', 'def, parámetros y return', 1],
    ['compr', 'Comprensiones', 'Listas y diccionarios en una línea', 1],
    ['errores', 'Errores y excepciones', 'try, except y raise', 1],
    ['fechas', 'Fechas con datetime', 'date, datetime y timedelta', 1]
  );
  const L = LAB.lessons;

  L.intro = {
    titulo: '¿Qué es Python y cómo se usa en datos?',
    facil: [
      '<b>Python</b> es un lenguaje de programación que se lee casi como inglés. En datos lo usan los analistas para limpiar y analizar, y los data engineers para construir <b>pipelines</b> que mueven datos de un lugar a otro.',
      'Aquí no necesitas instalar nada: Python corre dentro de tu navegador. Escribes código en el editor y presionas <b>Ejecutar</b> (o Ctrl + Enter).',
      'Ya tienes cargadas 7 bases de datos de ejemplo. Cada tabla está lista como un <b>DataFrame</b> de pandas con el mismo nombre: <code>ventas</code>, <code>clientes</code>, <code>productos</code>... Mira el panel <b>Datos</b> para ver cuáles hay.',
      'Si la <b>última línea</b> de tu código es un valor (una variable, una tabla, un cálculo), se muestra solo, como en un cuaderno de Jupyter. Para mostrar otras cosas usa <code>print()</code>.'
    ],
    sintaxis: P`# Esto es un comentario: Python lo ignora
nombre = "Stanly"            # una variable guarda un valor
print("Hola,", nombre)       # print muestra algo en pantalla

len(ventas)                  # la última línea se muestra sola`,
    partes: [['#', 'Comentario: notas para personas.'], ['=', 'Guarda un valor en una variable (no es "igual" de matemáticas).'], ['print()', 'Muestra en la salida lo que le pases.'], ['len()', 'Cuenta elementos: letras de un texto, valores de una lista o filas de una tabla.']],
    ejemplos: [
      { t: 'Tu primer programa', db: 'super', code: P`print("¡Hola, datos!")
total_ventas = len(ventas)
print("Ventas registradas:", total_ventas)` },
      { t: 'Mira las primeras filas de una tabla', db: 'super', code: P`ventas.head()` }
    ],
    errores: [['Escribir Print("hola") con mayúscula.', 'Python distingue mayúsculas y minúsculas: es print.'], ['Olvidar las comillas en un texto: print(hola).', 'Sin comillas, Python busca una variable llamada hola. Los textos van entre comillas.']],
    tip: 'En los retos guarda tu respuesta en una variable llamada <b>resultado</b>. El laboratorio compara tu resultado con el esperado.'
  };

  L.var = {
    titulo: 'Variables y tipos de datos',
    facil: [
      'Una <b>variable</b> es una cajita con nombre donde guardas un valor. Si escribes <code>precio = 245</code>, la cajita "precio" guarda el número 245.',
      'Cada valor tiene un <b>tipo</b>: <b>int</b> (entero: 5), <b>float</b> (decimal: 5.75), <b>str</b> (texto: "Santiago") y <b>bool</b> (verdadero o falso: True / False). <code>None</code> significa "no hay valor".',
      'Puedes <b>convertir</b> entre tipos: <code>int("12")</code> convierte el texto "12" en el número 12. Esto es muy común porque los archivos casi siempre traen todo como texto.'
    ],
    sintaxis: P`precio = 245              # int
itbis = 0.18              # float
tienda = "Santiago"       # str
abierta = True            # bool

total = precio * (1 + itbis)
type(total)               # <class 'float'>
float("1250.75")          # texto → número
str(2026)                 # número → texto`,
    partes: [['+ - * /', 'Suma, resta, multiplicación y división (/ siempre da decimal).'], ['//', 'División entera: 7 // 2 = 3.'], ['%', 'Residuo: 7 % 2 = 1 (sirve para saber si un número es par).'], ['**', 'Potencia: 2 ** 3 = 8.'], ['round(x, 2)', 'Redondea a 2 decimales.'], ['type(x)', 'Dice el tipo de un valor.']],
    ejemplos: [
      { t: 'Calcular un precio con ITBIS', db: 'super', code: P`precio = 245
itbis = 0.18
total = round(precio * (1 + itbis), 2)
print("Total a pagar:", total)
type(total)` },
      { t: 'Convertir texto a número', db: 'super', code: P`texto = "1,250.75"
numero = float(texto.replace(",", ""))
numero * 2` }
    ],
    errores: [['Sumar texto con número: "Total: " + 500.', 'Convierte primero: "Total: " + str(500), o usa un f-string.'], ['Comparar decimales con == : 0.1 + 0.2 == 0.3 da False.', 'Redondea antes de comparar: round(0.1 + 0.2, 2) == 0.3.']],
    tip: 'Usa nombres claros en minúsculas con guion bajo: total_ventas, no tv ni TotalVentas. A esto se le llama snake_case y es el estilo oficial de Python (PEP 8).'
  };

  L.texto = {
    titulo: 'Textos y f-strings',
    facil: [
      'Un texto (<b>str</b>) es una cadena de letras. Python trae muchos <b>métodos</b> (acciones) para trabajarlo: pasarlo a minúsculas, quitar espacios, separar por un símbolo...',
      'Un <b>f-string</b> es un texto con huecos: pones una f antes de las comillas y escribes variables entre llaves: <code>f"Hola, {nombre}"</code>. Es la forma moderna de armar mensajes.',
      'Los textos se pueden recorrer como una fila de letras: <code>texto[0]</code> es la primera letra y <code>texto[-1]</code> la última.'
    ],
    sintaxis: P`correo = "  ANA.PEREZ@Correo.COM "
correo.strip()          # quita espacios de los extremos
correo.lower()          # minúsculas
correo.strip().lower().split("@")   # ['ana.perez', 'correo.com']
"Santiago".startswith("San")        # True
"arroz selecto".title()             # 'Arroz Selecto'
f"Total: {1234.5:,.2f}"             # 'Total: 1,234.50'`,
    partes: [['strip()', 'Quita espacios al inicio y al final.'], ['lower() / upper()', 'Minúsculas / mayúsculas.'], ['replace(a, b)', 'Cambia a por b.'], ['split(sep)', 'Corta el texto en una lista usando el separador.'], ['"sep".join(lista)', 'Lo contrario de split: une una lista con un separador.'], ['texto[a:b]', 'Rebanada (slice): desde la posición a hasta antes de b.'], ['{x:,.2f}', 'Formato: separador de miles y 2 decimales.']],
    ejemplos: [
      { t: 'Limpiar un correo sucio', db: 'ecom', code: P`correo = "  ANA.PEREZ@Correo.COM "
limpio = correo.strip().lower()
usuario, dominio = limpio.split("@")
print(usuario, "|", dominio)` },
      { t: 'Un mensaje con f-string', db: 'super', code: P`tienda = tiendas.loc[0, "nombre"]
ventas_tienda = len(ventas[ventas["tienda_id"] == 1])
f"{tienda} tiene {ventas_tienda:,} ventas"` }
    ],
    errores: [['Creer que lower() cambia la variable.', 'Los textos no se modifican: lower() devuelve uno nuevo. Guárdalo: correo = correo.lower().'], ['Olvidar la f del f-string: "Hola {nombre}".', 'Sin la f, las llaves se imprimen tal cual.']],
    tip: 'Normalizar textos (strip + lower) antes de comparar es de las tareas más comunes de limpieza de datos. Lo vas a usar en casi todos los pipelines.'
  };

  L.listas = {
    titulo: 'Listas y tuplas',
    facil: [
      'Una <b>lista</b> es una fila de valores en orden, entre corchetes: <code>[245, 95, 310]</code>. Puedes agregar, quitar y cambiar elementos.',
      'Las posiciones empiezan en <b>0</b>: el primer elemento es <code>lista[0]</code>. Con números negativos cuentas desde el final: <code>lista[-1]</code> es el último.',
      'Una <b>tupla</b> es como una lista pero entre paréntesis y no se puede cambiar: <code>(18.47, -69.9)</code>. Sirve para datos que van juntos, como unas coordenadas.'
    ],
    sintaxis: P`precios = [245, 95, 310, 210]
precios.append(55)        # agrega al final
precios[0]                # 245 (el primero)
precios[-1]               # 55 (el último)
precios[1:3]              # [95, 310]
len(precios), sum(precios), max(precios), min(precios)
sorted(precios, reverse=True)   # nueva lista ordenada de mayor a menor
95 in precios             # True`,
    partes: [['append(x)', 'Agrega x al final.'], ['sorted(lista)', 'Devuelve una copia ordenada; lista.sort() ordena la misma lista.'], ['in', 'Pregunta si un valor está en la lista.'], ['lista[a:b]', 'Rebanada de la posición a hasta antes de b.'], ['list(set(lista))', 'Truco para quitar repetidos (pierde el orden).'], ['.tolist()', 'Convierte una columna de pandas en lista.']],
    ejemplos: [
      { t: 'Ciudades de las tiendas, sin repetir', db: 'super', code: P`ciudades = tiendas["ciudad"].tolist()
print(len(ciudades), "tiendas")
sorted(set(ciudades))` },
      { t: 'Los 3 productos más caros con sorted', db: 'super', code: P`pares = list(zip(productos["nombre"], productos["precio"]))
pares_ordenados = sorted(pares, key=lambda par: par[1], reverse=True)
pares_ordenados[:3]` }
    ],
    errores: [['Pedir lista[5] en una lista de 5 elementos.', 'Las posiciones van de 0 a 4: da IndexError.'], ['Hacer copia = lista y modificar la copia.', 'Las dos variables apuntan a la misma lista. Usa copia = lista.copy().']],
    tip: 'zip() junta dos listas en pares y sorted(..., key=...) ordena por lo que tú digas. Es una combinación muy común en entrevistas de Python puro.'
  };

  L.dict = {
    titulo: 'Diccionarios y conjuntos',
    facil: [
      'Un <b>diccionario</b> guarda pares <b>llave: valor</b>, como una agenda: buscas por el nombre (la llave) y obtienes el teléfono (el valor). Se escribe con llaves: <code>{"Santiago": 6, "La Vega": 2}</code>.',
      'Buscar por llave es instantáneo, aunque el diccionario tenga un millón de datos. Por eso se usa para "traducir" ids a nombres.',
      'Un <b>conjunto</b> (set) es una bolsa de valores únicos y sin orden: <code>{"Efectivo", "Tarjeta"}</code>. Sirve para quitar repetidos y para comparar grupos (qué hay en uno y no en otro).',
      'El JSON que devuelven las APIs se convierte en Python justamente en diccionarios y listas.'
    ],
    sintaxis: P`stock = {"arroz": 120, "aceite": 45}
stock["arroz"]                 # 120
stock["azucar"] = 80           # agrega o cambia
stock.get("sal", 0)            # 0 si no existe (sin error)
for producto, cantidad in stock.items():
    print(producto, cantidad)

a = {1, 2, 3}; b = {2, 3, 4}
a & b      # {2, 3} los que están en los dos
a - b      # {1}    los que están en a pero no en b`,
    partes: [['d[llave]', 'Lee el valor; da KeyError si la llave no existe.'], ['d.get(llave, defecto)', 'Lee sin error: devuelve el defecto si no existe.'], ['d.items()', 'Pares (llave, valor) para recorrer con for.'], ['dict(zip(a, b))', 'Crea un diccionario a partir de dos listas.'], ['set(lista)', 'Valores únicos.'], ['& | -', 'Intersección, unión y diferencia de conjuntos.']],
    ejemplos: [
      { t: 'Contar tiendas por ciudad con un diccionario', db: 'super', code: P`conteo = {}
for ciudad in tiendas["ciudad"]:
    conteo[ciudad] = conteo.get(ciudad, 0) + 1
conteo` },
      { t: 'Traducir ids a nombres', db: 'super', code: P`nombre_categoria = dict(zip(categorias["id"], categorias["nombre"]))
print(nombre_categoria)
nombre_categoria[3]` }
    ],
    errores: [['Usar una lista como llave de un diccionario.', 'Las llaves deben ser inmutables: texto, número o tupla.'], ['Crear un conjunto vacío con {}.', '{} es un diccionario vacío. El conjunto vacío es set().']],
    tip: 'Si te piden "encontrar duplicados" o "lo que está en A y no en B" en Python puro, piensa en set. Si te piden "contar", piensa en diccionario (o collections.Counter).'
  };

  L.cond = {
    titulo: 'Condicionales: if, elif y else',
    facil: [
      'Un <b>if</b> toma decisiones: "si pasa esto, haz aquello". Si no se cumple, puedes probar otra condición con <b>elif</b> y, al final, un <b>else</b> para "en cualquier otro caso".',
      'Lo que va dentro del if se escribe con <b>sangría</b> (4 espacios). En Python la sangría no es decoración: dice qué líneas pertenecen al if.',
      'Las condiciones usan <code>== != &lt; &gt; &lt;= &gt;=</code> y se combinan con <b>and</b>, <b>or</b> y <b>not</b>.'
    ],
    sintaxis: P`asistencia = 38500
if asistencia >= 40000:
    clase = "Lleno"
elif asistencia >= 25000:
    clase = "Buena"
else:
    clase = "Baja"

# En una sola línea (operador ternario)
estado = "Par" if asistencia % 2 == 0 else "Impar"`,
    partes: [['==', 'Compara si son iguales (= solo asigna).'], ['and / or / not', 'Y, o, negación.'], ['elif', '"Si no, y si..." Se revisan en orden y solo entra en el primero que se cumple.'], ['x if cond else y', 'If corto para asignar un valor.'], ['in', '"está dentro de": if metodo in ("Tarjeta", "Transferencia").']],
    ejemplos: [
      { t: 'Clasificar un juego por asistencia', db: 'mlb', code: P`asistencia = int(juegos.loc[0, "asistencia"])
if asistencia >= 40000:
    clase = "Lleno"
elif asistencia >= 25000:
    clase = "Buena"
else:
    clase = "Baja"
f"El juego 1 tuvo {asistencia:,} personas: {clase}"` }
    ],
    errores: [['Escribir if x = 5:', 'Para comparar se usa ==.'], ['Olvidar los dos puntos (:) al final del if.', 'Da SyntaxError. if, elif, else, for, while y def terminan en :.'], ['Poner las condiciones en mal orden (>= 25000 antes que >= 40000).', 'El primer elif que se cumple gana: ve de la más estricta a la más amplia.']],
    tip: 'En pandas no se usa if fila por fila: se usa np.where o np.select, que son mucho más rápidos. Lo verás en el bloque de análisis.'
  };

  L.bucles = {
    titulo: 'Bucles: for y while',
    facil: [
      'Un <b>for</b> repite algo para cada elemento de una lista, un texto o una columna: "para cada venta, suma su monto".',
      'Un <b>while</b> repite mientras una condición sea verdadera: "mientras el ahorro no llegue a 10,000, suma otro mes". Cuidado: si la condición nunca cambia, el bucle no termina.',
      '<code>range(5)</code> genera 0, 1, 2, 3, 4. <code>enumerate(lista)</code> te da la posición y el valor al mismo tiempo. <b>break</b> sale del bucle y <b>continue</b> salta a la siguiente vuelta.'
    ],
    sintaxis: P`total = 0
for precio in [245, 95, 310]:
    total += precio            # total = total + precio

for i, ciudad in enumerate(["Santiago", "Moca"], start=1):
    print(i, ciudad)

meses = 0
ahorro = 1000
while ahorro < 2000:
    ahorro *= 1.02             # crece 2% al mes
    meses += 1`,
    partes: [['for x in lista', 'Recorre cada elemento.'], ['range(a, b)', 'Números desde a hasta antes de b.'], ['enumerate()', 'Posición + valor.'], ['+=', 'Suma y guarda: x += 1 es x = x + 1.'], ['break / continue', 'Salir del bucle / saltar a la siguiente vuelta.']],
    ejemplos: [
      { t: 'Sumar la asistencia de los 10 primeros juegos', db: 'mlb', code: P`total = 0
for asistencia in juegos["asistencia"].head(10):
    total += asistencia
print("Total:", total)` },
      { t: 'Interés compuesto con while', db: 'banco', code: P`ahorro, meses = 1000, 0
while ahorro < 2000:
    ahorro *= 1.02
    meses += 1
print(f"Se duplica en {meses} meses: {ahorro:,.2f}")` }
    ],
    errores: [['Recorrer un DataFrame con for para sumar o filtrar.', 'Funciona, pero es lento. En pandas usa operaciones de columna: df["monto"].sum().'], ['Un while sin cambiar la condición dentro.', 'El bucle nunca termina. Asegúrate de que algo cambie en cada vuelta.']],
    tip: 'Saber recorrer con for es base, pero en entrevistas de datos te evalúan que sepas evitarlo con operaciones vectorizadas (pandas / NumPy).'
  };

  L.func = {
    titulo: 'Funciones: def y return',
    facil: [
      'Una <b>función</b> es una receta con nombre: le das ingredientes (los <b>parámetros</b>), hace su trabajo y te devuelve un resultado con <b>return</b>.',
      'Sirven para no repetir código. Si limpias correos en 10 lugares, escribes <code>limpiar_email()</code> una vez y la llamas 10 veces. Si hay un error, lo corriges en un solo sitio.',
      'Un parámetro puede tener un valor <b>por defecto</b>: <code>def itbis(monto, tasa=0.18)</code>. Si no pasas la tasa, usa 0.18.',
      'Una <b>lambda</b> es una función de una sola línea sin nombre, útil para cosas cortas: <code>lambda x: x * 2</code>.'
    ],
    sintaxis: P`def con_itbis(monto, tasa=0.18):
    """Devuelve el monto con impuesto, redondeado a 2 decimales."""
    return round(monto * (1 + tasa), 2)

con_itbis(100)          # 118.0
con_itbis(100, 0.16)    # 116.0
doble = lambda x: x * 2`,
    partes: [['def nombre(parámetros):', 'Define la función.'], ['return', 'Devuelve el resultado y termina la función. Sin return devuelve None.'], ['"""docstring"""', 'Explica qué hace la función. Es buena práctica.'], ['parámetro=valor', 'Valor por defecto.'], ['lambda', 'Función corta en una línea.']],
    ejemplos: [
      { t: 'Una función de limpieza reutilizable', db: 'ecom', code: P`def limpiar_email(texto):
    """Minúsculas y sin espacios. Si viene vacío, devuelve None."""
    if texto is None:
        return None
    return texto.strip().lower()

print(limpiar_email("  ANA@CORREO.COM "))
clientes["email"].head().apply(limpiar_email)` }
    ],
    errores: [['Usar print en lugar de return.', 'print solo muestra; return devuelve el valor para usarlo después.'], ['Modificar una variable de afuera dentro de la función.', 'Mejor recibe lo que necesitas como parámetro y devuelve el resultado. Las funciones "puras" son más fáciles de probar.']],
    tip: 'En los pipelines cada paso (extraer, transformar, cargar) es una función pequeña con un solo trabajo. Así se puede probar cada una por separado.'
  };

  L.compr = {
    titulo: 'Comprensiones: listas y diccionarios en una línea',
    facil: [
      'Una <b>comprensión</b> crea una lista nueva a partir de otra en una sola línea: "dame el precio con ITBIS de cada producto". Es como un for comprimido.',
      'Se lee así: <code>[qué_quiero for elemento in lista if condición]</code>. El if es opcional y sirve para filtrar.',
      'También existen para diccionarios: <code>{llave: valor for ...}</code> y para conjuntos.'
    ],
    sintaxis: P`precios = [245, 95, 310, 210]
con_itbis = [round(p * 1.18, 2) for p in precios]
caros = [p for p in precios if p > 200]
cuadrados = {n: n ** 2 for n in range(1, 4)}   # {1: 1, 2: 4, 3: 9}`,
    partes: [['[expr for x in lista]', 'Transforma cada elemento.'], ['[x for x in lista if cond]', 'Filtra.'], ['{k: v for ...}', 'Comprensión de diccionario.'], ['(x for x in lista)', 'Con paréntesis es un generador: produce los valores uno a uno sin guardarlos todos en memoria.']],
    ejemplos: [
      { t: 'Nombres de bebidas en mayúsculas', db: 'super', code: P`bebidas = [nombre.upper()
           for nombre, cat in zip(productos["nombre"], productos["categoria_id"])
           if cat == 2]
bebidas[:5]` },
      { t: 'Diccionario id → equipo de la Liga Nacional', db: 'mlb', code: P`{i: n for i, n, liga in zip(equipos["id"], equipos["nombre"], equipos["liga"]) if liga == "Nacional"}` }
    ],
    errores: [['Meter lógica larga dentro de una comprensión.', 'Si no cabe en una línea clara, usa un for normal o una función.']],
    tip: 'Las comprensiones son "pythónicas": un entrevistador las espera en lugar de un for con append.'
  };

  L.errores = {
    titulo: 'Errores y excepciones: try y except',
    facil: [
      'Cuando algo sale mal, Python lanza una <b>excepción</b> (un error con nombre: ValueError, KeyError...). Si nadie la atiende, el programa se detiene.',
      'Con <b>try / except</b> dices: "intenta esto, y si falla con este error, haz esto otro". Es clave en datos: un archivo puede traer un valor raro y no quieres que todo el pipeline se caiga por una fila.',
      'Con <b>raise</b> lanzas tu propio error cuando algo no debería pasar: "si el archivo viene vacío, detente y avisa".'
    ],
    sintaxis: P`def a_numero(texto):
    try:
        return float(texto)
    except (ValueError, TypeError):
        return None          # no se pudo convertir
    finally:
        pass                 # (opcional) se ejecuta siempre

if len(ventas) == 0:
    raise ValueError("El archivo de ventas vino vacío")`,
    partes: [['try', 'Código que podría fallar.'], ['except TipoDeError', 'Qué hacer si falla con ese error. Sé específico.'], ['else', '(Opcional) se ejecuta si no hubo error.'], ['finally', '(Opcional) se ejecuta siempre: ideal para cerrar archivos o conexiones.'], ['raise', 'Lanza un error a propósito.']],
    ejemplos: [
      { t: 'Convertir valores sucios sin que se caiga', db: 'super', code: P`def a_numero(texto):
    try:
        return float(str(texto).replace(",", ""))
    except ValueError:
        return None

[a_numero(x) for x in ["1,250.5", "abc", 300, "N/A"]]` }
    ],
    errores: [['except: (sin tipo) que atrapa todo.', 'Esconde errores reales. Atrapa solo los que esperas (ValueError, KeyError...).'], ['Atrapar el error y no hacer nada.', 'Al menos regístralo (log) o cuenta cuántas filas fallaron.']],
    tip: 'Pregunta clásica: "¿Qué haces si una fila viene mal?". Respuesta senior: no detener todo por una fila; mandarla a cuarentena, registrarla y alertar si pasan de cierto porcentaje.'
  };

  L.fechas = {
    titulo: 'Fechas con datetime',
    facil: [
      'Las fechas suelen llegar como texto ("2026-11-05"). Para hacer cálculos (restar, saber el día de la semana) hay que convertirlas a <b>date</b> o <b>datetime</b>.',
      '<b>timedelta</b> es una duración: "7 días". Sumas o restas timedelta a una fecha para moverte en el calendario.',
      '<b>strftime</b> convierte una fecha a texto con el formato que quieras, y <b>strptime</b> hace lo contrario (texto → fecha).'
    ],
    sintaxis: P`from datetime import date, datetime, timedelta
d = date.fromisoformat("2026-11-05")
d.year, d.month, d.weekday()        # weekday: 0 = lunes ... 6 = domingo
d + timedelta(days=30)              # 2026-12-05
(date(2026, 12, 15) - d).days       # 40 días
datetime.strptime("05/11/2026", "%d/%m/%Y").date()
d.strftime("%d/%m/%Y")              # '05/11/2026'`,
    partes: [['date', 'Solo fecha.'], ['datetime', 'Fecha y hora.'], ['timedelta', 'Una duración (días, horas...).'], ['%Y %m %d %H %M', 'Año, mes, día, hora, minuto en strftime/strptime.'], ['isoformat', 'El formato estándar AAAA-MM-DD, el más seguro para guardar.']],
    ejemplos: [
      { t: 'Días entre la primera y la última venta', db: 'super', code: P`from datetime import date
primera = date.fromisoformat(ventas["fecha"].min())
ultima = date.fromisoformat(ventas["fecha"].max())
print(primera, "→", ultima)
(ultima - primera).days` }
    ],
    errores: [['Comparar fechas en formatos distintos ("05/11/2026" con "2026-11-05").', 'Convierte todo a date o a formato ISO antes de comparar.'], ['Confundir weekday() (lunes = 0) con el %w de SQL (domingo = 0).', 'Revisa siempre la documentación del motor que usas.']],
    tip: 'Guarda las fechas en formato ISO (AAAA-MM-DD) y en UTC cuando hay horas. Así se ordenan bien como texto y no hay líos de zonas horarias.'
  };

  LAB.path.push(
    { b: 0, t: 'Empieza aquí', items: ['intro'] },
    { b: 1, t: 'Python base', items: ['var', 'texto', 'listas', 'dict', 'cond', 'bucles', 'func', 'compr', 'errores', 'fechas'] }
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = LAB;
})(typeof window !== 'undefined' ? window : globalThis);
