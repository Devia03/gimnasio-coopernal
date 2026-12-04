package co.coopernal.gym.herramientas;

import co.coopernal.gym.dao.ClienteDAO;
import co.coopernal.gym.modelo.Cliente;

import java.sql.SQLException;

/**
 * Medicion de desempeno: inserta 1.000 clientes de prueba, mide los tiempos de
 * registro, busqueda y listado, y al final borra los clientes de prueba.
 * Ejecutar: java -cp "bin;lib/*" co.coopernal.gym.herramientas.MedicionDesempeno
 */
public class MedicionDesempeno {

    private static final int CANTIDAD = 1000;
    private static final String PREFIJO = "99";

    public static void main(String[] args) throws SQLException {
        ClienteDAO dao = new ClienteDAO();

        long inicio = System.nanoTime();
        for (int i = 0; i < CANTIDAD; i++) {
            Cliente cliente = new Cliente();
            cliente.setCedula(PREFIJO + String.format("%08d", i));
            cliente.setNombre("Cliente Prueba " + i);
            cliente.setCorreo("prueba" + i + "@coopernal.demo");
            cliente.setTelefono("300000" + String.format("%04d", i));
            cliente.setPlan("Mensual");
            cliente.setActivo(true);
            dao.insertar(cliente);
        }
        double msRegistro = (System.nanoTime() - inicio) / 1_000_000.0;

        inicio = System.nanoTime();
        for (int i = 0; i < 100; i++) {
            dao.buscarPorCedula(PREFIJO + String.format("%08d", i * 10));
        }
        double msBusqueda = (System.nanoTime() - inicio) / 1_000_000.0 / 100;

        inicio = System.nanoTime();
        int total = dao.listar().size();
        double msListado = (System.nanoTime() - inicio) / 1_000_000.0;

        System.out.println("===== MEDICION DE DESEMPENO =====");
        System.out.printf("Clientes registrados: %d en %.0f ms (promedio %.2f ms por registro)%n",
                CANTIDAD, msRegistro, msRegistro / CANTIDAD);
        System.out.printf("Busqueda por cedula: promedio %.2f ms (100 busquedas)%n", msBusqueda);
        System.out.printf("Listado completo: %d clientes en %.2f ms%n", total, msListado);

        for (int i = 0; i < CANTIDAD; i++) {
            dao.eliminar(PREFIJO + String.format("%08d", i));
        }
        System.out.println("Clientes de prueba eliminados.");
    }
}
