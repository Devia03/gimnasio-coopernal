/**
 * js/modules/portal-cliente.js
 * -------------------------------------------------------------------------
 * Portal del cliente (Fase 3). Registra estas vistas en Gym.router:
 *
 *   #/mi-membresia    Panel: membresía actual, vencimiento, renovar/cancelar,
 *                     notificaciones, próximas clases y actividad reciente
 *   #/planes          Planes con precio, duración, beneficios y condiciones;
 *                     compra / renovación con pago simulado
 *   #/clases          Clases y horarios; inscripción y cancelación con cupos
 *   #/mis-pagos       Pagos y recibos (con recibo imprimible)
 *   #/notificaciones  Bandeja de notificaciones
 *   #/actividad       Historial de actividades
 *   #/perfil          Perfil editable y cambio de contraseña
 *   #/proteinas       Listado de proteínas (consulta de productos)
 *
 * El cliente solo ve SUS datos: todas las consultas filtran por el usuario
 * de la sesión. Planes, clases y proteínas también los ve el personal, pero
 * sin botones de compra ni de inscripción (su gestión llega en la Fase 4).
 *
 * Seguridad de la interfaz: todo dato que viene de localStorage se pinta
 * con esc() (escapa HTML) para evitar inyección de código.
 * -------------------------------------------------------------------------
 */
