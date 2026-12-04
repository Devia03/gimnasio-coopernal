-- Usuario de base de datos exclusivo para la aplicacion (reemplaza el uso de root sin contrasena).
-- Ejecutar en phpMyAdmin > SQL. Cambia la contrasena por una propia antes de ejecutarlo.
CREATE USER IF NOT EXISTS 'gym_app'@'localhost' IDENTIFIED BY 'CambiaEstaClave2026';
GRANT SELECT, INSERT, UPDATE, DELETE ON gym_coopernal.* TO 'gym_app'@'localhost';
FLUSH PRIVILEGES;
