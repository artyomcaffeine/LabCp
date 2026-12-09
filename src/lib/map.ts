/* El mapa de la excursión, sobre MapLibre GL. Todo lo de MapLibre (carga, estilo, worker, marcadores, capas) vive
   aquí: quien lo usa (components/MapPanel.astro) solo habla de lugares, tu posición y encuadres.

     MapPanel.astro ──createMap()──▶ TourMap { basemap, flyTo, fit, zoom, showUser, hideUser }
                                        │
                                        ├──▶ maplibre-gl (se descarga al crear el mapa)
                                        └──▶ lib/basemap.ts: OpenFreeMap, o lago.json sin conexión */
import type { GeoJSONSource, Map as MapLibreMap, Marker } from 'maplibre-gl';
/* El worker de MapLibre, como archivo aparte (ver lib/map-worker.ts): Vite no lo detecta solo, y en la app
   (capacitor://) MapLibre no sabría dónde buscarlo. */
import workerUrl from './map-worker.ts?worker&url';
/* Su CSS, como archivo aparte: importado sin más, Astro lo pone en todas las páginas Markdown (70 kB que el
   navegador espera antes de pintar), tengan mapa o no. Así llega solo con el mapa (ver stylesheet()). */
import cssUrl from 'maplibre-gl/dist/maplibre-gl.css?url';
import { Basemap, loadBasemap } from './basemap';
import { circle, type Point } from './geo';

type MapLibre = typeof import('maplibre-gl');

/* Un lugar en el mapa, con su número en la leyenda (01, 02…). */
export interface MapPlace extends Point { number: string; name: string }

/* Los textos de los controles del mapa, en el idioma de la página. */
export interface MapText { zoomIn: string; zoomOut: string; credits: string; gestureTouch: string; gestureWheel: string; gestureMac: string }

export interface TourMap {
  /* De dónde salió el estilo: sin conexión, el mapa es el contorno simplificado. */
  readonly basemap: Basemap;
  flyTo(point: Point, zoom: number): void;
  /* Encuadra todos los puntos, sin acercarse más que maxZoom. */
  fit(points: Point[], maxZoom: number): void;
  zoom(): number;
  /* Tu posición: el punto y su círculo de precisión, de radio accuracyM metros. */
  showUser(point: Point, accuracyM: number): void;
  /* Quita el punto y su círculo: ya no se sabe dónde estás. */
  hideUser(): void;
}

/* Margen alrededor de lo encuadrado, en px, y el zoom máximo al abrir (todos los lugares a la vista). */
const PADDING = 60;
const START_MAX_ZOOM = 9.5;

/* Fuente y capa del círculo de precisión de tu posición. */
const ACCURACY = 'accuracy';

const PIN = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle class="ct-map-dot-ring" cx="11" cy="11" r="10"/><circle class="ct-map-dot" cx="11" cy="11" r="5"/></svg><span class="map-pin-label"></span>';
const USER_DOT = '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle class="ct-map-user-halo" cx="17" cy="17" r="16"/><circle class="ct-map-user" cx="17" cy="17" r="7"/></svg>';

/* El marcador se ancla por la izquierda: se corre medio ancho (22 / 2) para que el punto caiga sobre el lugar. */
const PIN_OFFSET: [number, number] = [-11, 0];

function element(className: string, html: string) {
  const el = document.createElement('div');
  el.className = className;
  el.innerHTML = html;

  return el;
}

/* El rectángulo que contiene todos los puntos. */
function bounds(maplibre: MapLibre, points: Point[]) {
  const [first] = points;
  const box = new maplibre.LngLatBounds([first.lon, first.lat], [first.lon, first.lat]);

  return points.reduce((b, p) => b.extend([p.lon, p.lat]), box);
}

/* El círculo de precisión de tu posición, encima del estilo (Liberty o el de respaldo), en el color del punto. */
function addAccuracy(map: MapLibreMap) {
  map.on('load', () => {
    map.addSource(ACCURACY, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    const red = getComputedStyle(document.documentElement).getPropertyValue('--map-user').trim();
    map.addLayer({ id: ACCURACY, type: 'fill', source: ACCURACY, paint: { 'fill-color': red, 'fill-opacity': 0.12, 'fill-outline-color': red } });
  });
}

/* Un marcador por lugar. Liberty ya escribe los nombres de los pueblos: el marcador lleva solo el número.
   Sin conexión, también el nombre. */
function addPins(maplibre: MapLibre, map: MapLibreMap, places: MapPlace[], basemap: Basemap) {
  for (const p of places) {
    const pin = element('map-pin', PIN);
    pin.querySelector('.map-pin-label')!.textContent = basemap === Basemap.Offline ? `${p.number} ${p.name}` : p.number;
    new maplibre.Marker({ element: pin, anchor: 'left', offset: PIN_OFFSET }).setLngLat([p.lon, p.lat]).addTo(map);
  }
}

/* Añade el CSS de MapLibre a la página y espera a que cargue. Ej.: <link rel="stylesheet" href="/_astro/maplibre-gl….css"> */
function stylesheet() {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: cssUrl });

  return new Promise<void>((resolve, reject) => {
    link.onload = () => resolve();
    link.onerror = () => reject(new Error(`No carga ${cssUrl}`));
    document.head.append(link);
  });
}

/* Descarga MapLibre y el estilo, y dibuja el mapa en `container` con todos los lugares a la vista.
   Lanza un error si el dispositivo no puede mostrarlo (p. ej. sin WebGL). */
export async function createMap(container: HTMLElement, places: MapPlace[], text: MapText): Promise<TourMap> {
  const [maplibre] = await Promise.all([import('maplibre-gl'), stylesheet()]);
  maplibre.setWorkerUrl(workerUrl);
  const { style, source: basemap } = await loadBasemap();

  container.textContent = '';
  const map = new maplibre.Map({
    container,
    style,
    bounds: bounds(maplibre, places),
    fitBoundsOptions: { padding: PADDING, maxZoom: START_MAX_ZOOM },
    attributionControl: { compact: true },
    cooperativeGestures: true,
    dragRotate: false,
    pitchWithRotate: false,
    locale: {
      'NavigationControl.ZoomIn': text.zoomIn, 'NavigationControl.ZoomOut': text.zoomOut,
      'AttributionControl.ToggleAttribution': text.credits,
      'CooperativeGesturesHandler.MobileHelpText': text.gestureTouch,
      'CooperativeGesturesHandler.WindowsHelpText': text.gestureWheel,
      'CooperativeGesturesHandler.MacHelpText': text.gestureMac,
    },
  });

  map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
  map.touchZoomRotate.disableRotation();
  addAccuracy(map);
  addPins(maplibre, map, places, basemap);

  /* Tu punto: se crea con la primera posición. */
  let user: Marker | null = null;

  return {
    basemap,
    flyTo: (point, zoom) => map.flyTo({ center: [point.lon, point.lat], zoom }),
    fit: (points, maxZoom) => map.fitBounds(bounds(maplibre, points), { padding: PADDING, maxZoom }),
    zoom: () => map.getZoom(),
    showUser(point, accuracyM) {
      user ??= new maplibre.Marker({ element: element('map-user', USER_DOT) }).setLngLat([point.lon, point.lat]).addTo(map);
      user.setLngLat([point.lon, point.lat]);
      (map.getSource(ACCURACY) as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: [circle(point, accuracyM)] });
    },
    hideUser() {
      user?.remove();
      user = null;
      (map.getSource(ACCURACY) as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: [] });
    },
  };
}
