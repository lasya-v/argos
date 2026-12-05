import { useState } from 'react';
import type { SosRequest, SosStatus } from '../types/database';
import { MapPanel, type MapMarkerItem } from './MapPanel';

interface SosModuleProps {
  requests: SosRequest[];
  onUpdateSos: (id: string, status: SosStatus, assignedTeam: string | null) => Promise<void>;
}

const STATUS_COLORS: Record<SosStatus, string> = {
  new: '#a40101',
  dispatched: '#df6e2d',
  resolved: '#287c78',
};

export function SosModule({ requests, onUpdateSos }: SosModuleProps) {
  const [teamDrafts, setTeamDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const markers: MapMarkerItem[] = requests
    .filter((r): r is SosRequest & { lat: number; lng: number } => r.lat !== null && r.lng !== null)
    .map((r) => ({
      id: r.id,
      lat: r.lat,
      lng: r.lng,
      title: `${r.category} (${r.status})`,
      subtitle: `${r.assigned_team ? `Team: ${r.assigned_team}` : 'Unassigned'} • Source: ${r.source.toUpperCase()}`,
      color: STATUS_COLORS[r.status],
    }));

  const handleSave = async (req: SosRequest, nextStatus: SosStatus) => {
    setSavingId(req.id);
    try {
      const draft = teamDrafts[req.id] ?? req.assigned_team ?? '';
      await onUpdateSos(req.id, nextStatus, draft.trim() || null);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">SOS Locations Map</h2>
          <span className="stat-sub">{markers.length} mapped requests</span>
        </div>
        <MapPanel markers={markers} emptyMessage="No SOS requests with GPS coordinates yet." />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Incoming SOS &amp; Dispatch</h2>
          <span className="stat-sub">{requests.length} total</span>
        </div>

        {requests.length === 0 ? (
          <div className="empty-state">No SOS requests found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Source</th>
                  <th>Coordinates</th>
                  <th>Notes</th>
                  <th>Assigned Team</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => {
                  const teamValue = teamDrafts[req.id] ?? req.assigned_team ?? '';
                  return (
                    <tr key={req.id}>
                      <td>
                        <strong>{req.category}</strong>
                      </td>
                      <td>{req.source.toUpperCase()}</td>
                      <td>
                        {req.lat !== null && req.lng !== null
                          ? `${req.lat.toFixed(4)}, ${req.lng.toFixed(4)}`
                          : 'N/A'}
                      </td>
                      <td>{req.notes || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          <input
                            type="text"
                            placeholder="Rescue team"
                            value={teamValue}
                            onChange={(e) =>
                              setTeamDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            style={{ width: '140px' }}
                          />
                          <button
                            type="button"
                            className="btn"
                            disabled={savingId === req.id}
                            onClick={() => handleSave(req, req.status)}
                          >
                            Save
                          </button>
                        </div>
                      </td>
                      <td>
                        <select
                          aria-label={`Status for SOS ${req.id}`}
                          value={req.status}
                          disabled={savingId === req.id}
                          onChange={(e) => handleSave(req, e.target.value as SosStatus)}
                        >
                          <option value="new">new</option>
                          <option value="dispatched">dispatched</option>
                          <option value="resolved">resolved</option>
                        </select>
                      </td>
                      <td>{new Date(req.created_at).toLocaleString()}</td>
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
