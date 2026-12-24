// Una ficha por ciudad. Para añadir otra se copia una ficha, se cambian los datos y se pone "publicada": true, después de probarla.
//   epsg      coordenadas en metros: 326 + huso UTM en el hemisferio norte, 327 + huso en el sur (España peninsular, 25830)
//   extracto  mapa de OpenStreetMap que la contiene (download.geofabrik.de)
//   caja      oeste, sur, este, norte en grados; "recorta" usa la caja para quedarse solo con esa parte del extracto
//   foto      foto aérea oficial y gratuita, si la hay. "arboles": true solo si se ha comprobado que distingue bien los bosques
// Lo que hay entre las dos marcas es JSON: lo leen también las herramientas de Python.
(function (raiz) {
  const LISTA = /*json*/[
    {
      "id": "madrid", "nombre": "Comunidad de Madrid", "publicada": true, "epsg": 25830,
      "extracto": "europe/spain/madrid", "caja": [-4.6, 39.87, -3.04, 41.18],
      "inicio": { "n": "Barrio de Salamanca", "lon": -3.681043, "lat": 40.426962 }, "ejemplos": true,
      "foto": { "tipo": "wms", "url": "https://www.ign.es/wms-inspire/pnoa-ma", "capa": "OI.OrthoimageCoverage", "autor": "PNOA © Instituto Geográfico Nacional", "arboles": true }
    },
    {
      "id": "barcelona", "nombre": "Barcelona", "publicada": false, "epsg": 25831,
      "extracto": "europe/spain/cataluna", "caja": [1.9, 41.25, 2.35, 41.58], "recorta": true,
      "inicio": { "n": "Eixample", "lon": 2.162, "lat": 41.3925 },
      "foto": { "tipo": "wms", "url": "https://www.ign.es/wms-inspire/pnoa-ma", "capa": "OI.OrthoimageCoverage", "autor": "PNOA © Instituto Geográfico Nacional", "arboles": true }
    },
    {
      "id": "valencia", "nombre": "Valencia", "publicada": false, "epsg": 25830,
      "extracto": "europe/spain/valencia", "caja": [-0.6, 39.28, -0.25, 39.66], "recorta": true,
      "inicio": { "n": "Ruzafa", "lon": -0.372, "lat": 39.4625 },
      "foto": { "tipo": "wms", "url": "https://www.ign.es/wms-inspire/pnoa-ma", "capa": "OI.OrthoimageCoverage", "autor": "PNOA © Instituto Geográfico Nacional", "arboles": true }
    },
    {
      "id": "malaga", "nombre": "Málaga", "publicada": false, "epsg": 25830,
      "extracto": "europe/spain/andalucia", "caja": [-4.7, 36.55, -4.25, 36.82], "recorta": true,
      "inicio": { "n": "Centro de Málaga", "lon": -4.4214, "lat": 36.7196 },
      "foto": { "tipo": "wms", "url": "https://www.ign.es/wms-inspire/pnoa-ma", "capa": "OI.OrthoimageCoverage", "autor": "PNOA © Instituto Geográfico Nacional", "arboles": true }
    },
    {
      "id": "bilbao", "nombre": "Bilbao", "publicada": false, "epsg": 25830,
      "extracto": "europe/spain/pais-vasco", "caja": [-3.12, 43.17, -2.8, 43.42], "recorta": true,
      "inicio": { "n": "Indautxu", "lon": -2.9405, "lat": 43.2615 },
      "foto": { "tipo": "wms", "url": "https://www.ign.es/wms-inspire/pnoa-ma", "capa": "OI.OrthoimageCoverage", "autor": "PNOA © Instituto Geográfico Nacional", "arboles": true }
    },
    {
      "id": "nueva-york", "nombre": "Nueva York", "publicada": false, "epsg": 32618,
      "extracto": "north-america/us/new-york", "caja": [-74.05, 40.56, -73.72, 40.92], "recorta": true,
      "inicio": { "n": "Midtown Manhattan", "lon": -73.984, "lat": 40.7549 },
      "foto": { "tipo": "arcgis", "url": "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export", "autor": "Foto: USGS The National Map", "arboles": false }
    },
    {
      "id": "paris", "nombre": "París", "publicada": false, "epsg": 32631,
      "extracto": "europe/france/ile-de-france", "caja": [2.2, 48.79, 2.5, 48.93], "recorta": true,
      "inicio": { "n": "Le Marais", "lon": 2.3622, "lat": 48.8576 },
      "foto": { "tipo": "wms", "url": "https://data.geopf.fr/wms-r", "capa": "HR.ORTHOIMAGERY.ORTHOPHOTOS", "autor": "Foto: © IGN Francia", "arboles": false }
    },
    {
      "id": "roma", "nombre": "Roma", "publicada": false, "epsg": 32633,
      "extracto": "europe/italy/centro", "caja": [12.36, 41.78, 12.65, 42.0], "recorta": true,
      "inicio": { "n": "Prati", "lon": 12.4633, "lat": 41.9075 }, "foto": null
    }
  ]/*fin*/;
  const de = id => LISTA.find(c => c.id === id);
  // Ciudad ya publicada que contiene un punto, o nada.
  const en = (lon, lat) => LISTA.find(c => c.publicada && lon > c.caja[0] && lon < c.caja[2] && lat > c.caja[1] && lat < c.caja[3]);
  const foto = (c, x0, y0, x1, y1, w, h) => !c.foto ? '' : c.foto.tipo === 'arcgis' ? `${c.foto.url}?bbox=${x0},${y0},${x1},${y1}&bboxSR=${c.epsg}&imageSR=${c.epsg}&size=${w},${h}&format=jpg&f=image`
    : `${c.foto.url}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${c.foto.capa}&STYLES=&CRS=EPSG:${c.epsg}&BBOX=${x0},${y0},${x1},${y1}&WIDTH=${w}&HEIGHT=${h}&FORMAT=image/jpeg`;
  const M = { LISTA, de, en, foto };
  if (typeof module !== 'undefined') module.exports = M; else raiz.Ciudades = M;
})(typeof self !== 'undefined' ? self : this);
