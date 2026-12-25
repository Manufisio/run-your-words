// Comprueba el motor de encaje con una cuadrícula inventada: LOVE tiene que salir, ser continuo e ir solo por calles.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import M from '../web/motor.js'; import T from '../web/trazo.js';
const e = [], K = 24, P = 95, z = 440000, S = M.CUADRO; const i0 = Math.floor(z / S), j0 = Math.floor(4480000 / S), bx = i0 * S + 2600, by = j0 * S + 2600;
for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { const x = 2600 + i * P, y = 2600 + j * P; if (i < K - 1) e.push([0, 1, x, y, P, 0]); if (j < K - 1) e.push([0, 1, x, y, 0, P]); if ((i + j) % 3 === 0 && i < K - 1 && j < K - 1) e.push([2, 0, x, y, P, P]); }
const c = [bx + K * P / 2, by + K * P / 2], R = M.red([{ i: i0, j: j0, n: ['', 'Calle Uno'], e }], [bx - 4000, by - 4000, bx + 6000, by + 6000]), motor = await T.carga(fs.readFileSync(new URL('../web/trazo.wasm', import.meta.url)));
const s = motor.busca(R, 'LOVE', ...c, 6000, { basta: 3 }); assert.ok(s.length, 'LOVE tiene que salir'); const r = s[0];
let L = 0; for (let i = 1; i < r.ruta.length; i++) { const d = Math.hypot(r.ruta[i][0] - r.ruta[i - 1][0], r.ruta[i][1] - r.ruta[i - 1][1]); assert.ok(d < 1500 && r.ruta[i].every(Number.isInteger), 'sin saltos'); L += d; }
assert.ok(Math.abs(L - r.metros) < 5); assert.ok(L > 5100 && L < 7000, 'cerca de los km pedidos'); assert.ok(r.cl > 0 && r.calles.length);
for (const [x, y] of r.ruta) { const u = (x - bx) % P, v = (y - by) % P, cerca = q => Math.min(q, P - q) < 1.5; assert.ok(cerca(u) || cerca(v) || Math.abs(u - v) < 1.5, 'fuera de la calle'); }
assert.equal(motor.busca(M.red([{ i: i0, j: j0, n: [''], e: [[0, 0, 2600, 2600, 900, 0]] }], [bx - 4000, by - 4000, bx + 6000, by + 6000]), 'LOVE', ...c, 6000).length, 0); // sin calles no inventa nada
console.log('Motor correcto: LOVE sale, es continuo, va por calles y cumple los kilómetros. Nota', r.nota.toFixed(2));
