package co.coopernal.gym.dao;

import co.coopernal.gym.conexion.Conexion;
import co.coopernal.gym.modelo.Usuario;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * Acceso a la tabla usuarios con JDBC.
 */
public class UsuarioDAO {

    private static final String SQL_CONTAR = "SELECT COUNT(*) FROM usuarios";
    private static final String SQL_INSERTAR =
            "INSERT INTO usuarios (usuario, hash, sal, rol, intentos_fallidos, bloqueado) VALUES (?, ?, ?, ?, 0, FALSE)";
    private static final String SQL_SELECT =
            "SELECT id, usuario, hash, sal, rol, intentos_fallidos, bloqueado FROM usuarios ";
    private static final String SQL_BUSCAR = SQL_SELECT + "WHERE usuario = ?";
    private static final String SQL_LISTAR = SQL_SELECT + "ORDER BY id";
    private static final String SQL_INTENTO_FALLIDO =
            "UPDATE usuarios SET bloqueado = (intentos_fallidos + 1 >= ?), "
            + "intentos_fallidos = intentos_fallidos + 1 WHERE id = ?";
    private static final String SQL_REINICIAR =
            "UPDATE usuarios SET intentos_fallidos = 0, bloqueado = FALSE WHERE usuario = ?";
    private static final String SQL_ELIMINAR = "DELETE FROM usuarios WHERE usuario = ?";

    public int contar() throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_CONTAR);
             ResultSet resultado = sentencia.executeQuery()) {
            resultado.next();
            return resultado.getInt(1);
        }
    }

    public boolean insertar(Usuario usuario) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_INSERTAR)) {
            sentencia.setString(1, usuario.getUsuario());
            sentencia.setString(2, usuario.getHash());
            sentencia.setString(3, usuario.getSal());
            sentencia.setString(4, usuario.getRol().name());
            return sentencia.executeUpdate() == 1;
        }
    }

    public Usuario buscarPorUsuario(String nombreUsuario) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_BUSCAR)) {
            sentencia.setString(1, nombreUsuario);
            try (ResultSet resultado = sentencia.executeQuery()) {
                return resultado.next() ? mapear(resultado) : null;
            }
        }
    }

    public List<Usuario> listar() throws SQLException {
        List<Usuario> usuarios = new ArrayList<>();
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_LISTAR);
             ResultSet resultado = sentencia.executeQuery()) {
            while (resultado.next()) {
                usuarios.add(mapear(resultado));
            }
        }
        return usuarios;
    }

    /** Suma un intento fallido y bloquea al llegar al maximo. */
    public void registrarIntentoFallido(int id) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_INTENTO_FALLIDO)) {
            sentencia.setInt(1, Usuario.MAXIMO_INTENTOS);
            sentencia.setInt(2, id);
            sentencia.executeUpdate();
        }
    }

    /** Reinicia los intentos y desbloquea al usuario. */
    public boolean reiniciarIntentos(String nombreUsuario) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_REINICIAR)) {
            sentencia.setString(1, nombreUsuario);
            return sentencia.executeUpdate() == 1;
        }
    }

    public boolean eliminar(String nombreUsuario) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_ELIMINAR)) {
            sentencia.setString(1, nombreUsuario);
            return sentencia.executeUpdate() == 1;
        }
    }

    private Usuario mapear(ResultSet resultado) throws SQLException {
        Usuario usuario = new Usuario();
        usuario.setId(resultado.getInt("id"));
        usuario.setUsuario(resultado.getString("usuario"));
        usuario.setHash(resultado.getString("hash"));
        usuario.setSal(resultado.getString("sal"));
        usuario.setRol(Usuario.Rol.valueOf(resultado.getString("rol")));
        usuario.setIntentosFallidos(resultado.getInt("intentos_fallidos"));
        usuario.setBloqueado(resultado.getBoolean("bloqueado"));
        return usuario;
    }
}
