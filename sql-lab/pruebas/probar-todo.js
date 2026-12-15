/* Prueba completa: cada reto se resuelve con su solución, ninguno queda vacío,
   un script vacío no aprueba retos de modificación y todos los ejemplos corren. */
const initSqlJs=require('sql.js'); global.LAB=undefined;
const path=require('path'); const B=path.join(__dirname,'..')+'/'; require(B+'datos/util.js');
for(const k of ['mlb','super','ecom','clinica','banco','rrhh','acero']) require(B+'datos/'+k+'.js');
['retos/acero-rrhh-banco.js','retos/mlb-super-ecom-clinica.js','retos/avanzados.js','lecciones/lecciones.js','retos/entrevista.js'].concat(['retos/senior.js','lecciones/senior.js','lecciones/glosario.js']).forEach(f=>require(B+f));
const E=require(B+'motor/motor.js'); const LAB=global.LAB; const only=process.argv[2];
initSqlJs().then(SQL=>{ let n=0,f=0; const t0=Date.now(); const ids=new Set();
 for(const k of LAB.order){ if(only&&only!=='v'&&only!==k) continue; for(const q of LAB.dbs[k].preguntas){ n++;
   if(ids.has(q.id)){f++;console.log('DUP',q.id)} ids.add(q.id);
   const sol=q.expected||q.solution; const r=E.verify(SQL,k,q,sol); if(!r.ok){f++;console.log('FAIL',q.id,r.msg); continue;}
   if(q.expected){ const db=E.makeDb(SQL,k); const res=E.lastResult(db.exec(q.expected)); const rows=res?res.values.length:0; db.close();
     if(rows===0){f++;console.log('EMPTY',q.id);} else if(process.argv.includes('v')) console.log(q.id,rows); }
   else { const r2=E.verify(SQL,k,q,'SELECT 1;'); if(r2.ok){f++;console.log('NOOP-PASS',q.id)} }
 }}
 for(const [k,l] of Object.entries(LAB.lessons)){ (l.ejemplos||[]).forEach((e,i)=>{ if(only&&only!=='v'&&only!==e.db) return; const db=E.makeDb(SQL,e.db); try{ db.exec(e.sql); if(e.falla){f++;console.log('SHOULD FAIL',k,i)} }catch(x){ if(!e.falla){ f++; console.log('LESSON',k,i,x.message) } } db.close(); }) }
 const tk=LAB.topics.map(t=>t[0]); for(const p of LAB.path) for(const it of p.items) if(!LAB.lessons[it]) {f++;console.log('NO LESSON',it);}
 for(const t of tk) if(!LAB.lessons[t]) {f++;console.log('NO LESSON FOR TOPIC',t);}
 console.log(n,'retos',Object.keys(LAB.lessons).length,'lecciones',f,'problemas',Date.now()-t0,'ms');});
