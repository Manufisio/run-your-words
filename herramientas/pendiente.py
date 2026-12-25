"""Mide las cuestas de cada espacio abierto con el modelo de altitudes de España (IGN, una altitud cada 5 m) y descarta los que tienen taludes.
Añade a cada sitio de explanadas.json la cuesta que no supera el 95 % del terreno, en % (-1 = no se pudo medir).
Uso: python pendiente.py web/datos/ciudad 25830 [memoria.json]   Datos: MDT05 CC BY 4.0 scne.es"""
import sys, json, os, time, urllib.request, numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
D, EPSG = sys.argv[1:3]; MEM = sys.argv[3] if len(sys.argv) > 3 else ''; t0 = time.time(); URL = 'https://servicios.idee.es/wcs-inspire/mdt'
E = json.load(open(f'{D}/explanadas.json')); mem = json.load(open(MEM)) if MEM and os.path.exists(MEM) else {}; COB = f'Elevacion{EPSG}_5'
def formas(a, b, c, d):
    n, m = round((c - a) / 5), round((d - b) / 5)
    return [f'{URL}?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID={COB}&FORMAT=image/tiff&SUBSET=x({a},{c})&SUBSET=y({b},{d})',
            f'{URL}?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID={COB}&FORMAT=image/tiff&SUBSET=E({a},{c})&SUBSET=N({b},{d})',
            f'{URL}?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE={COB}&CRS=EPSG:{EPSG}&BBOX={a},{b},{c},{d}&WIDTH={n}&HEIGHT={m}&FORMAT=GEOTIFFINT16',
            f'{URL}?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE={COB}&CRS=EPSG:{EPSG}&BBOX={a},{b},{c},{d}&WIDTH={n}&HEIGHT={m}&FORMAT=image/tiff']
def baja(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'run-your-words (github.com/Manufisio/run-your-words)'}), timeout=30) as r: b = r.read()
    a = None
    for k in range(0, min(len(b), 6000)): # la 2.0.1 puede llegar con cabecera de varias partes
        if b[k:k + 4] in (b'II*\0', b'MM\0*'): a = cv2.imdecode(np.frombuffer(b[k:], np.uint8), cv2.IMREAD_UNCHANGED); break
    if a is None: raise ValueError(b[:300])
    return (a if a.ndim == 2 else a[..., 0]).astype(float)
CUAL = None
def prueba(a, b, c, d):
    for i, u in enumerate(formas(a, b, c, d)):
        try: z = baja(u); print('forma', i, z.shape, z.min(), z.max(), 'enteras' if (z == np.rint(z)).all() else 'con decimales', flush=True); return i
        except Exception as e: print('forma', i, 'no:', str(e)[:300], flush=True)
def mide(e):
    x, y, m = e[:3]; k = f'{x}_{y}_{m}'
    if mem.get(k, [-1])[0] >= 0: return k, mem[k]
    for i in range(5):
        try:
            h = baja(formas(x - m - 5, y - m - 5, x + m + 5, y + m + 5)[CUAL])
            if (h < -50).any() or min(h.shape) < 5: return k, [-1, 0]
            # Las altitudes llegan redondeadas al metro: sin suavizar, cada escalón de redondeo parecería un talud del 20 %.
            s = lambda v: np.hypot(*np.gradient(cv2.GaussianBlur(h, (0, 0), v), 5))[1:-1, 1:-1] * 100
            return k, [round(float(np.percentile(s(3), 95))), round(100 * float((s(1.6) > 18).mean()), 1)] # cuesta habitual y % de terreno con talud
        except Exception: time.sleep(1.5 * (i + 1))
    return k, [-1, 0]
if E: x, y, m = E[len(E) // 2][:3]; CUAL = prueba(x - 100, y - 100, x + 100, y + 100)
if CUAL is None: print('sin altitudes: no se descarta nada'); sys.exit()
with ThreadPoolExecutor(4) as p: R = list(p.map(mide, E))
S = [[*e[:4], e[4] if len(e) > 4 else -1, c] for e, (_, (c, t)) in zip(E, R) if c < 0 or (c <= 12 and t <= 1)]
open(f'{D}/explanadas.json', 'w').write('[\n' + ',\n'.join(json.dumps(s, ensure_ascii=False, separators=(',', ':')) for s in S) + '\n]')
json.dump({k: v for k, v in R if v[0] >= 0}, open(f'{D}/pendiente.json', 'w'), separators=(',', ':'))
c = np.array([v[0] for _, v in R]); for e, (_, v) in sorted(zip(E, R), key=lambda q: -q[0][2])[:14]: print('  ', e[2], e[3], v)
print('medidos', len(E), 'sin dato', int((c < 0).sum()), 'mediana', float(np.median(c[c >= 0])) if (c >= 0).any() else '-', 'descartados por cuestas', len(E) - len(S), 'quedan', len(S), 'grandes', sum(s[2] >= 130 for s in S), round(time.time() - t0), 's')
