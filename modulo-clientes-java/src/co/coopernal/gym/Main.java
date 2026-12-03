package co.coopernal.gym;

import co.coopernal.gym.dao.ClienteDAO;
import co.coopernal.gym.modelo.Cliente;
import co.coopernal.gym.modelo.Membresia;
import co.coopernal.gym.servicio.MembresiaServicio;

import java.sql.SQLException;
import java.util.List;
import java.util.Scanner;

/**
 * Menu de consola del sistema Gym Coopernal.
 * Integra el modulo de clientes y el modulo de membresias.
 */
public class Main {

    private static final Scanner ENTRADA = new Scanner(System.in);
    private static final ClienteDAO CLIENTE_DAO = new ClienteDAO();
    private static final MembresiaServicio MEMBRESIA_SERVICIO = new MembresiaServicio();

    public static void main(String[] args) {
        int opcion;
        do {
            System.out.println();
            System.out.println("========== GYM COOPERNAL ==========");
            System.out.println("1. Gestion de clientes");
            System.out.println("2. Gestion de membresias");
            System.out.println("0. Salir");
            opcion = leerEntero("Elige una opcion: ");
            switch (opcion) {
                case 1 -> menuClientes();
                case 2 -> menuMembresias();
                case 0 -> System.out.println("Hasta luego.");
                default -> System.out.println("Opcion no valida.");
            }
        } while (opcion != 0);
    }

    // ===================== MODULO DE CLIENTES =====================

    private static void menuClientes() {
        int opcion;
        do {
            System.out.println();
            System.out.println("----- CLIENTES -----");
            System.out.println("1. Registrar cliente   (Create)");
            System.out.println("2. Listar clientes     (Read)");
            System.out.println("3. Buscar por cedula   (Read)");
            System.out.println("4. Actualizar cliente  (Update)");
            System.out.println("5. Eliminar cliente    (Delete)");
            System.out.println("0. Volver");
            opcion = leerEntero("Elige una opcion: ");
            try {
                switch (opcion) {
                    case 1 -> registrarCliente();
                    case 2 -> listarClientes();
                    case 3 -> buscarCliente();
                    case 4 -> actualizarCliente();
                    case 5 -> eliminarCliente();
                    case 0 -> { }
                    default -> System.out.println("Opcion no valida.");
                }
            } catch (SQLException e) {
                System.out.println("Error de base de datos: " + e.getMessage());
            }
        } while (opcion != 0);
    }

    private static void registrarCliente() throws SQLException {
        String cedula = leerTexto("Cedula: ");
        String nombre = leerTexto("Nombre: ");
        String correo = leerTexto("Correo: ");
        String telefono = leerTexto("Telefono: ");
        Cliente cliente = new Cliente(cedula, nombre, correo, telefono, "Sin membresia");
        System.out.println(CLIENTE_DAO.insertar(cliente)
                ? "Cliente registrado. Para asignarle un plan usa Gestion de membresias."
                : "No se pudo registrar.");
    }

    private static void listarClientes() throws SQLException {
        List<Cliente> clientes = CLIENTE_DAO.listar();
        if (clientes.isEmpty()) {
            System.out.println("No hay clientes registrados.");
            return;
        }
        System.out.printf("%-4s %-12s %-22s %-32s %-12s %-13s %s%n",
                "ID", "CEDULA", "NOMBRE", "CORREO", "TELEFONO", "PLAN", "ESTADO");
        clientes.forEach(System.out::println);
    }

    private static void buscarCliente() throws SQLException {
        Cliente cliente = CLIENTE_DAO.buscarPorCedula(leerTexto("Cedula a buscar: "));
        System.out.println(cliente != null ? cliente : "No existe un cliente con esa cedula.");
    }

