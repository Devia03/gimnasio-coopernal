# Gym Coopernal · Módulos de clientes y membresías (Java + JDBC + MySQL)

Aplicación de consola que integra dos módulos del sistema Gym Coopernal:

- **Clientes**: CRUD completo (registrar, listar, buscar, actualizar, eliminar).
- **Membresías**: venta, listado, historial por cliente y cancelación.

Los módulos se integran por medio de la base de datos (llave foránea `membresias.cliente_id → clientes.id`)
y de la clase `MembresiaServicio`, que usa los dos DAO y aplica las reglas de negocio.

## Estructura

```
modulo-clientes-java/
├── lib/                       Conector JDBC de MySQL (mysql-connector-j-8.4.0.jar)
├── sql/gym_coopernal.sql      Script de la base de datos (tablas y datos de prueba)
└── src/co/coopernal/gym/
    ├── conexion/Conexion.java          Conexión a MySQL con JDBC (DriverManager)
    ├── modelo/Cliente.java             Datos de un cliente
    ├── modelo/Membresia.java           Datos de una membresía
    ├── modelo/PlanMembresia.java       Planes: Mensual, Trimestral, Anual
    ├── dao/ClienteDAO.java             CRUD de clientes
    ├── dao/MembresiaDAO.java           CRUD de membresías (consultas con JOIN)
    ├── servicio/MembresiaServicio.java Integración de clientes y membresías
    └── Main.java                       Menú principal con los dos módulos
```

## Reglas de integración (MembresiaServicio)

1. Solo se vende una membresía a un cliente que **existe** y está **activo**.
2. El plan debe ser válido (Mensual, Trimestral o Anual).
3. La membresía activa anterior del cliente se **cancela** automáticamente.
4. La fecha de fin y el valor se calculan según el plan.
5. El campo `plan` del cliente se **actualiza** con el plan vendido.
6. Si se elimina un cliente, sus membresías se eliminan en cascada.

## Ambiente de desarrollo y pruebas

| Herramienta | Versión |
|---|---|
| Java (JDK Eclipse Temurin) | 21.0.13 |
| MySQL / MariaDB (XAMPP) | XAMPP 8.2.12 |
| Conector JDBC | mysql-connector-j 8.4.0 |
| Editor | Visual Studio Code |
| Control de versiones | Git 2.56.1 + GitHub |
| Sistema operativo | Windows 11 |

## Cómo ejecutarlo (PowerShell, dentro de esta carpeta)

1. Encender MySQL en XAMPP y ejecutar `sql/gym_coopernal.sql` en phpMyAdmin (pestaña SQL).
2. Compilar:
   ```
   javac -cp "lib/*" -d bin (Get-ChildItem -Recurse src -Filter *.java).FullName
   ```
3. Ejecutar:
   ```
   java -cp "bin;lib/*" co.coopernal.gym.Main
   ```

## Estándar de codificación aplicado

- Paquetes en minúscula (`co.coopernal.gym.servicio`).
- Clases en PascalCase (`MembresiaServicio`), métodos y variables en camelCase (`venderMembresia`).
- Constantes en MAYÚSCULAS (`SQL_INSERTAR`, `ESTADO_ACTIVA`).
- Separación por capas: conexión, modelo, acceso a datos (DAO), servicio (reglas de negocio) y presentación (menú).
- Consultas con `PreparedStatement` (evita inyección SQL) y `try-with-resources` para cerrar conexiones.
- Comentarios Javadoc en clases y métodos.

## Ajustes de calidad (GA11)

1. En phpMyAdmin > SQL ejecuta `sql/gym_coopernal.sql` (crea la tabla `usuarios`) y luego `sql/usuario_app.sql` (crea el usuario `gym_app` con contrasena).
2. Copia `config.example.properties` como `config.properties` y escribe la contrasena de `gym_app`. Este archivo no se sube a GitHub.
3. Ejecuta el sistema: la primera vez pide crear el usuario administrador; despues pide iniciar sesion. Tras 3 intentos fallidos el usuario queda bloqueado.
4. Pruebas unitarias: `powershell -ExecutionPolicy Bypass -File ejecutar_pruebas.ps1`
5. Medicion de desempeno (1.000 clientes): `java -cp "bin;lib/*" co.coopernal.gym.herramientas.MedicionDesempeno`
