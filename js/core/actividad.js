/**
 * js/core/actividad.js  ·  Gym.actividad
 * -------------------------------------------------------------------------
 * Historial de actividades y notificaciones del usuario (Fase 3).
 *
 *   Gym.actividad.registrar(usuarioId, 'membresia', 'Compraste el plan Mensual')
 *   Gym.actividad.notificar(usuarioId, 'pago', 'Pago confirmado', 'Recibimos tu pago…')
 *   Gym.actividad.generarAlertas(usuarioId)   → avisos automáticos de vencimiento
 *
 * Tipos de actividad: cuenta · perfil · membresia · pago · clase · acceso
 * Tipos de notificación: bienvenida · pago · membresia · vencimiento · clase · aviso
 *
 * ⚠ SIMULADO: en un sistema real las notificaciones llegarían por correo,
 *   SMS o push desde el servidor; aquí solo se guardan en localStorage y se
 *   muestran dentro del portal.
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.actividad = (function () {
  'use strict';

  const U = Gym.utils;

  /** Agrega una entrada al historial de actividades del usuario. */
  function registrar(usuarioId, tipo, descripcion) {
    return Gym.db.actividades.crear({ usuarioId: usuarioId, tipo: tipo, descripcion: descripcion, fecha: U.ahoraISO() });
  }

  /**
   * Crea una notificación no leída.
   * `clave` (opcional) evita duplicados: si ya existe una notificación del usuario con esa clave, no se crea otra.
   */
  function notificar(usuarioId, tipo, titulo, mensaje, clave) {
    if (clave && Gym.db.notificaciones.primero(function (n) { return n.usuarioId === usuarioId && n.clave === clave; })) return null;
    return Gym.db.notificaciones.crear({
      usuarioId: usuarioId, tipo: tipo, titulo: titulo, mensaje: mensaje,
      fecha: U.ahoraISO(), leida: false, clave: clave || null
    });
  }

  function noLeidas(usuarioId) {
    return Gym.db.notificaciones.porUsuario(usuarioId).filter(function (n) { return !n.leida; }).length;
  }

  function marcarLeida(id) { Gym.db.notificaciones.actualizar(id, { leida: true }); }

  function marcarTodas(usuarioId) {
    Gym.db.notificaciones.porUsuario(usuarioId).forEach(function (n) { if (!n.leida) marcarLeida(n.id); });
  }

  /**
   * Avisos automáticos según el estado de la membresía. Se llama al abrir el portal.
   * La `clave` incluye el id de la membresía, así cada aviso aparece una sola vez.
   */
  function generarAlertas(usuarioId) {
    const m = Gym.db.membresias.actualDe(usuarioId);
    const estado = Gym.db.membresias.estadoDe(m);
    const programada = Gym.db.membresias.programadaDe(usuarioId);

    if (estado === 'por_vencer' && !programada) {
      const dias = U.diasEntre(U.hoyISO(), m.fechaFin);
      notificar(usuarioId, 'vencimiento', 'Tu membresía está por vencer',
        'Tu plan ' + m.tipo + ' vence ' + (dias === 0 ? 'hoy' : 'en ' + dias + ' día(s)') + ' (' + U.formatoFecha(m.fechaFin) +
        '). Renuévala para no perder el acceso.', 'por_vencer:' + m.id);
    }
    if (estado === 'vencida' && !programada) {
      notificar(usuarioId, 'vencimiento', 'Tu membresía venció',
        'Tu plan ' + m.tipo + ' venció el ' + U.formatoFecha(m.fechaFin) + '. Compra un plan para volver a entrenar.', 'vencida:' + m.id);
    }
  }

  /**
   * Historial completo para la vista "Mi actividad": une las actividades guardadas
   * con los ingresos al gimnasio (colección `accesos`, que registra recepción).
   * Devuelve [{ tipo, descripcion, fecha }] del más reciente al más antiguo.
   */
  function historial(usuarioId) {
    const propias = Gym.db.actividades.porUsuario(usuarioId).map(function (a) {
      return { tipo: a.tipo, descripcion: a.descripcion, fecha: a.fecha };
    });
    const ingresos = Gym.db.accesos.porUsuario(usuarioId).map(function (a) {
      return {
        tipo: 'acceso',
        descripcion: a.resultado === 'permitido'
          ? 'Ingresaste al gimnasio' + (a.codigo ? ' (código ' + a.codigo + ')' : '') + '.'
          : 'Ingreso denegado en recepción (membresía no vigente).',
        fecha: a.fecha + 'T' + (a.hora || '00:00') + ':00'
      };
    });
    return propias.concat(ingresos).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
  }

  /* =====================================================================
     BITÁCORA DEL SISTEMA (Fase 4)
     Registro de las acciones de Administrador y Personal (crear usuario,
     desactivar, mover inventario, cambiar configuración…). Guarda quién lo hizo.
     ===================================================================== */

  /** Anota una acción administrativa. `modulo`: usuarios · membresias · acceso · inventario · calendario · zonahumeda · clases · proteinas · configuracion */
  function bitacora(modulo, descripcion, usuarioId) {
    const s = Gym.auth.sesion();
    return Gym.db.col('bitacora').crear({
      modulo: modulo, descripcion: descripcion, actorId: s ? s.usuarioId : null,
      usuarioId: usuarioId || null, fecha: U.ahoraISO()
    });
  }

  /**
   * Registro global de actividades para el panel administrativo. Une:
   *   · la bitácora (acciones del personal),
   *   · los registros de clientes, pagos, reembolsos, ingresos e inscripciones,
   *   · las cancelaciones hechas por los propios clientes.
   * Devuelve [{ modulo, descripcion, fecha, usuarioId, actorId }] del más reciente al más antiguo.
   */
  function global() {
    const nombre = function (id) { const u = Gym.db.usuarios.porId(id); return u ? u.nombre : 'Usuario eliminado'; };
    const lista = [];
    Gym.db.col('bitacora').todos().forEach(function (b) { lista.push(b); });
    Gym.db.usuarios.todos().forEach(function (u) {
      lista.push({ modulo: 'usuarios', descripcion: nombre(u.id) + ' quedó registrado(a) como ' + u.rolId + '.', fecha: u.fechaRegistro + 'T00:00:00', usuarioId: u.id });
    });
    Gym.db.pagos.todos().forEach(function (p) {
      const reemb = p.estado === 'reembolso';
      lista.push({
        modulo: 'pagos', usuarioId: p.usuarioId, actorId: p.registradoPor || p.usuarioId, fecha: p.fechaPago + 'T00:00:01',
        descripcion: (reemb ? 'Reembolso de ' : 'Pago de ') + U.formatoCOP(Math.abs(p.monto)) + ' · ' + nombre(p.usuarioId) +
          ' · ' + p.metodoPago + ' (' + p.numeroRecibo + ').'
      });
    });
    Gym.db.membresias.todos().forEach(function (m) {
      if (m.cancelada && m.canceladaPor === m.usuarioId) {
        lista.push({ modulo: 'membresias', usuarioId: m.usuarioId, actorId: m.usuarioId, fecha: m.fechaCancelacion + 'T00:00:02',
          descripcion: nombre(m.usuarioId) + ' canceló su plan ' + m.tipo + ' desde el portal.' });
      }
    });
    Gym.db.accesos.todos().forEach(function (a) {
      lista.push({ modulo: 'acceso', usuarioId: a.usuarioId, fecha: a.fecha + 'T' + (a.hora || '00:00') + ':00',
        descripcion: (a.resultado === 'permitido' ? 'Ingreso de ' : 'Ingreso denegado a ') + nombre(a.usuarioId) + (a.codigo ? ' (código ' + a.codigo + ').' : '.') });
    });
    Gym.db.inscripciones.todos().forEach(function (i) {
      const c = Gym.db.clases.porId(i.claseId);
      lista.push({ modulo: 'clases', usuarioId: i.usuarioId, fecha: i.fechaInscripcion + 'T00:00:03',
        descripcion: nombre(i.usuarioId) + ' se inscribió en ' + (c ? c.nombre : 'una clase') + '.' });
    });
    return lista.sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
  }

  return {
    registrar: registrar, notificar: notificar, noLeidas: noLeidas,
    marcarLeida: marcarLeida, marcarTodas: marcarTodas, generarAlertas: generarAlertas, historial: historial,
    bitacora: bitacora, global: global
  };
})();
