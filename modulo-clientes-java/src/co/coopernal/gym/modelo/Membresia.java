package co.coopernal.gym.modelo;

import java.time.LocalDate;

/**
 * Representa una membresia de un cliente (tabla membresias).
 */
public class Membresia {

    public static final String ESTADO_ACTIVA = "Activa";
    public static final String ESTADO_CANCELADA = "Cancelada";

    private int id;
    private int clienteId;
    private String nombreCliente;   // Se llena al consultar con JOIN a clientes
    private String plan;
    private LocalDate fechaInicio;
    private LocalDate fechaFin;
    private double valor;
    private String estado;

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public int getClienteId() { return clienteId; }
    public void setClienteId(int clienteId) { this.clienteId = clienteId; }

    public String getNombreCliente() { return nombreCliente; }
    public void setNombreCliente(String nombreCliente) { this.nombreCliente = nombreCliente; }

    public String getPlan() { return plan; }
    public void setPlan(String plan) { this.plan = plan; }

    public LocalDate getFechaInicio() { return fechaInicio; }
    public void setFechaInicio(LocalDate fechaInicio) { this.fechaInicio = fechaInicio; }

    public LocalDate getFechaFin() { return fechaFin; }
    public void setFechaFin(LocalDate fechaFin) { this.fechaFin = fechaFin; }

    public double getValor() { return valor; }
    public void setValor(double valor) { this.valor = valor; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    /** Indica si la membresia esta activa y no ha vencido. */
    public boolean estaVigente() {
        return ESTADO_ACTIVA.equals(estado) && !LocalDate.now().isAfter(fechaFin);
    }

    @Override
    public String toString() {
        return String.format("%-4d %-22s %-11s %-12s %-12s $%,-11.0f %s",
                id, nombreCliente, plan, fechaInicio, fechaFin, valor,
                estaVigente() ? "Vigente" : (ESTADO_CANCELADA.equals(estado) ? "Cancelada" : "Vencida"));
    }
}
