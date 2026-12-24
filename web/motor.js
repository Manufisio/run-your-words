// Motor: convierte una palabra en un recorrido por calles reales.
// Sin dependencias ni servicios externos. Coordenadas en metros (ETRS89 / UTM 30N, EPSG:25830).
(function (raiz) {
  // Letras de un solo trazo. x: 0..1 (ancho), y: 0 (suelo)..1 (techo).
  // Todas empiezan y acaban en el suelo, para enlazar con la siguiente por la línea base.
  const LETRAS = {
    A: [.62, [0,0, 0,1, 1,1, 1,.5, 0,.5, 1,.5, 1,0]],
    B: [.62, [0,0, 0,1, .75,1, .75,.5, 0,.5, 1,.5, 1,0, 0,0, 1,0]],
    C: [.6, [0,0, 0,1, 1,1, 0,1, 0,0, 1,0]],
    D: [.65, [0,0, 0,1, .6,1, 1,.65, 1,.35, .6,0, 0,0, .6,0]],
    E: [.6, [0,0, 0,1, 1,1, 0,1, 0,.5, .8,.5, 0,.5, 0,0, 1,0]],
    F: [.6, [0,0, 0,.5, .8,.5, 0,.5, 0,1, 1,1, 0,1, 0,0]],
    G: [.65, [0,0, 0,1, 1,1, 0,1, 0,0, 1,0, 1,.5, .5,.5, 1,.5, 1,0]],
    H: [.62, [0,0, 0,1, 0,.5, 1,.5, 1,1, 1,0]],
    I: [0, [0,0, 0,1, 0,0]],
    J: [.55, [0,0, 0,.35, 0,0, 1,0, 1,1, 1,0]],
    K: [.62, [0,0, 0,1, 0,.5, 1,1, 0,.5, 1,0]],
    L: [.55, [0,0, 0,1, 0,0, 1,0]],
    M: [.85, [0,0, 0,1, .5,.45, 1,1, 1,0]],
    N: [.65, [0,0, 0,1, 1,0, 1,1, 1,0]],
    O: [.65, [0,0, 0,1, 1,1, 1,0, 0,0, 1,0]],
    P: [.6, [0,0, 0,1, 1,1, 1,.5, 0,.5, 0,0]],
    Q: [.65, [0,0, 0,1, 1,1, 1,0, .55,.4, 1,0, 0,0, 1,0]],
    R: [.62, [0,0, 0,1, 1,1, 1,.5, 0,.5, 1,0]],
    S: [.6, [0,0, 1,0, 1,.5, 0,.5, 0,1, 1,1, 0,1, 0,.5, 1,.5, 1,0]],
    T: [.7, [.5,0, .5,1, 0,1, 1,1, .5,1, .5,0]],
    U: [.62, [0,0, 0,1, 0,0, 1,0, 1,1, 1,0]],
    V: [.75, [.5,0, 0,1, .5,0, 1,1, .5,0]],
    W: [1, [.25,0, 0,1, .25,0, .5,.6, .75,0, 1,1, .75,0]],
    X: [.65, [0,0, .5,.5, 0,1, .5,.5, 1,1, .5,.5, 1,0]],
    Y: [.7, [.5,0, .5,.5, 0,1, .5,.5, 1,1, .5,.5, .5,0]],
    Z: [.62, [0,0, 1,1, 0,1, 1,1, 0,0, 1,0]]
  };
  const CUADRO = 8000; // lado en metros de cada archivo de calles
  const limpia = t => t.toUpperCase().normalize('NFD').replace(/[^A-Z ]/g, '').replace(/ +/g, ' ').trim();

  // Diseño ideal, con altura 1. Devuelve letras con sus puntos y la secuencia que se corre.
  function disena(texto, ancho) {
    const letras = []; let x = 0; const HUECO = .42, ESP = .55;
    for (const c of limpia(texto)) {
      if (c === ' ') { x += ESP; continue; }
      const [w, p] = LETRAS[c], a = w * ancho, pts = [];
      for (let i = 0; i < p.length; i += 2) pts.push([x + p[i] * a, p[i + 1]]);
      letras.push({ c, pts, x0: x, x1: x + a }); x += a + HUECO * ancho;
    }
    // La última letra no necesita volver sobre sus pasos.
    const u = letras[letras.length - 1], vistos = new Set(); let fin = 0;
    for (let i = 1; i < u.pts.length; i++) {
      const k = [u.pts[i - 1], u.pts[i]].map(String).sort().join('|');
      if (!vistos.has(k)) { vistos.add(k); fin = i; }
    }
    u.pts = u.pts.slice(0, fin + 1);
    return { letras, ancho: u.x1 };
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
  // Muestras de los trazos únicos de cada letra (y de los enlaces entre letras).
  function muestras(d) {
    const por = d.letras.map((l, i) => {
      const s = [], v = new Set(), t = l.pts.map((p, k) => k ? [l.pts[k - 1], p] : null).filter(Boolean);
      if (i) t.push([d.letras[i - 1].pts[d.letras[i - 1].pts.length - 1], l.pts[0]]);
      for (const [a, b] of t) {
        const k = [a, b].map(String).sort().join('|'); if (v.has(k)) continue; v.add(k);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .11)), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (let j = 0; j < n; j++) { const f = (j + .5) / n; s.push(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, an); }
      }
      return s;
    });
    return por;
  }
  function puntua(C, m, h, co, si, th, ox, oy, tope, limite = Infinity) {
    let s = 0; const { F, W, H, x0, y0 } = C;
    for (let k = 0; k < m.length; k += 3) {
      if (s > limite) return Infinity;
      const x = m[k] * h, y = m[k + 1] * h, c = Math.round((ox + x * co - y * si - x0) / CEL), f = Math.round((oy + x * si + y * co - y0) / CEL);
      if (c < 0 || f < 0 || c >= W || f >= H) { s += tope; continue; }
      const b = Math.floor(((m[k + 2] + th + 7 * Math.PI) % Math.PI) / Math.PI * NB) % NB, v = F[b][f * W + c] * CEL / h;
      s += v > tope ? tope : v;
    }
    return s;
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
        if (Math.min(...TT.map(t => dSeg(c[0], c[1], t[0], t[1]))) > .05 * h) { util.pop(); continue; }
      }
      util.push(q);
    }
    for (const [e, m] of util) { const E = R.ar[e], p = E.a === m ? E.p : [...E.p].reverse(); for (const x of p) { const u = ruta[ruta.length - 1]; if (!u || u[0] !== x[0] || u[1] !== x[1]) ruta.push(x); } }
    return { ruta, aris: util, trazos: TT };
  }
  function error(ruta, trazos, h) {
    const M = []; for (let i = 1; i < ruta.length; i++) { const [a, b] = [ruta[i - 1], ruta[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20)); for (let k = 0; k < n; k++) M.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    let s = 0; for (const p of M) { let d = 1e9; for (const t of trazos) d = Math.min(d, dSeg(p[0], p[1], t[0], t[1])); s += d * d; }
    let s2 = 0, n2 = 0; for (const [a, b] of trazos) { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; let d = 1e9; for (const p of M) { const z = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (z < d) d = z; } s2 += d; n2++; } }
    return (Math.sqrt(s / M.length) + Math.sqrt(s2 / n2)) / 2 / h;
  }

  // Busca las mejores colocaciones de `texto` cerca de (cx,cy) para una distancia objetivo.
  function busca(R, texto, cx, cy, metros, opc = {}) {
    const C = R.campos || (R.campos = campos(R)), aviso = opc.aviso || (() => { });
    if (!R.rejilla) { const g = 60, m = new Map(); for (let n = 0; n < R.nx.length; n++) { if (!R.ady[n].length) continue; const k = Math.floor(R.nx[n] / g) * 1e6 + Math.floor(R.ny[n] / g); (m.get(k) || m.set(k, []).get(k)).push(n); } R.rejilla = { g, m }; }
    let corte = Infinity; const TOPE = .28, lista = [], radio = opc.radio || 1300;
    for (const an of [.85, 1.05, 1.3]) {
      const d = disena(texto, an), Lu = largoUnidad(d), porL = muestras(d), orden = porL.flat(), N = orden.length / 3, todo = new Float64Array(orden.length);
      for (let k = 0, j = 0; k < N; k++, j = (j + 7) % N) { while (orden[j * 3] === null) j = (j + 1) % N; for (let q = 0; q < 3; q++) todo[k * 3 + q] = orden[j * 3 + q]; orden[j * 3] = null; } // orden salteado: descarta antes
      for (const f of [.84, .92, 1, 1.08]) {
        const h = metros * f / Lu / 1.12, paso = Math.max(22, .09 * h);
        for (let g = -36; g <= 36; g += 3) {
          const th = g * Math.PI / 180, co = Math.cos(th), si = Math.sin(th), mx = d.ancho * h / 2, my = h / 2, bx = cx - mx * co + my * si, by = cy - mx * si - my * co;
          for (let ox = -radio; ox <= radio; ox += paso) for (let oy = -radio; oy <= radio; oy += paso) {
            if (ox * ox + oy * oy > radio * radio) continue;
            const ex = .02 * Math.abs(g) / 36 + .02 * Math.hypot(ox, oy) / radio, s = puntua(C, todo, h, co, si, th, bx + ox, by + oy, TOPE, (corte - ex) * N) / N + ex;
            if (s < corte) { lista.push({ s, an, h, g, x: bx + ox, y: by + oy, ox, oy }); if (lista.length > 900) { lista.sort((a, b) => a.s - b.s); lista.length = 400; corte = lista[399].s; } }
          }
        }
      }
    }
    lista.sort((a, b) => a.s - b.s); aviso(.45);
    const el = []; for (const c of lista) { if (el.every(e => Math.hypot(e.ox - c.ox, e.oy - c.oy) > .3 * c.h || Math.abs(e.g - c.g) > 6 || Math.abs(e.h - c.h) > .1 * c.h || e.an !== c.an)) el.push(c); if (el.length >= (opc.n || 30)) break; }
    const sal = [];
    el.forEach((c, k) => {
      const d = disena(texto, c.an), porL = muestras(d), th = c.g * Math.PI / 180, co = Math.cos(th), si = Math.sin(th);
      // Cada letra puede moverse un poco para caer mejor sobre las calles.
      let pdx = 0, pdy = 0;
      const mts = d.letras.map((l, i) => {
        const m = Float64Array.from(porL[i]); let mj = [0, 0], ms = 1e9; const q = .035 * c.h;
        for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) { const s = puntua(C, m, c.h, co, si, th, c.x + u * q, c.y + v * q, TOPE) / (m.length / 3) + .0012 * (u * u + v * v) + .003 * ((u - pdx) ** 2 * .3 + (v - pdy) ** 2); if (s < ms) { ms = s; mj = [u, v]; } }
        [pdx, pdy] = mj; return l.pts.map(([x, y]) => [c.x + mj[0] * q + (x * co - y * si) * c.h, c.y + mj[1] * q + (x * si + y * co) * c.h]);
      });
      const r = encaja(R, R.rejilla, mts, c.h); aviso(.45 + .55 * (k + 1) / el.length); if (!r) return;
      const m = largo(r.ruta), e = error(r.ruta, r.trazos, c.h);
      sal.push({ ruta: r.ruta, aris: r.aris, ideal: mts, metros: m, error: e, alto: c.h, giro: c.g, nota: e + .12 * Math.max(0, Math.abs(m / metros - 1) - .06) + .0005 * Math.abs(c.g) });
    });
    sal.sort((a, b) => a.nota - b.nota);
    const f = []; for (const s of sal) { if (f.every(z => Math.hypot(z.ruta[0][0] - s.ruta[0][0], z.ruta[0][1] - s.ruta[0][1]) > .25 * s.alto)) f.push(s); if (f.length >= 4) break; }
    return f;
  }

  // En una explanada no hacen falta calles: letras perfectas, centradas en (cx,cy).
  function libre(texto, cx, cy, metros, grados) {
    const d = disena(texto, 1), h = metros / largoUnidad(d), t = grados * Math.PI / 180, co = Math.cos(t), si = Math.sin(t), r = [];
    for (const [x, y] of d.letras.flatMap(l => l.pts)) { const u = (x - d.ancho / 2) * h, v = (y - .5) * h, p = [Math.round(cx + u * co - v * si), Math.round(cy + u * si + v * co)], q = r[r.length - 1]; if (!q || q[0] !== p[0] || q[1] !== p[1]) r.push(p); }
    return { ruta: r, metros: largo(r), error: 0, alto: h, calles: [], tipos: [0, 0, 0] };
  }
  // Metros por tipo de vía: calle, carretera sin datos de acera, senda o camino.
  function tipos(R, aris) { const t = [0, 0, 0]; for (const [e] of aris) t[R.ar[e].t] += R.ar[e].l; return t.map(Math.round); }

  // Lista de calles por las que se pasa, en orden.
  function calles(R, aris) { const o = []; for (const [e] of aris) { const E = R.ar[e], n = E.n || 'Camino sin nombre', u = o[o.length - 1]; if (u && u.n === n) u.m += E.l; else o.push({ n, m: E.l }); } return o; }

  // UTM 30N (GRS80) -> lon/lat y vuelta
  const A = 6378137, FF = 1 / 298.257222101, E2 = FF * (2 - FF), K0 = .9996, EP = E2 / (1 - E2);
  function aLonLat(x, y) {
    x -= 5e5; const M = y / K0, mu = M / (A * (1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256)), e1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
    const f = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + 151 * e1 ** 3 / 96 * Math.sin(6 * mu) + 1097 * e1 ** 4 / 512 * Math.sin(8 * mu);
    const s = Math.sin(f), c = Math.cos(f), t = Math.tan(f) ** 2, C1 = EP * c * c, N = A / Math.sqrt(1 - E2 * s * s), Rr = A * (1 - E2) / (1 - E2 * s * s) ** 1.5, D = x / (N * K0);
    const la = f - N * Math.tan(f) / Rr * (D * D / 2 - (5 + 3 * t + 10 * C1 - 4 * C1 ** 2 - 9 * EP) * D ** 4 / 24 + (61 + 90 * t + 298 * C1 + 45 * t * t - 252 * EP - 3 * C1 ** 2) * D ** 6 / 720);
    const lo = (D - (1 + 2 * t + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * t - 3 * C1 ** 2 + 8 * EP + 24 * t * t) * D ** 5 / 120) / c;
    return [lo * 180 / Math.PI - 3, la * 180 / Math.PI];
  }
  function aUTM(lon, lat) {
    const f = lat * Math.PI / 180, l = (lon + 3) * Math.PI / 180, s = Math.sin(f), c = Math.cos(f), N = A / Math.sqrt(1 - E2 * s * s), T = Math.tan(f) ** 2, C1 = EP * c * c, a = l * c;
    const M = A * ((1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256) * f - (3 * E2 / 8 + 3 * E2 ** 2 / 32 + 45 * E2 ** 3 / 1024) * Math.sin(2 * f) + (15 * E2 ** 2 / 256 + 45 * E2 ** 3 / 1024) * Math.sin(4 * f) - 35 * E2 ** 3 / 3072 * Math.sin(6 * f));
    return [5e5 + K0 * N * (a + (1 - T + C1) * a ** 3 / 6 + (5 - 18 * T + T * T + 72 * C1 - 58 * EP) * a ** 5 / 120), K0 * (M + N * Math.tan(f) * (a * a / 2 + (5 - T + 9 * C1 + 4 * C1 ** 2) * a ** 4 / 24 + (61 - 58 * T + T * T + 600 * C1 - 330 * EP) * a ** 6 / 720))];
  }
  function gpx(ruta, nombre) {
    const esc = s => s.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]), P = [];
    for (let i = 0; i < ruta.length; i++) { // un punto cada 20 m como mucho
      if (i) { const [a, b] = [ruta[i - 1], ruta[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20); for (let k = 1; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      P.push(ruta[i]);
    }
    return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Run Your Words (prototipo)" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>' + esc(nombre) + '</name></metadata>\n<trk><name>' + esc(nombre) + '</name><type>running</type><trkseg>\n' +
      P.map(p => { const [o, a] = aLonLat(...p); return `<trkpt lat="${a.toFixed(6)}" lon="${o.toFixed(6)}"></trkpt>`; }).join('\n') + '\n</trkseg></trk>\n</gpx>\n';
  }
  const M = { CUADRO, limpia, disena, largoUnidad, red, busca, libre, tipos, calles, aLonLat, aUTM, gpx, largo };
  if (typeof module !== 'undefined') module.exports = M; else raiz.Motor = M;
})(typeof self !== 'undefined' ? self : this);
