// Prueba el servidor con Stripe y el correo simulados.
import assert from 'node:assert'; import fs from 'node:fs'; import { createHmac } from 'node:crypto';
import w, { valida } from './worker.mjs'; import Motor from '../web/motor.js';
const kv = new Map(), env = { LIMITE: { limit: async () => ({ success: true }) }, SITIO: 'https://manufisio.github.io/run-your-words/cris/', STRIPE_CLAVE: 'k', STRIPE_AVISOS: 'sec', CORREO_CLAVE: 'c', CORREO_DE: 'a@b.es', MAPAS: { get: async k => kv.get(k) ?? null, put: async (k, v) => void kv.set(k, v) } };
let sesion = null, correos = [], falla = false;
globalThis.fetch = async (u, o) => {
  if (u.endsWith('/checkout/sessions')) { const p = new URLSearchParams(o.body); sesion = { id: 'cs_test_abcdefghijkl', payment_status: 'unpaid', currency: 'eur', amount_total: Number(p.get('line_items[0][price_data][unit_amount]')), importe: p.get('line_items[0][price_data][unit_amount]'), metadata: { mapa: p.get('metadata[mapa]'), campana: p.get('metadata[campana]') }, customer_details: { email: 'x@y.es' } }; return Response.json({ url: 'https://checkout.stripe.com/x' }); }
  if (u.includes('/checkout/sessions/')) return u.endsWith(sesion.id) ? Response.json(sesion) : Response.json({}, { status: 404 });
  if (falla) return Response.json({}, { status: 500 }); correos.push(JSON.parse(o.body)); return Response.json({});
};
const B = 'https://s.dev', O = { origin: 'https://manufisio.github.io', 'content-type': 'application/json' }, E = JSON.parse(fs.readFileSync(new URL('../web/ejemplos.json', import.meta.url))), rec = E.cancer.rutas[0];
const donar = (x, h = O) => w.fetch(new Request(B + '/donar', { method: 'POST', headers: h, body: JSON.stringify({ palabra: 'CANCER', importe: 10, zona: 'Salamanca', recorridos: E.cancer.rutas, ...x }) }), env);
assert.equal((await donar({ importe: 1 })).status, 400); assert.equal((await donar({ importe: 10.5 })).status, 400); assert.equal((await donar({ palabra: 'constructor' })).status, 400); assert.equal((await donar({ recorridos: [rec, { ruta: [[1, 2]] }] })).status, 400); assert.equal((await donar({}, { ...O, origin: 'https://malo.es' })).status, 403);
const r = await donar(); assert.equal(r.status, 200); assert.equal((await r.json()).url, 'https://checkout.stripe.com/x'); assert.equal(sesion.importe, '1000');
const mapa = async id => (await w.fetch(new Request(B + '/mapa?sesion=' + id), env));
let m = await (await mapa(sesion.id)).json(); assert.equal(m.estado, 'pendiente'); assert.equal(m.recorridos, undefined); // sin pagar no hay mapa
assert.equal((await mapa('cs_test_inventadoooo')).status, 404); assert.equal((await mapa('../x')).status, 400);
const avisar = (ev, sec = 'sec', t = Math.floor(Date.now() / 1000)) => { const c = JSON.stringify(ev); return w.fetch(new Request(B + '/aviso', { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', sec).update(t + '.' + c).digest('hex')}` }, body: c }), env); };
const ev = () => ({ type: 'checkout.session.completed', data: { object: sesion } });
await avisar(ev()); assert.equal(correos.length, 0); sesion.payment_status = 'paid';
assert.equal((await avisar(ev(), 'falsa')).status, 400); assert.equal((await avisar(ev(), 'sec', 1000)).status, 400); assert.equal(correos.length, 0);
falla = true; assert.equal((await avisar(ev())).status, 500); falla = false;
assert.equal((await avisar(ev())).status, 200); await avisar(ev()); assert.equal(correos.length, 1); // un solo correo
const g = Buffer.from(correos[0].attachments[0].content, 'base64').toString(); assert.ok(g.includes('<trkpt') && g.includes('CÁNCER') && g.trim().endsWith('</gpx>'));
m = await (await mapa(sesion.id)).json(); assert.equal(m.estado, 'pagado'); assert.deepEqual(m.recorridos[0].ruta, rec.ruta); assert.equal(m.recorridos.length, E.cancer.rutas.length);
{ const F = 'CRIS CONTRA EL CANCER', L = { ...Motor.libre(F, 436200, 4474300, 4700, 0), libre: F, sitio: 'Casa de Campo', lejos: 900 }; const v = valida({ palabra: F, importe: 10, zona: 'x', recorridos: [L] }); assert.equal(v.recorridos[0].libre, F); assert.equal(v.recorridos[0].sitio, 'Casa de Campo'); }
// Abusos: ráfagas, envíos enormes sin longitud declarada y pagos por menos del mínimo o en otra moneda.
{ let n = 0; const e2 = { ...env, LIMITE: { limit: async () => ({ success: ++n <= 20 }) } }, pide = (b, extra = {}) => w.fetch(new Request(B + '/donar', { method: 'POST', headers: O, body: b, ...extra }), e2), bien = JSON.stringify({ palabra: 'CANCER', importe: 10, zona: 'x', recorridos: E.cancer.rutas });
  let si = 0; for (let i = 0; i < 100; i++) if ((await pide(bien)).status === 200) si++; assert.equal(si, 20);
  const gordo = new ReadableStream({ start(c) { for (let i = 0; i < 50; i++) c.enqueue(new Uint8Array(100000).fill(97)); c.close(); } }); assert.equal((await w.fetch(new Request(B + '/donar', { method: 'POST', headers: O, body: gordo, duplex: 'half' }), env)).status, 413);
  await donar(); Object.assign(sesion, { payment_status: 'paid', amount_total: 100 }); assert.equal((await (await mapa(sesion.id)).json()).recorridos, undefined); Object.assign(sesion, { amount_total: 1000, currency: 'jpy' }); assert.equal((await (await mapa(sesion.id)).json()).recorridos, undefined);
  assert.equal((await mapa(sesion.id)).headers.get('x-content-type-options'), 'nosniff'); }
assert.equal((await w.fetch(new Request(B + '/donar', { method: 'POST', headers: O, body: JSON.stringify({ palabra: 'CRIS CONTRA EL CANCER', importe: 10, zona: 'x', recorridos: E.frase.rutas }) }), env)).status, 200); // la frase entera por calles
console.log('Servidor correcto: sin pago no hay mapa, firmas falsas rechazadas, un correo con el GPX por donativo.');
