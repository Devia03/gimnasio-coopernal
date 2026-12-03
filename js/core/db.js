/**
 * js/core/db.js  ·  Gym.db
 * -------------------------------------------------------------------------
 * Capa de datos: "repositorios" por colección sobre Gym.store.
 * Los módulos de la interfaz SOLO hablan con Gym.db (nunca con localStorage),
 * así, si algún día se agrega un backend, solo se reescribe este archivo.
 * (Equivale a la clase `Database` del diagrama de clases.)
 *
 * Uso:
 *   Gym.db.usuarios.porEmail('admin@coopernal.demo')
 *   Gym.db.col('inventario').crear({ nombre: 'Banco plano', tipo: 'equipo' })
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.db = (function () {
  'use strict';

  /** Prefijo de los ids autogenerados por colección. */
  const PREFIJOS = {
    usuarios: 'usr', membresias: 'mem', pagos: 'pag', roles: 'rol', planes: 'pln',
    clases: 'cls', horarios: 'hor', inscripciones: 'ins', accesos: 'acc',
    inventario: 'inv', proteinas: 'pro', tareas: 'tar', zonaHumeda: 'zh', recuperaciones: 'rec',
    notificaciones: 'ntf', actividades: 'act', bitacora: 'bit'
  };

  /** Días antes del vencimiento en que una membresía se considera "por vencer" (configurable). */
  function diasPorVencer() { return Gym.store.get('config', {}).diasPorVencer || 7; }

  /**
   * Crea el repositorio genérico (CRUD) de una colección.
   * Cada operación lee y escribe la lista completa: simple y suficiente para una maqueta.
   */
  function col(nombre) {
    function leer() { return Gym.store.get(nombre, []); }
    function guardar(lista) {
      if (!Gym.store.set(nombre, lista)) throw new Error('No se pudo guardar en "' + nombre + '" (almacenamiento lleno).');
    }

    return {
      /** Todos los registros. */
      todos: function () { return leer(); },
      /** Un registro por id, o null. */
      porId: function (id) { return leer().find(function (x) { return x.id === id; }) || null; },
      /** Registros que cumplen el filtro. */
      buscar: function (fn) { return leer().filter(fn); },
      /** Primer registro que cumple el filtro, o null. */
      primero: function (fn) { return leer().find(fn) || null; },
      contar: function () { return leer().length; },

      /** Crea un registro (genera id si no trae) y lo devuelve. */
      crear: function (obj) {
        const lista = leer();
        const nuevo = Object.assign({}, obj);
        if (!nuevo.id) nuevo.id = Gym.utils.uid(PREFIJOS[nombre] || nombre);
        lista.push(nuevo);
        guardar(lista);
        return nuevo;
      },

      /** Aplica cambios parciales a un registro. Devuelve el registro actualizado o null. */
      actualizar: function (id, cambios) {
        const lista = leer();
        const i = lista.findIndex(function (x) { return x.id === id; });
        if (i === -1) return null;
        lista[i] = Object.assign({}, lista[i], cambios, { id: id });
        guardar(lista);
        return lista[i];
      },

      /** Elimina un registro. Devuelve true si existía. */
      eliminar: function (id) {
        const lista = leer();
        const resto = lista.filter(function (x) { return x.id !== id; });
        if (resto.length === lista.length) return false;
        guardar(resto);
        return true;
      }
    };
  }

  /* ----- Repositorios con consultas propias ----- */

  const usuarios = Object.assign(col('usuarios'), {
    /** Busca por correo (sin distinguir mayúsculas). */
    porEmail: function (email) {
      const e = Gym.utils.normalizar(email);
      return usuarios.primero(function (u) { return Gym.utils.normalizar(u.email) === e; });
    },
    /** Busca por cédula (solo dígitos). */
    porCedula: function (cedula) {
      const c = Gym.utils.soloDigitos(cedula);
      return usuarios.primero(function (u) { return u.cedula === c; });
    },
    /** Login: acepta correo O cédula/ID, como indica el mapa de navegación. */
    porIdentificador: function (texto) {
      const t = Gym.utils.normalizar(texto);
      return t.indexOf('@') > -1 ? usuarios.porEmail(t) : usuarios.porCedula(t);
    }
  });

  const membresias = Object.assign(col('membresias'), {
    /** Membresías de un usuario, de la más reciente a la más antigua. */
    porUsuario: function (usuarioId) {
      return membresias.buscar(function (m) { return m.usuarioId === usuarioId; })
        .sort(function (a, b) { return a.fechaFin < b.fechaFin ? 1 : -1; });
    },
    /** La membresía más reciente del usuario, o null si nunca tuvo. */
    ultimaDe: function (usuarioId) { return membresias.porUsuario(usuarioId)[0] || null; },

    /**
     * Membresía "actual" del usuario (la que se muestra en su panel):
     *   1. la que cubre el día de hoy y no está cancelada;
     *   2. si no hay, la más reciente que ya empezó (vencida o cancelada), para mostrar su historial.
     * Las membresías programadas (renovaciones que empiezan en el futuro) se consultan con programadaDe().
     */
    actualDe: function (usuarioId) {
      const h = Gym.utils.hoyISO();
      const lista = membresias.porUsuario(usuarioId);
      return lista.find(function (m) { return !m.cancelada && m.fechaInicio <= h && m.fechaFin >= h; }) ||
             lista.find(function (m) { return m.fechaInicio <= h; }) || null;
    },

    /** Renovación ya pagada que empieza después de hoy (como máximo hay una), o null. */
    programadaDe: function (usuarioId) {
      const h = Gym.utils.hoyISO();
      return membresias.porUsuario(usuarioId)
        .filter(function (m) { return !m.cancelada && m.fechaInicio > h; })
        .sort(function (a, b) { return a.fechaInicio < b.fechaInicio ? -1 : 1; })[0] || null;
    },

    /**
     * Estado calculado (no se guarda para que nunca quede desactualizado):
     *   'cancelada' · 'programada' (empieza después de hoy) · 'vencida'
     *   'por_vencer' (≤ config.diasPorVencer días) · 'vigente' · 'sin_membresia'
     */
    estadoDe: function (m, hoy) {
      if (!m) return 'sin_membresia';
      const h = hoy || Gym.utils.hoyISO();
      if (m.cancelada) return 'cancelada';
      if (m.fechaInicio > h) return 'programada';
      if (m.fechaFin < h) return 'vencida';
      // "Por vencer" solo aplica a planes más largos que la ventana de aviso
      // (un pase diario no debe aparecer siempre como "por vencer").
      const dpv = diasPorVencer();
      const largo = Gym.utils.diasEntre(m.fechaInicio, m.fechaFin) > dpv;
      return largo && Gym.utils.diasEntre(h, m.fechaFin) <= dpv ? 'por_vencer' : 'vigente';
    }
  });

  /** Colecciones que pertenecen a un usuario: añade porUsuario() ordenado del más nuevo al más viejo. */
  function colDeUsuario(nombre, campoFecha) {
    const repo = col(nombre);
    repo.porUsuario = function (usuarioId) {
      return repo.buscar(function (x) { return x.usuarioId === usuarioId; })
        .sort(function (a, b) { return (a[campoFecha] || '') < (b[campoFecha] || '') ? 1 : -1; });
    };
    return repo;
  }

  return {
    col: col,
    usuarios: usuarios,
    membresias: membresias,
    pagos: colDeUsuario('pagos', 'fechaPago'),
    roles: col('roles'),
    planes: col('planes'),
    clases: col('clases'),
    horarios: col('horarios'),
    inscripciones: colDeUsuario('inscripciones', 'fechaInscripcion'),
    accesos: colDeUsuario('accesos', 'fecha'),
    proteinas: col('proteinas'),
    notificaciones: colDeUsuario('notificaciones', 'fecha'),
    actividades: colDeUsuario('actividades', 'fecha'),
    /** Configuración general (nombre del gimnasio, tiempos de sesión, etc.). */
    config: function () { return Gym.store.get('config', {}); }
  };
})();
