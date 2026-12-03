/**
 * js/core/store.js  ·  Gym.store
 * -------------------------------------------------------------------------
 * Envoltorio seguro de localStorage.
 *   - Todas las claves llevan el prefijo "gym.v1." (la "v1" permite migrar
 *     o reiniciar los datos si cambia la estructura en el futuro).
 *   - Guarda y lee JSON; nunca lanza excepciones al llamador.
 *   - Si localStorage no está disponible (modo privado, bloqueado por el
 *     navegador, cuota llena) cae a una copia en memoria: el prototipo sigue
 *     funcionando, aunque los datos se pierden al recargar.
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.store = (function () {
  'use strict';

  const PREFIJO = 'gym.v1.';
  const memoria = {};            // respaldo cuando localStorage falla
  let usaMemoria = false;

  /** Comprueba una vez si localStorage realmente permite escribir. */
  (function probar() {
    try {
      const k = PREFIJO + '__prueba';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
    } catch (e) {
      usaMemoria = true;
    }
  })();

  /** Lee una clave. Devuelve `porDefecto` si no existe o el JSON está dañado. */
  function get(clave, porDefecto) {
    const k = PREFIJO + clave;
    try {
      const crudo = usaMemoria ? memoria[k] : window.localStorage.getItem(k);
      if (crudo === undefined || crudo === null) return porDefecto;
      return JSON.parse(crudo);
    } catch (e) {
      return porDefecto;
    }
  }

  /** Guarda una clave. Devuelve true si se guardó, false si falló (p. ej. cuota llena). */
  function set(clave, valor) {
    const k = PREFIJO + clave;
    const crudo = JSON.stringify(valor);
    try {
      if (usaMemoria) memoria[k] = crudo;
      else window.localStorage.setItem(k, crudo);
      return true;
    } catch (e) {
      return false;
    }
  }

  function remove(clave) {
    const k = PREFIJO + clave;
    try {
      if (usaMemoria) delete memoria[k];
      else window.localStorage.removeItem(k);
    } catch (e) { /* sin acción */ }
  }

  /** Lista las claves del prototipo (sin el prefijo). */
  function claves() {
    try {
      const fuente = usaMemoria ? Object.keys(memoria) : Object.keys(window.localStorage);
      return fuente.filter(function (k) { return k.indexOf(PREFIJO) === 0; })
                   .map(function (k) { return k.slice(PREFIJO.length); });
    } catch (e) {
      return [];
    }
  }

  /** Borra TODO lo del prototipo (no toca claves de otras aplicaciones). */
  function limpiarTodo() { claves().forEach(remove); }

  return { get: get, set: set, remove: remove, claves: claves, limpiarTodo: limpiarTodo,
           get enMemoria() { return usaMemoria; } };
})();
