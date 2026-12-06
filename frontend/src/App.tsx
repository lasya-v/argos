import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiClient } from './api/client';
import { alarmEngine } from './audio/alarmEngine';
import { FeedColumn } from './components/FeedColumn';
import { FundsColumn } from './components/FundsColumn';
import { HeaderBar } from './components/HeaderBar';
import { ReportsColumn } from './components/ReportsColumn';
import type {
  AlertSeverity,
  CitizenReport,
  FundAllocation,
  ReportStatus,
  SosAlert
} from './types';

export function App() {
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [funds, setFunds] = useState<FundAllocation[]>([]);
  const [feedFilter, setFeedFilter] = useState<ReportStatus | 'ALL'>('ALL');

  const [liveConnected, setLiveConnected] = useState(false);
  const [alarmPlaying, setAlarmPlaying] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [manualSilence, setManualSilence] = useState(false);

  const feedFilterRef = useRef<ReportStatus | 'ALL'>(feedFilter);
  feedFilterRef.current = feedFilter;

  const loadAllData = useCallback(async (statusFilter: ReportStatus | 'ALL') => {
    const [alertsRes, reportsRes, fundsRes] = await Promise.all([
      apiClient.listAlerts(),
      apiClient.listReports(statusFilter),
      apiClient.listFunds()
    ]);
    setAlerts(alertsRes.alerts);
    setReports(reportsRes.reports);
    setFunds(fundsRes.funds);
  }, []);

  // Fetch initial portal data & subscribe to real-time SSE updates
  useEffect(() => {
    void loadAllData(feedFilterRef.current);

    const es = new EventSource('/api/events');

    es.addEventListener('connected', () => {
      setLiveConnected(true);
    });

    es.addEventListener('alert:created', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as { payload: SosAlert };
        const incoming = parsed.payload;
        setAlerts((prev) => [incoming, ...prev.filter((a) => a.id !== incoming.id)]);
        if (!incoming.acknowledged && incoming.severity === 'critical') {
          setManualSilence(false);
        }
      } catch {
        void apiClient.listAlerts().then((r) => setAlerts(r.alerts));
      }
    });

    es.addEventListener('alert:acknowledged', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as { payload: SosAlert };
        const updated = parsed.payload;
        setAlerts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      } catch {
        void apiClient.listAlerts().then((r) => setAlerts(r.alerts));
      }
    });

    es.addEventListener('report:created', () => {
      void apiClient.listReports(feedFilterRef.current).then((r) => setReports(r.reports));
    });

    es.addEventListener('report:updated', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as { payload: CitizenReport };
        const updated = parsed.payload;
        setReports((prev) => {
          const active = feedFilterRef.current;
          if (active !== 'ALL' && updated.status !== active) {
            return prev.filter((r) => r.id !== updated.id);
          }
          const exists = prev.some((r) => r.id === updated.id);
          return exists
            ? prev.map((r) => (r.id === updated.id ? updated : r))
            : [updated, ...prev];
        });
      } catch {
        void apiClient.listReports(feedFilterRef.current).then((r) => setReports(r.reports));
      }
    });

    es.addEventListener('fund:changed', () => {
      void apiClient.listFunds().then((r) => setFunds(r.funds));
    });

    es.onerror = () => {
      setLiveConnected(false);
    };

    return () => {
      es.close();
      setLiveConnected(false);
      alarmEngine.stop();
    };
  }, [loadAllData]);

  // Reload feed when filter changes
  const handleFilterChange = useCallback(async (nextFilter: ReportStatus | 'ALL') => {
    setFeedFilter(nextFilter);
    const res = await apiClient.listReports(nextFilter);
    setReports(res.reports);
  }, []);

  const unacknowledgedCriticalCount = useMemo(
    () => alerts.filter((a) => !a.acknowledged && a.severity === 'critical').length,
    [alerts]
  );

  // Unlock browser Web Audio on the first user interaction anywhere in the portal
  useEffect(() => {
    const unlockOnGesture = () => {
      void alarmEngine.unlockAudio().then((unlocked) => {
        if (unlocked && unacknowledgedCriticalCount > 0 && !manualSilence) {
          void alarmEngine.start().then((started) => {
            setAlarmPlaying(started);
            setAudioBlocked(!started);
          });
        }
      });
    };

    window.addEventListener('pointerdown', unlockOnGesture, { once: true });
    window.addEventListener('keydown', unlockOnGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, [unacknowledgedCriticalCount, manualSilence]);

  // Synchronize Violent Red Alarm audio state with unacknowledged critical SOS alerts
  useEffect(() => {
    if (unacknowledgedCriticalCount > 0 && !manualSilence) {
      void alarmEngine.start().then((started) => {
        setAlarmPlaying(started);
        setAudioBlocked(!started);
      });
    } else {
      alarmEngine.stop();
      setAlarmPlaying(false);
      if (unacknowledgedCriticalCount === 0) {
        setAudioBlocked(false);
        setManualSilence(false);
      }
    }
  }, [unacknowledgedCriticalCount, manualSilence]);

  const handleEnableAudio = useCallback(async () => {
    const unlocked = await alarmEngine.unlockAudio();
    if (unlocked && unacknowledgedCriticalCount > 0) {
      setManualSilence(false);
      const started = await alarmEngine.start();
      setAlarmPlaying(started);
      setAudioBlocked(!started);
    }
  }, [unacknowledgedCriticalCount]);

  const handleSilenceAlarm = useCallback(() => {
    setManualSilence(true);
    alarmEngine.stop();
    setAlarmPlaying(false);
  }, []);

  const handleAcknowledgeAlert = useCallback(async (id: string) => {
    const { alert } = await apiClient.acknowledgeAlert(id);
    setAlerts((prev) => prev.map((a) => (a.id === alert.id ? alert : a)));
  }, []);

  const handleSimulateAlert = useCallback(
    async (payload: {
      alert_type: string;
      message: string;
      severity: AlertSeverity;
      lat: number;
      lng: number;
      citizen_name?: string;
    }) => {
      const { alert } = await apiClient.simulateAlert(payload);
      setAlerts((prev) => [alert, ...prev.filter((a) => a.id !== alert.id)]);
      if (alert.severity === 'critical') {
        setManualSilence(false);
      }
    },
    []
  );

  const handleStatusChange = useCallback(async (reportId: string, status: ReportStatus) => {
    const { report } = await apiClient.updateReportStatus(reportId, status);
    setReports((prev) => {
      if (feedFilterRef.current !== 'ALL' && report.status !== feedFilterRef.current) {
        return prev.filter((r) => r.id !== report.id);
      }
      return prev.map((r) => (r.id === report.id ? report : r));
    });
  }, []);

  const handleCreateFund = useCallback(
    async (payload: {
      category_name: string;
      description: string;
      allocated_amount: number;
      color_hex: string;
    }) => {
      const { fund } = await apiClient.createFund(payload);
      setFunds((prev) => [...prev, fund]);
    },
    []
  );

  const handleUpdateFund = useCallback(
    async (
      id: string,
      payload: {
        category_name?: string;
        description?: string;
        allocated_amount?: number;
        color_hex?: string;
      }
    ) => {
      const { fund } = await apiClient.updateFund(id, payload);
      setFunds((prev) => prev.map((f) => (f.id === fund.id ? fund : f)));
    },
    []
  );

  const handleDeleteFund = useCallback(async (id: string) => {
    await apiClient.deleteFund(id);
    setFunds((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return (
    <div className="portal-root">
      <HeaderBar
        liveConnected={liveConnected}
        unacknowledgedCriticalCount={unacknowledgedCriticalCount}
        alarmPlaying={alarmPlaying}
        audioBlocked={audioBlocked}
        onEnableAudio={handleEnableAudio}
        onSilenceAlarm={handleSilenceAlarm}
      />

      <main className="portal-grid">
        <ReportsColumn
          alerts={alerts}
          alarmPlaying={alarmPlaying || unacknowledgedCriticalCount > 0}
          onAcknowledge={handleAcknowledgeAlert}
          onSimulateAlert={handleSimulateAlert}
        />

        <FeedColumn
          reports={reports}
          activeFilter={feedFilter}
          onFilterChange={handleFilterChange}
          onStatusChange={handleStatusChange}
        />

        <FundsColumn
          funds={funds}
          onCreateFund={handleCreateFund}
          onUpdateFund={handleUpdateFund}
          onDeleteFund={handleDeleteFund}
        />
      </main>
    </div>
  );
}

export default App;
