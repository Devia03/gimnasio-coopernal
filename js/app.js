/**
 * js/app.js  ·  Shell de la aplicación (Fases 3 y 4)
 * -------------------------------------------------------------------------
 * Arranca app.html:
 *   1. Carga los datos (seed) y exige sesión (sin sesión → login.html).
 *   2. Construye el menú lateral con SOLO los módulos que el rol puede ver.
 *   3. Pinta nombre, rol y contador de notificaciones en la cabecera.
 *   4. Registra las vistas comunes (sin permiso, no encontrada). Las vistas
 *      de cada módulo las registran js/modules/*.js.
 *   5. Inicia el router y escucha cambios hechos en otras pestañas.
 *
 * Gym.shell.actualizar() lo llaman los módulos cuando cambia algo que se
 * muestra en la cabecera (p. ej., se leyó una notificación).
 * -------------------------------------------------------------------------
 */
(function () {
  'use strict';

  const U = Gym.utils;
  const ic = Gym.ui.icono;
  const $ = function (id) { return document.getElementById(id); };

  /**
   * Menú principal. `roles` limita el ítem a ciertos roles (el Administrador
   * tiene el permiso comodín "*", así que sin esto vería también el portal del cliente).
   * El orden y los nombres siguen el mapa de navegación.
   */
  const MENU = [
    // Portal del cliente
    { grupo: 'Mi cuenta', ruta: 'mi-membresia', texto: 'Mi membresía', icono: 'tarjeta', permiso: 'membresia.leer.propia', roles: ['cliente'] },
    { grupo: 'Mi cuenta', ruta: 'planes', texto: 'Planes', icono: 'etiqueta', permiso: 'planes.leer', roles: ['cliente'] },
    { grupo: 'Mi cuenta', ruta: 'clases', texto: 'Clases y horarios', icono: 'calendario', permiso: 'clases.leer', roles: ['cliente'] },
    { grupo: 'Mi cuenta', ruta: 'mis-pagos', texto: 'Pagos y recibos', icono: 'recibo', permiso: 'pagos.leer.propios', roles: ['cliente'] },
    { grupo: 'Mi cuenta', ruta: 'notificaciones', texto: 'Notificaciones', icono: 'campana', permiso: 'notificaciones.leer.propias', roles: ['cliente'], contador: true },
    { grupo: 'Mi cuenta', ruta: 'actividad', texto: 'Mi actividad', icono: 'actividad', permiso: 'actividad.leer.propia', roles: ['cliente'] },
    { grupo: 'Mi cuenta', ruta: 'perfil', texto: 'Mi perfil', icono: 'usuario', permiso: 'perfil.leer', roles: ['cliente'] },
    { grupo: 'Tienda', ruta: 'proteinas', texto: 'Proteínas', icono: 'frasco', permiso: 'proteinas.leer', roles: ['cliente'] },

    // Administrador y Personal (mapa de navegación + Fase 4)
    { grupo: 'Gestión', ruta: 'inicio', texto: 'Panel administrativo', icono: 'casa', permiso: 'dashboard.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Gestión', ruta: 'usuarios', texto: 'Usuarios y clientes', icono: 'usuarios', permiso: 'usuarios.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Gestión', ruta: 'membresias', texto: 'Membresías', icono: 'tarjeta', permiso: 'membresias.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Gestión', ruta: 'acceso', texto: 'Control de acceso', icono: 'escudo', permiso: 'acceso.validar', roles: ['administrador', 'personal'] },
    { grupo: 'Gestión', ruta: 'clases', texto: 'Clases y horarios', icono: 'calendario', permiso: 'clases.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Gestión', ruta: 'bitacora', texto: 'Registro de actividades', icono: 'actividad', permiso: 'actividad.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Operación', ruta: 'inventario', texto: 'Inventario Gym', icono: 'caja', permiso: 'inventario.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Operación', ruta: 'calendario', texto: 'Calendario de pendientes', icono: 'reloj', permiso: 'calendario.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Operación', ruta: 'zona-humeda', texto: 'Zona húmeda', icono: 'gota', permiso: 'zonahumeda.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Operación', ruta: 'proteinas', texto: 'Proteínas', icono: 'frasco', permiso: 'proteinas.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Sistema', ruta: 'perfil', texto: 'Mi perfil', icono: 'usuario', permiso: 'perfil.leer', roles: ['administrador', 'personal'] },
    { grupo: 'Sistema', ruta: 'configuracion', texto: 'Configuración', icono: 'engranaje', permiso: 'configuracion.leer', roles: ['administrador'] }
  ];

  /** Ítems visibles para la sesión actual. */
  function itemsVisibles() {
    const s = Gym.auth.sesion();
    return MENU.filter(function (i) {
      return (!i.roles || i.roles.indexOf(s.rolId) > -1) && Gym.permissions.can(i.permiso);
    });
  }

  /* ---------------------------------------------------------------------
     Menú lateral
     --------------------------------------------------------------------- */
  function construirMenu() {
    const nav = $('menu');
    const grupos = {};
    itemsVisibles().forEach(function (i) { (grupos[i.grupo] = grupos[i.grupo] || []).push(i); });

    nav.innerHTML = Object.keys(grupos).map(function (g) {
      return '<div class="menu-grupo"><p class="menu-etiqueta">' + U.escaparHTML(g) + '</p><ul>' +
        grupos[g].map(function (i) {
          return '<li><a class="menu-item" href="#/' + i.ruta + '" data-ruta="' + i.ruta + '">' + ic(i.icono) +
            '<span>' + U.escaparHTML(i.texto) + '</span>' + (i.contador ? '<span class="contador" data-contador hidden></span>' : '') + '</a></li>';
        }).join('') + '</ul></div>';
    }).join('');

    // En celular, elegir un ítem cierra el menú desplegable
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) abrirMenu(false); });
  }

  function marcarActivo(ruta) {
    document.querySelectorAll('.menu-item').forEach(function (a) {
      const activo = a.getAttribute('data-ruta') === ruta;
      a.classList.toggle('activo', activo);
      if (activo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ---------------------------------------------------------------------
     Menú desplegable en celular
     --------------------------------------------------------------------- */
  function abrirMenu(abrir) {
    document.body.classList.toggle('menu-abierto', abrir);
    $('btn-menu').setAttribute('aria-expanded', String(abrir));
    $('btn-menu').setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
    $('btn-menu').innerHTML = ic(abrir ? 'cerrar' : 'menu', 22);
    $('velo').hidden = !abrir;
  }

  /* ---------------------------------------------------------------------
     Cabecera: usuario y contador de notificaciones
     --------------------------------------------------------------------- */
  function actualizar() {
    const s = Gym.auth.sesion();
    if (!s) return;
    const rol = Gym.db.roles.porId(s.rolId);
    $('u-nombre').textContent = s.nombre;
    $('u-rol').textContent = rol ? rol.nombre : s.rolId;
    $('u-iniciales').textContent = U.iniciales(s.nombre);

    const esCliente = s.rolId === 'cliente';
    const n = esCliente ? Gym.actividad.noLeidas(s.usuarioId) : 0;
    $('campana').hidden = !esCliente;
    $('campana').setAttribute('aria-label', n ? 'Notificaciones: ' + n + ' sin leer' : 'Notificaciones');
    [$('contador')].concat(Array.from(document.querySelectorAll('[data-contador]'))).forEach(function (el) {
      el.textContent = n > 9 ? '9+' : String(n);
      el.hidden = n === 0;
    });
  }

  /* ---------------------------------------------------------------------
     Vistas comunes y módulos pendientes (Administrador / Personal)
     --------------------------------------------------------------------- */
  /** Vistas comunes: sin permiso y página no encontrada. */
  function registrarVistasComunes() {
    Gym.router.registrar('sin-permiso', {
      titulo: 'Sin acceso',
      render: function (c) {
        c.innerHTML = '<section class="tarjeta panel pendiente">' + ic('escudo', 32) + '<h2>No tienes acceso a esta sección</h2>' +
          '<p class="texto-suave">Tu rol no incluye este módulo.</p><a class="btn btn-primario" href="#/">Ir a mi inicio</a></section>';
      }
    });
    Gym.router.registrar('no-encontrada', {
      titulo: 'Página no encontrada',
      render: function (c) {
        c.innerHTML = '<section class="tarjeta panel pendiente">' + ic('alerta', 32) + '<h2>Esta página no existe</h2>' +
          '<a class="btn btn-primario" href="#/">Ir a mi inicio</a></section>';
      }
    });
  }

  /* ---------------------------------------------------------------------
     Arranque
     --------------------------------------------------------------------- */
  function arrancar() {
    const s = Gym.auth.requerirSesion();
    if (!s) return;

    // Un usuario desactivado mientras tenía la sesión abierta sale del sistema
    const u = Gym.auth.usuarioActual();
    if (!u || u.estado !== 'activo') { Gym.auth.cerrarSesion(); window.location.replace('login.html'); return; }

    if (s.rolId === 'cliente') Gym.actividad.generarAlertas(s.usuarioId);   // avisos de vencimiento

    $('btn-menu').innerHTML = ic('menu', 22);
    $('campana').innerHTML = ic('campana', 20) + $('campana').innerHTML;
    construirMenu();
    registrarVistasComunes();
    actualizar();

    $('btn-menu').addEventListener('click', function () { abrirMenu(!document.body.classList.contains('menu-abierto')); });
    $('velo').addEventListener('click', function () { abrirMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') abrirMenu(false); });

    $('salir').addEventListener('click', function () {
      Gym.auth.cerrarSesion();
      window.location.replace('login.html');
    });
    // El enlace "Saltar al contenido" no debe cambiar el hash (lo usa el router)
    $('saltar').addEventListener('click', function (e) { e.preventDefault(); $('vista').focus(); });

    // Si otra pestaña del mismo navegador cambia los datos, esta se actualiza sola.
    // (Si cambió la sesión —otro usuario inició sesión— se recarga para aplicar su rol.)
    window.addEventListener('storage', function (e) {
      if (!e.key || e.key.indexOf('gym.v1.') !== 0) return;
      if (e.key === 'gym.v1.sesion') { window.location.reload(); return; }
      if (document.querySelector('dialog[open]')) return;     // no interrumpir un formulario abierto
      construirMenu();
      Gym.router.refrescar();
    });

    Gym.router.iniciar({
      alCambiar: function (ruta) {
        ruta = ruta === 'usuario' ? 'usuarios' : ruta;     // la ficha pertenece a "Usuarios"
        marcarActivo(ruta);
        actualizar();
        const item = itemsVisibles().find(function (i) { return i.ruta === ruta; });
        $('barra-titulo').textContent = item ? item.texto : '';
      }
    });
  }

  // API mínima para que los módulos refresquen la cabecera
  Gym.shell = { actualizar: actualizar };

  Gym.seed.ensure().then(arrancar).catch(function (e) {
    document.body.textContent = 'Error al cargar los datos: ' + e.message;
  });
})();
