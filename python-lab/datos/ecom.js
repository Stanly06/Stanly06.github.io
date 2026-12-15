/* ============================================================
   datos/ecom.js — Base "E-commerce"
   Tienda en línea con clientes de 7 países (2024–2026):
   5,000 clientes, 62 productos, ~25,000 pedidos, envíos,
   devoluciones, reseñas y dos tablas de Data Engineering:
   - cambios_pedidos: registro de cambios (CDC) de los pedidos
   - pedidos_stage: un lote nuevo que llega con duplicados,
     para practicar MERGE / UPSERT.
   Suciedad a propósito: correos en MAYÚSCULAS o con espacios,
   clientes registrados dos veces y productos que nunca se venden.
   ============================================================ */
(function (root) {
  'use strict';
  function crear(db, U) {
    const R = U.semilla(4242);
    const paises = [['República Dominicana', 30], ['Colombia', 18], ['México', 17], ['Perú', 10], ['Chile', 8], ['Estados Unidos', 10], ['España', 7]];
    const dominios = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com'];
    const clientes = [];
    for (let i = 1; i <= 4850; i++) {
      const p = U.persona(R); const partes = p.nombre.split(' ');
      let mail = U.sinAcentos(partes[0] + '.' + partes[1]).toLowerCase() + i + '@' + U.elegir(R, dominios);
      const x = R();
      if (x < 0.10) mail = mail.toUpperCase(); else if (x < 0.15) mail = '  ' + mail + ' '; else if (x < 0.17) mail = null;
      clientes.push([i, partes[0] + ' ' + partes[1], mail, U.elegirPeso(R, paises), U.dia(2024, 1, 1, Math.floor(R() * 900))]);
    }
    /* 150 clientes que se registraron dos veces (mismo correo, otra fecha y otro formato) */
    for (let k = 0; k < 150; k++) {
      const o = clientes[Math.floor(R() * 4850)];
      if (!o[2]) { k--; continue; }
      const limpio = o[2].trim().toLowerCase();
      clientes.push([clientes.length + 1, o[1], R() < 0.5 ? limpio.toUpperCase() : ' ' + limpio, o[3], U.sumarDias(o[4], 10 + Math.floor(R() * 200))]);
    }
    const PR = [['Audífonos inalámbricos', 'Electrónica', 2450], ['Teclado mecánico', 'Electrónica', 3900], ['Mouse ergonómico', 'Electrónica', 1350], ['Monitor 27 pulg', 'Electrónica', 15800], ['Cargador rápido USB-C', 'Electrónica', 890], ['Bocina portátil', 'Electrónica', 3200], ['Reloj inteligente', 'Electrónica', 7600], ['Cámara web HD', 'Electrónica', 2100], ['Disco SSD 1 TB', 'Electrónica', 4800], ['Memoria USB 128 GB', 'Electrónica', 750], ['Router WiFi 6', 'Electrónica', 5600], ['Tablet 10 pulg', 'Electrónica', 13900], ['Power bank 20000 mAh', 'Electrónica', 1900], ['Micrófono USB', 'Electrónica', 3400],
      ['Juego de sábanas', 'Hogar', 2300], ['Licuadora', 'Hogar', 4100], ['Cafetera', 'Hogar', 3600], ['Juego de ollas', 'Hogar', 6900], ['Lámpara de escritorio', 'Hogar', 1650], ['Organizador de closet', 'Hogar', 1200], ['Freidora de aire', 'Hogar', 6200], ['Juego de toallas', 'Hogar', 1800], ['Ventilador de pie', 'Hogar', 3300], ['Aspiradora', 'Hogar', 8900], ['Plancha de vapor', 'Hogar', 2700],
      ['Tenis para correr', 'Deportes', 5200], ['Esterilla de yoga', 'Deportes', 1400], ['Mancuernas 10 lb', 'Deportes', 2800], ['Botella térmica', 'Deportes', 950], ['Bicicleta estática', 'Deportes', 18500], ['Guantes de boxeo', 'Deportes', 2300], ['Pelota de fútbol', 'Deportes', 1500], ['Bandas elásticas', 'Deportes', 850], ['Cuerda para saltar', 'Deportes', 450], ['Bate de béisbol', 'Deportes', 3100], ['Guante de béisbol', 'Deportes', 4200],
      ['Camisa de lino', 'Moda', 1900], ['Jeans clásicos', 'Moda', 2400], ['Gorra deportiva', 'Moda', 780], ['Mochila urbana', 'Moda', 2650], ['Lentes de sol', 'Moda', 1750], ['Vestido casual', 'Moda', 2900], ['Chaqueta liviana', 'Moda', 3800], ['Cartera de piel', 'Moda', 2200], ['Sandalias', 'Moda', 1300], ['Reloj análogo', 'Moda', 4500],
      ['Libro: SQL para análisis', 'Libros', 1450], ['Libro: Python desde cero', 'Libros', 1600], ['Libro: Estadística básica', 'Libros', 1250], ['Libro: Power BI práctico', 'Libros', 1550], ['Libro: Hábitos atómicos', 'Libros', 990], ['Libro: El arte de la guerra', 'Libros', 650], ['Libro: Data Engineering con Spark', 'Libros', 2100], ['Libro: Diseño de data warehouses', 'Libros', 1950], ['Libro: Cien años de soledad', 'Libros', 1100], ['Libro: Padre rico, padre pobre', 'Libros', 950],
      ['Juguete de bloques', 'Juguetes', 1800], ['Muñeca articulada', 'Juguetes', 1400], ['Carro a control remoto', 'Juguetes', 3500], ['Rompecabezas 1000 piezas', 'Juguetes', 900]];
    const productos = PR.map((p, i) => [i + 1, p[0], p[1], p[2], R() < 0.1 ? 0 : 1]);
    const nProd = productos.length;
    const pedidos = [], items = [], envios = [], devol = [], res = [];
    const clientesCompran = 4700;
    for (let k = 0; k < 26000; k++) {
      const cli = 1 + Math.floor(Math.pow(R(), 1.6) * clientesCompran);
      const reg = clientes[cli - 1][4];
      const fecha = U.sumarDias(reg, 1 + Math.floor(R() * 330));
      if (fecha > '2026-11-30') continue;
      const est = fecha > '2026-11-22' ? U.elegirPeso(R, [['Pendiente', 50], ['Enviado', 50]]) : U.elegirPeso(R, [['Entregado', 82], ['Cancelado', 9], ['Devuelto', 9]]);
      pedidos.push([0, cli, fecha, est, U.elegirPeso(R, [['Web', 55], ['App', 45]]), R() < 0.2 ? U.elegir(R, ['BIENVENIDA10', 'VERANO15', 'BLACKFRIDAY25']) : null]);
    }
    pedidos.sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : a[1] - b[1]);
    let did = 1, rid = 1;
    pedidos.forEach((p, i) => {
      const pid = p[0] = i + 1; const est = p[3], fecha = p[2];
      const n = 1 + Math.floor(Math.pow(R(), 2) * 4); const mios = [];
      while (mios.length < n) { const x = 1 + Math.floor(R() * nProd); if (!mios.includes(x)) mios.push(x); }
      mios.forEach(x => items.push([pid, x, 1 + Math.floor(Math.pow(R(), 3) * 3), U.r2(productos[x - 1][3] * (0.92 + R() * 0.12))]));
      if (est !== 'Pendiente' && est !== 'Cancelado') {
        const fe = U.sumarDias(fecha, 1 + Math.floor(R() * 2));
        const tr = U.elegirPeso(R, [['DHL', 30], ['FedEx', 25], ['Caribe Express', 25], ['Correo local', 20]]);
        const ent = est === 'Enviado' ? null : U.sumarDias(fe, (tr === 'Correo local' ? 4 : 2) + Math.floor(R() * 6));
        envios.push([pid, tr, fe, ent]);
        if (est === 'Devuelto') devol.push([did++, pid, mios[0], U.elegir(R, ['Talla incorrecta', 'Producto dañado', 'No era lo esperado', 'Llegó tarde']), U.sumarDias(ent, 2 + Math.floor(R() * 10))]);
        if (est === 'Entregado' && R() < 0.35) res.push([rid++, mios[0], p[1], U.elegirPeso(R, [[5, 45], [4, 28], [3, 12], [2, 7], [1, 8]]), ent, R() < 0.35 ? null : U.elegir(R, ['Excelente calidad', 'Llegó rápido', 'Buen precio', 'Cumple lo prometido', 'Podría ser mejor', 'No lo recomiendo'])]);
      }
    });
    /* Productos que existen en el catálogo pero nunca se han vendido */
    productos.push([nProd + 1, 'Tableta gráfica', 'Electrónica', 5400, 1], [nProd + 2, 'Silla ergonómica', 'Hogar', 12900, 1]);
    /* CDC: historial de cambios de estado de los pedidos de noviembre */
    const cdc = []; let cid = 1;
    pedidos.filter(p => p[2] >= '2026-11-01').forEach(p => {
      const t0 = p[2] + ' 0' + (8 + Math.floor(R() * 2)) + ':' + String(Math.floor(R() * 60)).padStart(2, '0') + ':00';
      cdc.push([cid++, p[0], 'INSERT', 'Pendiente', t0]);
      if (p[3] !== 'Pendiente') {
        const pasos = p[3] === 'Cancelado' ? ['Cancelado'] : p[3] === 'Enviado' ? ['Enviado'] : p[3] === 'Entregado' ? ['Enviado', 'Entregado'] : ['Enviado', 'Entregado', 'Devuelto'];
        pasos.forEach((e, j) => cdc.push([cid++, p[0], 'UPDATE', e, U.sumarDias(p[2], j + 1) + ' 1' + Math.floor(R() * 9) + ':' + String(Math.floor(R() * 60)).padStart(2, '0') + ':00']));
      }
    });
    /* Lote nuevo (stage): pedidos que ya existen con estado nuevo, pedidos nuevos y filas repetidas */
    const stage = []; let sid = 1;
    const ultimos = pedidos.filter(p => p[3] === 'Pendiente' || p[3] === 'Enviado');
    ultimos.slice(0, 120).forEach(p => stage.push([sid++, p[0], p[1], p[2], p[3] === 'Pendiente' ? 'Enviado' : 'Entregado', p[4], '2026-12-01 06:00:00']));
    for (let k = 0; k < 80; k++) stage.push([sid++, pedidos.length + 1 + k, 1 + Math.floor(R() * clientesCompran), '2026-11-30', 'Pendiente', U.elegir(R, ['Web', 'App']), '2026-12-01 06:00:00']);
    for (let k = 0; k < 25; k++) { const s = stage[Math.floor(R() * stage.length)]; stage.push([sid++, s[1], s[2], s[3], s[4], s[5], '2026-12-01 06:05:00']); }
    U.cargar(db, 'CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, email TEXT, pais TEXT, fecha_registro TEXT)', 'clientes', ['id', 'nombre', 'email', 'pais', 'fecha_registro'], clientes);
    U.cargar(db, 'CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, categoria TEXT, precio REAL, activo INTEGER)', 'productos', ['id', 'nombre', 'categoria', 'precio', 'activo'], productos);
    U.cargar(db, 'CREATE TABLE pedidos (id INTEGER PRIMARY KEY, cliente_id INTEGER REFERENCES clientes(id), fecha TEXT, estado TEXT, canal TEXT, cupon TEXT)', 'pedidos', ['id', 'cliente_id', 'fecha', 'estado', 'canal', 'cupon'], pedidos);
    U.cargar(db, 'CREATE TABLE pedido_items (pedido_id INTEGER REFERENCES pedidos(id), producto_id INTEGER REFERENCES productos(id), cantidad INTEGER, precio_unitario REAL, PRIMARY KEY (pedido_id, producto_id))', 'pedido_items', ['pedido_id', 'producto_id', 'cantidad', 'precio_unitario'], items);
    U.cargar(db, 'CREATE TABLE envios (pedido_id INTEGER PRIMARY KEY REFERENCES pedidos(id), transportista TEXT, fecha_envio TEXT, fecha_entrega TEXT)', 'envios', ['pedido_id', 'transportista', 'fecha_envio', 'fecha_entrega'], envios);
    U.cargar(db, 'CREATE TABLE devoluciones (id INTEGER PRIMARY KEY, pedido_id INTEGER REFERENCES pedidos(id), producto_id INTEGER REFERENCES productos(id), motivo TEXT, fecha TEXT)', 'devoluciones', ['id', 'pedido_id', 'producto_id', 'motivo', 'fecha'], devol);
    U.cargar(db, 'CREATE TABLE resenas (id INTEGER PRIMARY KEY, producto_id INTEGER REFERENCES productos(id), cliente_id INTEGER REFERENCES clientes(id), estrellas INTEGER, fecha TEXT, comentario TEXT)', 'resenas', ['id', 'producto_id', 'cliente_id', 'estrellas', 'fecha', 'comentario'], res);
    U.cargar(db, 'CREATE TABLE cambios_pedidos (id INTEGER PRIMARY KEY, pedido_id INTEGER, operacion TEXT, estado TEXT, cambiado_en TEXT)', 'cambios_pedidos', ['id', 'pedido_id', 'operacion', 'estado', 'cambiado_en'], cdc);
    U.cargar(db, 'CREATE TABLE pedidos_stage (fila INTEGER PRIMARY KEY, pedido_id INTEGER, cliente_id INTEGER, fecha TEXT, estado TEXT, canal TEXT, cargado_en TEXT)', 'pedidos_stage', ['fila', 'pedido_id', 'cliente_id', 'fecha', 'estado', 'canal', 'cargado_en'], stage);
  }
  root.LABDATOS = root.LABDATOS || {};
  root.LABDATOS.ecom = { nombre: 'E-commerce', color: '#FFB547', tablas: 9, resumen: 'Tienda en línea con clientes de 7 países: 5,000 clientes, 25,000 pedidos, envíos, devoluciones, reseñas, un registro de cambios (CDC) y un lote para MERGE.', crear };
})(typeof window !== 'undefined' ? window : globalThis);
