// Motor: convierte una palabra en un recorrido por calles reales.
// Sin dependencias ni servicios externos. Coordenadas en metros (UTM; el huso lo pone cada ciudad con Motor.huso, y por defecto es el 30 norte).
(function (raiz) {
  // Letras de un solo trazo: [ancho, puntos]. x: 0..1, y: 0 (suelo)..1 (techo). Varias formas por letra.
  // Cada una es un paseo cerrado que sale y vuelve a su pie. Del pie baja a la línea del subrayado,
  // que une todas las letras: así quedan sueltas y legibles, y se corren sin parar.
  const LETRAS = {
    A: [[0.62,[0,0,0,0.5,0,1,1,1,1,0.5,1,0,1,0.5,0,0.5,0,0]],[0.62,[1,0,1,0.5,1,1,0,1,0,0.5,0,0,0,0.5,1,0.5,1,0]]],
    B: [[0.62,[0.5,0,0,0,0,0.5,0,1,0.85,1,0.85,0.5,0,0.5,0.85,0.5,1,0.5,1,0,0.5,0]]],
    C: [[0.6,[0.5,0,1,0,0.5,0,0,0,0,1,1,1,0,1,0,0,0.5,0]]],
    D: [[0.62,[0.4,0,0,0,0,1,0.65,1,1,0.72,1,0.28,0.65,0,0.4,0]]],
    E: [[0.58,[0.5,0,1,0,0.5,0,0,0,0,0.5,0.85,0.5,0,0.5,0,1,1,1,0,1,0,0.5,0,0,0.5,0]]],
    F: [[0.58,[0,0,0,0.5,0.85,0.5,0,0.5,0,1,1,1,0,1,0,0.5,0,0]]],
    G: [[0.65,[0.5,0,1,0,1,0.5,0.5,0.5,1,0.5,1,0,0.5,0,0,0,0,1,1,1,0,1,0,0,0.5,0]]],
    H: [[0.62,[0,0,0,0.5,0,1,0,0.5,1,0.5,1,1,1,0.5,1,0,1,0.5,0,0.5,0,0]],[0.62,[1,0,1,0.5,1,1,1,0.5,0,0.5,0,1,0,0.5,0,0,0,0.5,1,0.5,1,0]]],
    I: [[0,[0,0,0,1,0,0]]],
    J: [[0.55,[0.5,0,0,0,0,0.35,0,0,0.5,0,1,0,1,1,1,0,0.5,0]]],
    K: [[0.6,[0,0,0,0.5,0,1,0,0.5,1,1,0,0.5,1,0,0,0.5,0,0]]],
    L: [[0.55,[0.5,0,1,0,0.5,0,0,0,0,1,0,0,0.5,0]]],
    M: [[0.85,[0,0,0,1,0.5,0.45,1,1,1,0,1,1,0.5,0.45,0,1,0,0]],[0.85,[0.5,0,0.5,1,0,1,0,0,0,1,0.5,1,1,1,1,0,1,1,0.5,1,0.5,0]]],
    N: [[0.65,[0,0,0,1,1,0,1,1,1,0,0,1,0,0]],[0.62,[0,0,0,1,1,1,1,0,1,1,0,1,0,0]],[0.62,[1,0,1,1,0,1,0,0,0,1,1,1,1,0]]],
    O: [[0.62,[0.5,0,0,0,0,1,1,1,1,0,0.5,0]]],
    P: [[0.6,[0,0,0,0.5,0,1,1,1,1,0.5,0,0.5,0,0]]],
    Q: [[0.65,[0.5,0,0,0,0,1,1,1,1,0,0.55,0.4,1,0,0.5,0]]],
    R: [[0.62,[0,0,0,0.5,0,1,1,1,1,0.5,0.45,0.5,1,0,0.45,0.5,0,0.5,0,0]]],
    S: [[0.6,[0.5,0,0,0,0.5,0,1,0,1,0.5,0,0.5,0,1,1,1,0,1,0,0.5,1,0.5,1,0,0.5,0]]],
    T: [[0.8,[0.5,0,0.5,1,0,1,0.5,1,1,1,0.5,1,0.5,0]]],
    U: [[0.62,[0.5,0,0,0,0,1,0,0,0.5,0,1,0,1,1,1,0,0.5,0]]],
    V: [[0.75,[0.5,0,0,1,0.5,0,1,1,0.5,0]]],
    W: [[1,[0.25,0,0,1,0.25,0,0.5,0.6,0.75,0,1,1,0.75,0,0.5,0.6,0.25,0]],[0.9,[0.5,0,0,0,0,1,0,0,0.5,0,0.5,1,0.5,0,1,0,1,1,1,0,0.5,0]]],
    X: [[0.65,[0,0,0.5,0.5,0,1,0.5,0.5,1,1,0.5,0.5,1,0,0.5,0.5,0,0]]],
    Y: [[0.7,[0.5,0,0.5,0.5,0,1,0.5,0.5,1,1,0.5,0.5,0.5,0]],[0.65,[0.5,0,0.5,0.5,0,0.5,0,1,0,0.5,0.5,0.5,1,0.5,1,1,1,0.5,0.5,0.5,0.5,0]]],
    Z: [[0.62,[0.5,0,1,0,0.5,0,0,0,1,1,0,1,1,1,0,0,0.5,0]]],
    // La Ñ es una N con su raya encima, unida por la derecha para no levantar el trazo. Es la única que sube de 1.
    'Ñ': [[0.65,[0,0,0,1,1,0,1,1,0.78,1.28,1,1.28,0,1.28,0.78,1.28,1,1,1,0,0,1,0,0]],[0.62,[0,0,0,1,1,1,0.78,1.28,1,1.28,0,1.28,0.78,1.28,1,1,1,0,1,1,0,1,0,0]]],
    0: [[0.5,[0.5,0,0,0,0,1,1,1,1,0,0.5,0]]],
    1: [[0.4,[1,0,1,1,0,0.68,1,1,1,0]]],
    2: [[0.6,[0.5,0,1,0,0.5,0,0,0,0,0.5,1,0.5,1,1,0,1,1,1,1,0.5,0,0.5,0,0,0.5,0]]],
    3: [[0.6,[0.5,0,0,0,1,0,1,0.5,0.2,0.5,1,0.5,1,1,0,1,1,1,1,0,0.5,0]]],
    4: [[0.62,[1,0,1,0.4,0,0.4,0,1,0,0.4,1,0.4,1,1,1,0]]],
    5: [[0.6,[0.5,0,0,0,0.65,0,1,0.16,1,0.4,0.65,0.56,0,0.56,0,1,1,1,0,1,0,0.56,0.65,0.56,1,0.4,1,0.16,0.65,0,0.5,0]]],
    6: [[0.6,[0.5,0,0,0,0,1,1,1,0,1,0,0.52,1,0.52,1,0,0.5,0]]],
    7: [[0.6,[0.3,0,1,1,0,1,1,1,0.3,0]]],
    8: [[0.6,[0.5,0,0,0,0,0.5,0,1,1,1,1,0.5,0,0.5,1,0.5,1,0,0.5,0]]],
    9: [[0.6,[0.5,0,0,0,1,0,1,1,0,1,0,0.48,1,0.48,1,0,0.5,0]]]
  };
  const CUADRO = 8000; // lado en metros de cada archivo de calles
  const RARAS = { 'Ø': 'O', 'Æ': 'AE', 'Œ': 'OE', 'Ł': 'L', 'Đ': 'D', 'Ð': 'D', 'Þ': 'TH', 'ẞ': 'SS', 'İ': 'I', '&': ' Y ' };
  // Quedan las letras de la A a la Z, la Ñ y los números. Las tildes se quitan y las letras de otros idiomas se acercan.
  const limpia = t => t.toUpperCase().normalize('NFC').replace(/[ØÆŒŁĐÐÞẞİ&]/g, c => RARAS[c]).replace(/Ñ/g, '\u0001').normalize('NFD').replace(/\u0001/g, 'Ñ').replace(/[^A-ZÑ0-9 ]/g, '').replace(/ +/g, ' ').trim();

  const HUECO = .5, ESP = .5, PIE = .45;
  const pares = p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
  // La última letra no vuelve al pie: acaba en su último trazo nuevo. La primera empieza en un extremo.
  function recorta(p) { const v = new Set(); let f = 0; for (let i = 1; i < p.length; i++) { const k = [p[i - 1], p[i]].map(String).sort().join('|'); if (!v.has(k)) { v.add(k); f = i; } } return p.slice(0, f + 1); }
  function paseo(P, t, primera, ultima) { const p = [[P[0][0], -t], ...P, [P[0][0], -t]]; if (ultima && !primera) return recorta(p); if (primera && !ultima) return recorta([...p].reverse()).reverse(); if (primera && ultima) return recorta(P); return p; }
  // Diseño ideal, con altura 1.
  function disena(texto) {
    const letras = [], T = limpia(texto), n = T.replace(/ /g, '').length; let x = 0, k = 0;
    for (const c of T) { if (c === ' ') { x += ESP; continue; } const [w, p] = LETRAS[c][0]; letras.push({ c, pts: paseo(pares(p).map(q => [x + q[0] * w, q[1]]), PIE, !k, k === n - 1), x0: x, x1: x + w }); x += w + HUECO; k++; }
    return { letras, ancho: x - HUECO };
  }
  const largo = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
  const largoUnidad = d => largo(d.letras.flatMap(l => l.pts));

  // ---------- Red de calles ----------
  function red(cuadros, caja) { // cuadros: [{i,j,n,e}], caja: [x0,y0,x1,y1]
    const S = CUADRO, id = new Map(), nx = [], ny = [], ady = [], ar = [];
    const nodo = (x, y) => { const k = x * 1e7 + y; let n = id.get(k); if (n === undefined) { n = nx.length; id.set(k, n); nx.push(x); ny.push(y); ady.push([]); } return n; };
    for (const q of cuadros) for (const r of q.e) {
      let x = r[2] + q.i * S, y = r[3] + q.j * S; const p = [[x, y]];
      for (let k = 4; k < r.length; k += 2) { x += r[k]; y += r[k + 1]; p.push([x, y]); }
      const m = p[p.length >> 1];
      if (m[0] < caja[0] || m[0] > caja[2] || m[1] < caja[1] || m[1] > caja[3]) continue;
      const a = nodo(...p[0]), b = nodo(...p[p.length - 1]), e = ar.length;
      ar.push({ a, b, p, l: largo(p), t: r[0], n: q.n[r[1]] }); ady[a].push(e); ady[b].push(e);
    }
    return { nx, ny, ady, ar, caja };
  }
  // Letras que se confunden cuando falta una diagonal: si lo dibujado se parece igual o más a la otra, no vale.
  const RIVAL = { R: 'A', K: 'HA', V: 'UO', W: 'U', X: 'HA', Z: '2', N: 'A', M: 'A', Y: 'U', G: 'C6', Q: 'O', D: 'O', 7: '1', 2: 'Z', 4: 'H', 6: 'G', 9: 'A' };
  const c1 = 'NMÑWY'; // letras con versión sin diagonales
  // Dirección de la cuadrícula del barrio, entre -45 y 45 grados, si la hay: la que reúne más metros de calle.
  function cuadricula(R, cx, cy, rad) {
    const H = new Float64Array(90); let T = 0;
    for (const e of R.ar) for (let i = 1; i < e.p.length; i++) { const [a, b] = e.p[i - 1], [c, d] = e.p[i], l = Math.hypot(c - a, d - b); if (l < 15 || Math.hypot(a - cx, b - cy) > rad) continue; const g = ((Math.atan2(d - b, c - a) * 180 / Math.PI) % 90 + 90) % 90; H[Math.floor(g)] += l; T += l; }
    let m = 0, k = 0; for (let i = 0; i < 90; i++) { let s = 0; for (let j = -3; j <= 3; j++) s += H[(i + j + 90) % 90]; if (s > m) { m = s; k = i; } }
    return T && m / T > .3 ? { giro: k > 45 ? k - 89.5 : k + .5, parte: m / T } : null;
  }
  const alza = l => l.includes('Ñ') ? .3 : 0; // sitio de más para la raya de la Ñ
  const lineas = texto => limpia(texto).split(' ');
  const LIB = { hueco: .42, pie: .3, aire: .35 }; // en espacio abierto se puede apretar más
  const anchoLinea = (l, hu) => { let x = 0; for (const c of l) x += c === ' ' ? ESP : LETRAS[c][0][0] + hu; return x - hu; };
  // Reparte las palabras en líneas para que el conjunto sea lo más cuadrado posible.
  function parte(texto) {
    const W = lineas(texto), n = W.length; if (n > 12) return W; let mj = null;
    for (let m = 0; m < 1 << (n - 1); m++) { const L = [W[0]]; for (let i = 1; i < n; i++) if (m >> (i - 1) & 1) L.push(W[i]); else L[L.length - 1] += ' ' + W[i]; const lado = Math.max(...L.map(l => anchoLinea(l, LIB.hueco)), 1 + LIB.pie + (L.length - 1) * (1 + LIB.pie + LIB.aire) + L.reduce((s, l) => s + alza(l), 0)) + .01 * L.length; if (!mj || lado < mj.lado) mj = { lado, L }; }
    return mj.L;
  }
  function disenaFrase(texto, F = lineas(texto), o = { hueco: HUECO, pie: PIE, aire: .4 }) {
    const an = F.map(f => anchoLinea(f, o.hueco)), An = Math.max(...an), D = 1 + o.pie + o.aire, r = [], total = F.join('').replace(/ /g, '').length; let hechas = 0, y = 0;
    F.forEach((f, i) => {
      const der = i % 2 === 0, L = []; let x = (An - an[i]) / 2;
      for (const c of f) { if (c === ' ') { x += ESP; continue; } const [w, p] = LETRAS[c][0]; L.push(pares(p).map(q => [x + q[0] * w, q[1]])); x += w + o.hueco; }
      for (let k = 0; k < L.length; k++) { const P = paseo(L[der ? k : L.length - 1 - k], o.pie, !hechas, ++hechas === total); r.push(...P.map(q => [q[0], q[1] + y])); }
      if (i < F.length - 1) { const X = der ? An + .4 : -.4; r.push([X, y - o.pie]); y -= D + alza(F[i + 1]); r.push([X, y - o.pie]); }
    });
    const X = r.map(p => p[0]), Y = r.map(p => p[1]); return { pts: r, lineas: F, ancho: An, x0: Math.min(...X), x1: Math.max(...X), arriba: Math.max(...Y), abajo: Math.min(...Y) };
  }
  // Diseño para espacio abierto: frase de una o varias líneas en un solo trazo.
  const abierto = texto => { const d = disenaFrase(texto, parte(texto), LIB); return { ...d, U: largo(d.pts), lado: Math.max(d.x1 - d.x0, d.arriba - d.abajo) }; };
  // En una explanada no hacen falta calles: letras perfectas, centradas en (cx,cy).
  function libre(texto, cx, cy, metros, grados) {
    const d = abierto(texto), h = metros / d.U, t = grados * Math.PI / 180, co = Math.cos(t), si = Math.sin(t), mx = (d.x0 + d.x1) / 2, my = (d.arriba + d.abajo) / 2, r = [];
    for (const [x, y] of d.pts) { const u = (x - mx) * h, v = (y - my) * h, p = [Math.round(cx + u * co - v * si), Math.round(cy + u * si + v * co)], q = r[r.length - 1]; if (!q || q[0] !== p[0] || q[1] !== p[1]) r.push(p); }
    return { ruta: r, metros: largo(r), leg: 1, peor: 1, alto: h, lado: d.lado * h, lejos: 0, calles: [], tipos: [0, 0, 0] };
  }
  // Metros por tipo de vía: calle, carretera sin datos de acera, senda o camino.
  function tipos(R, aris) { const t = [0, 0, 0]; for (const [e] of aris) t[R.ar[e].t] += R.ar[e].l; return t.map(Math.round); }

  // Lista de calles por las que se pasa, en orden.
  function calles(R, aris) { const o = []; for (const [e] of aris) { const E = R.ar[e], n = E.n || 'Camino sin nombre', u = o[o.length - 1]; if (u && u.n === n) u.m += E.l; else o.push({ n, m: E.l }); } return o; }

  // UTM 30N (GRS80) -> lon/lat y vuelta
  const A = 6378137, FF = 1 / 298.257222101, E2 = FF * (2 - FF), K0 = .9996, EP = E2 / (1 - E2);
  let LON0 = -3, NORTE0 = 0; const huso = epsg => { const z = epsg % 100; LON0 = z * 6 - 183; NORTE0 = Math.floor(epsg / 100) === 327 ? 1e7 : 0; };
  function aLonLat(x, y) {
    x -= 5e5; y -= NORTE0; const M = y / K0, mu = M / (A * (1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256)), e1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
    const f = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + 151 * e1 ** 3 / 96 * Math.sin(6 * mu) + 1097 * e1 ** 4 / 512 * Math.sin(8 * mu);
    const s = Math.sin(f), c = Math.cos(f), t = Math.tan(f) ** 2, C1 = EP * c * c, N = A / Math.sqrt(1 - E2 * s * s), Rr = A * (1 - E2) / (1 - E2 * s * s) ** 1.5, D = x / (N * K0);
    const la = f - N * Math.tan(f) / Rr * (D * D / 2 - (5 + 3 * t + 10 * C1 - 4 * C1 ** 2 - 9 * EP) * D ** 4 / 24 + (61 + 90 * t + 298 * C1 + 45 * t * t - 252 * EP - 3 * C1 ** 2) * D ** 6 / 720);
    const lo = (D - (1 + 2 * t + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * t - 3 * C1 ** 2 + 8 * EP + 24 * t * t) * D ** 5 / 120) / c;
    return [lo * 180 / Math.PI + LON0, la * 180 / Math.PI];
  }
  function aUTM(lon, lat) {
    const f = lat * Math.PI / 180, l = (lon - LON0) * Math.PI / 180, s = Math.sin(f), c = Math.cos(f), N = A / Math.sqrt(1 - E2 * s * s), T = Math.tan(f) ** 2, C1 = EP * c * c, a = l * c;
    const M = A * ((1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256) * f - (3 * E2 / 8 + 3 * E2 ** 2 / 32 + 45 * E2 ** 3 / 1024) * Math.sin(2 * f) + (15 * E2 ** 2 / 256 + 45 * E2 ** 3 / 1024) * Math.sin(4 * f) - 35 * E2 ** 3 / 3072 * Math.sin(6 * f));
    return [5e5 + K0 * N * (a + (1 - T + C1) * a ** 3 / 6 + (5 - 18 * T + T * T + 72 * C1 - 58 * EP) * a ** 5 / 120), NORTE0 + K0 * (M + N * Math.tan(f) * (a * a / 2 + (5 - T + 9 * C1 + 4 * C1 ** 2) * a ** 4 / 24 + (61 - 58 * T + T * T + 600 * C1 - 330 * EP) * a ** 6 / 720))];
  }
  function gpx(ruta, nombre, avisos = []) { // avisos: puntos [{x, y, n, d}] que algunos relojes anuncian al llegar
    const esc = s => s.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]), P = [];
    for (let i = 0; i < ruta.length; i++) { // un punto cada 20 m como mucho
      if (i) { const [a, b] = [ruta[i - 1], ruta[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20); for (let k = 1; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      P.push(ruta[i]);
    }
    return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Run Your Words (prototipo)" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>' + esc(nombre) + '</name></metadata>\n' + avisos.map(a => { const [o, l] = aLonLat(a.x, a.y); return `<wpt lat="${l.toFixed(6)}" lon="${o.toFixed(6)}"><name>${esc(a.n)}</name><desc>${esc(a.d)}</desc></wpt>\n`; }).join('') + '<trk><name>' + esc(nombre) + '</name><type>running</type><trkseg>\n' +
      P.map(p => { const [o, a] = aLonLat(...p); return `<trkpt lat="${a.toFixed(6)}" lon="${o.toFixed(6)}"></trkpt>`; }).join('\n') + '\n</trkseg></trk>\n</gpx>\n';
  }
  // Formas de cada letra para encajar en calles: las de siempre y otras redondeadas, que casan con calles curvas. El tercer valor es cuánto cuesta reconocerla.
  const CURVAS = {
    O: [[.75, [.5,0,0,.5,.5,1,1,.5,.5,0]], [.68, [.3,0,0,.28,0,.72,.3,1,.7,1,1,.72,1,.28,.7,0,.3,0]]], C: [[.62, [1,0,.35,0,0,.28,0,.72,.35,1,1,1]]], U: [[.64, [0,1,0,.3,.3,0,.7,0,1,.3,1,1]]], D: [[.62, [0,0,0,1,.55,1,1,.65,1,.35,.55,0,0,0]]],
    G: [[.66, [1,1,.35,1,0,.72,0,.28,.35,0,1,0,1,.45,.55,.45]]], J: [[.55, [1,1,1,.28,.7,0,.3,0,0,.25]]], P: [[.6, [0,0,0,.5,0,1,.7,1,1,.75,.7,.5,0,.5]]], S: [[.62, [1,1,.3,1,0,.75,.3,.5,.7,.5,1,.25,.7,0,0,0]]]
  };
  const formas = c => [...LETRAS[c].map(([w, p], v) => [w, p, v && c1.includes(c) ? 'MW'.includes(c) ? .3 : 1 : 0]), ...(CURVAS[c] || [])];
  // Renglones para escribir una frase por calles: hasta 11 letras seguidas; más, en líneas parecidas de 10 como mucho. null si no se puede.
  function renglones(texto) {
    const P = limpia(texto).split(' '), n = P.join('').length; if (P.some(p => p.length > 12)) return null; if (n <= 11 || P.length === 1) return [P.join(' ')];
    let mejor = null; const corta = (i, L) => { if (i === P.length) { const l = L.map(q => q.join('').length), c = Math.max(...l) + L.length * 2; if (Math.max(...l) <= 12 && (!mejor || c < mejor.c)) mejor = { c, L: L.map(q => q.join(' ')) }; return; } if (L.length) corta(i + 1, [...L.slice(0, -1), [...L[L.length - 1], P[i]]]); corta(i + 1, [...L, [P[i]]]); };
    if (P.length > 10) return null; corta(0, []); return mejor && mejor.L;
  }
  const M = { renglones, formas, RIVAL, cuadricula, huso, abierto, parte, disenaFrase, CUADRO, LETRAS, limpia, disena, largoUnidad, red, libre, tipos, calles, aLonLat, aUTM, gpx, largo };
  if (typeof module !== 'undefined') module.exports = M; else raiz.Motor = M;
})(typeof self !== 'undefined' ? self : this);
