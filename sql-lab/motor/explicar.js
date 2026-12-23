/* ============================================================
   motor/explicar.js
   "Explícame línea por línea": toma una consulta SQL, la acomoda
   en líneas (una cláusula por línea) y escribe al lado, en
   lenguaje sencillo, qué hace cada línea y cada función que usa.
   No usa inteligencia artificial: son reglas fijas, así que
   siempre responde igual y funciona sin internet.
   ============================================================ */
(function (root) {
  'use strict';

  /* ---------- 1. Acomodar la consulta: una cláusula por línea ---------- */
  const CLAVES = ['WITH RECURSIVE', 'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'LEFT JOIN', 'INNER JOIN', 'CROSS JOIN', 'JOIN', 'UNION ALL', 'UNION', 'INTERSECT', 'EXCEPT', 'ON CONFLICT', 'VALUES'];
  /* Recorre la consulta carácter por carácter. Solo corta línea cuando está en el
     nivel de una consulta (no dentro de OVER(...), ROUND(...) ni de un texto entre comillas). */
  function formatear(sql) {
    const s = String(sql || '').trim();
    if (/\n/.test(s)) return s;                       // ya viene acomodada por una persona
    let out = '', i = 0; const pila = [];             // true = paréntesis de subconsulta
    const enConsulta = () => pila.every(Boolean);
    const sangria = () => '  '.repeat(pila.length);
    while (i < s.length) {
      const ch = s[i];
      if (ch === "'") { const k = s.indexOf("'", i + 1); const fin = k < 0 ? s.length : k + 1; out += s.slice(i, fin); i = fin; continue; }
      if (ch === '(') {
        const resto = s.slice(i + 1).trimStart();
        const esConsulta = /^(SELECT|WITH)\b/i.test(resto);
        pila.push(esConsulta); out += '(';
        i++;
        if (esConsulta) { out += '\n' + sangria(); while (s[i] === ' ') i++; }
        continue;
      }
      if (ch === ')') {
        const eraConsulta = pila.pop();
        if (eraConsulta) out = out.replace(/\s+$/, '') + '\n' + sangria();
        out += ')'; i++; continue;
      }
      if (ch === ';') { out += ';\n'; i++; while (s[i] === ' ') i++; continue; }
      if (enConsulta() && (i === 0 || /\s/.test(s[i - 1]))) {
        const resto = s.slice(i);
        const k = CLAVES.find(c => new RegExp('^' + c.replace(' ', '\\s+') + '\\b', 'i').test(resto));
        if (k && !(k === 'SELECT' && /\(\s*$/.test(out)) && out.trim() && !/\n\s*$/.test(out)) {
          out = out.replace(/\s+$/, '') + '\n' + sangria();
          if (/^\)\s*$/.test(out.split('\n').slice(-2, -1)[0] || '') && k === 'SELECT') { /* nada */ }
        }
      }
      out += ch; i++;
    }
    return out.replace(/\),\s*(\w+) AS \(/g, '),\n$1 AS (').split('\n').map(l => l.replace(/\s+$/, '')).filter(l => l.trim()).join('\n');
  }

  /* ---------- 2. Funciones y palabras que se explican aparte ---------- */
  const FUNCIONES = [
    [/\bTOP\b/i, 'TOP n deja solo las primeras n filas según el ORDER BY. Es el LIMIT de SQL Server.'],
    [/GETDATE\(/i, 'GETDATE() es la fecha y hora de hoy en SQL Server.'],
    [/DATEDIFF\(/i, 'DATEDIFF(unidad, a, b) cuenta los días, meses o años entre dos fechas.'],
    [/DATEADD\(/i, 'DATEADD(unidad, n, fecha) suma n días, meses o años. Con n negativo, resta.'],
    [/\bISNULL\(/i, 'ISNULL(x, y) usa y cuando x es NULL.'],
    [/TRY_CAST\(/i, 'TRY_CAST convierte el tipo; si no puede, devuelve NULL en lugar de un error.'],
    [/IDENTITY/i, 'IDENTITY(1,1) numera las filas solo: empieza en 1 y sube de 1 en 1.'],
    [/\bDEFAULT\b/i, 'DEFAULT es el valor que toma la columna si no lo escriben.'],
    [/\bCHECK\s*\(/i, 'CHECK es una regla: si el dato no la cumple, no se guarda.'],
    [/COUNT\(\s*\*\s*\)/i, 'COUNT(*) cuenta todas las filas, incluso las que tienen NULL.'],
    [/COUNT\(\s*DISTINCT/i, 'COUNT(DISTINCT x) cuenta cuántos valores diferentes hay, sin repetir.'],
    [/COUNT\(\s*(?!\*|DISTINCT)/i, 'COUNT(columna) cuenta las filas donde esa columna NO es NULL.'],
    [/\bSUM\(/i, 'SUM suma los valores.'],
    [/\bAVG\(/i, 'AVG calcula el promedio (ignora los NULL).'],
    [/\bMIN\(/i, 'MIN devuelve el valor más pequeño (o la fecha más antigua).'],
    [/\bMAX\(/i, 'MAX devuelve el valor más grande (o la fecha más reciente).'],
    [/\bROUND\(/i, 'ROUND(x, n) redondea x a n decimales.'],
    [/\bCOALESCE\(/i, 'COALESCE(a, b) devuelve el primer valor que no sea NULL: sirve para reemplazar vacíos.'],
    [/\bNULLIF\(/i, 'NULLIF(x, 0) devuelve NULL si x es 0: evita dividir entre cero.'],
    [/\bCASE\b/i, 'CASE WHEN ... THEN ... ELSE ... END es un "si pasa esto, pon aquello": revisa las condiciones en orden y usa la primera que se cumple.'],
    [/\bCAST\(/i, 'CAST(x AS INTEGER) cambia el tipo de dato, por ejemplo de texto a número.'],
    [/strftime\(/i, "strftime('%Y-%m', fecha) saca partes de una fecha: %Y año, %m mes, %d día, %w día de la semana (0 = domingo)."],
    [/\bdate\(/i, "date(fecha, '+1 day') suma o resta días, meses o años a una fecha."],
    [/julianday\(/i, 'julianday(fecha) convierte la fecha en un número de días; restar dos julianday da los días entre ellas.'],
    [/\bLOWER\(/i, 'LOWER pasa el texto a minúsculas.'],
    [/\bUPPER\(/i, 'UPPER pasa el texto a mayúsculas.'],
    [/\bTRIM\(/i, 'TRIM quita los espacios del inicio y del final.'],
    [/\bSUBSTR\(/i, 'SUBSTR(texto, inicio, largo) corta un pedazo del texto.'],
    [/\bINSTR\(/i, 'INSTR(texto, buscar) dice en qué posición aparece algo (0 si no está).'],
    [/\bREPLACE\(/i, 'REPLACE(texto, a, b) cambia a por b dentro del texto.'],
    [/\bLENGTH\(/i, 'LENGTH cuenta los caracteres del texto.'],
    [/\|\|/, '|| pega textos uno detrás de otro.'],
    [/GROUP_CONCAT\(/i, 'GROUP_CONCAT junta los valores del grupo en una sola celda, separados por comas.'],
    [/ROW_NUMBER\(\)/i, 'ROW_NUMBER() numera las filas 1, 2, 3... sin repetir, aunque haya empates.'],
    [/\bDENSE_RANK\(\)/i, 'DENSE_RANK() da el mismo puesto a los empates y no salta números (1, 1, 2).'],
    [/(^|[^_])RANK\(\)/i, 'RANK() da el mismo puesto a los empates y salta números (1, 1, 3).'],
    [/\bNTILE\(/i, 'NTILE(4) reparte las filas en 4 grupos del mismo tamaño (cuartiles).'],
    [/\bPERCENT_RANK\(/i, 'PERCENT_RANK() dice en qué percentil está cada fila (0 a 1).'],
    [/\bLAG\(/i, 'LAG(x) trae el valor de la fila anterior.'],
    [/\bLEAD\(/i, 'LEAD(x) trae el valor de la fila siguiente.'],
    [/FIRST_VALUE\(/i, 'FIRST_VALUE(x) trae el primer valor de la ventana.'],
    [/\bOVER\s*\(/i, 'OVER (...) convierte la función en una función de ventana: calcula sobre un grupo de filas SIN juntarlas en una sola.'],
    [/PARTITION BY/i, 'PARTITION BY reinicia el cálculo para cada grupo (como un GROUP BY que no junta filas).'],
    [/ROWS BETWEEN/i, 'ROWS BETWEEN define qué filas entran en el cálculo, por ejemplo las 6 anteriores y la actual.'],
    [/NOT EXISTS/i, 'NOT EXISTS (...) es verdadero cuando la subconsulta no encuentra ninguna fila.'],
    [/(^|[^T] )EXISTS\s*\(/i, 'EXISTS (...) es verdadero si la subconsulta encuentra al menos una fila. No importa qué columnas devuelve.'],
    [/\bIN\s*\(\s*SELECT/i, 'IN (SELECT ...) revisa si el valor aparece en la lista que devuelve la subconsulta.'],
    [/\bIN\s*\(\s*['\d]/i, 'IN (a, b, c) es una forma corta de escribir = a OR = b OR = c.'],
    [/\bBETWEEN\b/i, 'BETWEEN a AND b incluye los dos extremos.'],
    [/\bLIKE\b/i, "LIKE busca patrones: % es cualquier texto y _ es un solo carácter."],
    [/IS NOT NULL/i, 'IS NOT NULL deja solo las filas que sí tienen valor.'],
    [/IS NULL/i, 'IS NULL busca las celdas vacías. Nunca uses = NULL: siempre da falso.'],
    [/\bexcluded\./i, 'excluded.columna es el valor que intentabas insertar.'],
    [/\bDISTINCT\b/i, 'DISTINCT quita las filas repetidas del resultado.'],
    [/ \AS \w+/i, 'AS pone un apodo (alias) a una columna o tabla.']
  ];

  /* ---------- 3. Explicación de la línea según cómo empieza ---------- */
  const corta = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  function despues(linea, palabra) { return linea.trim().replace(new RegExp('^' + palabra + '\\s*', 'i'), '').replace(/;$/, ''); }
  function tabla(txt) { const m = txt.match(/^"?(\w+)"?(?:\s+(?:AS\s+)?(\w+))?/i); return m ? (m[2] && !/^(ON|WHERE|JOIN|LEFT|GROUP|ORDER)$/i.test(m[2]) ? m[1] + ' (con el apodo ' + m[2] + ')' : m[1]) : txt; }

  function explicarLinea(linea, estado) {
    const t = linea.trim(); const U = t.toUpperCase();
    if (!t) return '';
    if (t.startsWith('--')) return 'Comentario: la base de datos lo ignora. Sirve para explicar el código a otras personas.';
    if (/^GO$/.test(U)) return 'Cierra el lote: lo de arriba se ejecuta completo antes de seguir. No es SQL, lo entiende SSMS.';
    if (/^CREATE (OR ALTER )?PROC/.test(U)) return 'Crea el procedimiento ' + (t.match(/PROC(?:EDURE)?\s+([\w.]+)/i) || [])[1] + ': un proceso guardado en la base que se llama con EXEC.';
    if (/^CREATE OR ALTER VIEW/.test(U)) return 'Crea la vista ' + (t.match(/VIEW\s+([\w.]+)/i) || [])[1] + ' o la reemplaza si ya existe.';
    if (/^@\w+/.test(t)) return 'Parámetro ' + t.match(/^@\w+/)[0] + ': un dato que recibe el procedimiento' + (/=/.test(t) ? '. Si no lo escriben, usa el valor por defecto.' : '.');
    if (/^AS$/.test(U)) return 'Desde aquí empieza el contenido.';
    if (/^BEGIN TRY/.test(U)) return 'Intenta ejecutar lo que sigue. Si algo falla, salta al CATCH.';
    if (/^BEGIN CATCH/.test(U)) return 'Esto solo se ejecuta si hubo un error dentro del TRY.';
    if (/^BEGIN$/.test(U)) return 'Abre un bloque de instrucciones que van juntas.';
    if (/^END\b/.test(U)) return 'Cierra el bloque.';
    if (/^SET NOCOUNT/.test(U)) return 'Apaga el mensaje de filas afectadas. Es una buena costumbre en procedimientos.';
    if (/^IF\b/.test(U)) return 'Solo si se cumple la condición, ejecuta lo que sigue: ' + corta(despues(t, 'IF'), 90) + '.';
    if (/^THROW/.test(U)) return 'Detiene el procedimiento y devuelve un error con ese mensaje.';
    if (/^EXECUTE AS/.test(U)) return 'Te convierte en ese usuario para probar qué puede hacer.';
    if (/^REVERT/.test(U)) return 'Vuelves a tu cuenta de administrador.';
    if (/^EXEC/.test(U)) return 'Ejecuta el procedimiento ' + (t.match(/EXEC(?:UTE)?\s+([\w.]+)/i) || [])[1] + ' con los valores que le pasas.';
    if (/^CREATE LOGIN/.test(U)) return 'Crea la identidad para entrar al servidor.';
    if (/^CREATE USER/.test(U)) return 'Crea el usuario dentro de esta base de datos.';
    if (/^CREATE ROLE/.test(U)) return 'Crea un rol: un grupo que comparte permisos.';
    if (/^ALTER ROLE/.test(U)) return /DROP MEMBER/.test(U) ? 'Saca a esa persona del rol.' : 'Mete a esa persona en el rol: recibe todos sus permisos.';
    if (/^GRANT/.test(U)) return 'Da permiso: ' + corta(despues(t, 'GRANT'), 90) + '.';
    if (/^DENY/.test(U)) return 'Prohíbe, aunque otro rol lo permita: ' + corta(despues(t, 'DENY'), 80) + '.';
    if (/^REVOKE/.test(U)) return 'Retira un permiso o una prohibición anterior: ' + corta(despues(t, 'REVOKE'), 80) + '.';
    if (/^RIGHT JOIN/.test(U)) return 'Une y conserva TODAS las filas de la tabla de la derecha, la que va después de JOIN.';
    if (/^FULL (OUTER )?JOIN/.test(U)) return 'Une y conserva las filas de los DOS lados. Donde no hay pareja, salen NULL.';
    if (/^ADD\b/.test(U)) return 'Agrega a la tabla: ' + corta(despues(t, 'ADD'), 90) + '.';
    if (/^ALTER COLUMN/.test(U)) return 'Cambia el tipo de la columna o si acepta NULL.';
    if (/^WITH RECURSIVE/.test(U)) { const n = (t.match(/RECURSIVE\s+(\w+)/i) || [])[1]; return 'Empieza una CTE recursiva llamada ' + n + ': una consulta que se llama a sí misma para generar filas (un calendario, una jerarquía) hasta que se cumple la condición de parada.'; }
    if (/^WITH\s+\w+/.test(U) || /^\w+\s+AS\s*\($/i.test(t) || /^\w+\s+AS\s*\(/i.test(t) && estado.enWith) { const n = (t.match(/^(?:WITH\s+)?(\w+)/i) || [])[1]; estado.enWith = true; return 'Crea un paso intermedio (CTE) llamado ' + n + '. Es como una tabla temporal que solo existe mientras corre esta consulta, y que los pasos siguientes pueden usar por su nombre.'; }
    if (/^EXPLAIN QUERY PLAN/.test(U)) return 'No ejecuta la consulta: muestra el plan que seguiría la base. Busca SCAN (lee toda la tabla) o SEARCH ... USING INDEX (usa un índice).';
    if (/^SELECT\s+DISTINCT/.test(U)) return 'Elige las columnas a mostrar y quita las filas repetidas: ' + corta(despues(t, 'SELECT DISTINCT'), 90);
    if (/^SELECT/.test(U)) { const c = despues(t, 'SELECT'); return c === '*' ? 'Muestra todas las columnas.' : c === '' ? 'Elige qué columnas o cálculos mostrar (siguen en las líneas de abajo).' : 'Elige qué columnas o cálculos mostrar: ' + corta(c, 110); }
    if (/^FROM\s*\(/.test(U)) return 'Lee los datos de una subconsulta (la consulta entre paréntesis), como si fuera una tabla.';
    if (/^FROM/.test(U)) return 'Indica de qué tabla salen los datos: ' + tabla(despues(t, 'FROM')) + '.';
    if (/^LEFT JOIN/.test(U)) { const p = despues(t, 'LEFT JOIN').split(/\s+ON\s+/i); return 'Une con la tabla ' + tabla(p[0]) + ' y conserva TODAS las filas de la izquierda, aunque no tengan pareja (las columnas que faltan salen NULL).' + (p[1] ? ' Se emparejan cuando ' + p[1] + '.' : ''); }
    if (/^CROSS JOIN/.test(U)) return 'Combina cada fila con cada fila de la otra tabla (producto cartesiano). Úsalo con cuidado: multiplica las filas.';
    if (/^(INNER )?JOIN/.test(U)) { const p = despues(t, '(INNER )?JOIN').split(/\s+ON\s+/i); return 'Une con la tabla ' + tabla(p[0]) + ' y deja solo las filas que tienen pareja en las dos tablas.' + (p[1] ? ' Se emparejan cuando ' + p[1] + '.' : ''); }
    if (/^ON CONFLICT/.test(U)) return 'Si la fila choca con una llave que ya existe (' + ((t.match(/\(([^)]*)\)/) || [])[1] || 'la llave primaria') + '), en lugar de dar error ' + (/DO UPDATE SET/i.test(t) ? 'actualiza: ' + t.replace(/^.*DO UPDATE SET\s*/i, '').replace(/;$/, '') : /DO NOTHING/i.test(t) ? 'la ignora' : 'hace lo que sigue') + '. Esto convierte el INSERT en un UPSERT (MERGE).';
    if (/^DO UPDATE SET/.test(U)) return 'Cuando ya existe, actualiza: ' + corta(despues(t, 'DO UPDATE SET'), 100) + '.';
    if (/^DO NOTHING/.test(U)) return 'Cuando ya existe, no hace nada (ignora la fila repetida).';
    if (/^ON\s/.test(U)) return 'Condición para emparejar las filas de las dos tablas: ' + despues(t, 'ON') + '.';
    if (/^WHERE/.test(U)) return 'Filtra filas ANTES de agrupar: solo pasan las que cumplen ' + corta(despues(t, 'WHERE'), 110) + '.';
    if (/^AND\b/.test(U)) return 'Y además debe cumplirse: ' + corta(despues(t, 'AND'), 100) + '.';
    if (/^OR\b/.test(U)) return 'O, si no, basta con que se cumpla: ' + corta(despues(t, 'OR'), 100) + '.';
    if (/^GROUP BY/.test(U)) return 'Junta en un solo grupo las filas que tienen el mismo ' + despues(t, 'GROUP BY') + '. COUNT, SUM, AVG, etc. se calculan una vez por grupo.';
    if (/^HAVING/.test(U)) return 'Filtra GRUPOS después de agrupar (WHERE filtra filas antes): se quedan los que cumplen ' + despues(t, 'HAVING') + '.';
    if (/^ORDER BY/.test(U)) { const o = despues(t, 'ORDER BY'); return 'Ordena el resultado por ' + o + (/DESC/i.test(o) ? ' (DESC = de mayor a menor)' : ' (de menor a mayor, salvo que diga DESC)') + '.'; }
    if (/^LIMIT/.test(U)) return 'Muestra solo las primeras ' + despues(t, 'LIMIT') + ' filas.';
    if (/^UNION ALL/.test(U)) return 'Pega debajo el resultado de la siguiente consulta, sin quitar repetidos. Las dos deben tener la misma cantidad de columnas.';
    if (/^UNION/.test(U)) return 'Pega debajo el resultado de la siguiente consulta y quita las filas repetidas.';
    if (/^INTERSECT/.test(U)) return 'Deja solo las filas que aparecen en las DOS consultas.';
    if (/^EXCEPT/.test(U)) return 'Deja las filas de la primera consulta que NO aparecen en la segunda.';
    if (/^CREATE TABLE\s+\w+\s+AS/.test(U)) return 'Crea la tabla ' + (t.match(/TABLE\s+(\w+)/i) || [])[1] + ' y la llena con el resultado de la consulta que sigue.';
    if (/^CREATE TABLE/.test(U)) return 'Crea la tabla ' + (t.match(/TABLE\s+(?:IF NOT EXISTS\s+)?(\w+)/i) || [])[1] + ' con las columnas, tipos y reglas que están entre paréntesis.';
    if (/^CREATE VIEW/.test(U)) return 'Crea la vista ' + (t.match(/VIEW\s+(\w+)/i) || [])[1] + ': una consulta guardada con nombre. No copia los datos; cada vez que la usas, se vuelve a calcular.';
    if (/^CREATE (UNIQUE )?INDEX/.test(U)) { const m = t.match(/INDEX\s+(?:IF NOT EXISTS\s+)?(\w+)\s+ON\s+(\w+)\s*\(([^)]*)\)/i) || []; return 'Crea el índice ' + m[1] + ' sobre ' + m[2] + ' (' + m[3] + '): una lista ordenada que permite encontrar filas sin leer toda la tabla.' + (/WHERE/i.test(t) ? ' Tiene WHERE: es un índice parcial que solo guarda esas filas.' : '') + (/UNIQUE/i.test(t) ? ' UNIQUE: además prohíbe valores repetidos.' : ''); }
    if (/^CREATE TRIGGER/.test(U)) return 'Crea un trigger: una acción que se ejecuta sola cuando pasa algo en la tabla (insertar, actualizar o borrar).';
    if (/^INSERT INTO/.test(U)) return 'Agrega filas nuevas a la tabla ' + (t.match(/INTO\s+(\w+)/i) || [])[1] + (/\(/.test(t) ? ', llenando estas columnas en este orden: ' + ((t.match(/\(([^)]*)\)/) || [])[1] || '') : '') + '.';
    if (/^VALUES/.test(U)) return 'Estos son los valores de la fila (o filas) a insertar, en el mismo orden que las columnas.';
    if (/^UPDATE/.test(U)) return 'Cambia datos que ya existen en la tabla ' + (t.match(/UPDATE\s+(\w+)/i) || [])[1] + '. ¡Sin WHERE cambiaría TODAS las filas!';
    if (/^SET/.test(U)) return 'Nuevo valor de la columna: ' + corta(despues(t, 'SET'), 110) + '.';
    if (/^DELETE FROM/.test(U)) return 'Borra filas de la tabla ' + (t.match(/FROM\s+(\w+)/i) || [])[1] + '. ¡Sin WHERE las borra todas!';
    if (/^DROP/.test(U)) return 'Elimina por completo el objeto (tabla, vista o índice) con todos sus datos.';
    if (/^ALTER TABLE/.test(U)) return 'Cambia la estructura de una tabla existente (por ejemplo, agrega una columna) sin perder sus datos.';
    if (/^BEGIN/.test(U)) return 'Empieza una transacción: lo que sigue se hace completo o no se hace nada.';
    if (/^COMMIT/.test(U)) return 'Confirma la transacción: todos los cambios quedan guardados.';
    if (/^ROLLBACK/.test(U)) return 'Deshace todos los cambios desde el BEGIN.';
    if (/^END;?$/.test(U)) return 'Termina el bloque (por ejemplo, el cuerpo de un trigger o un CASE).';
    if (/^\)\s*(AS\s+\w+)?;?$/i.test(t)) return 'Cierra el paréntesis abierto arriba (la subconsulta o el paso de la CTE).';
    if (/^\),?$/.test(t)) return 'Cierra el paso anterior.';
    if (/^WHEN/.test(U)) return 'Caso: si se cumple ' + corta(despues(t, 'WHEN').replace(/\s+THEN.*/i, ''), 80) + ', el resultado es lo que sigue después de THEN.';
    if (/^ELSE/.test(U)) return 'Si no se cumplió ningún caso anterior, el resultado es ' + despues(t, 'ELSE').replace(/\s*END.*$/i, '') + '.';
    return 'Continúa la instrucción de la línea anterior.';
  }

  function explicar(sql) {
    const lineas = formatear(sql).split('\n');
    const estado = {};
    const vistas = new Set();
    return lineas.filter(l => l.trim()).map(l => {
      const notas = [];
      FUNCIONES.forEach(([re, txt]) => { if (re.test(l) && !vistas.has(txt)) { vistas.add(txt); notas.push(txt); } });
      return { codigo: l, texto: explicarLinea(l, estado), notas };
    });
  }

  root.LABEXPLICAR = { explicar, formatear };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LABEXPLICAR;
})(typeof window !== 'undefined' ? window : globalThis);
