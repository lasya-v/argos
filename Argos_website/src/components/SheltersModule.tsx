import { useState } from 'react';
import type { Shelter, ShelterStatus } from '../types/database';
import { MapPanel, type MapMarkerItem } from './MapPanel';

interface SheltersModuleProps {
  shelters: Shelter[];
  onUpdateShelter: (id: string, occupied: number, status: ShelterStatus) => Promise<void>;
}

export function SheltersModule({ shelters, onUpdateShelter }: SheltersModuleProps) {
  const [occupiedDrafts, setOccupiedDrafts] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const markers: MapMarkerItem[] = shelters
    .filter((s): s is Shelter & { lat: number; lng: number } => s.lat !== null && s.lng !== null)
    .map((s) => ({
      id: s.id,
      lat: s.lat,
      lng: s.lng,
      title: `${s.name} (${s.status})`,
      subtitle: `${s.area} • ${s.occupied}/${s.capacity} occupied`,
      color: s.status === 'open' ? '#287c78' : '#a40101',
    }));

  const handleSave = async (shelter: Shelter, nextStatus: ShelterStatus) => {
    setSavingId(shelter.id);
    try {
      const nextOccupied = occupiedDrafts[shelter.id] ?? shelter.occupied;
      await onUpdateShelter(shelter.id, Math.max(0, nextOccupied), nextStatus);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Shelter Locations Map</h2>
          <span className="stat-sub">{markers.length} mapped shelters</span>
        </div>
        <MapPanel markers={markers} emptyMessage="No shelters with GPS coordinates yet." />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Relief Shelters</h2>
          <span className="stat-sub">{shelters.length} shelters</span>
        </div>

        {shelters.length === 0 ? (
          <div className="empty-state">No shelters registered yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Area</th>
                  <th>Capacity</th>
                  <th>Occupied</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {shelters.map((shelter) => {
                  const occValue = occupiedDrafts[shelter.id] ?? shelter.occupied;
                  return (
                    <tr key={shelter.id}>
                      <td>
                        <strong>{shelter.name}</strong>
                      </td>
                      <td>{shelter.area}</td>
                      <td>{shelter.capacity}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          <input
                            type="number"
                            min={0}
                            max={shelter.capacity}
                            value={occValue}
                            onChange={(e) =>
                              setOccupiedDrafts((prev) => ({
                                ...prev,
                                [shelter.id]: Number(e.target.value),
                              }))
                            }
                            style={{ width: '90px' }}
                          />
                          <button
                            type="button"
                            className="btn"
                            disabled={savingId === shelter.id}
                            onClick={() => handleSave(shelter, shelter.status)}
                          >
                            Save
                          </button>
                        </div>
                      </td>
                      <td>
                        <select
                          aria-label={`Status for shelter ${shelter.name}`}
                          value={shelter.status}
                          disabled={savingId === shelter.id}
                          onChange={(e) => handleSave(shelter, e.target.value as ShelterStatus)}
                        >
                          <option value="open">open</option>
                          <option value="full">full</option>
                        </select>
                      </td>
                      <td>{new Date(shelter.updated_at).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