(function () {
  'use strict';

  const U = Gym.utils;
  const DB = Gym.db;
  const ic = Gym.ui.icono;
  const esc = U.escaparHTML;
  const can = function (p) { return Gym.permissions.can(p); };

  /* =======================================================================
     AYUDANTES COMUNES
     ======================================================================= */

  function sesion() { return Gym.auth.sesion(); }
  function yo() { return Gym.auth.usuarioActual(); }
  function esCliente() { const s = sesion(); return !!s && s.rolId === 'cliente'; }

  // Piezas de interfaz compartidas (js/ui/vista.js)
  const V = Gym.ui.v;
  const insignia = V.insignia, cabecera = V.cabecera, vacio = V.vacio, kpi = V.kpi;
  const duracionTexto = V.duracionTexto, mostrarErrores = V.mostrarErrores, campo = V.campo;

  /** Pago asociado a una membresía (el original, no el reembolso). */
  function pagoDe(m) {
    return m && DB.pagos.primero(function (p) { return p.membresiaId === m.id && p.estado !== 'reembolso'; });
  }

  /** Concepto de un pago (los de la Fase 2 no lo traen guardado). */
  function conceptoDe(p) {
    if (p.concepto) return p.concepto;
    const m = DB.membresias.porId(p.membresiaId);
    return m ? 'Plan ' + m.tipo : 'Pago';
  }

  /** Avisa al shell que cambió algo que afecta la cabecera (contador de notificaciones, nombre). */
  function avisarShell() { if (Gym.shell) Gym.shell.actualizar(); }

  /* =======================================================================
     1. MI MEMBRESÍA (panel del cliente)
     ======================================================================= */

  function vistaMiMembresia(c) {
    const u = yo();
    const m = DB.membresias.actualDe(u.id);
    const estado = DB.membresias.estadoDe(m);
    const prog = DB.membresias.programadaDe(u.id);
    const hoy = U.hoyISO();
    const activa = Gym.membresias.ESTADOS_ACTIVOS.indexOf(estado) > -1;

    // ---- Aviso principal según el estado ----
    let aviso = '';
    if (estado === 'sin_membresia') {
      aviso = '<div class="alerta alerta-info">' + ic('info') + '<div><strong>Aún no tienes membresía.</strong> Elige un plan para empezar a entrenar. ' +
        '<a href="#/planes">Ver planes</a></div></div>';
    } else if (estado === 'vencida' && !prog) {
      aviso = '<div class="alerta alerta-error">' + ic('alerta') + '<div><strong>Tu membresía venció el ' + U.formatoFecha(m.fechaFin) +
        '.</strong> No puedes ingresar al gimnasio hasta que compres un plan. <a href="#/planes">Comprar plan</a></div></div>';
    } else if (estado === 'cancelada' && !prog) {
      aviso = '<div class="alerta alerta-error">' + ic('alerta') + '<div><strong>Cancelaste tu membresía.</strong> Cuando quieras volver, compra un plan nuevo. ' +
        '<a href="#/planes">Ver planes</a></div></div>';
    } else if (estado === 'por_vencer' && !prog) {
      const d = U.diasEntre(hoy, m.fechaFin);
      aviso = '<div class="alerta alerta-aviso">' + ic('reloj') + '<div><strong>Tu membresía vence ' + (d === 0 ? 'hoy' : 'en ' + d + ' día(s)') +
        '.</strong> Renueva ahora y los días nuevos empiezan cuando termine el plan actual. <a href="#/planes">Renovar</a></div></div>';
    }

    // ---- Tarjeta de la membresía actual ----
    let tarjeta;
    if (!m) {
      tarjeta = '<section class="tarjeta panel membresia-tarjeta"><h2>Mi membresía</h2>' +
        vacio('tarjeta', 'No tienes una membresía registrada.', '<a class="btn btn-primario" href="#/planes">Ver planes</a>') + '</section>';
    } else {
      const plan = Gym.membresias.planDe(m);
      const total = Math.max(1, U.diasEntre(m.fechaInicio, m.fechaFin));
      const restantes = Math.max(0, U.diasEntre(hoy, m.fechaFin));
      const pct = activa ? Math.round(Math.min(100, (U.diasEntre(m.fechaInicio, hoy) / total) * 100)) : 100;
      const pago = pagoDe(m);
      const fin = m.cancelada ? m.fechaCancelacion : m.fechaFin;

      const acciones = [];
      if (activa && !prog && can('membresia.comprar.propia')) acciones.push('<a class="btn btn-primario" href="#/planes">' + ic('refrescar') + 'Renovar o cambiar plan</a>');
      if (!activa && !prog && can('membresia.comprar.propia')) acciones.push('<a class="btn btn-primario" href="#/planes">' + ic('etiqueta') + 'Comprar plan</a>');
      if (pago) acciones.push('<button type="button" class="btn btn-secundario" data-recibo="' + esc(pago.id) + '">' + ic('recibo') + 'Ver recibo</button>');
      if (activa && plan && plan.cancelable !== false && can('membresia.cancelar.propia'))
        acciones.push('<button type="button" class="btn btn-enlace btn-enlace-peligro" data-cancelar="' + esc(m.id) + '">Cancelar membresía</button>');

      tarjeta =
        '<section class="tarjeta panel membresia-tarjeta" aria-labelledby="t-mem">' +
          '<div class="membresia-encabezado">' +
            '<div><p class="texto-suave">Plan actual</p><h2 id="t-mem" class="membresia-plan">' + esc(m.tipo) + '</h2></div>' +
            insignia(estado) +
          '</div>' +
          (activa
            ? '<div class="membresia-dias"><span class="numero-grande">' + restantes + '</span><span>' + (restantes === 1 ? 'día restante' : 'días restantes') + '</span></div>'
            : '') +
          '<div class="barra-progreso' + (estado === 'por_vencer' ? ' barra-aviso' : !activa ? ' barra-peligro' : '') + '" role="progressbar" aria-label="Tiempo consumido de la membresía" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
            '<span style="width:' + pct + '%"></span></div>' +
          '<dl class="datos-lista">' +
            '<div><dt>Inicio</dt><dd>' + U.formatoFecha(m.fechaInicio) + '</dd></div>' +
            '<div><dt>' + (m.cancelada ? 'Cancelada el' : 'Vencimiento') + '</dt><dd>' + U.formatoFecha(fin) + '</dd></div>' +
            '<div><dt>Valor</dt><dd>' + U.formatoCOP(m.precio) + '</dd></div>' +
            (pago ? '<div><dt>Recibo</dt><dd>' + esc(pago.numeroRecibo) + '</dd></div>' : '') +
          '</dl>' +
          (plan && plan.beneficios ? '<ul class="lista-check">' + plan.beneficios.map(function (b) { return '<li>' + ic('check', 16) + esc(b) + '</li>'; }).join('') + '</ul>' : '') +
          '<div class="fila-acciones">' + acciones.join('') + '</div>' +
        '</section>';
    }

    // ---- Renovación programada ----
    let programada = '';
    if (prog) {
      programada =
        '<section class="tarjeta panel panel-destacado" aria-labelledby="t-prog">' +
          '<div class="membresia-encabezado"><h2 id="t-prog">Renovación programada</h2>' + insignia('programada') + '</div>' +
          '<p>Plan <strong>' + esc(prog.tipo) + '</strong> del ' + U.formatoFecha(prog.fechaInicio) + ' al ' + U.formatoFecha(prog.fechaFin) + '.</p>' +
          '<p class="texto-suave">Empieza automáticamente cuando termina tu plan actual. Si la cancelas antes, se reembolsa completa.</p>' +
          '<div class="fila-acciones">' +
            (pagoDe(prog) ? '<button type="button" class="btn btn-secundario" data-recibo="' + esc(pagoDe(prog).id) + '">' + ic('recibo') + 'Ver recibo</button>' : '') +
            (can('membresia.cancelar.propia') ? '<button type="button" class="btn btn-enlace btn-enlace-peligro" data-cancelar="' + esc(prog.id) + '">Cancelar renovación</button>' : '') +
          '</div>' +
        '</section>';
    }

    // ---- Indicadores rápidos ----
    const misClases = DB.inscripciones.porUsuario(u.id);
    const pagos = DB.pagos.porUsuario(u.id).filter(function (p) { return p.estado !== 'reembolso'; });
    const mes = hoy.slice(0, 7);
    const ingresosMes = DB.accesos.porUsuario(u.id).filter(function (a) { return a.resultado === 'permitido' && a.fecha.slice(0, 7) === mes; }).length;
    const kpis =
      '<div class="kpis">' +
        kpi('calendario', 'Clases inscritas', misClases.length, '<a href="#/clases">Ver horarios</a>') +
        kpi('actividad', 'Ingresos este mes', ingresosMes, 'Registrados en recepción') +
        kpi('recibo', 'Último pago', pagos[0] ? U.formatoCOP(pagos[0].monto) : '—', pagos[0] ? U.formatoFecha(pagos[0].fechaPago) : 'Sin pagos') +
        kpi('campana', 'Sin leer', Gym.actividad.noLeidas(u.id), '<a href="#/notificaciones">Notificaciones</a>') +
      '</div>';

    // ---- Próximas clases ----
    const proximas = misClases.map(function (i) {
      const cl = DB.clases.porId(i.claseId);
      return cl ? { clase: cl, ses: Gym.clases.proximaSesion(cl.id) } : null;
    }).filter(function (x) { return x && x.ses; })
      .sort(function (a, b) { return (a.ses.fecha + a.ses.horaInicio) < (b.ses.fecha + b.ses.horaInicio) ? -1 : 1; });
    const bloqueClases =
      '<section class="tarjeta panel" aria-labelledby="t-cls"><div class="panel-titulo"><h2 id="t-cls">Mis próximas clases</h2><a href="#/clases">Ver todas</a></div>' +
      (proximas.length
        ? '<ul class="lista-simple">' + proximas.map(function (x) {
            return '<li><span class="fecha-chip"><b>' + x.ses.dia.slice(0, 3) + '</b>' + x.ses.fecha.slice(8) + '</span>' +
              '<div><strong>' + esc(x.clase.nombre) + '</strong><p class="texto-suave">' + x.ses.horaInicio + ' – ' + x.ses.horaFin + '</p></div></li>';
          }).join('') + '</ul>'
        : vacio('calendario', 'No estás inscrito(a) en ninguna clase.', activa ? '<a class="btn btn-secundario" href="#/clases">Inscribirme</a>' : '')) +
      '</section>';

    // ---- Notificaciones recientes ----
    const notifs = DB.notificaciones.porUsuario(u.id).slice(0, 4);
    const bloqueNotif =
      '<section class="tarjeta panel" aria-labelledby="t-ntf"><div class="panel-titulo"><h2 id="t-ntf">Notificaciones</h2><a href="#/notificaciones">Ver todas</a></div>' +
      (notifs.length ? '<ul class="lista-notificaciones compacta">' + notifs.map(itemNotificacion).join('') + '</ul>' : vacio('campana', 'No tienes notificaciones.')) +
      '</section>';

    // ---- Actividad reciente ----
    const hist = Gym.actividad.historial(u.id).slice(0, 5);
    const bloqueAct =
      '<section class="tarjeta panel" aria-labelledby="t-act"><div class="panel-titulo"><h2 id="t-act">Actividad reciente</h2><a href="#/actividad">Ver historial</a></div>' +
      (hist.length ? '<ol class="linea-tiempo">' + hist.map(itemActividad).join('') + '</ol>' : vacio('actividad', 'Aún no hay actividad.')) +
      '</section>';

    c.innerHTML =
      cabecera('Hola, ' + u.nombre.split(' ')[0], 'Hoy es ' + U.diaSemana(hoy).toLowerCase() + ', ' + U.formatoFecha(hoy) + '.') +
      aviso +
      '<div class="rejilla-panel">' +
        '<div class="columna">' + tarjeta + programada + bloqueClases + '</div>' +
        '<div class="columna">' + kpis + bloqueNotif + bloqueAct + '</div>' +
      '</div>';

    conectarRecibos(c);
    conectarCancelaciones(c);
  }

  /* ---- Cancelación (desde el panel) ---- */
  function conectarCancelaciones(c) {
    c.querySelectorAll('[data-cancelar]').forEach(function (b) {
      b.addEventListener('click', function () { abrirCancelacion(b.getAttribute('data-cancelar')); });
    });
  }

  function abrirCancelacion(membresiaId) {
    const u = yo();
    const ev = Gym.membresias.evaluarCancelacion(u.id, membresiaId);
    if (!ev.ok) { Gym.ui.toast(ev.error, 'error'); return; }
    const m = DB.membresias.porId(membresiaId);

    const cont = document.createElement('div');
    cont.className = 'formulario';
    cont.innerHTML =
      '<p>Vas a cancelar el plan <strong>' + esc(m.tipo) + '</strong> (' + U.formatoFecha(m.fechaInicio) + ' – ' + U.formatoFecha(m.fechaFin) + ').</p>' +
      '<dl class="resumen">' +
        '<div><dt>Reembolso</dt><dd>' + (ev.reembolso > 0 ? U.formatoCOP(ev.reembolso) : 'Sin reembolso') + '</dd></div>' +
        '<div><dt>Acceso</dt><dd>' + (ev.inmediata ? 'Termina hoy' : 'Tu plan actual sigue igual') + '</dd></div>' +
      '</dl>' +
      '<p class="alerta ' + (ev.reembolso > 0 ? 'alerta-info' : 'alerta-aviso') + '">' + esc(ev.motivoReembolso) + '</p>' +
      (ev.inmediata ? '<p class="texto-suave">Si no te queda otra membresía activa, también se liberan tus cupos en clases.</p>' : '') +
      '<div class="campo"><label for="f-motivo">Motivo <span class="opcional">(opcional)</span></label>' +
        '<select id="f-motivo"><option value="">Prefiero no decirlo</option><option>Cambio de ciudad</option><option>Motivos económicos</option>' +
        '<option>Salud</option><option>No tengo tiempo</option><option>Otro</option></select></div>';

    Gym.ui.modal.abrir({
      titulo: 'Cancelar membresía',
      contenido: cont,
      acciones: [
        { texto: 'Volver', clase: 'btn-secundario' },
        { texto: 'Sí, cancelar', clase: 'btn-peligro', alPulsar: function () {
            const r = Gym.membresias.cancelar(u.id, membresiaId, cont.querySelector('#f-motivo').value);
            if (!r.ok) { Gym.ui.toast(r.error, 'error'); return; }
            Gym.ui.toast('Membresía cancelada' + (r.reembolso > 0 ? '. Reembolso de ' + U.formatoCOP(r.reembolso) + ' en proceso.' : '.'), 'exito', 6000);
            avisarShell();
            Gym.router.refrescar();
          } }
      ]
    });
  }

  /* =======================================================================
     2. PLANES Y COMPRA / RENOVACIÓN
     ======================================================================= */

  function vistaPlanes(c) {
    const cliente = esCliente();
    const u = yo();
    const planes = DB.planes.todos().slice().sort(function (a, b) { return a.duracionDias - b.duracionDias; });
    const m = cliente ? DB.membresias.actualDe(u.id) : null;
    const estado = DB.membresias.estadoDe(m);
    const activa = Gym.membresias.ESTADOS_ACTIVOS.indexOf(estado) > -1;
    const prog = cliente ? DB.membresias.programadaDe(u.id) : null;
    const puedeComprar = cliente && can('membresia.comprar.propia');

    let nota = '';
    if (prog) nota = '<div class="alerta alerta-info">' + ic('info') + '<div>Ya tienes una renovación programada (' + esc(prog.tipo) + ' desde el ' +
      U.formatoFecha(prog.fechaInicio) + '). Para cambiarla, cancélala primero en <a href="#/mi-membresia">Mi membresía</a>.</div></div>';
    else if (activa) nota = '<div class="alerta alerta-info">' + ic('info') + '<div>Tienes el plan <strong>' + esc(m.tipo) + '</strong> hasta el ' +
      U.formatoFecha(m.fechaFin) + '. Si compras ahora, el plan nuevo empieza el ' + U.formatoFecha(U.sumarDias(m.fechaFin, 1)) + ' y no pierdes días.</div></div>';
    else if (!cliente) nota = '<div class="alerta alerta-info">' + ic('info') + '<div>Vista de consulta. La venta de planes en recepción se construye en la Fase 4.</div></div>';

    c.innerHTML =
      cabecera('Planes de membresía', 'Precios en pesos colombianos, IVA incluido.') + nota +
      '<div class="rejilla-planes">' + planes.map(function (p) {
        const esActual = activa && m.planId === p.id;
        const porMes = p.duracionDias >= 60 ? '<p class="plan-por-mes">≈ ' + U.formatoCOP(Math.round(p.precio / (p.duracionDias / 30))) + ' / mes</p>' : '';
        let boton = '';
        if (puedeComprar) {
          boton = '<button type="button" class="btn ' + (p.destacado ? 'btn-primario' : 'btn-secundario') + ' btn-bloque" data-comprar="' + esc(p.id) + '"' +
            (prog ? ' disabled' : '') + '>' + (activa ? 'Renovar con este plan' : 'Comprar') + '</button>';
        }
        return '<article class="tarjeta plan' + (p.destacado ? ' plan-destacado' : '') + '" aria-labelledby="pl-' + esc(p.id) + '">' +
          (p.destacado ? '<span class="plan-cinta">Más elegido</span>' : '') +
          (esActual ? '<span class="plan-cinta plan-cinta-actual">Tu plan actual</span>' : '') +
          '<h2 id="pl-' + esc(p.id) + '">' + esc(p.nombre) + '</h2>' +
          '<p class="plan-precio">' + U.formatoCOP(p.precio) + '</p>' +
          '<p class="plan-duracion">' + ic('reloj', 15) + duracionTexto(p.duracionDias) + '</p>' + porMes +
          '<p class="texto-suave">' + esc(p.descripcion) + '</p>' +
          '<ul class="lista-check">' + (p.beneficios || []).map(function (b) { return '<li>' + ic('check', 16) + esc(b) + '</li>'; }).join('') + '</ul>' +
          '<details class="plan-condiciones"><summary>Condiciones</summary><ul>' +
            (p.condiciones || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' +
          boton +
        '</article>';
      }).join('') + '</div>';

    c.querySelectorAll('[data-comprar]').forEach(function (b) {
      b.addEventListener('click', function () { abrirCompra(b.getAttribute('data-comprar')); });
    });
  }

  /** Ventana de pago simulado: resumen, método de pago y aceptación de condiciones. */
  function abrirCompra(planId) {
    const u = yo();
    const cot = Gym.membresias.cotizar(u.id, planId);
    if (!cot.ok) { Gym.ui.toast(cot.error, 'error'); return; }
    const metodos = DB.config().metodosPagoEnLinea || ['Tarjeta débito/crédito', 'PSE', 'Nequi'];

    const form = document.createElement('form');
    form.className = 'formulario';
    form.noValidate = true;
    form.innerHTML =
      '<dl class="resumen">' +
        '<div><dt>Operación</dt><dd>' + (cot.tipo === 'renovacion' ? 'Renovación' : 'Compra') + '</dd></div>' +
        '<div><dt>Plan</dt><dd>' + esc(cot.plan.nombre) + ' · ' + duracionTexto(cot.plan.duracionDias) + '</dd></div>' +
        '<div><dt>Vigencia</dt><dd>' + U.formatoFecha(cot.fechaInicio) + ' – ' + U.formatoFecha(cot.fechaFin) + '</dd></div>' +
        '<div class="resumen-total"><dt>Total a pagar</dt><dd>' + U.formatoCOP(cot.plan.precio) + '</dd></div>' +
      '</dl>' +
      '<fieldset class="campo opciones-pago"><legend>Método de pago</legend>' +
        metodos.map(function (mt, i) {
          return '<label class="opcion"><input type="radio" name="metodo" value="' + esc(mt) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(mt) + '</span></label>';
        }).join('') +
      '</fieldset>' +
      '<label class="casilla"><input type="checkbox" name="acepto"><span>Leí y acepto las condiciones del plan ' + esc(cot.plan.nombre) + '.</span></label>' +
      '<p class="campo-error" data-error="acepto" hidden></p>' +
      '<p class="nota-simulada">' + ic('info', 16) + 'Pago simulado: no se pide ni se cobra ningún dato real.</p>';

    Gym.ui.modal.abrir({
      titulo: cot.tipo === 'renovacion' ? 'Renovar membresía' : 'Comprar membresía',
      contenido: form,
      acciones: [
        { texto: 'Cancelar', clase: 'btn-secundario' },
        { texto: 'Pagar ' + U.formatoCOP(cot.plan.precio), clase: 'btn-primario', alPulsar: function (dlg, boton) {
            if (!form.elements.acepto.checked) {
              mostrarErrores(form, { acepto: 'Debes aceptar las condiciones para continuar.' });
              return false;
            }
            // Simula la espera de la pasarela de pagos
            boton.classList.add('cargando');
            boton.disabled = true;
            return new Promise(function (listo) {
              setTimeout(function () {
                const r = Gym.membresias.comprar(u.id, planId, form.elements.metodo.value);
                if (!r.ok) { Gym.ui.toast(r.error, 'error'); listo(true); return; }
                listo(true);                                  // cierra la ventana de pago…
                avisarShell();
                setTimeout(function () { compraExitosa(r); }, 0); // …y luego abre la de éxito
              }, 1200);
            });
          } }
      ]
    });
  }

  function compraExitosa(r) {
    const cont = document.createElement('div');
    cont.className = 'exito-compra';
    cont.innerHTML =
      '<div class="exito-icono">' + ic('check', 32) + '</div>' +
      '<p><strong>' + (r.tipo === 'renovacion' ? '¡Renovación confirmada!' : '¡Tu membresía está activa!') + '</strong></p>' +
      '<p class="texto-suave">Plan ' + esc(r.membresia.tipo) + ' del ' + U.formatoFecha(r.membresia.fechaInicio) + ' al ' + U.formatoFecha(r.membresia.fechaFin) +
      '. Recibo ' + esc(r.pago.numeroRecibo) + '.</p>';
    Gym.ui.modal.abrir({
      titulo: 'Pago aprobado',
      contenido: cont,
      acciones: [
        { texto: 'Ver recibo', clase: 'btn-secundario', alPulsar: function () { setTimeout(function () { abrirRecibo(r.pago.id); }, 0); } },
        { texto: 'Ir a mi membresía', clase: 'btn-primario', alPulsar: function () { Gym.router.ir('mi-membresia'); } }
      ],
      alCerrar: function () { if (Gym.router.actual() !== 'mi-membresia') Gym.router.refrescar(); }
    });
  }

  /* =======================================================================
     3. CLASES Y HORARIOS
     ======================================================================= */

  function vistaClases(c) {
    const cliente = esCliente();
    const u = yo();
    const clases = DB.clases.todos();
    const permiso = cliente ? Gym.membresias.permiteClases(u.id) : { ok: true };
    const puedeInscribir = cliente && can('inscripciones.crear.propia');

    // ---- Horario semanal (lunes a sábado; domingo si hubiera clases) ----
    const dias = U.DIAS_SEMANA.filter(function (d, i) { return i < 6 || DB.horarios.buscar(function (h) { return h.dia === d; }).length; });
    const semana = '<section class="tarjeta panel" aria-labelledby="t-sem"><h2 id="t-sem">Horario semanal</h2>' +
      '<div class="semana">' + dias.map(function (d) {
        const ses = DB.horarios.buscar(function (h) { return h.dia === d; }).sort(function (a, b) { return a.horaInicio < b.horaInicio ? -1 : 1; });
        return '<div class="semana-dia' + (U.diaSemana(U.hoyISO()) === d ? ' es-hoy' : '') + '"><h3>' + d + '</h3>' +
          (ses.length ? ses.map(function (h) {
            const cl = DB.clases.porId(h.claseId);
            const mia = cliente && cl && Gym.clases.inscripcionDe(u.id, cl.id);
            return '<div class="sesion' + (mia ? ' sesion-mia' : '') + '"><b>' + h.horaInicio + '</b> ' + esc(cl ? cl.nombre : '—') + (mia ? '<span class="solo-lectores"> (inscrito)</span>' : '') + '</div>';
          }).join('') : '<p class="texto-suave">Sin clases</p>') + '</div>';
      }).join('') + '</div></section>';

    // ---- Tarjetas de clases ----
    const tarjetas = '<div class="rejilla-clases">' + clases.map(function (cl) {
      const ocupados = Gym.clases.inscritos(cl.id);
      const libres = Gym.clases.cuposLibres(cl);
      const pct = Math.round((ocupados / cl.cupoMax) * 100);
      const ins = cliente && Gym.clases.inscripcionDe(u.id, cl.id);
      const prox = Gym.clases.proximaSesion(cl.id);
      const horarios = Gym.clases.horariosDe(cl.id);
      let boton = '';
      if (puedeInscribir) {
        if (ins) boton = '<button type="button" class="btn btn-secundario btn-bloque" data-salir="' + esc(cl.id) + '">Cancelar inscripción</button>';
        else if (libres === 0) boton = '<button type="button" class="btn btn-secundario btn-bloque" disabled>Sin cupos</button>';
        else boton = '<button type="button" class="btn btn-primario btn-bloque" data-inscribir="' + esc(cl.id) + '"' + (permiso.ok ? '' : ' disabled') + '>Inscribirme</button>';
      }
      return '<article class="tarjeta clase" aria-labelledby="cl-' + esc(cl.id) + '">' +
        '<div class="membresia-encabezado"><h2 id="cl-' + esc(cl.id) + '">' + esc(cl.nombre) + '</h2>' +
          (ins ? '<span class="insignia insignia-exito">Inscrito(a)</span>' : '') + '</div>' +
        '<ul class="lista-horarios">' + horarios.map(function (h) { return '<li>' + ic('calendario', 15) + h.dia + ' · ' + h.horaInicio + ' – ' + h.horaFin + '</li>'; }).join('') + '</ul>' +
        (prox ? '<p class="texto-suave">Próxima sesión: ' + prox.dia.toLowerCase() + ' ' + U.formatoFecha(prox.fecha) + ', ' + prox.horaInicio + '</p>' : '') +
        '<div class="cupo"><div class="cupo-texto"><span>Cupo</span><span>' + ocupados + ' / ' + cl.cupoMax + ' · ' +
          (libres ? libres + (libres === 1 ? ' libre' : ' libres') : 'lleno') + '</span></div>' +
          '<div class="barra-progreso' + (libres === 0 ? ' barra-peligro' : libres <= 2 ? ' barra-aviso' : '') + '" role="progressbar" aria-label="Cupos ocupados de ' + esc(cl.nombre) +
          '" aria-valuemin="0" aria-valuemax="' + cl.cupoMax + '" aria-valuenow="' + ocupados + '"><span style="width:' + pct + '%"></span></div></div>' +
        boton +
      '</article>';
    }).join('') + '</div>';

    let nota = '';
    if (cliente && !permiso.ok) nota = '<div class="alerta alerta-aviso">' + ic('alerta') + '<div>' + esc(permiso.error) + ' <a href="#/planes">Ver planes</a></div></div>';
    if (!cliente) nota = '<div class="alerta alerta-info">' + ic('info') + '<div>Vista de consulta. La gestión de clases y cupos llega en la Fase 4.</div></div>';

    c.innerHTML = cabecera('Clases y horarios', 'Inscríbete en las clases grupales incluidas en tu plan. Cupos limitados.') + nota + semana + tarjetas;

    c.querySelectorAll('[data-inscribir]').forEach(function (b) {
      b.addEventListener('click', function () {
        const r = Gym.clases.inscribir(u.id, b.getAttribute('data-inscribir'));
        if (!r.ok) { Gym.ui.toast(r.error, 'error'); return; }
        Gym.ui.toast('Te inscribiste en ' + r.clase.nombre + '.', 'exito');
        avisarShell();
        Gym.router.refrescar();
      });
    });
    c.querySelectorAll('[data-salir]').forEach(function (b) {
      b.addEventListener('click', function () {
        const cl = DB.clases.porId(b.getAttribute('data-salir'));
        Gym.ui.modal.confirmar({
          titulo: 'Cancelar inscripción', mensaje: '¿Quieres liberar tu cupo en ' + cl.nombre + '?',
          textoAceptar: 'Sí, liberar cupo', peligro: true
        }).then(function (si) {
          if (!si) return;
          const r = Gym.clases.cancelarInscripcion(u.id, cl.id);
          if (!r.ok) { Gym.ui.toast(r.error, 'error'); return; }
          Gym.ui.toast('Liberaste tu cupo en ' + cl.nombre + '.');
          Gym.router.refrescar();
        });
      });
    });
  }

  /* =======================================================================
     4. PAGOS Y RECIBOS
     ======================================================================= */

  function vistaPagos(c) {
    const u = yo();
    const pagos = DB.pagos.porUsuario(u.id);
    const anio = U.hoyISO().slice(0, 4);
    const delAnio = pagos.filter(function (p) { return p.fechaPago.slice(0, 4) === anio; });
    const neto = delAnio.reduce(function (s, p) { return s + p.monto; }, 0);

    const kpis = '<div class="kpis kpis-3">' +
      kpi('recibo', 'Pagado en ' + anio, U.formatoCOP(neto), 'Neto de reembolsos') +
      kpi('tarjeta', 'Pagos registrados', pagos.filter(function (p) { return p.estado !== 'reembolso'; }).length, 'Desde tu registro') +
      kpi('etiqueta', 'Último recibo', pagos[0] ? pagos[0].numeroRecibo : '—', pagos[0] ? U.formatoFecha(pagos[0].fechaPago) : 'Sin pagos') +
    '</div>';

    const tabla = pagos.length
      ? '<div class="tabla-contenedor"><table class="tabla tabla-apilable"><caption class="solo-lectores">Historial de pagos</caption>' +
          '<thead><tr><th scope="col">Recibo</th><th scope="col">Fecha</th><th scope="col">Concepto</th><th scope="col">Método</th>' +
          '<th scope="col" class="num">Monto</th><th scope="col">Estado</th><th scope="col"><span class="solo-lectores">Acciones</span></th></tr></thead><tbody>' +
          pagos.map(function (p) {
            const reemb = p.estado === 'reembolso';
            return '<tr><td data-etiqueta="Recibo"><b>' + esc(p.numeroRecibo) + '</b></td>' +
              '<td data-etiqueta="Fecha">' + U.formatoFecha(p.fechaPago) + '</td>' +
              '<td data-etiqueta="Concepto">' + esc(conceptoDe(p)) + '</td>' +
              '<td data-etiqueta="Método">' + esc(p.metodoPago) + '</td>' +
              '<td data-etiqueta="Monto" class="num' + (reemb ? ' monto-negativo' : '') + '">' + U.formatoCOP(p.monto) + '</td>' +
              '<td data-etiqueta="Estado">' + (reemb ? '<span class="insignia insignia-info">Reembolso</span>' : '<span class="insignia insignia-exito">Aprobado</span>') + '</td>' +
              '<td class="celda-accion"><button type="button" class="btn btn-secundario btn-sm" data-recibo="' + esc(p.id) + '">' + ic('recibo', 16) + 'Recibo</button></td></tr>';
          }).join('') + '</tbody></table></div>'
      : vacio('recibo', 'Aún no tienes pagos registrados.', '<a class="btn btn-primario" href="#/planes">Ver planes</a>');

    c.innerHTML = cabecera('Pagos y recibos', 'Consulta y descarga los recibos de tus pagos.') + kpis +
      '<section class="tarjeta panel" aria-labelledby="t-pag"><h2 id="t-pag">Historial</h2>' + tabla + '</section>';
    conectarRecibos(c);
  }

  function conectarRecibos(c) {
    c.querySelectorAll('[data-recibo]').forEach(function (b) {
      b.addEventListener('click', function () { abrirRecibo(b.getAttribute('data-recibo')); });
    });
  }

  /** Recibo imprimible (Imprimir → "Guardar como PDF" en el navegador). */
  function abrirRecibo(pagoId) {
    const p = DB.pagos.porId(pagoId);
    // El cliente solo abre SUS recibos; Administrador y Personal (pagos.leer) abren los de cualquier cliente.
    if (!p || (p.usuarioId !== sesion().usuarioId && !can('pagos.leer'))) { Gym.ui.toast('No se encontró el recibo.', 'error'); return; }
    const u = DB.usuarios.porId(p.usuarioId) || {};
    const m = DB.membresias.porId(p.membresiaId);
    const cfg = DB.config();
    const cont = document.createElement('div');
    cont.className = 'recibo';
    cont.innerHTML =
      '<div class="recibo-cabecera"><img src="assets/img/logo.svg" alt="" width="40" height="40">' +
        '<div><strong>' + esc(cfg.nombreGimnasio || 'Gym Coopernal') + '</strong><p class="texto-suave">NIT 900.000.000-0 (ficticio)</p></div>' +
        '<div class="recibo-numero"><span class="texto-suave">' + (p.estado === 'reembolso' ? 'Nota de reembolso' : 'Recibo de pago') + '</span><b>' + esc(p.numeroRecibo) + '</b></div></div>' +
      '<dl class="resumen">' +
        '<div><dt>Fecha</dt><dd>' + U.formatoFecha(p.fechaPago) + '</dd></div>' +
        '<div><dt>Cliente</dt><dd>' + esc(u.nombre) + '</dd></div>' +
        '<div><dt>Cédula</dt><dd>' + esc(u.cedula) + '</dd></div>' +
        '<div><dt>Concepto</dt><dd>' + esc(conceptoDe(p)) + '</dd></div>' +
        (m ? '<div><dt>Vigencia</dt><dd>' + U.formatoFecha(m.fechaInicio) + ' – ' + U.formatoFecha(m.fechaFin) + '</dd></div>' : '') +
        '<div><dt>Método</dt><dd>' + esc(p.metodoPago) + '</dd></div>' +
        '<div class="resumen-total"><dt>Total</dt><dd>' + U.formatoCOP(p.monto) + '</dd></div>' +
      '</dl>' +
      '<p class="nota-simulada">' + ic('info', 16) + 'Documento de demostración sin validez tributaria.</p>';

    Gym.ui.modal.abrir({
      titulo: 'Recibo ' + p.numeroRecibo,
      contenido: cont,
      acciones: [
        { texto: 'Cerrar', clase: 'btn-secundario' },
        { texto: 'Imprimir', clase: 'btn-primario', alPulsar: function () { window.print(); return false; } }
      ]
    });
  }

  /* =======================================================================
     5. NOTIFICACIONES
     ======================================================================= */

  const ICONO_NOTIF = { bienvenida: 'usuario', pago: 'recibo', membresia: 'tarjeta', vencimiento: 'reloj', clase: 'calendario', aviso: 'info' };

  function itemNotificacion(n) {
    return '<li class="notificacion' + (n.leida ? '' : ' no-leida') + '" data-ntf="' + esc(n.id) + '">' +
      '<span class="notificacion-icono tipo-' + esc(n.tipo) + '">' + ic(ICONO_NOTIF[n.tipo] || 'info', 16) + '</span>' +
      '<div><p class="notificacion-titulo">' + esc(n.titulo) + (n.leida ? '' : '<span class="solo-lectores"> (sin leer)</span>') + '</p>' +
      '<p class="notificacion-texto">' + esc(n.mensaje) + '</p>' +
      '<p class="notificacion-fecha">' + U.haceCuanto(n.fecha) + '</p></div></li>';
  }

  function vistaNotificaciones(c, params) {
    const u = yo();
    const filtro = params.filtro === 'no-leidas' ? 'no-leidas' : 'todas';
    const todas = DB.notificaciones.porUsuario(u.id);
    const lista = filtro === 'no-leidas' ? todas.filter(function (n) { return !n.leida; }) : todas;
    const pendientes = todas.filter(function (n) { return !n.leida; }).length;

    c.innerHTML =
      cabecera('Notificaciones', pendientes ? pendientes + ' sin leer' : 'Estás al día.',
        pendientes ? '<button type="button" class="btn btn-secundario" id="marcar-todas">' + ic('check', 16) + 'Marcar todas como leídas</button>' : '') +
      '<div class="filtros" role="group" aria-label="Filtrar notificaciones">' +
        '<a class="filtro" href="#/notificaciones" aria-current="' + (filtro === 'todas') + '">Todas (' + todas.length + ')</a>' +
        '<a class="filtro" href="#/notificaciones?filtro=no-leidas" aria-current="' + (filtro === 'no-leidas') + '">Sin leer (' + pendientes + ')</a>' +
      '</div>' +
      '<section class="tarjeta panel">' +
        (lista.length ? '<ul class="lista-notificaciones">' + lista.map(itemNotificacion).join('') + '</ul>'
                      : vacio('campana', filtro === 'no-leidas' ? 'No tienes notificaciones sin leer.' : 'No tienes notificaciones.')) +
      '</section>' +
      '<p class="nota-simulada">' + ic('info', 16) + 'Simulado: en el sistema real estos avisos también llegarían por correo o SMS.</p>';

    // "Marcar todas" o clic sobre una notificación sin leer → queda leída y baja el contador de la campana
    const marcar = c.querySelector('#marcar-todas');
    if (marcar) marcar.addEventListener('click', function () {
      Gym.actividad.marcarTodas(u.id);
      avisarShell();
      Gym.router.refrescar();
    });
    c.querySelectorAll('.notificacion.no-leida').forEach(function (li) {
      li.addEventListener('click', function () {
        Gym.actividad.marcarLeida(li.getAttribute('data-ntf'));
        li.classList.remove('no-leida');
        avisarShell();
      });
    });
  }

  /* =======================================================================
     6. HISTORIAL DE ACTIVIDADES
     ======================================================================= */

  const TIPOS_ACT = {
    cuenta: { texto: 'Cuenta', icono: 'usuario' }, perfil: { texto: 'Perfil', icono: 'usuario' },
    membresia: { texto: 'Membresía', icono: 'tarjeta' }, pago: { texto: 'Pagos', icono: 'recibo' },
    clase: { texto: 'Clases', icono: 'calendario' }, acceso: { texto: 'Ingresos', icono: 'escudo' }
  };

  function itemActividad(a) {
    const t = TIPOS_ACT[a.tipo] || { icono: 'actividad' };
    return '<li><span class="linea-punto tipo-' + esc(a.tipo) + '">' + ic(t.icono, 14) + '</span>' +
      '<div><p>' + esc(a.descripcion) + '</p><p class="notificacion-fecha">' + U.formatoFechaHora(a.fecha) + '</p></div></li>';
  }

  function vistaActividad(c, params) {
    const u = yo();
    const tipo = TIPOS_ACT[params.tipo] ? params.tipo : '';
    const todo = Gym.actividad.historial(u.id);
    const lista = tipo ? todo.filter(function (a) { return a.tipo === tipo; }) : todo;

    // Agrupa por mes para que el historial largo sea fácil de recorrer
    const grupos = {};
    lista.forEach(function (a) {
      const k = a.fecha.slice(0, 7);
      (grupos[k] = grupos[k] || []).push(a);
    });

    c.innerHTML =
      cabecera('Mi actividad', 'Todo lo que has hecho en el gimnasio y en el portal.') +
      '<div class="filtros"><label for="f-tipo" class="texto-suave">Mostrar</label>' +
        '<select id="f-tipo" class="selector"><option value="">Todo (' + todo.length + ')</option>' +
        Object.keys(TIPOS_ACT).map(function (k) {
          const n = todo.filter(function (a) { return a.tipo === k; }).length;
          return n ? '<option value="' + k + '"' + (k === tipo ? ' selected' : '') + '>' + TIPOS_ACT[k].texto + ' (' + n + ')</option>' : '';
        }).join('') + '</select></div>' +
      (lista.length
        ? Object.keys(grupos).map(function (k) {
            let titulo = new Date(k + '-15T12:00:00').toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
            titulo = titulo.charAt(0).toUpperCase() + titulo.slice(1);          // "Noviembre de 2026"
            return '<section class="tarjeta panel"><h2 class="mes">' + titulo + '</h2><ol class="linea-tiempo">' + grupos[k].map(itemActividad).join('') + '</ol></section>';
          }).join('')
        : '<section class="tarjeta panel">' + vacio('actividad', 'No hay actividad para mostrar.') + '</section>');

    c.querySelector('#f-tipo').addEventListener('change', function (e) {
      Gym.router.ir('actividad', e.target.value ? { tipo: e.target.value } : null);
    });
  }

  /* =======================================================================
     7. PERFIL
     ======================================================================= */

  function vistaPerfil(c) {
    const u = yo();
    const rol = DB.roles.porId(u.rolId);
    const editable = can('perfil.editar');

    c.innerHTML =
      cabecera('Mi perfil', 'Mantén tus datos al día para recibir avisos de tu membresía.') +
      '<div class="rejilla-perfil">' +
        '<section class="tarjeta panel perfil-resumen">' +
          '<div class="avatar avatar-grande" aria-hidden="true">' + esc(U.iniciales(u.nombre)) + '</div>' +
          '<h2>' + esc(u.nombre) + '</h2><p class="texto-suave">' + esc(rol ? rol.nombre : u.rolId) + '</p>' +
          '<dl class="datos-lista">' +
            '<div><dt>Cédula</dt><dd>' + esc(u.cedula) + '</dd></div>' +
            '<div><dt>Miembro desde</dt><dd>' + U.formatoFecha(u.fechaRegistro) + '</dd></div>' +
            '<div><dt>Estado</dt><dd>' + (u.estado === 'activo' ? 'Activo' : 'Inactivo') + '</dd></div>' +
          '</dl>' +
        '</section>' +
        '<div class="columna">' +
          '<section class="tarjeta panel" aria-labelledby="t-datos"><h2 id="t-datos">Datos personales</h2>' +
            '<form id="form-perfil" class="formulario" novalidate>' +
              campo('nombre', 'Nombre completo', u.nombre, 'autocomplete="name" maxlength="100" required' + (editable ? '' : ' disabled')) +
              '<div class="fila-doble">' +
                '<div class="campo"><label for="f-cedula">Cédula</label><input id="f-cedula" value="' + esc(u.cedula) + '" disabled aria-describedby="f-cedula-ayuda">' +
                  '<p class="campo-ayuda" id="f-cedula-ayuda">Para cambiarla, acércate a recepción.</p></div>' +
                campo('telefono', 'Teléfono <span class="opcional">(opcional)</span>', u.telefono, 'type="tel" inputmode="tel" autocomplete="tel"' + (editable ? '' : ' disabled')) +
              '</div>' +
              campo('email', 'Correo electrónico', u.email, 'type="email" autocomplete="email" required' + (editable ? '' : ' disabled')) +
              (editable ? '<div class="fila-acciones"><button type="submit" class="btn btn-primario">Guardar cambios</button></div>' : '') +
            '</form>' +
          '</section>' +
          (editable
            ? '<section class="tarjeta panel" aria-labelledby="t-clave"><h2 id="t-clave">Cambiar contraseña</h2>' +
                '<form id="form-clave" class="formulario" novalidate>' +
                  campo('actual', 'Contraseña actual', '', 'type="password" autocomplete="current-password" required') +
                  '<div class="fila-doble">' +
                    campo('nueva', 'Nueva contraseña', '', 'type="password" autocomplete="new-password" required') +
                    campo('confirmar', 'Confirmar contraseña', '', 'type="password" autocomplete="new-password" required') +
                  '</div>' +
                  '<p class="campo-ayuda">Mínimo 8 caracteres, con al menos una letra y un número.</p>' +
                  '<div class="fila-acciones"><button type="submit" class="btn btn-secundario">' + ic('llave', 16) + 'Actualizar contraseña</button></div>' +
                '</form></section>'
            : '') +
        '</div>' +
      '</div>';

    const fp = c.querySelector('#form-perfil');
    if (editable) fp.addEventListener('submit', function (e) {
      e.preventDefault();
      const r = Gym.auth.actualizarPerfil({ nombre: fp.elements.nombre.value, email: fp.elements.email.value, telefono: fp.elements.telefono.value });
      if (!r.ok) { mostrarErrores(fp, r.errores); return; }
      Gym.actividad.registrar(u.id, 'perfil', 'Actualizaste tus datos personales.');
      Gym.ui.toast('Datos actualizados.', 'exito');
      avisarShell();
      Gym.router.refrescar();
    });

    const fc = c.querySelector('#form-clave');
    if (fc) fc.addEventListener('submit', function (e) {
      e.preventDefault();
      const r = Gym.auth.cambiarContrasena(fc.elements.actual.value, fc.elements.nueva.value, fc.elements.confirmar.value);
      if (!r.ok) { mostrarErrores(fc, r.errores); return; }
      fc.reset();
      mostrarErrores(fc, {});
      Gym.actividad.registrar(u.id, 'perfil', 'Cambiaste tu contraseña.');
      Gym.actividad.notificar(u.id, 'aviso', 'Contraseña actualizada', 'Si no fuiste tú, comunícate de inmediato con recepción.');
      Gym.ui.toast('Contraseña actualizada.', 'exito');
      avisarShell();
    });
  }

  /* =======================================================================
     8. LISTADO DE PROTEÍNAS (consulta de productos)
     ======================================================================= */

  function vistaProteinas(c, params) {
    const q = U.normalizar(params.q || '');
    const todas = DB.proteinas.todos();
    const lista = todas.filter(function (p) { return !q || U.normalizar(p.nombre + ' ' + p.marca).indexOf(q) > -1; });

    c.innerHTML =
      cabecera('Listado de proteínas', 'Productos disponibles en la tienda del gimnasio. Compra y paga en recepción.') +
      '<form class="filtros" role="search" id="f-buscar"><label for="f-q" class="solo-lectores">Buscar producto</label>' +
        '<input id="f-q" class="selector buscador" type="search" placeholder="Buscar por nombre o marca" value="' + esc(params.q || '') + '">' +
        '<button class="btn btn-secundario" type="submit">Buscar</button></form>' +
      (lista.length
        ? '<div class="rejilla-productos">' + lista.map(function (p) {
            const stock = p.stock === 0 ? '<span class="insignia insignia-peligro">Agotado</span>'
              : p.stock <= 5 ? '<span class="insignia insignia-aviso">Últimas ' + p.stock + '</span>'
              : '<span class="insignia insignia-exito">Disponible</span>';
            return '<article class="tarjeta producto"><div class="producto-icono">' + ic('frasco', 26) + '</div>' +
              '<h2>' + esc(p.nombre) + '</h2><p class="texto-suave">' + esc(p.marca) + ' · ' + esc(p.presentacion) + '</p>' +
              '<div class="producto-pie"><b>' + U.formatoCOP(p.precio) + '</b>' + stock + '</div></article>';
          }).join('') + '</div>'
        : '<section class="tarjeta panel">' + vacio('frasco', 'No hay productos que coincidan con «' + esc(params.q) + '».') + '</section>');

    c.querySelector('#f-buscar').addEventListener('submit', function (e) {
      e.preventDefault();
      const v = U.limpiar(c.querySelector('#f-q').value);
      Gym.router.ir('proteinas', v ? { q: v } : null);
    });
  }

  /* =======================================================================
     REGISTRO DE RUTAS
     ======================================================================= */

  // Funciones que reutiliza el panel de administración (js/modules/gestion.js)
  Gym.portal = { abrirRecibo: abrirRecibo, conceptoDe: conceptoDe, pagoDe: pagoDe };

  const R = Gym.router.registrar;
  const soloCliente = function (permiso) { return function () { return esCliente() && can(permiso); }; };

  R('mi-membresia',   { titulo: 'Mi membresía',   puede: soloCliente('membresia.leer.propia'),      render: vistaMiMembresia });
  R('planes',         { titulo: 'Planes',         puede: function () { return can('planes.leer'); }, render: vistaPlanes });
  R('clases',         { titulo: 'Clases y horarios', puede: function () { return can('clases.leer'); }, render: vistaClases });
  R('mis-pagos',      { titulo: 'Pagos y recibos', puede: soloCliente('pagos.leer.propios'),        render: vistaPagos });
  R('notificaciones', { titulo: 'Notificaciones', puede: soloCliente('notificaciones.leer.propias'), render: vistaNotificaciones });
  R('actividad',      { titulo: 'Mi actividad',   puede: soloCliente('actividad.leer.propia'),      render: vistaActividad });
  R('perfil',         { titulo: 'Mi perfil',      puede: function () { return can('perfil.leer'); }, render: vistaPerfil });
  R('proteinas',      { titulo: 'Proteínas',      puede: function () { return can('proteinas.leer'); }, render: vistaProteinas });
})();
