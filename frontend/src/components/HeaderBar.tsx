interface HeaderBarProps {
  liveConnected: boolean;
  unacknowledgedCriticalCount: number;
  alarmPlaying: boolean;
  audioBlocked: boolean;
  onEnableAudio: () => void;
  onSilenceAlarm: () => void;
}

export function HeaderBar({
  liveConnected,
  unacknowledgedCriticalCount,
  alarmPlaying,
  audioBlocked,
  onEnableAudio,
  onSilenceAlarm
}: HeaderBarProps) {
  return (
    <header className={`portal-header ${alarmPlaying ? 'portal-header-alarm' : ''}`}>
      <div className="header-left">
        <span className="brand-pill">ARGOS</span>
        <div className="header-greeting-wrap">
          <h1 className="header-welcome">welcome Authority</h1>
          <span className="header-meta">
            365-DAY CITIZEN–GOVERNMENT CRISIS COMMAND PORTAL
          </span>
        </div>
      </div>

      <div className="header-right">
        <span
          className={`live-badge ${liveConnected ? 'live-on' : 'live-reconnecting'}`}
          title="Real-time connection to backend event stream"
        >
          <span className="live-dot" />
          {liveConnected ? 'LIVE STREAM' : 'SYNCING'}
        </span>

        {unacknowledgedCriticalCount > 0 && (
          <span className="critical-counter" role="status">
            {unacknowledgedCriticalCount} CRITICAL SOS ACTIVE
          </span>
        )}

        {audioBlocked && unacknowledgedCriticalCount > 0 && (
          <button type="button" className="btn-critical" onClick={onEnableAudio}>
            SOUND VIOLENT ALARM
          </button>
        )}

        {alarmPlaying && (
          <button type="button" className="btn-alarm-stop" onClick={onSilenceAlarm}>
            SILENCE ALARM
          </button>
        )}
      </div>
    </header>
  );
}
