-- Base de datos del sistema Gym Coopernal (MySQL / XAMPP)
CREATE DATABASE IF NOT EXISTS gym_coopernal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gym_coopernal;

-- Modulo de clientes
CREATE TABLE IF NOT EXISTS clientes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cedula VARCHAR(15) NOT NULL UNIQUE,
  nombre VARCHAR(80) NOT NULL,
  correo VARCHAR(100) NOT NULL,
  telefono VARCHAR(15),
  plan VARCHAR(30) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- Modulo de membresias (integrado con clientes mediante llave foranea)
CREATE TABLE IF NOT EXISTS membresias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT NOT NULL,
  plan VARCHAR(30) NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  estado VARCHAR(15) NOT NULL DEFAULT 'Activa',
  CONSTRAINT fk_membresia_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);

-- Seguridad: usuarios del sistema (contrasena guardada como hash PBKDF2 con sal)
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(40) NOT NULL UNIQUE,
  hash VARCHAR(100) NOT NULL,
  sal VARCHAR(50) NOT NULL,
  rol VARCHAR(20) NOT NULL,
  intentos_fallidos INT NOT NULL DEFAULT 0,
  bloqueado BOOLEAN NOT NULL DEFAULT FALSE
);

-- Datos de prueba
INSERT IGNORE INTO clientes (cedula, nombre, correo, telefono, plan) VALUES
('1017123404', 'Cliente Demo', 'cliente@coopernal.demo', '3001234567', 'Mensual'),
('1017123405', 'Sebastián Vélez', 'sebastian.velez@coopernal.demo', '3007654321', 'Trimestral');
