-- ============================================================
-- Disponibilidad diaria de platos/productos
-- Permite controlar cuántas unidades de cada artículo se pueden
-- vender por día (servicio). Si no hay fila, no hay límite.
-- ============================================================
USE `sirebar_maria2025`;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `articulo_disponibilidad` (
  `idArticulo` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `cantidad` int(11) NOT NULL DEFAULT 0,
  `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `actualizado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`idArticulo`, `fecha`),
  KEY `idx_disp_fecha` (`fecha`),
  CONSTRAINT `fk_disp_articulo` FOREIGN KEY (`idArticulo`) REFERENCES `articulo` (`idArticulo`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
