// Sigue a una persona por un recorrido con el GPS del móvil.
// El trazo pasa dos veces por el mismo sitio, así que no basta con el punto más cercano: se lleva la
// probabilidad de cada metro del recorrido y se avanza con lo que la persona se ha movido de verdad.
(function (raiz) {
  const PASO = 2;
  // Giros del recorrido. Los que están a menos de 9 m se cuentan como uno: dos esquinas seguidas de 90 grados son una media vuelta.
  // En cada media vuelta (u) se anota cuántos metros se vuelve por el mismo sitio y qué giro viene después (luego).
  function giros(ruta) {
    const P = []; let L = 0; for (const [x, y] of ruta) { const u = P[P.length - 1]; if (u) { const l = Math.hypot(x - u[0], y - u[1]); if (!l) continue; L += l; } P.push([x, y, L]); }
    const r = i => Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), V = [], o = [];
    for (let i = 1; i < P.length - 1; i++) { const g = norma(r(i) - r(i - 1)) * 180 / Math.PI; if (Math.abs(g) > 24) V.push({ i, g }); }
    for (let k = 0; k < V.length;) { let e = k; if (Math.abs(V[k].g) < 150) while (e + 1 < V.length && P[V[e + 1].i][2] - P[V[k].i][2] < 9 && Math.abs(V[e + 1].g) < 150) e++;
      const a = V[k].i, b = V[e].i, m = V[(k + e) >> 1].i, g = e > k ? norma(r(b) - r(a - 1)) * 180 / Math.PI : V[k].g; k = e + 1; if (Math.abs(g) > 24) o.push({ s: P[m][2], g, x: P[m][0], y: P[m][1], u: Math.abs(g) > 150, de: r(a - 1) }); }
    const en = s => { let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; P[m][2] <= s ? a = m : b = m; } const t = Math.max(0, Math.min(1, (s - P[a][2]) / (P[b][2] - P[a][2]))); return [P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t]; };
    for (const q of o) if (q.u) { let d = 0; const m = Math.min(q.s, L - q.s); while (d < m) { const a = en(q.s - d - 3), b = en(q.s + d + 3); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 9) break; d += 3; } q.vuelve = Math.min(d, m); if (d < 10) { q.u = false; q.g = Math.sign(q.g || 1) * Math.min(149, Math.abs(q.g)); } }
    for (const q of o) { q.tipo = nombra(q.g); if (q.u) q.luego = o.find(z => z.s > q.s + q.vuelve - 8 && z.s > q.s + 1) || null; } return o;
  }
  function Guia(ruta) {
    const P = [[...ruta[0], 0]]; let L = 0; const giro = giros(ruta);
    for (let i = 1; i < ruta.length; i++) { const [a, b] = ruta[i - 1], [c, d] = ruta[i], l = Math.hypot(c - a, d - b); if (!l) continue; L += l; P.push([c, d, L]); }
    const rumbo = i => Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); // 0 = norte, en el sentido del reloj
    const n = Math.max(2, Math.ceil(L / PASO) + 1), X = new Float64Array(n), Y = new Float64Array(n), C = new Float64Array(n);
    for (let i = 0, k = 0; i < n; i++) { const s = Math.min(L, i * PASO); while (k < P.length - 2 && P[k + 1][2] < s) k++; const t = (s - P[k][2]) / (P[k + 1][2] - P[k][2]); X[i] = P[k][0] + (P[k + 1][0] - P[k][0]) * t; Y[i] = P[k][1] + (P[k + 1][1] - P[k][1]) * t; C[i] = rumbo(k); }
    let B = new Float64Array(n).fill(-1e9), m = 0, sx = null, sy = null, fuera = 0, ritmo = 1.4; for (let i = 0; i < n; i++) B[i] = -i * PASO * .15;
    const g = { largo: L, giros: giro, s: 0, d: 0, fuera: false, fin: false, punto: s => { const f = Math.max(0, Math.min(n - 1, s / PASO)), i = Math.min(n - 2, Math.floor(f)), t = f - i; return [X[i] + (X[i + 1] - X[i]) * t, Y[i] + (Y[i + 1] - Y[i]) * t]; }, rumboEn: s => C[Math.max(0, Math.min(n - 1, Math.round(s / PASO)))] };
    // Nueva posición, en metros UTM, con la precisión que da el móvil.
    g.mueve = (x, y, prec = 5) => {
      const al = Math.max(.25, Math.min(.6, 3.2 / prec)); let av = 0, dir = null; if (sx === null) { sx = x; sy = y; } else { const nx = sx + (x - sx) * al, ny = sy + (y - sy) * al; av = Math.hypot(nx - sx, ny - sy); ritmo += .15 * (av - ritmo); if (av > 1) dir = Math.atan2(nx - sx, ny - sy); av *= Math.max(.55, Math.min(1, 6 / prec)); sx = nx; sy = ny; }
      const N = new Float64Array(n).fill(-1e9), lej = fuera > 5, a = Math.max(0, m - (lej ? 60 : 12)), b = Math.min(n - 1, m + (lej ? 150 : 90)), sg = 2 + .5 * av, em = Math.max(4, Math.min(12, prec * .8)); let mejor = -1e9, mi = m;
      for (let i = a; i <= b; i++) {
        let p = -1e9; for (let j = Math.max(a, i - (lej ? 150 : 45)); j <= Math.min(b, i + (lej ? 60 : 6)); j++) { const u = ((i - j) * PASO - av) / sg, q = B[j] + Math.max(-.5 * u * u, lej ? -5 : i >= j ? -11 : -15); if (q > p) p = q; }
        const d = Math.min(30, Math.hypot(X[i] - sx, Y[i] - sy)); p -= d * d / (2 * em * em); if (dir !== null) p += Math.min(1.5, av * .6) * (Math.cos(dir - C[i]) - 1); N[i] = p; if (p > mejor) { mejor = p; mi = i; }
      }
      for (let i = a; i <= b; i++) N[i] -= mejor; B = N; m = mi; g.s = Math.min(L, m * PASO); g.d = Math.hypot(X[m] - sx, Y[m] - sy); g.x = sx; g.y = sy; g.dir = dir;
      g.suelto = Math.hypot(x - X[m], y - Y[m]); fuera = g.d > Math.max(14, prec * 1.6) ? fuera + 1 : 0; g.fuera = fuera >= 3; g.fin = L - g.s < 7 && g.d < 14; return g;
    };
    // Corrección a mano: la persona dice que ya ha pasado ese punto.
    g.salta = s => { m = Math.max(0, Math.min(n - 1, Math.round(s / PASO))); B.fill(-1e9); for (let i = Math.max(0, m - 12); i <= Math.min(n - 1, m + 12); i++) B[i] = -Math.abs(i - m) * .4; g.s = Math.min(L, m * PASO); fuera = 0; g.fuera = false; };
    // Qué toca hacer ahora: el próximo giro y a cuántos metros está.
    g.sigue = () => { const q = giro.find(q => q.s > g.s + 1); return q ? { en: q.s - g.s, giro: q.g, tipo: nombra(q.g), q } : { en: L - g.s, giro: 0, tipo: 'meta' }; };
    // Media vuelta que toca anunciar ya, una sola vez cada una. Corriendo o con mal GPS se avisa antes, y si la cuenta salta por encima, se dice igualmente.
    const dichas = new Set();
    g.vuelta = prec => { const l = Math.max(11, Math.min(22, Math.max(prec * 1.3, ritmo * 6))), q = giro.find(q => q.u && !dichas.has(q) && q.s - g.s <= l && q.s - g.s > -30); if (!q) return null; dichas.add(q); return q.s - g.s < -4 && g.dir !== null && Math.cos(g.dir - g.rumboEn(q.s + 3)) > .3 ? null : q; }; // si ya va de vuelta, no se le confunde
    // Se ha pasado de largo una media vuelta: sigue alejándose por donde venía en vez de volver.
    g.pasado = () => { if (sx === null) return null; const q = giro.find(q => q.u && Math.abs(q.s - g.s) < 30); if (!q) return null; const a = (sx - q.x) * Math.sin(q.de) + (sy - q.y) * Math.cos(q.de), l = Math.abs((sx - q.x) * Math.cos(q.de) - (sy - q.y) * Math.sin(q.de)); return a > 13 && a < 200 && l < 20 ? { q, d: a } : null; };
    return g;
  }
  const norma = a => Math.atan2(Math.sin(a), Math.cos(a));
  const nombra = g => { const a = Math.abs(g), l = g > 0 ? 'derecha' : 'izquierda'; return a > 150 ? 'da la vuelta' : a > 110 ? 'giro cerrado a la ' + l : a > 55 ? 'gira a la ' + l : 'un poco a la ' + l; };
  // Recorrido dentro de un enlace: diferencias en metros, en base 36.
  const mete = ruta => ruta.map(([x, y], i) => i ? [x - ruta[i - 1][0], y - ruta[i - 1][1]] : [x, y]).map(p => p.map(v => Math.round(v).toString(36)).join('_')).join('.');
  const saca = t => { const r = []; for (const p of t.split('.')) { if (!/^-?[0-9a-z]{1,6}_-?[0-9a-z]{1,6}$/.test(p) || r.length > 6000) return null; const [a, b] = p.split('_').map(v => parseInt(v, 36)), u = r[r.length - 1]; r.push(u ? [u[0] + a, u[1] + b] : [a, b]); } return r.length > 1 && r.every(p => p[0] > 1e5 && p[0] < 9e5 && p[1] > 0 && p[1] < 1e7) ? r : null; };
  const M = { Guia, giros, norma, nombra, mete, saca };
  if (typeof module !== 'undefined') module.exports = M; else raiz.Seguir = M;
})(typeof self !== 'undefined' ? self : this);
