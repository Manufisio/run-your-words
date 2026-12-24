// Precalcula los recorridos de muestra. La portada usa web/ejemplos.json, con la mejor versión elegida a ojo.
const fs = require('fs'), M = require('../web/motor.js'), D = __dirname + '/../web/datos/madrid/', S = M.CUADRO, o = {};
const lector = M.preparaLector(JSON.parse(fs.readFileSync(__dirname + '/../web/lector.json')));
const x = 442234, y = 4475374; // barrio de Salamanca
for (const [k, t, kms] of [['cris', 'CRIS', [5.5, 6, 6.5]], ['contra', 'CONTRA', [11, 12, 13]], ['el', 'EL', [3, 3.5]], ['cancer', 'CANCER', [11, 12, 13]], ['casate', 'CASATE', [10, 11, 12]], ['todos', 'TODOS', [8, 9]]]) {
  const km = Math.max(...kms), d = M.disena(t), h = km * 1000 / M.largoUnidad(d) / 1.1, r = Math.round(1500 + d.ancho * h / 2 + 2 * h), q = [];
  for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) for (let j = Math.floor((y - r) / S); j <= (y + r) / S; j++) { const f = D + i + '_' + j + '.json'; if (fs.existsSync(f)) q.push({ i, j, ...JSON.parse(fs.readFileSync(f)) }); }
  const R = M.red(q, [x - r, y - r, x + r, y + r]);
  const todas = kms.flatMap(z => M.busca(R, t, x, y, z * 1000, { lector }).map(s => ({ ...s, z }))).sort((a, b) => a.nota - b.nota), f = [];
  for (const s of todas) if (f.length < 4 && f.every(z => Math.hypot(z.ruta[0][0] - s.ruta[0][0], z.ruta[0][1] - s.ruta[0][1]) > 60)) f.push(s);
  o[k] = { texto: t, km: Math.round(f[0].z), rutas: f.map(s => ({ ruta: s.ruta, metros: Math.round(s.metros), leg: +s.leg.toFixed(3), peor: +s.peor.toFixed(3), alto: Math.round(s.alto), lejos: Math.round(s.lejos), calles: M.calles(R, s.aris).map(c => ({ n: c.n, m: Math.round(c.m) })), tipos: M.tipos(R, s.aris) })) };
  console.log(k, o[k].rutas.map(r => [r.metros, r.leg, r.peor].join(' ')).join(' | '));
}
fs.writeFileSync('ejemplos.json', '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}');
