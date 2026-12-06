import React, { useState } from 'react';
import type { SosRequest, Shelter } from '../types/database';
import { MapPanel, type MapMarkerItem } from './MapPanel';

interface SosModuleProps {
  sosRequests: SosRequest[];
  shelters: Shelter[];
  onUpdateSos: (id: string, status: SosRequest['status'], assignedTeam: string) => Promise<void>;
}

const SOS_COLORS: Record<SosRequest['status'], string> = {
  new: '#a40101',
  dispatched: '#df6e2d',
  resolved: '#287c78',
};

export const SosModule: React.FC<SosModuleProps> = ({
  sosRequests,
  shelters,
  onUpdateSos,
}) => {
  const [draftTeams, setDraftTeams] = useState<Record<string, string>>({});

  const activeSos = sosRequests.filter((s) => s.status === 'new');
  const dispatchedSos = sosRequests.filter((s) => s.status === 'dispatched');
  const resolvedSos = sosRequests.filter((s) => s.status === 'resolved');
  const unassignedSos = activeSos.filter((s) => !s.assigned_team);

  const markers: MapMarkerItem[] = [
    ...sosRequests
      .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng))
      .map((s) => ({
        id: s.id,
        lat: s.lat,
        lng: s.lng,
        color: SOS_COLORS[s.status],
        title: `SOS: ${s.category} (${s.status.toUpperCase()})`,
        subtitle: `Via ${s.source.toUpperCase()} · Team: ${s.assigned_team || 'Unassigned'}`,
      })),
    ...shelters
      .filter((sh) => Number.isFinite(sh.lat) && Number.isFinite(sh.lng))
      .map((sh) => ({
        id: sh.id,
        lat: sh.lat,
        lng: sh.lng,
        color: '#2563EB',
        title: `Shelter: ${sh.name}`,
        subtitle: `${sh.area} · ${sh.occupied}/${sh.capacity} (${sh.status.toUpperCase()})`,
      })),
  ];

  const handleSave = async (req: SosRequest, nextStatus: SosRequest['status']) => {
    if (nextStatus === 'resolved' && !window.confirm('Mark this SOS request as resolved?')) {
      return;
    }
    const team = draftTeams[req.id] ?? req.assigned_team ?? 'Alpha Rescue';
    await onUpdateSos(req.id, nextStatus, team);
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
        {[
          { label: 'Active SOS', val: activeSos.length, color: '#a40101' },
          { label: 'Dispatched', val: dispatchedSos.length, color: '#df6e2d' },
          { label: 'Resolved', val: resolvedSos.length, color: '#287c78' },
          { label: 'Unattended Gaps', val: unassignedSos.length, color: '#0F2942' },
        ].map((k) => (
          <div key={k.label} className="argos-card">
            <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>{k.label}</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: k.color, marginTop: 4 }}>{k.val}</div>
          </div>
        ))}
      </div>

      {unassignedSos.length > 0 && (
        <div
          style={{
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            padding: 14,
            borderRadius: 14,
            color: '#991B1B',
            fontWeight: 700,
          }}
        >
          ⚠ Coverage Gap Alert: {unassignedSos.length} active SOS request(s) have no rescue team assigned!
        </div>
      )}

      {/* Map + Queue Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 18, alignItems: 'start' }}>
        <div>
          <MapPanel markers={markers} height="420px" />
          <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 12, fontWeight: 600, color: '#475569', flexWrap: 'wrap' }}>
            <span><span style={{ color: '#a40101' }}>●</span> New SOS</span>
            <span><span style={{ color: '#df6e2d' }}>●</span> Dispatched</span>
            <span><span style={{ color: '#287c78' }}>●</span> Resolved</span>
            <span><span style={{ color: '#2563EB' }}>●</span> Shelters</span>
          </div>
        </div>

        <div className="argos-card">
          <h3 style={{ marginTop: 0, color: '#0F2942' }}>Incoming SOS Queue</h3>
          {sosRequests.length === 0 ? (
            <div style={{ color: '#64748B', fontSize: 14 }}>No SOS requests recorded yet.</div>
          ) : (
            sosRequests.map((req) => (
              <div
                key={req.id}
                style={{
                  padding: '12px 0',
                  borderBottom: '1px solid #F1F5F9',
                  display: 'grid',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ color: '#0F2942' }}>{req.category}</strong>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: 8,
                      color: '#FFF',
                      background: SOS_COLORS[req.status],
                    }}
                  >
                    {req.status.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  {req.lat.toFixed(4)}, {req.lng.toFixed(4)} · Via {req.source.toUpperCase()} ·{' '}
                  {new Date(req.created_at).toLocaleTimeString()}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    className="argos-input"
                    placeholder="Rescue Team Name"
                    value={draftTeams[req.id] ?? req.assigned_team ?? ''}
                    onChange={(e) =>
                      setDraftTeams((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    style={{ flex: 1, minWidth: 130 }}
                  />
                  {req.status !== 'dispatched' && req.status !== 'resolved' && (
                    <button
                      className="argos-btn"
                      style={{ background: '#0F2942' }}
                      onClick={() => handleSave(req, 'dispatched')}
                    >
                      Dispatch
                    </button>
                  )}
                  {req.status !== 'resolved' && (
                    <button
                      className="argos-btn"
                      style={{ background: '#287c78' }}
                      onClick={() => handleSave(req, 'resolved')}
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
