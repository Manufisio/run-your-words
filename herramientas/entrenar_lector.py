"""Entrena el lector que puntúa si una letra dibujada por calles se reconoce.
Mezcla tipografías reales y letras de un trazo con las deformaciones típicas de las calles.
Uso: python entrenar_lector.py plantillas.json salida.json           letras de la A a la Z
     python entrenar_lector.py plantillas.json salida.json cifras    números y Ñ, que se añaden dentro del mismo archivo
Las plantillas salen de Motor.LETRAS con node.
"""
import sys, json, glob, subprocess, base64, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import map_coordinates, gaussian_filter
from sklearn.neural_network import MLPClassifier
CIF = sys.argv[3:] == ['cifras']; N = 32; ESC = N / (2.06 if CIF else 1.74); PISO = .64; rng = np.random.default_rng(7); AB = '0123456789ÑN' if CIF else 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; K = len(AB); H = 48 if CIF else 80
T = json.load(open(sys.argv[1]))
gx, gy = np.meshgrid(np.arange(N) + .5, np.arange(N) + .5)
def raster(segs):
    """segs: [x0,y0,x1,y1] en alturas de letra; centro de la letra en x=0, suelo en y=0."""
    s = np.asarray(segs, float).reshape(-1, 4); ax = N / 2 + s[:, 0] * ESC; ay = N - (s[:, 1] + PISO) * ESC; bx = N / 2 + s[:, 2] * ESC; by = N - (s[:, 3] + PISO) * ESC
    vx = bx - ax; vy = by - ay; q = np.maximum(vx * vx + vy * vy, 1e-9); X = gx[..., None]; Y = gy[..., None]
    t = np.clip(((X - ax) * vx + (Y - ay) * vy) / q, 0, 1); d = np.sqrt((X - ax - t * vx) ** 2 + (Y - ay - t * vy) ** 2).min(-1)
    return np.clip(1.6 - d, 0, 1)
def warp(p, a):
    f = rng.normal(0, a, (2, 2, 3)); x, y = p[:, 0], p[:, 1]; b = np.stack([np.sin(2.2 * x + 1.7 * y), np.sin(3.1 * y - x), np.cos(2.7 * x)], 1)
    return p + b @ f[0].T[:, :1] * [1, 0] + b @ f[1].T[:, :1] * [0, 1]
def trazo(a, b, q):
    """Un trazo recto convertido en calle: a veces con escalón."""
    if np.hypot(*(b - a)) < .15 or rng.random() > q: return [a, b]
    f = rng.uniform(.25, .75); n = np.array([-(b - a)[1], (b - a)[0]]) / np.hypot(*(b - a)) * rng.normal(0, .06); m = a + (b - a) * f; return [a + n * 0, m, m + n, b + n * .5]
def subrayado(x, y):
    """El pie que baja hasta la línea del subrayado y la propia línea."""
    t = -rng.uniform(.3, .62); a = x + rng.normal(0, .04); s = [[x, y, a, t]]; i = rng.random() < .8; d = rng.random() < .8; inc = rng.normal(0, .04)
    if i: s.append([a, t, -1.2, t - inc])
    if d: s.append([a, t, 1.2, t + inc])
    return s
def letra(c, fuerza=1.):
    v = T[c][rng.integers(len(T[c]))]; w = v[0] * rng.uniform(.75, 1.35); p = np.array(v[1], float).reshape(-1, 2); u, inv = np.unique(p, axis=0, return_inverse=True); inv = inv.ravel()
    u = (u - [.5, 0]) * [w, 1]; u = u + rng.normal(0, .035 * fuerza, u.shape); s = []; ya = set()
    r = rng.normal(0, .06); sh = rng.normal(0, .1); A = np.array([[np.cos(r), sh - np.sin(r)], [np.sin(r), np.cos(r)]]); u = warp(u, .012 * fuerza) @ A.T
    for i, j in zip(inv, inv[1:]):
        k = (min(i, j), max(i, j))
        if i == j or k in ya: continue
        ya.add(k); q = trazo(u[i], u[j], .45 * fuerza); s += [[*a, *b] for a, b in zip(q, q[1:])]
        if rng.random() < .05: m = q[0] + (q[-1] - q[0]) * rng.random(); s.append([*m, *(m + rng.normal(0, .06, 2))])
    s += subrayado(*u[inv[0]])
    return raster(s)
