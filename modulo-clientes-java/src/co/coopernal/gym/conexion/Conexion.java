package co.coopernal.gym.conexion;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * Administra la conexion a la base de datos MySQL usando JDBC.
 * Proyecto Gym Coopernal - Modulo de clientes.
 */
public class Conexion {

    // Datos de conexion (XAMPP por defecto: usuario root sin contrasena)
    private static final String URL = "jdbc:mysql://localhost:3306/gym_coopernal";
    private static final String USUARIO = "root";
    private static final String CONTRASENA = "";

    private Conexion() {
        // Clase utilitaria: no se instancia
    }

    /**
     * Abre y retorna una conexion nueva a la base de datos.
     *
     * @return conexion activa a gym_coopernal
     * @throws SQLException si no se puede conectar
     */
    public static Connection obtenerConexion() throws SQLException {
        return DriverManager.getConnection(URL, USUARIO, CONTRASENA);
    }
}
