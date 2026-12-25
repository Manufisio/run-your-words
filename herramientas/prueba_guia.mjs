// Comprueba que la guía avisa de las medias vueltas. F: sale del palo de en medio, sube, va a la punta de arriba y vuelve por el mismo sitio.
import assert from 'node:assert/strict'; import S from '../web/guia.js'; import M from '../web/motor.js';
const o = [445000, 4480000], F = [[60, 60], [0, 60], [0, 120], [80, 120], [0, 120], [0, 0], [100, 0]].map(([x, y]) => [x + o[0], y + o[1]]);
const u = S.giros(F).filter(q => q.u); assert.equal(u.length, 1); assert.equal(u[0].x, o[0] + 80); assert.ok(Math.abs(u[0].vuelve - 140) < 6, 'repite el palo de arriba y medio tronco');
assert.equal(S.nombra(180), 'da la vuelta');
const g = S.Guia(F), dichas = []; let ant = null; for (let s = 0; s <= g.largo; s += 2) { const p = g.punto(s); g.mueve(p[0], p[1], 5); const v = g.vuelta(5); if (v) dichas.push(v.s - s); } assert.equal(dichas.length, 1); assert.ok(dichas[0] > 3 && dichas[0] < 25, 'avisa antes de llegar');
{ const h = S.Guia(F); for (let s = 0; s <= 200; s += 2) { const p = h.punto(s); h.mueve(p[0], p[1], 5); } assert.equal(h.pasado(), null); for (let d = 2; d < 34; d += 2) h.mueve(o[0] + 80 + d, o[1] + 120, 5); assert.ok(h.pasado(), 'si sigue de largo, lo dice'); }
assert.equal((M.gpx(F, 'F', u.map(q => ({ x: q.x, y: q.y, n: 'Vuelta 1', d: 'x' }))).match(/<wpt /g) || []).length, 1);
console.log('Guía correcta: avisa de la media vuelta antes de llegar y si se pasa de largo.');
