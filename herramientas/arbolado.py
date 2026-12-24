"""Mira la foto aérea de cada espacio abierto y descarta los arbolados.
Añade a cada sitio de explanadas.json el % cubierto por árboles y arbustos (-1 = no se pudo mirar).
El límite está medido con las fotos de España: antes de usarlo en otro país hay que comprobarlo, porque el césped regado es casi tan oscuro como un árbol.
Uso: python arbolado.py web/datos/ciudad 25830 url_wms capa [memoria.json]   La memoria evita volver a pedir fotos ya vistas."""
import sys, json, io, os, time, urllib.request, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D, EPSG, URL, CAPA = sys.argv[1:5]; MEM = sys.argv[5] if len(sys.argv) > 5 else ''; TOPE = 22; t0 = time.time()
E = json.load(open(f'{D}/explanadas.json')); mem = json.load(open(MEM)) if MEM and os.path.exists(MEM) else {}
def mira(e):
    x, y, m = e[:3]; k = f'{x}_{y}_{m}'
    if mem.get(k, -1) >= 0: return k, mem[k]
    n = max(40, m); u = f'{URL}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={CAPA}&STYLES=&CRS=EPSG:{EPSG}&BBOX={x-m},{y-m},{x+m},{y+m}&WIDTH={n}&HEIGHT={n}&FORMAT=image/jpeg'
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'run-your-words (github.com/Manufisio/run-your-words)'}), timeout=25) as r: a = np.asarray(Image.open(io.BytesIO(r.read())).convert('RGB'), float)
            return k, round(100 * float(((a @ [.3, .59, .11]) < 95).mean()))
        except Exception: time.sleep(1.5 * (i + 1))
    return k, -1
with ThreadPoolExecutor(4) as p: R = list(p.map(mira, E))
S = [[*e[:4], c] for e, (_, c) in zip(E, R) if c <= TOPE]
open(f'{D}/explanadas.json', 'w').write('[\n' + ',\n'.join(json.dumps(s, ensure_ascii=False, separators=(',', ':')) for s in S) + '\n]')
json.dump({k: c for k, c in R if c >= 0}, open(f'{D}/arbolado.json', 'w'), separators=(',', ':'))
# Los arbolados quedan marcados también en los mapas de zonas (valor 3), para avisar a quien los elija a mano.
Z = {}; L = 8000
for (x, y, m, *_), (_, c) in zip(E, R):
    if c <= TOPE: continue
    for i in range((x - m) // L, (x + m) // L + 1):
        for j in range((y - m) // L, (y + m) // L + 1):
            f = f'{D}/zonas_{i}_{j}.png'
            if f not in Z: Z[f] = np.array(Image.open(f).convert('L')) if os.path.exists(f) else None
            if Z[f] is None: continue
            a, b = max(0, (x - m - i * L) // 10), max(0, ((j + 1) * L - y - m) // 10); q = Z[f][b:max(0, ((j + 1) * L - y + m) // 10 + 1), a:max(0, (x + m - i * L) // 10 + 1)]; q[q <= 50] = 150
for f, a in Z.items():
    if a is not None: Image.fromarray(a).save(f, optimize=True)
print('mirados', len(E), 'sin foto', sum(c < 0 for _, c in R), 'descartados por árboles', len(E) - len(S), 'quedan', len(S), 'grandes', sum(s[2] >= 130 for s in S), round(time.time() - t0), 's')
