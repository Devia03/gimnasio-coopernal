/**
 * js/core/membresias.js  ·  Gym.membresias
 * -------------------------------------------------------------------------
 * Reglas de negocio de las membresías desde el portal del cliente (Fase 3):
 * cotizar, comprar, renovar y cancelar. La interfaz solo llama a estas
 * funciones; aquí se validan las reglas y se escriben membresía, pago,
 * historial y notificación de una sola vez.
 *
 * REGLAS
 *   · Compra: sin membresía activa, el plan empieza hoy.
 *   · Renovación: con membresía vigente o por vencer, el plan nuevo queda
 *     "programado" y empieza el día siguiente al vencimiento (no se pierden días).
 *     Puede ser el mismo plan o uno distinto. Solo se admite una renovación programada.
 *   · Duración: fechaFin = fechaInicio + duracionDias (igual que los datos de la Fase 2).
 *     El pase diario es la excepción: vence el mismo día.
 *   · Cancelación: solo planes marcados `cancelable`. Una renovación programada
 *     se reembolsa completa; una membresía en curso se reembolsa completa solo
 *     dentro de los `config.diasRetracto` días siguientes al pago. Fuera de ese plazo
 *     se cancela sin reembolso y el acceso termina ese mismo día.
 *
 * ⚠ SIMULADO: no hay pasarela de pagos. El "pago en línea" se aprueba siempre
 *   tras una espera corta y el reembolso es solo un registro en `pagos`.
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.membresias = (function () {
  'use strict';

  const U = Gym.utils;
  const ACTIVAS = ['vigente', 'por_vencer'];

  function config() { return Gym.db.config(); }

  /** Plan de una membresía (por planId; las antiguas se buscan por nombre). */
  function planDe(m) {
    if (!m) return null;
    return Gym.db.planes.porId(m.planId) ||
           Gym.db.planes.primero(function (p) { return p.nombre === m.tipo; });
  }

  /** Fecha de fin de un plan que empieza en `inicio`. */
  function calcularFin(plan, inicio) {
    return plan.duracionDias <= 1 ? inicio : U.sumarDias(inicio, plan.duracionDias);
  }

  /** Siguiente número de recibo del año: REC-2026-0006. */
  function siguienteRecibo() {
    const anio = U.hoyISO().slice(0, 4);
    const prefijo = 'REC-' + anio + '-';
    const max = Gym.db.pagos.todos().reduce(function (acc, p) {
      if (!p.numeroRecibo || p.numeroRecibo.indexOf(prefijo) !== 0) return acc;
      return Math.max(acc, parseInt(p.numeroRecibo.slice(prefijo.length), 10) || 0);
    }, 0);
    return prefijo + String(max + 1).padStart(4, '0');
  }

  /**
   * Calcula qué pasaría si el usuario compra el plan hoy, sin guardar nada.
   * @returns {{ok:true, tipo:'compra'|'renovacion', plan, fechaInicio, fechaFin, actual}
   *          | {ok:false, error:string}}
   */
  function cotizar(usuarioId, planId) {
    const plan = Gym.db.planes.porId(planId);
    if (!plan) return { ok: false, error: 'El plan seleccionado no existe.' };

    const usuario = Gym.db.usuarios.porId(usuarioId);
    if (!usuario || usuario.estado !== 'activo') return { ok: false, error: 'Tu cuenta no está activa. Comunícate con recepción.' };

    if (Gym.db.membresias.programadaDe(usuarioId)) {
      return { ok: false, error: 'Ya tienes una renovación programada. Puedes cancelarla desde «Mi membresía» si quieres cambiar de plan.' };
    }

    const actual = Gym.db.membresias.actualDe(usuarioId);
    const activa = ACTIVAS.indexOf(Gym.db.membresias.estadoDe(actual)) > -1;
    const inicio = activa ? U.sumarDias(actual.fechaFin, 1) : U.hoyISO();

    return {
      ok: true, tipo: activa ? 'renovacion' : 'compra', plan: plan,
      fechaInicio: inicio, fechaFin: calcularFin(plan, inicio), actual: activa ? actual : null
    };
  }

  /**
   * Compra o renueva (según cotizar) y registra el pago simulado.
   * @returns {{ok:true, tipo, membresia, pago} | {ok:false, error}}
   */
  /**
   * @param opts  (Fase 4) { registradoPor: usuarioId } cuando la venta la registra
   *              Administrador o Personal en recepción en lugar del cliente en el portal.
   */
  function comprar(usuarioId, planId, metodoPago, opts) {
    const c = cotizar(usuarioId, planId);
    if (!c.ok) return c;
    if (!metodoPago) return { ok: false, error: 'Elige un método de pago.' };
    const enRecepcion = !!(opts && opts.registradoPor);

    const membresia = Gym.db.membresias.crear({
      usuarioId: usuarioId, planId: c.plan.id, tipo: c.plan.nombre, precio: c.plan.precio,
      fechaInicio: c.fechaInicio, fechaFin: c.fechaFin, origen: enRecepcion ? 'recepcion' : 'portal',
      registradoPor: enRecepcion ? opts.registradoPor : null
    });
    const recibo = siguienteRecibo();
    const pago = Gym.db.pagos.crear({
      usuarioId: usuarioId, membresiaId: membresia.id, metodoPago: metodoPago, monto: c.plan.precio,
      fechaPago: U.hoyISO(), numeroRecibo: recibo, estado: 'aprobado',
      concepto: (c.tipo === 'renovacion' ? 'Renovación' : 'Compra') + ' plan ' + c.plan.nombre
    });
    // El usuario guarda su último recibo (atributo `numeroRecibo` del diagrama de clases)
    Gym.db.usuarios.actualizar(usuarioId, { numeroRecibo: recibo });

    const periodo = U.formatoFecha(c.fechaInicio) + ' – ' + U.formatoFecha(c.fechaFin);
    if (enRecepcion) {
      // Venta en recepción: el cliente lo ve en su historial y le llega una notificación
      Gym.actividad.registrar(usuarioId, 'membresia', 'Recepción registró tu plan ' + c.plan.nombre + ' (' + periodo + ').');
      Gym.actividad.notificar(usuarioId, 'membresia', c.tipo === 'renovacion' ? 'Renovación registrada en recepción' : 'Membresía activada en recepción',
        'Tu plan ' + c.plan.nombre + ' va del ' + U.formatoFecha(c.fechaInicio) + ' al ' + U.formatoFecha(c.fechaFin) + '.');
    } else if (c.tipo === 'renovacion') {
      Gym.actividad.registrar(usuarioId, 'membresia', 'Renovaste con el plan ' + c.plan.nombre + ' (' + periodo + ').');
      Gym.actividad.notificar(usuarioId, 'membresia', 'Renovación confirmada',
        'Tu plan ' + c.plan.nombre + ' empieza el ' + U.formatoFecha(c.fechaInicio) + ', justo cuando termina el actual.');
    } else {
      Gym.actividad.registrar(usuarioId, 'membresia', 'Compraste el plan ' + c.plan.nombre + ' (' + periodo + ').');
      Gym.actividad.notificar(usuarioId, 'membresia', 'Membresía activa',
        'Tu plan ' + c.plan.nombre + ' está activo hasta el ' + U.formatoFecha(c.fechaFin) + '. ¡A entrenar!');
    }
    Gym.db.pagos.actualizar(pago.id, { registradoPor: enRecepcion ? opts.registradoPor : null });
    Gym.actividad.registrar(usuarioId, 'pago', 'Pagaste ' + U.formatoCOP(c.plan.precio) + ' con ' + metodoPago + ' (recibo ' + recibo + ').');
    Gym.actividad.notificar(usuarioId, 'pago', 'Pago aprobado',
      'Recibimos tu pago de ' + U.formatoCOP(c.plan.precio) + '. Recibo ' + recibo + '.');

    return { ok: true, tipo: c.tipo, membresia: membresia, pago: pago };
  }

  /**
   * ¿Se puede cancelar esta membresía y con qué condiciones? (no guarda nada)
   * @returns {{ok:true, reembolso:number, inmediata:boolean, motivoReembolso:string} | {ok:false, error}}
   */
  function evaluarCancelacion(usuarioId, membresiaId) {
    const m = Gym.db.membresias.porId(membresiaId);
    if (!m || m.usuarioId !== usuarioId) return { ok: false, error: 'La membresía no existe.' };

    const estado = Gym.db.membresias.estadoDe(m);
    if (estado === 'cancelada') return { ok: false, error: 'Esta membresía ya está cancelada.' };
    if (estado === 'vencida') return { ok: false, error: 'Esta membresía ya venció.' };

    const plan = planDe(m);
    if (plan && plan.cancelable === false) return { ok: false, error: 'El plan ' + m.tipo + ' no admite cancelación.' };

    const pago = Gym.db.pagos.primero(function (p) { return p.membresiaId === m.id && p.estado !== 'reembolso'; });
    const pagado = pago ? pago.monto : m.precio;

    if (estado === 'programada') {
      return { ok: true, reembolso: pagado, inmediata: false, motivoReembolso: 'La renovación aún no ha empezado: se reembolsa completa.' };
    }
    const diasRetracto = config().diasRetracto || 5;
    const diasDesdePago = U.diasEntre(pago ? pago.fechaPago : m.fechaInicio, U.hoyISO());
    if (diasDesdePago <= diasRetracto) {
      return { ok: true, reembolso: pagado, inmediata: true,
               motivoReembolso: 'Estás dentro de los ' + diasRetracto + ' días de retracto: se reembolsa completa.' };
    }
    return { ok: true, reembolso: 0, inmediata: true,
             motivoReembolso: 'Pasaron más de ' + diasRetracto + ' días desde el pago: se cancela sin reembolso.' };
  }

  /**
   * Cancela la membresía. Si queda sin membresía activa, también libera sus cupos en clases.
   * @returns {{ok:true, reembolso:number, clasesLiberadas:number} | {ok:false, error}}
   */
  function cancelar(usuarioId, membresiaId, motivo, opts) {
    const enRecepcion = !!(opts && opts.registradoPor);
    const ev = evaluarCancelacion(usuarioId, membresiaId);
    if (!ev.ok) return ev;
    const m = Gym.db.membresias.porId(membresiaId);
    const hoy = U.hoyISO();

    Gym.db.membresias.actualizar(m.id, {
      cancelada: true, fechaCancelacion: hoy, motivoCancelacion: U.limpiar(motivo) || 'Sin motivo',
      canceladaPor: enRecepcion ? opts.registradoPor : usuarioId
    });

    if (ev.reembolso > 0) {
      Gym.db.pagos.crear({
        usuarioId: usuarioId, membresiaId: m.id, metodoPago: 'Reversión al medio de pago', monto: -ev.reembolso,
        fechaPago: hoy, numeroRecibo: siguienteRecibo(), estado: 'reembolso', concepto: 'Reembolso plan ' + m.tipo
      });
    }

    // Sin membresía activa no puede asistir a clases: se liberan sus cupos.
    let liberadas = 0;
    const sigueActiva = ACTIVAS.indexOf(Gym.db.membresias.estadoDe(Gym.db.membresias.actualDe(usuarioId))) > -1;
    if (!sigueActiva) {
      Gym.db.inscripciones.porUsuario(usuarioId).forEach(function (i) { Gym.db.inscripciones.eliminar(i.id); liberadas++; });
    }

    const texto = (enRecepcion ? 'Recepción canceló tu plan ' : 'Cancelaste el plan ') + m.tipo + (ev.reembolso > 0 ? ' con reembolso de ' + U.formatoCOP(ev.reembolso) : ' sin reembolso') + '.';
    Gym.actividad.registrar(usuarioId, 'membresia', texto);
    Gym.actividad.notificar(usuarioId, 'membresia', 'Membresía cancelada',
      texto + (liberadas ? ' Se liberaron tus cupos en ' + liberadas + ' clase(s).' : ''));

    return { ok: true, reembolso: ev.reembolso, clasesLiberadas: liberadas };
  }

  /** ¿El usuario tiene hoy una membresía activa que incluya clases grupales? */
  function permiteClases(usuarioId) {
    const m = Gym.db.membresias.actualDe(usuarioId);
    if (ACTIVAS.indexOf(Gym.db.membresias.estadoDe(m)) === -1) return { ok: false, error: 'Necesitas una membresía activa para inscribirte en clases.' };
    const plan = planDe(m);
    if (plan && plan.clasesGrupales === false) return { ok: false, error: 'Tu plan ' + m.tipo + ' no incluye clases grupales.' };
    return { ok: true };
  }

  return {
    planDe: planDe, cotizar: cotizar, comprar: comprar,
    evaluarCancelacion: evaluarCancelacion, cancelar: cancelar, permiteClases: permiteClases,
    ESTADOS_ACTIVOS: ACTIVAS
  };
})();
