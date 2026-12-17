# Sirebar Web

Sistema web de gestión para restaurantes construido con **React + TypeScript + MySQL**, basado en el sistema de escritorio **Sirebar** y reutilizando su misma base de datos, tablas y lógica de negocio.

Interfaz en español (Bolivia), pensada para operación diaria: salón, comandas, cocina, caja, carta, clientes, reservas, usuarios y reportes.

---

## Módulos

| Módulo | Descripción |
| --- | --- |
| **Panel** | Resumen del día: ventas, tickets, ticket promedio, ocupación, ventas de la semana y últimos movimientos. |
| **Salón y mesas** | Mapa de salas con estado de cada mesa, consumo abierto, comandas activas y venta rápida de mostrador. |
| **Punto de venta** | Cuenta por mesa: agregar/quitar productos, notas, enviar comanda y cobrar (efectivo, tarjeta, QR, crédito). |
| **Cocina** | Tablero kanban de comandas: por preparar → en preparación → listos → entregados. |
| **Caja** | Apertura/cierre de turno, efectivo esperado, ingresos, gastos e historial de cajas. |
| **Productos** | Carta del restaurante: categorías, artículos, precios, área de preparación y estado. |
| **Clientes** | Directorio con NIT/CI, contacto y datos de facturación. |
| **Reservas** | Reservas por fecha, hora y mesa, con estados (pendiente, confirmada, cumplida, cancelada). |
| **Usuarios** | Equipo y accesos con roles `admin`, `cajero`, `mesero`, `cocina`. |
| **Reportes** | Ventas por día, por categoría/producto, métodos de pago y ranking de meseros (solo admin). |

Los permisos se validan tanto en el frontend (rutas protegidas) como en el backend (`requireRole` en cada router).

---

## Stack

- **Frontend:** React 18, TypeScript, Vite, React Router, CSS propio (sin framework de UI).
- **Backend:** Node.js, Express 4, TypeScript, `mysql2`, JWT, Zod, bcryptjs.
- **Base de datos:** MySQL 8 / MariaDB 10.4+ (probado con MariaDB de XAMPP en el puerto `3307`).
- **Monorepo:** npm workspaces (`server` + `client`).

---

## Estructura

```
sirebar-web/
├── client/                  # Aplicación React (Vite)
│   └── src/
│       ├── pages/           # Panel, Salas, Venta, Cocina, Caja, Productos, etc.
│       ├── components/      # Layout, Modal, Icon, estados de carga/error
│       ├── lib/format.ts    # Formato de moneda, fechas, roles, ruta inicial
│       ├── api.ts           # Cliente HTTP con token JWT
│       ├── auth.tsx         # Contexto de sesión
│       ├── App.tsx          # Rutas y guardas por rol
│       └── styles.css       # Sistema de diseño completo
├── server/                  # API Express + TypeScript
│   └── src/
│       ├── routes/          # auth, dashboard, salas, ventas, cocina, caja…
│       ├── middleware/      # auth (JWT + requireRole), manejo de errores
│       ├── scripts/         # setup-db, seed-db
│       ├── db.ts            # Pool mysql2
│       ├── validation.ts    # Esquemas Zod
│       └── index.ts         # Montaje de rutas y estáticos
├── database/
│   ├── 01_sirebar_esquema_original.sql   # Esquema original de Sirebar
│   ├── 02_web_migration.sql              # Adaptaciones para la web
│   ├── 03_seed.sql                       # Datos de demostración
│   └── generate-demo.cjs                 # Generador del seed
└── package.json             # Scripts del workspace
```

---

## Requisitos

- Node.js 18 o superior.
- MySQL 8 o MariaDB 10.4+ en ejecución.
- Una base de datos accesible con un usuario que pueda crear tablas.

---

## Instalación

### 1. Dependencias

```bash
npm install
```

### 2. Variables de entorno

Crea `server/.env` (puedes copiar `server/.env.example` si existe) con:

```ini
PORT=4000

DB_HOST=127.0.0.1
DB_PORT=3307
DB_USER=root
DB_PASSWORD=
DB_NAME=sirebar_maria2025

JWT_SECRET=cambia-esta-clave-en-produccion
```

> Ajusta `DB_PORT` a tu instalación (XAMPP suele usar `3306`; este proyecto de demo usa `3307`).
> Al iniciar, la API comprueba la conexión y no arranca si MySQL/MariaDB no está disponible. `GET /api/health` también valida la conexión y responde `503` si se pierde.
> Para conexiones locales, el conector permite recuperar la clave RSA del servidor. Para bases remotas, usa TLS o configura una clave pública confiable; `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` permite recuperar la clave sin TLS y solo debe usarse si confías en la red.

### 3. Base de datos

Con MySQL/MariaDB encendido:

