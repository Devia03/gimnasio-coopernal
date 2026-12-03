/**
 * js/ui/modal.js  ·  Gym.ui.modal
 * -------------------------------------------------------------------------
 * Ventanas modales accesibles sobre el elemento nativo <dialog>:
 * atrapa el foco, cierra con Esc y devuelve el foco al botón que la abrió.
 *
 *   Gym.ui.modal.abrir({
 *     titulo: 'Cancelar membresía',
 *     contenido: '<p>…</p>',               // texto HTML ya escapado, o un Node
 *     acciones: [
 *       { texto: 'Volver', clase: 'btn-secundario' },                    // cierra
 *       { texto: 'Sí, cancelar', clase: 'btn-peligro', alPulsar: fn }   // fn(dialog) → false = no cerrar
 *     ]
 *   });
 *
 *   Gym.ui.modal.confirmar({ titulo, mensaje, textoAceptar, peligro }).then(function (si) { … });
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};
Gym.ui = Gym.ui || {};

Gym.ui.modal = (function () {
  'use strict';

  let contador = 0;

  function abrir(op) {
    const previo = document.activeElement;
    const d = document.createElement('dialog');
    const idTitulo = 'modal-titulo-' + (++contador);
    d.className = 'modal' + (op.ancho ? ' modal-ancho' : '');
    d.setAttribute('aria-labelledby', idTitulo);

    d.innerHTML =
      '<div class="modal-cabecera">' +
        '<h2 id="' + idTitulo + '"></h2>' +
        '<button type="button" class="btn-icono" data-cerrar aria-label="Cerrar">' + Gym.ui.icono('cerrar') + '</button>' +
      '</div>' +
      '<div class="modal-cuerpo"></div>' +
      '<div class="modal-acciones"></div>';
    d.querySelector('h2').textContent = op.titulo || '';

    const cuerpo = d.querySelector('.modal-cuerpo');
    if (typeof op.contenido === 'string') cuerpo.innerHTML = op.contenido;
    else if (op.contenido) cuerpo.appendChild(op.contenido);

    const zonaAcciones = d.querySelector('.modal-acciones');
    (op.acciones || [{ texto: 'Cerrar', clase: 'btn-secundario' }]).forEach(function (a) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + (a.clase || 'btn-secundario');
      b.textContent = a.texto;
      if (a.id) b.id = a.id;
      b.addEventListener('click', function () {
        const r = a.alPulsar ? a.alPulsar(d, b) : undefined;
        // alPulsar puede devolver false (no cerrar) o una Promise (cerrar al resolver, salvo false)
        if (r && typeof r.then === 'function') r.then(function (v) { if (v !== false) cerrar(d); });
        else if (r !== false) cerrar(d);
      });
      zonaAcciones.appendChild(b);
    });

    d.querySelector('[data-cerrar]').addEventListener('click', function () { cerrar(d); });
    // Clic en el fondo (fuera de la caja) también cierra
    d.addEventListener('click', function (e) { if (e.target === d) cerrar(d); });
    // Limpieza al cerrar. Se llama desde cerrar() y también desde el evento "close"
    // (Esc); el evento puede retrasarse si la pestaña está en segundo plano, por eso
    // no se depende solo de él. `limpio` evita ejecutarla dos veces.
    let limpio = false;
    d._limpiar = function () {
      if (limpio) return;
      limpio = true;
      d.remove();
      if (op.alCerrar) op.alCerrar();
      if (previo && previo.focus && document.contains(previo)) previo.focus();
    };
    d.addEventListener('close', d._limpiar);

    document.body.appendChild(d);
    d.showModal();
    // Foco en el primer campo del cuerpo si existe; si no, el navegador lo pone en el primer botón
    const campo = cuerpo.querySelector('input, select, textarea');
    if (campo) campo.focus();
    return d;
  }

  function cerrar(d) {
    if (!d) return;
    if (d.open) d.close();
    if (d._limpiar) d._limpiar();
  }

  /** Confirmación sí/no. Resuelve true si acepta. */
  function confirmar(op) {
    return new Promise(function (resolver) {
      let aceptado = false;
      const p = document.createElement('p');
      p.textContent = op.mensaje || '';
      abrir({
        titulo: op.titulo || '¿Confirmas?',
        contenido: op.contenido || p,
        acciones: [
          { texto: op.textoCancelar || 'Volver', clase: 'btn-secundario' },
          { texto: op.textoAceptar || 'Aceptar', clase: op.peligro ? 'btn-peligro' : 'btn-primario',
            alPulsar: function () { aceptado = true; } }
        ],
        alCerrar: function () { resolver(aceptado); }
      });
    });
  }

  return { abrir: abrir, cerrar: cerrar, confirmar: confirmar };
})();
