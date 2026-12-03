package co.coopernal.gym.dao;

import co.coopernal.gym.conexion.Conexion;
import co.coopernal.gym.modelo.Membresia;

import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * Operaciones CRUD de la tabla membresias usando JDBC.
 * Las consultas usan JOIN con clientes para mostrar el nombre del cliente.
 */
public class MembresiaDAO {

    private static final String SQL_INSERTAR =
            "INSERT INTO membresias (cliente_id, plan, fecha_inicio, fecha_fin, valor, estado) VALUES (?, ?, ?, ?, ?, ?)";
    private static final String SQL_SELECT_BASE =
            "SELECT m.id, m.cliente_id, c.nombre AS nombre_cliente, m.plan, m.fecha_inicio, m.fecha_fin, m.valor, m.estado "
            + "FROM membresias m INNER JOIN clientes c ON c.id = m.cliente_id ";
    private static final String SQL_LISTAR = SQL_SELECT_BASE + "ORDER BY m.id";
    private static final String SQL_LISTAR_POR_CLIENTE = SQL_SELECT_BASE + "WHERE m.cliente_id = ? ORDER BY m.fecha_inicio DESC";
    private static final String SQL_CANCELAR_ACTIVAS =
            "UPDATE membresias SET estado = 'Cancelada' WHERE cliente_id = ? AND estado = 'Activa'";
    private static final String SQL_CANCELAR =
            "UPDATE membresias SET estado = 'Cancelada' WHERE id = ? AND estado = 'Activa'";

    /** CREATE: registra una membresia nueva. */
    public boolean insertar(Membresia membresia) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_INSERTAR)) {
            sentencia.setInt(1, membresia.getClienteId());
            sentencia.setString(2, membresia.getPlan());
            sentencia.setDate(3, Date.valueOf(membresia.getFechaInicio()));
            sentencia.setDate(4, Date.valueOf(membresia.getFechaFin()));
            sentencia.setDouble(5, membresia.getValor());
            sentencia.setString(6, membresia.getEstado());
            return sentencia.executeUpdate() == 1;
        }
    }

    /** READ: lista todas las membresias con el nombre del cliente. */
    public List<Membresia> listar() throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_LISTAR);
             ResultSet resultado = sentencia.executeQuery()) {
            return mapearLista(resultado);
        }
    }

    /** READ: historial de membresias de un cliente. */
    public List<Membresia> listarPorCliente(int clienteId) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_LISTAR_POR_CLIENTE)) {
            sentencia.setInt(1, clienteId);
            try (ResultSet resultado = sentencia.executeQuery()) {
                return mapearLista(resultado);
            }
        }
    }

    /** UPDATE: cancela las membresias activas de un cliente (antes de registrar una nueva). */
    public int cancelarActivasDeCliente(int clienteId) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_CANCELAR_ACTIVAS)) {
            sentencia.setInt(1, clienteId);
            return sentencia.executeUpdate();
        }
    }

    /** UPDATE: cancela una membresia por su id. */
    public boolean cancelar(int membresiaId) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_CANCELAR)) {
            sentencia.setInt(1, membresiaId);
            return sentencia.executeUpdate() == 1;
        }
    }

    private List<Membresia> mapearLista(ResultSet resultado) throws SQLException {
        List<Membresia> membresias = new ArrayList<>();
        while (resultado.next()) {
            Membresia membresia = new Membresia();
            membresia.setId(resultado.getInt("id"));
            membresia.setClienteId(resultado.getInt("cliente_id"));
            membresia.setNombreCliente(resultado.getString("nombre_cliente"));
            membresia.setPlan(resultado.getString("plan"));
            membresia.setFechaInicio(resultado.getDate("fecha_inicio").toLocalDate());
            membresia.setFechaFin(resultado.getDate("fecha_fin").toLocalDate());
            membresia.setValor(resultado.getDouble("valor"));
            membresia.setEstado(resultado.getString("estado"));
            membresias.add(membresia);
        }
        return membresias;
    }
}
