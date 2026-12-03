/**
 * js/modules/operacion.js
 * -------------------------------------------------------------------------
 * Panel de administración (Fase 4) — operación del gimnasio
 * (módulos del mapa de navegación):
 *
 *   #/inventario    Inventario Gym: equipos, suplementos e insumos, estado y disponibilidad
 *   #/calendario    Calendario de pendientes: tareas, recordatorios y mantenimiento
 *   #/zona-humeda   Seguimiento de zona húmeda: uso, limpieza y mantenimiento
 *   #/proteinas     Listado de proteínas (vista de gestión para el personal)
 *   #/clases        Clases y horarios (vista de gestión para el personal)
 *
 * Permisos: el Personal crea y edita; solo el Administrador elimina
 * (y es el único que crea/edita clases y productos).
 * Proteínas y clases son las mismas colecciones que ve el cliente: un
 * cambio de precio, cupo u horario aparece de inmediato en su portal.
 * -------------------------------------------------------------------------
 */
(function () {
  'use strict';

  const U = Gym.utils;
  const DB = Gym.db;
  const V = Gym.ui.v;
  const ic = Gym.ui.icono;
  const esc = V.esc;
  const can = function (p) { return Gym.permissions.can(p); };
  function yo() { return Gym.auth.sesion().usuarioId; }
  function esStaff() { return Gym.auth.sesion().rolId !== 'cliente'; }
  function refrescar() { if (Gym.shell) Gym.shell.actualizar(); Gym.router.refrescar(); }

  /** Personal y administradores activos (para elegir responsable). */
  function personal() {
    return DB.usuarios.buscar(function (u) { return u.rolId !== 'cliente' && u.estado === 'activo'; })
      .map(function (u) { return { valor: u.id, texto: u.nombre }; });
  }

  /** Confirmación genérica de eliminación. */
  function confirmarEliminar(que, alAceptar) {
    Gym.ui.modal.confirmar({ titulo: 'Eliminar', mensaje: '¿Eliminar «' + que + '»? Esta acción no se puede deshacer.', textoAceptar: 'Eliminar', peligro: true })
      .then(function (si) { if (si) alAceptar(); });
  }

  /** Abre un formulario en un modal; `guardar(datos, form)` devuelve {ok} o {ok:false, errores}. */
  function modalFormulario(titulo, html, guardar, textoBoton) {
    const form = V.formulario(html);
    Gym.ui.modal.abrir({
      titulo: titulo, contenido: form,
      acciones: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: textoBoton || 'Guardar', clase: 'btn-primario', alPulsar: function () {
        const r = guardar(V.leer(form), form);
        if (!r.ok) { V.mostrarErrores(form, r.errores || {}); if (r.error) Gym.ui.toast(r.error, 'error'); return false; }
        refrescar();
      } }]
    });
    return form;
  }

  /* =======================================================================
     1. INVENTARIO GYM
     ======================================================================= */

  const TIPOS_INV = { equipo: 'Equipo', suplemento: 'Suplemento', insumo: 'Insumo' };
  const ESTADOS_EQUIPO = ['Operativo', 'En mantenimiento', 'Fuera de servicio'];
  const inv = DB.col('inventario');

  /** Estado de suplementos e insumos: se calcula con la cantidad y el mínimo. */
  function estadoConsumible(cantidad, minimo) {
    if (cantidad <= 0) return 'Agotado';
    return cantidad <= minimo ? 'Bajo stock' : 'Disponible';
  }
  function claseEstado(e) {
    return { 'Operativo': 'insignia-exito', 'Disponible': 'insignia-exito', 'En mantenimiento': 'insignia-aviso', 'Bajo stock': 'insignia-aviso',
             'Fuera de servicio': 'insignia-peligro', 'Agotado': 'insignia-peligro' }[e] || 'insignia-neutra';
  }

  function vistaInventario(c, params) {
    const tipo = TIPOS_INV[params.tipo] ? params.tipo : '';
    const q = U.normalizar(params.q || '');
    const todos = inv.todos();
    const lista = todos.filter(function (i) { return (!tipo || i.tipo === tipo) && (!q || U.normalizar(i.nombre).indexOf(q) > -1); })
      .sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });
    const equipos = todos.filter(function (i) { return i.tipo === 'equipo'; });
    const alertas = todos.filter(function (i) { return ['Bajo stock', 'Agotado'].indexOf(i.estado) > -1; }).length;
    const editar = can('inventario.editar');

    c.innerHTML =
      V.cabecera('Inventario Gym', 'Equipos, suplementos e insumos del gimnasio.',
        can('inventario.crear') ? '<button type="button" class="btn btn-primario" id="nuevo">' + ic('caja', 16) + 'Registrar ítem</button>' : '') +
      '<div class="kpis kpis-auto">' +
        V.kpi('caja', 'Ítems registrados', todos.length, todos.reduce(function (s, i) { return s + (+i.cantidad || 0); }, 0) + ' unidades') +
        V.kpi('check', 'Equipos operativos', equipos.filter(function (e) { return e.estado === 'Operativo'; }).length + ' / ' + equipos.length, 'Del total de equipos') +
        V.kpi('engranaje', 'En mantenimiento', equipos.filter(function (e) { return e.estado !== 'Operativo'; }).length, 'O fuera de servicio') +
        V.kpi('alerta', 'Bajo stock o agotado', alertas, 'Suplementos e insumos', alertas ? 'kpi-aviso' : '') +
      '</div>' +
      '<div class="barra-herramientas">' +
        V.pastillas('inventario', 'tipo', [{ valor: '', texto: 'Todo' }, { valor: 'equipo', texto: 'Equipos' }, { valor: 'suplemento', texto: 'Suplementos' }, { valor: 'insumo', texto: 'Insumos' }], tipo, { q: params.q }) +
        '<form class="buscador-form" id="f-buscar" role="search"><label class="solo-lectores" for="f-q">Buscar</label>' +
        '<input id="f-q" class="selector" type="search" placeholder="Buscar ítem" value="' + esc(params.q || '') + '"></form></div>' +
      '<section class="tarjeta panel">' + (lista.length ?
        '<div class="tabla-contenedor"><table class="tabla tabla-apilable"><caption class="solo-lectores">Inventario</caption><thead><tr><th scope="col">Ítem</th><th scope="col">Tipo</th>' +
        '<th scope="col" class="num">Cantidad</th><th scope="col">Estado</th><th scope="col"><span class="solo-lectores">Acciones</span></th></tr></thead><tbody>' +
        lista.map(function (i) {
          return '<tr><td data-etiqueta="Ítem"><b>' + esc(i.nombre) + '</b>' + (i.notas ? '<small class="texto-suave bloque">' + esc(i.notas) + '</small>' : '') + '</td>' +
            '<td data-etiqueta="Tipo">' + TIPOS_INV[i.tipo] + '</td>' +
            '<td data-etiqueta="Cantidad" class="num">' + (editar
              ? '<span class="ajuste"><button type="button" class="btn-icono btn-mini" data-ajuste="-1" data-id="' + esc(i.id) + '" aria-label="Restar uno a ' + esc(i.nombre) + '">−</button>' +
                '<b>' + i.cantidad + '</b><button type="button" class="btn-icono btn-mini" data-ajuste="1" data-id="' + esc(i.id) + '" aria-label="Sumar uno a ' + esc(i.nombre) + '">+</button></span>'
              : i.cantidad) + '</td>' +
            '<td data-etiqueta="Estado"><span class="insignia ' + claseEstado(i.estado) + '">' + esc(i.estado) + '</span></td>' +
            '<td class="celda-accion">' + (editar ? '<button type="button" class="btn btn-secundario btn-sm" data-editar="' + esc(i.id) + '">Editar</button>' : '') +
              (can('inventario.eliminar') ? '<button type="button" class="btn btn-enlace btn-enlace-peligro" data-eliminar="' + esc(i.id) + '">Eliminar</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : V.vacio('caja', 'No hay ítems que coincidan.')) + '</section>';

    c.querySelector('#f-buscar').addEventListener('submit', function (e) {
      e.preventDefault();
      const v = U.limpiar(c.querySelector('#f-q').value);
      Gym.router.ir('inventario', Object.assign(tipo ? { tipo: tipo } : {}, v ? { q: v } : {}));
    });
    const bn = c.querySelector('#nuevo');
    if (bn) bn.addEventListener('click', function () { formInventario(null, tipo); });
    c.querySelectorAll('[data-editar]').forEach(function (b) { b.addEventListener('click', function () { formInventario(inv.porId(b.getAttribute('data-editar'))); }); });
    c.querySelectorAll('[data-ajuste]').forEach(function (b) {
      b.addEventListener('click', function () {
        const i = inv.porId(b.getAttribute('data-id'));
        const n = Math.max(0, (+i.cantidad || 0) + (+b.getAttribute('data-ajuste')));
        const cambios = { cantidad: n };
        if (i.tipo !== 'equipo') cambios.estado = estadoConsumible(n, i.minimo != null ? i.minimo : (DB.config().stockMinimo || 3));
        inv.actualizar(i.id, cambios);
        Gym.actividad.bitacora('inventario', 'Ajustó ' + i.nombre + ': ' + i.cantidad + ' → ' + n + '.');
        refrescar();
      });
    });
    c.querySelectorAll('[data-eliminar]').forEach(function (b) {
      b.addEventListener('click', function () {
        const i = inv.porId(b.getAttribute('data-eliminar'));
        confirmarEliminar(i.nombre, function () { inv.eliminar(i.id); Gym.actividad.bitacora('inventario', 'Eliminó ' + i.nombre + ' del inventario.'); refrescar(); });
      });
    });
  }

  function formInventario(item, tipoInicial) {
    const i = item || { tipo: tipoInicial || 'equipo', cantidad: 1, estado: 'Operativo', minimo: DB.config().stockMinimo || 3 };
    const form = modalFormulario(item ? 'Editar ítem' : 'Registrar ítem',
      V.campo('nombre', 'Nombre', i.nombre, 'maxlength="80" required') +
      '<div class="fila-doble">' + V.campoSelect('tipo', 'Tipo', Object.keys(TIPOS_INV).map(function (k) { return { valor: k, texto: TIPOS_INV[k] }; }), i.tipo) +
        V.campo('cantidad', 'Cantidad', i.cantidad, 'type="number" min="0" max="9999" required') + '</div>' +
      '<div data-solo="equipo">' + V.campoSelect('estado', 'Estado del equipo', ESTADOS_EQUIPO, ESTADOS_EQUIPO.indexOf(i.estado) > -1 ? i.estado : 'Operativo') + '</div>' +
      '<div data-solo="consumible">' + V.campo('minimo', 'Stock mínimo', i.minimo != null ? i.minimo : 3, 'type="number" min="0" max="999"',
        'Por debajo de este número el ítem aparece como «Bajo stock».') + '</div>' +
      V.campoArea('notas', 'Notas <span class="opcional">(opcional)</span>', i.notas, 'maxlength="200"'),
      function (d) {
        const errores = {};
        const nombre = U.limpiar(d.nombre);
        const cantidad = parseInt(d.cantidad, 10);
        const minimo = parseInt(d.minimo, 10);
        if (nombre.length < 2) errores.nombre = 'Escribe el nombre del ítem.';
        if (isNaN(cantidad) || cantidad < 0) errores.cantidad = 'La cantidad debe ser 0 o más.';
        if (d.tipo !== 'equipo' && (isNaN(minimo) || minimo < 0)) errores.minimo = 'El mínimo debe ser 0 o más.';
        if (Object.keys(errores).length) return { ok: false, errores: errores };
        const datos = { nombre: nombre, tipo: d.tipo, cantidad: cantidad, notas: U.limpiar(d.notas),
          estado: d.tipo === 'equipo' ? d.estado : estadoConsumible(cantidad, minimo), minimo: d.tipo === 'equipo' ? null : minimo };
        if (item) { inv.actualizar(item.id, datos); Gym.actividad.bitacora('inventario', 'Editó ' + nombre + ' (' + datos.estado + ', ' + cantidad + ' u.).'); }
        else { inv.crear(datos); Gym.actividad.bitacora('inventario', 'Registró ' + nombre + ' en el inventario.'); }
        Gym.ui.toast('Inventario actualizado.', 'exito');
        return { ok: true };
      });
    // Muestra el campo que corresponde al tipo
    const alternar = function () {
      const eq = form.elements.tipo.value === 'equipo';
      form.querySelector('[data-solo="equipo"]').hidden = !eq;
      form.querySelector('[data-solo="consumible"]').hidden = eq;
    };
    form.elements.tipo.addEventListener('change', alternar);
    alternar();
  }

  /* =======================================================================
     2. CALENDARIO DE PENDIENTES
     ======================================================================= */

  const TIPOS_TAREA = { tarea: 'Tarea', mantenimiento: 'Mantenimiento', recordatorio: 'Recordatorio' };
  const tareas = DB.col('tareas');

  function vistaCalendario(c, params) {
    const hoy = U.hoyISO();
    const mes = /^\d{4}-\d{2}$/.test(params.mes || '') ? params.mes : hoy.slice(0, 7);
    const tipo = TIPOS_TAREA[params.tipo] ? params.tipo : '';
    const todas = tareas.todos().filter(function (t) { return !tipo || t.tipo === tipo; });
    const primerDia = mes + '-01';
    const desplaz = U.DIAS_SEMANA.indexOf(U.diaSemana(primerDia));           // lunes = 0
    const diasMes = new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate();
    // "2026-11" ± n meses (se parte del día 1 para que no se salte meses cortos)
    const mover = function (n) { const f = new Date(primerDia + 'T12:00:00'); f.setMonth(f.getMonth() + n); return f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0'); };
    let titulo = new Date(primerDia + 'T12:00:00').toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
    titulo = titulo.charAt(0).toUpperCase() + titulo.slice(1);

    const celdas = [];
    for (let i = 0; i < desplaz; i++) celdas.push('<div class="cal-dia fuera" aria-hidden="true"></div>');
    for (let d = 1; d <= diasMes; d++) {
      const f = mes + '-' + String(d).padStart(2, '0');
      const delDia = todas.filter(function (t) { return t.fecha === f; });
      celdas.push('<div class="cal-dia' + (f === hoy ? ' es-hoy' : '') + '"><span class="cal-num">' + d + '</span>' +
        delDia.map(function (t) {
          const atrasada = t.estado !== 'hecha' && t.fecha < hoy;
          return '<button type="button" class="cal-tarea tipo-' + esc(t.tipo) + (t.estado === 'hecha' ? ' hecha' : '') + (atrasada ? ' atrasada' : '') +
            '" data-tarea="' + esc(t.id) + '" title="' + esc(t.titulo) + '">' + esc(t.titulo) + '</button>';
        }).join('') + '</div>');
    }

    const pendientes = todas.filter(function (t) { return t.estado !== 'hecha'; }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
    const hechas = todas.filter(function (t) { return t.estado === 'hecha'; }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).slice(0, 5);

    c.innerHTML =
      V.cabecera('Calendario de pendientes', 'Tareas, recordatorios y mantenimientos del equipo.',
        can('calendario.crear') ? '<button type="button" class="btn btn-primario" id="nueva">' + ic('calendario', 16) + 'Nueva tarea</button>' : '') +
      '<div class="barra-herramientas">' +
        V.pastillas('calendario', 'tipo', [{ valor: '', texto: 'Todo' }, { valor: 'tarea', texto: 'Tareas' }, { valor: 'mantenimiento', texto: 'Mantenimiento' }, { valor: 'recordatorio', texto: 'Recordatorios' }], tipo, { mes: mes }) +
      '</div>' +
      '<div class="rejilla-calendario">' +
        '<section class="tarjeta panel" aria-labelledby="t-mes"><div class="panel-titulo">' +
          '<a class="btn-icono" href="#/calendario?mes=' + mover(-1) + (tipo ? '&tipo=' + tipo : '') + '" aria-label="Mes anterior">‹</a>' +
          '<h2 id="t-mes">' + titulo + '</h2>' +
          '<a class="btn-icono" href="#/calendario?mes=' + mover(1) + (tipo ? '&tipo=' + tipo : '') + '" aria-label="Mes siguiente">›</a></div>' +
          '<div class="cal-cabecera">' + U.DIAS_SEMANA.map(function (d) { return '<span>' + d.slice(0, 3) + '</span>'; }).join('') + '</div>' +
          '<div class="cal-rejilla">' + celdas.join('') + '</div>' +
          '<ul class="leyenda"><li><span class="leyenda-muestra tipo-tarea"></span>Tarea</li><li><span class="leyenda-muestra tipo-mantenimiento"></span>Mantenimiento</li>' +
          '<li><span class="leyenda-muestra tipo-recordatorio"></span>Recordatorio</li></ul>' +
        '</section>' +
        '<div class="columna">' +
          '<section class="tarjeta panel"><h2>Pendientes (' + pendientes.length + ')</h2>' + (pendientes.length ? '<ul class="lista-tareas">' + pendientes.map(itemTarea).join('') + '</ul>' : V.vacio('check', 'No hay pendientes.')) + '</section>' +
          (hechas.length ? '<section class="tarjeta panel"><h2>Hechas recientemente</h2><ul class="lista-tareas">' + hechas.map(itemTarea).join('') + '</ul></section>' : '') +
        '</div>' +
      '</div>';

    const bn = c.querySelector('#nueva');
    if (bn) bn.addEventListener('click', function () { formTarea(null); });
    c.querySelectorAll('[data-tarea]').forEach(function (b) { b.addEventListener('click', function () { formTarea(tareas.porId(b.getAttribute('data-tarea'))); }); });
    c.querySelectorAll('[data-hecha]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        const t = tareas.porId(chk.getAttribute('data-hecha'));
        tareas.actualizar(t.id, { estado: chk.checked ? 'hecha' : 'pendiente' });
        Gym.actividad.bitacora('calendario', (chk.checked ? 'Completó: ' : 'Reabrió: ') + t.titulo + '.');
        refrescar();
      });
    });
  }

  function itemTarea(t) {
    const hoy = U.hoyISO();
    const atrasada = t.estado !== 'hecha' && t.fecha < hoy;
    const resp = DB.usuarios.porId(t.responsableId);
    return '<li class="tarea' + (t.estado === 'hecha' ? ' hecha' : '') + '">' +
      (can('calendario.editar') ? '<input type="checkbox" data-hecha="' + esc(t.id) + '"' + (t.estado === 'hecha' ? ' checked' : '') + ' aria-label="Marcar «' + esc(t.titulo) + '» como hecha">' : '') +
      '<div><button type="button" class="btn-enlace tarea-titulo" data-tarea="' + esc(t.id) + '">' + esc(t.titulo) + '</button>' +
      '<p class="texto-suave">' + TIPOS_TAREA[t.tipo] + ' · ' + U.formatoFecha(t.fecha) + (resp ? ' · ' + esc(resp.nombre.split(' ')[0]) : '') + '</p></div>' +
      (atrasada ? '<span class="insignia insignia-peligro">Atrasada</span>' : t.fecha === hoy && t.estado !== 'hecha' ? '<span class="insignia insignia-aviso">Hoy</span>' : '') + '</li>';
  }

  function formTarea(t) {
    const editable = t ? can('calendario.editar') : can('calendario.crear');
    if (!editable) return;
    const x = t || { tipo: 'tarea', fecha: U.hoyISO(), estado: 'pendiente', responsableId: yo() };
    const form = modalFormulario(t ? 'Editar tarea' : 'Nueva tarea',
      V.campo('titulo', 'Título', x.titulo, 'maxlength="80" required') +
      '<div class="fila-doble">' + V.campoSelect('tipo', 'Tipo', Object.keys(TIPOS_TAREA).map(function (k) { return { valor: k, texto: TIPOS_TAREA[k] }; }), x.tipo) +
        V.campo('fecha', 'Fecha', x.fecha, 'type="date" required') + '</div>' +
      '<div class="fila-doble">' + V.campoSelect('responsableId', 'Responsable', personal(), x.responsableId) +
        V.campoSelect('estado', 'Estado', [{ valor: 'pendiente', texto: 'Pendiente' }, { valor: 'hecha', texto: 'Hecha' }], x.estado) + '</div>' +
      V.campoArea('notas', 'Notas <span class="opcional">(opcional)</span>', x.notas, 'maxlength="300"') +
      (t && can('calendario.eliminar') ? '<button type="button" class="btn btn-enlace btn-enlace-peligro" id="borrar-tarea">Eliminar tarea</button>' : ''),
      function (d) {
        const titulo = U.limpiar(d.titulo);
        const errores = {};
        if (titulo.length < 3) errores.titulo = 'Escribe un título (mínimo 3 caracteres).';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d.fecha)) errores.fecha = 'Elige una fecha.';
        if (Object.keys(errores).length) return { ok: false, errores: errores };
        const datos = { titulo: titulo, tipo: d.tipo, fecha: d.fecha, responsableId: d.responsableId, estado: d.estado, notas: U.limpiar(d.notas) };
        if (t) { tareas.actualizar(t.id, datos); Gym.actividad.bitacora('calendario', 'Editó la tarea «' + titulo + '».'); }
        else { tareas.crear(datos); Gym.actividad.bitacora('calendario', 'Programó «' + titulo + '» para el ' + U.formatoFecha(d.fecha) + '.'); }
        return { ok: true };
      });
    const borrar = form.querySelector('#borrar-tarea');
    if (borrar) borrar.addEventListener('click', function () {
      Gym.ui.modal.cerrar(form.closest('dialog'));
      confirmarEliminar(t.titulo, function () { tareas.eliminar(t.id); Gym.actividad.bitacora('calendario', 'Eliminó la tarea «' + t.titulo + '».'); refrescar(); });
    });
  }

  /* =======================================================================
     3. SEGUIMIENTO ZONA HÚMEDA
     ======================================================================= */

  const ZONAS = ['Sauna', 'Turco', 'Jacuzzi'];
  const TIPOS_ZH = { uso: 'Uso', limpieza: 'Limpieza', mantenimiento: 'Mantenimiento' };
  const zh = DB.col('zonaHumeda');

  function vistaZonaHumeda(c, params) {
    const hoy = U.hoyISO();
    const zona = ZONAS.indexOf(params.zona) > -1 ? params.zona : '';
    const tipo = TIPOS_ZH[params.tipo] ? params.tipo : '';
    const registros = zh.todos().sort(function (a, b) { return (a.fecha + a.hora) < (b.fecha + b.hora) ? 1 : -1; });
    const ultimo = function (z, t) { return registros.find(function (r) { return r.zona === z && r.tipo === t; }); };
    const lista = registros.filter(function (r) { return (!zona || r.zona === zona) && (!tipo || r.tipo === tipo); }).slice(0, 60);

    c.innerHTML =
      V.cabecera('Seguimiento zona húmeda', 'Registro de uso, limpieza y mantenimiento de sauna, turco y jacuzzi.',
        can('zonahumeda.crear') ? '<button type="button" class="btn btn-primario" data-registrar="">' + ic('gota', 16) + 'Nuevo registro</button>' : '') +
      '<div class="rejilla-zonas">' + ZONAS.map(function (z) {
        const l = ultimo(z, 'limpieza'), m = ultimo(z, 'mantenimiento');
        const personasHoy = registros.filter(function (r) { return r.zona === z && r.tipo === 'uso' && r.fecha === hoy; }).reduce(function (s, r) { return s + (+r.personas || 0); }, 0);
        const limpiaHoy = l && l.fecha === hoy;
        return '<section class="tarjeta panel zona"><div class="membresia-encabezado"><h2>' + z + '</h2>' +
          (limpiaHoy ? '<span class="insignia insignia-exito">Limpia hoy</span>' : '<span class="insignia insignia-aviso">Limpieza pendiente</span>') + '</div>' +
          '<dl class="datos-lista"><div><dt>Última limpieza</dt><dd>' + (l ? U.formatoFecha(l.fecha) + ' ' + esc(l.hora) : '—') + '</dd></div>' +
          '<div><dt>Último mantenimiento</dt><dd>' + (m ? U.formatoFecha(m.fecha) : '—') + '</dd></div>' +
          '<div><dt>Personas hoy</dt><dd>' + personasHoy + '</dd></div></dl>' +
          (can('zonahumeda.crear') ? '<div class="fila-acciones"><button type="button" class="btn btn-secundario btn-sm" data-registrar="' + z + '">Registrar</button></div>' : '') +
          '</section>';
      }).join('') + '</div>' +
      '<div class="barra-herramientas">' +
        V.pastillas('zona-humeda', 'zona', [{ valor: '', texto: 'Todas' }].concat(ZONAS.map(function (z) { return { valor: z, texto: z }; })), zona, { tipo: tipo }) +
        V.pastillas('zona-humeda', 'tipo', [{ valor: '', texto: 'Todo' }, { valor: 'uso', texto: 'Uso' }, { valor: 'limpieza', texto: 'Limpieza' }, { valor: 'mantenimiento', texto: 'Mantenimiento' }], tipo, { zona: zona }) +
      '</div>' +
      '<section class="tarjeta panel"><h2>Registros</h2>' + (lista.length ?
        '<div class="tabla-contenedor"><table class="tabla tabla-apilable"><thead><tr><th scope="col">Fecha</th><th scope="col">Zona</th><th scope="col">Tipo</th>' +
        '<th scope="col">Responsable</th><th scope="col">Detalle</th><th scope="col"><span class="solo-lectores">Acciones</span></th></tr></thead><tbody>' +
        lista.map(function (r) {
          return '<tr><td data-etiqueta="Fecha">' + U.formatoFecha(r.fecha) + ' · ' + esc(r.hora) + '</td><td data-etiqueta="Zona">' + esc(r.zona) + '</td>' +
            '<td data-etiqueta="Tipo"><span class="insignia ' + (r.tipo === 'limpieza' ? 'insignia-info' : r.tipo === 'mantenimiento' ? 'insignia-aviso' : 'insignia-neutra') + '">' + TIPOS_ZH[r.tipo] + '</span></td>' +
            '<td data-etiqueta="Responsable">' + esc(V.nombreDe(r.responsableId)) + '</td>' +
            '<td data-etiqueta="Detalle">' + (r.tipo === 'uso' && r.personas ? r.personas + ' persona(s). ' : '') + esc(r.notas || '') + '</td>' +
            '<td class="celda-accion">' + (can('zonahumeda.eliminar') ? '<button type="button" class="btn btn-enlace btn-enlace-peligro" data-eliminar="' + esc(r.id) + '">Eliminar</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : V.vacio('gota', 'No hay registros con esos filtros.')) + '</section>';

    c.querySelectorAll('[data-registrar]').forEach(function (b) { b.addEventListener('click', function () { formZona(b.getAttribute('data-registrar')); }); });
    c.querySelectorAll('[data-eliminar]').forEach(function (b) {
      b.addEventListener('click', function () {
        const r = zh.porId(b.getAttribute('data-eliminar'));
        confirmarEliminar(TIPOS_ZH[r.tipo] + ' de ' + r.zona + ' (' + U.formatoFecha(r.fecha) + ')', function () {
          zh.eliminar(r.id); Gym.actividad.bitacora('zonahumeda', 'Eliminó un registro de ' + r.zona + '.'); refrescar();
        });
      });
    });
  }

  function formZona(zonaInicial) {
    const form = modalFormulario('Registro de zona húmeda',
      '<div class="fila-doble">' + V.campoSelect('zona', 'Zona', ZONAS, zonaInicial || 'Sauna') +
        V.campoSelect('tipo', 'Tipo', Object.keys(TIPOS_ZH).map(function (k) { return { valor: k, texto: TIPOS_ZH[k] }; }), 'limpieza') + '</div>' +
      '<div class="fila-doble">' + V.campo('fecha', 'Fecha', U.hoyISO(), 'type="date" required') + V.campo('hora', 'Hora', U.ahoraISO().slice(11, 16), 'type="time" required') + '</div>' +
      '<div data-solo="uso">' + V.campo('personas', 'Personas', 1, 'type="number" min="1" max="60"') + '</div>' +
      V.campoArea('notas', 'Notas', '', 'maxlength="200" placeholder="Ej.: desinfección de bancas, nivel de cloro…"'),
      function (d) {
        const errores = {};
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d.fecha)) errores.fecha = 'Elige una fecha.';
        if (d.fecha > U.hoyISO()) errores.fecha = 'No se registran actividades futuras; usa el calendario de pendientes.';
        if (!/^\d{2}:\d{2}$/.test(d.hora)) errores.hora = 'Elige una hora.';
        const personas = parseInt(d.personas, 10);
        if (d.tipo === 'uso' && (isNaN(personas) || personas < 1)) errores.personas = 'Indica cuántas personas.';
        if (Object.keys(errores).length) return { ok: false, errores: errores };
        zh.crear({ zona: d.zona, tipo: d.tipo, fecha: d.fecha, hora: d.hora, responsableId: yo(), notas: U.limpiar(d.notas), personas: d.tipo === 'uso' ? personas : null });
        Gym.actividad.bitacora('zonahumeda', 'Registró ' + TIPOS_ZH[d.tipo].toLowerCase() + ' en ' + d.zona + '.');
        Gym.ui.toast('Registro guardado.', 'exito');
        return { ok: true };
      });
    const alternar = function () { form.querySelector('[data-solo="uso"]').hidden = form.elements.tipo.value !== 'uso'; };
    form.elements.tipo.addEventListener('change', alternar);
    alternar();
  }

  /* =======================================================================
     4. PROTEÍNAS (gestión). El cliente sigue viendo el catálogo de portal-cliente.js
     ======================================================================= */

  const prot = DB.col('proteinas');

  function vistaProteinasStaff(c) {
    const lista = prot.todos().sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });
    const editar = can('proteinas.editar');
    c.innerHTML =
      V.cabecera('Listado de proteínas', 'Productos de la tienda. Los cambios de precio y stock se ven de inmediato en el portal del cliente.',
        can('proteinas.crear') ? '<button type="button" class="btn btn-primario" id="nuevo">' + ic('frasco', 16) + 'Nuevo producto</button>' : '') +
      '<div class="kpis kpis-auto">' + V.kpi('frasco', 'Productos', lista.length, 'En catálogo') +
        V.kpi('caja', 'Unidades', lista.reduce(function (s, p) { return s + (+p.stock || 0); }, 0), 'En stock') +
        V.kpi('alerta', 'Agotados', lista.filter(function (p) { return !p.stock; }).length, 'Sin unidades') + '</div>' +
      '<section class="tarjeta panel"><div class="tabla-contenedor"><table class="tabla tabla-apilable"><thead><tr><th scope="col">Producto</th><th scope="col">Presentación</th>' +
      '<th scope="col" class="num">Precio</th><th scope="col" class="num">Stock</th><th scope="col"><span class="solo-lectores">Acciones</span></th></tr></thead><tbody>' +
      lista.map(function (p) {
        return '<tr><td data-etiqueta="Producto"><b>' + esc(p.nombre) + '</b><small class="texto-suave bloque">' + esc(p.marca) + '</small></td>' +
          '<td data-etiqueta="Presentación">' + esc(p.presentacion) + '</td><td data-etiqueta="Precio" class="num">' + U.formatoCOP(p.precio) + '</td>' +
          '<td data-etiqueta="Stock" class="num">' + (p.stock ? p.stock : '<span class="insignia insignia-peligro">Agotado</span>') + '</td>' +
          '<td class="celda-accion">' + (editar ? '<button type="button" class="btn btn-secundario btn-sm" data-editar="' + esc(p.id) + '">Editar</button>' : '') +
          (can('proteinas.eliminar') ? '<button type="button" class="btn btn-enlace btn-enlace-peligro" data-eliminar="' + esc(p.id) + '">Eliminar</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (editar ? '' : '<p class="nota-simulada">' + ic('info', 16) + 'Solo un Administrador modifica el catálogo.</p>') + '</section>';

    const bn = c.querySelector('#nuevo');
    if (bn) bn.addEventListener('click', function () { formProteina(null); });
    c.querySelectorAll('[data-editar]').forEach(function (b) { b.addEventListener('click', function () { formProteina(prot.porId(b.getAttribute('data-editar'))); }); });
    c.querySelectorAll('[data-eliminar]').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = prot.porId(b.getAttribute('data-eliminar'));
        confirmarEliminar(p.nombre, function () { prot.eliminar(p.id); Gym.actividad.bitacora('proteinas', 'Eliminó ' + p.nombre + ' del catálogo.'); refrescar(); });
      });
    });
  }

  function formProteina(p) {
    const x = p || { presentacion: '2 lb', precio: 150000, stock: 10 };
    modalFormulario(p ? 'Editar producto' : 'Nuevo producto',
      V.campo('nombre', 'Nombre', x.nombre, 'maxlength="80" required') +
      '<div class="fila-doble">' + V.campo('marca', 'Marca', x.marca, 'maxlength="40" required') + V.campo('presentacion', 'Presentación', x.presentacion, 'maxlength="20"') + '</div>' +
      '<div class="fila-doble">' + V.campo('precio', 'Precio (COP)', x.precio, 'type="number" min="0" step="1000" required') + V.campo('stock', 'Stock', x.stock, 'type="number" min="0" required') + '</div>',
      function (d) {
        const errores = {};
        const precio = parseInt(d.precio, 10), stock = parseInt(d.stock, 10);
        if (U.limpiar(d.nombre).length < 3) errores.nombre = 'Escribe el nombre.';
        if (U.limpiar(d.marca).length < 2) errores.marca = 'Escribe la marca.';
        if (isNaN(precio) || precio <= 0) errores.precio = 'El precio debe ser mayor que 0.';
        if (isNaN(stock) || stock < 0) errores.stock = 'El stock debe ser 0 o más.';
        if (Object.keys(errores).length) return { ok: false, errores: errores };
        const datos = { nombre: U.limpiar(d.nombre), marca: U.limpiar(d.marca), presentacion: U.limpiar(d.presentacion), precio: precio, stock: stock };
        if (p) {
          prot.actualizar(p.id, datos);
          Gym.actividad.bitacora('proteinas', 'Editó ' + datos.nombre + (p.precio !== precio ? ' (precio ' + U.formatoCOP(p.precio) + ' → ' + U.formatoCOP(precio) + ')' : '') + '.');
        } else { prot.crear(datos); Gym.actividad.bitacora('proteinas', 'Agregó ' + datos.nombre + ' al catálogo.'); }
        Gym.ui.toast('Catálogo actualizado.', 'exito');
        return { ok: true };
      });
  }

  /* =======================================================================
     5. CLASES Y HORARIOS (gestión). El cliente sigue viendo su vista del portal.
     ======================================================================= */

  function vistaClasesStaff(c) {
    const clases = DB.clases.todos();
    const gestiona = can('clases.editar');
    c.innerHTML =
      V.cabecera('Clases y horarios', 'Cupos, horarios e inscritos. Los cambios se ven de inmediato en el portal del cliente.',
        can('clases.crear') ? '<button type="button" class="btn btn-primario" id="nueva">' + ic('calendario', 16) + 'Nueva clase</button>' : '') +
      '<div class="rejilla-clases">' + clases.map(function (cl) {
        const ins = DB.inscripciones.buscar(function (i) { return i.claseId === cl.id; });
        const pct = Math.round(ins.length / cl.cupoMax * 100);
        return '<article class="tarjeta clase"><div class="membresia-encabezado"><h2>' + esc(cl.nombre) + '</h2>' +
          '<span class="insignia ' + (ins.length >= cl.cupoMax ? 'insignia-peligro' : 'insignia-info') + '">' + ins.length + ' / ' + cl.cupoMax + '</span></div>' +
          '<ul class="lista-horarios">' + Gym.clases.horariosDe(cl.id).map(function (h) { return '<li>' + ic('calendario', 15) + h.dia + ' · ' + h.horaInicio + ' – ' + h.horaFin + '</li>'; }).join('') + '</ul>' +
          '<div class="barra-progreso' + (pct >= 100 ? ' barra-peligro' : pct >= 80 ? ' barra-aviso' : '') + '" role="progressbar" aria-label="Cupo de ' + esc(cl.nombre) + '" aria-valuemin="0" aria-valuemax="' + cl.cupoMax + '" aria-valuenow="' + ins.length + '"><span style="width:' + pct + '%"></span></div>' +
          '<details class="plan-condiciones"><summary>Inscritos (' + ins.length + ')</summary>' + (ins.length ? '<ul>' + ins.map(function (i) {
            return '<li><a href="#/usuario?id=' + encodeURIComponent(i.usuarioId) + '">' + esc(V.nombreDe(i.usuarioId)) + '</a></li>';
          }).join('') + '</ul>' : '<p class="texto-suave">Sin inscritos.</p>') + '</details>' +
          (gestiona ? '<div class="fila-acciones"><button type="button" class="btn btn-secundario btn-sm" data-editar="' + esc(cl.id) + '">Editar</button>' +
            (can('clases.eliminar') ? '<button type="button" class="btn btn-enlace btn-enlace-peligro" data-eliminar="' + esc(cl.id) + '">Eliminar</button>' : '') + '</div>' : '') +
          '</article>';
      }).join('') + '</div>' +
      (gestiona ? '' : '<p class="nota-simulada">' + ic('info', 16) + 'Para inscribir a un cliente, abre su ficha en Usuarios. Solo un Administrador crea o edita clases.</p>');

    const bn = c.querySelector('#nueva');
    if (bn) bn.addEventListener('click', function () { formClase(null); });
    c.querySelectorAll('[data-editar]').forEach(function (b) { b.addEventListener('click', function () { formClase(DB.clases.porId(b.getAttribute('data-editar'))); }); });
    c.querySelectorAll('[data-eliminar]').forEach(function (b) {
      b.addEventListener('click', function () {
        const cl = DB.clases.porId(b.getAttribute('data-eliminar'));
        confirmarEliminar(cl.nombre, function () {
          // Avisar a los inscritos y borrar horarios e inscripciones de la clase
          DB.inscripciones.buscar(function (i) { return i.claseId === cl.id; }).forEach(function (i) {
            Gym.actividad.notificar(i.usuarioId, 'clase', 'Clase cancelada', 'La clase ' + cl.nombre + ' salió de la programación. Tu cupo quedó liberado.');
            DB.inscripciones.eliminar(i.id);
          });
          DB.horarios.buscar(function (h) { return h.claseId === cl.id; }).forEach(function (h) { DB.horarios.eliminar(h.id); });
          DB.clases.eliminar(cl.id);
          Gym.actividad.bitacora('clases', 'Eliminó la clase ' + cl.nombre + '.');
          refrescar();
        });
      });
    });
  }

  function formClase(cl) {
    const x = cl || { nombre: '', cupoMax: 10 };
    const hs = cl ? Gym.clases.horariosDe(cl.id) : [];
    const fila = function (i, h) {
      return '<div class="fila-horario"><label class="solo-lectores" for="hd' + i + '">Día ' + (i + 1) + '</label><select id="hd' + i + '" name="dia' + i + '" class="selector">' +
        '<option value="">— Sin sesión —</option>' + U.DIAS_SEMANA.map(function (d) { return '<option' + (h && h.dia === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select>' +
        '<label class="solo-lectores" for="hi' + i + '">Inicio</label><input id="hi' + i + '" class="selector" type="time" name="ini' + i + '" value="' + (h ? h.horaInicio : '18:00') + '">' +
        '<label class="solo-lectores" for="hf' + i + '">Fin</label><input id="hf' + i + '" class="selector" type="time" name="fin' + i + '" value="' + (h ? h.horaFin : '19:00') + '"></div>';
    };
    modalFormulario(cl ? 'Editar clase' : 'Nueva clase',
      '<div class="fila-doble">' + V.campo('nombre', 'Nombre', x.nombre, 'maxlength="40" required') +
        V.campo('cupoMax', 'Cupo máximo', x.cupoMax, 'type="number" min="5" max="15" required', 'Entre 5 y 15 personas.') + '</div>' +
      '<fieldset class="campo"><legend>Horario semanal (hasta 4 sesiones)</legend>' + [0, 1, 2, 3].map(function (i) { return fila(i, hs[i]); }).join('') +
      '<p class="campo-error" data-error="horario" hidden></p></fieldset>',
      function (d) {
        const errores = {};
        const nombre = U.limpiar(d.nombre);
        const cupo = parseInt(d.cupoMax, 10);
        if (nombre.length < 3) errores.nombre = 'Escribe el nombre de la clase.';
        if (isNaN(cupo) || cupo < 5 || cupo > 15) errores.cupoMax = 'El cupo debe estar entre 5 y 15.';
        const ocupados = cl ? Gym.clases.inscritos(cl.id) : 0;
        if (!errores.cupoMax && cupo < ocupados) errores.cupoMax = 'Ya hay ' + ocupados + ' inscritos: el cupo no puede ser menor.';
        const sesiones = [0, 1, 2, 3].filter(function (i) { return d['dia' + i]; }).map(function (i) { return { dia: d['dia' + i], horaInicio: d['ini' + i], horaFin: d['fin' + i] }; });
        if (!sesiones.length) errores.horario = 'Agrega al menos una sesión.';
        if (sesiones.some(function (s) { return !s.horaInicio || !s.horaFin || s.horaFin <= s.horaInicio; })) errores.horario = 'Cada sesión debe terminar después de empezar.';
        if (Object.keys(errores).length) return { ok: false, errores: errores };

        const antes = cl ? Gym.clases.horariosDe(cl.id).map(function (h) { return h.dia + h.horaInicio + h.horaFin; }).join() : '';
        const clase = cl ? DB.clases.actualizar(cl.id, { nombre: nombre, cupoMax: cupo, horaInicio: sesiones[0].horaInicio, horaFin: sesiones[0].horaFin })
                         : DB.clases.crear({ nombre: nombre, cupoMax: cupo, horaInicio: sesiones[0].horaInicio, horaFin: sesiones[0].horaFin, adminId: yo() });
        DB.horarios.buscar(function (h) { return h.claseId === clase.id; }).forEach(function (h) { DB.horarios.eliminar(h.id); });
        sesiones.forEach(function (s) { DB.horarios.crear(Object.assign({ claseId: clase.id }, s)); });

        const despues = Gym.clases.horariosDe(clase.id).map(function (h) { return h.dia + h.horaInicio + h.horaFin; }).join();
        if (cl && antes !== despues) {
          // Los inscritos se enteran del cambio en su campana
          const texto = Gym.clases.horariosDe(clase.id).map(function (h) { return h.dia.toLowerCase() + ' ' + h.horaInicio; }).join(', ');
          DB.inscripciones.buscar(function (i) { return i.claseId === clase.id; }).forEach(function (i) {
            Gym.actividad.notificar(i.usuarioId, 'clase', 'Cambio de horario en ' + nombre, 'Nuevo horario: ' + texto + '.');
          });
        }
        Gym.actividad.bitacora('clases', (cl ? 'Editó' : 'Creó') + ' la clase ' + nombre + ' (cupo ' + cupo + ').');
        Gym.ui.toast('Clase guardada.', 'exito');
        return { ok: true };
      });
  }

  /* =======================================================================
     REGISTRO DE RUTAS
     ======================================================================= */
  const R = Gym.router.registrar;
  const staff = function (permiso) { return function () { return esStaff() && can(permiso); }; };
  R('inventario',  { titulo: 'Inventario Gym',            puede: staff('inventario.leer'), render: vistaInventario });
  R('calendario',  { titulo: 'Calendario de pendientes',  puede: staff('calendario.leer'), render: vistaCalendario });
  R('zona-humeda', { titulo: 'Seguimiento zona húmeda',   puede: staff('zonahumeda.leer'), render: vistaZonaHumeda });

  /** Proteínas y clases: misma ruta para todos, vista distinta según el rol. */
  function porRol(ruta, vistaStaff) {
    const cliente = Gym.router.obtener(ruta);
    R(ruta, {
      titulo: cliente.titulo, puede: cliente.puede,
      render: function (c, params) { return esStaff() ? vistaStaff(c, params) : cliente.render(c, params); }
    });
  }
  porRol('proteinas', vistaProteinasStaff);
  porRol('clases', vistaClasesStaff);
})();
