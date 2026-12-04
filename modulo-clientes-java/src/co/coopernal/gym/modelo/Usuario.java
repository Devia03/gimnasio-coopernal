package co.coopernal.gym.modelo;

/**
 * Usuario del sistema (tabla usuarios). Guarda el hash de la contrasena, nunca la contrasena.
 */
public class Usuario {

    /** Roles del sistema. */
    public enum Rol { ADMINISTRADOR, RECEPCION }

    public static final int MAXIMO_INTENTOS = 3;

    private int id;
    private String usuario;
    private String hash;
    private String sal;
    private Rol rol;
    private int intentosFallidos;
    private boolean bloqueado;

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public String getUsuario() { return usuario; }
    public void setUsuario(String usuario) { this.usuario = usuario; }

    public String getHash() { return hash; }
    public void setHash(String hash) { this.hash = hash; }

    public String getSal() { return sal; }
    public void setSal(String sal) { this.sal = sal; }

    public Rol getRol() { return rol; }
    public void setRol(Rol rol) { this.rol = rol; }

    public int getIntentosFallidos() { return intentosFallidos; }
    public void setIntentosFallidos(int intentosFallidos) { this.intentosFallidos = intentosFallidos; }

    public boolean isBloqueado() { return bloqueado; }
    public void setBloqueado(boolean bloqueado) { this.bloqueado = bloqueado; }

    public boolean esAdministrador() { return rol == Rol.ADMINISTRADOR; }

    @Override
    public String toString() {
        return String.format("%-4d %-20s %-14s %s", id, usuario, rol, bloqueado ? "Bloqueado" : "Activo");
    }
}
