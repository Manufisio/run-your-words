# Run Your Words (prototipo)

Web que convierte una palabra en un recorrido que se puede hacer a pie y lo entrega en GPX para el reloj.
Páginas: tu mensaje y empresas (`#empresas`) en la portada, y la campaña de CRIS en `cris/`, donde el mapa se desbloquea al donar.
Los pagos están en `servidor/`, preparados pero sin conectar: por ahora la página de CRIS es una demostración.

## Cómo funciona

- `web/`: la página. Todo se calcula en el dispositivo de quien la usa. Sin servidor, claves ni servicios de pago.
- `web/motor.js`: busca en el mapa calles que formen letras. Cada letra cuelga de una línea de subrayado, así quedan sueltas y todo es un solo trazo.
- Frases: en espacio abierto se reparten en líneas y se corren en zigzag, de un solo trazo. `herramientas/explanadas.py` busca los parques y explanadas donde caben.
- `web/lector.json`: red pequeña que puntúa si cada letra se lee. Se entrena con `herramientas/entrenar_lector.py`.
- `marca/`: logo RYW.
- `herramientas/preparar_osm.py`: descarta de OpenStreetMap lo que no se puede andar y prepara la red en cuadros de 8 km.
- `.github/workflows/publicar.yml`: con cada cambio en `main`, descarga el mapa, prepara los datos y publica la web en la rama `gh-pages`.
  También se puede lanzar a mano desde la pestaña Actions para actualizar el mapa.

## Qué se considera transitable a pie

Entra: calles, plazas, aceras, paseos, sendas, caminos y escaleras.
Queda fuera: autopistas, autovías, pasos prohibidos (`foot=no`) o privados, carriles bici sin paso peatonal, senderos difíciles
y carreteras rápidas sin acera. Las carreteras sin datos de acera se evitan y, si se usan, la web avisa.
El mapa lo mantienen voluntarios: reduce mucho el riesgo, pero no lo garantiza. Hay que revisar el recorrido antes de salir.

## Pendiente antes de lanzarla

- Autorización de la Fundación CRIS para usar su nombre. La página es un prototipo y pide a los buscadores que no la indexen.
- Probar los GPX en relojes reales.
- Ampliar a otras zonas. Canarias necesita otro huso (UTM 28N).
- Pagos de empresas y alojamiento: GitHub Pages no admite tiendas ni webs con fin comercial.

Datos: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
Foto aérea: PNOA, Instituto Geográfico Nacional.
