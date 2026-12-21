/* Interactive maps (Leaflet). Created lazily when the map scrolls into view. */
import type * as Leaflet from 'leaflet';

interface Stop {
  name: string;
  lat: number;
  lng: number;
  note?: string;
}
interface MapPost {
  id: string;
  title: string;
  url: string;
  img: string;
  place: string;
  date: string;
  stops: Stop[];
}
interface Config {
  mode: 'route' | 'all';
  stops: Stop[];
  posts: MapPost[];
}

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas';
const TILES = {
  dark: { base: `${ESRI}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, labels: `${ESRI}/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}` },
  light: { base: `${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, labels: `${ESRI}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}` },
};
const ATTRIBUTION = 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const currentTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

/** points along the great circle between two coords, so long-haul hops draw as arcs */
function arc(a: [number, number], b: [number, number], steps = 48): [number, number][] {
  const rad = Math.PI / 180;
  const [lat1, lon1] = [a[0] * rad, a[1] * rad];
  const [lat2, lon2] = [b[0] * rad, b[1] * rad];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2));
  if (d < 0.05 || Math.abs(lon2 - lon1) > Math.PI) return [a, b];
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    pts.push([Math.atan2(z, Math.sqrt(x * x + y * y)) / rad, Math.atan2(y, x) / rad]);
  }
  return pts;
}
function path(stops: Stop[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    out.push(...arc([stops[i].lat, stops[i].lng], [stops[i + 1].lat, stops[i + 1].lng]));
  }
  return out;
}

