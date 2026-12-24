"""Genera web/cris/index.html, la página propia de la campaña de CRIS, a partir de web/index.html."""
import os, re
d = os.path.dirname(os.path.abspath(__file__)) + '/../web/'; s = open(d + 'index.html', encoding='utf-8').read()
def cambia(a, b, n=1):
    global s
    assert a in s, a[:60]
    s = s.replace(a, b, n)
cambia('<html lang="es">', '<html lang="es" data-campana="cris">')
cambia('<meta charset="utf-8"><title>Run Your Words</title>', '<meta charset="utf-8"><base href="../"><title>Corre por CRIS</title>')
logo = re.search(r'<header>.*?(<svg.*?</svg>).*?</header>', s, re.S)
s = s.replace(logo.group(0), '<header><a class="logo" href="cris/">' + logo.group(1) + '<b>Corre por CRIS</b></a><span class="por">Prototipo de <a href="./">Run Your Words</a></span></header>', 1)
s = re.sub(r'<meta name="claude:search" content="[^"]*">', '<meta name="description" content="Elige una palabra, haz un donativo y corre tu parte de la frase. Prototipo.">', s, count=1)
cambia('ni recauda dinero.', 'ni recauda dinero: todavía no hay pagos.')
os.makedirs(d + 'cris', exist_ok=True); open(d + 'cris/index.html', 'w', encoding='utf-8').write(s)
