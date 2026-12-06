import { type FormEvent, useState } from 'react';
import type { AlertSeverity, SosAlert } from '../types';

interface ReportsColumnProps {
  alerts: SosAlert[];
  alarmPlaying: boolean;
  onAcknowledge: (id: string) => Promise<void>;
  onSimulateAlert: (payload: {
    alert_type: string;
    message: string;
    severity: AlertSeverity;
    lat: number;
    lng: number;
    citizen_name?: string;
  }) => Promise<void>;
}

export function ReportsColumn({
  alerts,
  alarmPlaying,
  onAcknowledge,
  onSimulateAlert
}: ReportsColumnProps) {
  const [ackLoadingId, setAckLoadingId] = useState<string | null>(null);
  const [showSimulator, setShowSimulator] = useState(false);
  const [simType, setSimType] = useState('URGENT ALERT');
  const [simSeverity, setSimSeverity] = useState<AlertSeverity>('critical');
  const [simMessage, setSimMessage] = useState(
    'HELP NEEDED: Emergency distress beacon triggered near Sector 7 bridge.'
  );
  const [simLat, setSimLat] = useState('19.076090');
  const [simLng, setSimLng] = useState('72.877426');
  const [simSubmitting, setSimSubmitting] = useState(false);

  const unacknowledgedCount = alerts.filter((a) => !a.acknowledged).length;

  async function handleAck(id: string) {
    setAckLoadingId(id);
    try {
      await onAcknowledge(id);
    } finally {
      setAckLoadingId(null);
    }
  }

  async function handleSimulateSubmit(e: FormEvent) {
    e.preventDefault();
    const lat = Number(simLat);
    const lng = Number(simLng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;
    setSimSubmitting(true);
    try {
      await onSimulateAlert({
        alert_type: simType,
        message: simMessage,
        severity: simSeverity,
        lat,
        lng,
        citizen_name: 'Mobile SOS Beacon'
      });
      setShowSimulator(false);
    } finally {
      setSimSubmitting(false);
    }
  }

  return (
    <section
      className={`portal-column reports-column ${alarmPlaying ? 'column-violent-red' : ''}`}
      aria-label="Reports and SOS Alerts"
    >
      <div className="column-header">
        <div>
          <h2 className="column-title">REPORTS</h2>
          <p className="column-subtitle">
            Incoming SOS &amp; urgent alerts ({unacknowledgedCount} unacknowledged)
          </p>
        </div>
        <button
          type="button"
          className="btn-compact-outline"
          onClick={() => setShowSimulator((prev) => !prev)}
        >
          {showSimulator ? 'Close Drill' : '+ Test SOS'}
        </button>
      </div>

      {showSimulator && (
        <form className="inline-panel-form" onSubmit={handleSimulateSubmit}>
          <div className="form-row-2">
            <input
              type="text"
              value={simType}
              onChange={(e) => setSimType(e.target.value)}
              placeholder="Alert Type (e.g. HELP NEEDED)"
              required
            />
            <select
              value={simSeverity}
              onChange={(e) => setSimSeverity(e.target.value as AlertSeverity)}
            >
              <option value="critical">Critical (Violent Red Alarm)</option>
              <option value="warning">Warning</option>
              <option value="info">Crisis Info</option>
              <option value="pre">Pre-Alert</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={simMessage}
            onChange={(e) => setSimMessage(e.target.value)}
            placeholder="SOS message..."
            required
          />
          <div className="form-row-2">
            <input
              type="number"
              step="0.000001"
              value={simLat}
              onChange={(e) => setSimLat(e.target.value)}
              placeholder="Latitude (lat)"
              required
            />
            <input
              type="number"
              step="0.000001"
              value={simLng}
              onChange={(e) => setSimLng(e.target.value)}
              placeholder="Longitude (lng)"
              required
            />
          </div>
          <button type="submit" className="btn-critical full-width" disabled={simSubmitting}>
            {simSubmitting ? 'Dispatching...' : 'Trigger Incoming SOS Alert'}
          </button>
        </form>
      )}

      <div className="column-scroll">
        {alerts.length === 0 ? (
          <div className="empty-state">No SOS alerts received yet.</div>
        ) : (
          alerts.map((alert) => {
            const isActiveCritical = !alert.acknowledged && alert.severity === 'critical';
            return (
              <article
                key={alert.id}
                className={`alert-card severity-${alert.severity} ${
                  isActiveCritical ? 'alert-card-violent' : ''
                } ${alert.acknowledged ? 'alert-card-ack' : ''}`}
              >
                <div className="alert-card-top">
                  <span className={`severity-tag tag-${alert.severity}`}>
                    {alert.alert_type}
                  </span>
                  <span className="timestamp-text">
                    {new Date(alert.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>

                <p className="alert-message">{alert.message}</p>

                <div className="gps-box">
                  <span className="gps-label">GPS</span>
                  <code className="gps-coords">
                    lat: {alert.lat.toFixed(6)} | lng: {alert.lng.toFixed(6)}
                  </code>
                </div>

                <div className="alert-card-footer">
                  <span className="citizen-meta">
                    {alert.citizen_name ? `From: ${alert.citizen_name}` : 'Citizen Beacon'}
                  </span>

                  {alert.acknowledged ? (
                    <span className="ack-badge">
                      Ack by {alert.acknowledged_by ?? 'Authority'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className={
                        alert.severity === 'critical' ? 'btn-critical' : 'btn-primary-sm'
                      }
                      disabled={ackLoadingId === alert.id}
                      onClick={() => handleAck(alert.id)}
                    >
                      {ackLoadingId === alert.id
                        ? 'Acknowledging...'
                        : alert.severity === 'critical'
                          ? 'Acknowledge & Stop Alarm'
                          : 'Acknowledge'}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
