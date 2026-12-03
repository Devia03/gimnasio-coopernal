/**
 * js/ui/vista.js  ·  Gym.ui.v
 * -------------------------------------------------------------------------
 * Piezas de interfaz compartidas por todas las vistas (portal del cliente y
 * panel de administración): cabecera, estado vacío, insignias de membresía,
 * campos de formulario, errores por campo e indicadores (KPI).
 * Devuelven HTML como texto; todo dato variable se escapa con esc().
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};
Gym.ui = Gym.ui || {};

Gym.ui.v = (function () {
  'use strict';

  const U = Gym.utils;
  const esc = U.escaparHTML;
  const ic = function (n, t) { return Gym.ui.icono(n, t); };
  let contador = 0;           // ids únicos para los campos (una vista y un modal pueden tener el mismo nombre)

  /** Texto e insignia de cada estado de membresía (ver Gym.db.membresias.estadoDe). */
  const ESTADOS = {
    vigente:       { texto: 'Vigente',       clase: 'insignia-exito' },
    por_vencer:    { texto: 'Por vencer',    clase: 'insignia-aviso' },
    vencida:       { texto: 'Vencida',       clase: 'insignia-peligro' },
    cancelada:     { texto: 'Cancelada',     clase: 'insignia-peligro' },
    programada:    { texto: 'Programada',    clase: 'insignia-info' },
    sin_membresia: { texto: 'Sin membresía', clase: 'insignia-neutra' }
  };

  function insignia(estado) {
    const e = ESTADOS[estado] || ESTADOS.sin_membresia;
    return '<span class="insignia ' + e.clase + '">' + e.texto + '</span>';
  }

  /** Cabecera estándar de una vista. `subtitulo` y `acciones` son HTML ya seguro. */
  function cabecera(titulo, subtitulo, acciones) {
    return '<header class="vista-cabecera"><div><h1>' + esc(titulo) + '</h1>' +
      (subtitulo ? '<p class="texto-suave">' + subtitulo + '</p>' : '') + '</div>' +
      (acciones ? '<div class="vista-acciones">' + acciones + '</div>' : '') + '</header>';
  }

  function vacio(icono, texto, accion) {
    return '<div class="vacio">' + ic(icono, 28) + '<p>' + texto + '</p>' + (accion || '') + '</div>';
  }

  function kpi(icono, etiqueta, valor, pie, extraClase) {
    return '<div class="tarjeta kpi' + (extraClase ? ' ' + extraClase : '') + '"><div class="kpi-cabecera"><span>' + etiqueta + '</span>' + ic(icono, 16) + '</div>' +
      '<p class="kpi-valor">' + esc(String(valor)) + '</p><p class="kpi-pie">' + (pie || '') + '</p></div>';
  }

  /** "30 días" → "1 mes", 365 → "1 año"… */
  function duracionTexto(dias) {
    if (dias <= 1) return '1 día';
    if (dias % 365 === 0) return (dias / 365) + (dias === 365 ? ' año' : ' años');
    if (dias % 30 === 0) return (dias / 30) + (dias === 30 ? ' mes' : ' meses');
    return dias + ' días';
  }

  /* ---------------------------------------------------------------------
     Campos de formulario (mismo marcado que el login: .campo + error por campo)
     --------------------------------------------------------------------- */
  function envolver(nombre, etiqueta, control, id, ayuda) {
    return '<div class="campo"><label for="' + id + '">' + etiqueta + '</label>' + control +
      (ayuda ? '<p class="campo-ayuda">' + ayuda + '</p>' : '') +
      '<p class="campo-error" id="' + id + '-err" data-error="' + nombre + '" hidden></p></div>';
  }

  /** <input>. `extra` son atributos adicionales (type, required, maxlength…). */
  function campo(nombre, etiqueta, valor, extra, ayuda) {
    const id = 'f-' + nombre + '-' + (++contador);
    return envolver(nombre, etiqueta, '<input id="' + id + '" name="' + nombre + '" value="' + esc(valor == null ? '' : valor) +
      '" aria-describedby="' + id + '-err" ' + (extra || '') + '>', id, ayuda);
  }

  /** <select>. `opciones`: [{ valor, texto }] o lista de textos. */
  function campoSelect(nombre, etiqueta, opciones, seleccionado, extra, ayuda) {
    const id = 'f-' + nombre + '-' + (++contador);
    const ops = opciones.map(function (o) {
      const val = typeof o === 'object' ? o.valor : o;
      const txt = typeof o === 'object' ? o.texto : o;
      return '<option value="' + esc(val) + '"' + (String(val) === String(seleccionado) ? ' selected' : '') + '>' + esc(txt) + '</option>';
    }).join('');
    return envolver(nombre, etiqueta, '<select id="' + id + '" name="' + nombre + '" aria-describedby="' + id + '-err" ' + (extra || '') + '>' + ops + '</select>', id, ayuda);
  }

  function campoArea(nombre, etiqueta, valor, extra, ayuda) {
    const id = 'f-' + nombre + '-' + (++contador);
    return envolver(nombre, etiqueta, '<textarea id="' + id + '" name="' + nombre + '" rows="3" aria-describedby="' + id + '-err" ' + (extra || '') + '>' +
      esc(valor || '') + '</textarea>', id, ayuda);
  }

  /** Crea un <form class="formulario" novalidate> con el HTML dado (para usarlo dentro de un modal). */
  function formulario(html) {
    const f = document.createElement('form');
    f.className = 'formulario';
    f.noValidate = true;
    f.innerHTML = html;
    return f;
  }

  /** Valores del formulario como objeto { nombre: valor } (casillas → true/false). */
  function leer(form) {
    const datos = {};
    Array.from(form.elements).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') datos[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) datos[el.name] = el.value; }
      else datos[el.name] = el.value;
    });
    return datos;
  }

  /** Pinta errores por campo ({ campo: 'mensaje' }) y enfoca el primero. Con {} los limpia. */
  function mostrarErrores(form, errores) {
    form.querySelectorAll('[aria-invalid]').forEach(function (i) { i.removeAttribute('aria-invalid'); });
    form.querySelectorAll('.campo-error').forEach(function (p) { p.textContent = ''; p.hidden = true; });
    let primero = null;
    Object.keys(errores || {}).forEach(function (nombre) {
      const input = form.elements[nombre];
      const p = form.querySelector('[data-error="' + nombre + '"]');
      if (input && input.setAttribute) { input.setAttribute('aria-invalid', 'true'); primero = primero || input; }
      if (p) { p.textContent = errores[nombre]; p.hidden = false; }
    });
    if (primero && primero.focus) primero.focus();
    return Object.keys(errores || {}).length > 0;
  }

  /** Filtros en forma de pastillas (enlaces). items: [{ valor, texto }]; `ruta` y `param` arman el hash. */
  function pastillas(ruta, param, items, activo, otros) {
    return '<div class="filtros" role="group">' + items.map(function (it) {
      const params = Object.assign({}, otros || {});
      if (it.valor) params[param] = it.valor;
      const q = Object.keys(params).filter(function (k) { return params[k]; })
        .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
      return '<a class="filtro" href="#/' + ruta + (q ? '?' + q : '') + '" aria-current="' + (String(it.valor || '') === String(activo || '')) + '">' + it.texto + '</a>';
    }).join('') + '</div>';
  }

  /** Nombre de un usuario por id (o "—"). */
  function nombreDe(usuarioId) {
    const u = Gym.db.usuarios.porId(usuarioId);
    return u ? u.nombre : '—';
  }

  return {
    esc: esc, ESTADOS: ESTADOS, insignia: insignia, cabecera: cabecera, vacio: vacio, kpi: kpi,
    duracionTexto: duracionTexto, campo: campo, campoSelect: campoSelect, campoArea: campoArea,
    formulario: formulario, leer: leer, mostrarErrores: mostrarErrores, pastillas: pastillas, nombreDe: nombreDe
  };
})();
