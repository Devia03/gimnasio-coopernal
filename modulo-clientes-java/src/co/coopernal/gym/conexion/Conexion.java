package co.coopernal.gym.conexion;

import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/**
 * Administra la conexion a la base de datos MySQL usando JDBC.
 * Los datos de conexion se leen del archivo config.properties (no se guardan en el codigo
 * ni en el repositorio). Ver config.example.properties.
 */
public class Conexion {

    private static final String ARCHIVO_CONFIG = "config.properties";
    private static Properties configuracion;

    private Conexion() {
        // Clase utilitaria: no se instancia
    }

    /**
     * Abre y retorna una conexion nueva a la base de datos.
     *
     * @return conexion activa a la base configurada
     * @throws SQLException si no se puede leer la configuracion o conectar
     */
    public static Connection obtenerConexion() throws SQLException {
        Properties config = obtenerConfiguracion();
        return DriverManager.getConnection(
                config.getProperty("db.url"),
                config.getProperty("db.usuario"),
                config.getProperty("db.contrasena", ""));
    }

    /** Carga config.properties una sola vez. */
    private static synchronized Properties obtenerConfiguracion() throws SQLException {
        if (configuracion == null) {
            Properties propiedades = new Properties();
            try (InputStream entrada = new FileInputStream(ARCHIVO_CONFIG)) {
                propiedades.load(entrada);
            } catch (IOException e) {
                throw new SQLException("No se encontro " + ARCHIVO_CONFIG
                        + ". Copia config.example.properties como config.properties y escribe los datos de conexion.");
            }
            configuracion = propiedades;
        }
        return configuracion;
    }
}
