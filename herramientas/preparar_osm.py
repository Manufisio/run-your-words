"""Convierte un extracto de OpenStreetMap (.osm.pbf) en la red a pie que usa la web.

Uso: python preparar_osm.py ciudad.osm.pbf web/datos/ciudad --epsg 25830 [--unir]

Solo entra lo que se puede hacer andando según las etiquetas de OpenStreetMap:
  0 = calle, plaza o vía urbana
  1 = carretera sin datos de acera (la web la evita y avisa si la usa)
  2 = senda, camino, paseo o escalera
Queda fuera: autopistas, autovías, pasos prohibidos o privados, carriles bici sin
paso peatonal, senderos de montaña difíciles y carreteras rápidas sin acera.
"""
import sys, json, os, math, collections, time
import osmium, numpy as np
from pyproj import Transformer
from shapely import STRtree, Point, LineString, points, line_locate_point, line_interpolate_point

S = 8000
SI = {'yes', 'designated', 'permissive', 'public', 'official'}
NO = {'no', 'private', 'customers', 'military', 'permit', 'residents', 'employees', 'delivery', 'agricultural', 'forestry'}
ACERA = {'both', 'left', 'right', 'yes', 'separate'}
FUERA = {'motorway', 'motorway_link', 'construction', 'proposed', 'raceway', 'bus_guideway', 'busway', 'corridor', 'elevator',
         'platform', 'rest_area', 'services', 'abandoned', 'razed', 'escape', 'via_ferrata', 'no', 'disused', 'planned'}

def clase(t):
    """None = no se puede andar. 'aux' = acera o paso dibujado aparte."""
    h = t.get('highway'); foot = t.get('foot')
    if not h or h in FUERA or t.get('indoor') == 'yes' or 'conveying' in t: return None
    if foot in ('no', 'private') or (t.get('access') in NO and foot not in SI): return None
    aceras = {t.get(k) for k in ('sidewalk', 'sidewalk:both', 'sidewalk:left', 'sidewalk:right')} - {None}
    con = bool(aceras & ACERA) or foot in SI; sin = bool(aceras) and not con
    if t.get('footway') in ('sidewalk', 'crossing', 'traffic_island', 'access_aisle', 'link'): return 'aux'
    if h in ('trunk', 'trunk_link'): return 0 if con else None
    if h == 'cycleway': return 2 if con else None
    if h in ('footway', 'pedestrian', 'living_street', 'residential', 'road'): return 2 if h == 'footway' else 0
    if h in ('path', 'track', 'bridleway', 'steps'):
        if t.get('sac_scale') not in (None, 'hiking', 'strolling', 'mountain_hiking') or t.get('trail_visibility') in ('no', 'horrible', 'bad'): return None
        return 2
    if h == 'service':
        return None if t.get('service') in ('driveway', 'parking_aisle', 'drive-through', 'emergency_access', 'bus', 'slipway') else 2
    if h.split('_')[0] in ('primary', 'secondary', 'tertiary', 'unclassified'):
        try: v = t.get('maxspeed', '0').split(); v = int(v[0]) * (1.6 if 'mph' in v[1:] else 1)
        except (ValueError, IndexError): v = 0
        if con: return 0
        if v >= 70 or (sin and v >= 60): return None
        if sin: return 1
        return 0 if (0 < v <= 50 or t.get('lit') == 'yes') else 1
    return None

LUGARES = {'city': 0, 'town': 1, 'suburb': 2, 'village': 2, 'quarter': 3, 'neighbourhood': 3, 'borough': 2}

