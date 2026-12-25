// Precalcula los recorridos de muestra del barrio de Salamanca. Uso: node herramientas/ejemplos.js   Escribe web/ejemplos.json
// Solo guarda los que pasan el listón de lectura del motor. Conviene mirarlos antes de publicar.
const fs = require('fs'), W = __dirname + '/../web/', M = require(W + 'motor.js'), T = require(W + 'trazo.js'), C = require(W + 'ciudades.js').de('madrid'), D = W + 'datos/madrid/', S = M.CUADRO, o = {};
M.huso(C.epsg); const [x, y] = M.aUTM(C.inicio.lon, C.inicio.lat).map(Math.round);
(async () => { const motor = await T.carga(fs.readFileSync(W + 'trazo.wasm'));
const solo = process.argv[2], previo = solo ? JSON.parse(fs.readFileSync(W + 'ejemplos.json')) : {}; Object.assign(o, previo);
for (const [k, t, km] of solo ? [] : [['cris', 'CRIS', 6], ['contra', 'CONTRA', 11], ['el', 'EL', 3], ['cancer', 'CANCER', 11], ['casate', 'CASATE', 10], ['hola', 'HOLA', 6], ['todos', 'TODOS', 9]]) {
  const d = M.disena(t), h = km * 1000 / M.largoUnidad(d), r = Math.round(1500 + d.ancho * h / 2 + 2.2 * h), q = [];
  for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) for (let j = Math.floor((y - r) / S); j <= (y + r) / S; j++) { const f = D + i + '_' + j + '.json'; if (fs.existsSync(f)) q.push({ i, j, ...JSON.parse(fs.readFileSync(f)) }); }
  const s = motor.busca(M.red(q, [x - r, y - r, x + r, y + r]), t, x, y, km * 1000, { basta: 60 }); console.log(k, s.map(r => [Math.round(r.metros), r.nota.toFixed(2), r.cl].join(' ')).join(' | ')); if (!s.length) continue;
  o[k] = { texto: t, km, rutas: s.map(r => ({ ruta: r.ruta, metros: Math.round(r.metros), leg: r.leg, peor: r.peor, cl: r.cl, alto: Math.round(r.alto), giro: r.giro, lejos: Math.round(r.lejos), calles: r.calles.map(c => ({ n: c.n, m: Math.round(c.m) })), tipos: r.tipos })) };
}
// La frase entera, en dos renglones
{ const t = 'CRIS CONTRA EL CANCER', km = 21, L = M.renglones(t), u = L.map(l => M.largoUnidad(M.disena(l))), T0 = u.reduce((a, b) => a + b), q = []; for (let i = Math.floor((x - 9000) / S); i <= (x + 9000) / S; i++) for (let j = Math.floor((y - 9000) / S); j <= (y + 9000) / S; j++) { const f = D + i + '_' + j + '.json'; if (fs.existsSync(f)) q.push({ i, j, ...JSON.parse(fs.readFileSync(f)) }); }
  const red = (x, y, r) => M.red(q, [x - r, y - r, x + r, y + r]); let B = [];
  for (const f of [.9, .97, 1.04]) for (const b of motor.busca(red(x, y, 5500), L[0], x, y, km * 1000 * f * u[0] / T0, { radio: 2200, corte: 2.4, basta: 60, cuantos: 12 })) for (const r of motor.renglon(red(...b.ruta[b.ruta.length - 1], 5000), { ...b, lineas: [b.ruta] }, L[1], km * 1000 * f * u[1] / T0)) if (r.cl) B.push(r);
  B.sort((a, b) => a.nota - b.nota); const f = []; for (const r of B) if (f.length < 3 && f.every(z => Math.hypot(z.ruta[0][0] - r.ruta[0][0], z.ruta[0][1] - r.ruta[0][1]) > 150)) f.push(r); console.log('frase', f.map(r => Math.round(r.metros) + ' ' + r.nota.toFixed(2)).join(' | '));
  if (f.length) o.frase = { texto: t, km, rutas: f.map(r => ({ ruta: r.ruta, metros: Math.round(r.metros), leg: r.leg, peor: r.peor, cl: r.cl, lineas: 2, alto: Math.round(r.alto), giro: r.giro, lejos: Math.round(r.lejos), calles: r.calles.map(c => ({ n: c.n, m: Math.round(c.m) })), tipos: r.tipos })) }; }
fs.writeFileSync(W + 'ejemplos.json', '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}'); })();
