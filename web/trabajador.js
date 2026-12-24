// Calcula el recorrido fuera del hilo principal para no congelar la página.
importScripts('motor.js');
onmessage = async ev => {
  const { id, texto, x, y, metros, indice } = ev.data;
  try {
    const d = Motor.disena(texto, 1), h = metros / Motor.largoUnidad(d) / 1.1, r = Math.round(1300 + d.ancho * h / 2 + h), S = Motor.CUADRO, pide = [];
    for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) for (let j = Math.floor((y - r) / S); j <= (y + r) / S; j++)
      if (indice.includes(i + '_' + j)) pide.push(fetch('datos/' + i + '_' + j + '.json').then(z => { if (!z.ok) throw Error('datos'); return z.json(); }).then(q => ({ i, j, ...q })));
    const q = await Promise.all(pide), R = Motor.red(q, [x - r, y - r, x + r, y + r]);
    postMessage({ id, avance: .1 });
    const s = Motor.busca(R, texto, x, y, metros, { aviso: a => postMessage({ id, avance: .1 + .9 * a }) });
    postMessage({ id, rutas: s.map(k => ({ ruta: k.ruta, metros: k.metros, error: k.error, calles: Motor.calles(R, k.aris), tipos: Motor.tipos(R, k.aris) })) });
  } catch (e) { postMessage({ id, fallo: String(e.message || e) }); }
};
