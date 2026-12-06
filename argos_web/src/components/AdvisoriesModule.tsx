import React, { useState } from 'react';
import type { Advisory } from '../types/database';

interface AdvisoriesModuleProps {
  advisories: Advisory[];
  onCreateAdvisory: (payload: {
    title: string;
    message: string;
    severity: Advisory['severity'];
    area: string;
  }) => Promise<void>;
}

export const AdvisoriesModule: React.FC<AdvisoriesModuleProps> = ({
  advisories,
  onCreateAdvisory,
}) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<Advisory['severity']>('warning');
  const [area, setArea] = useState('All Wards');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    await onCreateAdvisory({
      title: title.trim(),
      message: message.trim(),
      severity,
      area: area.trim() || 'All Wards',
    });
    setTitle('');
    setMessage('');
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <form onSubmit={handleSubmit} className="argos-card" style={{ display: 'grid', gap: 10 }}>
        <h3 style={{ margin: 0, color: '#0F2942' }}>Broadcast Official Advisory</h3>
        <input
          className="argos-input"
          placeholder="Advisory Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="argos-input"
          placeholder="Advisory details for citizens..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
        />
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="argos-input"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as Advisory['severity'])}
          >
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
          <input
            className="argos-input"
            placeholder="Area / Ward"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="argos-btn" style={{ background: '#0F2942' }}>
            Publish Advisory
          </button>
        </div>
      </form>

      <div className="argos-card">
        <h3 style={{ marginTop: 0, color: '#0F2942' }}>Published Advisories</h3>
        {advisories.length === 0 ? (
          <div style={{ color: '#64748B', fontSize: 14 }}>No advisories published yet.</div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {advisories.map((a) => (
              <div
                key={a.id}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: '#0F2942' }}>{a.title}</strong>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: 8,
                      background:
                        a.severity === 'critical'
                          ? '#FEE2E2'
                          : a.severity === 'warning'
                          ? '#FEF3C7'
                          : '#DBEAFE',
                      color:
                        a.severity === 'critical'
                          ? '#a40101'
                          : a.severity === 'warning'
                          ? '#92400E'
                          : '#1E40AF',
                    }}
                  >
                    {a.severity.toUpperCase()} · {a.area}
                  </span>
                </div>
                <p style={{ margin: '6px 0 0', color: '#475569', fontSize: 14 }}>{a.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
