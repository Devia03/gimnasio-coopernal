/**
 * js/modules/gestion.js
 * -------------------------------------------------------------------------
 * Panel de administración (Fase 4) — gestión de clientes:
 *
 *   #/inicio            Dashboard: indicadores, gráficos interactivos, vencimientos,
 *                       actividad reciente y alertas operativas
 *   #/membresias        Membresías activas, por vencer, vencidas, canceladas y programadas
 *   #/usuarios          Usuarios y clientes: buscar, filtrar, crear
 *   #/usuario?id=…      Ficha: editar, activar/desactivar, vender/renovar/cancelar
 *                       membresía, pagos, clases e ingresos
 *   #/acceso            Control de acceso por cédula con código temporal
 *   #/bitacora          Registro de actividades de todo el sistema
 *
 * Todo cambio se guarda en las mismas colecciones que lee el portal del
 * cliente, así que se refleja allí de inmediato (y llega como notificación).
 * -------------------------------------------------------------------------
 */
(function () {
  'use strict';

  const U = Gym.utils;
  const DB = Gym.db;
  const V = Gym.ui.v;
  const G = Gym.ui.graficos;
  const ic = Gym.ui.icono;
  const esc = V.esc;
  const can = function (p) { return Gym.permissions.can(p); };
  const ACTIVOS = Gym.membresias.ESTADOS_ACTIVOS;

  function yo() { return Gym.auth.sesion().usuarioId; }
  function esStaff() { return Gym.auth.sesion().rolId !== 'cliente'; }
  function clientes() { return DB.usuarios.buscar(function (u) { return u.rolId === 'cliente'; }); }
  function refrescar() { if (Gym.shell) Gym.shell.actualizar(); Gym.router.refrescar(); }

  /** Estado de la membresía actual de un cliente. */
  function situacion(u) {
    const m = DB.membresias.actualDe(u.id);
    return { m: m, estado: DB.membresias.estadoDe(m), prog: DB.membresias.programadaDe(u.id) };
  }

  /** Enlace a la ficha de un usuario. */
  function enlaceUsuario(u) {
    return '<a class="enlace-usuario" href="#/usuario?id=' + encodeURIComponent(u.id) + '"><span class="avatar avatar-sm" aria-hidden="true">' +
      esc(U.iniciales(u.nombre)) + '</span><span><b>' + esc(u.nombre) + '</b><small>' + esc(u.email) + '</small></span></a>';
  }

  const NOMBRE_ROL = function (id) { const r = DB.roles.porId(id); return r ? r.nombre : id; };
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  /* =======================================================================
     1. DASHBOARD
     ======================================================================= */

  function vistaInicio(c, params) {
    const hoy = U.hoyISO();
    const mes = hoy.slice(0, 7);
    const periodo = ['3', '6', '12'].indexOf(params.periodo) > -1 ? +params.periodo : 6;
    const cls = clientes();
    const sit = cls.map(function (u) { return { u: u, s: situacion(u) }; });
    const cuenta = function (e) { return sit.filter(function (x) { return x.u.estado === 'activo' && x.s.estado === e; }).length; };
    const activas = cuenta('vigente') + cuenta('por_vencer');
    const nuevosMes = cls.filter(function (u) { return u.fechaRegistro.slice(0, 7) === mes; }).length;
    const ingresosHoy = DB.accesos.buscar(function (a) { return a.fecha === hoy && a.resultado === 'permitido'; }).length;

    // Recaudo neto por mes (pagos − reembolsos)
    const recaudoDe = function (ym) { return DB.pagos.buscar(function (p) { return p.fechaPago.slice(0, 7) === ym; }).reduce(function (s, p) { return s + p.monto; }, 0); };
    const mesesAtras = function (n) { const f = new Date(hoy + 'T12:00:00'); f.setDate(1); f.setMonth(f.getMonth() - n); return f.toISOString().slice(0, 7); };
    const recaudoMes = recaudoDe(mes);
    const recaudoAnterior = recaudoDe(mesesAtras(1));
    const variacion = recaudoAnterior ? Math.round(((recaudoMes - recaudoAnterior) / recaudoAnterior) * 100) : null;

    const puede = function (p, html) { return can(p) ? html : ''; };
    const acciones =
      puede('usuarios.crear', '<a class="btn btn-primario" href="#/usuarios?nuevo=1">' + ic('usuario', 16) + 'Registrar usuario</a>') +
      puede('acceso.validar', '<a class="btn btn-secundario" href="#/acceso">' + ic('escudo', 16) + 'Control de acceso</a>');

    c.innerHTML =
      V.cabecera('Panel administrativo', 'Resumen del gimnasio al ' + U.formatoFecha(hoy) + '.', acciones) +
      '<div class="kpis kpis-auto">' +
        V.kpi('usuarios', 'Clientes registrados', cls.length, '+' + nuevosMes + ' este mes') +
        V.kpi('tarjeta', 'Membresías activas', activas, cls.length ? Math.round(activas / cls.length * 100) + ' % de los clientes' : '') +
        V.kpi('reloj', 'Por vencer (7 días)', cuenta('por_vencer'), '<a href="#/membresias?estado=por_vencer">Ver lista</a>', cuenta('por_vencer') ? 'kpi-aviso' : '') +
        V.kpi('alerta', 'Vencidas', cuenta('vencida'), '<a href="#/membresias?estado=vencida">Recuperar clientes</a>') +
        V.kpi('escudo', 'Ingresos hoy', ingresosHoy, 'Registrados en recepción') +
        V.kpi('recibo', 'Recaudo de ' + MESES[+mes.slice(5) - 1], U.formatoCOP(recaudoMes),
          variacion === null ? 'Sin datos del mes anterior' : (variacion >= 0 ? '▲ ' : '▼ ') + Math.abs(variacion) + ' % vs. mes anterior') +
      '</div>' +

      '<div class="rejilla-graficos">' +
        '<section class="tarjeta panel" aria-labelledby="g-rec"><div class="panel-titulo"><h2 id="g-rec">Recaudo por mes</h2>' +
          V.pastillas('inicio', 'periodo', [{ valor: '3', texto: '3 meses' }, { valor: '6', texto: '6 meses' }, { valor: '12', texto: '12 meses' }], String(periodo)) +
          '</div><p class="texto-suave">Pagos menos reembolsos, en pesos. Pasa el cursor o usa Tab sobre cada barra.</p><div id="g-recaudo"></div></section>' +
        '<section class="tarjeta panel" aria-labelledby="g-acc"><div class="panel-titulo"><h2 id="g-acc">Ingresos al gimnasio</h2><span class="texto-suave">Últimos 7 días</span></div>' +
          '<div id="g-accesos"></div></section>' +
        '<section class="tarjeta panel" aria-labelledby="g-est"><div class="panel-titulo"><h2 id="g-est">Estado de las membresías</h2><a href="#/membresias">Gestionar</a></div>' +
          '<p class="texto-suave">Clientes activos según su membresía actual.</p><div id="g-estados"></div></section>' +
        '<section class="tarjeta panel" aria-labelledby="g-pla"><div class="panel-titulo"><h2 id="g-pla">Planes activos</h2><span class="texto-suave">Membresías vigentes</span></div>' +
          '<div id="g-planes"></div></section>' +
      '</div>' +

      '<div class="rejilla-panel">' +
        '<div class="columna">' + bloqueVencimientos(sit) + bloqueAlertas() + '</div>' +
        '<div class="columna">' + bloqueActividad() + '</div>' +
      '</div>';

    // ---- Gráficos ----
    const serie = [];
    for (let i = periodo - 1; i >= 0; i--) {
      const ym = mesesAtras(i);
      const n = DB.pagos.buscar(function (p) { return p.fechaPago.slice(0, 7) === ym && p.estado !== 'reembolso'; }).length;
      serie.push({ etiqueta: MESES[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4), corta: MESES[+ym.slice(5) - 1], valor: recaudoDe(ym), detalle: n + (n === 1 ? ' pago' : ' pagos') });
    }
    const compacto = function (v) { return v >= 1000000 ? '$ ' + (v / 1000000).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' M' : v >= 1000 ? '$ ' + Math.round(v / 1000) + ' mil' : U.formatoCOP(v); };
    G.columnas(c.querySelector('#g-recaudo'), serie, { formato: U.formatoCOP, formatoEje: compacto, color: 'calido', columna: 'Mes', medida: 'Recaudo neto' });

    const dias = [];
    for (let d = 6; d >= 0; d--) {
      const f = U.sumarDias(hoy, -d);
      const acc = DB.accesos.buscar(function (a) { return a.fecha === f; });
      const ok = acc.filter(function (a) { return a.resultado === 'permitido'; }).length;
      dias.push({ etiqueta: U.diaSemana(f) + ' ' + U.formatoFecha(f), corta: U.diaSemana(f).slice(0, 3), valor: ok,
        detalle: (acc.length - ok) ? (acc.length - ok) + ' denegado(s)' : 'Sin ingresos denegados' });
    }
    G.columnas(c.querySelector('#g-accesos'), dias, { formato: function (v) { return Math.round(v) + (Math.round(v) === 1 ? ' ingreso' : ' ingresos'); },
      formatoEje: function (v) { return String(Math.round(v)); }, enteros: true, color: 'frio', columna: 'Día', medida: 'Ingresos permitidos' });

    const activosCli = sit.filter(function (x) { return x.u.estado === 'activo'; });
    const n = function (e) { return activosCli.filter(function (x) { return x.s.estado === e; }).length; };
    G.segmentos(c.querySelector('#g-estados'), [
      { etiqueta: 'Vigente', valor: n('vigente'), clase: 'est-exito' },
      { etiqueta: 'Por vencer', valor: n('por_vencer'), clase: 'est-aviso' },
      { etiqueta: 'Vencida', valor: n('vencida'), clase: 'est-peligro' },
      { etiqueta: 'Cancelada', valor: n('cancelada'), clase: 'est-cancelada' },
      { etiqueta: 'Sin membresía', valor: n('sin_membresia'), clase: 'est-neutro' }
    ], { formato: function (v) { return v + (v === 1 ? ' cliente' : ' clientes'); } });

    const porPlan = {};
    activosCli.forEach(function (x) { if (ACTIVOS.indexOf(x.s.estado) > -1) porPlan[x.s.m.tipo] = (porPlan[x.s.m.tipo] || 0) + 1; });
    const planes = Object.keys(porPlan).map(function (k) { return { etiqueta: k, valor: porPlan[k] }; });
    if (planes.length) G.barras(c.querySelector('#g-planes'), planes, { formato: function (v) { return v + (v === 1 ? ' cliente' : ' clientes'); }, columna: 'Plan', medida: 'Clientes' });
    else c.querySelector('#g-planes').innerHTML = V.vacio('etiqueta', 'No hay membresías activas.');
  }

  function bloqueVencimientos(sit) {
    const lista = sit.filter(function (x) { return x.u.estado === 'activo' && x.s.estado === 'por_vencer' && !x.s.prog; })
      .sort(function (a, b) { return a.s.m.fechaFin < b.s.m.fechaFin ? -1 : 1; });
    return '<section class="tarjeta panel" aria-labelledby="t-venc"><div class="panel-titulo"><h2 id="t-venc">Vencen esta semana</h2>' +
      '<a href="#/membresias?estado=por_vencer">Ver todas</a></div>' +
      (lista.length ? '<ul class="lista-simple">' + lista.map(function (x) {
        const d = U.diasEntre(U.hoyISO(), x.s.m.fechaFin);
        return '<li>' + enlaceUsuario(x.u) + '<span class="empuje"><span class="insignia insignia-aviso">' + (d === 0 ? 'Hoy' : d + ' día(s)') + '</span></span></li>';
      }).join('') + '</ul>' : V.vacio('check', 'Ninguna membresía vence en los próximos 7 días.')) + '</section>';
  }

  /** Alertas operativas: tareas vencidas o de hoy, inventario bajo, zona húmeda sin limpieza. */
  function bloqueAlertas() {
    const hoy = U.hoyISO();
    const items = [];
    DB.col('tareas').buscar(function (t) { return t.estado !== 'hecha' && t.fecha <= U.sumarDias(hoy, 1); }).forEach(function (t) {
      items.push({ icono: 'reloj', clase: t.fecha < hoy ? 'insignia-peligro' : 'insignia-aviso', texto: t.titulo,
        etiqueta: t.fecha < hoy ? 'Atrasada' : t.fecha === hoy ? 'Hoy' : 'Mañana', enlace: '#/calendario' });
    });
    DB.col('inventario').todos().forEach(function (i) {
      if (i.estado === 'Bajo stock' || i.estado === 'Agotado' || i.estado === 'En mantenimiento' || i.estado === 'Fuera de servicio') {
        items.push({ icono: 'caja', clase: i.estado === 'Agotado' || i.estado === 'Fuera de servicio' ? 'insignia-peligro' : 'insignia-aviso', texto: i.nombre, etiqueta: i.estado, enlace: '#/inventario' });
      }
    });
    ['Sauna', 'Turco', 'Jacuzzi'].forEach(function (z) {
      const limpia = DB.col('zonaHumeda').primero(function (r) { return r.zona === z && r.tipo === 'limpieza' && r.fecha === hoy; });
      if (!limpia) items.push({ icono: 'gota', clase: 'insignia-aviso', texto: z + ': sin limpieza registrada hoy', etiqueta: 'Pendiente', enlace: '#/zona-humeda' });
    });
    const visibles = items.filter(function (i) {
      return (i.enlace !== '#/calendario' || can('calendario.leer')) && (i.enlace !== '#/inventario' || can('inventario.leer')) && (i.enlace !== '#/zona-humeda' || can('zonahumeda.leer'));
    });
    return '<section class="tarjeta panel" aria-labelledby="t-alr"><div class="panel-titulo"><h2 id="t-alr">Alertas operativas</h2></div>' +
      (visibles.length ? '<ul class="lista-alertas">' + visibles.map(function (i) {
        return '<li><a href="' + i.enlace + '">' + ic(i.icono, 16) + '<span>' + esc(i.texto) + '</span><span class="insignia ' + i.clase + '">' + esc(i.etiqueta) + '</span></a></li>';
      }).join('') + '</ul>' : V.vacio('check', 'Todo en orden.')) + '</section>';
  }

  const ICONO_MOD = { usuarios: 'usuarios', pagos: 'recibo', membresias: 'tarjeta', acceso: 'escudo', clases: 'calendario', inventario: 'caja',
    calendario: 'reloj', zonahumeda: 'gota', proteinas: 'frasco', configuracion: 'engranaje' };

  function itemBitacora(a) {
    const actor = a.actorId && a.actorId !== a.usuarioId ? DB.usuarios.porId(a.actorId) : null;
    return '<li><span class="linea-punto tipo-' + esc(a.modulo) + '">' + ic(ICONO_MOD[a.modulo] || 'actividad', 14) + '</span><div><p>' +
      (actor ? '<b>' + esc(actor.nombre.split(' ')[0]) + '</b> · ' : '') + esc(a.descripcion) + '</p>' +
      '<p class="notificacion-fecha">' + (a.fecha.slice(11) === '00:00:00' || a.fecha.slice(11, 16) === '00:00' ? U.formatoFecha(a.fecha.slice(0, 10)) : U.formatoFechaHora(a.fecha)) + '</p></div></li>';
  }

  function bloqueActividad() {
    const lista = Gym.actividad.global().slice(0, 8);
    return '<section class="tarjeta panel" aria-labelledby="t-act"><div class="panel-titulo"><h2 id="t-act">Actividad reciente</h2>' +
      (can('actividad.leer') ? '<a href="#/bitacora">Ver registro completo</a>' : '') + '</div>' +
      '<ol class="linea-tiempo">' + lista.map(itemBitacora).join('') + '</ol></section>';
  }

  /* =======================================================================
     2. GESTIÓN DE MEMBRESÍAS
     ======================================================================= */

  const FILTROS_MEM = [
    { valor: '', texto: 'Activas' }, { valor: 'por_vencer', texto: 'Por vencer' }, { valor: 'vencida', texto: 'Vencidas' },
    { valor: 'cancelada', texto: 'Canceladas' }, { valor: 'programada', texto: 'Programadas' }, { valor: 'todas', texto: 'Todas' }
  ];

  function vistaMembresias(c, params) {
    const filtro = FILTROS_MEM.some(function (f) { return f.valor === params.estado; }) ? params.estado || '' : '';
    const q = U.normalizar(params.q || '');
    const hoy = U.hoyISO();

    // Filas: para activas/por vencer/vencidas se usa la membresía ACTUAL de cada cliente
    // (un cliente que ya renovó no aparece como "vencido" por su plan anterior).
    let filas = [];
    if (filtro === 'cancelada' || filtro === 'todas') {
      filas = DB.membresias.todos().filter(function (m) { return filtro === 'todas' || m.cancelada; });
    } else if (filtro === 'programada') {
      filas = clientes().map(function (u) { return DB.membresias.programadaDe(u.id); }).filter(Boolean);
    } else {
      filas = clientes().filter(function (u) { return u.estado === 'activo'; }).map(function (u) { return DB.membresias.actualDe(u.id); }).filter(function (m) {
        const e = DB.membresias.estadoDe(m);
        if (!m) return false;
        if (filtro === '') return ACTIVOS.indexOf(e) > -1;
        if (filtro === 'vencida') return e === 'vencida' && !DB.membresias.programadaDe(m.usuarioId);
        return e === filtro;
      });
    }
    filas = filas.map(function (m) { return { m: m, u: DB.usuarios.porId(m.usuarioId) }; })
      .filter(function (x) { return x.u && (!q || U.normalizar(x.u.nombre + ' ' + x.u.cedula + ' ' + x.m.tipo).indexOf(q) > -1); })
      .sort(function (a, b) { return a.m.fechaFin < b.m.fechaFin ? (filtro === 'vencida' || filtro === 'todas' ? 1 : -1) : (filtro === 'vencida' || filtro === 'todas' ? -1 : 1); });

    const contar = function (e) {
      return clientes().filter(function (u) { return u.estado === 'activo'; }).filter(function (u) {
        const s = situacion(u);
        return e === 'activas' ? ACTIVOS.indexOf(s.estado) > -1 : (s.estado === e && (e !== 'vencida' || !s.prog));
      }).length;
    };

    c.innerHTML =
      V.cabecera('Membresías', 'Seguimiento de membresías activas, vencidas y próximas a vencer.',
        can('membresias.crear') ? '<a class="btn btn-primario" href="#/usuarios">' + ic('tarjeta', 16) + 'Vender membresía</a>' : '') +
      '<div class="kpis kpis-auto">' +
        V.kpi('check', 'Activas', contar('activas'), 'Vigentes y por vencer') +
        V.kpi('reloj', 'Por vencer', contar('por_vencer'), 'En los próximos 7 días', contar('por_vencer') ? 'kpi-aviso' : '') +
        V.kpi('alerta', 'Vencidas', contar('vencida'), 'Sin renovación') +
        V.kpi('refrescar', 'Programadas', clientes().filter(function (u) { return DB.membresias.programadaDe(u.id); }).length, 'Renovaciones pagadas') +
      '</div>' +
      '<div class="barra-herramientas">' + V.pastillas('membresias', 'estado', FILTROS_MEM, filtro, { q: params.q }) +
        '<form class="buscador-form" id="f-buscar" role="search"><label class="solo-lectores" for="f-q">Buscar</label>' +
        '<input id="f-q" class="selector" type="search" placeholder="Cliente, cédula o plan" value="' + esc(params.q || '') + '"></form></div>' +
      '<section class="tarjeta panel">' + (filas.length ?
        '<div class="tabla-contenedor"><table class="tabla tabla-apilable"><caption class="solo-lectores">Membresías</caption><thead><tr>' +
        '<th scope="col">Cliente</th><th scope="col">Plan</th><th scope="col">Inicio</th><th scope="col">Fin</th><th scope="col">Días</th><th scope="col">Estado</th>' +
        '<th scope="col"><span class="solo-lectores">Acciones</span></th></tr></thead><tbody>' +
        filas.map(function (x) {
          const e = DB.membresias.estadoDe(x.m);
          const d = U.diasEntre(hoy, x.m.fechaFin);
          const dias = e === 'programada' ? 'Empieza en ' + U.diasEntre(hoy, x.m.fechaInicio) : e === 'cancelada' ? '—' : d < 0 ? 'Hace ' + (-d) : d;
          const acc = [];
          if ((e === 'por_vencer' || e === 'vencida') && can('membresias.crear')) acc.push('<button type="button" class="btn btn-secundario btn-sm" data-vender="' + esc(x.u.id) + '">Renovar</button>');
          if (e === 'por_vencer' || e === 'vencida') acc.push('<button type="button" class="btn btn-enlace" data-recordar="' + esc(x.m.id) + '">Recordar</button>');
          return '<tr><td data-etiqueta="Cliente">' + enlaceUsuario(x.u) + '</td><td data-etiqueta="Plan">' + esc(x.m.tipo) + '</td>' +
            '<td data-etiqueta="Inicio">' + U.formatoFecha(x.m.fechaInicio) + '</td><td data-etiqueta="Fin">' + U.formatoFecha(x.m.cancelada ? x.m.fechaCancelacion : x.m.fechaFin) + '</td>' +
            '<td data-etiqueta="Días">' + dias + '</td><td data-etiqueta="Estado">' + V.insignia(e) + '</td>' +
            '<td class="celda-accion">' + acc.join('') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : V.vacio('tarjeta', 'No hay membresías en esta categoría.')) + '</section>';

    c.querySelector('#f-buscar').addEventListener('submit', function (e) {
      e.preventDefault();
      const v = U.limpiar(c.querySelector('#f-q').value);
      Gym.router.ir('membresias', Object.assign(filtro ? { estado: filtro } : {}, v ? { q: v } : {}));
    });
    c.querySelectorAll('[data-vender]').forEach(function (b) { b.addEventListener('click', function () { abrirVenta(b.getAttribute('data-vender')); }); });
    c.querySelectorAll('[data-recordar]').forEach(function (b) {
      b.addEventListener('click', function () {
        const m = DB.membresias.porId(b.getAttribute('data-recordar'));
        const u = DB.usuarios.porId(m.usuarioId);
        const vencida = m.fechaFin < U.hoyISO();
        // El recordatorio aparece en la campana del cliente (simulación de correo/SMS)
        Gym.actividad.notificar(u.id, 'vencimiento', vencida ? 'Te extrañamos en el gimnasio' : 'Recordatorio de vencimiento',
          vencida ? 'Tu plan ' + m.tipo + ' venció el ' + U.formatoFecha(m.fechaFin) + '. Renueva en recepción o desde el portal.'
                  : 'Tu plan ' + m.tipo + ' vence el ' + U.formatoFecha(m.fechaFin) + '. Renueva para no perder el acceso.');
        Gym.actividad.bitacora('membresias', 'Envió recordatorio de vencimiento a ' + u.nombre + '.', u.id);
        Gym.ui.toast('Recordatorio enviado a ' + u.nombre.split(' ')[0] + ' (aparece en su portal).', 'exito');
        b.disabled = true; b.textContent = 'Enviado';
      });
    });
  }

  /** Venta o renovación en recepción: plan + método de pago → Gym.membresias.comprar. */
  function abrirVenta(usuarioId, alTerminar) {
    const u = DB.usuarios.porId(usuarioId);
    if (!u || u.rolId !== 'cliente') { Gym.ui.toast('Solo se venden membresías a clientes.', 'error'); return; }
    if (u.estado !== 'activo') { Gym.ui.toast('Activa la cuenta del cliente antes de venderle una membresía.', 'error'); return; }
    const planes = DB.planes.todos().slice().sort(function (a, b) { return a.duracionDias - b.duracionDias; });
    const metodos = DB.config().metodosPagoRecepcion || ['Efectivo', 'Tarjeta (datáfono)', 'Nequi', 'Transferencia'];
    const form = V.formulario(
      '<p>Cliente: <b>' + esc(u.nombre) + '</b> · C.C. ' + esc(u.cedula) + '</p>' +
      V.campoSelect('plan', 'Plan', planes.map(function (p) { return { valor: p.id, texto: p.nombre + ' · ' + V.duracionTexto(p.duracionDias) + ' · ' + U.formatoCOP(p.precio) }; }), 'pln_mensual') +
      V.campoSelect('metodo', 'Método de pago', metodos, metodos[0]) +
      '<div class="resumen" id="resumen-venta"></div>' +
      '<p class="nota-simulada">' + ic('info', 16) + 'Simulado: registra el pago y genera el recibo, no cobra.</p>');
    const pintarResumen = function () {
      const cot = Gym.membresias.cotizar(u.id, form.elements.plan.value);
      form.querySelector('#resumen-venta').innerHTML = cot.ok
        ? '<div><dt>Operación</dt><dd>' + (cot.tipo === 'renovacion' ? 'Renovación (empieza al terminar el plan actual)' : 'Compra (empieza hoy)') + '</dd></div>' +
          '<div><dt>Vigencia</dt><dd>' + U.formatoFecha(cot.fechaInicio) + ' – ' + U.formatoFecha(cot.fechaFin) + '</dd></div>' +
          '<div class="resumen-total"><dt>Total</dt><dd>' + U.formatoCOP(cot.plan.precio) + '</dd></div>'
        : '<p class="campo-error">' + esc(cot.error) + '</p>';
    };
    form.elements.plan.addEventListener('change', pintarResumen);
    pintarResumen();

    Gym.ui.modal.abrir({
      titulo: 'Vender o renovar membresía',
      contenido: form,
      acciones: [
        { texto: 'Cancelar', clase: 'btn-secundario' },
        { texto: 'Registrar pago', clase: 'btn-primario', alPulsar: function () {
            const r = Gym.membresias.comprar(u.id, form.elements.plan.value, form.elements.metodo.value, { registradoPor: yo() });
            if (!r.ok) { Gym.ui.toast(r.error, 'error'); return false; }
            Gym.actividad.bitacora('membresias', (r.tipo === 'renovacion' ? 'Renovó' : 'Vendió') + ' el plan ' + r.membresia.tipo + ' a ' + u.nombre + ' (' + r.pago.numeroRecibo + ').', u.id);
            Gym.ui.toast('Pago registrado. Recibo ' + r.pago.numeroRecibo + '.', 'exito', 6000);
            if (alTerminar) alTerminar(r);
            refrescar();
          } }
      ]
    });
  }

  /* =======================================================================
     3. USUARIOS Y CLIENTES
     ======================================================================= */

  function vistaUsuarios(c, params) {
    const rol = ['cliente', 'personal', 'administrador'].indexOf(params.rol) > -1 ? params.rol : '';
    const estado = params.estado === 'inactivo' ? 'inactivo' : params.estado === 'todos' ? 'todos' : 'activo';
    const q = U.normalizar(params.q || '');
    const lista = DB.usuarios.todos().filter(function (u) {
      return (!rol || u.rolId === rol) && (estado === 'todos' || u.estado === estado) &&
        (!q || U.normalizar(u.nombre + ' ' + u.cedula + ' ' + u.email).indexOf(q) > -1);
    }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });
    const otros = function (extra) { return Object.assign({ rol: rol, estado: estado === 'activo' ? '' : estado, q: params.q }, extra); };

    c.innerHTML =
      V.cabecera('Usuarios y clientes', lista.length + (lista.length === 1 ? ' usuario' : ' usuarios') + ' en esta vista.',
        can('usuarios.crear') ? '<button type="button" class="btn btn-primario" id="nuevo">' + ic('usuario', 16) + 'Registrar usuario</button>' : '') +
      '<div class="barra-herramientas">' +
        V.pastillas('usuarios', 'rol', [{ valor: '', texto: 'Todos' }, { valor: 'cliente', texto: 'Clientes' }, { valor: 'personal', texto: 'Personal' }, { valor: 'administrador', texto: 'Administradores' }], rol, otros({ rol: '' })) +
        '<form class="buscador-form" id="f-buscar" role="search">' +
          '<label class="solo-lectores" for="f-estado">Estado</label><select id="f-estado" class="selector"><option value="">Activos</option>' +
          '<option value="inactivo"' + (estado === 'inactivo' ? ' selected' : '') + '>Inactivos</option><option value="todos"' + (estado === 'todos' ? ' selected' : '') + '>Todos</option></select>' +
          '<label class="solo-lectores" for="f-q">Buscar</label><input id="f-q" class="selector" type="search" placeholder="Nombre, cédula o correo" value="' + esc(params.q || '') + '">' +
        '</form></div>' +
      '<section class="tarjeta panel">' + (lista.length ?
        '<div class="tabla-contenedor"><table class="tabla tabla-apilable"><caption class="solo-lectores">Usuarios</caption><thead><tr>' +
        '<th scope="col">Usuario</th><th scope="col">Cédula</th><th scope="col">Rol</th><th scope="col">Membresía</th><th scope="col">Registro</th><th scope="col">Cuenta</th></tr></thead><tbody>' +
        lista.map(function (u) {
          const s = u.rolId === 'cliente' ? situacion(u) : null;
          return '<tr><td data-etiqueta="Usuario">' + enlaceUsuario(u) + '</td><td data-etiqueta="Cédula">' + esc(u.cedula) + '</td>' +
            '<td data-etiqueta="Rol">' + esc(NOMBRE_ROL(u.rolId)) + '</td>' +
            '<td data-etiqueta="Membresía">' + (s ? V.insignia(s.estado) + (s.m ? ' <small class="texto-suave">' + esc(s.m.tipo) + '</small>' : '') : '<span class="texto-suave">No aplica</span>') + '</td>' +
            '<td data-etiqueta="Registro">' + U.formatoFecha(u.fechaRegistro) + '</td>' +
            '<td data-etiqueta="Cuenta">' + (u.estado === 'activo' ? '<span class="insignia insignia-exito">Activa</span>' : '<span class="insignia insignia-neutra">Inactiva</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : V.vacio('usuarios', 'No hay usuarios que coincidan.')) + '</section>';

    const buscar = function () {
      const v = U.limpiar(c.querySelector('#f-q').value);
      const e = c.querySelector('#f-estado').value;
      Gym.router.ir('usuarios', Object.assign(rol ? { rol: rol } : {}, e ? { estado: e } : {}, v ? { q: v } : {}));
    };
    c.querySelector('#f-buscar').addEventListener('submit', function (e) { e.preventDefault(); buscar(); });
    c.querySelector('#f-estado').addEventListener('change', buscar);
    const nuevo = c.querySelector('#nuevo');
    if (nuevo) nuevo.addEventListener('click', abrirNuevoUsuario);
    if (params.nuevo && nuevo) abrirNuevoUsuario();
  }

  function abrirNuevoUsuario() {
    const esAdmin = can('roles.asignar');
    const form = V.formulario(
      V.campo('nombre', 'Nombre completo', '', 'autocomplete="off" maxlength="100" required') +
      '<div class="fila-doble">' + V.campo('cedula', 'Cédula', '', 'inputmode="numeric" required') +
        V.campo('telefono', 'Teléfono <span class="opcional">(opcional)</span>', '', 'type="tel" inputmode="tel"') + '</div>' +
      V.campo('email', 'Correo electrónico', '', 'type="email" required') +
      (esAdmin ? V.campoSelect('rolId', 'Rol', DB.roles.todos().map(function (r) { return { valor: r.id, texto: r.nombre }; }), 'cliente')
               : '<p class="campo-ayuda">' + ic('info', 14) + ' Se crea como Cliente. Solo un Administrador asigna los roles Personal y Administrador.</p>') +
      '<label class="casilla"><input type="checkbox" name="vender" checked><span>Vender una membresía al terminar (solo clientes)</span></label>');

    Gym.ui.modal.abrir({
      titulo: 'Registrar usuario',
      contenido: form,
      acciones: [
        { texto: 'Cancelar', clase: 'btn-secundario' },
        { texto: 'Crear usuario', clase: 'btn-primario', alPulsar: function () {
            const d = V.leer(form);
            const r = Gym.usuarios.crear(d);
            if (!r.ok) { V.mostrarErrores(form, r.errores); return false; }
            setTimeout(function () { mostrarClave(r.usuario, r.contrasena, 'Usuario creado', d.vender && r.usuario.rolId === 'cliente'); }, 0);
          } }
      ],
      alCerrar: function () { if (/nuevo=1/.test(location.hash)) Gym.router.ir('usuarios', null, true); }
    });
  }

  /** Muestra la contraseña temporal (SIMULADO: en un sistema real se enviaría por correo). */
  function mostrarClave(u, clave, titulo, venderDespues) {
    Gym.ui.modal.abrir({
      titulo: titulo,
      contenido: '<p><b>' + esc(u.nombre) + '</b> ya puede iniciar sesión con su correo o cédula y esta contraseña temporal:</p>' +
        '<p class="codigo-grande">' + esc(clave) + '</p>' +
        '<p class="nota-simulada">' + ic('info', 16) + 'Simulado: en el sistema real se enviaría al correo ' + esc(u.email) + '.</p>',
      acciones: [{ texto: venderDespues ? 'Continuar a la venta' : 'Ver ficha', clase: 'btn-primario', alPulsar: function () {
        Gym.router.ir('usuario', { id: u.id });
        if (venderDespues) setTimeout(function () { abrirVenta(u.id); }, 50);
      } }]
    });
  }

  /* ---- Ficha de usuario ---- */

  function vistaUsuario(c, params) {
    const u = DB.usuarios.porId(params.id);
    if (!u) { c.innerHTML = V.cabecera('Usuario no encontrado') + V.vacio('usuarios', 'El usuario no existe.', '<a class="btn btn-primario" href="#/usuarios">Volver</a>'); return; }
    const esCli = u.rolId === 'cliente';
    const s = esCli ? situacion(u) : null;
    const activa = s && ACTIVOS.indexOf(s.estado) > -1;
    const editable = can('usuarios.editar');
    const esAdmin = can('roles.asignar');

    const acciones = [];
    if (esCli && u.estado === 'activo' && can('membresias.crear')) acciones.push('<button type="button" class="btn btn-primario" id="vender">' + ic('tarjeta', 16) + (activa ? 'Renovar membresía' : 'Vender membresía') + '</button>');
    if (editable) acciones.push('<button type="button" class="btn btn-secundario" id="clave">' + ic('llave', 16) + 'Restablecer contraseña</button>');
    if (editable && u.id !== yo()) acciones.push(u.estado === 'activo'
      ? '<button type="button" class="btn btn-enlace btn-enlace-peligro" id="estado">Desactivar cuenta</button>'
      : '<button type="button" class="btn btn-secundario" id="estado">Reactivar cuenta</button>');

    const membresias = esCli ? DB.membresias.porUsuario(u.id) : [];
    const pagos = esCli ? DB.pagos.porUsuario(u.id) : [];
    const accesos = esCli ? DB.accesos.porUsuario(u.id).slice(0, 6) : [];
    const ins = esCli ? DB.inscripciones.porUsuario(u.id) : [];

    c.innerHTML =
      '<p><a href="#/usuarios" class="volver">← Usuarios</a></p>' +
      V.cabecera(u.nombre, esc(NOMBRE_ROL(u.rolId)) + ' · C.C. ' + esc(u.cedula) + ' · registrado el ' + U.formatoFecha(u.fechaRegistro) + ' · ' +
        (u.estado === 'activo' ? '<span class="insignia insignia-exito">Cuenta activa</span>' : '<span class="insignia insignia-neutra">Cuenta inactiva</span>'), acciones.join('')) +
      (u.estado !== 'activo' ? '<div class="alerta alerta-aviso">' + ic('alerta') + '<div>Esta cuenta está desactivada: no puede iniciar sesión ni ingresar al gimnasio. Su historial se conserva.</div></div>' : '') +
      '<div class="rejilla-panel">' +
        '<div class="columna">' +
          (esCli ? bloqueMembresiaUsuario(u, s) : '') +
          (esCli ? '<section class="tarjeta panel"><h2>Historial de membresías</h2>' + (membresias.length ? tablaMembresias(membresias) : V.vacio('tarjeta', 'Sin membresías.')) + '</section>' : '') +
          (esCli ? '<section class="tarjeta panel"><h2>Pagos</h2>' + (pagos.length ? tablaPagos(pagos) : V.vacio('recibo', 'Sin pagos.')) + '</section>' : '') +
        '</div>' +
        '<div class="columna">' +
          '<section class="tarjeta panel" aria-labelledby="t-datos"><h2 id="t-datos">Datos personales</h2><form id="form-datos" class="formulario" novalidate>' +
            V.campo('nombre', 'Nombre completo', u.nombre, 'maxlength="100" required' + (editable ? '' : ' disabled')) +
            '<div class="fila-doble">' + V.campo('cedula', 'Cédula', u.cedula, 'inputmode="numeric" required' + (editable ? '' : ' disabled')) +
              V.campo('telefono', 'Teléfono', u.telefono, 'type="tel"' + (editable ? '' : ' disabled')) + '</div>' +
            V.campo('email', 'Correo', u.email, 'type="email" required' + (editable ? '' : ' disabled')) +
            (esAdmin && u.id !== yo() ? V.campoSelect('rolId', 'Rol', DB.roles.todos().map(function (r) { return { valor: r.id, texto: r.nombre }; }), u.rolId, '',
              'Cambiar el rol cambia el menú y los permisos en su próximo clic.') : '') +
            (editable ? '<div class="fila-acciones"><button type="submit" class="btn btn-primario">Guardar cambios</button></div>' : '') +
          '</form></section>' +
          (esCli ? bloqueClasesUsuario(u, ins) : '') +
          (esCli ? '<section class="tarjeta panel"><h2>Últimos ingresos</h2>' + (accesos.length ? '<ul class="lista-simple">' + accesos.map(function (a) {
              return '<li>' + (a.resultado === 'permitido' ? '<span class="insignia insignia-exito">Permitido</span>' : '<span class="insignia insignia-peligro">Denegado</span>') +
                '<span>' + U.formatoFecha(a.fecha) + ' · ' + esc(a.hora) + (a.codigo ? ' · código ' + esc(a.codigo) : '') + '</span></li>';
            }).join('') + '</ul>' : V.vacio('escudo', 'Sin ingresos registrados.')) + '</section>' : '') +
        '</div>' +
      '</div>';

    // ---- Eventos ----
    const fd = c.querySelector('#form-datos');
    if (editable) fd.addEventListener('submit', function (e) {
      e.preventDefault();
      const r = Gym.usuarios.editar(u.id, V.leer(fd));
      if (!r.ok) { V.mostrarErrores(fd, r.errores); return; }
      Gym.ui.toast('Datos guardados.' + (u.rolId === 'cliente' ? ' El cliente ya los ve en su perfil.' : ''), 'exito');
      refrescar();
    });
    const bv = c.querySelector('#vender');
    if (bv) bv.addEventListener('click', function () { abrirVenta(u.id); });
    const bc = c.querySelector('#clave');
    if (bc) bc.addEventListener('click', function () {
      Gym.ui.modal.confirmar({ titulo: 'Restablecer contraseña', mensaje: 'Se generará una contraseña temporal para ' + u.nombre + '. La actual dejará de funcionar.', textoAceptar: 'Generar' })
        .then(function (si) {
          if (!si) return;
          const r = Gym.usuarios.restablecer(u.id);
          if (r.ok) setTimeout(function () { mostrarClave(u, r.contrasena, 'Contraseña restablecida', false); }, 0);
        });
    });
    const be = c.querySelector('#estado');
    if (be) be.addEventListener('click', function () {
      const activar = u.estado !== 'activo';
      Gym.ui.modal.confirmar({
        titulo: activar ? 'Reactivar cuenta' : 'Desactivar cuenta',
        mensaje: activar ? u.nombre + ' podrá volver a iniciar sesión.' : u.nombre + ' no podrá iniciar sesión ni ingresar al gimnasio. Su historial se conserva y puedes reactivarla cuando quieras.',
        textoAceptar: activar ? 'Reactivar' : 'Desactivar', peligro: !activar
      }).then(function (si) {
        if (!si) return;
        const r = Gym.usuarios.cambiarEstado(u.id, activar);
        if (!r.ok) { Gym.ui.toast(r.error, 'error'); return; }
        Gym.ui.toast(activar ? 'Cuenta reactivada.' : 'Cuenta desactivada.', 'exito');
        refrescar();
      });
    });
    c.querySelectorAll('[data-recibo]').forEach(function (b) { b.addEventListener('click', function () { Gym.portal.abrirRecibo(b.getAttribute('data-recibo')); }); });
    c.querySelectorAll('[data-cancelar]').forEach(function (b) { b.addEventListener('click', function () { abrirCancelacionStaff(u, b.getAttribute('data-cancelar')); }); });
    c.querySelectorAll('[data-quitar]').forEach(function (b) {
      b.addEventListener('click', function () {
        const r = Gym.clases.cancelarInscripcion(u.id, b.getAttribute('data-quitar'));
        if (!r.ok) { Gym.ui.toast(r.error, 'error'); return; }
        Gym.actividad.notificar(u.id, 'clase', 'Inscripción cancelada', 'Recepción liberó tu cupo en ' + r.clase.nombre + '.');
        Gym.actividad.bitacora('clases', 'Quitó a ' + u.nombre + ' de ' + r.clase.nombre + '.', u.id);
        refrescar();
      });
    });
    const fi = c.querySelector('#form-inscribir');
    if (fi) fi.addEventListener('submit', function (e) {
      e.preventDefault();
      const r = Gym.clases.inscribir(u.id, fi.elements.clase.value);
      if (!r.ok) { Gym.ui.toast(r.error, 'error'); return; }
      Gym.actividad.bitacora('clases', 'Inscribió a ' + u.nombre + ' en ' + r.clase.nombre + '.', u.id);
      Gym.ui.toast('Inscrito(a) en ' + r.clase.nombre + '.', 'exito');
      refrescar();
    });
  }

  function bloqueMembresiaUsuario(u, s) {
    const m = s.m;
    const cancelable = function (mm) { const p = Gym.membresias.planDe(mm); return can('membresias.cancelar') && (!p || p.cancelable !== false); };
    return '<section class="tarjeta panel membresia-tarjeta"><div class="membresia-encabezado"><div><p class="texto-suave">Membresía actual</p>' +
      '<h2 class="membresia-plan">' + (m ? esc(m.tipo) : 'Sin membresía') + '</h2></div>' + V.insignia(s.estado) + '</div>' +
      (m ? '<dl class="datos-lista"><div><dt>Inicio</dt><dd>' + U.formatoFecha(m.fechaInicio) + '</dd></div><div><dt>' + (m.cancelada ? 'Cancelada' : 'Vence') + '</dt><dd>' +
        U.formatoFecha(m.cancelada ? m.fechaCancelacion : m.fechaFin) + '</dd></div><div><dt>Origen</dt><dd>' + (m.origen === 'recepcion' ? 'Recepción' : m.origen === 'portal' ? 'Portal' : 'Datos iniciales') + '</dd></div></dl>' : '') +
      (ACTIVOS.indexOf(s.estado) > -1 && cancelable(m) ? '<div class="fila-acciones"><button type="button" class="btn btn-enlace btn-enlace-peligro" data-cancelar="' + esc(m.id) + '">Cancelar membresía</button></div>' : '') +
      (s.prog ? '<div class="alerta alerta-info">' + ic('refrescar') + '<div>Renovación programada: <b>' + esc(s.prog.tipo) + '</b> del ' + U.formatoFecha(s.prog.fechaInicio) +
        ' al ' + U.formatoFecha(s.prog.fechaFin) + '.' + (cancelable(s.prog) ? ' <button type="button" class="btn btn-enlace" data-cancelar="' + esc(s.prog.id) + '">Cancelar renovación</button>' : '') + '</div></div>' : '') +
      '</section>';
  }

  function tablaMembresias(lista) {
    return '<div class="tabla-contenedor"><table class="tabla tabla-apilable"><thead><tr><th scope="col">Plan</th><th scope="col">Vigencia</th><th scope="col" class="num">Valor</th><th scope="col">Estado</th></tr></thead><tbody>' +
      lista.map(function (m) {
        return '<tr><td data-etiqueta="Plan">' + esc(m.tipo) + '</td><td data-etiqueta="Vigencia">' + U.formatoFecha(m.fechaInicio) + ' – ' + U.formatoFecha(m.fechaFin) + '</td>' +
          '<td data-etiqueta="Valor" class="num">' + U.formatoCOP(m.precio) + '</td><td data-etiqueta="Estado">' + V.insignia(DB.membresias.estadoDe(m)) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function tablaPagos(lista) {
    return '<div class="tabla-contenedor"><table class="tabla tabla-apilable"><thead><tr><th scope="col">Recibo</th><th scope="col">Fecha</th><th scope="col">Método</th><th scope="col" class="num">Monto</th><th scope="col"><span class="solo-lectores">Acciones</span></th></tr></thead><tbody>' +
      lista.map(function (p) {
        return '<tr><td data-etiqueta="Recibo"><b>' + esc(p.numeroRecibo) + '</b></td><td data-etiqueta="Fecha">' + U.formatoFecha(p.fechaPago) + '</td>' +
          '<td data-etiqueta="Método">' + esc(p.metodoPago) + '</td><td data-etiqueta="Monto" class="num' + (p.monto < 0 ? ' monto-negativo' : '') + '">' + U.formatoCOP(p.monto) + '</td>' +
          '<td class="celda-accion"><button type="button" class="btn btn-secundario btn-sm" data-recibo="' + esc(p.id) + '">Recibo</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function bloqueClasesUsuario(u, ins) {
    const disponibles = DB.clases.todos().filter(function (cl) { return !ins.some(function (i) { return i.claseId === cl.id; }); });
    return '<section class="tarjeta panel"><h2>Clases inscritas</h2>' +
      (ins.length ? '<ul class="lista-simple">' + ins.map(function (i) {
        const cl = DB.clases.porId(i.claseId);
        return '<li><span>' + ic('calendario', 16) + ' ' + esc(cl ? cl.nombre : '—') + '</span>' +
          (can('inscripciones.cancelar') ? '<span class="empuje"><button type="button" class="btn btn-enlace btn-enlace-peligro" data-quitar="' + esc(i.claseId) + '">Quitar</button></span>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="texto-suave">No está inscrito(a) en clases.</p>') +
      (can('inscripciones.crear') && disponibles.length && u.estado === 'activo'
        ? '<form id="form-inscribir" class="fila-acciones"><label class="solo-lectores" for="f-clase">Clase</label><select id="f-clase" name="clase" class="selector">' +
          disponibles.map(function (cl) { return '<option value="' + esc(cl.id) + '">' + esc(cl.nombre) + ' (' + Gym.clases.cuposLibres(cl) + ' cupos)</option>'; }).join('') +
          '</select><button class="btn btn-secundario btn-sm" type="submit">Inscribir</button></form>' : '') +
      '</section>';
  }

  function abrirCancelacionStaff(u, membresiaId) {
    const ev = Gym.membresias.evaluarCancelacion(u.id, membresiaId);
    if (!ev.ok) { Gym.ui.toast(ev.error, 'error'); return; }
    const m = DB.membresias.porId(membresiaId);
    const form = V.formulario('<p>Cancelar el plan <b>' + esc(m.tipo) + '</b> de ' + esc(u.nombre) + '.</p>' +
      '<dl class="resumen"><div><dt>Reembolso</dt><dd>' + (ev.reembolso ? U.formatoCOP(ev.reembolso) : 'Sin reembolso') + '</dd></div></dl>' +
      '<p class="texto-suave">' + esc(ev.motivoReembolso) + '</p>' + V.campo('motivo', 'Motivo', '', 'maxlength="120" placeholder="Ej.: solicitud del cliente"'));
    Gym.ui.modal.abrir({
      titulo: 'Cancelar membresía', contenido: form,
      acciones: [{ texto: 'Volver', clase: 'btn-secundario' }, { texto: 'Cancelar membresía', clase: 'btn-peligro', alPulsar: function () {
        const r = Gym.membresias.cancelar(u.id, membresiaId, form.elements.motivo.value || 'Cancelada en recepción', { registradoPor: yo() });
        if (!r.ok) { Gym.ui.toast(r.error, 'error'); return false; }
        Gym.actividad.bitacora('membresias', 'Canceló el plan ' + m.tipo + ' de ' + u.nombre + (r.reembolso ? ' con reembolso de ' + U.formatoCOP(r.reembolso) : '') + '.', u.id);
        Gym.ui.toast('Membresía cancelada.', 'exito');
        refrescar();
      } }]
    });
  }

  /* =======================================================================
     4. CONTROL DE ACCESO (búsqueda por cédula + código temporal)
     ======================================================================= */

  /** Decide si la persona puede entrar y por qué. */
  function validarAcceso(cedula) {
    const u = DB.usuarios.porCedula(cedula);
    if (!u) return { permitido: false, motivo: 'No hay ningún usuario con la cédula ' + cedula + '.' };
    if (u.estado !== 'activo') return { u: u, permitido: false, motivo: 'La cuenta está desactivada.' };
    if (u.rolId !== 'cliente') return { u: u, permitido: true, motivo: 'Personal del gimnasio.' };
    const s = situacion(u);
    if (ACTIVOS.indexOf(s.estado) > -1) return { u: u, s: s, permitido: true, motivo: s.estado === 'por_vencer' ? 'Membresía por vencer: recuérdale renovar.' : 'Membresía vigente.' };
    const motivos = { vencida: 'La membresía venció el ' + (s.m ? U.formatoFecha(s.m.fechaFin) : '') + '.', cancelada: 'La membresía fue cancelada.',
      sin_membresia: 'No tiene membresía.' };
    return { u: u, s: s, permitido: false, motivo: (motivos[s.estado] || 'Membresía no vigente.') + (s.prog ? ' Tiene una renovación desde el ' + U.formatoFecha(s.prog.fechaInicio) + '.' : '') };
  }

  let temporizador = null;

  function vistaAcceso(c, params) {
    clearInterval(temporizador);
    const hoy = U.hoyISO();
    const deHoy = DB.accesos.buscar(function (a) { return a.fecha === hoy; }).sort(function (a, b) { return a.hora < b.hora ? 1 : -1; });
    const ok = deHoy.filter(function (a) { return a.resultado === 'permitido'; }).length;

    c.innerHTML =
      V.cabecera('Control de acceso', 'Busca por cédula, valida la membresía y confirma el ingreso.') +
      '<div class="rejilla-acceso">' +
        '<div class="columna">' +
          '<section class="tarjeta panel acceso-buscador"><form id="f-acceso" class="formulario" novalidate>' +
            '<div class="campo"><label for="f-cedula">Cédula del usuario</label>' +
            '<div class="fila-buscar"><input id="f-cedula" name="cedula" class="input-grande" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="Ej.: 1017123404" value="' + esc(params.cedula || '') + '">' +
            '<button type="submit" class="btn btn-primario">Buscar</button></div>' +
            '<p class="campo-error" data-error="cedula" hidden></p></div></form>' +
            '<p class="campo-ayuda">Prueba: 1017123404 (vigente), 1017123405 (por vencer), 1017123406 (vencida), 1017123408 (sin membresía).</p></section>' +
          '<div id="resultado" aria-live="polite"></div>' +
        '</div>' +
        '<div class="columna">' +
          '<div class="kpis">' + V.kpi('check', 'Ingresos hoy', ok, 'Permitidos') + V.kpi('alerta', 'Denegados hoy', deHoy.length - ok, 'Sin membresía vigente') + '</div>' +
          '<section class="tarjeta panel"><h2>Registro de hoy</h2>' + (deHoy.length ? '<ul class="lista-simple">' + deHoy.map(function (a) {
            const u = DB.usuarios.porId(a.usuarioId);
            return '<li><b class="hora">' + esc(a.hora) + '</b><span>' + esc(u ? u.nombre : '—') + '</span><span class="empuje">' +
              (a.resultado === 'permitido' ? '<span class="insignia insignia-exito">Permitido</span>' : '<span class="insignia insignia-peligro">Denegado</span>') + '</span></li>';
          }).join('') + '</ul>' : V.vacio('escudo', 'Aún no hay ingresos hoy.')) + '</section>' +
        '</div>' +
      '</div>';

    const form = c.querySelector('#f-acceso');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const ced = U.soloDigitos(form.elements.cedula.value);
      if (!U.esCedula(ced)) { V.mostrarErrores(form, { cedula: 'Escribe una cédula de 6 a 12 dígitos.' }); return; }
      V.mostrarErrores(form, {});
      pintarResultado(c, ced);
    });
    if (params.cedula) pintarResultado(c, U.soloDigitos(params.cedula));
    else form.elements.cedula.focus();
  }

  function pintarResultado(c, cedula) {
    clearInterval(temporizador);
    const r = validarAcceso(cedula);
    const zona = c.querySelector('#resultado');
    const hoy = U.hoyISO();
    if (!r.u) { zona.innerHTML = '<section class="tarjeta panel acceso-resultado denegado"><h2>' + ic('alerta', 22) + ' No encontrado</h2><p>' + esc(r.motivo) + '</p>' +
      (can('usuarios.crear') ? '<a class="btn btn-secundario" href="#/usuarios?nuevo=1">Registrar usuario</a>' : '') + '</section>'; return; }

    const u = r.u, s = r.s;
    const ultimo = DB.accesos.porUsuario(u.id).filter(function (a) { return a.resultado === 'permitido'; })
      .sort(function (a, b) { return (a.fecha + a.hora) < (b.fecha + b.hora) ? 1 : -1; })[0];
    const yaHoy = ultimo && ultimo.fecha === hoy;

    zona.innerHTML = '<section class="tarjeta panel acceso-resultado ' + (r.permitido ? 'permitido' : 'denegado') + '">' +
      '<div class="membresia-encabezado"><div><p class="texto-suave">C.C. ' + esc(u.cedula) + ' · ' + esc(NOMBRE_ROL(u.rolId)) + '</p><h2>' + esc(u.nombre) + '</h2></div>' +
        (s ? V.insignia(s.estado) : '') + '</div>' +
      (s && s.m ? '<dl class="datos-lista"><div><dt>Plan</dt><dd>' + esc(s.m.tipo) + '</dd></div><div><dt>Vigencia</dt><dd>' + U.formatoFecha(s.m.fechaInicio) + ' – ' + U.formatoFecha(s.m.fechaFin) + '</dd></div>' +
        '<div><dt>Días restantes</dt><dd>' + Math.max(0, U.diasEntre(hoy, s.m.fechaFin)) + '</dd></div><div><dt>Último ingreso</dt><dd>' + (ultimo ? U.formatoFecha(ultimo.fecha) + ' ' + ultimo.hora : '—') + '</dd></div></dl>' : '') +
      '<p class="acceso-veredicto">' + ic(r.permitido ? 'check' : 'alerta', 20) + '<span><b>' + (r.permitido ? 'Acceso permitido.' : 'Acceso denegado.') + '</b> ' + esc(r.motivo) + '</span></p>' +
      (yaHoy && r.permitido ? '<p class="texto-suave">Ya ingresó hoy a las ' + esc(ultimo.hora) + '.</p>' : '') +
      '<div class="fila-acciones">' +
        (r.permitido && can('acceso.confirmar') ? '<button type="button" class="btn btn-primario" id="confirmar">' + ic('escudo', 16) + 'Confirmar ingreso</button>' : '') +
        (!r.permitido && can('acceso.registrar') ? '<button type="button" class="btn btn-secundario" id="denegar">Registrar intento denegado</button>' : '') +
        (!r.permitido && u.rolId === 'cliente' && u.estado === 'activo' && can('membresias.crear') ? '<button type="button" class="btn btn-primario" id="vender">Vender membresía</button>' : '') +
        '<a class="btn btn-enlace" href="#/usuario?id=' + encodeURIComponent(u.id) + '">Ver ficha</a>' +
      '</div><div id="codigo"></div></section>';

    const hora = function () { return U.ahoraISO().slice(11, 16); };
    const bc = zona.querySelector('#confirmar');
    if (bc) bc.addEventListener('click', function () {
      const min = DB.config().codigoAccesoMinutos || 5;
      const codigo = U.generarCodigo(6);
      const expira = Date.now() + min * 60000;
      DB.accesos.crear({ usuarioId: u.id, fecha: hoy, hora: hora(), resultado: 'permitido', codigo: codigo, expiraCodigo: expira, registradoPor: yo() });
      Gym.actividad.bitacora('acceso', 'Confirmó el ingreso de ' + u.nombre + '.', u.id);
      bc.disabled = true;
      const caja = zona.querySelector('#codigo');
      caja.innerHTML = '<div class="codigo-acceso"><p>Código de acceso temporal</p><p class="codigo-grande">' + codigo + '</p><p class="texto-suave" id="cuenta"></p>' +
        '<p class="nota-simulada">' + ic('info', 16) + 'Simulado: en el gimnasio se digitaría en el torniquete.</p></div>';
      const cuenta = caja.querySelector('#cuenta');
      const tic = function () {
        if (!document.body.contains(cuenta)) { clearInterval(temporizador); return; }
        const r2 = Math.max(0, Math.round((expira - Date.now()) / 1000));
        cuenta.textContent = r2 ? 'Vence en ' + Math.floor(r2 / 60) + ':' + String(r2 % 60).padStart(2, '0') : 'Código vencido';
        if (!r2) { clearInterval(temporizador); caja.querySelector('.codigo-grande').classList.add('vencido'); }
      };
      tic();
      temporizador = setInterval(tic, 1000);
      Gym.ui.toast('Ingreso de ' + u.nombre.split(' ')[0] + ' confirmado.', 'exito');
    });
    const bd = zona.querySelector('#denegar');
    if (bd) bd.addEventListener('click', function () {
      DB.accesos.crear({ usuarioId: u.id, fecha: hoy, hora: hora(), resultado: 'denegado', codigo: null, registradoPor: yo() });
      Gym.actividad.bitacora('acceso', 'Registró ingreso denegado de ' + u.nombre + ': ' + r.motivo, u.id);
      Gym.ui.toast('Intento denegado registrado.');
      Gym.router.ir('acceso', { cedula: u.cedula });     // repinta (también si ya estaba en esa ruta)
    });
    const bv = zona.querySelector('#vender');
    if (bv) bv.addEventListener('click', function () { abrirVenta(u.id, function () { setTimeout(function () { Gym.router.ir('acceso', { cedula: u.cedula }); }, 0); }); });
  }

  /* =======================================================================
     5. REGISTRO DE ACTIVIDADES (bitácora)
     ======================================================================= */

  const MODULOS = [
    { valor: '', texto: 'Todo' }, { valor: 'usuarios', texto: 'Usuarios' }, { valor: 'membresias', texto: 'Membresías' }, { valor: 'pagos', texto: 'Pagos' },
    { valor: 'acceso', texto: 'Acceso' }, { valor: 'clases', texto: 'Clases' }, { valor: 'inventario', texto: 'Inventario' }, { valor: 'calendario', texto: 'Calendario' },
    { valor: 'zonahumeda', texto: 'Zona húmeda' }, { valor: 'proteinas', texto: 'Proteínas' }, { valor: 'configuracion', texto: 'Configuración' }
  ];

  function vistaBitacora(c, params) {
    const modulo = MODULOS.some(function (m) { return m.valor === params.modulo; }) ? params.modulo || '' : '';
    const desde = /^\d{4}-\d{2}-\d{2}$/.test(params.desde || '') ? params.desde : '';
    const todo = Gym.actividad.global();
    const lista = todo.filter(function (a) { return (!modulo || a.modulo === modulo) && (!desde || a.fecha.slice(0, 10) >= desde); });
    const mostrar = lista.slice(0, 200);

    c.innerHTML =
      V.cabecera('Registro de actividades', 'Todo lo que pasa en el sistema: registros, pagos, ingresos y acciones del personal.') +
      '<div class="barra-herramientas">' +
        '<form class="buscador-form" id="f-bit"><label for="f-mod" class="texto-suave">Módulo</label><select id="f-mod" class="selector">' +
          MODULOS.map(function (m) { return '<option value="' + m.valor + '"' + (m.valor === modulo ? ' selected' : '') + '>' + m.texto + '</option>'; }).join('') +
        '</select><label for="f-desde" class="texto-suave">Desde</label><input id="f-desde" type="date" class="selector" value="' + esc(desde) + '"></form>' +
        '<span class="texto-suave">' + lista.length + ' registro(s)' + (lista.length > 200 ? ' · mostrando 200' : '') + '</span></div>' +
      '<section class="tarjeta panel">' + (mostrar.length ? '<ol class="linea-tiempo">' + mostrar.map(itemBitacora).join('') + '</ol>' : V.vacio('actividad', 'No hay registros con esos filtros.')) + '</section>';

    const aplicar = function () {
      const p = {};
      if (c.querySelector('#f-mod').value) p.modulo = c.querySelector('#f-mod').value;
      if (c.querySelector('#f-desde').value) p.desde = c.querySelector('#f-desde').value;
      Gym.router.ir('bitacora', p);
    };
    c.querySelector('#f-mod').addEventListener('change', aplicar);
    c.querySelector('#f-desde').addEventListener('change', aplicar);
  }

  /* =======================================================================
     REGISTRO DE RUTAS
     ======================================================================= */
  const R = Gym.router.registrar;
  const staff = function (permiso) { return function () { return esStaff() && can(permiso); }; };
  R('inicio',     { titulo: 'Panel administrativo', puede: staff('dashboard.leer'), render: vistaInicio });
  R('membresias', { titulo: 'Membresías',           puede: staff('membresias.leer'), render: vistaMembresias });
  R('usuarios',   { titulo: 'Usuarios y clientes',  puede: staff('usuarios.leer'), render: vistaUsuarios });
  R('usuario',    { titulo: 'Ficha de usuario',     puede: staff('usuarios.leer'), render: vistaUsuario });
  R('acceso',     { titulo: 'Control de acceso',    puede: staff('acceso.validar'), render: vistaAcceso });
  R('bitacora',   { titulo: 'Registro de actividades', puede: staff('actividad.leer'), render: vistaBitacora });

  Gym.gestion = { abrirVenta: abrirVenta, enlaceUsuario: enlaceUsuario, itemBitacora: itemBitacora };
})();
