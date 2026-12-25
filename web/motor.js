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
  // Mapas de distancia a la calle más cercana, por orientación.
  const NB = 8, CEL = 12;
  function campos(R) {
    const [x0, y0, x1, y1] = R.caja, W = Math.ceil((x1 - x0) / CEL) + 1, H = Math.ceil((y1 - y0) / CEL) + 1, F = [];
    for (let b = 0; b < NB; b++) F.push(new Float32Array(W * H).fill(60));
    for (const e of R.ar) for (let i = 1; i < e.p.length; i++) {
      const [ax, ay] = e.p[i - 1], [bx, by] = e.p[i], L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L / 8);
      const an = (Math.atan2(by - ay, bx - ax) + Math.PI * 2) % Math.PI / Math.PI * NB;
      const b1 = Math.floor(an) % NB, b2 = (an % 1 > .5 ? b1 + 1 : b1 + NB - 1) % NB;
      for (let k = 0; k <= n; k++) {
        const c = Math.round((ax + (bx - ax) * k / n - x0) / CEL), f = Math.round((ay + (by - ay) * k / n - y0) / CEL);
        if (c >= 0 && f >= 0 && c < W && f < H) { F[b1][f * W + c] = 0; F[b2][f * W + c] = 0; }
      }
    }
    const D = Math.SQRT2;
    for (const g of F) {
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; g[i] = Math.min(g[i], g[i - 1] + 1, g[i - W] + 1, g[i - W - 1] + D, g[i - W + 1] + D); }
      for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; g[i] = Math.min(g[i], g[i + 1] + 1, g[i + W] + 1, g[i + W + 1] + D, g[i + W - 1] + D); }
    }
    return { F, W, H, x0, y0 };
  }
  // ---------- Encaje sobre las calles ----------
  const dSeg = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], q = vx * vx + vy * vy, t = q ? Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / q)) : 0; return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy); };
  class Cola { constructor() { this.h = []; }
    mete(k, v) { const h = this.h; let i = h.length; h.push([k, v]); while (i) { const p = (i - 1) >> 1; if (h[p][0] <= k) break; h[i] = h[p]; i = p; } h[i] = [k, v]; }
    saca() { const h = this.h, r = h[0], u = h.pop(); if (h.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= u[0]) break; h[i] = h[c]; i = c; } h[i] = u; } return r; } }

  function encaja(R, G, letrasM, h) { // letrasM: [[ [x,y],... ]...] en metros
    const TAU = .065 * h, K = 14, pts = letrasM.flat(), V = new Map(), vs = [], seq = [];
    for (const p of pts) { const k = Math.round(p[0]) + ',' + Math.round(p[1]); if (!V.has(k)) { V.set(k, vs.length); vs.push(p); } const v = V.get(k); if (seq[seq.length - 1] !== v) seq.push(v); }
    const cand = vs.map(p => {
      const o = [], r = .3 * h, g = G.g;
      for (let c = Math.floor((p[0] - r) / g); c <= (p[0] + r) / g; c++) for (let f = Math.floor((p[1] - r) / g); f <= (p[1] + r) / g; f++)
        for (const n of G.m.get(c * 1e6 + f) || []) { const d = Math.hypot(R.nx[n] - p[0], R.ny[n] - p[1]); if (d < r) o.push([d, n]); }
      o.sort((a, b) => a[0] - b[0]); const z = []; // candidatos repartidos, no todos pegados
      for (const c of o) { if (z.every(e => Math.hypot(R.nx[e[1]] - R.nx[c[1]], R.ny[e[1]] - R.ny[c[1]]) > .045 * h)) z.push(c); if (z.length >= K) break; } return z;
    });
    if (cand.some(c => !c.length)) return null;
    const tr = [], ti = new Map(), inc = vs.map(() => []);
    for (let i = 1; i < seq.length; i++) { const a = Math.min(seq[i - 1], seq[i]), b = Math.max(seq[i - 1], seq[i]), k = a + '-' + b; if (!ti.has(k)) { ti.set(k, tr.length); inc[a].push(tr.length); inc[b].push(tr.length); tr.push({ a, b, m: new Map(), ce: new Map() }); } }
    const camino = (t, na) => {
      let r = t.m.get(na); if (r) return r;
      const A = vs[t.a], B = vs[t.b], dist = new Map([[na, 0]]), ant = new Map(), hecho = new Set(), q = new Cola(), falta = new Set(cand[t.b].map(c => c[1])); q.mete(0, na);
      while (q.h.length && falta.size) {
        const [d, n] = q.saca(); if (hecho.has(n)) continue; hecho.add(n); falta.delete(n);
        for (const e of R.ady[n]) {
          const E = R.ar[e], m = E.a === n ? E.b : E.a; if (hecho.has(m)) continue;
          let c = t.ce.get(e);
          if (c === undefined) {
            let s = 0, k = 0, mx = 0;
            for (let i = 1; i < E.p.length; i++) { const [ax, ay] = E.p[i - 1], [bx, by] = E.p[i], N = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 25)); for (let j = 0; j < N; j++) { const f = (j + .5) / N, z = dSeg(ax + (bx - ax) * f, ay + (by - ay) * f, A, B); s += (z / TAU) ** 2; k++; if (z > mx) mx = z; } }
            c = mx > .4 * h ? Infinity : E.l * (.35 + s / k) * (E.t === 1 ? 3 : 1); t.ce.set(e, c);
          }
          if (c === Infinity) continue;
          const z = d + c; if (z < (dist.get(m) ?? Infinity)) { dist.set(m, z); ant.set(m, e); q.mete(z, m); }
        }
      }
      r = { dist, ant }; t.m.set(na, r); return r;
    };
    const el = cand.map(c => c[0]);
    const cv = c => .3 * h * (c[0] / (.1 * h)) ** 2;
    const ct = (t, x, y) => camino(t, x[1]).dist.get(y[1]) ?? 1e5;
    for (let it = 0; it < 5; it++) {
      let cambia = false;
      for (let v = 0; v < vs.length; v++) {
        let mj = null, mc = Infinity;
        for (const c of cand[v]) { let s = cv(c); for (const j of inc[v]) { const t = tr[j]; s += t.a === v ? ct(t, c, el[t.b]) : ct(t, el[t.a], c); if (s >= mc) break; } if (s < mc) { mc = s; mj = c; } }
        if (mj && mj !== el[v]) { el[v] = mj; cambia = true; }
      }
      if (!cambia) break;
    }
    // Reconstruye la secuencia corrida.
    const ruta = [], aris = [];
    for (let i = 1; i < seq.length; i++) {
      const a = Math.min(seq[i - 1], seq[i]), b = Math.max(seq[i - 1], seq[i]), t = tr[ti.get(a + '-' + b)], na = el[a][1], nb = el[b][1], c = camino(t, na);
      if (!c.dist.has(nb)) return null;
      let n = nb; const es = []; while (n !== na) { const e = c.ant.get(n), E = R.ar[e]; const m = E.a === n ? E.b : E.a; es.push([e, m]); n = m; }
      es.reverse(); // de na a nb: cada paso sale de m
      let pasos = es; if (seq[i - 1] === b) pasos = es.map(([e, m]) => [e, R.ar[e].a === m ? R.ar[e].b : R.ar[e].a]).reverse();
      aris.push(...pasos);
    }
    // Quita idas y vueltas inútiles: salir y volver por la misma calle sin que forme parte de una letra.
    const util = [], TT = tr.map(t => [vs[t.a], vs[t.b]]);
    for (const q of aris) {
      const u = util[util.length - 1];
      if (u && u[0] === q[0] && u[1] !== q[1]) {
        const E = R.ar[q[0]], c = E.p.length > 2 ? E.p[E.p.length >> 1] : [(E.p[0][0] + E.p[1][0]) / 2, (E.p[0][1] + E.p[1][1]) / 2];
        if (Math.min(...TT.map(t => dSeg(c[0], c[1], t[0], t[1]))) > .13 * h) { util.pop(); continue; }
      }
      util.push(q);
    }
    for (const [e, m] of util) { const E = R.ar[e], p = E.a === m ? E.p : [...E.p].reverse(); for (const x of p) { const u = ruta[ruta.length - 1]; if (!u || u[0] !== x[0] || u[1] !== x[1]) ruta.push(x); } }
    return { ruta, aris: util, trazos: TT, ini: el[seq[0]][1], fin: el[seq[seq.length - 1]][1] };
  }
  // ---------- Lector: ¿qué letra ve una persona aquí? ----------
  // Red pequeña entrenada con tipografías y letras deformadas (herramientas/entrenar_lector.py).
  function preparaLector(j) {
    const u = q => { const b = typeof atob === 'function' ? atob(q.d) : Buffer.from(q.d, 'base64').toString('binary'), f = new Float32Array(b.length); for (let i = 0; i < b.length; i++) f[i] = ((b.charCodeAt(i) << 24) >> 24) * q.e; return f; };
    return { n: j.n, h: j.h, esc: j.esc, piso: j.piso, w1: u(j.w1), b1: j.b1, w2: u(j.w2), b2: j.b2, im: new Float32Array(j.n * j.n), ab: j.ab || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', otro: j.otro && preparaLector(j.otro) };
  }
  // segs: [x0,y0,x1,y1,...] en alturas de letra, con el centro en x=0 y el suelo en y=0.
  function lee(Q, segs) {
    const { n, h, im, esc: E, piso } = Q; im.fill(0);
    for (let k = 0; k < segs.length; k += 4) {
      const ax = n / 2 + segs[k] * E, ay = n - (segs[k + 1] + piso) * E, bx = n / 2 + segs[k + 2] * E, by = n - (segs[k + 3] + piso) * E, vx = bx - ax, vy = by - ay, q = Math.max(vx * vx + vy * vy, 1e-9);
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - 2)), x1 = Math.min(n - 1, Math.ceil(Math.max(ax, bx) + 2)), y0 = Math.max(0, Math.floor(Math.min(ay, by) - 2)), y1 = Math.min(n - 1, Math.ceil(Math.max(ay, by) + 2));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + .5 - ax, py = y + .5 - ay, t = Math.max(0, Math.min(1, (px * vx + py * vy) / q)), d = 1.6 - Math.hypot(px - t * vx, py - t * vy); if (d > 0) { const v = d > 1 ? 1 : d, i = y * n + x; if (v > im[i]) im[i] = v; } }
    }
    const a = new Float32Array(h), N = n * n; for (let i = 0; i < N; i++) { const v = im[i]; if (v) for (let j = 0, o = i * h; j < h; j++) a[j] += v * Q.w1[o + j]; }
    const K = Q.b2.length, z = new Float32Array(K); for (let j = 0; j < h; j++) { const v = a[j] + Q.b1[j]; if (v > 0) for (let k = 0; k < K; k++) z[k] += v * Q.w2[j * K + k]; }
    let m = -1e9; for (let k = 0; k < K; k++) { z[k] += Q.b2[k]; if (z[k] > m) m = z[k]; } let s = 0; for (let k = 0; k < K; k++) s += z[k] = Math.exp(z[k] - m); for (let k = 0; k < K; k++) z[k] /= s; return z;
  }
  // Los números y la Ñ tienen su propio lector, para no confundir el de las letras (el 5 y la S, el 0 y la O).
  const seLee = (Q, segs, c) => { const i = Q.ab.indexOf(c); return i >= 0 ? lee(Q, segs)[i] : Q.otro ? seLee(Q.otro, segs, c) : 1; };

  // ---------- ¿Se parece de verdad? ----------
  // Compara lo dibujado con la letra ideal, en alturas de letra: lo que falta, lo que sobra y lo que se tuerce.
  // El lector por sí solo es demasiado optimista: reconoce garabatos que una persona no lee.
  const unicos = p => { const v = new Set(), o = []; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], k = [a, b].map(q => q[0].toFixed(3) + ',' + q[1].toFixed(3)).sort().join('|'); if (v.has(k) || (a[0] === b[0] && a[1] === b[1])) continue; v.add(k); o.push([a, b, Math.atan2(b[1] - a[1], b[0] - a[0])]); } return o; };
  function defecto(ideal, real) {
    const U = unicos(ideal), V = unicos(real), ds = [];
    for (const [A, B] of [[U, V], [V, U]]) for (const [a, b, g] of A) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .05));
      for (let j = 0; j < n; j++) { const x = a[0] + (b[0] - a[0]) * (j + .5) / n, y = a[1] + (b[1] - a[1]) * (j + .5) / n; let m = 1; for (const [c, d, q] of B) { const z = dSeg(x, y, c, d) + .22 * Math.max(0, Math.abs(Math.sin(g - q)) - .17); if (z < m) m = z; } ds.push([m, L / n]); } }
    ds.sort((a, b) => a[0] - b[0]); let W = 0, s = 0; for (const [d, w] of ds) { W += w; s += d * d * w; } let c = 0, p = 0; for (const [d, w] of ds) { c += w; if (c >= .93 * W) { p = d; break; } }
    return { m: Math.sqrt(s / W), p };
  }

  // Letras que se confunden cuando falta una diagonal: si lo dibujado se parece igual o más a la otra, no vale.
  const RIVAL = { R: 'A', K: 'HA', V: 'UO', W: 'U', X: 'HA', Z: '2', N: 'A', M: 'A', Y: 'U', G: 'C6', Q: 'O', D: 'O', 7: '1', 2: 'Z', 4: 'H', 6: 'G', 9: 'A' };
  const confunde = (c, W, t, real, m) => [...(RIVAL[c] || '')].some(z => LETRAS[z].some(([, p]) => defecto(paseo(pares(p).map(q => [q[0] * W, q[1]]), t, false, false), real).m < m + .012));

  // ---------- Búsqueda en el mapa ----------
  const ANCHOS = [.8, 1, 1.2, 1.4];
  function opciones(c) { // formas y anchos de una letra, con muestras de sus trazos
    const o = []; LETRAS[c].forEach(([w, p], v) => { for (const f of w ? ANCHOS : [1]) {
      const W = Math.round(w * f * 10) / 10, P = pares(p).map(q => [q[0] * W, q[1]]), m = [], ya = new Set();
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], k = [a, b].map(String).sort().join('|'); if (ya.has(k)) continue; ya.add(k); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .17)), an = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let j = 0; j < n; j++) m.push(a[0] + (b[0] - a[0]) * (j + .5) / n, a[1] + (b[1] - a[1]) * (j + .5) / n, an); }
      if (!o.some(z => z.v === v && z.W === W)) o.push({ v, W, k: Math.round(W * 10), P, m, n: m.length / 3, pie: P[0][0] });
    } }); return o;
  }
  // Grados de giro de más, sin contar medias vueltas: delata los garabatos, que casi no se separan de la letra ideal pero ensucian el dibujo.
  const quiebros = p => { let s = 0, u = null; for (let i = 1; i < p.length; i++) { const x = p[i][0] - p[i - 1][0], y = p[i][1] - p[i - 1][1]; if (!x && !y) continue; const a = Math.atan2(y, x); if (u !== null) { const g = Math.abs(Math.atan2(Math.sin(a - u), Math.cos(a - u))) * 180 / Math.PI; if (g > 20 && g < 160) s += g; } u = a; } return s; };
  // Quita las idas y vueltas de menos de 25 m: no son parte de ninguna letra y obligarían a dar media vuelta para nada.
  function poda(r) { for (let i = 1; i < r.length - 1; i++) { let k = 0, d = 0; while (i - k - 1 >= 0 && i + k + 1 < r.length && r[i - k - 1][0] === r[i + k + 1][0] && r[i - k - 1][1] === r[i + k + 1][1]) { d += Math.hypot(r[i - k][0] - r[i - k - 1][0], r[i - k][1] - r[i - k - 1][1]); k++; } if (k && d < 25) { r.splice(i - k + 1, 2 * k); i = Math.max(0, i - k - 1); } } return r; }
  const TOPE = .3, c1 = 'NMÑWY';
  // Límites puestos mirando cientos de dibujos: 2 = se lee bien, 1 = se reconoce, 0 = no se enseña.
  // rara: 1 = N o Y sin diagonales, que inclinadas se confunden; .5 = M o W cuadradas, que inclinadas se entienden si están muy bien hechas.
  const claridad = (med, peor, giro, rara) => med <= .042 && peor <= .07 && giro <= 12 && !rara ? 2 : med <= (giro > 12 ? rara ? .035 : .04 : .05) && peor <= (giro > 12 ? rara ? .055 : .065 : .08) && !(rara === 1 && giro > 12) ? 1 : 0;
  // Dirección de la cuadrícula del barrio, entre -45 y 45 grados, si la hay: la que reúne más metros de calle.
  function cuadricula(R, cx, cy, rad) {
    const H = new Float64Array(90); let T = 0;
    for (const e of R.ar) for (let i = 1; i < e.p.length; i++) { const [a, b] = e.p[i - 1], [c, d] = e.p[i], l = Math.hypot(c - a, d - b); if (l < 15 || Math.hypot(a - cx, b - cy) > rad) continue; const g = ((Math.atan2(d - b, c - a) * 180 / Math.PI) % 90 + 90) % 90; H[Math.floor(g)] += l; T += l; }
    let m = 0, k = 0; for (let i = 0; i < 90; i++) { let s = 0; for (let j = -3; j <= 3; j++) s += H[(i + j + 90) % 90]; if (s > m) { m = s; k = i; } }
    return T && m / T > .3 ? { giro: k > 45 ? k - 89.5 : k + .5, parte: m / T } : null;
  }
  function busca(R, texto, cx, cy, metros, opc = {}) {
    const C = R.campos || (R.campos = campos(R)), Q = opc.lector, aviso = opc.aviso || (() => { }), rad = opc.radio || 1500, { F, W: CW, H: CH, x0: X0, y0: Y0 } = C;
    if (!R.rejilla) { const g = 60, m = new Map(); for (let n = 0; n < R.nx.length; n++) { if (!R.ady[n].length) continue; const k = Math.floor(R.nx[n] / g) * 1e6 + Math.floor(R.ny[n] / g); (m.get(k) || m.set(k, []).get(k)).push(n); } R.rejilla = { g, m }; }
    const T = limpia(texto), L = []; { let e = 0; for (const c of T) if (c === ' ') e = 6; else { L.push({ c, esp: e }); e = 0; } }
    const op = {}; for (const { c } of L) op[c] ??= opciones(c);
    const d = disena(texto), U = largoUnidad(d), filas = [], n = L.length;
    // 1) Barrido: en cada ángulo, tamaño y fila, el mejor reparto de letras sobre calles que existen.
    const giros = []; for (let g = -36; g <= 36; g += 4) giros.push(g);
    // Barrios con la cuadrícula en diagonal, como el Eixample: se prueban también sus dos direcciones.
    const cu = cuadricula(R, cx, cy, rad + 1000); if (cu && Math.abs(cu.giro) > 36) { const g = cu.giro, o = g - 90 * Math.sign(g); for (const z of [g, o]) for (const k of [-2, 0, 2]) if (Math.abs(z + k) <= 52) giros.push(z + k); }
    giros.forEach((g, gi) => { const th = g * Math.PI / 180, co = Math.cos(th), si = Math.sin(th); aviso(.4 * gi / giros.length);
      for (const f of [.84, .96, 1.1]) {
        const h = metros * f / U / 1.12, q = .1 * h, xm = rad + d.ancho * h / 2, nx = Math.floor(2 * xm / q), corte = CEL / h, bs = Math.floor(((th + 7 * Math.PI) % Math.PI) / Math.PI * NB) % NB;
        const pre = {}; for (const c in op) pre[c] = op[c].map(o => { const u = new Float32Array(o.n * 2), b = new Uint8Array(o.n); for (let i = 0; i < o.n; i++) { const x = o.m[i * 3] * h, y = o.m[i * 3 + 1] * h; u[2 * i] = (x * co - y * si) / CEL; u[2 * i + 1] = (x * si + y * co) / CEL; b[i] = Math.floor(((o.m[i * 3 + 2] + th + 7 * Math.PI) % Math.PI) / Math.PI * NB) % NB; } return { u, b, n: o.n, k: o.k, pie: Math.round(o.pie * 10) }; });
        const bv = Math.floor(((th + Math.PI / 2 + 7 * Math.PI) % Math.PI) / Math.PI * NB) % NB;
        for (let v = -rad; v <= rad; v += Math.max(24, .1 * h)) {
          const tab = {}, px = new Float32Array(nx), py = new Float32Array(nx);
          for (let i = 0; i < nx; i++) { const x = -xm + i * q; px[i] = (cx + x * co - v * si - X0) / CEL; py[i] = (cy + x * si + v * co - Y0) / CEL; }
          const en = (bin, i, dy) => { const a = (px[i] - dy * h * si / CEL + .5) | 0, b = (py[i] + dy * h * co / CEL + .5) | 0; return a < 0 || b < 0 || a >= CW || b >= CH ? TOPE : Math.min(TOPE, F[bin][b * CW + a] * corte); };
          for (const c in pre) tab[c] = pre[c].map(o => { const t = new Float32Array(nx).fill(9), fin = nx - o.k; for (let i = 0; i < fin; i++) { let s = 0; const lim = .16 * o.n; for (let k = 0; k < o.n; k++) { const a = (px[i] + o.u[2 * k] + .5) | 0, b = (py[i] + o.u[2 * k + 1] + .5) | 0; if (a < 0 || b < 0 || a >= CW || b >= CH) { s = 1e9; break; } const z = F[o.b[k]][b * CW + a] * corte; s += z > TOPE ? TOPE : z; if (s > lim) break; } if (s <= lim) { s /= o.n; t[i] = s + 7 * s * s; } } return t; });
          // El subrayado puede ir por una calle más o menos cerca del suelo de las letras.
          for (const t of [.35, .5, .65]) {
          const PB = new Float32Array(nx + 1), pie = new Float32Array(nx); for (let i = 0; i < nx; i++) { const z = en(bs, i, -t); PB[i + 1] = PB[i] + z + 6 * z * z; pie[i] = (en(bv, i, -t * .3) + en(bv, i, -t * .7)) / 2; }
          // DP: mejor[i] = coste de acabar la letra actual en la posición i
          let mej = null; const tras = [];
          for (let l = 0; l < n; l++) {
            const { c, esp } = L[l], ini = new Float32Array(nx).fill(1e9), dl = new Int16Array(nx);
            if (!l) ini.fill(0); else for (let i = 0; i < nx; i++) for (let g = 3; g <= 9; g++) { const j = i - g - esp; if (j < 0 || mej[j] > 1e8) continue; const m = mej[j] + (PB[i] - PB[j]) * .1 + Math.abs(g - 5) * .004; if (m < ini[i]) { ini[i] = m; dl[i] = j; } }
            const m2 = new Float32Array(nx).fill(1e9), oq = new Uint8Array(nx);
            tab[c].forEach((u, o) => { const k = pre[c][o].k, p = pre[c][o].pie; for (let i = 0; i + k < nx; i++) { if (u[i] >= 9) continue; const z = ini[i] + u[i] + .35 * pie[i + p] + (n > 1 ? (PB[i + k] - PB[i]) * .1 : 0); if (z < m2[i + k]) { m2[i + k] = z; oq[i + k] = o; } } });
            mej = m2; tras.push({ dl, oq });
          }
          let b1 = 1e9, bi = -1; for (let i = 0; i < nx; i++) if (mej[i] < b1) { b1 = mej[i]; bi = i; }
          if (bi < 0 || b1 > 1e8) continue;
          const pl = []; let e = bi; for (let l = n - 1; l >= 0; l--) { const o = tras[l].oq[e], i = e - pre[L[l].c][o].k; pl.unshift({ x: -xm + i * q, o }); e = l ? tras[l].dl[i] : 0; }
          const me = (pl[0].x - xm + bi * q) / 2, lejos = Math.hypot(me, v); if (lejos > rad * 1.15) continue;
          filas.push({ s: b1 / n + .012 * Math.abs(g) / 36 + .02 * lejos / rad, g, th, h, v, t, pl, me, lejos }); }
        }
      } });
    filas.sort((a, b) => a.s - b.s); const el = [];
    for (const c of filas) { if (el.every(e => Math.hypot(e.me - c.me, e.v - c.v) > .35 * c.h || Math.abs(e.g - c.g) > 7 || Math.abs(e.h - c.h) > .1 * c.h)) el.push(c); if (el.length >= (opc.n || 150)) break; }
    // 2) Encaje real calle a calle. El lector elige la versión de cada letra que mejor se entiende.
    const sal = []; let corta = false;
    // Se encajan de 60 en 60, y solo se sigue si aún no ha salido ninguno que se lea.
    el.forEach((c, ci) => { if (ci >= 60 && ci % 60 === 0 && sal.some(s => s.cl)) corta = true; if (corta) return; aviso(.4 + .6 * (ci < 60 ? ci / 120 : .5 + (ci - 60) / 180));
      const { h, th, v, t: tp } = c, co = Math.cos(th), si = Math.sin(th), q = .1 * h, aM = (x, y) => [cx + x * co - y * si, cy + x * si + y * co], deM = p => { const a = p[0] - cx, b = p[1] - cy; return [a * co + b * si, -a * si + b * co]; };
      const letras = c.pl.map((p, l) => { const cc = L[l].c, cs = [];
        op[cc].forEach(o => { for (let dx = -3; dx <= 3; dx++) for (let dy = -1; dy <= 1; dy++) { const x = p.x + dx * q, y = v + dy * q; let s = 0; for (let k = 0; k < o.n; k++) { const [X, Y] = aM(x + o.m[3 * k] * h, y + o.m[3 * k + 1] * h), a = Math.round((X - X0) / CEL), b = Math.round((Y - Y0) / CEL); if (a < 0 || b < 0 || a >= CW || b >= CH) { s = 1e9; break; } s += Math.min(TOPE, F[Math.floor(((o.m[3 * k + 2] + th + 7 * Math.PI) % Math.PI) / Math.PI * NB) % NB][b * CW + a] * CEL / h); } cs.push({ s: s / o.n + .006 * Math.abs(dx) + .012 * Math.abs(dy), o, x, y }); } });
        cs.sort((a, b) => a.s - b.s); const res = [], ya = new Set(), pv = new Map();
        for (const k of cs) { if (res.length >= 9 || ya.size > 26) break; const u = pv.get(k.o) || 0; if (u >= 4) continue; pv.set(k.o, u + 1); ya.add(k);
          const P = paseo(k.o.P, tp + (k.y - v) / h, !l, l === n - 1).map(t => aM(k.x + t[0] * h, k.y + t[1] * h)), r = encaja(R, R.rejilla, [P], h); if (!r || !r.ruta.length) continue;
          const id = r.ini + '-' + r.fin + '-' + r.ruta.length; if (res.some(z => z.id === id)) continue;
          const Z = r.ruta.map(deM), xs = Z.map(t => t[0]), a = Math.min(...xs), b = Math.max(...xs);
          const i0 = Z[0], f0 = Z[Z.length - 1], df = defecto(paseo(k.o.P, tp + (k.y - v) / h, !l, l === n - 1), Z.map(z => [(z[0] - k.x) / h, (z[1] - k.y) / h])); if (k.o.v && c1.includes(cc)) df.rara = 'MW'.includes(cc) ? .5 : 1; // formas sin diagonal (la N como un arco): se reconocen, pero no son claras
          const sucia = quiebros(Z) - quiebros(paseo(k.o.P, tp + (k.y - v) / h, !l, l === n - 1)); if (sucia < 1500 && df.m < .16 && !confunde(cc, k.o.W, tp + (k.y - v) / h, Z.map(z => [(z[0] - k.x) / h, (z[1] - k.y) / h]), df.m)) res.push({ id, r, a, b, i0, f0, df, c: 10 * df.m + 90 * df.m * df.m + .15 * Math.max(0, sucia - 300) / 1000 }); }
        return res; });
      if (letras.some(l => !l.length)) return;
      // Elegir una versión por letra, con hueco suficiente entre ellas y enlace recto.
      const veto = new Map();
      for (let vuelta = 0; vuelta < 5; vuelta++) {
        let D = letras[0].map(k => ({ c: k.c, t: [k] }));
        for (let l = 1; l < n; l++) D = letras[l].map(k => { let m = null; for (const e of D) { if (!e) continue; const j = e.t[l - 1], hu = (k.a - j.b) / h - L[l].esp / 10; if (hu < .22 || hu > 1.1) continue; const z = e.c + k.c + (veto.get(j.id + '|' + k.id) || 0) + 1.2 * Math.max(0, .4 - hu) + .8 * Math.max(0, hu - .7) + 4 * Math.abs(k.i0[1] - j.f0[1]) / h; if (!m || z < m.c) m = { c: z, t: [...e.t, k] }; } return m; });
        const m = D.filter(Boolean).sort((a, b) => a.c - b.c)[0]; if (!m) return;
        let mal = false; const aris = [...m.t[0].r.aris];
        for (let l = 1; l < n; l++) { const j = m.t[l - 1], k = m.t[l], e = enlace(R, j.r.fin, k.r.ini, h); if (!e || e.des > .1) { veto.set(j.id + '|' + k.id, e ? 6 * e.des : 50); mal = true; if (vuelta < 4) break; if (!e) return; } aris.push(...e.aris, ...k.r.aris); }
        if (mal && vuelta < 4) continue;
        const ruta = []; for (const [e, s] of aris) { const E = R.ar[e], p = E.a === s ? E.p : [...E.p].reverse(); for (const x of p) { const u = ruta[ruta.length - 1]; if (!u || u[0] !== x[0] || u[1] !== x[1]) ruta.push(x); } }
        poda(ruta);
        const me = largo(ruta), D2 = m.t.map(k => k.df.m), peor = Math.max(...D2), med = D2.reduce((a, b) => a + b) / n, g = Math.abs(c.g);
        const cl = claridad(med, peor, g, Math.max(...m.t.map(k => k.df.rara || 0))); sal.push({ ruta, aris, metros: me, alto: h, giro: c.g, med, peor0: peor, cl, leg: [.4, .9, 1][cl], peor: [.1, .5, 1][cl], lejos: c.lejos, th, nota: (cl === 2 ? 0 : .05) + med + .5 * peor + .03 * Math.max(0, g - 8) / 28 + .1 * Math.max(0, Math.abs(me / metros - 1) - .15) + .01 * c.lejos / rad }); return;
      }
    });
    sal.sort((a, b) => a.nota - b.nota); const f = [];
    for (const s of sal) { if (!opc.todo && !s.cl) continue; if (f.every(z => Math.hypot(z.ruta[0][0] - s.ruta[0][0], z.ruta[0][1] - s.ruta[0][1]) > .5 * s.alto)) f.push(s); if (f.length >= 4) break; } return f;
  }
  // ---------- Frase en varias líneas ----------
  // Se corre en zigzag: una línea hacia la derecha y la siguiente hacia la izquierda, unidas por un lado.
  // Así toda la frase es un solo trazo. Cada letra es un paseo cerrado, y por eso da igual el sentido.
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
  // Camino por el suelo entre dos letras, pegado a la línea recta.
  function enlace(R, a, b, h) {
    if (a === b) return { aris: [], des: 0 };
    const A = [R.nx[a], R.ny[a]], B = [R.nx[b], R.ny[b]], T = .06 * h, dist = new Map([[a, 0]]), ant = new Map(), he = new Set(), q = new Cola(); q.mete(0, a);
    while (q.h.length) { const [d, n] = q.saca(); if (he.has(n)) continue; he.add(n); if (n === b) break;
      for (const e of R.ady[n]) { const E = R.ar[e], m = E.a === n ? E.b : E.a; if (he.has(m)) continue; let s = 0, mx = 0; for (const p of E.p) { const z = dSeg(p[0], p[1], A, B); s += (z / T) ** 2; if (z > mx) mx = z; } if (mx > .35 * h) continue; const z = d + E.l * (.35 + s / E.p.length) * (E.t === 1 ? 3 : 1); if (z < (dist.get(m) ?? Infinity)) { dist.set(m, z); ant.set(m, e); q.mete(z, m); } } }
    if (!ant.has(b)) return null; const aris = []; let n = b, des = 0; while (n !== a) { const e = ant.get(n), E = R.ar[e], m = E.a === n ? E.b : E.a; aris.push([e, m]); for (const p of E.p) des = Math.max(des, dSeg(p[0], p[1], A, B)); n = m; } return { aris: aris.reverse(), des: des / h };
  }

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
  const M = { huso, abierto, parte, disenaFrase, CUADRO, LETRAS, preparaLector, lee, limpia, disena, largoUnidad, red, busca, libre, tipos, calles, aLonLat, aUTM, gpx, largo };
  if (typeof module !== 'undefined') module.exports = M; else raiz.Motor = M;
})(typeof self !== 'undefined' ? self : this);
