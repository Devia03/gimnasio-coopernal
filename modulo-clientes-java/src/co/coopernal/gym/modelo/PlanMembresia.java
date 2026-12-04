package co.coopernal.gym.modelo;

/**
 * Planes de membresia disponibles, con su duracion en meses y su valor.
 * Valores de demostracion para el prototipo.
 */
public enum PlanMembresia {

    MENSUAL("Mensual", 1, 80000),
    TRIMESTRAL("Trimestral", 3, 220000),
    ANUAL("Anual", 12, 800000);

    private final String nombre;
    private final int meses;
    private final double valor;

    PlanMembresia(String nombre, int meses, double valor) {
        this.nombre = nombre;
        this.meses = meses;
        this.valor = valor;
    }

    public String getNombre() { return nombre; }
    public int getMeses() { return meses; }
    public double getValor() { return valor; }

    /**
     * Busca un plan por su nombre sin importar mayusculas.
     *
     * @return el plan, o null si el nombre no corresponde a ninguno
     */
    public static PlanMembresia desdeNombre(String nombre) {
        if (nombre == null) {
            return null;
        }
        for (PlanMembresia plan : values()) {
            if (plan.nombre.equalsIgnoreCase(nombre.trim())) {
                return plan;
            }
        }
        return null;
    }
}
