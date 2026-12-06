import { useState } from 'react';
import { type CitizenReport, REPORT_STATUSES, type ReportStatus } from '../types';

interface FeedColumnProps {
  reports: CitizenReport[];
  activeFilter: ReportStatus | 'ALL';
  onFilterChange: (next: ReportStatus | 'ALL') => void;
  onStatusChange: (reportId: string, status: ReportStatus) => Promise<void>;
}

const STATUS_DESCRIPTIONS: Record<ReportStatus, string> = {
  'NOT SOLVED': 'The problem is not solved or not touched at all.',
  SOLVED: 'The problem is solved.',
  'IN PROGRESS': 'The problem is in progress and work is being done on it.',
  'ESCALATION REQUIRED': 'The problem has to be sent or given to higher ups.'
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function FeedColumn({
  reports,
  activeFilter,
  onFilterChange,
  onStatusChange
}: FeedColumnProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  async function handleSelectStatus(reportId: string, status: ReportStatus) {
    setUpdatingId(reportId);
    try {
      await onStatusChange(reportId, status);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className="portal-column feed-column" aria-label="Citizen Feed">
      <div className="column-header">
        <div>
          <h2 className="column-title">FEED</h2>
          <p className="column-subtitle">
            Citizen field reports ({reports.length} shown)
          </p>
        </div>

        <div className="feed-filters" role="tablist" aria-label="Filter feed by status">
          <button
            type="button"
            className={`filter-pill ${activeFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => onFilterChange('ALL')}
          >
            ALL
          </button>
          {REPORT_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              className={`filter-pill ${activeFilter === status ? 'active' : ''}`}
              onClick={() => onFilterChange(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="column-scroll feed-scroll">
        {reports.length === 0 ? (
          <div className="empty-state">No citizen reports match this filter.</div>
        ) : (
          reports.map((report) => (
            <article key={report.id} className="feed-card">
              <div className="feed-card-header">
                <div className="feed-author">
                  <div className="avatar-circle" aria-hidden="true">
                    {getInitials(report.citizen_name)}
                  </div>
                  <div>
                    <div className="author-name-row">
                      <span className="author-name">{report.citizen_name}</span>
                      {report.citizen_handle && (
                        <span className="author-handle">{report.citizen_handle}</span>
                      )}
                    </div>
                    <span className="author-location">
                      {report.location_label ?? 'Location reported via mobile'}
                    </span>
                  </div>
                </div>
                <span className="timestamp-text">
                  {new Date(report.created_at).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>

              <div className="feed-media-wrap">
                {brokenImages[report.id] ? (
                  <div className="feed-image-fallback">
                    Citizen image unavailable ({report.location_label ?? 'Field photo'})
                  </div>
                ) : (
                  <img
                    className="feed-image"
                    src={report.image_url}
                    alt={`Citizen report by ${report.citizen_name}`}
                    loading="lazy"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [report.id]: true }))
                    }
                  />
                )}
              </div>

              <div className="feed-body">
                <p className="feed-statement">
                  <span className="statement-author">{report.citizen_name}</span>{' '}
                  {report.statement}
                </p>

                <div className="feed-bottom-row">
                  <div className="feed-audit-meta">
                    {report.lat !== null && report.lng !== null && (
                      <span className="feed-coords">
                        {report.lat.toFixed(4)}, {report.lng.toFixed(4)}
                      </span>
                    )}
                    {report.updated_by && (
                      <span className="feed-updated-by">
                        Updated by {report.updated_by}
                      </span>
                    )}
                  </div>

                  {/* Bottom-right: four mandatory status categories */}
                  <div
                    className="status-selector-group"
                    role="group"
                    aria-label="Report resolution status"
                  >
                    {REPORT_STATUSES.map((statusOption) => {
                      const isSelected = report.status === statusOption;
                      const slug = statusOption.toLowerCase().replace(/\s+/g, '-');
                      return (
                        <button
                          key={statusOption}
                          type="button"
                          title={STATUS_DESCRIPTIONS[statusOption]}
                          disabled={updatingId === report.id}
                          className={`status-btn status-${slug} ${
                            isSelected ? 'selected' : ''
                          }`}
                          onClick={() => handleSelectStatus(report.id, statusOption)}
                        >
                          {statusOption}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
