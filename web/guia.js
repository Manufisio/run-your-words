// Sigue a una persona por un recorrido con el GPS del móvil.
// El trazo pasa dos veces por el mismo sitio, así que no basta con el punto más cercano: se lleva la
// probabilidad de cada metro del recorrido y se avanza con lo que la persona se ha movido de verdad.
(function (raiz) {
  const PASO = 2;
  function Guia(ruta) {
    const P = [[...ruta[0], 0]]; let L = 0; const giros = [];
    for (let i = 1; i < ruta.length; i++) { const [a, b] = ruta[i - 1], [c, d] = ruta[i], l = Math.hypot(c - a, d - b); if (!l) continue; L += l; P.push([c, d, L]); }
    const rumbo = i => Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); // 0 = norte, en el sentido del reloj
    for (let i = 1; i < P.length - 1; i++) { const g = norma(rumbo(i) - rumbo(i - 1)) * 180 / Math.PI; if (Math.abs(g) > 24) giros.push({ s: P[i][2], g, x: P[i][0], y: P[i][1] }); }
    const n = Math.max(2, Math.ceil(L / PASO) + 1), X = new Float64Array(n), Y = new Float64Array(n), C = new Float64Array(n);
    for (let i = 0, k = 0; i < n; i++) { const s = Math.min(L, i * PASO); while (k < P.length - 2 && P[k + 1][2] < s) k++; const t = (s - P[k][2]) / (P[k + 1][2] - P[k][2]); X[i] = P[k][0] + (P[k + 1][0] - P[k][0]) * t; Y[i] = P[k][1] + (P[k + 1][1] - P[k][1]) * t; C[i] = rumbo(k); }
    let B = new Float64Array(n).fill(-1e9), m = 0, sx = null, sy = null, fuera = 0; for (let i = 0; i < n; i++) B[i] = -i * PASO * .15;
    const g = { largo: L, giros, s: 0, d: 0, fuera: false, fin: false, punto: s => { const f = Math.max(0, Math.min(n - 1, s / PASO)), i = Math.min(n - 2, Math.floor(f)), t = f - i; return [X[i] + (X[i + 1] - X[i]) * t, Y[i] + (Y[i + 1] - Y[i]) * t]; }, rumboEn: s => C[Math.max(0, Math.min(n - 1, Math.round(s / PASO)))] };
    // Nueva posición, en metros UTM, con la precisión que da el móvil.
    g.mueve = (x, y, prec = 5) => {
      const al = Math.max(.25, Math.min(.6, 3.2 / prec)); let av = 0, dir = null; if (sx === null) { sx = x; sy = y; } else { const nx = sx + (x - sx) * al, ny = sy + (y - sy) * al; av = Math.hypot(nx - sx, ny - sy); if (av > 1) dir = Math.atan2(nx - sx, ny - sy); av *= Math.max(.55, Math.min(1, 6 / prec)); sx = nx; sy = ny; }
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
    g.sigue = () => { const q = giros.find(q => q.s > g.s + 1); return q ? { en: q.s - g.s, giro: q.g, tipo: nombra(q.g), q } : { en: L - g.s, giro: 0, tipo: 'meta' }; };
    return g;
  }
  const norma = a => Math.atan2(Math.sin(a), Math.cos(a));
  const nombra = g => { const a = Math.abs(g), l = g > 0 ? 'derecha' : 'izquierda'; return a > 155 ? 'media vuelta' : a > 110 ? 'giro cerrado a la ' + l : a > 55 ? 'gira a la ' + l : 'un poco a la ' + l; };
  // Recorrido dentro de un enlace: diferencias en metros, en base 36.
  const mete = ruta => ruta.map(([x, y], i) => i ? [x - ruta[i - 1][0], y - ruta[i - 1][1]] : [x, y]).map(p => p.map(v => Math.round(v).toString(36)).join('_')).join('.');
  const saca = t => { const r = []; for (const p of t.split('.')) { if (!/^-?[0-9a-z]{1,6}_-?[0-9a-z]{1,6}$/.test(p) || r.length > 6000) return null; const [a, b] = p.split('_').map(v => parseInt(v, 36)), u = r[r.length - 1]; r.push(u ? [u[0] + a, u[1] + b] : [a, b]); } return r.length > 1 && r.every(p => p[0] > 1e5 && p[0] < 9e5 && p[1] > 3e6 && p[1] < 6e6) ? r : null; };
  const M = { Guia, norma, nombra, mete, saca };
  if (typeof module !== 'undefined') module.exports = M; else raiz.Seguir = M;
})(typeof self !== 'undefined' ? self : this);
