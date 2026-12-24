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
# Firma de la campaña: ISA en un solo trazo subrayado, como el resto de palabras.
ISA = '<svg viewBox="-10 -10 244 165" aria-hidden="true"><path d="M0 0V145H81V100M112 0H50V50H112V100H50M81 145H162V0H224V100M162 50H224"/></svg>'
cambia('entre cuatro completan la frase.</p></div>', 'entre cuatro completan la frase.</p><p class="isa">' + ISA + '<span>Powered by: <b>Isa inspiration</b></span></p></div>')
cambia('.cr{background', '.cr .isa{display:flex;align-items:center;gap:12px;margin-top:20px;font-size:17px}.isa svg{height:38px;flex:none;fill:none;stroke:var(--linea);stroke-width:15;stroke-linecap:round;stroke-linejoin:round}.cr{background')
os.makedirs(d + 'cris', exist_ok=True); open(d + 'cris/index.html', 'w', encoding='utf-8').write(s)
