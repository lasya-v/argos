import { useState, type FormEvent } from 'react';
import type { Advisory, AdvisorySeverity } from '../types/database';

interface AdvisoriesModuleProps {
  advisories: Advisory[];
  onCreateAdvisory: (payload: {
    title: string;
    message: string;
    severity: AdvisorySeverity;
    area: string;
  }) => Promise<void>;
}

export function AdvisoriesModule({ advisories, onCreateAdvisory }: AdvisoriesModuleProps) {
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('');
  const [severity, setSeverity] = useState<AdvisorySeverity>('info');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !area.trim() || !message.trim()) return;

    setSubmitting(true);
    try {
      await onCreateAdvisory({
        title: title.trim(),
        area: area.trim(),
        severity,
        message: message.trim(),
      });
      setTitle('');
      setArea('');
      setSeverity('info');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <h2 className="card-title">Publish Government Advisory</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="adv-title">Title</label>
              <input
                id="adv-title"
                type="text"
                required
                placeholder="e.g. Heavy Rainfall Alert"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="adv-area">Affected Area</label>
              <input
                id="adv-area"
                type="text"
                required
                placeholder="e.g. Ward 14, Low-lying zones"
                value={area}
                onChange={(e) => setArea(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="adv-severity">Severity</label>
              <select
                id="adv-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as AdvisorySeverity)}
              >
                <option value="info">info</option>
                <option value="warning">warning</option>
                <option value="critical">critical</option>
              </select>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="adv-message">Advisory Message</label>
            <textarea
              id="adv-message"
              rows={3}
              required
              placeholder="Enter clear instructions for citizens..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div>
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? 'Publishing...' : 'Publish Advisory'}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Published Advisories</h2>
          <span className="stat-sub">{advisories.length} total</span>
        </div>

        {advisories.length === 0 ? (
          <div className="empty-state">No advisories published yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Title</th>
                  <th>Area</th>
                  <th>Message</th>
                  <th>Published</th>
                </tr>
              </thead>
              <tbody>
                {advisories.map((adv) => (
                  <tr key={adv.id}>
                    <td>
                      <span className={`badge badge-${adv.severity}`}>{adv.severity}</span>
                    </td>
                    <td>
                      <strong>{adv.title}</strong>
                    </td>
                    <td>{adv.area}</td>
                    <td>{adv.message}</td>
                    <td>{new Date(adv.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
