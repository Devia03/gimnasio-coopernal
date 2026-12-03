package co.coopernal.gym.dao;

import co.coopernal.gym.conexion.Conexion;
import co.coopernal.gym.modelo.Cliente;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * Operaciones CRUD de la tabla clientes usando JDBC.
 * Create: insertar | Read: listar, buscarPorCedula | Update: actualizar | Delete: eliminar
 */
public class ClienteDAO {

    private static final String SQL_INSERTAR =
            "INSERT INTO clientes (cedula, nombre, correo, telefono, plan, activo) VALUES (?, ?, ?, ?, ?, ?)";
    private static final String SQL_LISTAR =
            "SELECT id, cedula, nombre, correo, telefono, plan, activo FROM clientes ORDER BY id";
    private static final String SQL_BUSCAR_POR_CEDULA =
            "SELECT id, cedula, nombre, correo, telefono, plan, activo FROM clientes WHERE cedula = ?";
    private static final String SQL_ACTUALIZAR =
            "UPDATE clientes SET nombre = ?, correo = ?, telefono = ?, plan = ?, activo = ? WHERE cedula = ?";
    private static final String SQL_ELIMINAR =
            "DELETE FROM clientes WHERE cedula = ?";

    /** CREATE: registra un cliente nuevo. */
    public boolean insertar(Cliente cliente) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_INSERTAR)) {
            sentencia.setString(1, cliente.getCedula());
            sentencia.setString(2, cliente.getNombre());
            sentencia.setString(3, cliente.getCorreo());
            sentencia.setString(4, cliente.getTelefono());
            sentencia.setString(5, cliente.getPlan());
            sentencia.setBoolean(6, cliente.isActivo());
            return sentencia.executeUpdate() == 1;
        }
    }

    /** READ: retorna todos los clientes. */
    public List<Cliente> listar() throws SQLException {
        List<Cliente> clientes = new ArrayList<>();
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_LISTAR);
             ResultSet resultado = sentencia.executeQuery()) {
            while (resultado.next()) {
                clientes.add(mapearCliente(resultado));
            }
        }
        return clientes;
    }

    /** READ: busca un cliente por su cedula; retorna null si no existe. */
    public Cliente buscarPorCedula(String cedula) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_BUSCAR_POR_CEDULA)) {
            sentencia.setString(1, cedula);
            try (ResultSet resultado = sentencia.executeQuery()) {
                return resultado.next() ? mapearCliente(resultado) : null;
            }
        }
    }

    /** UPDATE: actualiza los datos de un cliente identificado por su cedula. */
    public boolean actualizar(Cliente cliente) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_ACTUALIZAR)) {
            sentencia.setString(1, cliente.getNombre());
            sentencia.setString(2, cliente.getCorreo());
            sentencia.setString(3, cliente.getTelefono());
            sentencia.setString(4, cliente.getPlan());
            sentencia.setBoolean(5, cliente.isActivo());
            sentencia.setString(6, cliente.getCedula());
            return sentencia.executeUpdate() == 1;
        }
    }

    /** DELETE: elimina un cliente por su cedula. */
    public boolean eliminar(String cedula) throws SQLException {
        try (Connection conexion = Conexion.obtenerConexion();
             PreparedStatement sentencia = conexion.prepareStatement(SQL_ELIMINAR)) {
            sentencia.setString(1, cedula);
            return sentencia.executeUpdate() == 1;
        }
    }

    /** Convierte la fila actual del ResultSet en un objeto Cliente. */
    private Cliente mapearCliente(ResultSet resultado) throws SQLException {
        Cliente cliente = new Cliente();
        cliente.setId(resultado.getInt("id"));
        cliente.setCedula(resultado.getString("cedula"));
        cliente.setNombre(resultado.getString("nombre"));
        cliente.setCorreo(resultado.getString("correo"));
        cliente.setTelefono(resultado.getString("telefono"));
        cliente.setPlan(resultado.getString("plan"));
        cliente.setActivo(resultado.getBoolean("activo"));
        return cliente;
    }
}
