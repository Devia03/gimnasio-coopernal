/**
 * js/core/usuarios.js  ·  Gym.usuarios
 * -------------------------------------------------------------------------
 * Gestión de usuarios desde el panel de administración (Fase 4):
 * crear, editar, activar/desactivar, cambiar rol y restablecer contraseña.
 *
 * Reglas (mapa de navegación + decisiones de la Fase 1):
 *   · Personal solo crea Clientes. El rol Administrador o Personal lo asigna
 *     únicamente un Administrador.
 *   · No se borran usuarios: se DESACTIVAN para conservar su historial de
 *     pagos e ingresos. Un usuario inactivo no puede iniciar sesión.
 *   · Nadie puede desactivarse ni quitarse el rol a sí mismo, y siempre debe
 *     quedar al menos un Administrador activo.
 * Cada acción queda en la bitácora y, si afecta a un cliente, le llega una
 * notificación a su portal.
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.usuarios = (function () {
  'use strict';

  const U = Gym.utils;

  function yo() { return (Gym.auth.sesion() || {}).usuarioId; }
  function esAdmin() { return Gym.permissions.can('roles.asignar'); }   // solo "*" lo cubre

  /** Valida y normaliza nombre, cédula, correo y teléfono. `idActual` permite conservar los propios. */
  function validar(d, idActual) {
    const errores = {};
    const datos = {
      nombre: U.limpiar(d.nombre), cedula: U.soloDigitos(d.cedula),
      email: U.normalizar(d.email), telefono: U.soloDigitos(d.telefono)
    };
    if (datos.nombre.length < 3 || datos.nombre.length > 100) errores.nombre = 'Ingresa el nombre completo (3 a 100 caracteres).';
    if (!U.esCedula(datos.cedula)) errores.cedula = 'La cédula debe tener entre 6 y 12 dígitos.';
    else {
      const otro = Gym.db.usuarios.porCedula(datos.cedula);
      if (otro && otro.id !== idActual) errores.cedula = 'Ya existe un usuario con esa cédula.';
    }
    if (!U.esEmail(datos.email)) errores.email = 'Ingresa un correo válido.';
    else {
      const otro = Gym.db.usuarios.porEmail(datos.email);
      if (otro && otro.id !== idActual) errores.email = 'Ese correo ya está registrado.';
    }
    if (datos.telefono && !U.esTelefono(datos.telefono)) errores.telefono = 'El teléfono debe tener entre 7 y 15 dígitos.';
    return { errores: errores, datos: datos };
  }

  /** Contraseña temporal legible: Gym + 4 dígitos + símbolo (cumple las reglas de contraseña). */
  function temporal() { return 'Gym' + U.generarCodigo(4) + '*'; }

  /**
   * Crea un usuario. Devuelve la contraseña temporal para entregársela (simulado: se muestra en pantalla).
   * @returns {{ok:true, usuario, contrasena} | {ok:false, errores}}
   */
  function crear(d) {
    const v = validar(d);
    const rolId = esAdmin() ? (d.rolId || 'cliente') : 'cliente';
    if (!Gym.db.roles.porId(rolId)) v.errores.rolId = 'Rol no válido.';
    if (Object.keys(v.errores).length) return { ok: false, errores: v.errores };

    const clave = temporal();
    const salt = U.generarSalt();
    const usuario = Gym.db.usuarios.crear(Object.assign(v.datos, {
      salt: salt, contrasenaHash: U.hashPassword(clave, salt), fechaRegistro: U.hoyISO(),
      estado: 'activo', rolId: rolId, numeroRecibo: null, creadoPor: yo()
    }));
    if (rolId === 'cliente') {
      Gym.actividad.registrar(usuario.id, 'cuenta', 'Recepción creó tu cuenta en el portal.');
      Gym.actividad.notificar(usuario.id, 'bienvenida', '¡Bienvenido(a) a Gym Coopernal!',
        'Tu cuenta quedó creada. Cambia la contraseña temporal desde «Mi perfil».');
    }
    Gym.actividad.bitacora('usuarios', 'Creó el usuario ' + usuario.nombre + ' (' + rolId + ').', usuario.id);
    return { ok: true, usuario: usuario, contrasena: clave };
  }

  /** Edita datos personales (y el rol, solo un Administrador). */
  function editar(id, d) {
    const u = Gym.db.usuarios.porId(id);
    if (!u) return { ok: false, errores: { nombre: 'El usuario no existe.' } };
    const v = validar(d, id);
    const cambios = v.datos;
    if (d.rolId && d.rolId !== u.rolId) {
      const r = puedeCambiarRol(u, d.rolId);
      if (!r.ok) v.errores.rolId = r.error; else cambios.rolId = d.rolId;
    }
    if (Object.keys(v.errores).length) return { ok: false, errores: v.errores };

    const actualizado = Gym.db.usuarios.actualizar(id, cambios);
    const que = [];
    ['nombre', 'cedula', 'email', 'telefono'].forEach(function (k) { if (u[k] !== actualizado[k]) que.push(k === 'cedula' ? 'cédula' : k === 'telefono' ? 'teléfono' : k === 'email' ? 'correo' : k); });
    if (cambios.rolId) que.push('rol (' + cambios.rolId + ')');
    if (que.length) {
      Gym.actividad.bitacora('usuarios', 'Editó a ' + actualizado.nombre + ': ' + que.join(', ') + '.', id);
      if (actualizado.rolId === 'cliente') {
        Gym.actividad.registrar(id, 'perfil', 'Recepción actualizó tus datos: ' + que.join(', ') + '.');
        Gym.actividad.notificar(id, 'aviso', 'Actualizamos tus datos', 'Recepción modificó: ' + que.join(', ') + '. Si no lo pediste, avísanos.');
      }
    }
    return { ok: true, usuario: actualizado };
  }

  function adminsActivos() {
    return Gym.db.usuarios.buscar(function (x) { return x.rolId === 'administrador' && x.estado === 'activo'; }).length;
  }

  function puedeCambiarRol(u, rolId) {
    if (!esAdmin()) return { ok: false, error: 'Solo un Administrador puede cambiar roles.' };
    if (!Gym.db.roles.porId(rolId)) return { ok: false, error: 'Rol no válido.' };
    if (u.id === yo()) return { ok: false, error: 'No puedes cambiar tu propio rol.' };
    if (u.rolId === 'administrador' && adminsActivos() <= 1) return { ok: false, error: 'Debe quedar al menos un Administrador activo.' };
    return { ok: true };
  }

  /** Activa o desactiva una cuenta. */
  function cambiarEstado(id, activo) {
    const u = Gym.db.usuarios.porId(id);
    if (!u) return { ok: false, error: 'El usuario no existe.' };
    if (!activo && id === yo()) return { ok: false, error: 'No puedes desactivar tu propia cuenta.' };
    if (!activo && u.rolId === 'administrador' && adminsActivos() <= 1) return { ok: false, error: 'Debe quedar al menos un Administrador activo.' };
    Gym.db.usuarios.actualizar(id, { estado: activo ? 'activo' : 'inactivo' });
    Gym.actividad.bitacora('usuarios', (activo ? 'Activó' : 'Desactivó') + ' la cuenta de ' + u.nombre + '.', id);
    if (u.rolId === 'cliente') {
      Gym.actividad.registrar(id, 'cuenta', activo ? 'Recepción reactivó tu cuenta.' : 'Recepción desactivó tu cuenta.');
      if (activo) Gym.actividad.notificar(id, 'aviso', 'Cuenta reactivada', '¡Qué bueno tenerte de vuelta! Ya puedes ingresar al portal.');
    }
    return { ok: true };
  }

  /** Genera una contraseña temporal nueva (simulación de «enviar al correo»). */
  function restablecer(id) {
    const u = Gym.db.usuarios.porId(id);
    if (!u) return { ok: false, error: 'El usuario no existe.' };
    const clave = temporal();
    const salt = U.generarSalt();
    Gym.db.usuarios.actualizar(id, { salt: salt, contrasenaHash: U.hashPassword(clave, salt) });
    Gym.actividad.bitacora('usuarios', 'Restableció la contraseña de ' + u.nombre + '.', id);
    if (u.rolId === 'cliente') Gym.actividad.notificar(id, 'aviso', 'Contraseña restablecida', 'Recepción te asignó una contraseña temporal. Cámbiala desde «Mi perfil».');
    return { ok: true, contrasena: clave };
  }

  return { crear: crear, editar: editar, cambiarEstado: cambiarEstado, restablecer: restablecer, puedeCambiarRol: puedeCambiarRol };
})();
