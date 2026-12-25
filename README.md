# Run Your Words (prototipo)

Web que convierte una palabra en un recorrido que se puede hacer a pie y lo entrega en GPX para el reloj.
Páginas: tu mensaje y empresas (`#empresas`) en la portada, y la campaña de CRIS en `cris/`, donde el mapa se desbloquea al donar.
Los pagos están en `servidor/`, preparados pero sin conectar: por ahora la página de CRIS es una demostración.

## Cómo funciona

- `web/`: la página. Todo se calcula en el dispositivo de quien la usa. Sin servidor, claves ni servicios de pago.
- `web/motor.js`: busca en el mapa calles que formen letras. Cada letra cuelga de una línea de subrayado, así quedan sueltas y todo es un solo trazo.
- Frases: en espacio abierto se reparten en líneas y se corren en zigzag, de un solo trazo. `herramientas/explanadas.py` busca los parques y explanadas donde caben.
- Legibilidad: `defecto` compara cada letra dibujada con la ideal y `confunde` descarta las que parecen otra. Lo que no pasa el listón (`claridad`) no se enseña y se ofrece un parque.
- `herramientas/pendiente.py`: quita los campos con cuestas o taludes, con el modelo de altitudes del IGN (MDT05, CC BY 4.0 scne.es). Solo España.
- `motor/trazo.c`: encaja la palabra en las calles. Corta las calles en tramos, busca cada letra por separado comprobando el camino real, junta letras vecinas en fila, las enlaza a pie y ordena el paso. Se compila a `web/trazo.wasm` con `herramientas/compila.sh`; `web/trazo.js` es el puente y `web/trabajador.js` reparte el cálculo en hilos.
- Barrios en diagonal (Eixample): `cuadricula` mide hacia dónde van las calles y el buscador prueba también esos ángulos. La web gira el mapa para que la palabra se lea recta.
- `web/guia.html` y `web/guia.js`: guía en el móvil. Avisa de cada giro, de los puntos donde hay que dar la vuelta y repetir camino, y de si te has pasado. `node herramientas/prueba_guia.mjs` lo comprueba.
- `marca/`: logo RYW.
- `herramientas/preparar_osm.py`: descarta de OpenStreetMap lo que no se puede andar y prepara la red en cuadros de 8 km.
- `.github/workflows/publicar.yml`: con cada cambio en `main`, descarga el mapa, prepara los datos y publica la web en la rama `gh-pages`.
  También se puede lanzar a mano desde la pestaña Actions para actualizar el mapa.

## Añadir una ciudad

1. Copiar una ficha en `web/ciudades.js` y cambiar sus datos, con `"publicada": false`.
2. En Actions, lanzar «Preparar mapa y publicar» con su nombre. Los datos quedan en la rama `pruebas`, sin tocar la web.
3. Probarla, y si va bien poner `"publicada": true`. La web añade sola el selector de ciudad.

Las ciudades ya hechas no se repiten en cada publicación: solo si cambian las reglas o pasan 30 días.
El mapa de calles y parques es OpenStreetMap en todo el mundo. La foto aérea cambia por país, y el filtro de árboles solo está comprobado en España.

## Qué se considera transitable a pie

Entra: calles, plazas, aceras, paseos, sendas, caminos y escaleras.
Queda fuera: autopistas, autovías, pasos prohibidos (`foot=no`) o privados, carriles bici sin paso peatonal, senderos difíciles
y carreteras rápidas sin acera. Las carreteras sin datos de acera se evitan y, si se usan, la web avisa.
El mapa lo mantienen voluntarios: reduce mucho el riesgo, pero no lo garantiza. Hay que revisar el recorrido antes de salir.

## Seguridad

- `herramientas/publica.mjs` genera `salida/`, que es lo que se publica: código compactado, sin comentarios y fuera de las páginas. Una política de contenido impide ejecutar cualquier código ajeno.
- La web no usa cookies ni servicios de seguimiento, y las tipografías se sirven desde aquí. La foto aérea se pide al servicio cartográfico de cada país.
- `servidor/`: tope de 20 peticiones por minuto y persona, tope de tamaño real, importe mínimo y moneda comprobados al cobrar, firma de Stripe obligatoria. `node servidor/prueba.mjs` lo comprueba en cada publicación.
- Las claves solo se guardan con `wrangler secret put`. Nunca en el código, en GitHub ni en un chat.
- `web/_headers`: cabeceras de seguridad. GitHub Pages no las aplica, Cloudflare sí.
- Límite conocido: el recorrido de CRIS se calcula en el navegador, así que alguien con conocimientos técnicos puede sacarlo sin donar. Hay que pasarlo al servidor antes de cobrar.

## Pendiente antes de lanzarla

- Pasar el alojamiento a Cloudflare y hacer privado el repositorio, en ese orden.
- Aviso legal, privacidad y condiciones con los datos del titular.
- Autorización de la Fundación CRIS para usar su nombre. La página es un prototipo y pide a los buscadores que no la indexen.
- Probar los GPX en relojes reales.
- Barcelona, Valencia y Málaga: falta repartir las frases a lo largo para que quepan en las playas.
- Abrir más ciudades y traducir la web al idioma de cada una.
- Pagos de empresas y alojamiento: GitHub Pages no admite tiendas ni webs con fin comercial.

Datos: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
Foto aérea: PNOA, Instituto Geográfico Nacional.

## Licencia

Todos los derechos reservados (ver `LICENSE`).
