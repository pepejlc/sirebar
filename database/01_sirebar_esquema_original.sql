CREATE DATABASE  IF NOT EXISTS `sirebar_web` /*!40100 DEFAULT CHARACTER SET utf8 */;
USE `sirebar_web`;
-- MySQL dump 10.13  Distrib 5.6.19, for Win32 (x86)
--
-- Host: localhost    Database: sirebar_web
-- ------------------------------------------------------
-- Server version	5.6.20-enterprise-commercial-advanced

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `articulo`
--

DROP TABLE IF EXISTS `articulo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `articulo` (
  `idArticulo` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `estado` tinyint(4) DEFAULT '1',
  `precio` decimal(19,4) DEFAULT NULL,
  `imagen` mediumblob,
  `lugarPreparacion` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `insumo` tinyint(4) DEFAULT '0',
  `carne` tinyint(4) DEFAULT '0',
  `opciones` tinyint(4) DEFAULT '0',
  `limiteOpciones` int(11) DEFAULT '0',
  `idCategoria` int(11) DEFAULT NULL,
  `terminoCarne` varchar(100) CHARACTER SET utf8 DEFAULT 'medio',
  PRIMARY KEY (`idArticulo`),
  KEY `fk_idCategoria_productos_idx` (`idCategoria`),
  CONSTRAINT `fk_idCategoria_productos` FOREIGN KEY (`idCategoria`) REFERENCES `categorias` (`idCategoria`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=68 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `bitacora_eliminados`
--

DROP TABLE IF EXISTS `bitacora_eliminados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `bitacora_eliminados` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `idMesa` int(11) DEFAULT NULL,
  `idCaja` int(11) DEFAULT NULL,
  `idTrabajador` int(11) DEFAULT NULL,
  `idArticulo` int(11) DEFAULT NULL,
  `cantidad` decimal(19,4) DEFAULT '0.0000',
  `fecha` datetime DEFAULT NULL,
  `codigo` varchar(10) CHARACTER SET utf8 DEFAULT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `idVenta` int(11) DEFAULT NULL,
  `monto` decimal(19,4) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_idMesa_bitacora_eliminados_idx` (`idMesa`),
  KEY `fk_idTrabajador_bitacora_eliminados_idx` (`idTrabajador`),
  KEY `fk_idArticulo_bitacora_eliminados_idx` (`idArticulo`),
  KEY `fk_idVenta_bitacora_eliminados_idx` (`idVenta`),
  CONSTRAINT `fk_idArticulo_bitacora_eliminados` FOREIGN KEY (`idArticulo`) REFERENCES `articulo` (`idArticulo`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idMesa_bitacora_eliminados` FOREIGN KEY (`idMesa`) REFERENCES `mesas` (`idMesa`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idTrabajador_bitacora_eliminados` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idVenta_bitacora_eliminados` FOREIGN KEY (`idVenta`) REFERENCES `ventas` (`idVenta`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `caja_chica`
--

DROP TABLE IF EXISTS `caja_chica`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `caja_chica` (
  `idCajaChica` int(11) NOT NULL AUTO_INCREMENT,
  `fechaApertura` datetime DEFAULT NULL,
  `fechaCierre` datetime DEFAULT NULL,
  `declarado` decimal(19,4) DEFAULT '0.0000',
  `observacion` text CHARACTER SET utf8,
  `idCaja` int(11) NOT NULL,
  `idTrabajador` int(11) NOT NULL,
  `montoApertura` decimal(19,4) DEFAULT '0.0000',
  `fecha_registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `montoSistema` decimal(19,4) DEFAULT '0.0000',
  `status` tinyint(4) DEFAULT '1',
  PRIMARY KEY (`idCajaChica`),
  KEY `fk_idCaja_caja_chica_idx` (`idCaja`),
  KEY `fk_idTrabajador_caja_chica_idx` (`idTrabajador`),
  CONSTRAINT `fk_idCaja_caja_chica` FOREIGN KEY (`idCaja`) REFERENCES `cajas` (`idCaja`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idTrabajador_caja_chica` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `cajas`
--

DROP TABLE IF EXISTS `cajas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cajas` (
  `idCaja` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(45) CHARACTER SET utf8 NOT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `idTrabajador` int(11) NOT NULL,
  `estado` tinyint(4) DEFAULT '1',
  PRIMARY KEY (`idCaja`),
  UNIQUE KEY `nombre_UNIQUE` (`nombre`),
  KEY `fk_idTrabajador_cajas_idx` (`idTrabajador`),
  CONSTRAINT `fk_idTrabajador_cajas` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `categorias`
--

DROP TABLE IF EXISTS `categorias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `categorias` (
  `idCategoria` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `estado` int(11) DEFAULT '1',
  `idTrabajador` int(11) DEFAULT NULL,
  PRIMARY KEY (`idCategoria`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `clientes`
--

DROP TABLE IF EXISTS `clientes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `clientes` (
  `idCliente` int(11) NOT NULL AUTO_INCREMENT,
  `razonSocial` varchar(255) CHARACTER SET utf8 NOT NULL,
  `nit` varchar(15) CHARACTER SET utf8 NOT NULL,
  `actividad` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `contacto` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `telefono` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `email` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `celular` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `idTrabajador` int(11) NOT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `direccion` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `ciudad` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  PRIMARY KEY (`idCliente`),
  UNIQUE KEY `nit_UNIQUE` (`nit`),
  KEY `fk_idTrabajador_clientes_idx` (`idTrabajador`),
  CONSTRAINT `fk_idTrabajador_clientes` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Temporary view structure for view `clienteslv`
--

DROP TABLE IF EXISTS `clienteslv`;
/*!50001 DROP VIEW IF EXISTS `clienteslv`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `clienteslv` AS SELECT 
 1 AS `idCliente`,
 1 AS `razonSocial`,
 1 AS `nit`,
 1 AS `search`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `contatos`
--

DROP TABLE IF EXISTS `contatos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `contatos` (
  `idContacto` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `cargo` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `telefono` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `interno` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `celular` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `idProveedor` int(11) NOT NULL,
  `idTrabajador` int(11) NOT NULL,
  `email` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idContacto`),
  KEY `fk_idProveedor_contactos_idx` (`idProveedor`),
  KEY `fk_idTrabajador_contactos_idx` (`idTrabajador`),
  CONSTRAINT `fk_idProveedor_contactos` FOREIGN KEY (`idProveedor`) REFERENCES `proveedores` (`idProveedor`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idTrabajador_contactos` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `cuenta_acceso`
--

DROP TABLE IF EXISTS `cuenta_acceso`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cuenta_acceso` (
  `idTrabajador` int(11) NOT NULL,
  `username` varchar(45) CHARACTER SET utf8 NOT NULL,
  `password` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `estado` tinyint(4) DEFAULT '1',
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `username_UNIQUE` (`username`),
  UNIQUE KEY `idTrabajador_UNIQUE` (`idTrabajador`),
  CONSTRAINT `fk_idTrabajador_cuenta_acceso` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `cuentas_bancarias_proveedores`
--

DROP TABLE IF EXISTS `cuentas_bancarias_proveedores`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cuentas_bancarias_proveedores` (
  `idCuentaBancaria` int(11) NOT NULL AUTO_INCREMENT,
  `entidad` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `numeroCuenta` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `idMoneda` int(11) NOT NULL,
  `idProveedor` int(11) NOT NULL,
  `idTrabajador` int(11) NOT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idCuentaBancaria`),
  KEY `fk_idTrabajador_cuentas_bancarias_proveedores_idx` (`idTrabajador`),
  KEY `fk_idProveedor_cuentas_bancarias_proveedores_idx` (`idProveedor`),
  KEY `fk_idMonera_cuentas_bancarias_proveedores_idx` (`idMoneda`),
  CONSTRAINT `fk_idMonera_cuentas_bancarias_proveedores` FOREIGN KEY (`idMoneda`) REFERENCES `monedas` (`idMoneda`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idProveedor_cuentas_bancarias_proveedores` FOREIGN KEY (`idProveedor`) REFERENCES `proveedores` (`idProveedor`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idTrabajador_cuentas_bancarias_proveedores` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `cuentas_empresa`
--

DROP TABLE IF EXISTS `cuentas_empresa`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cuentas_empresa` (
  `idCuentaBancaria` int(11) NOT NULL AUTO_INCREMENT,
  `entidad` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `numeroCuenta` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `idMoneda` int(11) NOT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `persona` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  PRIMARY KEY (`idCuentaBancaria`),
  KEY `fk_idModeda_cuentas_empresa_idx` (`idMoneda`),
  CONSTRAINT `fk_idModeda_cuentas_empresa` FOREIGN KEY (`idMoneda`) REFERENCES `monedas` (`idMoneda`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `detalle_caja_chica`
--

DROP TABLE IF EXISTS `detalle_caja_chica`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `detalle_caja_chica` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `idCajaChica` int(11) DEFAULT NULL,
  `billete` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `monto` int(11) DEFAULT NULL,
  `cantidad` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_idCajaChica_detalle_caja_chica_idx` (`idCajaChica`),
  CONSTRAINT `fk_idCajaChica_detalle_caja_chica` FOREIGN KEY (`idCajaChica`) REFERENCES `caja_chica` (`idCajaChica`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `detalle_pedido`
--

DROP TABLE IF EXISTS `detalle_pedido`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `detalle_pedido` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `idPedido` int(11) DEFAULT NULL,
  `cantidad` decimal(19,4) DEFAULT NULL,
  `precioVenta` decimal(19,4) DEFAULT NULL,
  `idArticulo` int(11) DEFAULT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_idPedido_detalle_pedido_idx` (`idPedido`),
  KEY `fk_idArticulo_detalle_pedido_idx` (`idArticulo`),
  CONSTRAINT `fk_idArticulo_detalle_pedido` FOREIGN KEY (`idArticulo`) REFERENCES `articulo` (`idArticulo`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idPedido_detalle_pedido` FOREIGN KEY (`idPedido`) REFERENCES `pedidos` (`idPedido`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `detalle_venta`
--

DROP TABLE IF EXISTS `detalle_venta`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `detalle_venta` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `idVenta` int(11) DEFAULT NULL,
  `cantidad` decimal(19,4) DEFAULT NULL,
  `precioVenta` decimal(19,4) DEFAULT NULL,
  `idArticulo` int(11) DEFAULT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `opcionesJson` mediumtext CHARACTER SET utf8,
  PRIMARY KEY (`id`),
  KEY `fk_idVenta_detalle_venta_mayor_idx` (`idVenta`),
  KEY `fk_idArticulo_detalle_venta_idx` (`idArticulo`),
  CONSTRAINT `fk_idArticulo_detalle_venta` FOREIGN KEY (`idArticulo`) REFERENCES `articulo` (`idArticulo`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idVenta_detalle_venta_mayor` FOREIGN KEY (`idVenta`) REFERENCES `ventas` (`idVenta`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `dosificacion`
--

DROP TABLE IF EXISTS `dosificacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dosificacion` (
  `idDosificacion` int(11) NOT NULL AUTO_INCREMENT,
  `nroAutorizacion` varchar(200) CHARACTER SET utf8 DEFAULT NULL,
  `fechaLimiteEmision` date DEFAULT NULL,
  `nroInicial` int(11) DEFAULT NULL,
  `nroUltimo` int(11) DEFAULT NULL,
  `llave` longtext CHARACTER SET utf8,
  `leyenda` tinytext CHARACTER SET utf8,
  `estado` tinyint(4) DEFAULT '1',
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idDosificacion`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `empresa`
--

DROP TABLE IF EXISTS `empresa`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `empresa` (
  `idEmpresa` int(11) NOT NULL AUTO_INCREMENT,
  `razonSocial` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `nit` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `propietario` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `direccion` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `casaMatriz` tinyint(4) DEFAULT '1',
  `numeroSucursal` int(11) DEFAULT NULL,
  `telefonos` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `actvidad` text CHARACTER SET utf8,
  `facturar` tinyint(4) DEFAULT '1',
  `nroDigitos` tinyint(4) DEFAULT '2',
  `prop` tinyint(4) DEFAULT NULL,
  `almacenVentas` tinyint(4) DEFAULT '0',
  `pathBackUp` varchar(255) CHARACTER SET utf8 DEFAULT 'C:\\OpenRedBolivia\\backup',
  `autoBackUp` tinyint(4) DEFAULT '0',
  `logo` mediumblob,
  `mostrarServicios` tinyint(4) DEFAULT '0',
  `tipoCambio` decimal(19,4) DEFAULT '0.0000',
  `emailGerente` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `mailer` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `mailerPassword` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  PRIMARY KEY (`idEmpresa`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `factura`
--

DROP TABLE IF EXISTS `factura`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `factura` (
  `idFactura` int(11) NOT NULL AUTO_INCREMENT,
  `idCliente` int(11) DEFAULT NULL,
  `idVenta` int(11) DEFAULT NULL,
  `idDosificacion` int(11) DEFAULT NULL,
  `tipoVenta` tinyint(4) DEFAULT NULL,
  `estado` char(1) CHARACTER SET utf8 DEFAULT 'v',
  `fecha` datetime DEFAULT NULL,
  `total` decimal(19,4) DEFAULT NULL,
  `codigoControl` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `codigoQr` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `nroFactura` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `nit` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `importeCreditoFiscal` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `descuento` decimal(19,4) DEFAULT NULL,
  `nombreCliente` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `observacion` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  PRIMARY KEY (`idFactura`),
  UNIQUE KEY `idVenta_UNIQUE` (`idVenta`),
  KEY `fk_idCliente_factura_idx` (`idCliente`),
  KEY `fk_idDosificacion_factura_idx` (`idDosificacion`),
  KEY `fk_idVenta_detalle_venta_idx` (`idVenta`),
  CONSTRAINT `fk_idCliente_factura` FOREIGN KEY (`idCliente`) REFERENCES `clientes` (`idCliente`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idDosificacion_factura` FOREIGN KEY (`idDosificacion`) REFERENCES `dosificacion` (`idDosificacion`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idVenta_detalle_venta` FOREIGN KEY (`idVenta`) REFERENCES `ventas` (`idVenta`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `gastos`
--

DROP TABLE IF EXISTS `gastos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `gastos` (
  `idGasto` int(11) NOT NULL AUTO_INCREMENT,
  `idTrabajador` int(11) DEFAULT NULL,
  `idCaja` int(11) DEFAULT NULL,
  `monto` decimal(19,4) DEFAULT '0.0000',
  `fecha` datetime DEFAULT CURRENT_TIMESTAMP,
  `tipo` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `descripcion` tinytext CHARACTER SET utf8,
  PRIMARY KEY (`idGasto`),
  KEY `fk_idTrabajador_gastos_idx` (`idTrabajador`),
  KEY `fk_idCaja_gastos_idx` (`idCaja`),
  CONSTRAINT `fk_idCaja_gastos` FOREIGN KEY (`idCaja`) REFERENCES `cajas` (`idCaja`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idTrabajador_gastos` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `grupo`
--

DROP TABLE IF EXISTS `grupo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `grupo` (
  `idGrupo` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idGrupo`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `ingresos`
--

DROP TABLE IF EXISTS `ingresos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `ingresos` (
  `idIngreso` int(11) NOT NULL AUTO_INCREMENT,
  `monto` decimal(19,4) DEFAULT '0.0000',
  `fecha` datetime DEFAULT NULL,
  `descripcion` tinytext CHARACTER SET utf8,
  `idTrabajador` int(11) DEFAULT NULL,
  `idCaja` int(11) DEFAULT NULL,
  PRIMARY KEY (`idIngreso`),
  KEY `fk_idTrabajador_ingresos_idx` (`idTrabajador`),
  KEY `fk_idCaja_ingresos_idx` (`idCaja`),
  CONSTRAINT `fk_idCaja_ingresos` FOREIGN KEY (`idCaja`) REFERENCES `cajas` (`idCaja`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idTrabajador_ingresos` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `mesas`
--

DROP TABLE IF EXISTS `mesas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `mesas` (
  `idMesa` int(11) NOT NULL AUTO_INCREMENT,
  `x` double DEFAULT NULL,
  `y` double DEFAULT NULL,
  `nombre` varchar(50) CHARACTER SET utf8 DEFAULT NULL,
  `estado` tinyint(4) DEFAULT '1',
  `ocupado` tinyint(4) DEFAULT '0',
  `idSala` int(11) DEFAULT NULL,
  `padre` int(11) DEFAULT '0',
  PRIMARY KEY (`idMesa`),
  KEY `fk_idSala_mesas_idx` (`idSala`),
  CONSTRAINT `fk_idSala_mesas` FOREIGN KEY (`idSala`) REFERENCES `salas` (`idSala`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=98 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `modulos`
--

DROP TABLE IF EXISTS `modulos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `modulos` (
  `idModulo` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(45) CHARACTER SET utf8 NOT NULL,
  `idGrupo` int(11) NOT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idModulo`),
  UNIQUE KEY `nombre_UNIQUE` (`nombre`),
  KEY `fk_idGrupo_modulos_idx` (`idGrupo`),
  CONSTRAINT `fk_idGrupo_modulos` FOREIGN KEY (`idGrupo`) REFERENCES `grupo` (`idGrupo`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=56 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `monedas`
--

DROP TABLE IF EXISTS `monedas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `monedas` (
  `idMoneda` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `codigo` varchar(5) CHARACTER SET utf8 DEFAULT NULL,
  `pais` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `idTrabajador` int(11) NOT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idMoneda`),
  KEY `fk_idTrabajador_monedas_idx` (`idTrabajador`),
  CONSTRAINT `fk_idTrabajador_monedas` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `opciones`
--

DROP TABLE IF EXISTS `opciones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `opciones` (
  `idOpcion` int(11) NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `idArticulo` int(11) NOT NULL,
  `seleccionado` tinyint(4) DEFAULT '0',
  PRIMARY KEY (`idOpcion`),
  KEY `fk_idArticulos_opciones_idx` (`idArticulo`),
  CONSTRAINT `fk_idArticulos_opciones` FOREIGN KEY (`idArticulo`) REFERENCES `articulo` (`idArticulo`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=469 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pedidos`
--

DROP TABLE IF EXISTS `pedidos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pedidos` (
  `idPedido` int(11) NOT NULL AUTO_INCREMENT,
  `idVenta` int(11) DEFAULT NULL,
  `fecha` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idPedido`),
  KEY `fk_idVenta_pedidos_idx` (`idVenta`),
  CONSTRAINT `fk_idVenta_pedidos` FOREIGN KEY (`idVenta`) REFERENCES `ventas` (`idVenta`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `permisos`
--

DROP TABLE IF EXISTS `permisos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `permisos` (
  `idPermiso` int(11) NOT NULL AUTO_INCREMENT,
  `idTrabajador` int(11) NOT NULL,
  `idModulo` int(11) NOT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idPermiso`),
  KEY `fk_idTrabajador_permisos_idx` (`idTrabajador`),
  KEY `fk_idModulo_permisos_idx` (`idModulo`),
  CONSTRAINT `fk_idModulo_permisos` FOREIGN KEY (`idModulo`) REFERENCES `modulos` (`idModulo`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idTrabajador_permisos` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=491 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `proveedores`
--

DROP TABLE IF EXISTS `proveedores`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `proveedores` (
  `idProveedor` int(11) NOT NULL AUTO_INCREMENT,
  `razonSocial` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `nit` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `direccion` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `telefono` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `celular` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `email` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `fax` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idProveedor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `reservas`
--

DROP TABLE IF EXISTS `reservas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reservas` (
  `idReserva` int(11) NOT NULL AUTO_INCREMENT,
  `idMesa` int(11) DEFAULT NULL,
  `estado` tinyint(4) DEFAULT '1',
  `idVenta` int(11) DEFAULT '0',
  `due` datetime DEFAULT NULL,
  `hora` varchar(255) COLLATE utf8_bin DEFAULT NULL,
  `numPersonas` int(11) DEFAULT '0',
  `grupo` varchar(255) COLLATE utf8_bin DEFAULT NULL,
  `hotel` varchar(255) COLLATE utf8_bin DEFAULT NULL,
  `guia` varchar(255) COLLATE utf8_bin DEFAULT NULL,
  `celular` varchar(255) COLLATE utf8_bin DEFAULT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `idTrabajador` int(11) DEFAULT NULL,
  PRIMARY KEY (`idReserva`),
  KEY `fk_idTrabajador_reservas_idx` (`idTrabajador`),
  KEY `fk_idMesa_reservas_idx` (`idMesa`),
  CONSTRAINT `fk_idMesa_reservas` FOREIGN KEY (`idMesa`) REFERENCES `mesas` (`idMesa`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idTrabajador_reservas` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `salas`
--

DROP TABLE IF EXISTS `salas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `salas` (
  `idSala` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(60) CHARACTER SET utf8 DEFAULT NULL,
  `estado` tinyint(4) DEFAULT '1',
  PRIMARY KEY (`idSala`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `trabajadores`
--

DROP TABLE IF EXISTS `trabajadores`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trabajadores` (
  `idTrabajador` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(45) CHARACTER SET utf8 NOT NULL,
  `apellidos` varchar(60) CHARACTER SET utf8 NOT NULL,
  `ci` varchar(20) CHARACTER SET utf8 DEFAULT NULL,
  `sexo` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `fechaNacimiento` date DEFAULT NULL,
  `telefono` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `celular` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `email` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `pReferencia` varchar(150) CHARACTER SET utf8 DEFAULT NULL,
  `tReferencia` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `foto` mediumblob,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `direccion` varchar(255) CHARACTER SET utf8 DEFAULT 'S/N',
  PRIMARY KEY (`idTrabajador`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `venta_credito`
--

DROP TABLE IF EXISTS `venta_credito`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `venta_credito` (
  `idVentaCredito` int(11) NOT NULL AUTO_INCREMENT,
  `idVenta` int(11) DEFAULT NULL,
  `idTrabajador` int(11) DEFAULT NULL,
  `abono` decimal(19,4) DEFAULT NULL,
  `fecha` date DEFAULT NULL,
  `registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `tipoPago` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `observacion` tinytext CHARACTER SET utf8,
  `estado` char(1) CHARACTER SET utf8 DEFAULT 'c',
  PRIMARY KEY (`idVentaCredito`),
  KEY `fk_idVenta_venta_credito_idx` (`idVenta`),
  KEY `fk_idTrabajador_venta_credito_idx` (`idTrabajador`),
  CONSTRAINT `fk_idTrabajador_venta_credito` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idVenta_venta_credito` FOREIGN KEY (`idVenta`) REFERENCES `ventas` (`idVenta`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `ventas`
--

DROP TABLE IF EXISTS `ventas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `ventas` (
  `idVenta` int(11) NOT NULL AUTO_INCREMENT,
  `fecha` datetime DEFAULT CURRENT_TIMESTAMP,
  `estado` tinyint(4) DEFAULT '1',
  `idTrabajador` int(11) DEFAULT NULL,
  `tieneDescuento` tinyint(4) DEFAULT '0',
  `montoDescuento` decimal(19,4) DEFAULT NULL,
  `idCliente` int(11) DEFAULT NULL,
  `montoEfectivo` decimal(19,4) DEFAULT '0.0000',
  `tipo` varchar(45) CHARACTER SET utf8 DEFAULT NULL,
  `finalizado` tinyint(4) DEFAULT '0',
  `idMesa` int(11) DEFAULT NULL,
  `extras` varchar(255) CHARACTER SET utf8 DEFAULT NULL,
  `propina` decimal(19,4) DEFAULT '0.0000',
  `observacion` tinytext COLLATE utf8_bin,
  `fechaEntrega` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idVenta`),
  KEY `fk_idTrabajador_venta_mayor_idx` (`idTrabajador`),
  KEY `fk_idCliente_Ventas_idx` (`idCliente`),
  KEY `fk_idMesa_ventas_idx` (`idMesa`),
  CONSTRAINT `fk_idCliente_Ventas` FOREIGN KEY (`idCliente`) REFERENCES `clientes` (`idCliente`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idMesa_ventas` FOREIGN KEY (`idMesa`) REFERENCES `mesas` (`idMesa`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_idTrabajador_venta_mayor` FOREIGN KEY (`idTrabajador`) REFERENCES `trabajadores` (`idTrabajador`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_bin;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Temporary view structure for view `ventasdatagrid`
--

DROP TABLE IF EXISTS `ventasdatagrid`;
/*!50001 DROP VIEW IF EXISTS `ventasdatagrid`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `ventasdatagrid` AS SELECT 
 1 AS `idVenta`,
 1 AS `observacion`,
 1 AS `fechaEntrega`,
 1 AS `finalizado`,
 1 AS `idTrabajador`,
 1 AS `Cliente`,
 1 AS `nit`,
 1 AS `fecha`,
 1 AS `conTarjeta`,
 1 AS `factura`,
 1 AS `estado`,
 1 AS `tipo`,
 1 AS `propina`,
 1 AS `total`,
 1 AS `totalAbono`,
 1 AS `trabajador`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `view_categorias_producto_mas_vendido`
--

DROP TABLE IF EXISTS `view_categorias_producto_mas_vendido`;
/*!50001 DROP VIEW IF EXISTS `view_categorias_producto_mas_vendido`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `view_categorias_producto_mas_vendido` AS SELECT 
 1 AS `idCategoria`,
 1 AS `nombre`,
 1 AS `estado`,
 1 AS `idTrabajador`,
 1 AS `orderp`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `view_reservas`
--

DROP TABLE IF EXISTS `view_reservas`;
/*!50001 DROP VIEW IF EXISTS `view_reservas`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `view_reservas` AS SELECT 
 1 AS `idReserva`,
 1 AS `idMesa`,
 1 AS `estado`,
 1 AS `idVenta`,
 1 AS `due`,
 1 AS `hora`,
 1 AS `numPersonas`,
 1 AS `grupo`,
 1 AS `hotel`,
 1 AS `guia`,
 1 AS `celular`,
 1 AS `registro`,
 1 AS `idTrabajador`,
 1 AS `trabajador`,
 1 AS `mesa`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `view_venta_ordenado_mas_vendido`
--

DROP TABLE IF EXISTS `view_venta_ordenado_mas_vendido`;
/*!50001 DROP VIEW IF EXISTS `view_venta_ordenado_mas_vendido`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `view_venta_ordenado_mas_vendido` AS SELECT 
 1 AS `idArticulo`,
 1 AS `nombre`,
 1 AS `estado`,
 1 AS `precio`,
 1 AS `imagen`,
 1 AS `lugarPreparacion`,
 1 AS `insumo`,
 1 AS `carne`,
 1 AS `opciones`,
 1 AS `limiteOpciones`,
 1 AS `idCategoria`,
 1 AS `terminoCarne`,
 1 AS `orderp`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `viewarticulosdatagrid`
--

DROP TABLE IF EXISTS `viewarticulosdatagrid`;
/*!50001 DROP VIEW IF EXISTS `viewarticulosdatagrid`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `viewarticulosdatagrid` AS SELECT 
 1 AS `nombre`,
 1 AS `idArticulo`,
 1 AS `estado`,
 1 AS `precio`,
 1 AS `carne`,
 1 AS `opciones`,
 1 AS `lugarPreparacion`,
 1 AS `LimiteOpciones`,
 1 AS `categoria`,
 1 AS `idCategoria`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `viewbitacoraeliminadosventas`
--

DROP TABLE IF EXISTS `viewbitacoraeliminadosventas`;
/*!50001 DROP VIEW IF EXISTS `viewbitacoraeliminadosventas`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `viewbitacoraeliminadosventas` AS SELECT 
 1 AS `codigo`,
 1 AS `articulo`,
 1 AS `idArticulo`,
 1 AS `idMesa`,
 1 AS `mesa`,
 1 AS `idTrabajador`,
 1 AS `trabajador`,
 1 AS `id`,
 1 AS `fecha`,
 1 AS `registro`,
 1 AS `idCaja`,
 1 AS `caja`,
 1 AS `monto`,
 1 AS `idVenta`,
 1 AS `cantidad`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `viewcajachicadatagrid`
--

DROP TABLE IF EXISTS `viewcajachicadatagrid`;
/*!50001 DROP VIEW IF EXISTS `viewcajachicadatagrid`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `viewcajachicadatagrid` AS SELECT 
 1 AS `idCajaChica`,
 1 AS `fechaApertura`,
 1 AS `fechaCierre`,
 1 AS `declarado`,
 1 AS `observacion`,
 1 AS `idCaja`,
 1 AS `idTrabajador`,
 1 AS `montoApertura`,
 1 AS `fecha_registro`,
 1 AS `montoSistema`,
 1 AS `status`,
 1 AS `caja`,
 1 AS `trabajador`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `viewgastos`
--

DROP TABLE IF EXISTS `viewgastos`;
/*!50001 DROP VIEW IF EXISTS `viewgastos`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `viewgastos` AS SELECT 
 1 AS `idGasto`,
 1 AS `idTrabajador`,
 1 AS `idCaja`,
 1 AS `monto`,
 1 AS `fecha`,
 1 AS `tipo`,
 1 AS `descripcion`,
 1 AS `caja`,
 1 AS `trabajador`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `viewingresos`
--

DROP TABLE IF EXISTS `viewingresos`;
/*!50001 DROP VIEW IF EXISTS `viewingresos`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `viewingresos` AS SELECT 
 1 AS `idIngreso`,
 1 AS `monto`,
 1 AS `fecha`,
 1 AS `descripcion`,
 1 AS `idTrabajador`,
 1 AS `idCaja`,
 1 AS `caja`,
 1 AS `trabajador`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `viewproductomasvendido`
--

DROP TABLE IF EXISTS `viewproductomasvendido`;
/*!50001 DROP VIEW IF EXISTS `viewproductomasvendido`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `viewproductomasvendido` AS SELECT 
 1 AS `idArticulo`,
 1 AS `cantidad`,
 1 AS `producto`,
 1 AS `precio`,
 1 AS `categoria`,
 1 AS `idCategoria`,
 1 AS `fecha`,
 1 AS `estado`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `clienteslv`
--

/*!50001 DROP VIEW IF EXISTS `clienteslv`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `clienteslv` AS select `clientes`.`idCliente` AS `idCliente`,`clientes`.`razonSocial` AS `razonSocial`,`clientes`.`nit` AS `nit`,concat_ws(' ',`clientes`.`razonSocial`,`clientes`.`nit`) AS `search` from `clientes` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `ventasdatagrid`
--

/*!50001 DROP VIEW IF EXISTS `ventasdatagrid`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `ventasdatagrid` AS select `v`.`idVenta` AS `idVenta`,`v`.`observacion` AS `observacion`,`v`.`fechaEntrega` AS `fechaEntrega`,`v`.`finalizado` AS `finalizado`,`v`.`idTrabajador` AS `idTrabajador`,`c`.`razonSocial` AS `Cliente`,`c`.`nit` AS `nit`,`v`.`fecha` AS `fecha`,`v`.`tieneDescuento` AS `conTarjeta`,ifnull((select `factura`.`nroFactura` from `factura` where (`factura`.`idVenta` = `v`.`idVenta`)),'-----') AS `factura`,`v`.`estado` AS `estado`,`v`.`tipo` AS `tipo`,`v`.`propina` AS `propina`,(select ifnull(sum((`detalle_venta`.`precioVenta` * `detalle_venta`.`cantidad`)),0) from `detalle_venta` where (`detalle_venta`.`idVenta` = `v`.`idVenta`)) AS `total`,(select ifnull(sum(`venta_credito`.`abono`),0) from `venta_credito` where (`venta_credito`.`idVenta` = `v`.`idVenta`)) AS `totalAbono`,(select concat(`trabajadores`.`nombre`,' ',`trabajadores`.`apellidos`) from `trabajadores` where (`trabajadores`.`idTrabajador` = `v`.`idTrabajador`)) AS `trabajador` from (`ventas` `v` join `clientes` `c` on((`c`.`idCliente` = `v`.`idCliente`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `view_categorias_producto_mas_vendido`
--

/*!50001 DROP VIEW IF EXISTS `view_categorias_producto_mas_vendido`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `view_categorias_producto_mas_vendido` AS select `c`.`idCategoria` AS `idCategoria`,`c`.`nombre` AS `nombre`,`c`.`estado` AS `estado`,`c`.`idTrabajador` AS `idTrabajador`,(select ifnull(sum(`sdv`.`idArticulo`),0) from (`detalle_venta` `sdv` join `articulo` `sa` on((`sdv`.`idArticulo` = `sa`.`idArticulo`))) where (`sa`.`idCategoria` = `c`.`idCategoria`)) AS `orderp` from `categorias` `c` where (`c`.`estado` = 1) order by `c`.`nombre` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `view_reservas`
--

/*!50001 DROP VIEW IF EXISTS `view_reservas`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `view_reservas` AS select `r`.`idReserva` AS `idReserva`,`r`.`idMesa` AS `idMesa`,`r`.`estado` AS `estado`,`r`.`idVenta` AS `idVenta`,`r`.`due` AS `due`,`r`.`hora` AS `hora`,`r`.`numPersonas` AS `numPersonas`,`r`.`grupo` AS `grupo`,`r`.`hotel` AS `hotel`,`r`.`guia` AS `guia`,`r`.`celular` AS `celular`,`r`.`registro` AS `registro`,`r`.`idTrabajador` AS `idTrabajador`,concat(`t`.`nombre`,' ',`t`.`apellidos`) AS `trabajador`,`m`.`nombre` AS `mesa` from ((`reservas` `r` join `trabajadores` `t` on((`t`.`idTrabajador` = `r`.`idTrabajador`))) join `mesas` `m` on((`m`.`idMesa` = `r`.`idMesa`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `view_venta_ordenado_mas_vendido`
--

/*!50001 DROP VIEW IF EXISTS `view_venta_ordenado_mas_vendido`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `view_venta_ordenado_mas_vendido` AS select `a`.`idArticulo` AS `idArticulo`,`a`.`nombre` AS `nombre`,`a`.`estado` AS `estado`,`a`.`precio` AS `precio`,`a`.`imagen` AS `imagen`,`a`.`lugarPreparacion` AS `lugarPreparacion`,`a`.`insumo` AS `insumo`,`a`.`carne` AS `carne`,`a`.`opciones` AS `opciones`,`a`.`limiteOpciones` AS `limiteOpciones`,`a`.`idCategoria` AS `idCategoria`,`a`.`terminoCarne` AS `terminoCarne`,(select ifnull(sum(`sdv`.`cantidad`),0) from `detalle_venta` `sdv` where (`sdv`.`idArticulo` = `a`.`idArticulo`)) AS `orderp` from `articulo` `a` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `viewarticulosdatagrid`
--

/*!50001 DROP VIEW IF EXISTS `viewarticulosdatagrid`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `viewarticulosdatagrid` AS select `a`.`nombre` AS `nombre`,`a`.`idArticulo` AS `idArticulo`,`a`.`estado` AS `estado`,`a`.`precio` AS `precio`,`a`.`carne` AS `carne`,`a`.`opciones` AS `opciones`,`a`.`lugarPreparacion` AS `lugarPreparacion`,`a`.`limiteOpciones` AS `LimiteOpciones`,`c`.`nombre` AS `categoria`,`c`.`idCategoria` AS `idCategoria` from (`articulo` `a` join `categorias` `c` on((`c`.`idCategoria` = `a`.`idCategoria`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `viewbitacoraeliminadosventas`
--

/*!50001 DROP VIEW IF EXISTS `viewbitacoraeliminadosventas`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `viewbitacoraeliminadosventas` AS select `b`.`codigo` AS `codigo`,`a`.`nombre` AS `articulo`,`a`.`idArticulo` AS `idArticulo`,`m`.`idMesa` AS `idMesa`,`m`.`nombre` AS `mesa`,`t`.`idTrabajador` AS `idTrabajador`,concat_ws(' ',`t`.`nombre`,`t`.`apellidos`) AS `trabajador`,`b`.`id` AS `id`,`b`.`fecha` AS `fecha`,`b`.`registro` AS `registro`,`c`.`idCaja` AS `idCaja`,`c`.`nombre` AS `caja`,`b`.`monto` AS `monto`,`v`.`idVenta` AS `idVenta`,`b`.`cantidad` AS `cantidad` from (((((`bitacora_eliminados` `b` join `articulo` `a` on((`a`.`idArticulo` = `b`.`idArticulo`))) join `cajas` `c` on((`c`.`idCaja` = `b`.`idCaja`))) join `mesas` `m` on((`m`.`idMesa` = `b`.`idMesa`))) join `trabajadores` `t` on((`t`.`idTrabajador` = `b`.`idTrabajador`))) join `ventas` `v` on((`v`.`idVenta` = `b`.`idVenta`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `viewcajachicadatagrid`
--

/*!50001 DROP VIEW IF EXISTS `viewcajachicadatagrid`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `viewcajachicadatagrid` AS select `cc`.`idCajaChica` AS `idCajaChica`,`cc`.`fechaApertura` AS `fechaApertura`,`cc`.`fechaCierre` AS `fechaCierre`,`cc`.`declarado` AS `declarado`,`cc`.`observacion` AS `observacion`,`cc`.`idCaja` AS `idCaja`,`cc`.`idTrabajador` AS `idTrabajador`,`cc`.`montoApertura` AS `montoApertura`,`cc`.`fecha_registro` AS `fecha_registro`,`cc`.`montoSistema` AS `montoSistema`,`cc`.`status` AS `status`,(select `cajas`.`nombre` from `cajas` where (`cajas`.`idCaja` = `cc`.`idCaja`)) AS `caja`,(select concat(`trabajadores`.`nombre`,' ',`trabajadores`.`apellidos`) from `trabajadores` where (`trabajadores`.`idTrabajador` = `cc`.`idTrabajador`)) AS `trabajador` from `caja_chica` `cc` order by `cc`.`idCajaChica` desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `viewgastos`
--

/*!50001 DROP VIEW IF EXISTS `viewgastos`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `viewgastos` AS select `g`.`idGasto` AS `idGasto`,`g`.`idTrabajador` AS `idTrabajador`,`g`.`idCaja` AS `idCaja`,`g`.`monto` AS `monto`,`g`.`fecha` AS `fecha`,`g`.`tipo` AS `tipo`,`g`.`descripcion` AS `descripcion`,ifnull((select `cajas`.`nombre` from `cajas` where (`cajas`.`idCaja` = `g`.`idCaja`)),'-----') AS `caja`,ifnull((select concat(`trabajadores`.`nombre`,'',`trabajadores`.`apellidos`) from `trabajadores` where (`trabajadores`.`idTrabajador` = `g`.`idTrabajador`)),'No definido') AS `trabajador` from `gastos` `g` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `viewingresos`
--

/*!50001 DROP VIEW IF EXISTS `viewingresos`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `viewingresos` AS select `i`.`idIngreso` AS `idIngreso`,`i`.`monto` AS `monto`,`i`.`fecha` AS `fecha`,`i`.`descripcion` AS `descripcion`,`i`.`idTrabajador` AS `idTrabajador`,`i`.`idCaja` AS `idCaja`,ifnull((select `cajas`.`nombre` from `cajas` where (`cajas`.`idCaja` = `i`.`idCaja`)),'-----') AS `caja`,ifnull((select concat(`trabajadores`.`nombre`,'',`trabajadores`.`apellidos`) from `trabajadores` where (`trabajadores`.`idTrabajador` = `i`.`idTrabajador`)),'No definido') AS `trabajador` from `ingresos` `i` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `viewproductomasvendido`
--

/*!50001 DROP VIEW IF EXISTS `viewproductomasvendido`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `viewproductomasvendido` AS select `dv`.`idArticulo` AS `idArticulo`,`dv`.`cantidad` AS `cantidad`,(select `articulo`.`nombre` from `articulo` where (`articulo`.`idArticulo` = `dv`.`idArticulo`)) AS `producto`,(select `articulo`.`precio` from `articulo` where (`articulo`.`idArticulo` = `dv`.`idArticulo`)) AS `precio`,(select `viewarticulosdatagrid`.`categoria` from `viewarticulosdatagrid` where (`viewarticulosdatagrid`.`idArticulo` = `dv`.`idArticulo`)) AS `categoria`,(select `viewarticulosdatagrid`.`idCategoria` from `viewarticulosdatagrid` where (`viewarticulosdatagrid`.`idArticulo` = `dv`.`idArticulo`)) AS `idCategoria`,(select `ventas`.`fecha` from `ventas` where (`ventas`.`idVenta` = `dv`.`idVenta`)) AS `fecha`,(select `ventas`.`estado` from `ventas` where (`ventas`.`idVenta` = `dv`.`idVenta`)) AS `estado` from `detalle_venta` `dv` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-02-07 20:32:04
