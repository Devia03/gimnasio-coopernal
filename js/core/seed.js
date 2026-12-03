/**
 * js/core/seed.js  ·  Gym.seed
 * -------------------------------------------------------------------------
 * Carga los datos de demostración la primera vez que se abre el prototipo.
 *
 * Origen de los datos, en orden de preferencia:
 *   1. data/datos.json vía fetch()   → solo funciona con http/https
 *      (Live Server, GitHub Pages, `python -m http.server`…).
 *   2. window.GYM_SEED               → data/datos.seed.js, copia embebida del
 *      mismo JSON (se genera con `node tools/build-seed.js`). Es lo que se usa
 *      al abrir los archivos con doble clic (file://).
 *
 * Una vez cargados, cada colección vive en localStorage (clave "gym.v1.<nombre>")
 * y el JSON no se vuelve a leer hasta que se llame a reset().
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.seed = (function () {
  'use strict';

  const RUTA_JSON = 'data/datos.json';

  /** Obtiene los datos de origen (JSON por red o copia embebida). Devuelve una Promise. */
  function leerOrigen() {
    const porRed = /^https?:$/.test(window.location.protocol) && typeof fetch === 'function';

    if (porRed) {
      return fetch(RUTA_JSON, { cache: 'no-store' })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .catch(function () { return embebido(); });   // si el servidor falla, usa la copia
    }
    return Promise.resolve().then(embebido);
  }

  function embebido() {
    if (window.GYM_SEED) return window.GYM_SEED;
    throw new Error('No se encontraron los datos de demostración (data/datos.json ni data/datos.seed.js).');
  }

  /** Copia cada colección del origen a localStorage y marca el sistema como inicializado. */
  function aplicar(datos) {
    Object.keys(datos).forEach(function (clave) {
      if (clave === 'version') return;
      if (!Gym.store.set(clave, datos[clave])) throw new Error('No se pudo guardar "' + clave + '" (¿almacenamiento lleno?).');
    });
    Gym.store.set('inicializado', { version: datos.version, fecha: new Date().toISOString() });
  }

  /**
   * Garantiza que los datos existan. Si ya se cargaron antes no hace nada.
   * Debe esperarse (`Gym.seed.ensure().then(...)`) antes de usar Gym.db.
   */
  function ensure() {
    const actual = Gym.store.get('inicializado', null);
    // Versión esperada de los datos: la de la copia embebida (se carga en todas las páginas).
    const esperada = window.GYM_SEED ? window.GYM_SEED.version : 0;

    // Ya cargados y en la versión vigente → nada que hacer.
    if (actual && !(esperada > (actual.version || 0))) return Promise.resolve(false);

    // Primera vez, o los datos guardados son de una fase anterior (p. ej. versión 1 de la Fase 2):
    // se vuelven a cargar las colecciones. La sesión y los intentos de login no están en el JSON,
    // así que se conservan y el usuario no tiene que volver a entrar.
    return leerOrigen().then(function (datos) { aplicar(datos); return true; });
  }

  /** Borra todo lo del prototipo (incluida la sesión) y vuelve a cargar la demo. */
  function reset() {
    Gym.store.limpiarTodo();
    return ensure();
  }

  return { ensure: ensure, reset: reset };
})();
