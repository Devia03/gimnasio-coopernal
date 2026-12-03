package co.coopernal.gym.servicio;

import co.coopernal.gym.dao.ClienteDAO;
import co.coopernal.gym.dao.MembresiaDAO;
import co.coopernal.gym.modelo.Cliente;
import co.coopernal.gym.modelo.Membresia;
import co.coopernal.gym.modelo.PlanMembresia;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

/**
 * Integra el modulo de clientes con el modulo de membresias.
 * Aplica las reglas de negocio antes de llamar a los DAO.
 */
public class MembresiaServicio {

    private final ClienteDAO clienteDAO = new ClienteDAO();
    private final MembresiaDAO membresiaDAO = new MembresiaDAO();

    /**
     * Vende una membresia a un cliente.
     * Reglas: el cliente debe existir y estar activo; el plan debe ser valido;
     * la membresia activa anterior se cancela; el plan del cliente se actualiza.
     *
     * @return mensaje con el resultado de la operacion
     */
    public String venderMembresia(String cedula, String nombrePlan) throws SQLException {
        Cliente cliente = clienteDAO.buscarPorCedula(cedula);
        if (cliente == null) {
            return "Error: no existe un cliente con la cedula " + cedula + ".";
        }
        if (!cliente.isActivo()) {
            return "Error: el cliente " + cliente.getNombre() + " esta inactivo.";
        }
        PlanMembresia plan = PlanMembresia.desdeNombre(nombrePlan);
        if (plan == null) {
            return "Error: el plan '" + nombrePlan + "' no existe. Usa Mensual, Trimestral o Anual.";
        }

        membresiaDAO.cancelarActivasDeCliente(cliente.getId());

        Membresia membresia = new Membresia();
        membresia.setClienteId(cliente.getId());
        membresia.setPlan(plan.getNombre());
        membresia.setFechaInicio(LocalDate.now());
        membresia.setFechaFin(LocalDate.now().plusMonths(plan.getMeses()));
        membresia.setValor(plan.getValor());
        membresia.setEstado(Membresia.ESTADO_ACTIVA);
        membresiaDAO.insertar(membresia);

        // Integracion: el plan registrado en el cliente se mantiene sincronizado
        cliente.setPlan(plan.getNombre());
        clienteDAO.actualizar(cliente);

        return String.format("Membresia %s registrada para %s hasta %s. Valor: $%,.0f",
                plan.getNombre(), cliente.getNombre(), membresia.getFechaFin(), plan.getValor());
    }

    /** Lista todas las membresias con el nombre de su cliente. */
    public List<Membresia> listarMembresias() throws SQLException {
        return membresiaDAO.listar();
    }

    /**
     * Retorna el historial de membresias de un cliente.
     *
     * @return lista de membresias, o null si el cliente no existe
     */
    public List<Membresia> historialDeCliente(String cedula) throws SQLException {
        Cliente cliente = clienteDAO.buscarPorCedula(cedula);
        return cliente == null ? null : membresiaDAO.listarPorCliente(cliente.getId());
    }

    /** Cancela una membresia por su id. */
    public boolean cancelarMembresia(int membresiaId) throws SQLException {
        return membresiaDAO.cancelar(membresiaId);
    }
}
