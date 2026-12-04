package co.coopernal.gym.servicio;

import co.coopernal.gym.dao.UsuarioDAO;
import co.coopernal.gym.modelo.Usuario;
import co.coopernal.gym.seguridad.Seguridad;

import java.sql.SQLException;

/**
 * Inicio de sesion, creacion de usuarios y bloqueo por intentos fallidos.
 */
public class AutenticacionServicio {

    public static final int LONGITUD_MINIMA = 8;

    private final UsuarioDAO usuarioDAO = new UsuarioDAO();

    /** Resultado de un intento de inicio de sesion. */
    public static final class Resultado {
        private final Usuario usuario;
        private final String mensaje;

        private Resultado(Usuario usuario, String mensaje) {
            this.usuario = usuario;
            this.mensaje = mensaje;
        }

        public Usuario getUsuario() { return usuario; }
        public String getMensaje() { return mensaje; }
        public boolean esExitoso() { return usuario != null; }
    }

    public boolean existenUsuarios() throws SQLException {
        return usuarioDAO.contar() > 0;
    }

    /**
     * Valida usuario y contrasena. Tras 3 intentos fallidos el usuario queda bloqueado.
     * El mensaje de error no revela si el usuario existe.
     */
    public Resultado iniciarSesion(String nombreUsuario, char[] contrasena) throws SQLException {
        Usuario usuario = usuarioDAO.buscarPorUsuario(nombreUsuario);
        if (usuario == null) {
            return new Resultado(null, "Usuario o contrasena incorrectos.");
        }
        if (usuario.isBloqueado()) {
            return new Resultado(null, "Usuario bloqueado por intentos fallidos. Contacta al administrador.");
        }
        if (Seguridad.verificar(contrasena, usuario.getSal(), usuario.getHash())) {
            usuarioDAO.reiniciarIntentos(nombreUsuario);
            return new Resultado(usuario, "Bienvenido, " + usuario.getUsuario() + " (" + usuario.getRol() + ").");
        }
        usuarioDAO.registrarIntentoFallido(usuario.getId());
        int restantes = Usuario.MAXIMO_INTENTOS - (usuario.getIntentosFallidos() + 1);
        return new Resultado(null, restantes > 0
                ? "Usuario o contrasena incorrectos. Intentos restantes: " + restantes + "."
                : "Usuario bloqueado por intentos fallidos. Contacta al administrador.");
    }

    /** Crea un usuario con la contrasena cifrada. */
    public String crearUsuario(String nombreUsuario, char[] contrasena, Usuario.Rol rol) throws SQLException {
        if (nombreUsuario == null || nombreUsuario.isBlank()) {
            return "Error: el usuario es obligatorio.";
        }
        if (contrasena.length < LONGITUD_MINIMA) {
            return "Error: la contrasena debe tener al menos " + LONGITUD_MINIMA + " caracteres.";
        }
        if (usuarioDAO.buscarPorUsuario(nombreUsuario) != null) {
            return "Error: el usuario " + nombreUsuario + " ya existe.";
        }
        Usuario usuario = new Usuario();
        usuario.setUsuario(nombreUsuario.trim());
        usuario.setSal(Seguridad.generarSal());
        usuario.setHash(Seguridad.calcularHash(contrasena, usuario.getSal()));
        usuario.setRol(rol);
        usuarioDAO.insertar(usuario);
        return "Usuario " + nombreUsuario + " creado con rol " + rol + ".";
    }

    public boolean desbloquear(String nombreUsuario) throws SQLException {
        return usuarioDAO.reiniciarIntentos(nombreUsuario);
    }
}
