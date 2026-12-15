/* ============================================================
   datos/mlb.js — Base "Béisbol MLB"
   Temporada 2026 de ejemplo: 30 equipos, ~780 jugadores,
   2,430 juegos (162 por equipo) y estadísticas por juego.
   Los nombres de los equipos son reales; los jugadores y los
   números son inventados.
   ============================================================ */
(function (root) {
  'use strict';
  function crear(db, U) {
    const R = U.semilla(1987);
    const equipos = [
      [1, 'Yankees', 'NYY', 'Nueva York', 'Americana', 'Este'], [2, 'Red Sox', 'BOS', 'Boston', 'Americana', 'Este'],
      [3, 'Guardians', 'CLE', 'Cleveland', 'Americana', 'Central'], [4, 'Astros', 'HOU', 'Houston', 'Americana', 'Oeste'],
      [5, 'Mariners', 'SEA', 'Seattle', 'Americana', 'Oeste'], [6, 'Mets', 'NYM', 'Nueva York', 'Nacional', 'Este'],
      [7, 'Braves', 'ATL', 'Atlanta', 'Nacional', 'Este'], [8, 'Cubs', 'CHC', 'Chicago', 'Nacional', 'Central'],
      [9, 'Dodgers', 'LAD', 'Los Ángeles', 'Nacional', 'Oeste'], [10, 'Padres', 'SD', 'San Diego', 'Nacional', 'Oeste'],
      [11, 'Orioles', 'BAL', 'Baltimore', 'Americana', 'Este'], [12, 'Rays', 'TB', 'Tampa Bay', 'Americana', 'Este'],
      [13, 'Blue Jays', 'TOR', 'Toronto', 'Americana', 'Este'], [14, 'White Sox', 'CWS', 'Chicago', 'Americana', 'Central'],
      [15, 'Tigers', 'DET', 'Detroit', 'Americana', 'Central'], [16, 'Royals', 'KC', 'Kansas City', 'Americana', 'Central'],
      [17, 'Twins', 'MIN', 'Minnesota', 'Americana', 'Central'], [18, 'Athletics', 'ATH', 'Sacramento', 'Americana', 'Oeste'],
      [19, 'Angels', 'LAA', 'Anaheim', 'Americana', 'Oeste'], [20, 'Rangers', 'TEX', 'Texas', 'Americana', 'Oeste'],
      [21, 'Phillies', 'PHI', 'Filadelfia', 'Nacional', 'Este'], [22, 'Marlins', 'MIA', 'Miami', 'Nacional', 'Este'],
      [23, 'Nationals', 'WSH', 'Washington', 'Nacional', 'Este'], [24, 'Brewers', 'MIL', 'Milwaukee', 'Nacional', 'Central'],
      [25, 'Cardinals', 'STL', 'San Luis', 'Nacional', 'Central'], [26, 'Reds', 'CIN', 'Cincinnati', 'Nacional', 'Central'],
      [27, 'Pirates', 'PIT', 'Pittsburgh', 'Nacional', 'Central'], [28, 'Giants', 'SF', 'San Francisco', 'Nacional', 'Oeste'],
      [29, 'Diamondbacks', 'AZ', 'Arizona', 'Nacional', 'Oeste'], [30, 'Rockies', 'COL', 'Colorado', 'Nacional', 'Oeste']
    ];
    const PAIS = [['Estados Unidos', 55], ['República Dominicana', 16], ['Venezuela', 8], ['Cuba', 4], ['Puerto Rico', 4], ['México', 3], ['Japón', 3], ['Colombia', 2], ['Panamá', 2], ['Corea del Sur', 1], ['Curazao', 2]];
    const NOM_EU = ['Mike', 'Jake', 'Tyler', 'Ryan', 'Kyle', 'Josh', 'Matt', 'Chris', 'Brandon', 'Austin', 'Cody', 'Logan', 'Bryce', 'Corey', 'Trevor', 'Zach', 'Nick', 'Evan', 'Dylan', 'Mason', 'Hunter', 'Cole', 'Blake', 'Shane'];
    const APE_EU = ['Smith', 'Johnson', 'Miller', 'Davis', 'Wilson', 'Anderson', 'Taylor', 'Moore', 'Jackson', 'Harris', 'Clark', 'Lewis', 'Walker', 'Hall', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Baker', 'Adams', 'Nelson', 'Carter', 'Mitchell', 'Roberts', 'Turner', 'Phillips', 'Campbell', 'Parker', 'Evans'];
    const NOM_JP = ['Kenta', 'Shota', 'Yuki', 'Daisuke', 'Haruto', 'Ren', 'Sota'], APE_JP = ['Tanaka', 'Suzuki', 'Sato', 'Watanabe', 'Ito', 'Yamamoto', 'Kobayashi'];
    const NOM_KR = ['Min-jun', 'Ji-ho', 'Seo-jun', 'Do-yun'], APE_KR = ['Kim', 'Park', 'Lee', 'Choi'];
    const POS = ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'C', 'C', '1B', '2B', '3B', 'SS', 'SS', 'LF', 'CF', 'RF', 'DH', '2B', 'CF'];
    const jug = [], usados = new Set(); let jid = 1;
    equipos.forEach(e => POS.forEach(pos => {
      const pais = U.elegirPeso(R, PAIS); let nombre;
      do {
        if (pais === 'Estados Unidos') nombre = U.elegir(R, NOM_EU) + ' ' + U.elegir(R, APE_EU);
        else if (pais === 'Japón') nombre = U.elegir(R, NOM_JP) + ' ' + U.elegir(R, APE_JP);
        else if (pais === 'Corea del Sur') nombre = U.elegir(R, NOM_KR) + ' ' + U.elegir(R, APE_KR);
        else nombre = U.elegir(R, U.NOMBRES_H) + ' ' + U.elegir(R, U.APELLIDOS);
      } while (usados.has(nombre));
      usados.add(nombre);
      const sal = R() < 0.06 ? null : Math.round((740000 + Math.pow(R(), 2.8) * 34000000) / 1000) * 1000;
      const mano = pos === 'P' ? (R() < 0.3 ? 'Z' : 'D') : U.elegirPeso(R, [['D', 60], ['Z', 30], ['A', 10]]);
      jug.push([jid++, nombre, pais, pos, e[0], U.dia(1988, 1, 1, Math.floor(R() * 5200)), sal, mano]);
    }));
    const porEquipo = {}; jug.forEach(j => { (porEquipo[j[4]] = porEquipo[j[4]] || []).push(j); });
    const fuerza = {}; equipos.forEach(e => { fuerza[e[0]] = 0.85 + R() * 0.3; });
    const juegos = [], bateo = [], pitcheo = [];
    let gid = 1;
    for (let d = 0; d < 162; d++) {
      const fecha = U.dia(2026, 3, 26, Math.floor(d * 184 / 162));
      const orden = equipos.map(e => e[0]).sort(() => R() - 0.5);
      for (let g = 0; g < 15; g++) {
        const loc = orden[g * 2], vis = orden[g * 2 + 1];
        let cl = Math.floor(R() * 9 * fuerza[loc] + R() * 1.2), cv = Math.floor(R() * 9 * fuerza[vis]);
        if (cl === cv) cl += 1 + Math.floor(R() * 2);
        juegos.push([gid, fecha, loc, vis, cl, cv, 15000 + Math.floor(R() * 33000)]);
        [[loc, cl, cv], [vis, cv, cl]].forEach(([t, carreras, contra]) => {
          const bateadores = porEquipo[t].filter(j => j[3] !== 'P').sort(() => R() - 0.5).slice(0, 9);
          const imp = bateadores.map(() => 0); let rb = carreras;
          while (rb > 0) { imp[Math.floor(R() * 9)]++; rb--; }
          bateadores.forEach((b, i) => {
            const turnos = 3 + Math.floor(R() * 3); let hits = 0;
            for (let k = 0; k < turnos; k++) if (R() < 0.245) hits++;
            if (imp[i] > 0 && hits === 0) hits = 1;
            const hr = hits > 0 && R() < 0.14 + imp[i] * 0.05 ? 1 : 0;
            const dob = hits - hr > 0 && R() < 0.25 ? 1 : 0;
            bateo.push([gid, b[0], turnos, hits, dob, hr, imp[i], R() < 0.3 ? 1 : 0, Math.floor(R() * 3)]);
          });
          const lanz = porEquipo[t].filter(j => j[3] === 'P');
          const abridor = lanz[(gid + t) % 5], relevo = lanz[5 + ((gid + t) % 8)];
          const outs = 12 + Math.floor(R() * 10), cla = Math.min(contra, Math.round(contra * (0.5 + R() * 0.5)));
          pitcheo.push([gid, abridor[0], U.r2(Math.floor(outs / 3) + (outs % 3) / 10), Math.floor(R() * 9), cla, 2 + Math.floor(R() * 8), Math.floor(R() * 4), carreras > contra ? 'G' : 'P']);
          pitcheo.push([gid, relevo[0], U.r2(Math.floor((27 - outs) / 3) + ((27 - outs) % 3) / 10), Math.floor(R() * 5), contra - cla, Math.floor(R() * 5), Math.floor(R() * 3), null]);
        });
        gid++;
      }
    }
    U.cargar(db, 'CREATE TABLE equipos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, abreviatura TEXT, ciudad TEXT, liga TEXT, division TEXT)', 'equipos', ['id', 'nombre', 'abreviatura', 'ciudad', 'liga', 'division'], equipos);
    U.cargar(db, 'CREATE TABLE jugadores (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, pais TEXT, posicion TEXT, equipo_id INTEGER REFERENCES equipos(id), fecha_nacimiento TEXT, salario_usd INTEGER, mano_bateo TEXT)', 'jugadores', ['id', 'nombre', 'pais', 'posicion', 'equipo_id', 'fecha_nacimiento', 'salario_usd', 'mano_bateo'], jug);
    U.cargar(db, 'CREATE TABLE juegos (id INTEGER PRIMARY KEY, fecha TEXT, local_id INTEGER REFERENCES equipos(id), visitante_id INTEGER REFERENCES equipos(id), carreras_local INTEGER, carreras_visitante INTEGER, asistencia INTEGER)', 'juegos', ['id', 'fecha', 'local_id', 'visitante_id', 'carreras_local', 'carreras_visitante', 'asistencia'], juegos);
    U.cargar(db, 'CREATE TABLE bateo (juego_id INTEGER REFERENCES juegos(id), jugador_id INTEGER REFERENCES jugadores(id), turnos INTEGER, hits INTEGER, dobles INTEGER, jonrones INTEGER, impulsadas INTEGER, boletos INTEGER, ponches INTEGER, PRIMARY KEY (juego_id, jugador_id))', 'bateo', ['juego_id', 'jugador_id', 'turnos', 'hits', 'dobles', 'jonrones', 'impulsadas', 'boletos', 'ponches'], bateo);
    U.cargar(db, 'CREATE TABLE pitcheo (juego_id INTEGER REFERENCES juegos(id), jugador_id INTEGER REFERENCES jugadores(id), entradas REAL, hits_permitidos INTEGER, carreras_limpias INTEGER, ponches INTEGER, boletos INTEGER, decision TEXT, PRIMARY KEY (juego_id, jugador_id))', 'pitcheo', ['juego_id', 'jugador_id', 'entradas', 'hits_permitidos', 'carreras_limpias', 'ponches', 'boletos', 'decision'], pitcheo);
  }
  root.LABDATOS = root.LABDATOS || {};
  root.LABDATOS.mlb = { nombre: 'Béisbol MLB', color: '#FF4D8D', tablas: 5, resumen: 'Temporada 2026 de ejemplo: 30 equipos, 780 jugadores, 2,430 juegos y estadísticas de bateo y pitcheo por juego.', crear };
})(typeof window !== 'undefined' ? window : globalThis);
