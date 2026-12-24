// Calcula el recorrido fuera del hilo principal para no congelar la página.
importScripts('motor.js');
let lector = null;
onmessage = async ev => {
  const { id, texto, x, y, metros, indice, datos } = ev.data, S = Motor.CUADRO, cuadros = new Map();
  const trae = async r => {
    const pide = [];
    for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) for (let j = Math.floor((y - r) / S); j <= (y + r) / S; j++) { const k = i + '_' + j; if (indice.includes(k) && !cuadros.has(k)) { cuadros.set(k, null); pide.push(fetch(datos + k + '.json').then(z => { if (!z.ok) throw Error('datos'); return z.json(); }).then(q => cuadros.set(k, { i, j, ...q }))); } }
    await Promise.all(pide); return Motor.red([...cuadros.values()], [x - r, y - r, x + r, y + r]);
  };
  try {
    lector ??= Motor.preparaLector(await fetch('lector.json').then(r => r.json()));
    const d = Motor.disena(texto), h = metros / Motor.largoUnidad(d) / 1.1, extra = d.ancho * h / 2 + 2 * h;
    const prueba = async (radio, a, b, lejos) => { const R = await trae(Math.round(radio + extra)); return Motor.busca(R, texto, x, y, metros, { lector, radio, aviso: p => postMessage({ id, avance: a + (b - a) * p, lejos }) }).map(k => ({ ruta: k.ruta, metros: k.metros, leg: k.leg, peor: k.peor, alto: k.alto, lejos: Math.round(k.lejos), calles: Motor.calles(R, k.aris), tipos: Motor.tipos(R, k.aris) })); };
    let s = await prueba(1500, .05, .5);
    // Si cerca no hay calles para letras claras, se busca más lejos.
    if (!s.length || s[0].peor < .6) { const t = await prueba(3200, .5, 1, true), v = q => q.leg + q.peor - q.lejos / 12000; s = [...s, ...t].sort((a, b) => v(b) - v(a)); const f = []; for (const q of s) if (f.length < 4 && f.every(z => Math.hypot(z.ruta[0][0] - q.ruta[0][0], z.ruta[0][1] - q.ruta[0][1]) > 80)) f.push(q); s = f; }
    postMessage({ id, rutas: s });
  } catch (e) { postMessage({ id, fallo: String(e.message || e) }); }
};
