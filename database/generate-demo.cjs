/**
 * Genera database/03_seed.sql con datos de demostración coherentes.
 * Uso: node database/generate-demo.cjs
 */
const fs = require("fs");
const path = require("path");

let state = 42;
const rand = () => {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state / 2147483648;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const money = (n) => Number(n).toFixed(4);
const esc = (s) => String(s).replace(/'/g, "''");

const categories = [
  [1, "Entradas"],
  [2, "Platos fuertes"],
  [3, "Parrillas"],
  [4, "Postres"],
  [5, "Bebidas"],
  [6, "Cócteles"],
];

const articles = [
  ["Bruschetta de tomate", 28, 1, "Cocina", 0, "medio"],
  ["Tequeños de queso", 32, 1, "Cocina", 0, "medio"],
  ["Alitas BBQ", 45, 1, "Cocina", 1, "medio"],
  ["Nachos con guacamole", 38, 1, "Cocina", 0, "medio"],
  ["Ceviche de pescado", 55, 1, "Cocina", 0, "medio"],
  ["Lomo saltado", 68, 2, "Cocina", 1, "tres cuartos"],
  ["Milanesa de res", 62, 2, "Cocina", 1, "bien cocido"],
  ["Pollo a la plancha", 58, 2, "Cocina", 1, "bien cocido"],
  ["Pasta Alfredo", 52, 2, "Cocina", 0, "medio"],
  ["Risotto de hongos", 60, 2, "Cocina", 0, "medio"],
  ["Hamburguesa clásica", 48, 2, "Cocina", 1, "tres cuartos"],
  ["Tacos de pollo", 46, 2, "Cocina", 1, "medio"],
  ["Parrilla para 2", 185, 3, "Parrilla", 1, "tres cuartos"],
  ["Parrilla para 4", 320, 3, "Parrilla", 1, "tres cuartos"],
  ["Picaña", 110, 3, "Parrilla", 1, "medio"],
  ["Costillas BBQ", 95, 3, "Parrilla", 1, "bien cocido"],
  ["Pie de limón", 25, 4, "Cocina", 0, "medio"],
  ["Brownie con helado", 28, 4, "Cocina", 0, "medio"],
  ["Flan casero", 22, 4, "Cocina", 0, "medio"],
  ["Helado artesanal", 18, 4, "Cocina", 0, "medio"],
  ["Agua mineral", 8, 5, "Barra", 0, "medio"],
  ["Refresco", 12, 5, "Barra", 0, "medio"],
  ["Limonada", 15, 5, "Barra", 0, "medio"],
  ["Café americano", 12, 5, "Barra", 0, "medio"],
  ["Té", 10, 5, "Barra", 0, "medio"],
  ["Mojito", 35, 6, "Barra", 0, "medio"],
  ["Margarita", 38, 6, "Barra", 0, "medio"],
  ["Gin tonic", 40, 6, "Barra", 0, "medio"],
  ["Sangría", 30, 6, "Barra", 0, "medio"],
  ["Vino de la casa", 45, 6, "Barra", 0, "medio"],
];

const workers = [
  [1, "José Luis", "Coronado", "1234567", "M", "1988-04-12", "70012345", "jlcoronado@sirebar.bo", "Av. Grigota 3er Anillo", "admin"],
  [2, "María Fernanda", "Rojas", "7654321", "F", "1994-08-23", "71023456", "mfrojas@sirebar.bo", "Calle Las Palmas 120", "cajero"],
  [3, "Carlos", "Mamani", "6543210", "M", "1996-01-30", "72034567", "cmamani@sirebar.bo", "Barrio Lindo 45", "mesero"],
  [4, "Andrea", "Suárez", "5432109", "F", "1998-11-05", "73045678", "asuarez@sirebar.bo", "Av. Santos Dumont 210", "mesero"],
  [5, "Diego", "Vargas", "4321098", "M", "1992-06-17", "74056789", "dvargas@sirebar.bo", "Calle Beni 78", "cocina"],
  [6, "Lucía", "Fernández", "3210987", "F", "1999-03-09", "75067890", "lfernandez@sirebar.bo", "Av. Alemana 340", "cocina"],
];

const hashes = {
  admin: "$2a$10$Do9wm5BaCACLgMV0lxlpbu9DkIMPrawLPzWpGOcBGz6l4XXYccOke",
  cajero: "$2a$10$O3HT2or4QYTGJgTZOzV9p.4ox0ngUp.ZgBDkboDXEiR1WL1NS/Uzq",
  mesero: "$2a$10$E2BX/4J3v7zgAtRYu0ms2OR/ZsdylQW5iaaKjxGtjWRZOujTz8Yky",
  cocina: "$2a$10$yhwI9bg6wLUqJfO0/zJSZuGlhxa7g7KniByhoB9aTwEpFOyvLc/7q",
};

const clients = [
  [1, "María López", "102030401", "Particular", "María López", "77011223", "maria.lopez@example.com"],
  [2, "Comercial Andina S.R.L.", "203040506", "Comercio", "Jorge Salazar", "76022334", "compras@andina.example.com"],
  [3, "Hotel Los Tajibos", "304050607", "Hotelería", "Paola Méndez", "75033445", "eventos@tajibos.example.com"],
  [4, "Carlos Gutiérrez", "405060708", "Particular", "Carlos Gutiérrez", "74044556", "carlos.g@example.com"],
  [5, "Agencia de Viajes Sur", "506070809", "Turismo", "Valeria Pinto", "73055667", "reservas@sur.example.com"],
];

const tables = [];
let tableId = 1;
const tableNames = [
  [1, "Salón principal", 8],
  [2, "Terraza", 4],
  [3, "Barra", 2],
];
for (const [sala, , count] of tableNames) {
  for (let i = 0; i < count; i++) {
    const n = String(tableId).padStart(2, "0");
    tables.push({
      id: tableId,
      name: `Mesa ${n}`,
      sala,
      x: 80 + (i % 4) * 130,
      y: 90 + Math.floor(i / 4) * 130,
    });
    tableId++;
  }
}

const lines = [];
const q = (s) => `'${esc(s)}'`;

lines.push("-- ============================================================");
lines.push("-- Sirebar Web — datos de demostración");
lines.push("-- Generado automáticamente por generate-demo.cjs");
lines.push("-- ADVERTENCIA: limpia las tablas operativas antes de insertar.");
lines.push("-- ============================================================");
lines.push("USE `sirebar_maria2025`;");
lines.push("SET NAMES utf8mb4;");
lines.push("SET FOREIGN_KEY_CHECKS = 0;");
const truncate = [
  "detalle_pedido", "pedidos", "detalle_venta", "factura", "venta_credito",
  "bitacora_eliminados", "ventas", "ingresos", "gastos", "detalle_caja_chica",
  "caja_chica", "reservas", "opciones", "articulo", "categorias", "mesas",
  "salas", "clientes", "cuenta_acceso", "trabajadores", "cajas", "monedas",
  "dosificacion", "empresa", "contatos", "proveedores", "cuentas_bancarias_proveedores",
  "cuentas_empresa", "grupo", "modulos", "permisos", "cuentas_empresa",
];
for (const t of truncate) lines.push(`TRUNCATE TABLE \`${t}\`;`);
lines.push("");

lines.push("-- Empresa y monedas");
lines.push(
  `INSERT INTO empresa (idEmpresa, razonSocial, nit, propietario, direccion, casaMatriz, numeroSucursal, telefonos, actvidad, facturar, nroDigitos, prop, almacenVentas, pathBackUp, autoBackUp, mostrarServicios, tipoCambio, emailGerente) VALUES
  (1, 'Sirebar Demo S.R.L.', '1234567890', 'OpenRed Bolivia', 'Av. Grigota, 3er Anillo Interno, Santa Cruz', 1, 1, '+591 76115022', 'Restaurante y bar', 0, 2, 0, 0, 'C:/OpenRedBolivia/backup', 0, 0, 6.9600, 'demo@sirebar.bo');`
);
lines.push(
  `INSERT INTO monedas (idMoneda, nombre, codigo, pais, idTrabajador) VALUES
  (1, 'Boliviano', 'BOB', 'Bolivia', 1),
  (2, 'Dólar estadounidense', 'USD', 'Estados Unidos', 1);`
);
lines.push("");

lines.push("-- Trabajadores y cuentas de acceso (contraseñas demo)");
lines.push(
  `INSERT INTO trabajadores (idTrabajador, nombre, apellidos, ci, sexo, fechaNacimiento, celular, email, direccion) VALUES\n` +
    workers.map((w) => `  (${w[0]}, ${q(w[1])}, ${q(w[2])}, ${q(w[3])}, ${q(w[4])}, ${q(w[5])}, ${q(w[6])}, ${q(w[7])}, ${q(w[8])})`).join(",\n") +
    ";"
);
lines.push(
  `INSERT INTO cuenta_acceso (idTrabajador, username, password, rol, estado) VALUES
  (1, 'admin', ${q(hashes.admin)}, 'admin', 1),
  (2, 'caja', ${q(hashes.cajero)}, 'cajero', 1),
  (3, 'mesero', ${q(hashes.mesero)}, 'mesero', 1),
  (5, 'cocina', ${q(hashes.cocina)}, 'cocina', 1);`
);
lines.push("");

lines.push("-- Cajas, salas y mesas");
lines.push(
  `INSERT INTO cajas (idCaja, nombre, idTrabajador, estado) VALUES (1, 'Caja Principal', 2, 1);`
);
lines.push(
  `INSERT INTO salas (idSala, nombre, estado) VALUES (1, 'Salón principal', 1), (2, 'Terraza', 1), (3, 'Barra', 1);`
);
lines.push(
  `INSERT INTO mesas (idMesa, x, y, nombre, estado, ocupado, idSala, padre) VALUES\n` +
    tables.map((t) => `  (${t.id}, ${t.x}, ${t.y}, ${q(t.name)}, 1, ${t.id === 5 ? 1 : 0}, ${t.sala}, 0)`).join(",\n") +
    ";"
);
lines.push("");

lines.push("-- Categorías y artículos");
lines.push(
  `INSERT INTO categorias (idCategoria, nombre, estado, idTrabajador) VALUES\n` +
    categories.map((c) => `  (${c[0]}, ${q(c[1])}, 1, 1)`).join(",\n") +
    ";"
);
lines.push(
  `INSERT INTO articulo (idArticulo, nombre, estado, precio, lugarPreparacion, insumo, carne, opciones, limiteOpciones, idCategoria, terminoCarne) VALUES\n` +
    articles
      .map((a, idx) => `  (${idx + 1}, ${q(a[0])}, 1, ${money(a[1])}, ${q(a[3])}, 0, ${a[4]}, 0, 0, ${a[2]}, ${q(a[5])})`)
      .join(",\n") +
    ";"
);
lines.push("");

lines.push("-- Clientes y dosificación");
lines.push(
  `INSERT INTO clientes (idCliente, razonSocial, nit, actividad, contacto, telefono, email, celular, idTrabajador, direccion, ciudad) VALUES\n` +
    clients
      .map((c) => `  (${c[0]}, ${q(c[1])}, ${q(c[2])}, ${q(c[3])}, ${q(c[4])}, ${q(c[5])}, ${q(c[6])}, ${q(c[5])}, 1, 'Santa Cruz', 'Santa Cruz')`)
      .join(",\n") +
    ";"
);
lines.push(
  `INSERT INTO dosificacion (idDosificacion, nroAutorizacion, fechaLimiteEmision, nroInicial, nroUltimo, llave, leyenda, estado) VALUES
  (1, 'DEMO-2026-0001', '2027-12-31', 1, 1000, 'demo-key', 'Documento de demostración sin validez fiscal', 1);`
);
lines.push("");

lines.push("-- Caja chica abierta hoy");
lines.push(
  `INSERT INTO caja_chica (idCajaChica, fechaApertura, montoApertura, idCaja, idTrabajador, montoSistema, status) VALUES
  (1, DATE_SUB(NOW(), INTERVAL 4 HOUR), 300.0000, 1, 2, 300.0000, 1);`
);
lines.push(
  `INSERT INTO ingresos (monto, fecha, descripcion, idTrabajador, idCaja) VALUES
  (100.0000, DATE_SUB(NOW(), INTERVAL 1 HOUR), 'Fondo adicional de caja', 2, 1);`
);
lines.push(
  `INSERT INTO gastos (idTrabajador, idCaja, monto, fecha, tipo, descripcion) VALUES
  (2, 1, 25.0000, DATE_SUB(NOW(), INTERVAL 2 HOUR), 'Insumos', 'Compra de hielo'),
  (2, 1, 40.0000, DATE_SUB(NOW(), INTERVAL 90 MINUTE), 'Limpieza', 'Insumos de limpieza');`
);
lines.push("");

lines.push("-- Reservas próximas");
lines.push(
  `INSERT INTO reservas (idMesa, estado, idVenta, due, hora, numPersonas, grupo, hotel, guia, celular, idTrabajador) VALUES
  (10, 1, 0, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '20:00', 4, 'Familia Gutiérrez', '', '', '74044556', 3),
  (11, 1, 0, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '21:00', 6, 'Cumpleaños', 'Hotel Los Tajibos', 'Paola Méndez', '75033445', 3),
  (12, 1, 0, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '19:30', 2, 'Aniversario', '', '', '77011223', 4);`
);
lines.push("");

lines.push("-- Ventas cerradas de demostración (últimos 9 días)");
const saleRows = [];
const detailRows = [];
let saleId = 1;
for (let i = 0; i < 34; i++) {
  const day = Math.floor(i / 4); // 0..8
  const hoursAgo = 1 + (i % 5);
  const hour = 12 + (i % 9);
  const fechaExpr = day === 0 ? `DATE_SUB(NOW(), INTERVAL ${hoursAgo} HOUR)` : `DATE_ADD(DATE_SUB(CURDATE(), INTERVAL ${day} DAY), INTERVAL ${hour} HOUR)`;
  const entregaExpr = `DATE_ADD(${fechaExpr}, INTERVAL 45 MINUTE)`;
  const worker = [2, 3, 4][i % 3];
  const client = (i % 5) + 1;
  const mesa = i % 3 === 0 ? "NULL" : String((i * 3) % 14 + 1);
  const tipo = ["efectivo", "tarjeta", "qr"][i % 3];
  const itemCount = 2 + Math.floor(rand() * 3);
  const used = new Set();
  let subtotal = 0;
  const items = [];
  while (items.length < itemCount) {
    const idx = Math.floor(rand() * articles.length) + 1;
    if (used.has(idx)) continue;
    used.add(idx);
    const qty = idx >= 21 ? 1 + Math.floor(rand() * 3) : 1 + Math.floor(rand() * 2);
    subtotal += qty * articles[idx - 1][1];
    items.push([idx, qty]);
  }
  const discount = i % 7 === 0 ? 10 : 0;
  const tip = i % 4 === 0 ? 5 : 0;
  const total = subtotal - discount + tip;
  const cash = tipo === "efectivo" ? total : 0;
  saleRows.push(
    `  (${saleId}, ${fechaExpr}, 1, ${worker}, ${discount ? 1 : 0}, ${money(discount)}, ${client}, ${money(cash)}, ${q(tipo)}, 1, ${mesa}, NULL, ${money(tip)}, NULL, ${entregaExpr}, ${money(subtotal)}, ${money(total)})`
  );
  for (const [art, qty] of items) {
    detailRows.push(
      `  (${saleId}, ${qty}.0000, ${money(articles[art - 1][1])}, ${art}, ${fechaExpr}, NULL, 1, NULL)`
    );
  }
  saleId++;
}
lines.push(
  `INSERT INTO ventas (idVenta, fecha, estado, idTrabajador, tieneDescuento, montoDescuento, idCliente, montoEfectivo, tipo, finalizado, idMesa, extras, propina, observacion, fechaEntrega, subtotal, total) VALUES\n` +
    saleRows.join(",\n") +
    ";"
);
lines.push(
  `INSERT INTO detalle_venta (idVenta, cantidad, precioVenta, idArticulo, registro, opcionesJson, enviado, nota) VALUES\n` +
    detailRows.join(",\n") +
    ";"
);
lines.push("");

lines.push("-- Venta abierta en Mesa 05 + comanda en cocina");
lines.push(
  `INSERT INTO ventas (idVenta, fecha, estado, idTrabajador, tieneDescuento, montoDescuento, idCliente, montoEfectivo, tipo, finalizado, idMesa, extras, propina, observacion, fechaEntrega, subtotal, total) VALUES
  (100, DATE_SUB(NOW(), INTERVAL 35 MINUTE), 1, 3, 0, 0, 1, 0, NULL, 0, 5, NULL, 0, 'Mesa con vista a la terraza', DATE_SUB(NOW(), INTERVAL 35 MINUTE), 166.0000, 166.0000);`
);
lines.push(
  `INSERT INTO detalle_venta (idVenta, cantidad, precioVenta, idArticulo, registro, opcionesJson, enviado, nota) VALUES
  (100, 1.0000, 68.0000, 6, DATE_SUB(NOW(), INTERVAL 34 MINUTE), NULL, 1, 'Término tres cuartos'),
  (100, 2.0000, 35.0000, 26, DATE_SUB(NOW(), INTERVAL 34 MINUTE), NULL, 1, 'Sin azúcar'),
  (100, 1.0000, 28.0000, 1, DATE_SUB(NOW(), INTERVAL 5 MINUTE), NULL, 0, NULL);`
);
lines.push(
  `INSERT INTO pedidos (idPedido, idVenta, fecha, estado, numero, observacion) VALUES
  (1, 100, DATE_SUB(NOW(), INTERVAL 30 MINUTE), 'pendiente', 1, 'Mesa 05 — primera comanda');`
);
lines.push(
  `INSERT INTO detalle_pedido (idPedido, cantidad, precioVenta, idArticulo, registro) VALUES
  (1, 1.0000, 68.0000, 6, DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
  (1, 2.0000, 35.0000, 26, DATE_SUB(NOW(), INTERVAL 30 MINUTE));`
);
lines.push("");
lines.push("SET FOREIGN_KEY_CHECKS = 1;");
lines.push("-- Fin del seed");
lines.push("");

const target = path.join(__dirname, "03_seed.sql");
fs.writeFileSync(target, lines.join("\n"), "utf8");
console.log("Seed generado:", target, `(${lines.join("\n").length} caracteres)`);
