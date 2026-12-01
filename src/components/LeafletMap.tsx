import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarkerItem {
  id: string | number;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string;
  color?: string;
}

interface LeafletMapProps {
  mode: 'picker' | 'markers';
  latitude?: number | null;
  longitude?: number | null;
  onPickLocation?: (lat: number, lng: number) => void;
  markers?: MapMarkerItem[];
  heightClass?: string;
}

const DEFAULT_CENTER: [number, number] = [22.9734, 78.6569]; // India center fallback

export const LeafletMap: React.FC<LeafletMapProps> = ({
  mode,
  latitude,
  longitude,
  onPickLocation,
  markers = [],
  heightClass = 'h-72',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      latitude !== undefined && latitude !== null && longitude !== undefined && longitude !== null
        ? [latitude, longitude]
        : DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: latitude && longitude ? 14 : 5,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    if (mode === 'picker') {
      map.on('click', (ev: L.LeafletMouseEvent) => {
        const lat = Number(ev.latlng.lat.toFixed(6));
        const lng = Number(ev.latlng.lng.toFixed(6));
        onPickLocation?.(lat, lng);
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [mode]);

  // Update picker pin
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || mode !== 'picker') return;

    group.clearLayers();
    if (latitude !== undefined && latitude !== null && longitude !== undefined && longitude !== null) {
      L.circleMarker([latitude, longitude], {
        radius: 9,
        color: '#710044',
        weight: 3,
        fillColor: '#3454BD',
        fillOpacity: 0.85,
      })
        .bindPopup(`Selected Coordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`)
        .addTo(group);
      map.setView([latitude, longitude], Math.max(map.getZoom(), 14));
    }
  }, [mode, latitude, longitude]);

  // Update markers mode
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || mode !== 'markers') return;

    group.clearLayers();
    if (markers.length === 0) return;

    const bounds = L.latLngBounds([]);
    for (const item of markers) {
      const marker = L.circleMarker([item.latitude, item.longitude], {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: item.color || '#172C62',
        fillOpacity: 0.9,
      });
      const safeTitle = item.title.replace(/[<>&]/g, '');
      const safeSub = (item.subtitle || '').replace(/[<>&]/g, '');
      marker.bindPopup(`<strong>${safeTitle}</strong>${safeSub ? `<br/><span>${safeSub}</span>` : ''}`);
      marker.addTo(group);
      bounds.extend([item.latitude, item.longitude]);
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    }
  }, [mode, markers]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-lg border border-slate-300 overflow-hidden bg-slate-100 z-0`}
      aria-label="OpenStreetMap interactive map"
    />
  );
};
