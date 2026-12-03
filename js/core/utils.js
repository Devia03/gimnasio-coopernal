/**
 * js/core/utils.js  ·  Gym.utils
 * -------------------------------------------------------------------------
 * Funciones de apoyo sin dependencias: ids, fechas, formato de moneda,
 * validaciones y el hash SHA-256 usado para SIMULAR el cifrado de contraseñas.
 *
 * Todo el proyecto usa scripts clásicos (sin módulos ES) colgados del
 * espacio de nombres global `Gym`, para que funcione abriendo los archivos
 * con doble clic (file://), donde los módulos ES y fetch están bloqueados.
 * -------------------------------------------------------------------------
 */
window.Gym = window.Gym || {};

Gym.utils = (function () {
  'use strict';

  /* ---------------------------------------------------------------------
     SHA-256 en JavaScript puro
     Se implementa a mano (en vez de crypto.subtle) porque crypto.subtle
     solo existe en contextos seguros y es asíncrono; así funciona igual
     en file://, http y https, y de forma síncrona.
     ⚠ Es una SIMULACIÓN: en un sistema real el hash se calcula en el
       servidor con un algoritmo lento (bcrypt/argon2), nunca en el cliente.
     --------------------------------------------------------------------- */
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  /** Rotación a la derecha de 32 bits. */
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

  /** Devuelve el SHA-256 (hex de 64 caracteres) de un texto UTF-8. */
  function sha256(texto) {
    const bytes = new TextEncoder().encode(texto);
    const bitLen = bytes.length * 8;

    // Relleno: 0x80, ceros hasta ≡ 56 (mod 64) y longitud en 64 bits.
    const total = (((bytes.length + 8) >> 6) + 1) << 6;
    const m = new Uint8Array(total);
    m.set(bytes);
    m[bytes.length] = 0x80;
    const vista = new DataView(m.buffer);
    vista.setUint32(total - 8, Math.floor(bitLen / 0x100000000));
    vista.setUint32(total - 4, bitLen >>> 0);

    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Uint32Array(64);

    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = vista.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map(function (n) { return n.toString(16).padStart(8, '0'); }).join('');
  }

  /* ---------------------------------------------------------------------
     Contraseñas
     --------------------------------------------------------------------- */

  /** Aleatorio criptográfico si existe; si no, Math.random (solo demo). */
  function bytesAleatorios(n) {
    const arr = new Uint8Array(n);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(arr);
    else for (let i = 0; i < n; i++) arr[i] = Math.floor(Math.random() * 256);
    return arr;
  }

  /** Sal aleatoria (hex) para que dos usuarios con la misma clave tengan hash distinto. */
  function generarSalt() {
    return Array.from(bytesAleatorios(8), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  /** Hash de contraseña = SHA-256(sal + ':' + contraseña). Mismo formato que data/datos.json. */
  function hashPassword(contrasena, salt) {
    return sha256(salt + ':' + contrasena);
  }

  /** Código numérico aleatorio de `n` dígitos (recuperación de contraseña, acceso temporal). */
  function generarCodigo(n) {
    const bytes = bytesAleatorios(n);
    return Array.from(bytes, function (b) { return b % 10; }).join('');
  }

  /**
   * Fortaleza de una contraseña: nivel 0-4 y etiqueta (solo orientativo).
   * Suma un punto por: ≥8 caracteres, ≥12 caracteres, mayúsculas+minúsculas, número+símbolo.
   */
  function fortalezaPassword(p) {
    if (!p) return { nivel: 0, etiqueta: '' };
    let nivel = 0;
    if (p.length >= 8) nivel++;
    if (p.length >= 12) nivel++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) nivel++;
    if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) nivel++;
    nivel = Math.max(nivel, p.length < 8 ? 1 : nivel);
    return { nivel: nivel, etiqueta: ['', 'Débil', 'Aceptable', 'Buena', 'Excelente'][nivel] };
  }

  /* ---------------------------------------------------------------------
     Identificadores
     --------------------------------------------------------------------- */

  /** Id único legible: prefijo + tiempo + azar. Ej.: usr_lq3k9x2a7f */
  function uid(prefijo) {
    return (prefijo || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /* ---------------------------------------------------------------------
     Fechas (siempre como texto ISO "AAAA-MM-DD", en hora local)
     --------------------------------------------------------------------- */

  function aISO(fecha) {
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const dd = String(fecha.getDate()).padStart(2, '0');
    return fecha.getFullYear() + '-' + mm + '-' + dd;
  }

  function hoyISO() { return aISO(new Date()); }

  /** Suma `n` días (puede ser negativo) a una fecha ISO. Usa mediodía para evitar saltos de horario. */
  function sumarDias(iso, n) {
    const f = new Date(iso + 'T12:00:00');
    f.setDate(f.getDate() + n);
    return aISO(f);
  }

  /** Días entre dos fechas ISO (b - a). */
  function diasEntre(a, b) {
    return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  }

  /** "2026-11-26" → "26 nov 2026". */
  function formatoFecha(iso) {
    if (!iso) return '—';
    return new Date(iso + 'T12:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  /** Fecha y hora local como texto ISO sin zona: "2026-11-26T18:45:00". */
  function ahoraISO() {
    const f = new Date();
    return aISO(f) + 'T' + String(f.getHours()).padStart(2, '0') + ':' +
      String(f.getMinutes()).padStart(2, '0') + ':' + String(f.getSeconds()).padStart(2, '0');
  }

  /** "2026-11-26T18:45:00" → "26 nov 2026, 6:45 p. m." (también acepta solo fecha). */
  function formatoFechaHora(iso) {
    if (!iso) return '—';
    if (iso.length <= 10) return formatoFecha(iso);
    return new Date(iso).toLocaleString('es-CO', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  /** "Hace 5 min", "Hace 3 h", "Ayer", o la fecha si es más antigua. */
  function haceCuanto(iso) {
    const f = new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso);
    const min = Math.round((Date.now() - f.getTime()) / 60000);
    if (min < 1) return 'Ahora';
    if (min < 60) return 'Hace ' + min + ' min';
    if (min < 60 * 24) return 'Hace ' + Math.round(min / 60) + ' h';
    const dias = diasEntre(iso.slice(0, 10), hoyISO());
    if (dias === 1) return 'Ayer';
    if (dias < 7) return 'Hace ' + dias + ' días';
    return formatoFecha(iso.slice(0, 10));
  }

  /** Días de la semana en español, con Lunes = 0 (como se guardan en `horarios`). */
  const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  /** Nombre del día de una fecha ISO ("2026-11-26" → "Jueves"). */
  function diaSemana(iso) { return DIAS_SEMANA[(new Date(iso + 'T12:00:00').getDay() + 6) % 7]; }

  /** Iniciales para el avatar: "Camila Ortiz Londoño" → "CO". */
  function iniciales(nombre) {
    return limpiar(nombre).split(' ').filter(Boolean).slice(0, 2)
      .map(function (p) { return p.charAt(0).toUpperCase(); }).join('') || '?';
  }

  /* ---------------------------------------------------------------------
     Formato de moneda (pesos colombianos): 80000 → "$ 80.000"
     --------------------------------------------------------------------- */
  const fmtCOP = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
  function formatoCOP(n) { return fmtCOP.format(Number(n) || 0); }

  /* ---------------------------------------------------------------------
     Texto y validaciones
     --------------------------------------------------------------------- */

  /** Quita espacios sobrantes y colapsa espacios internos. */
  function limpiar(t) { return String(t == null ? '' : t).trim().replace(/\s+/g, ' '); }

  /** Minúsculas + sin espacios: forma canónica para comparar correos e identificadores. */
  function normalizar(t) { return limpiar(t).toLowerCase(); }

  /** Escapa HTML antes de insertar texto de usuario con innerHTML (evita XSS). */
  function escaparHTML(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  const esEmail = function (t) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) && t.length <= 100; };
  const esCedula = function (t) { return /^\d{6,12}$/.test(t); };            // solo dígitos, 6-12
  const soloDigitos = function (t) { return String(t || '').replace(/[\s+\-().]/g, ''); };
  const esTelefono = function (t) { return /^\d{7,15}$/.test(soloDigitos(t)); };

  /**
   * Reglas de contraseña: 8-64 caracteres, al menos una letra y un número.
   * Devuelve un mensaje de error o '' si es válida.
   */
  function errorPassword(p) {
    if (!p || p.length < 8) return 'Debe tener al menos 8 caracteres.';
    if (p.length > 64) return 'No puede superar 64 caracteres.';
    if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Debe incluir al menos una letra y un número.';
    return '';
  }

  return {
    sha256: sha256, generarSalt: generarSalt, hashPassword: hashPassword, generarCodigo: generarCodigo,
    fortalezaPassword: fortalezaPassword, uid: uid,
    hoyISO: hoyISO, sumarDias: sumarDias, diasEntre: diasEntre, formatoFecha: formatoFecha, formatoCOP: formatoCOP,
    ahoraISO: ahoraISO, formatoFechaHora: formatoFechaHora, haceCuanto: haceCuanto,
    DIAS_SEMANA: DIAS_SEMANA, diaSemana: diaSemana, iniciales: iniciales,
    limpiar: limpiar, normalizar: normalizar, escaparHTML: escaparHTML,
    esEmail: esEmail, esCedula: esCedula, esTelefono: esTelefono, soloDigitos: soloDigitos, errorPassword: errorPassword
  };
})();
