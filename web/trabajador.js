// Calcula recorridos fuera del hilo principal para no congelar la página. Se lanzan varios a la vez y cada uno hace una parte.
importScripts('motor.js', 'trazo.js');
let motor = null; const cuadros = new Map();
onmessage = async ev => {
  const { id, texto, x, y, metros, radio, parte, indice, datos, previas, corte, basta, cuantos } = ev.data, S = Motor.CUADRO;
  try {
    motor ??= Trazo.carga(await fetch('trazo.wasm').then(z => { if (!z.ok) throw Error('motor'); return z.arrayBuffer(); }));
    // Red de calles alrededor de un punto, con los archivos ya pedidos en memoria.
    const red = async (x, y, r) => { const pide = [], q = []; for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) for (let j = Math.floor((y - r) / S); j <= (y + r) / S; j++) { const k = i + '_' + j; if (!indice.includes(k)) continue; if (!cuadros.has(k)) pide.push(fetch(datos + k + '.json').then(z => { if (!z.ok) throw Error('datos'); return z.json(); }).then(c => cuadros.set(k, { i, j, ...c }))); q.push(k); } await Promise.all(pide); return Motor.red(q.map(k => cuadros.get(k)), [x - r, y - r, x + r, y + r]); };
    if (previas) { const o = []; let k = 0; for (const p of previas) { const [a, b] = p.ruta[p.ruta.length - 1]; o.push(...(await motor).renglon(await red(a, b, 4500 + 6 * p.alto), p, texto, metros)); postMessage({ id, avance: ++k / previas.length }); } return postMessage({ id, rutas: o }); }
    const d = Motor.disena(texto), h = metros / Motor.largoUnidad(d), r = Math.round(radio + d.ancho * h / 2 + 2.2 * h);
    const s = (await motor).busca(await red(x, y, r), texto, x, y, metros, { radio, parte, tope: 40000, cuantos: cuantos || 6, corte, basta, aviso: p => postMessage({ id, avance: p }) });
    postMessage({ id, rutas: s.map(({ x: _, y: __, ...k }) => k) });
  } catch (e) { postMessage({ id, fallo: String(e.message || e) }); }
};
