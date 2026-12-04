/**
 * js/core/auth.js  ·  Gym.auth
 * -------------------------------------------------------------------------
 * Autenticación SIMULADA con localStorage:
 *   · iniciarSesion  → valida credenciales (correo o cédula + contraseña),
 *                      con bloqueo temporal tras varios intentos fallidos.
 *   · registrar      → crea usuarios nuevos con rol "cliente".
 *   · solicitarRecuperacion / restablecer → recuperación de contraseña con
 *                      un código de 6 dígitos que "llega" a un correo simulado.
 *   · sesion / cerrarSesion / requerirSesion → manejo de la sesión.
 *   · rutaInicio / irAInicio → redirección según el rol.
 *
 * ⚠ Todo se ejecuta en el navegador: sirve para demostrar los flujos, no
 *   para proteger datos reales.
 *
 * Las funciones de acción devuelven siempre un objeto { ok, ... } en lugar
 * de lanzar excepciones, para que la interfaz decida qué mensaje mostrar.
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.auth = (function () {
  'use strict';

  const U = Gym.utils;
  const CLAVE_SESION = 'sesion';
  const CLAVE_INTENTOS = 'intentos';      // { "<identificador>": { n, hasta } }
  const PAGINA_LOGIN = 'login.html';
  const ROL_REGISTRO = 'cliente';         // todo registro público es Cliente

  /* ======================================================================
     SESIÓN
     ====================================================================== */

  /** Crea y guarda la sesión de un usuario. Dura `config.sesionMinutos`. */
  function crearSesion(usuario) {
    const minutos = Gym.db.config().sesionMinutos || 60;
    const ahora = Date.now();
    const sesion = {
      usuarioId: usuario.id,
      rolId: usuario.rolId,
      nombre: usuario.nombre,
      email: usuario.email,
      inicio: new Date(ahora).toISOString(),
      expira: ahora + minutos * 60000
    };
    Gym.store.set(CLAVE_SESION, sesion);
    return sesion;
  }

  /** Sesión vigente o null. Si venció, la elimina. */
  function sesion() {
    const s = Gym.store.get(CLAVE_SESION, null);
    if (!s) return null;
    if (Date.now() > s.expira) { Gym.store.remove(CLAVE_SESION); return null; }
    return s;
  }

  /** Alarga la sesión desde ahora (se llama al cargar cada pantalla de la app). */
  function renovar() {
    const s = sesion();
    if (!s) return null;
    s.expira = Date.now() + (Gym.db.config().sesionMinutos || 60) * 60000;
    Gym.store.set(CLAVE_SESION, s);
    return s;
  }

  function cerrarSesion() { Gym.store.remove(CLAVE_SESION); }

  /** Usuario completo (datos frescos) de la sesión actual, o null. */
  function usuarioActual() {
    const s = sesion();
    return s ? Gym.db.usuarios.porId(s.usuarioId) : null;
  }

  /**
   * Guarda de página: úsese al inicio de cada pantalla protegida.
   * Sin sesión → redirige al login y devuelve null.
   * Con `rolesPermitidos` (array) y rol no incluido → redirige a su propia pantalla de inicio.
   */
  function requerirSesion(rolesPermitidos) {
    const s = sesion();
    // Se marca la redirección para que el login detecte un posible ciclo (ver login.js)
    if (!s) { window.location.replace(PAGINA_LOGIN + '?sin-sesion=1'); return null; }

    // Fase 4: un Administrador puede desactivar la cuenta o cambiar el rol mientras
    // la sesión está abierta. Se aplica en la siguiente navegación.
    const u = Gym.db.usuarios.porId(s.usuarioId);
    if (!u || u.estado !== 'activo') { cerrarSesion(); window.location.replace(PAGINA_LOGIN); return null; }
    if (u.rolId !== s.rolId || u.nombre !== s.nombre || u.email !== s.email) {
      s.rolId = u.rolId; s.nombre = u.nombre; s.email = u.email;
      Gym.store.set(CLAVE_SESION, s);
    }
    if (rolesPermitidos && rolesPermitidos.indexOf(s.rolId) === -1) { irAInicio(); return null; }
    return s;
  }

  /* ======================================================================
     REDIRECCIÓN SEGÚN EL ROL
     ====================================================================== */

  /** Ruta de inicio del rol (definida en la colección `roles`). */
  function rutaInicio(rolId) {
    const rol = Gym.db.roles.porId(rolId);
    return rol ? rol.rutaInicio : PAGINA_LOGIN;
  }

  /** Envía al usuario con sesión a la pantalla que le corresponde. */
  function irAInicio() {
    const s = sesion();
    window.location.replace(s ? rutaInicio(s.rolId) : PAGINA_LOGIN);
  }

  /* ======================================================================
     INICIO DE SESIÓN
     ====================================================================== */

  /** Lee el estado de bloqueo de un identificador. */
  function leerIntentos(clave) {
    const todos = Gym.store.get(CLAVE_INTENTOS, {});
    return { todos: todos, actual: todos[clave] || { n: 0, hasta: 0 } };
  }

  /** Segundos restantes de bloqueo (0 si no está bloqueado). */
  function segundosBloqueo(clave) {
    const restante = leerIntentos(clave).actual.hasta - Date.now();
    return restante > 0 ? Math.ceil(restante / 1000) : 0;
  }

  /** Suma un intento fallido; al llegar al máximo bloquea el acceso un rato. */
  function registrarFallo(clave) {
    const cfg = Gym.db.config();
    const max = cfg.maxIntentosLogin || 5;
    const r = leerIntentos(clave);
    r.actual.n += 1;
    if (r.actual.n >= max) { r.actual.hasta = Date.now() + (cfg.bloqueoLoginSegundos || 60) * 1000; r.actual.n = 0; }
    r.todos[clave] = r.actual;
    Gym.store.set(CLAVE_INTENTOS, r.todos);
    return { restantes: max - r.actual.n, bloqueado: r.actual.hasta > Date.now() };
  }

  function limpiarIntentos(clave) {
    const r = leerIntentos(clave);
    delete r.todos[clave];
    Gym.store.set(CLAVE_INTENTOS, r.todos);
  }

  /**
   * Valida credenciales y abre sesión.
   * @param {string} identificador  correo o cédula
   * @param {string} contrasena
   * @returns {{ok:boolean, error?:string, sesion?:object, bloqueado?:boolean}}
   */
  function iniciarSesion(identificador, contrasena) {
    const id = U.normalizar(identificador);
    if (!id || !contrasena) return { ok: false, error: 'Ingresa tu correo o cédula y tu contraseña.' };

    // 1) ¿Está bloqueado por demasiados intentos?
    const espera = segundosBloqueo(id);
    if (espera > 0) {
      return { ok: false, bloqueado: true, error: 'Demasiados intentos fallidos. Intenta de nuevo en ' + espera + ' s.' };
    }

    // 2) Buscar usuario y comparar hash. El mensaje es el mismo si falla el usuario o la clave,
    //    para no revelar qué correos existen.
    const usuario = Gym.db.usuarios.porIdentificador(id);
    const valido = usuario && U.hashPassword(contrasena, usuario.salt) === usuario.contrasenaHash;
    if (!valido) {
      const f = registrarFallo(id);
      if (f.bloqueado) return { ok: false, bloqueado: true, error: 'Demasiados intentos fallidos. Espera un momento antes de reintentar.' };
      return { ok: false, error: 'Credenciales incorrectas. Te quedan ' + f.restantes + ' intento(s).' };
    }

    // 3) Cuenta desactivada por un administrador
    if (usuario.estado !== 'activo') {
      return { ok: false, error: 'Tu cuenta está inactiva. Comunícate con la recepción del gimnasio.' };
    }

    limpiarIntentos(id);
    return { ok: true, sesion: crearSesion(usuario) };
  }

  /* ======================================================================
     REGISTRO
     ====================================================================== */

  /**
   * Registra un usuario nuevo con rol Cliente y abre sesión.
   * @param {{nombre,cedula,email,telefono,contrasena,confirmar}} d
   * @returns {{ok:true, usuario, sesion} | {ok:false, errores:Object<string,string>}}
   *   `errores` se indexa por nombre de campo para pintarlos junto a cada input.
   */
  function registrar(d) {
    const errores = {};
    const nombre = U.limpiar(d.nombre);
    const cedula = U.soloDigitos(d.cedula);
    const email = U.normalizar(d.email);
    const telefono = U.soloDigitos(d.telefono);

    if (nombre.length < 3 || nombre.length > 100) errores.nombre = 'Ingresa tu nombre completo (3 a 100 caracteres).';
    if (!U.esCedula(cedula)) errores.cedula = 'La cédula debe tener entre 6 y 12 dígitos.';
    else if (Gym.db.usuarios.porCedula(cedula)) errores.cedula = 'Ya existe un usuario con esa cédula.';
    if (!U.esEmail(email)) errores.email = 'Ingresa un correo válido.';
    else if (Gym.db.usuarios.porEmail(email)) errores.email = 'Ese correo ya está registrado.';
    if (telefono && !U.esTelefono(telefono)) errores.telefono = 'El teléfono debe tener entre 7 y 15 dígitos.';
    const errClave = U.errorPassword(d.contrasena);
    if (errClave) errores.contrasena = errClave;
    if (!errores.contrasena && d.contrasena !== d.confirmar) errores.confirmar = 'Las contraseñas no coinciden.';

    if (Object.keys(errores).length) return { ok: false, errores: errores };

    const salt = U.generarSalt();
    const usuario = Gym.db.usuarios.crear({
      nombre: nombre, cedula: cedula, email: email, telefono: telefono,
      salt: salt, contrasenaHash: U.hashPassword(d.contrasena, salt),
      fechaRegistro: U.hoyISO(), estado: 'activo', rolId: ROL_REGISTRO, numeroRecibo: null
    });

    // Fase 3: primera notificación y primera entrada del historial del portal del cliente.
    // Se escribe directo en las colecciones porque login.html no carga js/core/actividad.js.
    const ahora = U.ahoraISO();
    Gym.db.col('notificaciones').crear({
      usuarioId: usuario.id, tipo: 'bienvenida', titulo: '¡Bienvenido(a) a Gym Coopernal!',
      mensaje: 'Tu cuenta quedó creada. Elige un plan para empezar a entrenar.', fecha: ahora, leida: false
    });
    Gym.db.col('actividades').crear({ usuarioId: usuario.id, tipo: 'cuenta', descripcion: 'Creaste tu cuenta en el portal.', fecha: ahora });

    return { ok: true, usuario: usuario, sesion: crearSesion(usuario) };
  }

  /* ======================================================================
     RECUPERACIÓN DE CONTRASEÑA (simulada)
     Flujo: 1) el usuario pide el código con su correo
            2) el sistema "envía un correo" (aquí se muestra en pantalla)
            3) el usuario escribe el código y su nueva contraseña
     ====================================================================== */

  const MAX_INTENTOS_CODIGO = 5;

  /**
   * Paso 1. Genera un código de 6 dígitos válido unos minutos.
   * Devuelve siempre ok:true (un sistema real no revela si el correo existe).
   * `codigoDemo` solo viene si el correo existe y se usa para simular el correo recibido.
   */
  function solicitarRecuperacion(email) {
    const correo = U.normalizar(email);
    if (!U.esEmail(correo)) return { ok: false, error: 'Ingresa un correo válido.' };

    const usuario = Gym.db.usuarios.porEmail(correo);
    if (!usuario) return { ok: true };

    const minutos = Gym.db.config().recuperacionMinutos || 15;
    const codigo = U.generarCodigo(6);
    const recs = Gym.db.col('recuperaciones');

    // Un solo código activo por usuario: se descartan los anteriores
    recs.buscar(function (r) { return r.usuarioId === usuario.id; }).forEach(function (r) { recs.eliminar(r.id); });
    recs.crear({
      usuarioId: usuario.id,
      codigoHash: U.hashPassword(codigo, usuario.salt),   // el código tampoco se guarda en claro
      expira: Date.now() + minutos * 60000,
      intentos: 0
    });
    return { ok: true, codigoDemo: codigo, minutos: minutos, nombre: usuario.nombre };
  }

  /**
   * Paso 2. Valida el código y cambia la contraseña.
   * @returns {{ok:true} | {ok:false, error?:string, errores?:Object}}
   */
  function restablecer(email, codigo, nueva, confirmar) {
    const usuario = Gym.db.usuarios.porEmail(email);
    const recs = Gym.db.col('recuperaciones');
    const rec = usuario && recs.primero(function (r) { return r.usuarioId === usuario.id; });
    const generico = 'El código no es válido o ya venció. Solicita uno nuevo.';

    if (!rec || Date.now() > rec.expira) return { ok: false, error: generico };
    if (rec.intentos >= MAX_INTENTOS_CODIGO) {
      recs.eliminar(rec.id);
      return { ok: false, error: 'Superaste los intentos permitidos. Solicita un código nuevo.' };
    }

    // Validar primero los campos de la nueva clave para no gastar un intento por un error de formato
    const errores = {};
    if (!/^\d{6}$/.test(U.limpiar(codigo))) errores.codigo = 'El código tiene 6 dígitos.';
    const errClave = U.errorPassword(nueva);
    if (errClave) errores.nueva = errClave;
    else if (nueva !== confirmar) errores.confirmar = 'Las contraseñas no coinciden.';
    if (Object.keys(errores).length) return { ok: false, errores: errores };

    if (U.hashPassword(U.limpiar(codigo), usuario.salt) !== rec.codigoHash) {
      recs.actualizar(rec.id, { intentos: rec.intentos + 1 });
      return { ok: false, errores: { codigo: 'Código incorrecto.' } };
    }

    // Todo correcto: nueva sal + nuevo hash, se consume el código y se levanta cualquier bloqueo
    const salt = U.generarSalt();
    Gym.db.usuarios.actualizar(usuario.id, { salt: salt, contrasenaHash: U.hashPassword(nueva, salt) });
    recs.eliminar(rec.id);
    limpiarIntentos(U.normalizar(usuario.email));
    limpiarIntentos(usuario.cedula);
    return { ok: true };
  }

  /* ======================================================================
     PERFIL (Fase 3)
     ====================================================================== */

  /**
   * Actualiza los datos personales del usuario de la sesión (nombre, correo, teléfono).
   * La cédula no se edita: identifica a la persona en el control de acceso.
   * @returns {{ok:true, usuario} | {ok:false, errores:Object<string,string>}}
   */
  function actualizarPerfil(d) {
    const s = sesion();
    if (!s) return { ok: false, errores: { general: 'Tu sesión venció. Vuelve a iniciar sesión.' } };
    const errores = {};
    const nombre = U.limpiar(d.nombre);
    const email = U.normalizar(d.email);
    const telefono = U.soloDigitos(d.telefono);

    if (nombre.length < 3 || nombre.length > 100) errores.nombre = 'Ingresa tu nombre completo (3 a 100 caracteres).';
    if (!U.esEmail(email)) errores.email = 'Ingresa un correo válido.';
    else {
      const otro = Gym.db.usuarios.porEmail(email);
      if (otro && otro.id !== s.usuarioId) errores.email = 'Ese correo ya está registrado por otro usuario.';
    }
    if (telefono && !U.esTelefono(telefono)) errores.telefono = 'El teléfono debe tener entre 7 y 15 dígitos.';
    if (Object.keys(errores).length) return { ok: false, errores: errores };

    const usuario = Gym.db.usuarios.actualizar(s.usuarioId, { nombre: nombre, email: email, telefono: telefono });
    // La sesión guarda nombre y correo para el menú: se sincronizan.
    s.nombre = nombre; s.email = email;
    Gym.store.set(CLAVE_SESION, s);
    return { ok: true, usuario: usuario };
  }

  /**
   * Cambia la contraseña del usuario de la sesión, verificando la actual.
   * @returns {{ok:true} | {ok:false, errores:Object<string,string>}}
   */
  function cambiarContrasena(actual, nueva, confirmar) {
    const usuario = usuarioActual();
    if (!usuario) return { ok: false, errores: { actual: 'Tu sesión venció. Vuelve a iniciar sesión.' } };
    const errores = {};
    if (!actual || U.hashPassword(actual, usuario.salt) !== usuario.contrasenaHash) errores.actual = 'La contraseña actual no es correcta.';
    const err = U.errorPassword(nueva);
    if (err) errores.nueva = err;
    else if (nueva === actual) errores.nueva = 'La nueva contraseña debe ser diferente de la actual.';
    else if (nueva !== confirmar) errores.confirmar = 'Las contraseñas no coinciden.';
    if (Object.keys(errores).length) return { ok: false, errores: errores };

    const salt = U.generarSalt();
    Gym.db.usuarios.actualizar(usuario.id, { salt: salt, contrasenaHash: U.hashPassword(nueva, salt) });
    return { ok: true };
  }

  return {
    actualizarPerfil: actualizarPerfil, cambiarContrasena: cambiarContrasena,
    iniciarSesion: iniciarSesion, registrar: registrar,
    solicitarRecuperacion: solicitarRecuperacion, restablecer: restablecer,
    sesion: sesion, renovar: renovar, cerrarSesion: cerrarSesion, usuarioActual: usuarioActual,
    requerirSesion: requerirSesion, rutaInicio: rutaInicio, irAInicio: irAInicio
  };
})();
