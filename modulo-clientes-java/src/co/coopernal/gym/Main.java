package co.coopernal.gym;

import co.coopernal.gym.dao.ClienteDAO;
import co.coopernal.gym.modelo.Cliente;

import java.sql.SQLException;
import java.util.List;
import java.util.Scanner;

/**
 * Menu de consola para probar el CRUD de clientes de Gym Coopernal.
 */
public class Main {

    private static final Scanner ENTRADA = new Scanner(System.in);
    private static final ClienteDAO CLIENTE_DAO = new ClienteDAO();

    public static void main(String[] args) {
        int opcion;
        do {
            mostrarMenu();
            opcion = leerEntero("Elige una opcion: ");
            try {
                switch (opcion) {
                    case 1 -> registrarCliente();
                    case 2 -> listarClientes();
                    case 3 -> buscarCliente();
                    case 4 -> actualizarCliente();
                    case 5 -> eliminarCliente();
                    case 0 -> System.out.println("Hasta luego.");
                    default -> System.out.println("Opcion no valida.");
                }
            } catch (SQLException e) {
                System.out.println("Error de base de datos: " + e.getMessage());
            }
        } while (opcion != 0);
    }

    private static void mostrarMenu() {
        System.out.println();
        System.out.println("===== GYM COOPERNAL - CLIENTES =====");
        System.out.println("1. Registrar cliente   (Create)");
        System.out.println("2. Listar clientes     (Read)");
        System.out.println("3. Buscar por cedula   (Read)");
        System.out.println("4. Actualizar cliente  (Update)");
        System.out.println("5. Eliminar cliente    (Delete)");
        System.out.println("0. Salir");
    }

    private static void registrarCliente() throws SQLException {
        String cedula = leerTexto("Cedula: ");
        String nombre = leerTexto("Nombre: ");
        String correo = leerTexto("Correo: ");
        String telefono = leerTexto("Telefono: ");
        String plan = leerTexto("Plan (Mensual/Trimestral/Anual): ");
        Cliente cliente = new Cliente(cedula, nombre, correo, telefono, plan);
        System.out.println(CLIENTE_DAO.insertar(cliente) ? "Cliente registrado." : "No se pudo registrar.");
    }

    private static void listarClientes() throws SQLException {
        List<Cliente> clientes = CLIENTE_DAO.listar();
        if (clientes.isEmpty()) {
            System.out.println("No hay clientes registrados.");
            return;
        }
        System.out.printf("%-4s %-12s %-22s %-32s %-12s %-11s %s%n",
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
        cliente.setPlan(leerOConservar("Plan", cliente.getPlan()));
        System.out.println(CLIENTE_DAO.actualizar(cliente) ? "Cliente actualizado." : "No se pudo actualizar.");
    }

    private static void eliminarCliente() throws SQLException {
        String cedula = leerTexto("Cedula del cliente a eliminar: ");
        String confirmacion = leerTexto("Seguro? (s/n): ");
        if (confirmacion.equalsIgnoreCase("s")) {
            System.out.println(CLIENTE_DAO.eliminar(cedula) ? "Cliente eliminado." : "No existe un cliente con esa cedula.");
        } else {
            System.out.println("Operacion cancelada.");
        }
    }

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