fs = [l.split(':')[0] for l in subprocess.run(['fc-list', ':lang=es', 'file'], capture_output=True, text=True).stdout.splitlines()]
fs = [f for f in fs if f.endswith(('.ttf', '.otf')) and not any(k in f for k in ('Math', 'Italic', 'Oblique', 'Mono', 'Emoji', 'Black', 'Bold', 'Anton', 'Comic', 'Serif', 'CJK'))]
print(len(fs), 'fuentes')
def deform(im, a):
    dx, dy = (gaussian_filter(rng.normal(0, 1, (N, N)), 5) * a for _ in 'xy'); r = rng.normal(0, .06); sh = rng.normal(0, .1); y, x = np.mgrid[:N, :N] - N / 2
    return map_coordinates(im, [y + r * x + dy + N / 2, x - r * y + sh * y + dx + N / 2], order=1)
def fuente(c):
    for _ in range(9):
        try: f = ImageFont.truetype(fs[rng.integers(len(fs))], int(ESC * 1.4)); b = f.getbbox('H'); g = f.getbbox(c)
        except Exception: continue
        if b[3] - b[1] > 8 and g[2] - g[0] > 1: break
    f = f.font_variant(size=max(8, int(ESC * 1.4 * ESC / (b[3] - b[1])))); b = f.getbbox('H'); g = f.getbbox(c); suelo = N - PISO * ESC
    im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); d.text((N / 2 - (g[0] + g[2]) / 2, suelo - b[3]), c, 255, font=f); a = np.asarray(im, float) / 255; ox = (g[2] - g[0]) / 2 / ESC; px = {'F': -ox * .8, 'P': -ox * .8, 'R': -ox * .8, 'A': -ox * .9, 'H': -ox * .8, 'K': -ox * .8, 'M': -ox * .85, 'N': -ox * .8, 'X': -ox * .8}.get(c, 0); im2 = raster(subrayado(px, 0)) if rng.random() < .9 else 0
    return deform(np.maximum(a, im2), rng.uniform(0, 9))
def basura():
    if rng.random() < .5: return letra(AB[rng.integers(K)], rng.uniform(4, 8))
    p = np.cumsum(rng.normal(0, .3, (rng.integers(5, 14), 2)), 0); p = p - p.mean(0) + [0, .5]; return raster([[*a, *b] for a, b in zip(p, p[1:])])
def lote(n):
    X, y = [], []
    for k in range(n):
        c = rng.integers(K + 2)
        if c >= K: X.append(basura()); y.append(K)
        else: X.append(letra(AB[c]) if rng.random() < .72 else fuente(AB[c])); y.append(c)
    return np.array(X, np.float32).reshape(n, -1), np.array(y)
X, y = lote(40000 if CIF else 64000); Xt, yt = lote(5000)
m = MLPClassifier((H,), alpha=3e-3, batch_size=256, learning_rate_init=1.5e-3, max_iter=26, early_stopping=True, n_iter_no_change=4, random_state=1); m.fit(X, y)
p = m.predict(Xt); print('acierto', (p == yt).mean()); conf = {}
for a, b in zip(yt, p):
    if a != b: conf[(AB + '?')[a] + (AB + '?')[b]] = conf.get((AB + '?')[a] + (AB + '?')[b], 0) + 1
print(sorted(conf.items(), key=lambda t: -t[1])[:14])
def q(a): e = float(np.abs(a).max() / 127); return {'e': e, 'd': base64.b64encode(np.rint(a / e).astype(np.int8).tobytes()).decode()}
J = {'ab': AB, 'n': N, 'esc': ESC, 'piso': PISO, 'h': H, 'w1': q(m.coefs_[0]), 'b1': m.intercepts_[0].round(4).tolist(), 'w2': q(m.coefs_[1]), 'b2': m.intercepts_[1].round(4).tolist()}
if CIF: L = json.load(open(sys.argv[2])); L['otro'] = J; J = L
json.dump(J, open(sys.argv[2], 'w'))
im = np.concatenate([np.concatenate([lote(1)[0].reshape(N, N) for _ in range(20)], 1) for _ in range(6)], 0); Image.fromarray((255 - im * 255).astype(np.uint8)).resize((1120, 336)).save('/tmp/muestra.png')
