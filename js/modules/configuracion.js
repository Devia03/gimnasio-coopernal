/**
 * js/modules/configuracion.js
 * -------------------------------------------------------------------------
 * Configuración (Fase 4, solo Administrador) — mapa de navegación:
 * «Ajustes del sistema, Gestión de roles, Preferencias generales».
 *
 *   #/configuracion                    Preferencias del sistema
 *   #/configuracion?seccion=roles      Roles y cuántos usuarios tiene cada uno
 *   #/configuracion?seccion=permisos   Matriz de permisos de Personal y Cliente
 *   #/configuracion?seccion=planes     Planes de membresía (crear, editar, eliminar)
 *   #/configuracion?seccion=datos      Restablecer los datos de demostración
 *
 * Los planes son los mismos que ve el cliente en «Planes»: un cambio de
 * precio o beneficio se refleja de inmediato en su portal.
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
  function refrescar() { if (Gym.shell) Gym.shell.actualizar(); Gym.router.refrescar(); }

  const SECCIONES = [
    { valor: '', texto: 'Preferencias' }, { valor: 'roles', texto: 'Roles' }, { valor: 'permisos', texto: 'Permisos' },
    { valor: 'planes', texto: 'Planes' }, { valor: 'datos', texto: 'Datos' }
  ];

  function vistaConfiguracion(c, params) {
    const s = SECCIONES.some(function (x) { return x.valor === params.seccion; }) ? params.seccion || '' : '';
    c.innerHTML = V.cabecera('Configuración', 'Ajustes del sistema, roles, permisos y planes.') +
      '<nav aria-label="Secciones de configuración">' + V.pastillas('configuracion', 'seccion', SECCIONES, s) + '</nav><div id="seccion"></div>';
    const zona = c.querySelector('#seccion');
    ({ '': preferencias, roles: roles, permisos: permisos, planes: planes, datos: datos })[s](zona);
  }

  /* ---------------------------------------------------------------------
     Preferencias del sistema
     --------------------------------------------------------------------- */
  const PREFS = [
    { clave: 'sesionMinutos', etiqueta: 'Duración de la sesión (minutos)', min: 15, max: 480 },
    { clave: 'diasPorVencer', etiqueta: 'Avisar vencimiento con (días)', min: 1, max: 30 },
    { clave: 'diasRetracto', etiqueta: 'Días de retracto (reembolso total)', min: 0, max: 30 },
    { clave: 'codigoAccesoMinutos', etiqueta: 'Vigencia del código de acceso (min)', min: 1, max: 30 },
    { clave: 'maxIntentosLogin', etiqueta: 'Intentos de login antes de bloquear', min: 3, max: 10 },
    { clave: 'bloqueoLoginSegundos', etiqueta: 'Bloqueo tras fallar (segundos)', min: 30, max: 900 },
    { clave: 'stockMinimo', etiqueta: 'Stock mínimo por defecto (inventario)', min: 0, max: 100 }
  ];

  function preferencias(z) {
    const cfg = DB.config();
    z.innerHTML = '<section class="tarjeta panel"><h2>Preferencias del sistema</h2><form id="f-prefs" class="formulario" novalidate>' +
      V.campo('nombreGimnasio', 'Nombre del gimnasio', cfg.nombreGimnasio, 'maxlength="60" required', 'Aparece en los recibos.') +
      '<div class="rejilla-campos">' + PREFS.map(function (p) {
        return V.campo(p.clave, p.etiqueta, cfg[p.clave], 'type="number" min="' + p.min + '" max="' + p.max + '" required', 'Entre ' + p.min + ' y ' + p.max + '.');
      }).join('') + '</div>' +
      '<div class="fila-acciones"><button type="submit" class="btn btn-primario">Guardar preferencias</button></div></form></section>';
    const f = z.querySelector('#f-prefs');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      const d = V.leer(f);
      const errores = {};
      const nueva = Object.assign({}, cfg);
      nueva.nombreGimnasio = U.limpiar(d.nombreGimnasio);
      if (nueva.nombreGimnasio.length < 3) errores.nombreGimnasio = 'Escribe el nombre del gimnasio.';
      PREFS.forEach(function (p) {
        const n = parseInt(d[p.clave], 10);
        if (isNaN(n) || n < p.min || n > p.max) errores[p.clave] = 'Debe estar entre ' + p.min + ' y ' + p.max + '.';
        else nueva[p.clave] = n;
      });
      if (V.mostrarErrores(f, errores)) return;
      const cambios = PREFS.concat([{ clave: 'nombreGimnasio' }]).filter(function (p) { return cfg[p.clave] !== nueva[p.clave]; }).map(function (p) { return p.clave; });
      Gym.store.set('config', nueva);
      if (cambios.length) Gym.actividad.bitacora('configuracion', 'Cambió las preferencias: ' + cambios.join(', ') + '.');
      Gym.ui.toast('Preferencias guardadas.', 'exito');
      refrescar();
    });
  }

  /* ---------------------------------------------------------------------
     Roles
     --------------------------------------------------------------------- */
  function roles(z) {
    z.innerHTML = '<div class="rejilla-zonas">' + DB.roles.todos().map(function (r) {
      const usuarios = DB.usuarios.buscar(function (u) { return u.rolId === r.id; });
      const activos = usuarios.filter(function (u) { return u.estado === 'activo'; }).length;
      return '<section class="tarjeta panel"><div class="membresia-encabezado"><h2>' + esc(r.nombre) + '</h2><span class="insignia insignia-info">' + usuarios.length + ' usuario(s)</span></div>' +
        '<p class="texto-suave">' + esc(r.descripcion) + '</p>' +
        '<dl class="datos-lista"><div><dt>Activos</dt><dd>' + activos + '</dd></div><div><dt>Permisos</dt><dd>' + (r.permisos.indexOf('*') > -1 ? 'Todos' : r.permisos.length) + '</dd></div>' +
        '<div><dt>Pantalla inicial</dt><dd><code>' + esc(r.rutaInicio.split('#')[1] || '') + '</code></dd></div></dl>' +
        '<div class="fila-acciones"><a class="btn btn-secundario btn-sm" href="#/usuarios?rol=' + esc(r.id) + '&estado=todos">Ver usuarios</a></div></section>';
    }).join('') + '</div>' +
    '<p class="nota-simulada">' + ic('info', 16) + 'Para cambiar el rol de una persona, abre su ficha en Usuarios. Siempre queda al menos un Administrador activo.</p>';
  }

  /* ---------------------------------------------------------------------
     Matriz de permisos
     --------------------------------------------------------------------- */
  const CATALOGO = [
    { grupo: 'Panel y registros', items: [['dashboard.leer', 'Ver panel administrativo'], ['actividad.leer', 'Ver registro de actividades']] },
    { grupo: 'Usuarios', items: [['usuarios.leer', 'Ver usuarios'], ['usuarios.crear', 'Registrar usuarios'], ['usuarios.editar', 'Editar, activar y desactivar']] },
    { grupo: 'Membresías y pagos', items: [['membresias.leer', 'Ver membresías'], ['membresias.crear', 'Vender y renovar'], ['membresias.cancelar', 'Cancelar membresías'],
      ['pagos.leer', 'Ver pagos y recibos'], ['pagos.crear', 'Registrar pagos'], ['planes.leer', 'Ver planes']] },
    { grupo: 'Control de acceso', items: [['acceso.validar', 'Buscar y validar por cédula'], ['acceso.confirmar', 'Confirmar ingreso y generar código'], ['acceso.registrar', 'Registrar ingresos denegados']] },
    { grupo: 'Clases', items: [['clases.leer', 'Ver clases y horarios'], ['clases.crear', 'Crear clases'], ['clases.editar', 'Editar clases y horarios'], ['clases.eliminar', 'Eliminar clases'],
      ['inscripciones.crear', 'Inscribir clientes'], ['inscripciones.cancelar', 'Quitar inscripciones']] },
    { grupo: 'Inventario', items: [['inventario.leer', 'Ver'], ['inventario.crear', 'Registrar'], ['inventario.editar', 'Editar y ajustar'], ['inventario.eliminar', 'Eliminar']] },
    { grupo: 'Calendario de pendientes', items: [['calendario.leer', 'Ver'], ['calendario.crear', 'Crear tareas'], ['calendario.editar', 'Editar y completar'], ['calendario.eliminar', 'Eliminar']] },
    { grupo: 'Zona húmeda', items: [['zonahumeda.leer', 'Ver'], ['zonahumeda.crear', 'Registrar'], ['zonahumeda.editar', 'Editar'], ['zonahumeda.eliminar', 'Eliminar']] },
    { grupo: 'Proteínas', items: [['proteinas.leer', 'Ver listado'], ['proteinas.crear', 'Agregar'], ['proteinas.editar', 'Editar precio y stock'], ['proteinas.eliminar', 'Eliminar']] },
    { grupo: 'Portal del cliente', items: [['membresia.leer.propia', 'Ver su membresía'], ['membresia.comprar.propia', 'Comprar y renovar en línea'],
      ['membresia.cancelar.propia', 'Cancelar su membresía'], ['pagos.leer.propios', 'Ver sus pagos'], ['inscripciones.crear.propia', 'Inscribirse en clases'],
      ['inscripciones.cancelar.propia', 'Cancelar su inscripción'], ['notificaciones.leer.propias', 'Ver notificaciones'], ['actividad.leer.propia', 'Ver su historial']] },
    { grupo: 'Perfil', items: [['perfil.leer', 'Ver su perfil'], ['perfil.editar', 'Editar su perfil y contraseña']] }
  ];
  const EDITABLES = ['personal', 'cliente'];

  function permisos(z) {
    z.innerHTML = '<section class="tarjeta panel"><h2>Permisos por rol</h2>' +
      '<p class="texto-suave">El Administrador tiene todos los permisos y es el único que entra a Configuración. Los cambios se aplican en el siguiente clic de cada usuario.</p>' +
      '<form id="f-perm"><div class="tabla-contenedor"><table class="tabla matriz"><thead><tr><th scope="col">Permiso</th><th scope="col">Administrador</th>' +
      EDITABLES.map(function (r) { return '<th scope="col">' + esc(DB.roles.porId(r).nombre) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      CATALOGO.map(function (g) {
        return '<tr class="matriz-grupo"><th scope="rowgroup" colspan="' + (2 + EDITABLES.length) + '">' + esc(g.grupo) + '</th></tr>' + g.items.map(function (it) {
          return '<tr><th scope="row">' + esc(it[1]) + ' <code>' + esc(it[0]) + '</code></th><td>' + ic('check', 16) + '<span class="solo-lectores">Sí</span></td>' +
            EDITABLES.map(function (r) {
              return '<td><input type="checkbox" name="' + r + '|' + it[0] + '"' + (Gym.permissions.can(it[0], r) ? ' checked' : '') +
                ' aria-label="' + esc(it[1]) + ' para ' + esc(DB.roles.porId(r).nombre) + '"></td>';
            }).join('') + '</tr>';
        }).join('');
      }).join('') + '</tbody></table></div>' +
      '<div class="fila-acciones"><button type="submit" class="btn btn-primario">Guardar permisos</button></div></form></section>';

    z.querySelector('#f-perm').addEventListener('submit', function (e) {
      e.preventDefault();
      const f = e.target;
      EDITABLES.forEach(function (r) {
        const rol = DB.roles.porId(r);
        // Se guardan como lista explícita (los comodines tipo "acceso.*" se expanden).
        const lista = [];
        CATALOGO.forEach(function (g) { g.items.forEach(function (it) { if (f.elements[r + '|' + it[0]].checked) lista.push(it[0]); }); });
        const antes = rol.permisos.length;
        DB.roles.actualizar(r, { permisos: lista });
        Gym.actividad.bitacora('configuracion', 'Actualizó los permisos de ' + rol.nombre + ' (' + antes + ' → ' + lista.length + ').');
      });
      Gym.ui.toast('Permisos guardados.', 'exito');
      refrescar();
    });
  }

  /* ---------------------------------------------------------------------
     Planes de membresía
     --------------------------------------------------------------------- */
  function planes(z) {
    const lista = DB.planes.todos().slice().sort(function (a, b) { return a.duracionDias - b.duracionDias; });
    z.innerHTML = '<section class="tarjeta panel"><div class="panel-titulo"><h2>Planes de membresía</h2>' +
      '<button type="button" class="btn btn-primario btn-sm" id="nuevo">' + ic('etiqueta', 16) + 'Nuevo plan</button></div>' +
      '<div class="tabla-contenedor"><table class="tabla tabla-apilable"><thead><tr><th scope="col">Plan</th><th scope="col">Duración</th><th scope="col" class="num">Precio</th>' +
      '<th scope="col">Clases</th><th scope="col">Cancelable</th><th scope="col">Vendidos</th><th scope="col"><span class="solo-lectores">Acciones</span></th></tr></thead><tbody>' +
      lista.map(function (p) {
        const usos = DB.membresias.buscar(function (m) { return m.planId === p.id; }).length;
        return '<tr><td data-etiqueta="Plan"><b>' + esc(p.nombre) + '</b>' + (p.destacado ? ' <span class="insignia insignia-info">Destacado</span>' : '') + '</td>' +
          '<td data-etiqueta="Duración">' + V.duracionTexto(p.duracionDias) + '</td><td data-etiqueta="Precio" class="num">' + U.formatoCOP(p.precio) + '</td>' +
          '<td data-etiqueta="Clases">' + (p.clasesGrupales === false ? 'No' : 'Sí') + '</td><td data-etiqueta="Cancelable">' + (p.cancelable === false ? 'No' : 'Sí') + '</td>' +
          '<td data-etiqueta="Vendidos">' + usos + '</td>' +
          '<td class="celda-accion"><button type="button" class="btn btn-secundario btn-sm" data-editar="' + esc(p.id) + '">Editar</button>' +
          (usos ? '' : '<button type="button" class="btn btn-enlace btn-enlace-peligro" data-eliminar="' + esc(p.id) + '">Eliminar</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="nota-simulada">' + ic('info', 16) + 'Un plan con ventas no se elimina (se conserva el historial). Cambiar el precio no altera las membresías ya pagadas.</p></section>';

    z.querySelector('#nuevo').addEventListener('click', function () { formPlan(null); });
    z.querySelectorAll('[data-editar]').forEach(function (b) { b.addEventListener('click', function () { formPlan(DB.planes.porId(b.getAttribute('data-editar'))); }); });
    z.querySelectorAll('[data-eliminar]').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = DB.planes.porId(b.getAttribute('data-eliminar'));
        Gym.ui.modal.confirmar({ titulo: 'Eliminar plan', mensaje: '¿Eliminar el plan ' + p.nombre + '? Dejará de aparecer en el portal.', textoAceptar: 'Eliminar', peligro: true })
          .then(function (si) { if (!si) return; DB.planes.eliminar(p.id); Gym.actividad.bitacora('configuracion', 'Eliminó el plan ' + p.nombre + '.'); refrescar(); });
      });
    });
  }

  function formPlan(p) {
    const x = p || { nombre: '', duracionDias: 30, precio: 80000, descripcion: '', beneficios: [], condiciones: [], clasesGrupales: true, cancelable: true };
    const form = V.formulario(
      '<div class="fila-doble">' + V.campo('nombre', 'Nombre', x.nombre, 'maxlength="30" required') + V.campo('precio', 'Precio (COP)', x.precio, 'type="number" min="1000" step="1000" required') + '</div>' +
      '<div class="fila-doble">' + V.campo('duracionDias', 'Duración (días)', x.duracionDias, 'type="number" min="1" max="730" required') +
        V.campo('descripcion', 'Descripción corta', x.descripcion, 'maxlength="120"') + '</div>' +
      V.campoArea('beneficios', 'Beneficios (uno por línea)', (x.beneficios || []).join('\n'), 'maxlength="600"') +
      V.campoArea('condiciones', 'Condiciones (una por línea)', (x.condiciones || []).join('\n'), 'maxlength="800"') +
      '<label class="casilla"><input type="checkbox" name="clasesGrupales"' + (x.clasesGrupales !== false ? ' checked' : '') + '><span>Incluye clases grupales</span></label>' +
      '<label class="casilla"><input type="checkbox" name="cancelable"' + (x.cancelable !== false ? ' checked' : '') + '><span>Se puede cancelar desde el portal</span></label>' +
      '<label class="casilla"><input type="checkbox" name="destacado"' + (x.destacado ? ' checked' : '') + '><span>Destacar como «Más elegido»</span></label>');
    Gym.ui.modal.abrir({
      titulo: p ? 'Editar plan' : 'Nuevo plan', contenido: form,
      acciones: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Guardar plan', clase: 'btn-primario', alPulsar: function () {
        const d = V.leer(form);
        const errores = {};
        const nombre = U.limpiar(d.nombre);
        const precio = parseInt(d.precio, 10), dias = parseInt(d.duracionDias, 10);
        const lineas = function (t) { return String(t || '').split('\n').map(U.limpiar).filter(Boolean); };
        if (nombre.length < 3) errores.nombre = 'Escribe el nombre del plan.';
        else if (DB.planes.primero(function (o) { return U.normalizar(o.nombre) === U.normalizar(nombre) && (!p || o.id !== p.id); })) errores.nombre = 'Ya existe un plan con ese nombre.';
        if (isNaN(precio) || precio < 1000) errores.precio = 'El precio mínimo es $ 1.000.';
        if (isNaN(dias) || dias < 1 || dias > 730) errores.duracionDias = 'Entre 1 y 730 días.';
        if (!lineas(d.beneficios).length) errores.beneficios = 'Agrega al menos un beneficio.';
        if (V.mostrarErrores(form, errores)) return false;
        const datos = { nombre: nombre, precio: precio, duracionDias: dias, descripcion: U.limpiar(d.descripcion), beneficios: lineas(d.beneficios),
          condiciones: lineas(d.condiciones), clasesGrupales: d.clasesGrupales, cancelable: d.cancelable, destacado: d.destacado };
        if (d.destacado) DB.planes.todos().forEach(function (o) { if (o.destacado && (!p || o.id !== p.id)) DB.planes.actualizar(o.id, { destacado: false }); });
        if (p) DB.planes.actualizar(p.id, datos); else DB.planes.crear(datos);
        Gym.actividad.bitacora('configuracion', (p ? 'Editó' : 'Creó') + ' el plan ' + nombre + ' (' + U.formatoCOP(precio) + ').');
        Gym.ui.toast('Plan guardado. Ya se ve en el portal del cliente.', 'exito');
        refrescar();
      } }]
    });
  }

  /* ---------------------------------------------------------------------
     Datos de demostración
     --------------------------------------------------------------------- */
  function datos(z) {
    const claves = Gym.store.claves();
    const tam = claves.reduce(function (s, k) { return s + JSON.stringify(Gym.store.get(k, null)).length; }, 0);
    z.innerHTML = '<section class="tarjeta panel"><h2>Datos de demostración</h2>' +
      '<p>El prototipo guarda todo en el almacenamiento local de este navegador (' + claves.length + ' colecciones, ~' + Math.round(tam / 1024) + ' KB).' +
      ' Otros navegadores o equipos no ven estos cambios.</p>' +
      '<div class="alerta alerta-aviso">' + ic('alerta') + '<div>Restablecer borra usuarios creados, ventas, ingresos y cambios de configuración, y vuelve a los datos iniciales. También cierra tu sesión.</div></div>' +
      '<div class="fila-acciones"><button type="button" class="btn btn-peligro" id="reset">Restablecer datos</button></div></section>';
    z.querySelector('#reset').addEventListener('click', function () {
      Gym.ui.modal.confirmar({ titulo: 'Restablecer datos', mensaje: 'Se perderán todos los cambios hechos en este navegador. ¿Continuar?', textoAceptar: 'Restablecer', peligro: true })
        .then(function (si) { if (si) Gym.seed.reset().then(function () { window.location.replace('login.html'); }); });
    });
  }

  Gym.router.registrar('configuracion', {
    titulo: 'Configuración',
    puede: function () { return Gym.auth.sesion().rolId !== 'cliente' && can('configuracion.leer'); },
    render: vistaConfiguracion
  });
})();
