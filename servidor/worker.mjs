// Servidor de la campaña de CRIS (Cloudflare Workers).
// 1) Abre la página de pago de Stripe de la Fundación. 2) Comprueba con Stripe que está pagado.
// 3) Entrega el mapa en la web y lo envía por correo. El dinero va a la cuenta de Stripe de CRIS: aquí no pasa nada.
import Motor from '../web/motor.js';
import Seguir from '../web/guia.js';
import Ciudades from '../web/ciudades.js';

const PALABRAS = { 'CRIS CONTRA EL CANCER': 'CRIS CONTRA EL CÁNCER', CRIS: 'CRIS', CONTRA: 'CONTRA', EL: 'EL', CANCER: 'CÁNCER' };
const MIN = 5, MAX = 3000, DIAS = 60 * 60 * 24 * 60;
const json = (d, estado, cors) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...cors } });
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;

// Lee el cuerpo contando lo que llega: la longitud declarada se puede omitir o falsear.
async function lee(req, tope) {
  if (Number(req.headers.get('content-length') || 0) > tope) return null; if (!req.body) return '';
  const r = req.body.getReader(), t = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.byteLength; if (n > tope) { await r.cancel(); return null; } t.push(value); }
  const u = new Uint8Array(n); let i = 0; for (const p of t) { u.set(p, i); i += p.byteLength; } return new TextDecoder().decode(u);
}
// Tope de peticiones por persona y minuto. Sin él, un programa podría llenar el almacén o saturar la cuenta de Stripe.
// Si falta configurarlo, no se atiende a nadie: mejor cerrado que abierto sin tope.
const pasa = async (env, req, que) => !!env.LIMITE && (await env.LIMITE.limit({ key: que + ':' + (req.headers.get('cf-connecting-ip') || '?') })).success;
const tx = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
function recorrido(r, palabra) {
  if (!Array.isArray(r?.ruta) || r.ruta.length < 5 || r.ruta.length > 3000) return null;
  if (!r.ruta.every(p => Array.isArray(p) && p.length === 2 && Number.isInteger(p[0]) && Number.isInteger(p[1]) && p[0] > 1e5 && p[0] < 9e5 && p[1] > 0 && p[1] < 1e7)) return null;
  const m = Motor.largo(r.ruta); if (m < 200 || m > 40000) return null;
  return { ruta: r.ruta, metros: Math.round(m), leg: num(r.leg, 0, 1) ? r.leg : 1, peor: num(r.peor, 0, 1) ? r.peor : 1, alto: num(r.alto, 1, 5000) ? r.alto : 100, lejos: num(r.lejos, 0, 1e5) ? r.lejos : 0,
    ...(r.libre && { libre: palabra, sitio: tx(r.sitio, 80), lado: num(r.lado, 1, 9999) ? r.lado : 100, verde: num(r.verde, 0, 100) ? r.verde : -1, mano: r.mano === true }),
    tipos: [0, 1, 2].map(i => num(r.tipos?.[i], 0, 1e5) ? r.tipos[i] : 0), calles: (Array.isArray(r.calles) ? r.calles : []).slice(0, 1).map(c => ({ n: tx(c?.n, 80), m: num(c?.m, 0, 1e5) ? c.m : 0 })) };
}
// El primero es el elegido. Los demás son las otras colocaciones de la misma palabra, incluidas en el donativo.
function valida(b) {
  const palabra = String(b?.palabra || '');
  if (!Object.hasOwn(PALABRAS, palabra)) return 'palabra';
  if (!Number.isInteger(b.importe) || b.importe < MIN || b.importe > MAX) return 'importe';
  if (!Array.isArray(b.recorridos) || !b.recorridos.length || b.recorridos.length > 4) return 'ruta';
  const recorridos = b.recorridos.map(r => recorrido(r, palabra)); if (recorridos.includes(null)) return 'ruta';
  const c = Ciudades.de(b.ciudad) || Ciudades.LISTA[0]; return { ciudad: c.id, palabra, importe: b.importe, zona: tx(b.zona, 80), recorridos };
}
const stripe = (env, ruta, datos) => fetch('https://api.stripe.com/v1/' + ruta, { method: datos ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + env.STRIPE_CLAVE, ...(datos && { 'content-type': 'application/x-www-form-urlencoded' }) }, body: datos && new URLSearchParams(datos).toString() });