```bash
npm run db:setup
```

Este comando ejecuta, en orden:

1. `01_sirebar_esquema_original.sql` — esquema original de Sirebar.
2. `02_web_migration.sql` — columnas e índices añadidos para la web (roles, comandas, subtotal/total).
3. `03_seed.sql` — datos de demostración (30 productos, 14 mesas, 35 ventas, clientes, reservas, usuarios y caja abierta).

Para recargar solo los datos de demostración sin recrear tablas:

```bash
npm run db:seed
```

### 4. Arrancar en desarrollo

```bash
npm run dev
```

`npm run dev` verifica primero la base de datos en `DB_HOST:DB_PORT` (por defecto `127.0.0.1:3307`) y, si no responde, intenta levantar el MySQL/MariaDB de XAMPP automáticamente.

- API: <http://localhost:4000>
- Frontend (Vite con proxy `/api`): <http://localhost:5173>

> Si usas otra instalación de MySQL, define `MYSQLD_PATH` y `MYSQLD_DEFAULTS` antes de ejecutar, o arranca la BD manualmente y usa `npm run dev:app`.
>
> Inicio manual (XAMPP, puerto 3307):
> ```powershell
> & "C:\xampp\mysql\bin\mysqld.exe" --defaults-file="C:\xampp\mysql\bin\my.ini" --port=3307 --console
> ```

---

## Credenciales demo

| Usuario | Contraseña | Rol |
| --- | --- | --- |
| `admin` | `admin123` | Administrador (acceso total) |
| `caja` | `caja123` | Cajero (ventas, caja, clientes, reservas) |
| `mesero` | `mesero123` | Mesero (salón, ventas, clientes, reservas) |
| `cocina` | `cocina123` | Cocina (solo tablero de comandas) |

El login redirige automáticamente: cocina → `/cocina`, resto de roles → `/panel`.

---

## Scripts

Desde la raíz del proyecto:

| Script | Acción |
| --- | --- |
| `npm run db:start` | Comprueba/inicia MySQL/MariaDB en el puerto configurado (XAMPP por defecto). |
| `npm run dev` | Inicia la BD si hace falta y levanta API (tsx watch) + frontend (Vite). |
| `npm run dev:app` | Levanta solo API + frontend (sin tocar la BD). |
| `npm run build` | Compila servidor (`tsc`) y cliente (`tsc --noEmit && vite build`). |
| `npm start` | Ejecuta la API compilada y sirve `client/dist`. |
| `npm run db:setup` | Crea esquema, aplica migración y carga datos demo. |
| `npm run db:seed` | Recarga solo los datos demo. |
| `npm run preview` | Previsualiza el build del cliente. |

> `npm start` sirve el frontend compilado desde el mismo puerto de la API (4000). Ejecuta `npm run build` antes.

---

## Flujo operativo

1. El mesero abre una cuenta sobre una mesa libre (o usa **Venta rápida** de mostrador).
2. Agrega productos desde la carta; puede ajustar cantidades, dejar notas y **enviar la comanda** a cocina.
3. Cocina ve la comanda en *Por preparar*, la pasa a *En preparación*, la marca *Listo* y finalmente *Entregado*.
4. Al cobrar, la venta se finaliza, se registra el método de pago, la propina y el descuento, y la mesa queda libre.
5. Caja acumula las ventas en efectivo del turno: `efectivo esperado = apertura + ventas efectivo + ingresos − gastos`.

---

## Modelo de datos

Se conserva el esquema original de Sirebar (`articulo`, `categorias`, `salas`, `mesas`, `ventas`, `detalle_venta`, `clientes`, `trabajadores`, `cuenta_acceso`, `caja_chica`, `ingresos`, `gastos`, `reservas`, `pedidos`, `detalle_pedido`, `empresa`, etc.). La migración web agrega únicamente:

- `cuenta_acceso`: PK, `username` único, `rol` y `ultimo_acceso`.
- `detalle_venta`: `enviado` (comanda) y `nota`.
- `pedidos`: `estado` (pendiente/preparando/listo/entregado), `numero` y `observacion`.
- `ventas`: `subtotal` y `total` desnormalizados, más índices para reportes.

> En Sirebar, `ventas.estado = 1` significa vigente y `estado = 0` anulada. Las consultas de ventas finalizadas filtran `finalizado = 1 AND estado = 1`.

---

## Notas

- Los montos usan `DECIMAL(19,4)` como en el sistema original y se formatean como `Bs` en la interfaz.
- Las fechas se leen con `dateStrings: true` para evitar desfases de zona horaria.
- `clientes.nit` es único; si se deja vacío se genera un valor `SN<timestamp>`.
- El JWT dura 12 horas; no hay refresco automático de sesión.
- Proyecto sin repositorio Git inicializado: todos los archivos son locales.