    private static void actualizarCliente() throws SQLException {
        Cliente cliente = CLIENTE_DAO.buscarPorCedula(leerTexto("Cedula del cliente a actualizar: "));
        if (cliente == null) {
            System.out.println("No existe un cliente con esa cedula.");
            return;
        }
        System.out.println("Deja el campo vacio para conservar el valor actual.");
        cliente.setNombre(leerOConservar("Nombre", cliente.getNombre()));
        cliente.setCorreo(leerOConservar("Correo", cliente.getCorreo()));
        cliente.setTelefono(leerOConservar("Telefono", cliente.getTelefono()));
        String activo = leerOConservar("Activo (s/n)", cliente.isActivo() ? "s" : "n");
        cliente.setActivo(activo.equalsIgnoreCase("s"));
        System.out.println(CLIENTE_DAO.actualizar(cliente) ? "Cliente actualizado." : "No se pudo actualizar.");
    }

    private static void eliminarCliente() throws SQLException {
        String cedula = leerTexto("Cedula del cliente a eliminar: ");
        String confirmacion = leerTexto("Se eliminaran tambien sus membresias. Seguro? (s/n): ");
        if (confirmacion.equalsIgnoreCase("s")) {
            System.out.println(CLIENTE_DAO.eliminar(cedula) ? "Cliente eliminado." : "No existe un cliente con esa cedula.");
        } else {
            System.out.println("Operacion cancelada.");
        }
    }

    // ===================== MODULO DE MEMBRESIAS =====================

    private static void menuMembresias() {
        int opcion;
        do {
            System.out.println();
            System.out.println("----- MEMBRESIAS -----");
            System.out.println("1. Vender membresia a un cliente");
            System.out.println("2. Listar membresias");
            System.out.println("3. Historial de un cliente");
            System.out.println("4. Cancelar membresia");
            System.out.println("0. Volver");
            opcion = leerEntero("Elige una opcion: ");
            try {
                switch (opcion) {
                    case 1 -> venderMembresia();
                    case 2 -> imprimirMembresias(MEMBRESIA_SERVICIO.listarMembresias());
                    case 3 -> historialCliente();
                    case 4 -> cancelarMembresia();
                    case 0 -> { }
                    default -> System.out.println("Opcion no valida.");
                }
            } catch (SQLException e) {
                System.out.println("Error de base de datos: " + e.getMessage());
            }
        } while (opcion != 0);
    }

    private static void venderMembresia() throws SQLException {
        String cedula = leerTexto("Cedula del cliente: ");
        String plan = leerTexto("Plan (Mensual $80.000 / Trimestral $220.000 / Anual $800.000): ");
        System.out.println(MEMBRESIA_SERVICIO.venderMembresia(cedula, plan));
    }

    private static void historialCliente() throws SQLException {
        List<Membresia> historial = MEMBRESIA_SERVICIO.historialDeCliente(leerTexto("Cedula del cliente: "));
        if (historial == null) {
            System.out.println("No existe un cliente con esa cedula.");
        } else {
            imprimirMembresias(historial);
        }
    }

    private static void cancelarMembresia() throws SQLException {
        int id = leerEntero("ID de la membresia a cancelar: ");
        System.out.println(MEMBRESIA_SERVICIO.cancelarMembresia(id)
                ? "Membresia cancelada."
                : "No hay una membresia activa con ese ID.");
    }

    private static void imprimirMembresias(List<Membresia> membresias) {
        if (membresias.isEmpty()) {
            System.out.println("No hay membresias registradas.");
            return;
        }
        System.out.printf("%-4s %-22s %-11s %-12s %-12s %-12s %s%n",
                "ID", "CLIENTE", "PLAN", "INICIO", "FIN", "VALOR", "ESTADO");
        membresias.forEach(System.out::println);
    }

    // ===================== UTILIDADES DE LECTURA =====================

    private static String leerTexto(String mensaje) {
        System.out.print(mensaje);
        return ENTRADA.nextLine().trim();
    }

    private static String leerOConservar(String campo, String valorActual) {
        String valor = leerTexto(campo + " [" + valorActual + "]: ");
        return valor.isEmpty() ? valorActual : valor;
    }

    private static int leerEntero(String mensaje) {
        while (true) {
            try {
                return Integer.parseInt(leerTexto(mensaje));
            } catch (NumberFormatException e) {
                System.out.println("Escribe un numero.");
            }
        }
    }
}
