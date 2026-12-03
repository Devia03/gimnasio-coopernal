/**
 * js/ui/graficos.js  ·  Gym.ui.graficos
 * -------------------------------------------------------------------------
 * Gráficos interactivos sin librerías (HTML + CSS), para el panel administrativo.
 *
 *   Gym.ui.graficos.columnas(contenedor, datos, op)   → barras verticales (series en el tiempo)
 *   Gym.ui.graficos.barras(contenedor, datos, op)     → barras horizontales (comparar categorías)
 *   Gym.ui.graficos.segmentos(contenedor, datos, op)  → barra apilada 100 % (reparto de estados)
 *
 *   datos: [{ etiqueta, valor, detalle? }]     (segmentos: además { clase } para el color de estado)
 *   op:    { titulo, formato(valor) → texto, color: 'calido' | 'frio' }
 *
 * Reglas aplicadas (guía de visualización):
 *   · Una sola serie por gráfico → un solo color, sin leyenda (el título la nombra).
 *   · Marcas delgadas con esquinas de 4 px en el extremo de datos y 2 px de separación.
 *   · Rejilla tenue, sin doble eje.
 *   · Capa de interacción: al pasar el mouse o enfocar con teclado (Tab) cada barra
 *     muestra un tooltip; la zona sensible es toda la columna, no solo la barra.
 *   · Accesible sin color ni mouse: cada barra tiene aria-label y debajo hay una
 *     tabla equivalente («Ver como tabla»).
 *   · Los colores de estado (éxito/aviso/peligro) solo se usan para estados y
 *     siempre van con su texto.
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};
Gym.ui = Gym.ui || {};

Gym.ui.graficos = (function () {
  'use strict';

  const esc = Gym.utils.escaparHTML;

  /** Tabla equivalente (accesibilidad y lectura exacta de valores). */
  function tabla(datos, op) {
    return '<details class="grafico-tabla"><summary>Ver como tabla</summary><table class="tabla"><thead><tr>' +
      '<th scope="col">' + esc(op.columna || 'Periodo') + '</th><th scope="col" class="num">' + esc(op.medida || 'Valor') + '</th></tr></thead><tbody>' +
      datos.map(function (d) { return '<tr><td>' + esc(d.etiqueta) + '</td><td class="num">' + esc(op.formato(d.valor)) + '</td></tr>'; }).join('') +
      '</tbody></table></details>';
  }

  /** Valor "redondo" para el tope del eje (1, 2, 2.5, 5 × 10^n). */
  function tope(max) {
    if (max <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(max)));
    const pasos = [1, 2, 2.5, 5, 10];
    for (let i = 0; i < pasos.length; i++) if (pasos[i] * p >= max) return pasos[i] * p;
    return 10 * p;
  }

  /** Conecta el tooltip compartido a los elementos [data-tip] de un gráfico. */
  function conectarTooltip(raiz) {
    const tip = raiz.querySelector('.grafico-tooltip');
    function mostrar(el) {
      tip.innerHTML = el.getAttribute('data-tip');
      tip.hidden = false;
      const r = raiz.getBoundingClientRect();
      const e = el.getBoundingClientRect();
      // Centrado sobre la marca y dentro de los bordes del gráfico
      let x = e.left - r.left + e.width / 2 - tip.offsetWidth / 2;
      x = Math.max(0, Math.min(x, r.width - tip.offsetWidth));
      tip.style.left = x + 'px';
      tip.style.top = Math.max(0, e.top - r.top - tip.offsetHeight - 8) + 'px';
      raiz.querySelectorAll('.activo').forEach(function (a) { a.classList.remove('activo'); });
      el.classList.add('activo');
    }
    function ocultar() {
      tip.hidden = true;
      raiz.querySelectorAll('.activo').forEach(function (a) { a.classList.remove('activo'); });
    }
    raiz.querySelectorAll('[data-tip]').forEach(function (el) {
      el.addEventListener('mouseenter', function () { mostrar(el); });
      el.addEventListener('focus', function () { mostrar(el); });
      el.addEventListener('mouseleave', ocultar);
      el.addEventListener('blur', ocultar);
    });
  }

  function textoTip(d, op) {
    return '<b>' + esc(d.etiqueta) + '</b><span>' + esc(op.formato(d.valor)) + '</span>' + (d.detalle ? '<small>' + esc(d.detalle) + '</small>' : '');
  }

  /* ---------------------------------------------------------------------
     Columnas verticales (tiempo en el eje X)
     --------------------------------------------------------------------- */
  function columnas(c, datos, op) {
    op = Object.assign({ formato: String, color: 'calido' }, op);
    const bruto = Math.max.apply(null, datos.map(function (d) { return d.valor; }).concat([0]));
    // Conteos (op.enteros): tope par para que la línea media también sea un número entero
    const max = op.enteros ? Math.max(2, Math.ceil(bruto / 2) * 2) : tope(bruto);
    const lineas = [1, 0.5, 0].map(function (f) {
      return '<div class="grafico-linea" style="bottom:' + (f * 100) + '%"><span>' + esc(op.formatoEje ? op.formatoEje(max * f) : op.formato(max * f)) + '</span></div>';
    }).join('');

    c.innerHTML =
      '<div class="grafico grafico-columnas color-' + op.color + '">' +
        '<div class="grafico-area">' + lineas +
          '<div class="grafico-marcas" style="grid-template-columns:repeat(' + datos.length + ',1fr)">' +
          datos.map(function (d) {
            const alto = max ? (d.valor / max) * 100 : 0;
            return '<div class="grafico-col" tabindex="0" role="img" aria-label="' + esc(d.etiqueta + ': ' + op.formato(d.valor)) + '" data-tip="' + esc(textoTip(d, op)) + '">' +
              '<span class="grafico-barra' + (d.valor === 0 ? ' cero' : '') + '" style="height:' + alto + '%"></span></div>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="grafico-ejex" style="grid-template-columns:repeat(' + datos.length + ',1fr)">' +
          datos.map(function (d) { return '<span>' + esc(d.corta || d.etiqueta) + '</span>'; }).join('') + '</div>' +
        '<div class="grafico-tooltip" role="status" hidden></div>' +
      '</div>' + tabla(datos, op);
    conectarTooltip(c.querySelector('.grafico'));
  }

  /* ---------------------------------------------------------------------
     Barras horizontales (categorías), ordenadas de mayor a menor
     --------------------------------------------------------------------- */
  function barras(c, datos, op) {
    op = Object.assign({ formato: String, color: 'frio', columna: 'Categoría' }, op);
    const orden = datos.slice().sort(function (a, b) { return b.valor - a.valor; });
    const max = Math.max.apply(null, orden.map(function (d) { return d.valor; }).concat([1]));
    c.innerHTML =
      '<div class="grafico grafico-barras color-' + op.color + '">' +
        orden.map(function (d) {
          return '<div class="grafico-fila" tabindex="0" role="img" aria-label="' + esc(d.etiqueta + ': ' + op.formato(d.valor)) + '" data-tip="' + esc(textoTip(d, op)) + '">' +
            '<span class="grafico-fila-etiqueta">' + esc(d.etiqueta) + '</span>' +
            '<span class="grafico-fila-pista"><span class="grafico-barra" style="width:' + (d.valor / max) * 100 + '%"></span></span>' +
            '<span class="grafico-fila-valor">' + esc(op.formato(d.valor)) + '</span></div>';
        }).join('') +
        '<div class="grafico-tooltip" role="status" hidden></div>' +
      '</div>' + tabla(orden, op);
    conectarTooltip(c.querySelector('.grafico'));
  }

  /* ---------------------------------------------------------------------
     Barra segmentada 100 % (reparto de estados) con leyenda y etiquetas
     --------------------------------------------------------------------- */
  function segmentos(c, datos, op) {
    op = Object.assign({ formato: String, columna: 'Estado', medida: 'Cantidad' }, op);
    const total = datos.reduce(function (s, d) { return s + d.valor; }, 0) || 1;
    const pct = function (v) { return Math.round((v / total) * 100) + ' %'; };
    c.innerHTML =
      '<div class="grafico grafico-segmentos">' +
        '<div class="segmentos">' + datos.filter(function (d) { return d.valor > 0; }).map(function (d) {
          return '<span class="segmento ' + d.clase + '" style="flex-grow:' + d.valor + '" tabindex="0" role="img" aria-label="' +
            esc(d.etiqueta + ': ' + op.formato(d.valor) + ' (' + pct(d.valor) + ')') + '" data-tip="' +
            esc(textoTip({ etiqueta: d.etiqueta, valor: d.valor, detalle: pct(d.valor) + ' del total' }, op)) + '"></span>';
        }).join('') + '</div>' +
        '<ul class="leyenda">' + datos.map(function (d) {
          return '<li><span class="leyenda-muestra ' + d.clase + '"></span>' + esc(d.etiqueta) + ' <b>' + esc(op.formato(d.valor)) + '</b></li>';
        }).join('') + '</ul>' +
        '<div class="grafico-tooltip" role="status" hidden></div>' +
      '</div>';
    conectarTooltip(c.querySelector('.grafico'));
  }

  return { columnas: columnas, barras: barras, segmentos: segmentos };
})();