async function init(el: HTMLElement) {
  if (el.dataset.ready) return;
  el.dataset.ready = '1';
  const config: Config = JSON.parse(el.dataset.config || '{}');
  const L: typeof Leaflet = (await import('leaflet')).default;

  // on touch screens a one-finger drag should scroll the page, not get trapped by the map
  const touch = window.matchMedia('(pointer: coarse)').matches;

  const map = L.map(el, {
    zoomControl: true,
    dragging: !touch,
    scrollWheelZoom: false,
    worldCopyJump: true,
    minZoom: 2,
    maxZoom: 16,
    zoomSnap: 0.25,
    attributionControl: true,
  });

  const tiles = L.layerGroup().addTo(map);
  const paintTiles = () => {
    tiles.clearLayers();
    const t = TILES[currentTheme()];
    tiles.addLayer(L.tileLayer(t.base, { attribution: ATTRIBUTION, maxZoom: 16 }));
    tiles.addLayer(L.tileLayer(t.labels, { maxZoom: 16, pane: 'shadowPane' }));
  };
  paintTiles();
  window.addEventListener('themechange', paintTiles);

  /* scroll-zoom only after the user clicks the map (avoids scroll-trapping) */
  const hint = el.parentElement?.querySelector('[data-map-hint]');
  if (touch && hint) hint.textContent = 'Tap the map to move it, pinch to zoom';
  map.on('click focus', () => {
    map.scrollWheelZoom.enable();
    if (touch) map.dragging.enable();
    hint?.classList.add('is-hidden');
  });
  map.on('mouseout', () => map.scrollWheelZoom.disable());

  const bounds = L.latLngBounds([]);
  const focusFns = new Map<string, () => void>();

  if (config.mode === 'route') {
    const stops = config.stops;
    const latlngs = path(stops);
    L.polyline(latlngs, { color: '#ff7a3d', weight: 3, opacity: 0.95, className: 'route-line' }).addTo(map);
    const markers: Leaflet.Marker[] = [];
    stops.forEach((s, i) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="map-pin" style="--pd:${i * 0.3}s">${i + 1}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      const m = L.marker([s.lat, s.lng], { icon, title: s.name }).addTo(map);
      m.bindPopup(
        `<div class="map-popup"><div class="map-popup__body"><strong>${i + 1}. ${esc(s.name)}</strong>${s.note ? `<span>${esc(s.note)}</span>` : ''}</div></div>`,
        { closeButton: false, offset: [0, -6] },
      );
      markers.push(m);
      bounds.extend([s.lat, s.lng]);
    });
    document.querySelectorAll<HTMLElement>('[data-focus-stop]').forEach((li) => {
      const i = Number(li.dataset.focusStop);
      const go = () => {
        const s = stops[i];
        if (!s) return;
        map.flyTo([s.lat, s.lng], Math.max(map.getZoom(), 7), { duration: 1.1 });
        markers[i]?.openPopup();
      };
      li.addEventListener('click', go);
      li.addEventListener('mouseenter', () => markers[i]?.getElement()?.querySelector('.map-pin')?.classList.add('is-hot'));
      li.addEventListener('mouseleave', () => markers[i]?.getElement()?.querySelector('.map-pin')?.classList.remove('is-hot'));
    });
  } else {
    const lines = new Map<string, Leaflet.Polyline>();
    const pins = new Map<string, Leaflet.Marker[]>();
    config.posts.forEach((p, pi) => {
      if (!p.stops.length) return;
      const line = L.polyline(path(p.stops), { color: '#ff7a3d', weight: 2, opacity: 0.45, className: 'route-line' }).addTo(map);
      lines.set(p.id, line);
      const group: Leaflet.Marker[] = [];
      p.stops.forEach((s, si) => {
        const icon = L.divIcon({
          className: '',
          html: `<div class="map-pin ${si === 0 ? 'map-pin--sm' : 'map-pin--dot'}" style="--pd:${(pi * 0.4 + si * 0.15).toFixed(2)}s"></div>`,
          iconSize: si === 0 ? [16, 16] : [12, 12],
          iconAnchor: si === 0 ? [8, 8] : [6, 6],
        });
        const m = L.marker([s.lat, s.lng], { icon, title: s.name }).addTo(map);
        m.bindPopup(
          `<a class="map-popup" href="${esc(p.url)}">
            <img src="${esc(p.img)}" alt="" loading="lazy" />
            <div class="map-popup__body">
              <strong>${esc(p.title)}</strong>
              <span>${esc(s.name)} · ${esc(p.date)}</span>
              <span style="color:var(--accent-2);font-weight:600;margin-top:.35rem">Read the story →</span>
            </div>
          </a>`,
          { closeButton: true, offset: [0, -4], minWidth: 230 },
        );
        group.push(m);
        bounds.extend([s.lat, s.lng]);
      });
      pins.set(p.id, group);

      const focus = () => {
        const pts = L.latLngBounds(p.stops.map((s) => [s.lat, s.lng] as [number, number]));
        map.flyToBounds(pts, { padding: [90, 90], maxZoom: 8, duration: 1.2 });
        group[0].openPopup();
      };
      focusFns.set(p.id, focus);
    });

    document.querySelectorAll<HTMLElement>('[data-focus-post]').forEach((item) => {
      const id = item.dataset.focusPost!;
      const highlight = () => {
        lines.forEach((l, key) => l.setStyle({ opacity: key === id ? 1 : 0.15, weight: key === id ? 4 : 2 }));
        pins.get(id)?.forEach((m) => m.getElement()?.querySelector('.map-pin')?.classList.add('is-hot'));
      };
      const reset = () => {
        lines.forEach((l) => l.setStyle({ opacity: 0.45, weight: 2 }));
        pins.get(id)?.forEach((m) => m.getElement()?.querySelector('.map-pin')?.classList.remove('is-hot'));
      };
      item.addEventListener('mouseenter', highlight);
      item.addEventListener('focusin', highlight);
      item.addEventListener('mouseleave', reset);
      item.addEventListener('focusout', reset);
      item.addEventListener('click', (e) => {
        e.preventDefault();
        focusFns.get(id)?.();
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  if (bounds.isValid()) {
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: config.mode === 'route' ? 9 : 5 });
  } else {
    map.setView([20, 10], 2);
  }
  // fix sizing if the container was hidden/animated when created
  setTimeout(() => map.invalidateSize(), 400);
}

const targets = document.querySelectorAll<HTMLElement>('[data-travel-map]');
if (targets.length) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          io.unobserve(entry.target);
          init(entry.target as HTMLElement);
        }
      }
    },
    { rootMargin: '300px' },
  );
  targets.forEach((t) => io.observe(t));
}
