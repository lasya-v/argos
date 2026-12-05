import { useState } from 'react';
import type { CitizenReport, ReportStatus } from '../types/database';

interface ReportsModuleProps {
  reports: CitizenReport[];
  onUpdateStatus: (id: string, status: ReportStatus) => Promise<void>;
}

export function ReportsModule({ reports, onUpdateStatus }: ReportsModuleProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleStatusChange = async (id: string, status: ReportStatus) => {
    setUpdatingId(id);
    try {
      await onUpdateStatus(id, status);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Civic Reports</h2>
        <span className="stat-sub">{reports.length} reports</span>
      </div>

      {reports.length === 0 ? (
        <div className="empty-state">No citizen reports submitted yet.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Category</th>
                <th>Description</th>
                <th>Coordinates</th>
                <th>Upvotes</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td>
                    {report.photo_url ? (
                      <a href={report.photo_url} target="_blank" rel="noreferrer">
                        <img
                          src={report.photo_url}
                          alt={report.category}
                          className="photo-thumb"
                        />
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <strong>{report.category}</strong>
                  </td>
                  <td>{report.description}</td>
                  <td>
                    {report.lat !== null && report.lng !== null
                      ? `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`
                      : 'N/A'}
                  </td>
                  <td>{report.upvotes}</td>
                  <td>
                    <select
                      aria-label={`Status for report ${report.id}`}
                      value={report.status}
                      disabled={updatingId === report.id}
                      onChange={(e) => handleStatusChange(report.id, e.target.value as ReportStatus)}
                    >
                      <option value="open">open</option>
                      <option value="in_progress">in_progress</option>
                      <option value="resolved">resolved</option>
                    </select>
                  </td>
                  <td>{new Date(report.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
