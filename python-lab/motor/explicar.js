/* ============================================================
   motor/explicar.js
   "Explícame línea por línea" para Python: para cada línea dice,
   en lenguaje sencillo, qué hace, y explica aparte cada función o
   método de pandas que aparece. Son reglas fijas (no usa IA).
   ============================================================ */
(function (root) {
  'use strict';
  const NOTAS = [
    [/\bpd\.read_csv\(/, 'pd.read_csv lee un archivo CSV y lo convierte en DataFrame.'],
    [/\bpd\.read_json\(|json\.load\(/, 'Lee un archivo JSON (a DataFrame con pandas, o a diccionarios y listas con json.load).'],
    [/json_normalize\(/, 'pd.json_normalize aplana JSON anidado en columnas (cliente.id → cliente_id).'],
    [/\.to_csv\(/, '.to_csv guarda la tabla como CSV; index=False evita guardar el índice.'],
    [/\bpd\.read_sql\(/, 'pd.read_sql ejecuta un SQL en la base y devuelve un DataFrame.'],
    [/\.to_sql\(/, '.to_sql escribe el DataFrame como tabla en la base de datos.'],
    [/sqlite3\.connect\(/, 'sqlite3.connect abre una conexión con la base de datos.'],
    [/\.groupby\(/, '.groupby separa la tabla en grupos para calcular algo en cada uno (como GROUP BY).'],
    [/\.agg\(/, '.agg calcula varias métricas por grupo; nombre=("columna", "función").'],
    [/\.transform\(/, '.transform calcula por grupo pero devuelve un valor para cada fila original.'],
    [/\.merge\(/, '.merge une dos tablas por una columna en común (como JOIN); how= elige el tipo.'],
    [/\bpd\.concat\(/, 'pd.concat pega tablas una debajo de la otra (como UNION ALL).'],
    [/\.sort_values\(/, '.sort_values ordena; ascending=False es de mayor a menor.'],
    [/\.nlargest\(|\.nsmallest\(/, 'nlargest / nsmallest: los N mayores / menores.'],
    [/\.head\(/, '.head muestra las primeras filas (5 si no dices cuántas).'],
    [/\.loc\[/, '.loc[filas, columnas] elige por condición o por nombre.'],
    [/\.iloc\[/, '.iloc[filas, columnas] elige por posición.'],
    [/\.query\(/, '.query filtra escribiendo la condición como texto, parecido a SQL.'],
    [/\.isin\(/, '.isin([...]) pregunta si el valor está en la lista (como IN).'],
    [/\.between\(/, '.between(a, b) incluye los dos extremos.'],
    [/\.isna\(\)|\.notna\(\)/, 'isna / notna: True donde la celda está vacía / tiene valor.'],
    [/\.fillna\(/, '.fillna rellena las celdas vacías.'],
    [/\.dropna\(/, '.dropna quita filas con celdas vacías (subset= elige en qué columnas mirar).'],
    [/\.drop_duplicates\(/, '.drop_duplicates quita filas repetidas; keep= decide cuál se queda.'],
    [/\.duplicated\(/, '.duplicated marca con True las filas repetidas.'],
    [/\.value_counts\(/, '.value_counts cuenta cuántas veces aparece cada valor.'],
    [/\.nunique\(/, '.nunique cuenta valores distintos.'],
    [/\.size\(\)/, '.size() cuenta las filas de cada grupo.'],
    [/\.sum\(\)/, '.sum() suma.'],
    [/\.mean\(\)/, '.mean() promedio.'],
    [/\.round\(/, '.round(n) redondea a n decimales.'],
    [/\.reset_index\(/, '.reset_index pasa el índice a columna normal (drop=True lo descarta).'],
    [/\.assign\(/, '.assign crea columnas nuevas dentro de una cadena de pasos.'],
    [/\.apply\(/, '.apply ejecuta una función en cada valor o fila (flexible pero lento).'],
    [/\.map\(/, '.map traduce cada valor (con un diccionario o una función).'],
    [/\.astype\(/, '.astype cambia el tipo de dato de la columna.'],
    [/pd\.to_datetime\(/, 'pd.to_datetime convierte texto en fecha.'],
    [/pd\.to_numeric\(/, "pd.to_numeric convierte a número; errors='coerce' deja NaN lo que no se pueda."],
    [/\.str\./, '.str. da acceso a métodos de texto para toda la columna (strip, lower, contains...).'],
    [/\.dt\./, '.dt. da acceso a partes de la fecha (year, month, dayofweek...).'],
    [/\.shift\(/, '.shift(1) trae el valor de la fila anterior (como LAG).'],
    [/\.diff\(/, '.diff() resta cada valor menos el anterior.'],
    [/\.pct_change\(/, '.pct_change() cambio porcentual contra la fila anterior.'],
    [/\.cumsum\(/, '.cumsum() acumulado.'],
    [/\.rolling\(/, '.rolling(n) ventana móvil de n filas (por ejemplo, promedio de 7 días).'],
    [/\.rank\(/, '.rank numera posiciones; method= decide qué pasa con los empates.'],
    [/\.unstack\(/, '.unstack pasa un nivel del índice a columnas (tabla cruzada).'],
    [/pivot_table\(/, 'pivot_table arma una tabla dinámica: index = filas, columns = columnas.'],
    [/pd\.crosstab\(/, 'pd.crosstab cuenta combinaciones de dos columnas.'],
    [/\.melt\(/, '.melt pasa columnas a filas (formato largo).'],
    [/\.resample\(/, '.resample agrupa por periodos de tiempo (la fecha debe ser el índice).'],
    [/np\.where\(/, 'np.where(condición, sí, no) es un if/else para columnas completas.'],
    [/np\.select\(/, 'np.select(condiciones, valores, default) es como CASE WHEN.'],
    [/pd\.qcut\(/, 'pd.qcut reparte en grupos del mismo tamaño (cuartiles, quintiles).'],
    [/pd\.cut\(/, 'pd.cut crea rangos con los límites que tú defines.'],
    [/\blambda\b/, 'lambda crea una función corta sin nombre.'],
    [/\bf"|\bf'/, 'f"...{x}..." es un f-string: inserta valores dentro del texto.'],
    [/\[[^\]]+ for [^\]]+ in /, '[... for x in ...] es una comprensión: crea una lista en una sola línea.'],
    [/\blen\(/, 'len() cuenta elementos o filas.'],
    [/\brange\(/, 'range() genera números en secuencia.'],
    [/\benumerate\(/, 'enumerate() da la posición y el valor.'],
    [/\bzip\(/, 'zip() junta varias listas en pares.'],
    [/\bsorted\(/, 'sorted() devuelve una copia ordenada; key= dice por qué ordenar.'],
    [/\bset\(/, 'set() conjunto de valores únicos.'],
    [/\bCounter\(/, 'Counter cuenta cuántas veces aparece cada elemento.'],
    [/\bdefaultdict\(/, 'defaultdict crea el valor por defecto cuando una llave no existe.'],
    [/\.get\(/, '.get(llave, defecto) lee de un diccionario sin error si la llave no existe.'],
    [/\.items\(\)/, '.items() recorre un diccionario en pares (llave, valor).'],
    [/\.append\(/, '.append agrega al final de la lista.'],
    [/\.strip\(\)/, '.strip() quita espacios al inicio y al final.'],
    [/\.split\(/, '.split corta el texto en una lista.'],
    [/\.join\(/, '"sep".join(lista) une textos con un separador.'],
    [/\bround\(/, 'round(x, n) redondea a n decimales.'],
    [/\.copy\(\)/, '.copy() crea una copia para no modificar el original.'],
    [/\blog(ging)?\.(info|warning|error)\(/, 'log.info / warning / error registran mensajes con nivel de gravedad.']
  ];

  function linea(t, nivel) {
    const s = t.trim();
    if (!s) return '';
    const dentro = '';   // la sangría ya se ve en el código
    let m;
    if (s.startsWith('#')) return 'Comentario: Python lo ignora. Sirve para explicar el código.';
    if (/^(""".*|'''.*)$/.test(s)) return 'Texto de documentación (docstring): explica qué hace la función.';
    if ((m = s.match(/^from\s+([\w.]+)\s+import\s+(.+)/))) return 'Trae ' + m[2] + ' desde la librería ' + m[1] + ' para poder usarlo.';
    if ((m = s.match(/^import\s+(.+)/))) return 'Carga la librería ' + m[1] + ' para usar sus funciones.';
    if ((m = s.match(/^@(\w[\w.]*)/))) return 'Decorador @' + m[1] + ': envuelve la función de abajo para agregarle comportamiento.';
    if ((m = s.match(/^class\s+(\w+)/))) return 'Define la clase ' + m[1] + ': un molde para crear objetos con datos (y acciones).';
    if ((m = s.match(/^def\s+(\w+)\((.*)\)/))) return 'Define la función ' + m[1] + (m[2] ? ' que recibe: ' + m[2] : ' sin parámetros') + '. Lo de abajo con sangría es lo que hace.';
    if (/^return\b/.test(s)) return 'Devuelve ' + (s.slice(6).trim() || 'None') + ' y termina la función.' + dentro;
    if (/^yield\b/.test(s)) return 'Entrega este valor y pausa la función hasta que se pida el siguiente (generador).' + dentro;
    if ((m = s.match(/^if\s+(.+):$/))) return 'Si se cumple ' + m[1] + ', ejecuta las líneas con sangría de abajo.' + dentro;
    if ((m = s.match(/^elif\s+(.+):$/))) return 'Si no se cumplió lo anterior, pero sí ' + m[1] + ', ejecuta su bloque.' + dentro;
    if (/^else:$/.test(s)) return 'En cualquier otro caso, ejecuta el bloque de abajo.' + dentro;
    if ((m = s.match(/^for\s+(.+?)\s+in\s+(.+):$/))) return 'Repite el bloque de abajo para cada ' + m[1] + ' en ' + m[2] + '.' + dentro;
    if ((m = s.match(/^while\s+(.+):$/))) return 'Repite el bloque de abajo mientras ' + m[1] + ' sea verdadero.' + dentro;
    if (/^try:$/.test(s)) return 'Intenta ejecutar el bloque de abajo; si da error, salta al except.' + dentro;
    if ((m = s.match(/^except\s*(.*):$/))) return 'Si ocurrió ' + (m[1] ? 'un error ' + m[1] : 'cualquier error') + ', ejecuta este bloque en lugar de detener el programa.' + dentro;
    if (/^finally:$/.test(s)) return 'Este bloque se ejecuta siempre, haya error o no.' + dentro;
    if (s === 'raise') return 'Vuelve a lanzar el error que se estaba atendiendo (lo deja pasar).';
    if ((m = s.match(/^raise\s+(.+)/))) return 'Lanza el error ' + m[1] + ' a propósito para detener y avisar.' + dentro;
    if ((m = s.match(/^with\s+(.+)\s+as\s+(\w+):$/))) return 'Abre ' + m[1] + ' con el nombre ' + m[2] + ' y lo cierra solo al terminar el bloque.' + dentro;
    if (/^assert\b/.test(s)) return 'Prueba: si la condición es falsa, se detiene con un error (y el mensaje que sigue a la coma).' + dentro;
    if (/^(break)$/.test(s)) return 'Sale del bucle.' + dentro;
    if (/^(continue)$/.test(s)) return 'Salta a la siguiente vuelta del bucle.' + dentro;
    if (/^pass$/.test(s)) return 'No hace nada (se usa para dejar un bloque vacío).' + dentro;
    if ((m = s.match(/^print\((.*)\)$/))) return 'Muestra en la salida: ' + m[1] + '.' + dentro;
    if ((m = s.match(/^(\w+(?:\[[^\]]+\])?(?:\s*,\s*\w+)*)\s*([+\-*/]?=)\s*(.+)$/)) && !/^[=]/.test(m[3])) {
      const op = m[2] === '=' ? 'Guarda en ' + m[1] : m[2] === '+=' ? 'Suma a ' + m[1] : m[2] === '-=' ? 'Resta a ' + m[1] : m[2] === '*=' ? 'Multiplica ' + m[1] + ' por' : 'Divide ' + m[1] + ' entre';
      const corto = m[3].length > 90 ? m[3].slice(0, 89) + '…' : m[3];
      if (/^\w+\[["']/.test(m[1])) return 'Crea o reemplaza la columna ' + m[1].replace(/^\w+/, '') + ' con: ' + corto + '.' + dentro;
      return op + ' el resultado de: ' + corto + (m[1] === 'resultado' ? ' (esta es tu respuesta del reto).' : '.') + dentro;
    }
    if (/^[)\]}],?$/.test(s)) return 'Cierra el paréntesis o corchete abierto arriba.';
    if (/^\./.test(s)) return 'Sigue la cadena de pasos de arriba (method chaining): aplica este método al resultado anterior.';
    if (nivel === 0) return 'Calcula esta expresión. Si es la última línea, el resultado se muestra abajo.';
    return 'Continúa la instrucción de arriba.' + dentro;
  }

  function explicar(codigo) {
    const vistos = new Set();
    return String(codigo || '').split('\n').filter(l => l.trim()).map(l => {
      const nivel = (l.match(/^\s*/)[0].length / 4) | 0;
      const notas = [];
      NOTAS.forEach(([re, txt]) => { if (re.test(l) && !vistos.has(txt)) { vistos.add(txt); notas.push(txt); } });
      return { codigo: l, texto: linea(l, nivel), notas };
    });
  }
  root.LABEXPLICAR = { explicar };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LABEXPLICAR;
})(typeof window !== 'undefined' ? window : globalThis);
