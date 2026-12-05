import { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  color: string;
}

interface MapPanelProps {
  markers: MapMarkerItem[];
  emptyMessage?: string;
}

export function MapPanel({ markers, emptyMessage = 'No valid coordinates to display.' }: MapPanelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([12.9716, 77.5946], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (markers.length === 0) return;

    const bounds: L.LatLngTuple[] = [];
    for (const item of markers) {
      if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) continue;
      bounds.push([item.lat, item.lng]);

      const marker = L.circleMarker([item.lat, item.lng], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: item.color,
        fillOpacity: 0.9,
      });

      const popupText = item.subtitle
        ? `<strong>${item.title}</strong><br/>${item.subtitle}`
        : `<strong>${item.title}</strong>`;
      marker.bindPopup(popupText);
      marker.addTo(group);
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
    }
  }, [markers]);

  return (
    <div>
      {markers.length === 0 && (
        <p className="stat-sub" style={{ marginBottom: '0.5rem' }}>
          {emptyMessage}
        </p>
      )}
      <div ref={containerRef} className="map-container" />
    </div>
  );
}
