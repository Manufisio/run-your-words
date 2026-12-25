// Puente entre la página y el motor de encaje (motor/trazo.c, compilado en trazo.wasm).
(function (raiz) {
  const Motor = raiz.Motor || require('./motor.js');
  // Paso a vértices y trazos sin repetir. Los puntos van con la x de 0 a 1.
  function forma([w, p], rara) {
    const v = [], s = [], id = new Map(), ya = new Set(); let u = -1;
    for (let i = 0; i < p.length; i += 2) { const k = p[i] + ',' + p[i + 1]; if (!id.has(k)) { id.set(k, v.length / 2); v.push(p[i], p[i + 1]); } const n = id.get(k); if (u >= 0 && u !== n) { const q = Math.min(u, n) + '-' + Math.max(u, n); if (!ya.has(q)) { ya.add(q); s.push(u, n); } } u = n; }
    return { w, v, s, rara };
  }
  async function carga(bytes) {
    const r = await WebAssembly.instantiate(bytes, { e: { aviso: () => 0, mira: (...a) => console.log(...a) } }), w = (r.instance || r).exports;
    const pon = (T, a) => { const p = w.pide(a.length * T.BYTES_PER_ELEMENT); new T(w.memory.buffer, p, a.length).set(a); return p; };
    // Añade otro renglón a un recorrido ya hecho, justo debajo y con el mismo giro. Se corre en zigzag: los pares, de derecha a izquierda.
    // prev: { ruta, lineas: [ruta de cada renglón], giro, alto, ... }. Devuelve recorridos completos, de mejor a peor.
    function renglon(R, prev, texto, metros, opc = {}) {
      const h = prev.alto, g = prev.giro * Math.PI / 180, co = Math.cos(g), si = Math.sin(g), F = p => [p[0] * co + p[1] * si, -p[0] * si + p[1] * co], ult = prev.lineas[prev.lineas.length - 1].map(F), lim = q => { const x = q.map(p => p[0]), y = q.map(p => p[1]); return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]; };
      const a = lim(ult), u = (a[0] + a[1]) / 2, v = a[2] - 1.15 * h, cx = Math.round(u * co - v * si), cy = Math.round(u * si + v * co);
      const s = busca(R, texto, cx, cy, metros, { radio: Math.max(450, 1.6 * h), giros: [prev.giro, prev.giro - 5, prev.giro + 5], escalas: opc.escalas || [1.25, 1.1, 1.4], cuantos: 14, corte: 2.4, basta: 30, tope: 25000, aviso: opc.aviso }), o = [];
      for (const k of s) { const b = lim(k.ruta.map(F)), aire = (a[2] - b[3]) / h; if (aire < .12 || aire > 2.2 || b[1] < a[0] + 1.5 * h || b[0] > a[1] - 1.5 * h) continue;
        const par = prev.lineas.length % 2, tramo = par ? [...k.ruta].reverse() : k.ruta, z = une(R, prev.ruta[prev.ruta.length - 1], tramo[0], [...prev.lineas, k.ruta], h); if (!z || z.largo > 5 * h) continue;
        const ruta = [...prev.ruta, ...z.ruta, ...tramo].filter((p, i, q) => !i || p[0] !== q[i - 1][0] || p[1] !== q[i - 1][1]), peor = Math.max(prev.peorNota ?? prev.nota, k.nota), nota = .5 * (prev.nota + k.nota) + .25 * Math.max(0, peor - 1.8) + .06 * Math.max(0, z.largo / h - 1.5) + .12 * Math.max(0, aire - .9);
        const calles = [...prev.calles, ...z.calles, ...(par ? [...k.calles].reverse() : k.calles)].reduce((q, c) => { const w = q[q.length - 1]; if (w && w.n === c.n) w.m += c.m; else q.push({ ...c }); return q; }, []);
        const cl = nota <= 1.4 ? 2 : nota <= 2.25 ? 1 : 0; o.push({ ...prev, ruta, lineas: [...prev.lineas, k.ruta], calles, tipos: prev.tipos.map((t, i) => t + k.tipos[i] + z.tipos[i]), nota, peorNota: peor, cl, leg: cl > 1 ? 1 : .85, peor: cl > 1 ? 1 : .5, metros: Motor.largo(ruta) }); }
      return o.sort((p, q) => p.nota - q.nota).slice(0, opc.cuantos || 2);
    }
    // Camino a pie más corto entre dos puntos de la red sin pisar las letras.
    function une(R, p, q, evita, h) {
      const seg = []; for (const r of evita) for (let i = 1; i < r.length; i++) seg.push([r[i - 1], r[i]]); const dS = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], w = vx * vx + vy * vy, t = w ? Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / w)) : 0; return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy); };
      const x0 = Math.min(p[0], q[0]) - 3 * h, x1 = Math.max(p[0], q[0]) + 3 * h, y0 = Math.min(p[1], q[1]) - 3 * h, y1 = Math.max(p[1], q[1]) + 3 * h, cerca = seg.filter(([a, b]) => Math.max(a[0], b[0]) > x0 && Math.min(a[0], b[0]) < x1 && Math.max(a[1], b[1]) > y0 && Math.min(a[1], b[1]) < y1);
      const pega = z => { let m = null; R.ar.forEach((E, e) => { if (Math.min(E.p[0][0], E.p[E.p.length - 1][0]) > z[0] + E.l || Math.max(E.p[0][0], E.p[E.p.length - 1][0]) < z[0] - E.l) return; let s = 0; for (let i = 1; i < E.p.length; i++) { const a = E.p[i - 1], b = E.p[i], d = dS(z[0], z[1], a, b); if (d < 1.6 && (!m || d < m.d)) m = { d, e, i, s: s + Math.hypot(z[0] - a[0], z[1] - a[1]) }; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } }); return m; }, A = pega(p), B = pega(q); if (!A || !B) return null;
      const EA = R.ar[A.e], EB = R.ar[B.e]; if (A.e === B.e) { const m = A.i < B.i ? EA.p.slice(A.i, B.i) : A.i > B.i ? EA.p.slice(B.i, A.i).reverse() : []; const l = Math.abs(A.s - B.s); return { ruta: [p, ...m, q], largo: l, calles: [{ n: EA.n || 'Camino sin nombre', m: l }], tipos: [0, 1, 2].map(t => t === EA.t ? l : 0) }; }
      const D = new Map([[EA.a, A.s], [EA.b, EA.l - A.s]]), P = new Map(), hecho = new Set(), co = new Map(), coste = e => { let c = co.get(e); if (c === undefined) { const E = R.ar[e], m = E.p[E.p.length >> 1]; if (m[0] < x0 || m[0] > x1 || m[1] < y0 || m[1] > y1) c = Infinity; else { let s = 0, n = 0; for (let i = 1; i < E.p.length; i++) { const x = (E.p[i][0] + E.p[i - 1][0]) / 2, y = (E.p[i][1] + E.p[i - 1][1]) / 2; let d = 1e9; for (const [a, b] of cerca) { d = Math.min(d, dS(x, y, a, b)); if (d < 2) break; } n++; if (d >= 2 && d < .14 * h) s += 1; } c = E.l * (1 + 6 * s / n) * (E.t === 1 ? 3 : 1); } co.set(e, c); } return c; };
      let fin = null, mj = Infinity; for (;;) { let n = null, d = Infinity; for (const [k, v] of D) if (!hecho.has(k) && v < d) { d = v; n = k; } if (n === null || d >= mj) break; hecho.add(n); if (n === EB.a && d + B.s < mj) { mj = d + B.s; fin = n; } if (n === EB.b && d + EB.l - B.s < mj) { mj = d + EB.l - B.s; fin = n; } for (const e of R.ady[n]) { const c = coste(e); if (c === Infinity) continue; const E = R.ar[e], m = E.a === n ? E.b : E.a; if (d + c < (D.get(m) ?? Infinity)) { D.set(m, d + c); P.set(m, [e, n]); } } }
      if (fin === null) return null; const pasos = []; let n = fin; while (P.has(n)) { const [e, m] = P.get(n); pasos.unshift([e, m]); n = m; }
      const ruta = [p]; if (n === EA.b) ruta.push(...EA.p.slice(A.i)); else ruta.push(...EA.p.slice(0, A.i).reverse()); const cal = [{ n: EA.n || 'Camino sin nombre', m: n === EA.b ? EA.l - A.s : A.s }], tip = [0, 0, 0]; tip[EA.t] += cal[0].m;
      for (const [e, m] of pasos) { const E = R.ar[e]; ruta.push(...(E.a === m ? E.p : [...E.p].reverse()).slice(1)); cal.push({ n: E.n || 'Camino sin nombre', m: E.l }); tip[E.t] += E.l; }
      if (fin === EB.a) ruta.push(...EB.p.slice(1, B.i)); else ruta.push(...EB.p.slice(B.i).reverse().slice(1)); const l = fin === EB.a ? B.s : EB.l - B.s; cal.push({ n: EB.n || 'Camino sin nombre', m: l }); tip[EB.t] += l; ruta.push(q);
      return { ruta: ruta.map(z => z.map(Math.round)), largo: Motor.largo(ruta), calles: cal, tipos: tip.map(Math.round) };
    }
    // R: red de Motor.red, centrada en cx, cy. Devuelve recorridos con el mismo formato que Motor.busca.
    function busca(R, texto, cx, cy, metros, opc = {}) {
      const T = Motor.limpia(texto), L = []; { let e = 0; for (const c of T) if (c === ' ') e = 6; else { L.push({ c, e }); e = 0; } }
      const d = Motor.disena(T), U = Motor.largoUnidad(d), rad = opc.radio || 1500, h0 = metros / U / 1.12, lado = Math.round(rad + d.ancho * h0 / 2 + 2 * h0) + 60;
      w.borra(); const est = [0], pts = [], cl = [], ea = [], eb = []; for (const e of R.ar) { for (const [x, y] of e.p) pts.push(x - cx, y - cy); est.push(pts.length / 2); cl.push(e.t); ea.push(e.a); eb.push(e.b); }
      w.red(R.nx.length, pon(Float32Array, R.nx.map(x => x - cx)), pon(Float32Array, R.ny.map(y => y - cy)), R.ar.length, pon(Int32Array, est), pon(Float32Array, pts), pon(Int32Array, ea), pon(Int32Array, eb), pon(Uint8Array, cl), lado, Math.max(18, Math.min(32, h0 * .08))); w.campos(); 
      const un = [...new Set(L.map(l => l.c))], FO = w.formas(), tam = w.tamForma(); let nf = 0;
      const mete = f => { const b = w.memory.buffer, p = FO + nf++ * tam; new Int32Array(b, p, 2).set([f.v.length / 2, f.s.length / 2]); new Float32Array(b, p + 8, 40).set(f.v); new Int32Array(b, p + 168, 40).set(f.s); new Float32Array(b, p + 328, 2).set([f.rara, f.w]); };
      un.forEach((c, k) => { const a = nf; Motor.formas(c).forEach(f => mete(forma(f, f[2] || 0))); const b = nf; for (const z of Motor.RIVAL[c] || '') Motor.formas(z).forEach(f => mete(forma(f, 0))); w.letra(k, a, b, b, nf); });
      w.palabra(L.length, pon(Int32Array, L.map(l => un.indexOf(l.c))), pon(Int32Array, L.map(l => l.e))); w.prepara();
      { const q = (s, c) => s[c] || 0, LL = { L: .8, C: .15, E: .12, Z: .15, 2: .15, I: .06, 1: .1, J: .15, 7: .1 }, SA = { F: .5, J: .4, P: .15, T: .1, I: .06, 7: .15, 9: .1, Y: .06 }, pal = 'ILHNMKUWRPBDEF1', izq = 'IL1';
        w.penas(pon(Float32Array, L.map(l => q(LL, l.c))), pon(Float32Array, L.map(l => q(SA, l.c))), pon(Float32Array, L.map((l, i) => i && izq.includes(L[i - 1].c) && pal.includes(l.c) ? .25 : 0)), pon(Float32Array, L.map(l => q({ L: .35, C: .3, E: .25, Z: .3, 2: .3 }, l.c))), pon(Float32Array, L.map(l => ({ V: .4, W: .3, X: .1, 7: .1 })[l.c] ?? .04)), pon(Uint8Array, L.map(l => 'BCDEGJLOQSUZ0235689'.includes(l.c) ? 1 : 0))); }
      const cu = Motor.cuadricula(R, cx, cy, rad + 800), G = []; for (let g = 0; g <= 40; g += 8) { G.push(g); if (g) G.push(-g); } if (cu) { const g = cu.giro, o = g - 90 * Math.sign(g); for (const z of [g, o]) if (Math.abs(z) <= 50 && G.every(k => Math.abs(k - z) > 2)) G.unshift(z); }
      if (opc.giros) G.splice(0, G.length, ...opc.giros); const pr = opc.aviso || (() => 0), t0 = Date.now(); w.empieza(un.length); let i = 0, n = 0; const E = opc.escalas || [1.25, 1.1, 1.4];
      const [pi, pn] = opc.parte || [0, 1]; let v = 0; // el trabajo se reparte entre varios hilos
      fuera: for (const f of E) for (const g of G) { if (v++ % pn !== pi) continue; n = w.busca(un.length, g, h0 * f, rad, d.ancho, metros, opc.maxi || 1500, 12); pr(++i * pn / (G.length * E.length)); if (opc.tope && Date.now() - t0 > opc.tope) break;
        let bien = 0; for (let j = 0; j < n; j++) if (new Float32Array(w.memory.buffer, w.salida(j), 12)[7] < 1) bien++; if (bien >= (opc.basta || 5)) break fuera; } const t1 = Date.now();
      const o = [], X = new Float32Array(w.memory.buffer, w.xs()), Y = new Float32Array(w.memory.buffer, w.ys()), OR = new Int32Array(w.memory.buffer, w.origen()), LA = new Float32Array(w.memory.buffer, w.largos());
      for (let i = 0; i < n; i++) { const p = w.salida(i), f = new Float32Array(w.memory.buffer, p, 12), q = new Int32Array(w.memory.buffer, p + 48, 2), nn = q[1], no = new Int32Array(w.memory.buffer, p + 56, nn), tr = new Int32Array(w.memory.buffer, p + 56 + 4 * 9000, nn);
        // Pasos [nudo, tramo por el que se llega]. Se quitan idas y vueltas de menos de 25 m y puntos que no cambian la línea.
        const ps = []; for (let j = 0; j < nn; j++) if (!ps.length || ps[ps.length - 1][0] !== no[j]) ps.push([no[j], tr[j]]);
        for (let j = 1; j < ps.length - 1; j++) { let k = 0, d = 0; while (j - k - 1 >= 0 && j + k + 1 < ps.length && ps[j - k - 1][0] === ps[j + k + 1][0]) { d += LA[ps[j + k + 1][1]]; k++; } if (k && d < 25) { ps.splice(j - k + 1, 2 * k); j = Math.max(0, j - k - 1); } }
        const aris = ps.slice(1).map(([, e]) => [OR[e], LA[e]]), ruta = []; for (const [v] of ps) { const q = [X[v], Y[v]], b = ruta[ruta.length - 1], a = ruta[ruta.length - 2]; if (a) { const ux = b[0] - a[0], uy = b[1] - a[1], vx = q[0] - b[0], vy = q[1] - b[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); if (lv && ux * vx + uy * vy > 0 && Math.abs(ux * vy - uy * vx) < .002 * lu * lv) ruta.pop(); } ruta.push(q); }
        for (const q of ruta) { q[0] = Math.round(q[0] + cx); q[1] = Math.round(q[1] + cy); } for (let j = ruta.length - 1; j; j--) if (ruta[j][0] === ruta[j - 1][0] && ruta[j][1] === ruta[j - 1][1]) ruta.splice(j, 1);
        const cal = [], tipos = [0, 0, 0]; for (const [e, l] of aris) { const E = R.ar[e], m = E.n || 'Camino sin nombre', u = cal[cal.length - 1]; if (u && u.n === m) u.m += l; else cal.push({ n: m, m: l }); tipos[E.t] += l; }
        const cl = f[7] <= 1.4 ? 2 : f[7] <= (opc.corte || 2.1) ? 1 : 0; // límites puestos mirando cientos de dibujos: 2 = se lee bien, 1 = se reconoce, 0 = no se enseña
        o.push({ ruta, calles: cal, tipos: tipos.map(Math.round), cl, leg: cl > 1 ? 1 : .85, peor: cl > 1 ? 1 : .5, med: f[0], peor0: f[1], pp: f[2], metros: Motor.largo(ruta), giro: f[4], alto: f[5], lejos: f[6], nota: f[7], sucio: f[8], rara: f[9], x: f[10] + cx, y: f[11] + cy }); }
      o.sort((a, b) => a.nota - b.nota); const s = []; for (const k of o) if ((k.cl || opc.todo) && s.length < (opc.cuantos || 4) && s.every(z => Math.hypot(z.x - k.x, z.y - k.y) > .5 * k.alto || Math.abs(z.giro - k.giro) > 12)) s.push(k);
      s.info = { ms: t1 - t0, cuentas: [...new Int32Array(w.memory.buffer, w.cuentas(), 40)], total: n }; return s;
    }
    return { busca, renglon };
  }
  const M = { carga }; if (typeof module !== 'undefined') module.exports = M; else raiz.Trazo = M;
})(typeof self !== 'undefined' ? self : globalThis);
