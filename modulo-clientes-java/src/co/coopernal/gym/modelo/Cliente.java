package co.coopernal.gym.modelo;

/**
 * Representa un cliente del gimnasio (tabla clientes).
 */
public class Cliente {

    private int id;
    private String cedula;
    private String nombre;
    private String correo;
    private String telefono;
    private String plan;
    private boolean activo;

    public Cliente() {
    }

    public Cliente(String cedula, String nombre, String correo, String telefono, String plan) {
        this.cedula = cedula;
        this.nombre = nombre;
        this.correo = correo;
        this.telefono = telefono;
        this.plan = plan;
        this.activo = true;
    }

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public String getCedula() { return cedula; }
    public void setCedula(String cedula) { this.cedula = cedula; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }

    public String getTelefono() { return telefono; }
    public void setTelefono(String telefono) { this.telefono = telefono; }

    public String getPlan() { return plan; }
    public void setPlan(String plan) { this.plan = plan; }

    public boolean isActivo() { return activo; }
    public void setActivo(boolean activo) { this.activo = activo; }

    @Override
    public String toString() {
        return String.format("%-4d %-12s %-22s %-32s %-12s %-13s %s",
                id, cedula, nombre, correo, telefono, plan, activo ? "Activo" : "Inactivo");
    }
}
