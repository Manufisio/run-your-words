// Calcula recorridos fuera del hilo principal para no congelar la página. Se lanzan varios a la vez y cada uno hace una parte.
importScripts('motor.js', 'trazo.js');
let motor = null; const cuadros = new Map();
onmessage = async ev => {
  const { id, texto, x, y, metros, radio, parte, indice, datos } = ev.data, S = Motor.CUADRO;
  try {
    motor ??= Trazo.carga(await fetch('trazo.wasm').then(z => { if (!z.ok) throw Error('motor'); return z.arrayBuffer(); }));
    const d = Motor.disena(texto), h = metros / Motor.largoUnidad(d), r = Math.round(radio + d.ancho * h / 2 + 2.2 * h), pide = [], q = [];
    for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) for (let j = Math.floor((y - r) / S); j <= (y + r) / S; j++) { const k = i + '_' + j; if (!indice.includes(k)) continue; if (!cuadros.has(k)) pide.push(fetch(datos + k + '.json').then(z => { if (!z.ok) throw Error('datos'); return z.json(); }).then(c => cuadros.set(k, { i, j, ...c }))); q.push(k); }
    await Promise.all(pide);
    const s = (await motor).busca(Motor.red(q.map(k => cuadros.get(k)), [x - r, y - r, x + r, y + r]), texto, x, y, metros, { radio, parte, tope: 40000, cuantos: 6, aviso: p => postMessage({ id, avance: p }) });
    postMessage({ id, rutas: s.map(({ x: _, y: __, ...k }) => k) });
  } catch (e) { postMessage({ id, fallo: String(e.message || e) }); }
};
