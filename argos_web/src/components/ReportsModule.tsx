import React, { useState } from 'react';
import type { CitizenReport } from '../types/database';

interface ReportsModuleProps {
  reports: CitizenReport[];
  onUpdateStatus: (id: string, status: CitizenReport['status']) => Promise<void>;
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  reports,
  onUpdateStatus,
}) => {
  const [enlargedPhoto, setEnlargedPhoto] = useState<string | null>(null);

  if (reports.length === 0) {
    return (
      <div className="argos-card" style={{ textAlign: 'center', color: '#64748B', padding: 36 }}>
        No citizen reports submitted yet.
      </div>
    );
  }

  return (
    <>
      <div style={{ display: 'grid', gap: 12 }}>
        {reports.map((r) => (
          <div
            key={r.id}
            className="argos-card"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 16,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <strong style={{ color: '#0F2942', fontSize: 15 }}>{r.category}</strong>
                <span style={{ color: '#a40101', fontWeight: 700, fontSize: 13 }}>
                  ♥ {r.upvotes}
                </span>
                {Number.isFinite(r.lat) && Number.isFinite(r.lng) && (
                  <span style={{ fontSize: 11, color: '#64748B' }}>
                    {r.lat!.toFixed(4)}, {r.lng!.toFixed(4)}
                  </span>
                )}
              </div>
              <p style={{ margin: '6px 0', color: '#475569', fontSize: 14 }}>{r.description}</p>
              {r.photo_url && (
                <img
                  src={r.photo_url}
                  alt="Report attachment"
                  onClick={() => setEnlargedPhoto(r.photo_url!)}
                  style={{
                    maxHeight: 110,
                    borderRadius: 10,
                    marginTop: 6,
                    cursor: 'pointer',
                    border: '1px solid #E2E8F0',
                  }}
                />
              )}
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(['open', 'in_progress', 'resolved'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => onUpdateStatus(r.id, st)}
                  className="argos-btn"
                  style={{
                    background: r.status === st ? '#0F2942' : '#94A3B8',
                  }}
                >
                  {st.replace('_', ' ').toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {enlargedPhoto && (
        <div
          onClick={() => setEnlargedPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 20,
          }}
        >
          <img
            src={enlargedPhoto}
            alt="Enlarged report"
            style={{ maxWidth: '90%', maxHeight: '85vh', borderRadius: 14 }}
          />
        </div>
      )}
    </>
  );
};
