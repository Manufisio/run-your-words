"""Busca espacios abiertos donde se pueda escribir andando sin cruzar calles, edificios, agua ni vallas.

Uso: python explanadas.py ciudad.osm.pbf web/datos/ciudad 25830
Salida: explanadas.json, lista de [x, y, medio lado del cuadrado libre en metros, nombre].
También zonas_i_j.png, un mapa de 8 km con casillas de 10 m que dice qué se sabe de cada sitio:
  0 = sin datos, 1 = abierto al público, 2 = bloqueado, 3 = arbolado, 4 = calle o carretera (el gris es el número por 50).
OpenStreetMap no marca todos los árboles, desniveles ni cierres: la web pide mirar la foto aérea antes de ir.
"""
import sys, os, json, time, numpy as np, cv2, osmium
from pyproj import Transformer
from shapely import from_wkb, STRtree, Point, transform
CEL = 10; MIN = 45
SI = {'leisure': {'park', 'common', 'recreation_ground', 'fairground'}, 'landuse': {'grass', 'village_green', 'recreation_ground', 'fairground'}, 'natural': {'beach', 'sand', 'grassland'}, 'place': {'square'}}
NO = {'natural': {'water', 'wood', 'scrub', 'wetland', 'cliff', 'bare_rock', 'shrubbery'}, 'landuse': {'forest', 'cemetery', 'construction', 'military', 'railway', 'farmland', 'farmyard', 'orchard', 'vineyard', 'industrial', 'reservoir', 'basin', 'quarry', 'landfill', 'allotments', 'plant_nursery', 'flowerbed'},
      'leisure': {'pitch', 'playground', 'swimming_pool', 'golf_course', 'sports_centre', 'stadium', 'garden', 'dog_park', 'track', 'water_park', 'fitness_station', 'horse_riding', 'nature_reserve_core'}, 'amenity': {'parking', 'school', 'kindergarten', 'hospital', 'prison', 'grave_yard', 'fountain'}}
