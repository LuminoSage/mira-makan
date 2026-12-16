// "Tandai lokasinya di peta": she taps to drop the pin and can drag it. The
// pin is the coordinate — "pusatkan ke lokasiku" only moves the view, it never
// drops a pin for her.

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { OSM_ATTRIBUTION, OSM_TILES } from './MapView';
import './map.css';

const pickerIcon = L.divIcon({ className: 'mm-picker-pin', html: '<span></span>', iconSize: [34, 40], iconAnchor: [17, 38] });

export interface PinPickerHandle {
  centerOn: (lat: number, lng: number) => void;
}

export function PinPicker({
  pin,
  onChange,
  center,
  handleRef,
  reducedMotion,
  labels,
}: {
  pin: { lat: number; lng: number } | null;
  onChange: (pin: { lat: number; lng: number }) => void;
  center: [number, number];
  handleRef?: React.MutableRefObject<PinPickerHandle | null>;
  reducedMotion: boolean;
  labels: { region: string; pinTitle: string; pinAlt: string };
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const initial = useRef({ pin, center, handleRef });

  useEffect(() => {
    if (!el.current) return;
    const { pin: startPin, center: startCenter, handleRef: handle } = initial.current;
    const start = startPin ? ([startPin.lat, startPin.lng] as [number, number]) : startCenter;
    const map = L.map(el.current, {
      center: start,
      zoom: startPin ? 17 : 15,
      zoomControl: true,
      zoomAnimation: !reducedRef.current,
      fadeAnimation: !reducedRef.current,
    });
    map.zoomControl.setPosition('bottomright');
    L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: OSM_ATTRIBUTION }).addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => onChangeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
    mapRef.current = map;
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el.current);
    if (handle) {
      handle.current = {
        centerOn: (lat, lng) => map.setView([lat, lng], 17, { animate: !reducedRef.current }),
      };
    }
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      if (handle) handle.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!pin) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const marker = L.marker([pin.lat, pin.lng], {
        icon: pickerIcon,
        draggable: true,
        title: labels.pinTitle,
        alt: labels.pinAlt,
        autoPan: true,
      }).addTo(map);
      marker.on('dragend', () => {
        const p = marker.getLatLng();
        onChangeRef.current({ lat: p.lat, lng: p.lng });
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([pin.lat, pin.lng]);
    }
  }, [pin, labels.pinTitle, labels.pinAlt]);

  return (
    <div
      ref={el}
      className="mm-map isolate z-0 h-72 w-full overflow-hidden rounded-[20px] border hairline"
      role="application"
      aria-label={labels.region}
      data-testid="pin-picker"
    />
  );
}