def main():
    pbf, out = sys.argv[1:3]; unir = '--unir' in sys.argv; t0 = time.time(); os.makedirs(out, exist_ok=True)
    tr = Transformer.from_crs(4326, int(sys.argv[sys.argv.index('--epsg') + 1]), always_xy=True)
    ways, aux, sitios = [], set(), []
    fp = osmium.FileProcessor(pbf).with_locations().with_filter(osmium.filter.KeyFilter('highway', 'place'))
    for o in fp:
        if o.is_node():
            t = o.tags
            if t.get('place') in LUGARES and t.get('name'): sitios.append((t.get('name:es') or t['name'], LUGARES[t['place']], o.location.lon, o.location.lat))
        elif o.is_way():
            t = dict(o.tags); c = clase(t)
            if c is None: continue
            ns = [(n.ref, n.location.lon, n.location.lat) for n in o.nodes if n.location.valid()]
            if len(ns) < 2: continue
            if c == 'aux': aux.update(n[0] for n in ns); continue
            ways.append((c, t.get('name') or t.get('ref') or '', ns))
    print('vías a pie', len(ways), 'lugares', len(sitios), round(time.time() - t0), 's', flush=True)

    lon = np.fromiter((n[1] for w in ways for n in w[2]), float); lat = np.fromiter((n[2] for w in ways for n in w[2]), float)
    X, Y = tr.transform(lon, lat); X = np.rint(X).astype(int); Y = np.rint(Y).astype(int); k = 0; filas = []; toca = set(); enl = collections.Counter(); 
    for c, n, ns in ways:
        q = []
        for r, _, _ in ns:
            p = (int(X[k]), int(Y[k])); k += 1
            if not q or q[-1] != p: q.append(p)
            if r in aux: toca.add(p)
        if len(q) > 1: filas.append([c, n, q])
    del ways
    cnt = collections.Counter(v for r in filas for v in set(r[2]))
    # Las aceras dibujadas aparte se quitan. Lo que solo colgaba de ellas se une a la calle de al lado.
    cab = [v for v in {e for r in filas for e in (r[2][0], r[2][-1])} if cnt[v] == 1 and v in toca]
    cal = [i for i, r in enumerate(filas) if r[0] < 2]; union = 0
    if cab and cal:
        ls = [LineString(filas[i][2]) for i in cal]; tree = STRtree(ls); pts = points(np.array(cab, float))
        a, b = tree.query_nearest(pts, max_distance=30, all_matches=False)
        for pi, li in zip(a, b):
            l = ls[li]; z = line_interpolate_point(l, line_locate_point(l, pts[pi])); v = (round(z.x), round(z.y)); q = filas[cal[li]][2]
            if v not in q:
                m = min(range(len(q) - 1), key=lambda i: LineString(q[i:i + 2]).distance(z)); q.insert(m + 1, v)
            if v != cab[pi]: filas.append([2, '', [cab[pi], v]]); union += 1
    cnt = collections.Counter(v for r in filas for v in set(r[2])); ar = []; vis = set()
    for c, n, q in filas:
        s = 0
        for i in range(1, len(q)):
            if i == len(q) - 1 or cnt[q[i]] > 1:
                g = q[s:i + 1]; s = i
                if g[0] == g[-1]:
                    if len(g) < 4: continue
                    m = len(g) // 2; partes = [g[:m + 1], g[m:]]
                else: partes = [g]
                for g in partes:
                    if len(g) > 2: g = [(round(x), round(y)) for x, y in LineString(g).simplify(1.2).coords]
                    cl = (min(g[0], g[-1]), max(g[0], g[-1]), g[len(g) // 2] if len(g) > 2 else 0)
                    if cl in vis or g[0] == g[-1]: continue
                    vis.add(cl); ar.append((c, n, g))
    par = {}
    def raiz(a):
        while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
        return a
    for _, _, q in ar: par[raiz(q[0])] = raiz(q[-1])
    cc = collections.Counter(raiz(q[0]) for _, _, q in ar); ar = [e for e in ar if cc[raiz(e[2][0])] >= 300]
    print('tramos', len(ar), 'uniones', union, round(time.time() - t0), 's', flush=True)

    cel = collections.defaultdict(list); nom = collections.defaultdict(list)
    for c, n, q in ar:
        m = q[len(q) // 2]; cel[m[0] // S, m[1] // S].append((c, n, q))
        if n and c == 0: nom[n].append(m)
    tot = 0
    for (i, j), es in cel.items():
        f = f'{out}/{i}_{j}.json'
        if unir and os.path.exists(f):
            d = json.load(open(f)); ya = {tuple(r[2:4]) + (sum(r[4::2]), sum(r[5::2])) for r in d['e']}
            for r in d['e']:
                x, y = r[2] + i * S, r[3] + j * S; q = [(x, y)]
                for a, b in zip(r[4::2], r[5::2]): x += a; y += b; q.append((x, y))
                es.append((r[0], d['n'][r[1]], q))
            lim = {}
            for e in es: lim[min(e[2][0], e[2][-1]), max(e[2][0], e[2][-1]), len(e[2])] = e
            es = list(lim.values())
        nm = sorted({e[1] for e in es}); ix = {n: k for k, n in enumerate(nm)}; L = []
        for c, n, q in es:
            r = [c, ix[n], q[0][0] - i * S, q[0][1] - j * S]
            for a, b in zip(q, q[1:]): r += [b[0] - a[0], b[1] - a[1]]
            L.append(json.dumps(r, separators=(',', ':')))
        s = '{"n":' + json.dumps(nm, ensure_ascii=False, separators=(',', ':')) + ',"e":[\n' + ',\n'.join(L) + '\n]}'
        open(f, 'w').write(s); tot += len(s)
    json.dump(sorted(f[:-5] for f in os.listdir(out) if f[0] in '-0123456789'), open(f'{out}/indice.json', 'w'))
    lx, ly = tr.transform([s[2] for s in sitios], [s[3] for s in sitios]) if sitios else ([], [])
    lug = [[s[0], s[1], round(x), round(y)] for s, x, y in zip(sitios, lx, ly) if (round(x) // S, round(y) // S) in cel]
    g = f'{out}/lugares.json'
    if unir and os.path.exists(g): lug = [list(t) for t in {tuple(l) for l in lug + json.load(open(g))}]
    lug.sort(key=lambda l: (l[1], l[0])); open(g, 'w').write('[\n' + ',\n'.join(json.dumps(l, ensure_ascii=False, separators=(',', ':')) for l in lug) + '\n]')
    if not unir:
        idx = []
        for n, ps in nom.items():
            gr = []
            for p in ps:
                if all(math.dist(p, q) > 1500 for q in gr): gr.append(p)
            idx += [[n, *p] for p in gr]
        idx.sort(); open(f'{out}/calles.json', 'w').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in idx) + '\n]')
    print('cuadros', len(cel), round(tot / 1e6, 1), 'MB', round(time.time() - t0), 's')

if __name__ == '__main__': main()