ARBOL = {'natural': {'wood', 'scrub', 'shrubbery'}, 'landuse': {'forest'}}; LADO = 8000
CALLES = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service', 'living_street', 'busway', 'raceway', 'construction', 'road'}
CERRADO = {'private', 'no', 'customers', 'permit', 'military'}
CLAVES = ('leisure', 'landuse', 'natural', 'place', 'building', 'amenity', 'highway', 'railway', 'waterway', 'barrier', 'aeroway', 'water')
def main():
    pbf, out = sys.argv[1:3]; t0 = time.time(); tr = Transformer.from_crs(4326, int(sys.argv[3]), always_xy=True); wkb = osmium.geom.WKBFactory(); si, no, li, nom, arb = [], [], [], [], []
    for o in osmium.FileProcessor(pbf).with_areas(osmium.filter.KeyFilter(*CLAVES)).with_filter(osmium.filter.KeyFilter(*CLAVES)):
        if o.is_node() or o.is_relation(): continue
        t = o.tags
        try:
            if o.is_area():
                cierre = t.get('access') in CERRADO
                ab = not cierre and any(t.get(k) in v for k, v in SI.items()); ce = cierre or 'building' in t or 'aeroway' in t or 'water' in t or any(t.get(k) in v for k, v in NO.items())
                if not ab and not ce: continue
                (no if ce else si).append(wkb.create_multipolygon(o)); duro = cierre or 'building' in t or 'aeroway' in t or 'water' in t or any(t.get(k) in v - ARBOL.get(k, set()) for k, v in NO.items())
                if ce: arb.append(not duro)
                playa = t.get('natural') == 'beach'; n = t.get('name') or ('Playa' if playa else '')
                if ab and not ce and n and (playa or t.get('place') == 'square' or t.get('leisure') in ('park', 'common', 'recreation_ground', 'fairground')): nom.append((n, len(si) - 1))
            elif o.is_way():
                h = (t.get('highway') or '').replace('_link', '')
                if h in CALLES or (h in ('cycleway',) and t.get('foot') == 'no'): g = 3 if h in ('motorway', 'trunk', 'primary', 'secondary') else 2; c = 2 if h in ('motorway', 'trunk') else 4
                elif t.get('railway') not in (None, 'abandoned', 'razed', 'disused') and t.get('tunnel') != 'yes': g, c = 3, 2
                elif t.get('waterway') in ('river', 'stream', 'canal', 'ditch', 'drain') and t.get('tunnel') is None: g, c = 2, 2
                elif t.get('barrier') in ('fence', 'wall', 'hedge', 'retaining_wall', 'guard_rail', 'ditch', 'city_wall') or t.get('natural') == 'cliff': g, c = 1, 2
                else: continue
                if t.get('tunnel') == 'yes': continue
                li.append((wkb.create_linestring(o), g, c))
        except (RuntimeError, osmium.InvalidLocationError): continue
    print('abiertos', len(si), 'cerrados', len(no), 'líneas', len(li), round(time.time() - t0), 's', flush=True)
    p = lambda a: np.column_stack(tr.transform(a[:, 0], a[:, 1])); S = [transform(from_wkb(g), p) for g in si]
    b = np.array([g.bounds for g in S]); x0, y0 = b[:, :2].min(0) - 100; x1, y1 = b[:, 2:].max(0) + 100; W, H = int((x1 - x0) / CEL) + 1, int((y1 - y0) / CEL) + 1; print('rejilla', W, H, flush=True)
    im = np.zeros((H, W), np.uint8); px = lambda c: np.rint((np.asarray(c)[:, :2] - [x0, y0]) / CEL).astype(np.int32)
    def pinta(g, v):
        for q in getattr(g, 'geoms', [g]):
            if v: # con huecos
                a, c, d, e = q.bounds; ox, oy = int((a - x0) / CEL), int((c - y0) / CEL); w, h = int((d - a) / CEL) + 3, int((e - c) / CEL) + 3; ox, oy = max(ox, 0), max(oy, 0); m = np.zeros((min(h, H - oy), min(w, W - ox)), np.uint8); cv2.fillPoly(m, [px(r.coords) - [ox, oy] for r in (q.exterior, *q.interiors)], 1); im[oy:oy + m.shape[0], ox:ox + m.shape[1]] |= m
            else: cv2.fillPoly(im, [px(r.coords) for r in (q.exterior, *q.interiors)], 0)
    zo = np.zeros((H, W), np.uint8)
    def zona(g, v):
        for q in getattr(g, 'geoms', [g]): cv2.fillPoly(zo, [px(r.coords) for r in (q.exterior, *q.interiors)], v)
    for g in S: pinta(g, 1); zona(g, 1)
    N0 = [transform(from_wkb(g), p) for g in no]
    for g in N0: pinta(g, 0)
    for v in (3, 2):
        for g, a in zip(N0, arb):
            if a == (v == 3): zona(g, v)
    L0 = [(px(transform(from_wkb(g), p).coords), a, c) for g, a, c in li]
    for q, a, c in L0: cv2.polylines(im, [q], False, 0, a)
    for v in (4, 2):
        for q, a, c in L0:
            if c == v: cv2.polylines(zo, [q], False, v, 1)
    n = LADO // CEL; hay = 0
    for i in range(int(x0 // LADO), int(x1 // LADO) + 1):
        for j in range(int(y0 // LADO), int(y1 // LADO) + 1):
            if not os.path.exists(f'{out}/{i}_{j}.json'): continue
            # la fila 0 es el norte, como en cualquier imagen
            cx = np.rint((i * LADO + (np.arange(n) + .5) * CEL - x0) / CEL).astype(int); fy = np.rint(((j + 1) * LADO - (np.arange(n) + .5) * CEL - y0) / CEL).astype(int); m = np.zeros((n, n), np.uint8)
            a, b = (cx >= 0) & (cx < W), (fy >= 0) & (fy < H); m[np.ix_(b, a)] = zo[np.ix_(fy[b], cx[a])]; cv2.imwrite(f'{out}/zonas_{i}_{j}.png', m * 50, [cv2.IMWRITE_PNG_COMPRESSION, 9]); hay += 1
    print('mapas de zonas', hay, {v: round(float((zo == v).mean()), 3) for v in range(5)}, flush=True)
    d = cv2.distanceTransform(im, cv2.DIST_C, 3); K = 8; h, w = H // K * K, W // K * K; B = d[:h, :w].reshape(h // K, K, w // K, K).transpose(0, 2, 1, 3).reshape(h // K, w // K, K * K); mx = B.max(-1); ar = B.argmax(-1); fi, co = np.nonzero(mx * CEL >= MIN); orden = np.argsort(-mx[fi, co]); print('huecos', len(orden), flush=True)
    el, cel = [], {}
    for k in orden:
        f, c = fi[k], co[k]; r = float(mx[f, c] * CEL) - CEL / 2; a = ar[f, c]; x = x0 + (c * K + a % K) * CEL; y = y0 + (f * K + a // K) * CEL; gx, gy = int(x // 500), int(y // 500); al = int(r // 500) + 2
        if any(max(abs(x - q[0]), abs(y - q[1])) < .8 * q[2] for i in range(-al, al + 1) for j in range(-al, al + 1) for q in cel.get((gx + i, gy + j), ())): continue
        q = (x, y, r); el.append(q)
        # los grandes tapan una zona mayor que su casilla
        n = int(.8 * r // 500) + 1
        for i in range(-n, n + 1):
            for j in range(-n, n + 1): cel.setdefault((gx + i, gy + j), []).append(q) if n > 1 else None
        if n <= 1: cel.setdefault((gx, gy), []).append(q)
    N = [S[i] for _, i in nom]; ar2 = STRtree(N) if N else None; sal = []
    for x, y, r in el:
        z = ar2.query(Point(x, y), predicate='within') if ar2 else []; n = nom[min(z, key=lambda i: N[i].area)][0] if len(z) else ''; sal.append([round(x), round(y), round(r), n])
    sal.sort(key=lambda s: (s[0], s[1])); open(f'{out}/explanadas.json', 'w').write('[\n' + ',\n'.join(json.dumps(s, ensure_ascii=False, separators=(',', ':')) for s in sal) + '\n]')
    print('explanadas', len(sal), 'de más de 130 m de medio lado:', sum(s[2] >= 130 for s in sal), round(time.time() - t0), 's')
    for s in sorted(sal, key=lambda s: -s[2])[:25]: print(s)
main()
