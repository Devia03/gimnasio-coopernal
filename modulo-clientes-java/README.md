# Módulo de clientes · Gym Coopernal (Java + JDBC + MySQL)

CRUD de la tabla `clientes` de la base de datos `gym_coopernal`, con conexión JDBC a MySQL (XAMPP).

## Estructura

```
modulo-clientes-java/
├── lib/                 Conector JDBC de MySQL (mysql-connector-j)
└── src/co/coopernal/gym/
    ├── conexion/Conexion.java   Conexión a MySQL con DriverManager (JDBC)
    ├── modelo/Cliente.java      Clase que representa un cliente
    ├── dao/ClienteDAO.java      Operaciones CRUD con PreparedStatement
    └── Main.java                Menú de consola para probar el CRUD
```

## Cómo ejecutarlo (PowerShell, dentro de esta carpeta)

1. Encender MySQL en XAMPP.
2. Compilar:
   ```
   javac -cp "lib/*" -d bin (Get-ChildItem -Recurse src -Filter *.java).FullName
   ```
3. Ejecutar:
   ```
   java -cp "bin;lib/*" co.coopernal.gym.Main
   ```

## Estándar de codificación aplicado

- Paquetes en minúscula (`co.coopernal.gym.dao`).
- Clases en PascalCase (`ClienteDAO`), métodos y variables en camelCase (`buscarPorCedula`).
- Constantes en MAYÚSCULAS (`SQL_INSERTAR`, `URL`).
- Una responsabilidad por clase: conexión, modelo, acceso a datos y menú separados.
- Consultas con `PreparedStatement` (evita inyección SQL) y `try-with-resources` para cerrar conexiones.
- Comentarios Javadoc en clases y métodos.
