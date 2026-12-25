"""Prepara los datos de cada ciudad de web/ciudades.js y los deja en web/datos/<ciudad>/.
Si la web publicada ya tiene esa ciudad hecha con las mismas reglas y hace menos de 30 días, la copia y no repite nada.
Uso: python preparar_ciudades.py [carpeta de la web publicada] [ciudad,ciudad]   Sin ciudades, todas las publicadas."""
import sys, os, re, json, time, shutil, hashlib, subprocess as sp
A = os.path.dirname(os.path.abspath(__file__)); WEB = A + '/../web'; previa = sys.argv[1] if len(sys.argv) > 1 else ''; una = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else []
L = json.loads(re.search(r'/\*json\*/(.*?)/\*fin\*/', open(WEB + '/ciudades.js', encoding='utf-8').read(), re.S).group(1))
T = [c for c in L if (c['id'] in una if una else c['publicada'])]; assert T, 'ciudad desconocida'
reglas = b''.join(open(f'{A}/{f}', 'rb').read() for f in ('preparar_osm.py', 'explanadas.py', 'arbolado.py', 'pendiente.py'))
def corre(*a): print('+', *a, flush=True); sp.run([str(x) for x in a], check=True)
for c in T:
    out = f"{WEB}/datos/{c['id']}"; antes = f"{previa}/datos/{c['id']}"; f = c.get('foto') or {}
    huella = hashlib.sha256(reglas + json.dumps([c['epsg'], c['extracto'], c['caja'], c.get('recorta'), f.get('url'), f.get('arboles')]).encode()).hexdigest()[:16]
    try: h = json.load(open(antes + '/hecho.json'))
    except (OSError, ValueError): h = {}
    if h.get('huella') == huella and time.time() - h['fecha'] < 30 * 86400 and not una: shutil.copytree(antes, out, dirs_exist_ok=True); print(c['id'], 'sin cambios, se reutiliza'); continue
    os.makedirs(out, exist_ok=True); pbf = c['id'] + '.osm.pbf'
    corre('curl', '-fsSL', '--retry', 3, '-o', 'extracto.osm.pbf', f"https://download.geofabrik.de/{c['extracto']}-latest.osm.pbf")
    if c.get('recorta'): corre('osmium', 'extract', '-O', '-s', 'smart', '-b', ','.join(map(str, c['caja'])), 'extracto.osm.pbf', '-o', pbf)
    else: os.replace('extracto.osm.pbf', pbf)
    corre(sys.executable, A + '/preparar_osm.py', pbf, out, '--epsg', c['epsg']); corre(sys.executable, A + '/explanadas.py', pbf, out, c['epsg'])
    if f.get('arboles'):
        mem = next((m for m in (antes + '/arbolado.json', previa + '/datos/arbolado.json') if os.path.exists(m) and (c['id'] == 'madrid' or m.startswith(antes))), '')
        corre(sys.executable, A + '/arbolado.py', out, c['epsg'], f['url'], f['capa'], mem)
    if c['extracto'].startswith('europe/spain'):
        mem = antes + '/pendiente.json'; corre(sys.executable, A + '/pendiente.py', out, c['epsg'], mem)
    json.dump({'huella': huella, 'fecha': int(time.time())}, open(out + '/hecho.json', 'w'))
