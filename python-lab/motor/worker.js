/* ============================================================
   motor/worker.js
   Corre Python (Pyodide) en un "trabajador" aparte del navegador.
   Así la página no se congela mientras tu código corre, y si
   escribes un bucle infinito se puede detener sin recargar.

   Pasos al iniciar:
   1. Carga Pyodide (Python 3.14) y pandas desde el CDN de jsDelivr.
   2. Carga lab.py (el motor de ejecución y verificación).
   3. Cada base se genera la primera vez que se usa: los mismos
      generadores del SQL Lab crean un archivo SQLite que Python lee.
   ============================================================ */
/* global loadPyodide, initSqlJs, LABDATOS, LABUTIL */
/* Los mensajes que lleguen mientras se carga todo se guardan en una cola */
const cola = [];
let manejar = null;
onmessage = (e) => { if (manejar) manejar(e); else cola.push(e); };

/* El parámetro ?pyodide= solo se usa en pruebas locales sin internet */
const PYODIDE = new URLSearchParams(self.location.search).get('pyodide') || 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
const { loadPyodide } = await import(PYODIDE + 'pyodide.mjs');
/* Los generadores de datos y sql.js son scripts clásicos: se cargan en el ámbito global */
for (const f of ['sql-wasm.js', '../datos/util.js?v=1', '../datos/mlb.js?v=1', '../datos/super.js?v=1', '../datos/ecom.js?v=1',
  '../datos/clinica.js?v=1', '../datos/banco.js?v=1', '../datos/rrhh.js?v=1', '../datos/acero.js?v=1']) {
  (0, eval)(await (await fetch(new URL(f, import.meta.url))).text());
}

let py = null, SQL = null;
const listas = new Set();
const estado = texto => postMessage({ tipo: 'estado', texto });

async function iniciar() {
  estado('Descargando Python (solo la primera vez, unos segundos)…');
  py = await loadPyodide({ indexURL: PYODIDE });
  estado('Cargando pandas y NumPy…');
  await py.loadPackage(['pandas']);
  SQL = await initSqlJs({ locateFile: f => new URL(f, import.meta.url).href });
  py.FS.mkdirTree('/datos/archivos');
  const codigo = await (await fetch(new URL('lab.py?v=20261215a', import.meta.url))).text();
  py.runPython(codigo);
}
const listo = iniciar();

async function prepararBase(k) {
  if (listas.has(k)) return;
  estado('Generando la base ' + LABDATOS[k].nombre + '…');
  const db = new SQL.Database();
  db.run('BEGIN'); LABDATOS[k].crear(db, LABUTIL); db.run('COMMIT');
  py.FS.writeFile('/datos/' + k + '.db', db.export());
  db.close();
  listas.add(k);
}
/* Llama a una función de lab.py pasando los argumentos como variables de Python */
function llamar(func, args) {
  const nombres = args.map((a, i) => { py.globals.set('_a' + i, a); return '_a' + i; });
  return py.runPython(func + '(' + nombres.join(', ') + ')');
}

manejar = async (e) => {
  const m = e.data;
  try {
    await listo;
    let r;
    if (m.base) await prepararBase(m.base);
    if (m.tipo === 'ejecutar') {
      await py.loadPackagesFromImports(m.codigo);
      r = JSON.parse(llamar('ejecutar', [m.base, m.codigo, m.modo || 'libre']));
    } else if (m.tipo === 'verificar') {
      await py.loadPackagesFromImports(m.codigo + '\n' + m.reto.solucion + '\n' + (m.reto.pruebas || ''));
      r = JSON.parse(llamar('verificar', [m.base, m.codigo, JSON.stringify(m.reto)]));
    } else if (m.tipo === 'describir') {
      r = JSON.parse(llamar('describir', [m.base]));
    } else if (m.tipo === 'archivos') {
      r = JSON.parse(llamar('archivos', []));
    } else if (m.tipo === 'reiniciar') {
      llamar('reiniciar', [m.base]); r = true;
    } else if (m.tipo === 'listo') {
      r = true;
    }
    postMessage({ id: m.id, ok: true, r });
  } catch (err) {
    postMessage({ id: m.id, ok: false, error: String(err && err.message || err) });
  }
};
cola.splice(0).forEach(e => manejar(e));
