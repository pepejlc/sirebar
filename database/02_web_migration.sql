-- ============================================================
-- Sirebar Web — adaptaciones sobre el esquema original
-- Ejecutar DESPUÉS de 01_sirebar_esquema_original.sql
-- Compatible con MySQL 8 / MariaDB 10.4+
-- ============================================================
USE `sirebar_maria2025`;
SET NAMES utf8mb4;

-- ------------------------------------------------------------
-- Cuentas de acceso: clave primaria, usuario único y roles web
-- ------------------------------------------------------------
ALTER TABLE `cuenta_acceso`
  ADD PRIMARY KEY (`idTrabajador`),
  ADD UNIQUE KEY `uq_cuenta_acceso_username` (`username`),
  ADD COLUMN `rol` ENUM('admin','cajero','mesero','cocina') NOT NULL DEFAULT 'mesero' AFTER `password`,
  ADD COLUMN `ultimo_acceso` DATETIME NULL DEFAULT NULL AFTER `rol`;

-- ------------------------------------------------------------
-- Detalle de venta: control de comandas enviadas a cocina
-- ------------------------------------------------------------
ALTER TABLE `detalle_venta`
  ADD COLUMN `enviado` TINYINT(1) NOT NULL DEFAULT 0 AFTER `opcionesJson`,
  ADD COLUMN `nota` VARCHAR(255) NULL DEFAULT NULL AFTER `enviado`;

-- ------------------------------------------------------------
-- Pedidos (comandas): estado de preparación y número visible
-- ------------------------------------------------------------
ALTER TABLE `pedidos`
  ADD COLUMN `estado` ENUM('pendiente','preparando','listo','entregado') NOT NULL DEFAULT 'pendiente' AFTER `fecha`,
  ADD COLUMN `numero` INT(11) NULL DEFAULT NULL AFTER `estado`,
  ADD COLUMN `observacion` VARCHAR(255) NULL DEFAULT NULL AFTER `numero`,
  ADD INDEX `idx_pedidos_estado` (`estado`);

-- ------------------------------------------------------------
-- Ventas: subtotal y total desnormalizados para reportes rápidos
-- ------------------------------------------------------------
ALTER TABLE `ventas`
  ADD COLUMN `subtotal` DECIMAL(19,4) NOT NULL DEFAULT 0 AFTER `propina`,
  ADD COLUMN `total` DECIMAL(19,4) NOT NULL DEFAULT 0 AFTER `subtotal`,
  ADD INDEX `idx_ventas_fecha` (`fecha`),
  ADD INDEX `idx_ventas_estado` (`finalizado`, `estado`),
  ADD INDEX `idx_ventas_mesa` (`idMesa`, `finalizado`);

-- ------------------------------------------------------------
-- Índices de apoyo para reportes y reservas
-- ------------------------------------------------------------
ALTER TABLE `reservas`
  ADD INDEX `idx_reservas_due` (`due`);

ALTER TABLE `ingresos`
  ADD INDEX `idx_ingresos_fecha` (`fecha`);

ALTER TABLE `gastos`
  ADD INDEX `idx_gastos_fecha` (`fecha`);
