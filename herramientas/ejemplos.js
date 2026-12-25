// Precalcula los recorridos de muestra del barrio de Salamanca. Uso: node herramientas/ejemplos.js   Escribe web/ejemplos.json
// Solo guarda los que pasan el listón de lectura del motor. Conviene mirarlos antes de publicar.
const fs = require('fs'), W = __dirname + '/../web/', M = require(W + 'motor.js'), T = require(W + 'trazo.js'), C = require(W + 'ciudades.js').de('madrid'), D = W + 'datos/madrid/', S = M.CUADRO, o = {};
M.huso(C.epsg); const [x, y] = M.aUTM(C.inicio.lon, C.inicio.lat).map(Math.round);
(async () => { const motor = await T.carga(fs.readFileSync(W + 'trazo.wasm'));
for (const [k, t, km] of [['cris', 'CRIS', 6], ['contra', 'CONTRA', 11], ['el', 'EL', 3], ['cancer', 'CANCER', 11], ['casate', 'CASATE', 10], ['hola', 'HOLA', 6], ['todos', 'TODOS', 9]]) {
  const d = M.disena(t), h = km * 1000 / M.largoUnidad(d), r = Math.round(1500 + d.ancho * h / 2 + 2.2 * h), q = [];
  for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) for (let j = Math.floor((y - r) / S); j <= (y + r) / S; j++) { const f = D + i + '_' + j + '.json'; if (fs.existsSync(f)) q.push({ i, j, ...JSON.parse(fs.readFileSync(f)) }); }
  const s = motor.busca(M.red(q, [x - r, y - r, x + r, y + r]), t, x, y, km * 1000, { basta: 60 }); console.log(k, s.map(r => [Math.round(r.metros), r.nota.toFixed(2), r.cl].join(' ')).join(' | ')); if (!s.length) continue;
  o[k] = { texto: t, km, rutas: s.map(r => ({ ruta: r.ruta.map(p => p.map(v => Math.round(v * 10) / 10)), metros: Math.round(r.metros), leg: r.leg, peor: r.peor, cl: r.cl, alto: Math.round(r.alto), giro: r.giro, lejos: Math.round(r.lejos), calles: r.calles.map(c => ({ n: c.n, m: Math.round(c.m) })), tipos: r.tipos })) };
}
fs.writeFileSync(W + 'ejemplos.json', '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}'); })();
