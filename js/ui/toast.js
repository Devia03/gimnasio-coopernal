/**
 * js/ui/toast.js  ·  Gym.ui.toast
 * -------------------------------------------------------------------------
 * Avisos temporales que reemplazan a alert() (el mockup original usaba alert).
 * Requiere un contenedor <div id="toasts" class="toasts" aria-live="polite">
 * en la página. Los estilos están en css/styles.css (.toast).
 *
 *   Gym.ui.toast('Datos restablecidos');                 // informativo
 *   Gym.ui.toast('Usuario creado', 'exito');             // 'exito' | 'error' | 'info'
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};
Gym.ui = Gym.ui || {};

Gym.ui.toast = function (mensaje, tipo, duracionMs) {
  'use strict';
  const region = document.getElementById('toasts');
  if (!region) return;

  const t = document.createElement('div');
  t.className = 'toast' + (tipo === 'exito' ? ' toast-exito' : tipo === 'error' ? ' toast-error' : '');
  t.textContent = mensaje;                 // textContent: nunca interpreta HTML
  region.appendChild(t);

  setTimeout(function () { t.remove(); }, duracionMs || 4000);
};
