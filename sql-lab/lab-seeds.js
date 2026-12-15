/* Nuevas bases del Laboratorio de SQL: MLB, Supermercado RD, E-commerce y Clínica.
   Datos sintéticos generados con semilla fija: siempre son los mismos. */
(function (root) {
  'use strict';
  function mulberry(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const Q = v => v === null || v === undefined ? 'NULL' : (typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
  function ins(table, cols, rows) {
    const out = [];
    for (let i = 0; i < rows.length; i += 200) {
      const ch = rows.slice(i, i + 200);
      out.push('INSERT INTO ' + table + ' (' + cols.join(', ') + ') VALUES\n' + ch.map(r => '(' + r.map(Q).join(', ') + ')').join(',\n') + ';');
    }
    return out.join('\n');
  }
  const day = (y, m, d, n) => new Date(Date.UTC(y, m - 1, d) + n * 864e5).toISOString().slice(0, 10);
  const r2 = x => Math.round(x * 100) / 100;
  const pick = (R, a) => a[Math.floor(R() * a.length)];
  const wpick = (R, pairs) => { let s = 0; pairs.forEach(p => s += p[1]); let x = R() * s; for (const p of pairs) { if ((x -= p[1]) < 0) return p[0]; } return pairs[pairs.length - 1][0]; };
  const NOM = ['Luis', 'Carlos', 'José', 'Juan', 'Miguel', 'Pedro', 'Rafael', 'Jorge', 'Andrés', 'Manuel', 'Francisco', 'Ramón', 'Héctor', 'Julio', 'Ángel', 'Daniel', 'Alberto', 'Víctor', 'Félix', 'Ernesto', 'Wilson', 'Eddy', 'Kelvin', 'Yunior', 'Starlin', 'Robinson', 'Freddy', 'Nelson', 'Ronny', 'Ariel'];
  const NOMF = ['María', 'Ana', 'Carmen', 'Rosa', 'Laura', 'Patricia', 'Yolanda', 'Elena', 'Lucía', 'Isabel', 'Daniela', 'Paola', 'Gabriela', 'Yaneris', 'Mariela', 'Noelia', 'Karla', 'Sofía', 'Valeria', 'Ruth', 'Altagracia', 'Esther', 'Mercedes', 'Josefina', 'Indira'];
  const APE = ['Pérez', 'Rodríguez', 'Martínez', 'García', 'Santos', 'Díaz', 'Reyes', 'Peña', 'Cruz', 'Almonte', 'Rosario', 'Núñez', 'Taveras', 'Polanco', 'Guzmán', 'Báez', 'Disla', 'Ventura', 'Mejía', 'Tejada', 'Colón', 'Batista', 'Cabrera', 'Jiménez', 'Ramírez', 'Fernández', 'Medina', 'Hernández', 'Castillo', 'Vásquez', 'Gómez', 'Sánchez', 'Ortiz', 'Valdez', 'Paulino'];

  /* ------------------------------------------------------------------ MLB */
  function seedMLB() {
    const R = mulberry(1987);
    const equipos = [
      [1, 'Yankees', 'NYY', 'Nueva York', 'Americana', 'Este'], [2, 'Red Sox', 'BOS', 'Boston', 'Americana', 'Este'],
      [3, 'Guardians', 'CLE', 'Cleveland', 'Americana', 'Central'], [4, 'Astros', 'HOU', 'Houston', 'Americana', 'Oeste'],
      [5, 'Mariners', 'SEA', 'Seattle', 'Americana', 'Oeste'], [6, 'Mets', 'NYM', 'Nueva York', 'Nacional', 'Este'],
      [7, 'Braves', 'ATL', 'Atlanta', 'Nacional', 'Este'], [8, 'Cubs', 'CHC', 'Chicago', 'Nacional', 'Central'],
      [9, 'Dodgers', 'LAD', 'Los Ángeles', 'Nacional', 'Oeste'], [10, 'Padres', 'SD', 'San Diego', 'Nacional', 'Oeste']
    ];
    const PAIS = [['Estados Unidos', 55], ['República Dominicana', 16], ['Venezuela', 8], ['Cuba', 4], ['Puerto Rico', 4], ['México', 3], ['Japón', 3], ['Colombia', 2], ['Panamá', 2], ['Corea del Sur', 1], ['Curazao', 2]];
    const FIRST = { 'Estados Unidos': ['Mike', 'Jake', 'Tyler', 'Ryan', 'Kyle', 'Josh', 'Matt', 'Chris', 'Brandon', 'Austin', 'Cody', 'Logan', 'Bryce', 'Corey', 'Trevor'], 'Japón': ['Kenta', 'Shota', 'Yuki', 'Daisuke', 'Haruto'], 'Corea del Sur': ['Min-jun', 'Ji-ho', 'Seo-jun'] };
    const LAST = { 'Estados Unidos': ['Smith', 'Johnson', 'Miller', 'Davis', 'Wilson', 'Anderson', 'Taylor', 'Moore', 'Jackson', 'Harris', 'Clark', 'Lewis', 'Walker', 'Hall', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Baker'], 'Japón': ['Tanaka', 'Suzuki', 'Sato', 'Watanabe', 'Ito'], 'Corea del Sur': ['Kim', 'Park', 'Lee'] };
    const POS = ['P', 'P', 'P', 'P', 'P', 'P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
    const jug = []; let jid = 1; const used = new Set();
    equipos.forEach(e => {
      POS.forEach((pos, k) => {
        const pais = wpick(R, PAIS);
        let nombre;
        do {
          const f = FIRST[pais] ? pick(R, FIRST[pais]) : pick(R, NOM);
          const l = LAST[pais] ? pick(R, LAST[pais]) : pick(R, APE);
          nombre = f + ' ' + l;
        } while (used.has(nombre));
        used.add(nombre);
        const nac = day(1988, 1, 1, Math.floor(R() * 4800));
        const sal = R() < 0.08 ? null : Math.round((740000 + Math.pow(R(), 2.6) * 32000000) / 1000) * 1000;
        const mano = pos === 'P' ? (R() < 0.3 ? 'Z' : 'D') : wpick(R, [['D', 60], ['Z', 30], ['A', 10]]);
        jug.push([jid++, nombre, pais, pos, e[0], nac, sal, mano]);
      });
    });
    const byTeam = t => jug.filter(j => j[4] === t);
    const juegos = [], bateo = [], pitcheo = []; let gid = 1;
    for (let d = 0; d < 60; d++) {
      const fecha = day(2026, 4, 1, d * 3);
      const ord = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].sort(() => R() - 0.5);
      for (let g = 0; g < 5; g++) {
        const loc = ord[g * 2], vis = ord[g * 2 + 1];
        let cl = Math.floor(R() * 9), cv = Math.floor(R() * 9);
        if (cl === cv) cl += 1 + Math.floor(R() * 2);
        const asis = 18000 + Math.floor(R() * 30000);
        juegos.push([gid, fecha, loc, vis, cl, cv, asis]);
        [[loc, cl, cv], [vis, cv, cl]].forEach(([t, runs, contra]) => {
          const hitters = byTeam(t).filter(j => j[3] !== 'P').sort(() => R() - 0.5).slice(0, 9);
          let rb = runs; const imp = hitters.map(() => 0);
          while (rb > 0) { imp[Math.floor(R() * 9)]++; rb--; }
          hitters.forEach((h, i) => {
            const ab = 3 + Math.floor(R() * 3);
            let hits = 0; for (let k = 0; k < ab; k++) if (R() < 0.25) hits++;
            if (imp[i] > 0 && hits === 0) hits = 1;
            const hr = hits > 0 && R() < 0.16 + imp[i] * 0.05 ? 1 : 0;
            const dob = hits - hr > 0 && R() < 0.25 ? 1 : 0;
            bateo.push([gid, h[0], ab, hits, dob, hr, imp[i], R() < 0.3 ? 1 : 0, Math.floor(R() * 3)]);
          });
          const ps = byTeam(t).filter(j => j[3] === 'P');
          const st = ps[(gid + t) % ps.length], rel = ps[(gid + t + 3) % ps.length];
          const gano = runs > contra;
          const outsSt = 12 + Math.floor(R() * 10);
          const clSt = Math.min(contra, Math.round(contra * (0.5 + R() * 0.5)));
          pitcheo.push([gid, st[0], r2(Math.floor(outsSt / 3) + (outsSt % 3) / 10), Math.floor(R() * 9), clSt, 2 + Math.floor(R() * 8), Math.floor(R() * 4), gano ? 'G' : 'P']);
          pitcheo.push([gid, rel[0], r2(Math.floor((27 - outsSt) / 3) + ((27 - outsSt) % 3) / 10), Math.floor(R() * 5), contra - clSt, Math.floor(R() * 5), Math.floor(R() * 3), null]);
        });
        gid++;
      }
    }
    return [
      'CREATE TABLE equipos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, abreviatura TEXT, ciudad TEXT, liga TEXT, division TEXT);',
      'CREATE TABLE jugadores (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, pais TEXT, posicion TEXT, equipo_id INTEGER REFERENCES equipos(id), fecha_nacimiento TEXT, salario_usd INTEGER, mano_bateo TEXT);',
      'CREATE TABLE juegos (id INTEGER PRIMARY KEY, fecha TEXT, local_id INTEGER REFERENCES equipos(id), visitante_id INTEGER REFERENCES equipos(id), carreras_local INTEGER, carreras_visitante INTEGER, asistencia INTEGER);',
      'CREATE TABLE bateo (juego_id INTEGER REFERENCES juegos(id), jugador_id INTEGER REFERENCES jugadores(id), turnos INTEGER, hits INTEGER, dobles INTEGER, jonrones INTEGER, impulsadas INTEGER, boletos INTEGER, ponches INTEGER, PRIMARY KEY (juego_id, jugador_id));',
      'CREATE TABLE pitcheo (juego_id INTEGER REFERENCES juegos(id), jugador_id INTEGER REFERENCES jugadores(id), entradas REAL, hits_permitidos INTEGER, carreras_limpias INTEGER, ponches INTEGER, boletos INTEGER, decision TEXT, PRIMARY KEY (juego_id, jugador_id));',
      ins('equipos', ['id', 'nombre', 'abreviatura', 'ciudad', 'liga', 'division'], equipos),
      ins('jugadores', ['id', 'nombre', 'pais', 'posicion', 'equipo_id', 'fecha_nacimiento', 'salario_usd', 'mano_bateo'], jug),
      ins('juegos', ['id', 'fecha', 'local_id', 'visitante_id', 'carreras_local', 'carreras_visitante', 'asistencia'], juegos),
      ins('bateo', ['juego_id', 'jugador_id', 'turnos', 'hits', 'dobles', 'jonrones', 'impulsadas', 'boletos', 'ponches'], bateo),
      ins('pitcheo', ['juego_id', 'jugador_id', 'entradas', 'hits_permitidos', 'carreras_limpias', 'ponches', 'boletos', 'decision'], pitcheo)
    ].join('\n');
  }

  /* -------------------------------------------------------- SUPERMERCADO RD */
  function seedSuper() {
    const R = mulberry(809);
    const tiendas = [
      [1, 'Súper Cibao Centro', 'Santiago', 'Santiago', 1800, '2012-03-15'], [2, 'Súper Cibao Los Jardines', 'Santiago', 'Santiago', 2400, '2016-08-01'],
      [3, 'Súper Cibao Naco', 'Santo Domingo', 'Distrito Nacional', 2600, '2014-11-20'], [4, 'Súper Cibao Los Prados', 'Santo Domingo', 'Distrito Nacional', 1500, '2019-05-10'],
      [5, 'Súper Cibao La Vega', 'La Vega', 'La Vega', 1300, '2018-02-12'], [6, 'Súper Cibao Puerto Plata', 'Puerto Plata', 'Puerto Plata', 1200, '2020-07-01'],
      [7, 'Súper Cibao Moca', 'Moca', 'Espaillat', 900, '2021-10-05'], [8, 'Súper Cibao Higüey', 'Higüey', 'La Altagracia', 1100, '2023-04-18']
    ];
    const cats = [[1, 'Despensa'], [2, 'Bebidas'], [3, 'Lácteos'], [4, 'Carnes'], [5, 'Frutas y vegetales'], [6, 'Limpieza'], [7, 'Cuidado personal'], [8, 'Panadería']];
    const P = [
      ['Arroz selecto 5 lb', 1, 'La Garza', 245], ['Habichuelas rojas 1 lb', 1, 'Goya', 95], ['Aceite de soya 1 l', 1, 'Crisol', 310], ['Azúcar crema 5 lb', 1, 'Central Romana', 210], ['Pasta spaghetti', 1, 'Princesa', 55], ['Salami 1 lb', 4, 'Induveca', 185],
      ['Café molido 1 lb', 1, 'Santo Domingo', 390], ['Avena 400 g', 1, 'Quaker', 125], ['Agua 1 galón', 2, 'Planeta Azul', 65], ['Refresco cola 2 l', 2, 'Red Rock', 110], ['Jugo de naranja 1 l', 2, 'Rica', 140], ['Cerveza 12 oz', 2, 'Presidente', 115],
      ['Malta 12 oz', 2, 'Morena', 60], ['Leche entera 1 l', 3, 'Rica', 98], ['Queso de freír 1 lb', 3, 'Geo', 240], ['Yogur fresa', 3, 'Yoka', 75], ['Mantequilla 1 lb', 3, 'Kerrygold', 420], ['Huevos 30 unid.', 3, 'Huevos del Cibao', 330],
      ['Pollo entero lb', 4, 'Pollo Cibao', 105], ['Carne molida lb', 4, 'Cárnicos RD', 260], ['Chuleta lb', 4, 'Cárnicos RD', 210], ['Longaniza lb', 4, 'Induveca', 230], ['Plátano verde unid.', 5, 'Del campo', 25], ['Guineo maduro lb', 5, 'Del campo', 30],
      ['Aguacate unid.', 5, 'Del campo', 60], ['Tomate lb', 5, 'Del campo', 65], ['Cebolla roja lb', 5, 'Del campo', 70], ['Yuca lb', 5, 'Del campo', 35], ['Detergente 1 kg', 6, 'Ace', 190], ['Cloro 1 galón', 6, 'Mistolín', 150],
      ['Lavaplatos líquido', 6, 'Axion', 120], ['Papel de baño 4 rollos', 6, 'Scott', 165], ['Jabón de baño', 7, 'Protex', 70], ['Pasta dental', 7, 'Colgate', 135], ['Champú 400 ml', 7, 'Sedal', 260], ['Desodorante', 7, 'Rexona', 210],
      ['Pan de agua unid.', 8, 'Panadería propia', 10], ['Pan sobao', 8, 'Panadería propia', 85], ['Galletas de soda', 8, 'Guarina', 55], ['Bizcocho mediano', 8, 'Panadería propia', 650]
    ];
    const productos = P.map((p, i) => [i + 1, p[0], p[1], p[2], p[3], r2(p[3] * (0.62 + R() * 0.2))]);
    const clientes = []; for (let i = 1; i <= 260; i++) {
      const fem = R() < 0.52; const n = (fem ? pick(R, NOMF) : pick(R, NOM)) + ' ' + pick(R, APE) + ' ' + pick(R, APE);
      const ciudad = pick(R, ['Santiago', 'Santiago', 'Santo Domingo', 'Santo Domingo', 'La Vega', 'Puerto Plata', 'Moca', 'Higüey']);
      const reg = day(2020, 1, 1, Math.floor(R() * 2400));
      const nivel = wpick(R, [['Bronce', 55], ['Plata', 30], ['Oro', 15]]);
      const email = R() < 0.18 ? null : n.split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '.' + n.split(' ')[1].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + i + '@correo.com';
      clientes.push([i, n, ciudad, reg, nivel, email]);
    }
    const ventas = [], det = []; let vid = 1;
    for (let k = 0; k < 2600; k++) {
      const t = wpick(R, [[1, 16], [2, 18], [3, 20], [4, 11], [5, 10], [6, 9], [7, 7], [8, 9]]);
      const fecha = day(2026, 1, 1, Math.floor(R() * 334));
      const hora = String(7 + Math.floor(R() * 14)).padStart(2, '0') + ':' + String(Math.floor(R() * 60)).padStart(2, '0');
      const cli = R() < 0.32 ? null : 1 + Math.floor(R() * 240);
      const mp = wpick(R, [['Efectivo', 45], ['Tarjeta', 42], ['Transferencia', 13]]);
      ventas.push([vid, t, cli, fecha, hora, mp]);
      const n = 1 + Math.floor(R() * 5); const pool = productos.map(p => p[0]);
      for (let j = 0; j < n; j++) {
        const pid = pool.splice(Math.floor(R() * pool.length), 1)[0]; const pr = productos[pid - 1];
        const mes = Number(fecha.slice(5, 7)); const precio = r2(pr[4] * (1 + (mes - 1) * 0.004));
        det.push([vid, pid, 1 + Math.floor(Math.pow(R(), 2) * 6), precio, wpick(R, [[0, 80], [0.05, 12], [0.1, 8]])]);
      }
      vid++;
    }
    ventas.sort((a, b) => a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : (a[4] < b[4] ? -1 : 1));
    const remap = {}; ventas.forEach((v, i) => { remap[v[0]] = i + 1; v[0] = i + 1; });
    det.forEach(d => { d[0] = remap[d[0]]; }); det.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const inv = []; tiendas.forEach(t => productos.forEach(p => inv.push([t[0], p[0], Math.floor(R() * 220), 20 + Math.floor(R() * 4) * 10])));
    return [
      'CREATE TABLE tiendas (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT, provincia TEXT, metros2 INTEGER, fecha_apertura TEXT);',
      'CREATE TABLE categorias (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL);',
      'CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, categoria_id INTEGER REFERENCES categorias(id), marca TEXT, precio REAL, costo REAL);',
      'CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT, fecha_registro TEXT, nivel TEXT, email TEXT);',
      'CREATE TABLE ventas (id INTEGER PRIMARY KEY, tienda_id INTEGER REFERENCES tiendas(id), cliente_id INTEGER REFERENCES clientes(id), fecha TEXT, hora TEXT, metodo_pago TEXT);',
      'CREATE TABLE venta_detalle (venta_id INTEGER REFERENCES ventas(id), producto_id INTEGER REFERENCES productos(id), cantidad INTEGER, precio_unitario REAL, descuento REAL, PRIMARY KEY (venta_id, producto_id));',
      'CREATE TABLE inventario (tienda_id INTEGER REFERENCES tiendas(id), producto_id INTEGER REFERENCES productos(id), stock INTEGER, punto_reorden INTEGER, PRIMARY KEY (tienda_id, producto_id));',
      ins('tiendas', ['id', 'nombre', 'ciudad', 'provincia', 'metros2', 'fecha_apertura'], tiendas),
      ins('categorias', ['id', 'nombre'], cats),
      ins('productos', ['id', 'nombre', 'categoria_id', 'marca', 'precio', 'costo'], productos),
      ins('clientes', ['id', 'nombre', 'ciudad', 'fecha_registro', 'nivel', 'email'], clientes),
      ins('ventas', ['id', 'tienda_id', 'cliente_id', 'fecha', 'hora', 'metodo_pago'], ventas),
      ins('venta_detalle', ['venta_id', 'producto_id', 'cantidad', 'precio_unitario', 'descuento'], det),
      ins('inventario', ['tienda_id', 'producto_id', 'stock', 'punto_reorden'], inv)
    ].join('\n');
  }

  /* -------------------------------------------------------------- E-COMMERCE */
  function seedEcom() {
    const R = mulberry(4242);
    const paises = [['República Dominicana', 30], ['Colombia', 18], ['México', 17], ['Perú', 10], ['Chile', 8], ['Estados Unidos', 10], ['España', 7]];
    const clientes = [];
    for (let i = 1; i <= 240; i++) {
      const fem = R() < 0.5; const f = fem ? pick(R, NOMF) : pick(R, NOM); const a = pick(R, APE);
      let mail = (f + '.' + a).normalize('NFD').replace(/[̀-ͯ]/g, '') + i + '@' + pick(R, ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com']);
      if (R() < 0.15) mail = '  ' + mail.toUpperCase() + ' ';
      else mail = mail.toLowerCase();
      clientes.push([i, f + ' ' + a, mail, wpick(R, paises), day(2024, 1, 1, Math.floor(R() * 900))]);
    }
    const PR = [['Audífonos inalámbricos', 'Electrónica', 2450], ['Teclado mecánico', 'Electrónica', 3900], ['Mouse ergonómico', 'Electrónica', 1350], ['Monitor 27 pulg', 'Electrónica', 15800], ['Cargador rápido USB-C', 'Electrónica', 890], ['Bocina portátil', 'Electrónica', 3200], ['Reloj inteligente', 'Electrónica', 7600], ['Cámara web HD', 'Electrónica', 2100],
      ['Juego de sábanas', 'Hogar', 2300], ['Licuadora', 'Hogar', 4100], ['Cafetera', 'Hogar', 3600], ['Juego de ollas', 'Hogar', 6900], ['Lámpara de escritorio', 'Hogar', 1650], ['Organizador de closet', 'Hogar', 1200],
      ['Tenis para correr', 'Deportes', 5200], ['Esterilla de yoga', 'Deportes', 1400], ['Mancuernas 10 lb', 'Deportes', 2800], ['Botella térmica', 'Deportes', 950], ['Bicicleta estática', 'Deportes', 18500],
      ['Camisa de lino', 'Moda', 1900], ['Jeans clásicos', 'Moda', 2400], ['Gorra deportiva', 'Moda', 780], ['Mochila urbana', 'Moda', 2650], ['Lentes de sol', 'Moda', 1750],
      ['Libro: SQL para análisis', 'Libros', 1450], ['Libro: Python desde cero', 'Libros', 1600], ['Libro: Estadística básica', 'Libros', 1250], ['Libro: Power BI práctico', 'Libros', 1550], ['Libro: Hábitos atómicos', 'Libros', 990], ['Libro: El arte de la guerra', 'Libros', 650]];
    const productos = PR.map((p, i) => [i + 1, p[0], p[1], p[2], R() < 0.12 ? 0 : 1]);
    const pedidos = [], items = [], envios = [], devol = [], res = []; let pid = 1, did = 1, rid = 1;
    for (let k = 0; k < 1400; k++) {
      const cli = 1 + Math.floor(Math.pow(R(), 1.6) * 240);
      const reg = clientes[cli - 1][4];
      const fecha = day(Number(reg.slice(0, 4)), Number(reg.slice(5, 7)), Number(reg.slice(8, 10)), 1 + Math.floor(R() * 330));
      if (fecha > '2026-11-30') continue;
      const est = fecha > '2026-11-22' ? wpick(R, [['Pendiente', 50], ['Enviado', 50]]) : wpick(R, [['Entregado', 82], ['Cancelado', 9], ['Devuelto', 9]]);
      const canal = wpick(R, [['Web', 55], ['App', 45]]);
      const cup = R() < 0.2 ? pick(R, ['BIENVENIDA10', 'VERANO15', 'BLACKFRIDAY25']) : null;
      pedidos.push([pid, cli, fecha, est, canal, cup]);
      const n = 1 + Math.floor(Math.pow(R(), 2) * 4); const pool = productos.map(p => p[0]);
      const mine = [];
      for (let j = 0; j < n; j++) { const p = pool.splice(Math.floor(R() * pool.length), 1)[0]; mine.push(p); items.push([pid, p, 1 + Math.floor(Math.pow(R(), 3) * 3), r2(productos[p - 1][3] * (0.92 + R() * 0.12))]); }
      if (est !== 'Pendiente' && est !== 'Cancelado') {
        const fe = day(Number(fecha.slice(0, 4)), Number(fecha.slice(5, 7)), Number(fecha.slice(8, 10)), 1 + Math.floor(R() * 2));
        const tr = wpick(R, [['DHL', 30], ['FedEx', 25], ['Caribe Express', 25], ['Correo local', 20]]);
        const ent = est === 'Enviado' ? null : day(Number(fe.slice(0, 4)), Number(fe.slice(5, 7)), Number(fe.slice(8, 10)), (tr === 'Correo local' ? 4 : 2) + Math.floor(R() * 6));
        envios.push([pid, tr, fe, ent]);
        if (est === 'Devuelto') devol.push([did++, pid, mine[0], pick(R, ['Talla incorrecta', 'Producto dañado', 'No era lo esperado', 'Llegó tarde']), day(Number(ent.slice(0, 4)), Number(ent.slice(5, 7)), Number(ent.slice(8, 10)), 2 + Math.floor(R() * 10))]);
        if (est === 'Entregado' && R() < 0.4) res.push([rid++, mine[0], cli, wpick(R, [[5, 45], [4, 28], [3, 12], [2, 7], [1, 8]]), ent, R() < 0.35 ? null : pick(R, ['Excelente calidad', 'Llegó rápido', 'Buen precio', 'Cumple lo prometido', 'Podría ser mejor', 'No lo recomiendo'])]);
      }
      pid++;
    }
    productos.push([31, 'Tableta gráfica', 'Electrónica', 5400, 1], [32, 'Silla ergonómica', 'Hogar', 12900, 1]);
    return [
      'CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, email TEXT, pais TEXT, fecha_registro TEXT);',
      'CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, categoria TEXT, precio REAL, activo INTEGER);',
      'CREATE TABLE pedidos (id INTEGER PRIMARY KEY, cliente_id INTEGER REFERENCES clientes(id), fecha TEXT, estado TEXT, canal TEXT, cupon TEXT);',
      'CREATE TABLE pedido_items (pedido_id INTEGER REFERENCES pedidos(id), producto_id INTEGER REFERENCES productos(id), cantidad INTEGER, precio_unitario REAL, PRIMARY KEY (pedido_id, producto_id));',
      'CREATE TABLE envios (pedido_id INTEGER PRIMARY KEY REFERENCES pedidos(id), transportista TEXT, fecha_envio TEXT, fecha_entrega TEXT);',
      'CREATE TABLE devoluciones (id INTEGER PRIMARY KEY, pedido_id INTEGER REFERENCES pedidos(id), producto_id INTEGER REFERENCES productos(id), motivo TEXT, fecha TEXT);',
      'CREATE TABLE resenas (id INTEGER PRIMARY KEY, producto_id INTEGER REFERENCES productos(id), cliente_id INTEGER REFERENCES clientes(id), estrellas INTEGER, fecha TEXT, comentario TEXT);',
      ins('clientes', ['id', 'nombre', 'email', 'pais', 'fecha_registro'], clientes),
      ins('productos', ['id', 'nombre', 'categoria', 'precio', 'activo'], productos),
      ins('pedidos', ['id', 'cliente_id', 'fecha', 'estado', 'canal', 'cupon'], pedidos),
      ins('pedido_items', ['pedido_id', 'producto_id', 'cantidad', 'precio_unitario'], items),
      ins('envios', ['pedido_id', 'transportista', 'fecha_envio', 'fecha_entrega'], envios),
      ins('devoluciones', ['id', 'pedido_id', 'producto_id', 'motivo', 'fecha'], devol),
      ins('resenas', ['id', 'producto_id', 'cliente_id', 'estrellas', 'fecha', 'comentario'], res)
    ].join('\n');
  }

  /* ----------------------------------------------------------------- CLÍNICA */
  function seedClinica() {
    const R = mulberry(311);
    const esp = [['Medicina general', 1500], ['Pediatría', 2000], ['Cardiología', 3500], ['Ginecología', 2800], ['Dermatología', 2500], ['Traumatología', 3000], ['Endocrinología', 3200], ['Neumología', 3000]];
    const med = []; let mid = 1;
    med.push([mid++, 'Dra. Altagracia Medina', 'Medicina general', null, '2008-02-01', 1800]);
    esp.forEach(([e, t], k) => {
      const n = e === 'Medicina general' ? 3 : 2;
      const head = mid;
      for (let j = 0; j < n; j++) {
        const fem = R() < 0.5; const nombre = (fem ? 'Dra. ' + pick(R, NOMF) : 'Dr. ' + pick(R, NOM)) + ' ' + pick(R, APE);
        med.push([mid, nombre, e, j === 0 ? 1 : head, day(2010, 1, 1, Math.floor(R() * 5000)), t + (j === 0 ? 300 : 0)]);
        mid++;
      }
    });
    const ars = [['ARS Humano', 25], ['SENASA', 30], ['ARS Universal', 15], ['ARS Palic', 10], [null, 20]];
    const prov = ['Santiago', 'Santiago', 'Santiago', 'Espaillat', 'La Vega', 'Puerto Plata', 'Valverde', 'Distrito Nacional'];
    const pac = [];
    for (let i = 1; i <= 380; i++) {
      const fem = R() < 0.55; const nombre = (fem ? pick(R, NOMF) : pick(R, NOM)) + ' ' + pick(R, APE) + ' ' + pick(R, APE);
      pac.push([i, nombre, fem ? 'F' : 'M', day(1940, 1, 1, Math.floor(R() * 30000)), pick(R, prov), wpick(R, ars)]);
    }
    const DX = { 'Medicina general': [['J06', 'Infección respiratoria aguda'], ['A09', 'Gastroenteritis'], ['I10', 'Hipertensión esencial'], ['R51', 'Cefalea']], 'Pediatría': [['J06', 'Infección respiratoria aguda'], ['A09', 'Gastroenteritis'], ['J45', 'Asma']], 'Cardiología': [['I10', 'Hipertensión esencial'], ['I25', 'Cardiopatía isquémica'], ['I48', 'Fibrilación auricular']], 'Ginecología': [['N76', 'Vaginitis'], ['Z34', 'Control de embarazo'], ['N92', 'Menstruación irregular']], 'Dermatología': [['L70', 'Acné'], ['L20', 'Dermatitis atópica'], ['B35', 'Micosis']], 'Traumatología': [['M54', 'Dolor de espalda'], ['S93', 'Esguince de tobillo'], ['M17', 'Artrosis de rodilla']], 'Endocrinología': [['E11', 'Diabetes tipo 2'], ['E03', 'Hipotiroidismo'], ['E66', 'Obesidad']], 'Neumología': [['J45', 'Asma'], ['J44', 'EPOC'], ['J18', 'Neumonía']] };
    const citas = [], dx = [], fac = []; let cid = 1, did = 1;
    for (let k = 0; k < 2200; k++) {
      const p = pac[Math.floor(Math.pow(R(), 1.3) * pac.length)];
      const edad = 2026 - Number(p[3].slice(0, 4));
      const adultos = med.filter(x => x[2] !== 'Pediatría' && !(x[2] === 'Ginecología' && p[2] === 'M'));
      const m = edad < 15 ? med.filter(x => x[2] === 'Pediatría')[Math.floor(R() * 2)] : (R() < 0.35 ? med.filter(x => x[2] === 'Medicina general')[Math.floor(R() * 4)] : adultos[Math.floor(R() * adultos.length)]);
      const fecha = day(2026, 1, 5, Math.floor(R() * 345));
      const hora = String(8 + Math.floor(R() * 9)).padStart(2, '0') + ':' + pick(R, ['00', '20', '40']);
      const est = fecha > '2026-12-14' ? 'Programada' : wpick(R, [['Completada', 80], ['Cancelada', 11], ['No asistió', 9]]);
      citas.push([cid, p[0], m[0], fecha, hora, est]);
      if (est === 'Completada') {
        const d = pick(R, DX[m[2]]); dx.push([did++, cid, d[0], d[1]]);
        const monto = m[5] + (R() < 0.3 ? pick(R, [800, 1200, 2500, 4500]) : 0);
        const cub = p[5] ? r2(monto * (0.5 + Math.floor(R() * 4) * 0.1)) : 0;
        const pag = R() < 0.88 ? 1 : 0;
        fac.push([cid, cid, monto, cub, pag, pag ? day(Number(fecha.slice(0, 4)), Number(fecha.slice(5, 7)), Number(fecha.slice(8, 10)), Math.floor(R() * 20)) : null]);
      }
      cid++;
    }
    citas.sort((a, b) => a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : (a[4] < b[4] ? -1 : a[4] > b[4] ? 1 : a[0] - b[0]));
    const map = {}; citas.forEach((c, i) => { map[c[0]] = i + 1; c[0] = i + 1; });
    dx.forEach(d => d[1] = map[d[1]]); dx.sort((a, b) => a[1] - b[1]); dx.forEach((d, i) => d[0] = i + 1);
    fac.forEach(f => { f[1] = map[f[1]]; }); fac.sort((a, b) => a[1] - b[1]); fac.forEach((f, i) => f[0] = i + 1);
    return [
      'CREATE TABLE medicos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, especialidad TEXT, jefe_id INTEGER REFERENCES medicos(id), fecha_ingreso TEXT, tarifa_consulta REAL);',
      'CREATE TABLE pacientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, sexo TEXT, fecha_nacimiento TEXT, provincia TEXT, aseguradora TEXT);',
      'CREATE TABLE citas (id INTEGER PRIMARY KEY, paciente_id INTEGER REFERENCES pacientes(id), medico_id INTEGER REFERENCES medicos(id), fecha TEXT, hora TEXT, estado TEXT);',
      'CREATE TABLE diagnosticos (id INTEGER PRIMARY KEY, cita_id INTEGER REFERENCES citas(id), codigo_cie TEXT, descripcion TEXT);',
      'CREATE TABLE facturas (id INTEGER PRIMARY KEY, cita_id INTEGER REFERENCES citas(id), monto REAL, cubierto_seguro REAL, pagada INTEGER, fecha_pago TEXT);',
      ins('medicos', ['id', 'nombre', 'especialidad', 'jefe_id', 'fecha_ingreso', 'tarifa_consulta'], med),
      ins('pacientes', ['id', 'nombre', 'sexo', 'fecha_nacimiento', 'provincia', 'aseguradora'], pac),
      ins('citas', ['id', 'paciente_id', 'medico_id', 'fecha', 'hora', 'estado'], citas),
      ins('diagnosticos', ['id', 'cita_id', 'codigo_cie', 'descripcion'], dx),
      ins('facturas', ['id', 'cita_id', 'monto', 'cubierto_seguro', 'pagada', 'fecha_pago'], fac)
    ].join('\n');
  }

  root.LABSEEDS = { mlb: seedMLB, super: seedSuper, ecom: seedEcom, clinica: seedClinica };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LABSEEDS;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
