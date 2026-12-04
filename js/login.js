/**
 * js/login.js
 * -------------------------------------------------------------------------
 * Lógica de login.html: pestañas, inicio de sesión, registro, recuperación
 * de contraseña simulada, credenciales de demostración y redirección por rol.
 * Toda la lógica de negocio está en Gym.auth; aquí solo se maneja la interfaz.
 * -------------------------------------------------------------------------
 */
(function () {
  'use strict';

  const U = Gym.utils;

  /* ----------------------------------------------------------------------
     Atajos del DOM
     ---------------------------------------------------------------------- */
  const $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  const $$ = function (sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); };

  /* ----------------------------------------------------------------------
     Mensajes y errores de campo (accesibles: aria-invalid + aria-describedby)
     ---------------------------------------------------------------------- */

  /** Muestra u oculta un bloque de alerta (role="alert" lo anuncia el lector de pantalla). */
  function mostrarAlerta(el, mensaje) {
    el.textContent = mensaje || '';
    el.hidden = !mensaje;
  }

  /** Marca un input con error y muestra el mensaje debajo (elemento #<id>-error). */
  function errorCampo(input, mensaje) {
    const msg = document.getElementById(input.id + '-error');
    if (!msg) return;
    msg.textContent = mensaje;
    msg.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', msg.id);
  }

  /** Quita todos los errores de un formulario. */
  function limpiarErrores(form) {
    $$('input', form).forEach(function (i) { i.removeAttribute('aria-invalid'); });
    $$('.campo-error', form).forEach(function (p) { p.hidden = true; p.textContent = ''; });
  }

  /** Pinta un objeto {campo: mensaje} sobre los inputs "<prefijo>-<campo>". Enfoca el primero con error. */
  function pintarErrores(errores, prefijo) {
    let primero = null;
    Object.keys(errores).forEach(function (campo) {
      const input = document.getElementById(prefijo + '-' + campo);
      if (!input) return;
      errorCampo(input, errores[campo]);
      if (!primero) primero = input;
    });
    if (primero) primero.focus();
  }

  /**
   * Simula la latencia de una petición (350 ms) y deja el botón en estado "cargando".
   * Evita dobles envíos y da retroalimentación visual.
   */
  function conCarga(boton, accion) {
    boton.classList.add('cargando');
    boton.setAttribute('aria-disabled', 'true');
    setTimeout(function () {
      boton.classList.remove('cargando');
      boton.removeAttribute('aria-disabled');
      accion();
    }, 350);
  }

  /* ----------------------------------------------------------------------
     Cambio entre vistas (acceso ⇄ recuperar) y pestañas (login ⇄ registro)
     ---------------------------------------------------------------------- */
  const vistaAcceso = $('#vista-acceso');
  const vistaRecuperar = $('#vista-recuperar');

  function mostrarVista(cual) {
    vistaAcceso.hidden = cual !== 'acceso';
    vistaRecuperar.hidden = cual !== 'recuperar';
    mostrarAlerta($('#alerta-global'), '');
  }

  const pestanas = $$('.pestana');

  function activarPestana(tab, enfocar) {
    pestanas.forEach(function (t) {
      const activa = t === tab;
      t.setAttribute('aria-selected', String(activa));
      t.tabIndex = activa ? 0 : -1;                         // patrón WAI-ARIA: solo la activa entra por Tab
      document.getElementById(t.getAttribute('aria-controls')).hidden = !activa;
    });
    if (enfocar) tab.focus();
  }

  pestanas.forEach(function (tab, i) {
    tab.addEventListener('click', function () { activarPestana(tab); });
    // Flechas izquierda/derecha cambian de pestaña con el teclado
    tab.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const sig = pestanas[(i + (e.key === 'ArrowRight' ? 1 : -1) + pestanas.length) % pestanas.length];
      activarPestana(sig, true);
    });
  });

  /* ----------------------------------------------------------------------
     Botón "mostrar / ocultar contraseña"
     ---------------------------------------------------------------------- */
  $$('.ver-clave').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const input = document.getElementById(btn.dataset.ver);
      const visible = input.type === 'text';
      input.type = visible ? 'password' : 'text';
      btn.setAttribute('aria-pressed', String(!visible));
      btn.setAttribute('aria-label', visible ? 'Mostrar contraseña' : 'Ocultar contraseña');
    });
  });

  /* ----------------------------------------------------------------------
     INICIAR SESIÓN
     ---------------------------------------------------------------------- */
  const formLogin = $('#form-login');

  /** Tras iniciar o registrar: aviso breve y redirección según el rol. */
  function entrar(sesion) {
    Gym.ui.toast('Bienvenido, ' + sesion.nombre.split(' ')[0], 'exito', 1500);
    setTimeout(Gym.auth.irAInicio, 450);
  }

  formLogin.addEventListener('submit', function (e) {
    e.preventDefault();
    const boton = $('button[type="submit"]', formLogin);
    const error = $('#error-login');
    mostrarAlerta(error, '');

    const identificador = $('#login-identificador').value;
    const contrasena = $('#login-contrasena').value;

    conCarga(boton, function () {
      const r = Gym.auth.iniciarSesion(identificador, contrasena);
      if (!r.ok) {
        mostrarAlerta(error, r.error);
        $('#login-contrasena').select();
        return;
      }
      entrar(r.sesion);
    });
  });

  $('#ir-recuperar').addEventListener('click', function () {
    // Si ya escribió un correo en el login, se reutiliza
    const id = $('#login-identificador').value;
    if (id.indexOf('@') > -1) $('#rec-email').value = id.trim();
    reiniciarRecuperacion();
    mostrarVista('recuperar');
    $('#rec-email').focus();
  });

  /* ----------------------------------------------------------------------
     REGISTRO
     ---------------------------------------------------------------------- */
  const formRegistro = $('#form-registro');

  // Medidor de fortaleza de la contraseña mientras se escribe
  $('#reg-contrasena').addEventListener('input', function (e) {
    const f = U.fortalezaPassword(e.target.value);
    $('#reg-medidor').dataset.nivel = f.nivel;
    $('#reg-medidor-texto').textContent = f.etiqueta ? 'Seguridad: ' + f.etiqueta : '';
  });

  formRegistro.addEventListener('submit', function (e) {
    e.preventDefault();
    limpiarErrores(formRegistro);
    const boton = $('button[type="submit"]', formRegistro);

    const datos = {
      nombre: $('#reg-nombre').value,
      cedula: $('#reg-cedula').value,
      telefono: $('#reg-telefono').value,
      email: $('#reg-email').value,
      contrasena: $('#reg-contrasena').value,
      confirmar: $('#reg-confirmar').value
    };

    conCarga(boton, function () {
      const r = Gym.auth.registrar(datos);
      if (!r.ok) { pintarErrores(r.errores, 'reg'); return; }
      entrar(r.sesion);          // el usuario nuevo es Cliente → portal del cliente
    });
  });

  /* ----------------------------------------------------------------------
     RECUPERAR CONTRASEÑA (simulada, en dos pasos)
     ---------------------------------------------------------------------- */
  const formRec1 = $('#form-recuperar-1');
  const formRec2 = $('#form-recuperar-2');
  let correoRecuperacion = '';

  /** Vuelve al paso 1 y limpia los campos. */
  function reiniciarRecuperacion() {
    formRec1.hidden = false;
    formRec2.hidden = true;
    formRec2.reset();
    limpiarErrores(formRec1);
    limpiarErrores(formRec2);
    mostrarAlerta($('#error-recuperar'), '');
    $('#recuperar-descripcion').textContent = 'Escribe tu correo y te enviaremos un código de 6 dígitos.';
  }

  // Botones "Volver" / "Cancelar" de ambos pasos
  $$('[data-volver]').forEach(function (b) {
    b.addEventListener('click', function () { mostrarVista('acceso'); $('#login-identificador').focus(); });
  });

  // Paso 1: pedir el código
  formRec1.addEventListener('submit', function (e) {
    e.preventDefault();
    limpiarErrores(formRec1);
    const boton = $('button[type="submit"]', formRec1);
    const email = $('#rec-email').value;

    conCarga(boton, function () {
      const r = Gym.auth.solicitarRecuperacion(email);
      if (!r.ok) { errorCampo($('#rec-email'), r.error); $('#rec-email').focus(); return; }

      correoRecuperacion = email;
      formRec1.hidden = true;
      formRec2.hidden = false;
      // Mensaje genérico: igual exista o no el correo
      $('#recuperar-descripcion').textContent =
        'Si el correo está registrado, enviamos un código de 6 dígitos. Vence en ' + (Gym.db.config().recuperacionMinutos || 15) + ' minutos.';

      // Solo en la demo: se muestra el "correo" para poder continuar sin bandeja real
      const caja = $('#correo-simulado');
      caja.hidden = !r.codigoDemo;
      if (r.codigoDemo) {
        $('#correo-simulado-texto').textContent = 'Para: ' + U.normalizar(email) + ' — Hola ' + r.nombre.split(' ')[0] + ', tu código de recuperación es:';
        $('#correo-simulado-codigo').textContent = r.codigoDemo;
      }
      $('#rec-codigo').focus();
    });
  });

  // Paso 2: validar el código y guardar la nueva contraseña
  formRec2.addEventListener('submit', function (e) {
    e.preventDefault();
    limpiarErrores(formRec2);
    mostrarAlerta($('#error-recuperar'), '');
    const boton = $('button[type="submit"]', formRec2);

    const codigo = $('#rec-codigo').value;
    const nueva = $('#rec-nueva').value;
    const confirmar = $('#rec-confirmar').value;

    conCarga(boton, function () {
      const r = Gym.auth.restablecer(correoRecuperacion, codigo, nueva, confirmar);
      if (!r.ok) {
        if (r.errores) pintarErrores(r.errores, 'rec');
        else mostrarAlerta($('#error-recuperar'), r.error);
        return;
      }
      // Éxito: de vuelta al login con el correo ya escrito
      mostrarVista('acceso');
      activarPestana($('#tab-login'));
      $('#login-identificador').value = U.normalizar(correoRecuperacion);
      $('#login-contrasena').value = '';
      $('#login-contrasena').focus();
      Gym.ui.toast('Contraseña actualizada. Ya puedes iniciar sesión.', 'exito', 5000);
    });
  });

  /* ----------------------------------------------------------------------
     CUENTAS DE DEMOSTRACIÓN + RESTABLECER DATOS
     ---------------------------------------------------------------------- */

  /** Dibuja la lista de cuentas demo a partir de config.credencialesDemo. */
  function pintarDemo() {
    const cont = $('#demo-lista');
    cont.textContent = '';
    (Gym.db.config().credencialesDemo || []).forEach(function (c) {
      const fila = document.createElement('div');
      fila.className = 'demo-fila';

      const info = document.createElement('div');
      const rol = document.createElement('b');
      rol.textContent = c.etiqueta;
      const cred = document.createElement('code');
      cred.textContent = c.identificador + ' · ' + c.contrasena;
      info.append(rol, cred);

      const usar = document.createElement('button');
      usar.type = 'button';
      usar.className = 'btn btn-secundario';
      usar.textContent = 'Usar';
      usar.setAttribute('aria-label', 'Usar la cuenta de ' + c.etiqueta);
      usar.addEventListener('click', function () {
        activarPestana($('#tab-login'));
        $('#login-identificador').value = c.identificador;
        $('#login-contrasena').value = c.contrasena;
        $('#login-contrasena').focus();
      });

      fila.append(info, usar);
      cont.appendChild(fila);
    });
  }

  // Restablecer: requiere un segundo clic para confirmar (sin confirm() del navegador)
  const btnReiniciar = $('#reiniciar-demo');
  let confirmando = null;

  btnReiniciar.addEventListener('click', function () {
    if (!confirmando) {
      btnReiniciar.textContent = '¿Seguro? Pulsa de nuevo para borrar todo';
      confirmando = setTimeout(function () {
        btnReiniciar.textContent = 'Restablecer datos de demostración';
        confirmando = null;
      }, 4000);
      return;
    }
    clearTimeout(confirmando);
    confirmando = null;
    btnReiniciar.textContent = 'Restablecer datos de demostración';
    Gym.seed.reset().then(function () {
      pintarDemo();
      formLogin.reset();
      Gym.ui.toast('Datos de demostración restablecidos.', 'exito');
    }).catch(mostrarErrorCarga);
  });

  /* ----------------------------------------------------------------------
     ARRANQUE
     ---------------------------------------------------------------------- */

  function mostrarErrorCarga(err) {
    mostrarAlerta($('#alerta-global'), 'No se pudieron cargar los datos de la aplicación. ' + (err && err.message ? err.message : ''));
  }

  function iniciar() {
    // Si ya hay una sesión válida, no tiene sentido mostrar el login
    // Si el panel nos devolvió sin sesión pero aquí sí la vemos, el navegador no comparte
    // localStorage entre páginas abiertas como archivo (Firefox con file://). Se corta el ciclo.
    const devueltoSinSesion = /[?&]sin-sesion=1/.test(window.location.search);
    if (Gym.auth.sesion()) {
      if (!devueltoSinSesion) { Gym.auth.irAInicio(); return; }
      Gym.auth.cerrarSesion();
      mostrarAlerta($('#alerta-global'), 'Este navegador no comparte la sesión entre páginas abiertas como archivo (pasa en Firefox). ' +
        'Abre el sistema con el archivo iniciar_servidor.bat, o usa Edge o Chrome.');
    }

    if (Gym.store.enMemoria) {
      mostrarAlerta($('#alerta-global'), 'Tu navegador bloquea el almacenamiento local: la sesión y los datos se perderán al recargar.');
    }
    pintarDemo();
  }

  // Se espera a que los datos estén cargados antes de usar Gym.db
  Gym.seed.ensure().then(iniciar).catch(mostrarErrorCarga);
})();
