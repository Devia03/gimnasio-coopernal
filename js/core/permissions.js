/**
 * js/core/permissions.js  ·  Gym.permissions
 * -------------------------------------------------------------------------
 * Control de permisos por rol (clase `Rol` del diagrama: nombre + lista de permisos).
 *
 * Los permisos son cadenas "modulo.accion" guardadas en la colección `roles`.
 * Se admiten comodines:
 *    "*"         → todo (Administrador)
 *    "acceso.*"  → cualquier acción del módulo "acceso"
 *
 * ⚠ En una maqueta sin servidor esto solo oculta o bloquea la interfaz;
 *   no es seguridad real (cualquiera puede editar localStorage).
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.permissions = (function () {
  'use strict';

  /** Lista de permisos de un rol (vacía si el rol no existe). */
  function permisosDe(rolId) {
    const rol = Gym.db.roles.porId(rolId);
    return rol ? rol.permisos : [];
  }

  /** ¿La lista contiene el permiso pedido (con comodines)? */
  function coincide(lista, permiso) {
    return lista.some(function (p) {
      if (p === '*' || p === permiso) return true;
      return p.slice(-2) === '.*' && permiso.indexOf(p.slice(0, -1)) === 0;   // "acceso.*" cubre "acceso.validar"
    });
  }

  /**
   * ¿Puede el rol hacer esto?  can('usuarios.crear')            → rol de la sesión actual
   *                            can('usuarios.crear', 'personal') → rol indicado
   */
  function can(permiso, rolId) {
    const rol = rolId || (Gym.auth.sesion() || {}).rolId;
    return coincide(permisosDe(rol), permiso);
  }

  return { permisosDe: permisosDe, can: can };
})();
