/**
 * tools/build-seed.js
 * -------------------------------------------------------------------------
 * Convierte data/datos.json en data/datos.seed.js (window.GYM_SEED = {...}).
 *
 * ¿Por qué existe? Si abres login.html con doble clic (protocolo file://),
 * el navegador bloquea fetch('data/datos.json'). El script embebido es el
 * respaldo que permite que el prototipo funcione igual sin servidor.
 *
 * Uso (cada vez que edites datos.json):   node tools/build-seed.js
 * -------------------------------------------------------------------------
 */
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const origen = path.join(raiz, 'data', 'datos.json');
const destino = path.join(raiz, 'data', 'datos.seed.js');

// Si el JSON es inválido, JSON.parse lanza un error claro antes de escribir nada.
const datos = JSON.parse(fs.readFileSync(origen, 'utf8'));

const salida =
  '/* ARCHIVO GENERADO por tools/build-seed.js a partir de data/datos.json. No editar a mano. */\n' +
  'window.GYM_SEED = ' + JSON.stringify(datos, null, 2) + ';\n';

fs.writeFileSync(destino, salida, 'utf8');
console.log('OK  ' + path.relative(raiz, destino) + '  (' + Object.keys(datos).length + ' colecciones)');
