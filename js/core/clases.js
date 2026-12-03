/**
 * js/core/clases.js  ·  Gym.clases
 * -------------------------------------------------------------------------
 * Clases grupales, horarios e inscripciones (decisión de la Fase 1: cupo de
 * 5 a 15 personas, horarios por día, inscripción desde el portal del cliente).
 *
 * Modelo (diagrama de clases): Clase 1—* Horario, Clase 1—* Inscripcion.
 * La inscripción es a la clase (todas sus sesiones de la semana), no a una
 * fecha puntual, tal como está en el modelo lógico.
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.clases = (function () {
  'use strict';

  const U = Gym.utils;

  function inscritos(claseId) {
    return Gym.db.inscripciones.buscar(function (i) { return i.claseId === claseId; }).length;
  }

  function cuposLibres(clase) { return Math.max(0, clase.cupoMax - inscritos(clase.id)); }

  /** Horarios de la clase ordenados de lunes a domingo. */
  function horariosDe(claseId) {
    return Gym.db.horarios.buscar(function (h) { return h.claseId === claseId; })
      .sort(function (a, b) {
        return U.DIAS_SEMANA.indexOf(a.dia) - U.DIAS_SEMANA.indexOf(b.dia) || (a.horaInicio < b.horaInicio ? -1 : 1);
      });
  }

  function inscripcionDe(usuarioId, claseId) {
    return Gym.db.inscripciones.primero(function (i) { return i.usuarioId === usuarioId && i.claseId === claseId; });
  }

  /**
   * Próxima sesión de una clase a partir de ahora: { fecha, dia, horaInicio, horaFin } o null.
   * Si la sesión de hoy ya empezó, busca la siguiente.
   */
  function proximaSesion(claseId) {
    const hs = horariosDe(claseId);
    if (!hs.length) return null;
    const hoy = U.hoyISO();
    const ahora = U.ahoraISO().slice(11, 16);
    for (let d = 0; d < 8; d++) {
      const fecha = U.sumarDias(hoy, d);
      const dia = U.diaSemana(fecha);
      const h = hs.find(function (x) { return x.dia === dia && (d > 0 || x.horaInicio > ahora); });
      if (h) return { fecha: fecha, dia: dia, horaInicio: h.horaInicio, horaFin: h.horaFin };
    }
    return null;
  }

  /** Inscribe al usuario validando membresía, duplicado y cupo. */
  function inscribir(usuarioId, claseId) {
    const clase = Gym.db.clases.porId(claseId);
    if (!clase) return { ok: false, error: 'La clase no existe.' };
    const permiso = Gym.membresias.permiteClases(usuarioId);
    if (!permiso.ok) return permiso;
    if (inscripcionDe(usuarioId, claseId)) return { ok: false, error: 'Ya estás inscrito(a) en ' + clase.nombre + '.' };
    if (cuposLibres(clase) === 0) return { ok: false, error: 'No quedan cupos en ' + clase.nombre + '.' };

    Gym.db.inscripciones.crear({ usuarioId: usuarioId, claseId: claseId, fechaInscripcion: U.hoyISO() });
    const dias = horariosDe(claseId).map(function (h) { return h.dia.toLowerCase(); }).join(' y ');
    Gym.actividad.registrar(usuarioId, 'clase', 'Te inscribiste en ' + clase.nombre + '.');
    Gym.actividad.notificar(usuarioId, 'clase', 'Inscripción a ' + clase.nombre,
      'Quedaste inscrito(a) en ' + clase.nombre + (dias ? ' (' + dias + ')' : '') + '.');
    return { ok: true, clase: clase };
  }

  /** Cancela la inscripción y libera el cupo. */
  function cancelarInscripcion(usuarioId, claseId) {
    const ins = inscripcionDe(usuarioId, claseId);
    if (!ins) return { ok: false, error: 'No estás inscrito(a) en esa clase.' };
    const clase = Gym.db.clases.porId(claseId);
    Gym.db.inscripciones.eliminar(ins.id);
    Gym.actividad.registrar(usuarioId, 'clase', 'Cancelaste tu inscripción en ' + (clase ? clase.nombre : 'una clase') + '.');
    return { ok: true, clase: clase };
  }

  return {
    inscritos: inscritos, cuposLibres: cuposLibres, horariosDe: horariosDe, inscripcionDe: inscripcionDe,
    proximaSesion: proximaSesion, inscribir: inscribir, cancelarInscripcion: cancelarInscripcion
  };
})();