async function donar(req, env, cors) {
  if (!await pasa(env, req, 'donar')) return json({ error: 'despacio' }, 429, cors);
  const t = await lee(req, 250000); if (t === null) return json({ error: 'tamano' }, 413, cors);
  let b; try { b = JSON.parse(t); } catch { return json({ error: 'formato' }, 400, cors); }
  const d = valida(b); if (typeof d === 'string') return json({ error: d }, 400, cors);
  const id = crypto.randomUUID(); await env.MAPAS.put('mapa:' + id, JSON.stringify(d), { expirationTtl: DIAS });
  const r = await stripe(env, 'checkout/sessions', {
    mode: 'payment', submit_type: 'donate', locale: 'es', client_reference_id: id, 'metadata[mapa]': id, 'metadata[campana]': 'run-your-words', 'metadata[palabra]': d.palabra,
    'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': String(d.importe * 100),
    'line_items[0][price_data][product_data][name]': 'Donativo a la Fundación CRIS contra el Cáncer', 'line_items[0][price_data][product_data][description]': `Incluye tu mapa para correr ${PALABRAS[d.palabra]}`,
    // Datos que CRIS necesita para el certificado de donación. Quedan en su cuenta de Stripe.
    'custom_fields[0][key]': 'nombre', 'custom_fields[0][label][type]': 'custom', 'custom_fields[0][label][custom]': 'Nombre y apellidos (para desgravar)', 'custom_fields[0][type]': 'text', 'custom_fields[0][optional]': 'true',
    'custom_fields[1][key]': 'nif', 'custom_fields[1][label][type]': 'custom', 'custom_fields[1][label][custom]': 'NIF (para desgravar)', 'custom_fields[1][type]': 'text', 'custom_fields[1][optional]': 'true',
    'custom_fields[2][key]': 'postal', 'custom_fields[2][label][type]': 'custom', 'custom_fields[2][label][custom]': 'Código postal (para desgravar)', 'custom_fields[2][type]': 'text', 'custom_fields[2][optional]': 'true',
    success_url: env.SITIO + '?pago={CHECKOUT_SESSION_ID}', cancel_url: env.SITIO + '?pago=no'
  });
  const s = await r.json(); if (!r.ok || !s.url) { console.log('stripe', r.status, s?.error?.code); return json({ error: 'pago' }, 502, cors); }
  return json({ url: s.url }, 200, cors);
}
async function mapa(url, env, cors) {
  const id = url.searchParams.get('sesion') || ''; if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id)) return json({ error: 'sesion' }, 400, cors);
  const r = await stripe(env, 'checkout/sessions/' + id); if (!r.ok) return json({ error: 'sesion' }, 404, cors);
  const s = await r.json(); if (s.metadata?.campana !== 'run-your-words') return json({ error: 'sesion' }, 404, cors);
  if (s.payment_status !== 'paid' || s.currency !== 'eur' || !(s.amount_total >= MIN * 100)) return json({ estado: 'pendiente' }, 200, cors);
  const d = await env.MAPAS.get('mapa:' + s.metadata.mapa); if (!d) return json({ error: 'caducado' }, 410, cors);
  return json({ estado: 'pagado', ...JSON.parse(d) }, 200, cors);
}
// Firma de Stripe: sin ella, cualquiera podría fingir un pago.
async function firmaValida(cuerpo, cab, secreto, ahora = Date.now() / 1000) {
  const p = (cab || '').split(',').map(x => x.split('=')), t = p.find(x => x[0] === 't')?.[1], v = p.filter(x => x[0] === 'v1').map(x => x[1]);
  if (!t || Math.abs(ahora - Number(t)) > 300) return false;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const h = [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(t + '.' + cuerpo)))].map(b => b.toString(16).padStart(2, '0')).join('');
  return v.some(x => { if (x?.length !== h.length) return false; let d = 0; for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ x.charCodeAt(i); return d === 0; });
}
async function aviso(req, env) {
  const cuerpo = await lee(req, 200000); if (cuerpo === null) return new Response('tamano', { status: 413 }); if (!await firmaValida(cuerpo, req.headers.get('stripe-signature'), env.STRIPE_AVISOS)) return new Response('firma', { status: 400 });
  const e = JSON.parse(cuerpo), s = e.data?.object;
  if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(e.type) || s?.payment_status !== 'paid' || s.currency !== 'eur' || !(s.amount_total >= MIN * 100) || s.metadata?.campana !== 'run-your-words') return new Response('ok');
  const clave = 'enviado:' + s.id; if (await env.MAPAS.get(clave)) return new Response('ok');
  const crudo = await env.MAPAS.get('mapa:' + s.metadata.mapa), para = s.customer_details?.email; if (!crudo || !para) { console.log('sin mapa o correo', s.id); return new Response('ok'); }
  const d = JSON.parse(crudo), c = Ciudades.de(d.ciudad) || Ciudades.LISTA[0], p = PALABRAS[d.palabra]; Motor.huso(c.epsg); const gpx = Motor.gpx(d.recorridos[0].ruta, 'CRIS contra el Cáncer: ' + p, Seguir.giros(d.recorridos[0].ruta).filter(q => q.u).map((q, i) => ({ x: q.x, y: q.y, n: 'Vuelta ' + (i + 1), d: 'Da la vuelta y vuelve por donde has venido' }))); let bin = ''; for (const b of new TextEncoder().encode(gpx)) bin += String.fromCharCode(b);
  const km = (d.recorridos[0].metros / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 });
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + env.CORREO_CLAVE, 'content-type': 'application/json', 'idempotency-key': s.id }, body: JSON.stringify({
    from: env.CORREO_DE, to: [para], subject: `Tu mapa para correr ${p}`,
    text: `Gracias por tu donativo a la Fundación CRIS contra el Cáncer.\n\nTe adjuntamos tu mapa, ${p}: ${km} km de un solo trazo.\n\nPara seguirlo con la flecha en el móvil, abre este enlace allí:\n${new URL('../guia.html', env.SITIO)}#t=${encodeURIComponent(d.palabra)}&r=${Seguir.mete(d.recorridos[0].ruta)}&c=${c.id}\n\nEn Garmin, abre el archivo en el móvil con Garmin Connect, guárdalo como trayecto y envíalo al reloj. En COROS, Suunto y Polar, ábrelo con la app de tu reloj.\n\nEmpieza a grabar en la salida y no pares hasta la última letra. Mira antes el recorrido: el mapa no sabe de obras ni de horarios de parques.\n\nDurante 60 días puedes verlo en el mapa y descargar los otros sitios aquí:\n${env.SITIO}?pago=${s.id}\n`,
    attachments: [{ filename: d.palabra.toLowerCase().replace(/ /g, '-') + '.gpx', content: btoa(bin) }] }) });
  if (!r.ok) { console.log('correo', r.status); return new Response('correo', { status: 500 }); } // Stripe lo reintenta
  await env.MAPAS.put(clave, '1', { expirationTtl: DIAS }); return new Response('ok');
}
export { firmaValida, valida };
export default {
  async fetch(req, env) {
    const url = new URL(req.url), origen = new URL(env.SITIO).origin, cors = { 'access-control-allow-origin': origen, 'access-control-allow-headers': 'content-type', vary: 'origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'access-control-allow-methods': 'GET,POST' } });
    try {
      if (req.method === 'POST' && url.pathname === '/donar') return req.headers.get('origin') === origen ? await donar(req, env, cors) : json({ error: 'origen' }, 403, cors);
      if (req.method === 'GET' && url.pathname === '/mapa') return await pasa(env, req, 'mapa') ? await mapa(url, env, cors) : json({ error: 'despacio' }, 429, cors);
      if (req.method === 'POST' && url.pathname === '/aviso') return await aviso(req, env);
    } catch (e) { console.log('error', e?.message); return json({ error: 'servidor' }, 500, cors); }
    return json({ error: 'no existe' }, 404, cors);
  }
};
