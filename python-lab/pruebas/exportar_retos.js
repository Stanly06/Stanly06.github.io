/* Exporta lecciones y retos a JSON para que pruebas/probar_todo.py los revise con Python. */
const fs = require('fs'); const path = require('path');
const B = path.join(__dirname, '..');
const orden = JSON.parse(fs.readFileSync(path.join(B, 'pruebas', 'orden.json'), 'utf8'));
orden.forEach(f => require(path.join(B, f)));
fs.writeFileSync(process.argv[2] || '/tmp/pylab_lab.json', JSON.stringify(globalThis.LAB));
console.log('retos', LAB.retos.length, 'lecciones', Object.keys(LAB.lessons).length);
