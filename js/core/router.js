/**
 * js/core/router.js  ·  Gym.router
 * -------------------------------------------------------------------------
 * Router por hash para el shell de app.html (#/mi-membresia, #/planes…).
 * El hash funciona con file:// y no necesita servidor.
 *
 *   Gym.router.registrar('planes', {
 *     titulo: 'Planes',
 *     puede: function () { return Gym.permissions.can('planes.leer'); },
 *     render: function (contenedor) { … }
 *   });
 *   Gym.router.iniciar({ alCambiar: fn });   // fn(ruta) se llama tras cada vista (menú activo, etc.)
 *   Gym.router.ir('planes');                // navega
 *   Gym.router.refrescar();                 // vuelve a pintar la vista actual (tras guardar datos)
 *
 * ⚠ La comprobación de permisos solo protege la interfaz (ver permissions.js).
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.router = (function () {
  'use strict';

  const rutas = {};
  let opciones = {};
  let actual = null;

  function registrar(nombre, def) { rutas[nombre] = def; }

  /** "#/planes?plan=pln_anual" → { ruta: 'planes', params: { plan: 'pln_anual' } } */
  function leerHash() {
    const h = window.location.hash.replace(/^#\/?/, '');
    const partes = h.split('?');
    const params = {};
    (partes[1] || '').split('&').forEach(function (kv) {
      if (!kv) return;
      const p = kv.split('=');
      params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
    });
    return { ruta: partes[0], params: params };
  }

  function contenedor() { return document.getElementById('vista'); }

  function pintar() {
    // Cada navegación comprueba la sesión (pudo vencer) y la renueva
    if (!Gym.auth.requerirSesion()) return;
    Gym.auth.renovar();

    const h = leerHash();
    let def = rutas[h.ruta];

    // Ruta vacía o desconocida → inicio del rol
    if (!def) {
      const destino = (Gym.auth.rutaInicio(Gym.auth.sesion().rolId).split('#/')[1]) || '';
      if (destino && rutas[destino] && destino !== h.ruta) { ir(destino, null, true); return; }
      def = rutas['no-encontrada'];
    }
    // Sin permiso → vista de acceso denegado (no se muestra el contenido)
    if (def.puede && !def.puede()) def = rutas['sin-permiso'];

    actual = h.ruta;
    const c = contenedor();
    c.textContent = '';
    document.title = def.titulo + ' · Gym Coopernal';
    try {
      def.render(c, h.params);
    } catch (e) {
      // Un error en una vista no debe dejar la pantalla en blanco
      console.error(e);
      c.innerHTML = '<div class="alerta alerta-error">Ocurrió un error al mostrar esta sección: ' +
        Gym.utils.escaparHTML(e.message) + '</div>';
    }
    if (opciones.alCambiar) opciones.alCambiar(actual);
  }

  /** Navega a una ruta. `reemplazar` no deja la ruta anterior en el historial. */
  function ir(ruta, params, reemplazar) {
    let hash = '#/' + ruta;
    if (params) {
      const q = Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
      if (q) hash += '?' + q;
    }
    if (window.location.hash === hash) { pintar(); return; }
    // En ambos casos el navegador dispara "hashchange" y este pinta la vista
    if (reemplazar) window.location.replace(hash);
    else window.location.hash = hash;
  }

  /** Vuelve a pintar la vista actual conservando el scroll. */
  function refrescar() {
    const y = window.scrollY;
    pintar();
    window.scrollTo(0, y);
  }

  function iniciar(op) {
    opciones = op || {};
    window.addEventListener('hashchange', function () { pintar(); window.scrollTo(0, 0); });
    pintar();
  }

  /** Definición registrada de una ruta (para que un módulo extienda la vista de otro). */
  function obtener(nombre) { return rutas[nombre] || null; }

  return { registrar: registrar, obtener: obtener, iniciar: iniciar, ir: ir, refrescar: refrescar, actual: function () { return actual; } };
})();
