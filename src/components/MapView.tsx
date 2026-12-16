// Leaflet + OpenStreetMap raster tiles + markercluster (spec F2). Google Maps
// is never embedded. The OSM attribution control is Leaflet's default, left
// visible and unstyled, as the OSMF tile policy requires.

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { Venue } from '../lib/types';
import './map.css';

export const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const FOCUS_ZOOM = 18;
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

export interface MapViewHandle {
  focusVenue: (id: string) => void;
  flyTo: (lat: number, lng: number, zoom?: number) => void;
  showUser: (lat: number, lng: number) => void;
}

/** The map's own words, in the reader's language. */
export interface MapViewLabels {
  region: string;
  zoomIn: string;
  zoomOut: string;
  you: string;
}

interface MapViewProps {
  venues: Venue[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  initialCenter: [number, number];
  reducedMotion: boolean;
  labels: MapViewLabels;
  onTileError?: () => void;
  onTileLoad?: () => void;
  className?: string;
}

type PinKind = 'kurasi' | 'osm' | 'miranda';
const pinKind = (v: Venue): PinKind => (v.source === 'kurasi' ? 'kurasi' : v.source === 'miranda' ? 'miranda' : 'osm');

const iconCache = new Map<string, L.DivIcon>();
function pinIcon(kind: PinKind, selected: boolean): L.DivIcon {
  const key = `${kind}:${selected}`;
  let icon = iconCache.get(key);
  if (!icon) {
    icon = L.divIcon({
      className: `mm-pin mm-pin--${kind}${selected ? ' is-selected' : ''}`,
      html: '<span class="mm-pin__body"><span class="mm-pin__dot"></span></span>',
      iconSize: [30, 38],
      iconAnchor: [15, 36],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

const userIcon = L.divIcon({ className: 'mm-user', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] });

export const MapView = forwardRef<MapViewHandle, MapViewProps>(function MapView(
  { venues, selectedId, onSelect, initialCenter, reducedMotion, labels, onTileError, onTileLoad, className = '' },
  ref,
) {
  // The language never changes while a map is open (a new language is a new page).
  const labelsRef = useRef(labels);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const markersRef = useRef(new Map<string, L.Marker>());
  const shownRef = useRef(new Set<string>());
  const byIdRef = useRef(new Map<string, Venue>());
  const selectedRef = useRef<string | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const callbacks = useRef({ onSelect, onTileError, onTileLoad });
  callbacks.current = { onSelect, onTileError, onTileLoad };
  const centerRef = useRef(initialCenter);
  // Read at call time; the map itself is created exactly once.
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const still = reducedRef.current;
    const map = L.map(el, {
      center: centerRef.current,
      zoom: 15,
      minZoom: 10,
      maxZoom: 19,
      zoomControl: false,
      zoomAnimation: !still,
      fadeAnimation: !still,
      markerZoomAnimation: !still,
    });
    L.control.zoom({ position: 'bottomright', zoomInTitle: labelsRef.current.zoomIn, zoomOutTitle: labelsRef.current.zoomOut }).addTo(map);
    const tiles = L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: OSM_ATTRIBUTION });
    tiles.on('tileerror', () => callbacks.current.onTileError?.());
    tiles.on('tileload', () => callbacks.current.onTileLoad?.());
    tiles.addTo(map);
    const cluster = L.markerClusterGroup({
      chunkedLoading: true,
      showCoverageOnHover: false,
      // At street level every venue gets its own pin, so focusing one is just
      // "centre at zoom 18" — no reliance on cluster animations or callbacks.
      disableClusteringAtZoom: FOCUS_ZOOM,
      spiderfyOnMaxZoom: false,
      maxClusterRadius: 48,
      animate: !still,
      iconCreateFunction: (c) =>
        L.divIcon({ html: `<span>${c.getChildCount()}</span>`, className: 'mm-cluster', iconSize: [44, 44] }),
    });
    map.addLayer(cluster);
    map.on('click', () => callbacks.current.onSelect(null));
    mapRef.current = map;
    clusterRef.current = cluster;
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      clusterRef.current = null;
      userMarkerRef.current = null;
      // Fresh instances, not .clear(): the sync effect may have swapped them,
      // and a remount (StrictMode, fast refresh) must rebuild every marker.
      markersRef.current = new Map();
      shownRef.current = new Set();
    };
  }, []);

