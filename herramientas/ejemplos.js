// Precalcula los recorridos de muestra del barrio de Salamanca. Uso: node herramientas/ejemplos.js   Escribe web/ejemplos.json
// Solo guarda los que pasan el listón de lectura del motor. Conviene mirarlos antes de publicar.
const fs = require('fs'), W = __dirname + '/../web/', M = require(W + 'motor.js'), C = require(W + 'ciudades.js').de('madrid'), D = W + 'datos/madrid/', S = M.CUADRO, o = {};
M.huso(C.epsg); const [x, y] = M.aUTM(C.inicio.lon, C.inicio.lat).map(Math.round);
for (const [k, t, kms] of [['cris', 'CRIS', [5.5, 6, 6.5]], ['contra', 'CONTRA', [11, 12, 13]], ['el', 'EL', [3]], ['cancer', 'CANCER', [11, 12, 13]], ['casate', 'CASATE', [10, 11, 12]], ['hola', 'HOLA', [6, 7]], ['todos', 'TODOS', [7, 8, 9]]]) {
  const km = Math.max(...kms), d = M.disena(t), h = km * 1000 / M.largoUnidad(d) / 1.1, r = Math.round(2000 + d.ancho * h / 2 + 2 * h), q = [];
  for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) for (let j = Math.floor((y - r) / S); j <= (y + r) / S; j++) { const f = D + i + '_' + j + '.json'; if (fs.existsSync(f)) q.push({ i, j, ...JSON.parse(fs.readFileSync(f)) }); }
  const R = M.red(q, [x - r, y - r, x + r, y + r]), f = [];
  for (const s of kms.flatMap(z => M.busca(R, t, x, y, z * 1000, { radio: 2000 }).map(s => ({ ...s, z }))).sort((a, b) => a.nota - b.nota)) if (f.length < 4 && f.every(z => Math.hypot(z.ruta[0][0] - s.ruta[0][0], z.ruta[0][1] - s.ruta[0][1]) > 60)) f.push(s);
  console.log(k, f.map(r => [Math.round(r.metros), r.med.toFixed(3), r.cl].join(' ')).join(' | ')); if (!f.length) continue;
  o[k] = { texto: t, km: Math.round(f[0].z), rutas: f.map(s => ({ ruta: s.ruta, metros: Math.round(s.metros), leg: s.leg, peor: s.peor, alto: Math.round(s.alto), giro: s.giro, lejos: Math.round(s.lejos), calles: M.calles(R, s.aris).map(c => ({ n: c.n, m: Math.round(c.m) })), tipos: M.tipos(R, s.aris) })) };
}
fs.writeFileSync(W + 'ejemplos.json', '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}');
