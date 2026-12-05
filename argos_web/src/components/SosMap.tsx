import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface SosPin {
  id: string;
  category: string;
  lat: number;
  lng: number;
  status: 'new' | 'dispatched' | 'resolved';
  source: 'app' | 'sms';
  assigned_team?: string | null;
  created_at: string;
}

export interface ShelterPin {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  capacity: number;
  occupied: number;
  status: 'open' | 'full';
}

interface SosMapProps {
  sosList: SosPin[];
  shelters: ShelterPin[];
}

export const SosMap: React.FC<SosMapProps> = ({ sosList, shelters }) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current).setView([12.9716, 77.5946], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();

    sosList.forEach((s) => {
      const color =
        s.status === 'new' ? '#DC2626' : s.status === 'dispatched' ? '#D97706' : '#16A34A';
      L.circleMarker([s.lat, s.lng], {
        radius: 10,
        fillColor: color,
        color: '#FFFFFF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.85,
      })
        .bindPopup(
          `<strong>SOS: ${s.category}</strong><br/>Status: ${s.status.toUpperCase()}<br/>Source: ${s.source.toUpperCase()}<br/>Team: ${s.assigned_team || 'Unassigned'}`
        )
        .addTo(group);
    });

    shelters.forEach((sh) => {
      L.circleMarker([sh.lat, sh.lng], {
        radius: 8,
        fillColor: '#2563EB',
        color: '#FFFFFF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.85,
      })
        .bindPopup(
          `<strong>Shelter: ${sh.name}</strong><br/>${sh.area}<br/>${sh.occupied}/${sh.capacity} (${sh.status.toUpperCase()})`
        )
        .addTo(group);
    });
  }, [sosList, shelters]);

  return (
    <div
      ref={mapContainerRef}
      style={{
        width: '100%',
        height: '380px',
        borderRadius: '14px',
        overflow: 'hidden',
        border: '1px solid #E2E8F0',
      }}
    />
  );
};