  // Sync markers with the filtered list: add/remove only the difference.
  useEffect(() => {
    const cluster = clusterRef.current;
    if (!cluster) return;
    byIdRef.current = new Map(venues.map((v) => [v.id, v]));
    const next = new Set(venues.map((v) => v.id));
    const toRemove: L.Marker[] = [];
    const toAdd: L.Marker[] = [];
    for (const id of shownRef.current) {
      if (!next.has(id)) {
        const m = markersRef.current.get(id);
        if (m) toRemove.push(m);
      }
    }
    for (const v of venues) {
      let m = markersRef.current.get(v.id);
      if (!m) {
        m = L.marker([v.lat, v.lng], {
          icon: pinIcon(pinKind(v), v.id === selectedRef.current),
          title: v.name,
          alt: v.name,
          keyboard: true,
          riseOnHover: true,
        });
        const id = v.id;
        const marker = m;
        m.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          callbacks.current.onSelect(id);
        });
        // Expose where the marker really is (QA: markers sit at source-backed coordinates).
        // Also on 'move': while clusters split, markercluster adds markers at the
        // cluster's centre and moves them back to their own position afterwards.
        m.on('add move', () => {
          const el = marker.getElement();
          if (!el) return;
          const pos = marker.getLatLng();
          el.dataset.venueId = id;
          el.dataset.lat = String(pos.lat);
          el.dataset.lng = String(pos.lng);
        });
        markersRef.current.set(v.id, m);
      } else {
        const pos = m.getLatLng();
        if (pos.lat !== v.lat || pos.lng !== v.lng) {
          // Her own place was moved: re-add so the clusters update.
          if (shownRef.current.has(v.id)) cluster.removeLayer(m);
          m.setLatLng([v.lat, v.lng]);
          if (shownRef.current.has(v.id)) cluster.addLayer(m);
        }
        if (m.options.title !== v.name) m.options.title = v.name;
      }
      if (!shownRef.current.has(v.id)) toAdd.push(m);
    }
    if (toRemove.length) cluster.removeLayers(toRemove);
    if (toAdd.length) cluster.addLayers(toAdd);
    shownRef.current = next;
  }, [venues]);

  // Highlight the selected marker.
  useEffect(() => {
    const prev = selectedRef.current;
    if (prev && prev !== selectedId) {
      const m = markersRef.current.get(prev);
      const v = byIdRef.current.get(prev);
      if (m && v) {
        m.setIcon(pinIcon(pinKind(v), false));
        m.setZIndexOffset(0);
      }
    }
    if (selectedId) {
      const m = markersRef.current.get(selectedId);
      const v = byIdRef.current.get(selectedId);
      if (m && v) {
        m.setIcon(pinIcon(pinKind(v), true));
        m.setZIndexOffset(1000);
      }
    }
    selectedRef.current = selectedId;
  }, [selectedId, venues]);

  useImperativeHandle(
    ref,
    () => ({
      focusVenue(id) {
        const map = mapRef.current;
        const m = markersRef.current.get(id);
        if (!map || !m) return;
        // The card first, whatever the map is busy with; then centre at street level.
        callbacks.current.onSelect(id);
        map.setView(m.getLatLng(), Math.max(map.getZoom(), FOCUS_ZOOM), { animate: !reducedRef.current });
      },
      flyTo(lat, lng, zoom = 15) {
        const map = mapRef.current;
        if (!map) return;
        if (reducedRef.current) map.setView([lat, lng], zoom, { animate: false });
        else map.flyTo([lat, lng], zoom, { duration: 0.8 });
      },
      showUser(lat, lng) {
        const map = mapRef.current;
        if (!map) return;
        if (!userMarkerRef.current) {
          userMarkerRef.current = L.marker([lat, lng], {
            icon: userIcon,
            title: labelsRef.current.you,
            alt: labelsRef.current.you,
            keyboard: false,
            interactive: false,
            zIndexOffset: 2000,
          }).addTo(map);
        } else {
          userMarkerRef.current.setLatLng([lat, lng]);
        }
        if (reducedRef.current) map.setView([lat, lng], 16, { animate: false });
        else map.flyTo([lat, lng], 16, { duration: 0.8 });
      },
    }),
    [],
  );

  return (
    <div
      ref={containerRef}
      // isolate + z-0: Leaflet's pane z-indexes (400–1000) stay inside the
      // map, so overlays drawn on top of it with z-10 remain visible.
      className={`mm-map isolate z-0 h-full w-full ${className}`}
      role="region"
      aria-label={labels.region}
      data-testid="map"
    />
  );
});
