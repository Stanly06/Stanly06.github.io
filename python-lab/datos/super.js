/* ============================================================
   datos/super.js — Base "Supermercado RD"
   Cadena de 25 tiendas en República Dominicana durante 2026:
   ~230 productos, 6,000 clientes de fidelidad, 60,000 ventas
   (~180,000 líneas de detalle) e inventario por tienda.
   Trae "suciedad" real a propósito: ventas sin cliente (NULL),
   correos vacíos y ciudades escritas de varias formas.
   ============================================================ */
(function (root) {
  'use strict';
  function crear(db, U) {
    const R = U.semilla(809);
    const T = [
      ['Centro', 'Santiago', 'Santiago', 1800, '2012-03-15'], ['Los Jardines', 'Santiago', 'Santiago', 2400, '2016-08-01'],
      ['Naco', 'Santo Domingo', 'Distrito Nacional', 2600, '2014-11-20'], ['Los Prados', 'Santo Domingo', 'Distrito Nacional', 1500, '2019-05-10'],
      ['La Vega', 'La Vega', 'La Vega', 1300, '2018-02-12'], ['Puerto Plata', 'Puerto Plata', 'Puerto Plata', 1200, '2020-07-01'],
      ['Moca', 'Moca', 'Espaillat', 900, '2021-10-05'], ['Higüey', 'Higüey', 'La Altagracia', 1100, '2023-04-18'],
      ['Bella Vista', 'Santiago', 'Santiago', 2100, '2017-06-09'], ['Villa Olga', 'Santiago', 'Santiago', 1400, '2022-01-20'],
      ['Piantini', 'Santo Domingo', 'Distrito Nacional', 2800, '2013-09-02'], ['Av. Venezuela', 'Santo Domingo Este', 'Santo Domingo', 2000, '2015-04-14'],
      ['Herrera', 'Santo Domingo Oeste', 'Santo Domingo', 1700, '2018-11-30'], ['San Isidro', 'Santo Domingo Este', 'Santo Domingo', 1600, '2024-03-01'],
      ['Bonao', 'Bonao', 'Monseñor Nouel', 1000, '2019-08-22'], ['San Francisco', 'San Francisco de Macorís', 'Duarte', 1500, '2016-02-11'],
      ['Mao', 'Mao', 'Valverde', 800, '2022-07-07'], ['Navarrete', 'Villa Bisonó', 'Santiago', 700, '2025-02-15'],
      ['La Romana', 'La Romana', 'La Romana', 1700, '2017-12-05'], ['San Pedro', 'San Pedro de Macorís', 'San Pedro de Macorís', 1400, '2020-10-10'],
      ['Baní', 'Baní', 'Peravia', 1000, '2021-05-25'], ['San Cristóbal', 'San Cristóbal', 'San Cristóbal', 1500, '2018-04-04'],
      ['Punta Cana', 'Punta Cana', 'La Altagracia', 2200, '2023-11-11'], ['Jarabacoa', 'Jarabacoa', 'La Vega', 650, '2025-06-01'],
      ['Cotuí', 'Cotuí', 'Sánchez Ramírez', 750, '2024-09-09']
    ];
    const tiendas = T.map((t, i) => [i + 1, 'Súper Cibao ' + t[0], t[1], t[2], t[3], t[4]]);
    const peso = tiendas.map(t => [t[0], Math.round(t[4] / 100)]);
    const cats = [[1, 'Despensa'], [2, 'Bebidas'], [3, 'Lácteos'], [4, 'Carnes'], [5, 'Frutas y vegetales'], [6, 'Limpieza'], [7, 'Cuidado personal'], [8, 'Panadería']];
    /* Base de productos: [nombre, categoría, [marcas], precio base, [presentaciones]] */
    const B = [
      ['Arroz selecto', 1, ['La Garza', 'Campos', 'Pimco', 'Bisonó'], 245, ['5 lb', '10 lb', '25 lb']], ['Habichuelas rojas', 1, ['Goya', 'La Famosa', 'Baldom'], 95, ['1 lb', 'lata 15 oz']],
      ['Habichuelas negras', 1, ['Goya', 'La Famosa'], 98, ['1 lb', 'lata 15 oz']], ['Aceite de soya', 1, ['Crisol', 'Mazola', 'Wesson'], 310, ['1 l', '3 l']],
      ['Azúcar crema', 1, ['Central Romana', 'CAEI'], 210, ['5 lb', '2 lb']], ['Pasta spaghetti', 1, ['Princesa', 'Milano', 'Barilla'], 55, ['400 g', '1 lb']],
      ['Café molido', 1, ['Santo Domingo', 'Induban', 'Monte Alto'], 390, ['1 lb', '1/2 lb']], ['Avena', 1, ['Quaker', 'Nestum'], 125, ['400 g', '900 g']],
      ['Sopita', 1, ['Maggi', 'Doña Gallina'], 45, ['caja 12', 'caja 24']], ['Salsa de tomate', 1, ['Victorina', 'La Famosa', 'Linda'], 40, ['8 oz', '16 oz']],
      ['Sardinas', 1, ['Mar Azul', 'La Famosa'], 85, ['lata']], ['Harina de trigo', 1, ['Pan Rico', 'Molinos'], 75, ['2 lb', '5 lb']],
      ['Agua', 2, ['Planeta Azul', 'Crystal', 'Cristal'], 65, ['1 galón', '500 ml paquete 24']], ['Refresco cola', 2, ['Red Rock', 'Coca-Cola', 'Pepsi'], 110, ['2 l', '12 oz']],
      ['Jugo de naranja', 2, ['Rica', 'Tropical'], 140, ['1 l', '2 l']], ['Cerveza', 2, ['Presidente', 'Bohemia', 'Corona'], 115, ['12 oz', 'grande', 'six pack']],
      ['Malta', 2, ['Morena', 'India'], 60, ['12 oz', 'six pack']], ['Bebida energética', 2, ['Red Bull', 'Monster'], 150, ['lata']],
      ['Ron añejo', 2, ['Brugal', 'Barceló', 'Bermúdez'], 650, ['700 ml', '1 l']], ['Leche entera', 3, ['Rica', 'Milex', 'Pasteurizadora'], 98, ['1 l', 'galón']],
      ['Leche en polvo', 3, ['Milex', 'Nido'], 520, ['900 g', '360 g']], ['Queso de freír', 3, ['Geo', 'Don Quique'], 240, ['1 lb']],
      ['Queso cheddar', 3, ['Kraft', 'Sosua'], 290, ['lonchas 12', '1 lb']], ['Yogur', 3, ['Yoka', 'Rica'], 75, ['fresa', 'natural', 'griego']],
      ['Mantequilla', 3, ['Kerrygold', 'Rica'], 420, ['1 lb', '1/2 lb']], ['Huevos', 3, ['Huevos del Cibao', 'Avícola Almíbar'], 330, ['30 unid.', '12 unid.']],
      ['Pollo entero', 4, ['Pollo Cibao', 'Pollos Victoria'], 105, ['lb']], ['Pechuga de pollo', 4, ['Pollo Cibao', 'Pollos Victoria'], 165, ['lb']],
      ['Carne molida', 4, ['Cárnicos RD', 'Fermín'], 260, ['lb']], ['Chuleta', 4, ['Cárnicos RD', 'Fermín'], 210, ['lb', 'ahumada lb']],
      ['Longaniza', 4, ['Induveca', 'Embutidos Checo'], 230, ['lb']], ['Salami', 4, ['Induveca', 'Don Pedro', 'Checo'], 185, ['1 lb', 'súper']],
      ['Plátano verde', 5, ['Del campo'], 25, ['unid.', 'mano']], ['Guineo maduro', 5, ['Del campo'], 30, ['lb']], ['Aguacate', 5, ['Del campo'], 60, ['unid.']],
      ['Tomate', 5, ['Del campo', 'Invernadero'], 65, ['lb']], ['Cebolla roja', 5, ['Del campo'], 70, ['lb']], ['Yuca', 5, ['Del campo'], 35, ['lb']],
      ['Papa', 5, ['Del campo', 'Constanza'], 55, ['lb', 'saco 5 lb']], ['Lechuga', 5, ['Invernadero'], 75, ['unid.']], ['Piña', 5, ['Del campo'], 90, ['unid.']],
      ['Detergente', 6, ['Ace', 'Ariel', 'Ola'], 190, ['1 kg', '3 kg']], ['Cloro', 6, ['Mistolín', 'Clorox'], 150, ['1 galón', '1/2 galón']],
      ['Lavaplatos líquido', 6, ['Axion', 'Lavavajillas Brillo'], 120, ['500 ml', '1 l']], ['Papel de baño', 6, ['Scott', 'Nevada', 'Familia'], 165, ['4 rollos', '12 rollos']],
      ['Suavizante', 6, ['Suavitel', 'Downy'], 210, ['1 l', '3 l']], ['Jabón de baño', 7, ['Protex', 'Dove', 'Palmolive'], 70, ['unid.', 'paquete 3']],
      ['Pasta dental', 7, ['Colgate', 'Crest'], 135, ['75 ml', '150 ml']], ['Champú', 7, ['Sedal', 'Pantene', 'Head & Shoulders'], 260, ['400 ml', '700 ml']],
      ['Desodorante', 7, ['Rexona', 'Dove', 'Speed Stick'], 210, ['barra', 'spray']], ['Pañales', 7, ['Huggies', 'Pampers', 'Baby Finger'], 780, ['etapa 3', 'etapa 4', 'etapa 5']],
      ['Pan de agua', 8, ['Panadería propia'], 10, ['unid.', 'funda 10']], ['Pan sobao', 8, ['Panadería propia', 'Bimbo'], 85, ['funda']],
      ['Galletas de soda', 8, ['Guarina', 'Club Social'], 55, ['paquete', 'caja']], ['Bizcocho', 8, ['Panadería propia'], 650, ['mediano', 'grande']],
      ['Pan integral', 8, ['Bimbo', 'Panadería propia'], 145, ['funda']], ['Donas', 8, ['Panadería propia'], 45, ['unid.', 'caja 6']]
    ];
    const productos = [];
    B.forEach(b => b[2].forEach((marca, mi) => b[4].forEach((pres, pi) => {
      if (productos.length >= 400) return;
      const precio = U.r2(b[3] * (1 + pi * 0.8) * (0.9 + mi * 0.08) * (0.95 + R() * 0.1));
      productos.push([productos.length + 1, b[0] + ' ' + pres, b[1], marca, precio, U.r2(precio * (0.6 + R() * 0.22))]);
    })));
    const ciudadesCli = ['Santiago', 'Santiago', 'Santiago', 'Santo Domingo', 'Santo Domingo', 'Santo Domingo', 'La Vega', 'Puerto Plata', 'Moca', 'Higüey', 'La Romana', 'San Cristóbal', 'Bonao', 'San Francisco de Macorís', 'Punta Cana'];
    const clientes = [];
    for (let i = 1; i <= 6000; i++) {
      const p = U.persona(R); const partes = p.nombre.split(' ');
      let ciudad = U.elegir(R, ciudadesCli);
      const x = R();
      if (x < 0.03) ciudad = ciudad.toUpperCase(); else if (x < 0.05) ciudad = ' ' + ciudad + ' '; else if (x < 0.06 && ciudad === 'Santiago') ciudad = 'Stgo';
      const email = R() < 0.18 ? null : U.sinAcentos(partes[0] + '.' + partes[1]).toLowerCase() + i + '@correo.com';
      clientes.push([i, p.nombre, ciudad, U.dia(2020, 1, 1, Math.floor(R() * 2400)), U.elegirPeso(R, [['Bronce', 55], ['Plata', 30], ['Oro', 15]]), email]);
    }
    /* Los clientes 5,701 a 6,000 se registraron pero nunca compraron */
    const ventas = [], det = [];
    for (let k = 0; k < 60000; k++) {
      const t = U.elegirPeso(R, peso);
      const fecha = U.dia(2026, 1, 1, Math.floor(R() * 334));
      const hora = String(7 + Math.floor(R() * 14)).padStart(2, '0') + ':' + String(Math.floor(R() * 60)).padStart(2, '0');
      const cli = R() < 0.32 ? null : 1 + Math.floor(Math.pow(R(), 1.4) * 5700);
      ventas.push([k + 1, t, cli, fecha, hora, U.elegirPeso(R, [['Efectivo', 45], ['Tarjeta', 42], ['Transferencia', 13]])]);
    }
    ventas.sort((a, b) => a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : (a[4] < b[4] ? -1 : a[4] > b[4] ? 1 : a[0] - b[0]));
    ventas.forEach((v, i) => {
      v[0] = i + 1;
      const mes = +v[3].slice(5, 7); const n = 1 + Math.floor(R() * 5); const usados = new Set();
      for (let j = 0; j < n; j++) {
        let pid; do { pid = 1 + Math.floor(Math.pow(R(), 1.25) * productos.length); } while (usados.has(pid));
        usados.add(pid);
        det.push([v[0], pid, 1 + Math.floor(Math.pow(R(), 2) * 6), U.r2(productos[pid - 1][4] * (1 + (mes - 1) * 0.004)), U.elegirPeso(R, [[0, 80], [0.05, 12], [0.1, 8]])]);
      }
    });
    const inv = []; tiendas.forEach(t => productos.forEach(p => { if (t[0] === 1 || R() < 0.85) inv.push([t[0], p[0], Math.floor(R() * 220), 20 + Math.floor(R() * 4) * 10]); }));
    U.cargar(db, 'CREATE TABLE tiendas (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT, provincia TEXT, metros2 INTEGER, fecha_apertura TEXT)', 'tiendas', ['id', 'nombre', 'ciudad', 'provincia', 'metros2', 'fecha_apertura'], tiendas);
    U.cargar(db, 'CREATE TABLE categorias (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL)', 'categorias', ['id', 'nombre'], cats);
    U.cargar(db, 'CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, categoria_id INTEGER REFERENCES categorias(id), marca TEXT, precio REAL, costo REAL)', 'productos', ['id', 'nombre', 'categoria_id', 'marca', 'precio', 'costo'], productos);
    U.cargar(db, 'CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT, fecha_registro TEXT, nivel TEXT, email TEXT)', 'clientes', ['id', 'nombre', 'ciudad', 'fecha_registro', 'nivel', 'email'], clientes);
    U.cargar(db, 'CREATE TABLE ventas (id INTEGER PRIMARY KEY, tienda_id INTEGER REFERENCES tiendas(id), cliente_id INTEGER REFERENCES clientes(id), fecha TEXT, hora TEXT, metodo_pago TEXT)', 'ventas', ['id', 'tienda_id', 'cliente_id', 'fecha', 'hora', 'metodo_pago'], ventas);
    U.cargar(db, 'CREATE TABLE venta_detalle (venta_id INTEGER REFERENCES ventas(id), producto_id INTEGER REFERENCES productos(id), cantidad INTEGER, precio_unitario REAL, descuento REAL, PRIMARY KEY (venta_id, producto_id))', 'venta_detalle', ['venta_id', 'producto_id', 'cantidad', 'precio_unitario', 'descuento'], det);
    U.cargar(db, 'CREATE TABLE inventario (tienda_id INTEGER REFERENCES tiendas(id), producto_id INTEGER REFERENCES productos(id), stock INTEGER, punto_reorden INTEGER, PRIMARY KEY (tienda_id, producto_id))', 'inventario', ['tienda_id', 'producto_id', 'stock', 'punto_reorden'], inv);
  }
  root.LABDATOS = root.LABDATOS || {};
  root.LABDATOS.super = { nombre: 'Supermercado RD', color: '#19D3C5', tablas: 7, resumen: 'Cadena de 25 tiendas en RD: 230 productos, 6,000 clientes de fidelidad, 60,000 ventas con 180,000 líneas e inventario.', crear };
})(typeof window !== 'undefined' ? window : globalThis);
