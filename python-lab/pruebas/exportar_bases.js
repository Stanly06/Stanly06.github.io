/* Genera las 7 bases como archivos .db (para probar el laboratorio con Python normal). */
const fs = require('fs'); const path = require('path');
const initSqlJs = require('sql.js');
const B = path.join(__dirname, '..');
require(B + '/datos/util.js');
const keys = ['mlb', 'super', 'ecom', 'clinica', 'banco', 'rrhh', 'acero'];
keys.forEach(k => require(B + '/datos/' + k + '.js'));
const out = process.argv[2] || '/tmp/pylab_datos';
fs.mkdirSync(out, { recursive: true });
initSqlJs().then(SQL => { keys.forEach(k => { const db = new SQL.Database(); db.run('BEGIN'); LABDATOS[k].crear(db, LABUTIL); db.run('COMMIT'); fs.writeFileSync(out + '/' + k + '.db', Buffer.from(db.export())); db.close(); }); console.log('ok', out); });
