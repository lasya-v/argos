import React, { useState } from 'react';
import type { Shelter } from '../types/database';
import { MapPanel, type MapMarkerItem } from './MapPanel';

interface SheltersModuleProps {
  shelters: Shelter[];
  onCreateShelter: (payload: {
    name: string;
    area: string;
    lat: number;
    lng: number;
    capacity: number;
  }) => Promise<void>;
  onUpdateShelter: (id: string, occupied: number, status: Shelter['status']) => Promise<void>;
}

export const SheltersModule: React.FC<SheltersModuleProps> = ({
  shelters,
  onCreateShelter,
  onUpdateShelter,
}) => {
  const [name, setName] = useState('');
  const [area, setArea] = useState('Bengaluru');
  const [lat, setLat] = useState('12.9716');
  const [lng, setLng] = useState('77.5946');
  const [capacity, setCapacity] = useState('150');
  const [draftOccupied, setDraftOccupied] = useState<Record<string, string>>({});

  const markers: MapMarkerItem[] = shelters
    .filter((sh) => Number.isFinite(sh.lat) && Number.isFinite(sh.lng))
    .map((sh) => ({
      id: sh.id,
      lat: sh.lat,
      lng: sh.lng,
      color: sh.status === 'open' ? '#287c78' : '#a40101',
      title: sh.name,
      subtitle: `${sh.area} · ${sh.occupied}/${sh.capacity} (${sh.status.toUpperCase()})`,
    }));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onCreateShelter({
      name: name.trim(),
      area: area.trim() || 'Bengaluru',
      lat: Number(lat) || 12.9716,
      lng: Number(lng) || 77.5946,
      capacity: Number(capacity) || 100,
    });
    setName('');
  };

  const handleSave = async (sh: Shelter, nextStatus: Shelter['status']) => {
    const occ = Number(draftOccupied[sh.id] ?? sh.occupied);
    await onUpdateShelter(sh.id, Number.isFinite(occ) ? occ : sh.occupied, nextStatus);
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <MapPanel markers={markers} height="360px" />

      <form onSubmit={handleCreate} className="argos-card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input
          className="argos-input"
          placeholder="Shelter / Relief Camp Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ flex: 1, minWidth: 180 }}
        />
        <input className="argos-input" placeholder="Area" value={area} onChange={(e) => setArea(e.target.value)} />
        <input className="argos-input" placeholder="Lat" value={lat} onChange={(e) => setLat(e.target.value)} style={{ width: 95 }} />
        <input className="argos-input" placeholder="Lng" value={lng} onChange={(e) => setLng(e.target.value)} style={{ width: 95 }} />
        <input className="argos-input" placeholder="Capacity" type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} style={{ width: 95 }} />
        <button type="submit" className="argos-btn" style={{ background: '#0F2942' }}>
          + Add Camp
        </button>
      </form>

      {shelters.length === 0 ? (
        <div className="argos-card" style={{ textAlign: 'center', color: '#64748B', padding: 32 }}>
          No shelters listed yet. Use the form above to add your first relief camp.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 14 }}>
          {shelters.map((sh) => {
            const pct = sh.capacity > 0 ? Math.min(100, Math.round((sh.occupied / sh.capacity) * 100)) : 0;
            const toggledStatus: Shelter['status'] = sh.status === 'open' ? 'full' : 'open';
            return (
              <div key={sh.id} className="argos-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: '#0F2942' }}>{sh.name}</strong>
                  <button
                    className="argos-btn"
                    style={{ background: sh.status === 'open' ? '#287c78' : '#a40101' }}
                    onClick={() => handleSave(sh, toggledStatus)}
                  >
                    {sh.status.toUpperCase()}
                  </button>
                </div>
                <div style={{ fontSize: 13, color: '#64748B', marginTop: 4 }}>
                  {sh.area} · {sh.occupied}/{sh.capacity} occupied ({pct}%)
                </div>
                <div style={{ height: 8, background: '#E2E8F0', borderRadius: 4, marginTop: 10, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: 8,
                      width: `${pct}%`,
                      background: sh.status === 'open' ? '#287c78' : '#a40101',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <input
                    className="argos-input"
                    type="number"
                    value={draftOccupied[sh.id] ?? String(sh.occupied)}
                    onChange={(e) =>
                      setDraftOccupied((prev) => ({ ...prev, [sh.id]: e.target.value }))
                    }
                    style={{ width: 90 }}
                  />
                  <button
                    className="argos-btn"
                    style={{ background: '#0F2942' }}
                    onClick={() => handleSave(sh, sh.status)}
                  >
                    Save Occupancy
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
