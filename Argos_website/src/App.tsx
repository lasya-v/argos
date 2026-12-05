import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  ClipboardList,
  DollarSign,
  LayoutDashboard,
  Megaphone,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type {
  Advisory,
  AdvisorySeverity,
  CitizenReport,
  FundTransactionType,
  ReliefFund,
  ReportStatus,
  Shelter,
  ShelterStatus,
  SosRequest,
  SosStatus,
} from './types/database';
import { SosModule } from './components/SosModule';
import { ReportsModule } from './components/ReportsModule';
import { AdvisoriesModule } from './components/AdvisoriesModule';
import { SheltersModule } from './components/SheltersModule';
import { FundsModule } from './components/FundsModule';

type TabKey = 'overview' | 'sos' | 'reports' | 'advisories' | 'shelters' | 'funds';

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [sosRequests, setSosRequests] = useState<SosRequest[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [funds, setFunds] = useState<ReliefFund[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError(null);
    try {
      const [sosRes, repRes, advRes, shRes, fundRes] = await Promise.all([
        supabase.from('sos_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('citizen_reports').select('*').order('created_at', { ascending: false }),
        supabase.from('advisories').select('*').order('created_at', { ascending: false }),
        supabase.from('shelters').select('*').order('updated_at', { ascending: false }),
        supabase.from('relief_funds').select('*').order('created_at', { ascending: false }),
      ]);

      const firstError =
        sosRes.error || repRes.error || advRes.error || shRes.error || fundRes.error;
      if (firstError) {
        throw new Error(firstError.message);
      }

      setSosRequests((sosRes.data as SosRequest[]) ?? []);
      setReports((repRes.data as CitizenReport[]) ?? []);
      setAdvisories((advRes.data as Advisory[]) ?? []);
      setShelters((shRes.data as Shelter[]) ?? []);
      setFunds((fundRes.data as ReliefFund[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data from Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    void fetchAll();

    const channel = supabase
      .channel('argos-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sos_requests' }, () => {
        void fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'citizen_reports' }, () => {
        void fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'advisories' }, () => {
        void fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shelters' }, () => {
        void fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'relief_funds' }, () => {
        void fetchAll();
      })
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [fetchAll]);

  const handleUpdateSos = async (
    id: string,
    status: SosStatus,
    assignedTeam: string | null
  ) => {
    if (!supabase) return;
    const { error: updateErr } = await supabase
      .from('sos_requests')
      .update({ status, assigned_team: assignedTeam })
      .eq('id', id);
    if (updateErr) {
      setError(updateErr.message);
      return;
    }
    await fetchAll();
  };

  const handleUpdateReportStatus = async (id: string, status: ReportStatus) => {
    if (!supabase) return;
    const { error: updateErr } = await supabase
      .from('citizen_reports')
      .update({ status })
      .eq('id', id);
    if (updateErr) {
      setError(updateErr.message);
      return;
    }
    await fetchAll();
  };

  const handleCreateAdvisory = async (payload: {
    title: string;
    message: string;
    severity: AdvisorySeverity;
    area: string;
  }) => {
    if (!supabase) return;
    const { error: insertErr } = await supabase.from('advisories').insert(payload);
    if (insertErr) {
      setError(insertErr.message);
      return;
    }
    await fetchAll();
  };

  const handleUpdateShelter = async (
    id: string,
    occupied: number,
    status: ShelterStatus
  ) => {
    if (!supabase) return;
    const { error: updateErr } = await supabase
      .from('shelters')
      .update({ occupied, status, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (updateErr) {
      setError(updateErr.message);
      return;
    }
    await fetchAll();
  };

  const handleCreateTransaction = async (payload: {
    type: FundTransactionType;
    amount: number;
    category: string;
    area: string | null;
    description: string | null;
  }) => {
    if (!supabase) return;
    const { error: insertErr } = await supabase.from('relief_funds').insert(payload);
    if (insertErr) {
      setError(insertErr.message);
      return;
    }
    await fetchAll();
  };

  const newSosCount = sosRequests.filter((r) => r.status === 'new').length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const openSheltersCount = shelters.filter((s) => s.status === 'open').length;
  const totalDonations = funds
    .filter((f) => f.type === 'donation')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const totalExpenses = funds
    .filter((f) => f.type === 'expense')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <ShieldAlert size={26} color="#8bafc4" />
          <div>
            <div className="brand-title">ARGOS</div>
            <div className="brand-subtitle">Government Command</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <span className="nav-btn-left">
              <LayoutDashboard size={18} />
              Overview
            </span>
          </button>

          <button
            type="button"
            className={`nav-btn ${activeTab === 'sos' ? 'active' : ''}`}
            onClick={() => setActiveTab('sos')}
          >
            <span className="nav-btn-left">
              <Radio size={18} />
              SOS &amp; Dispatch
            </span>
            {newSosCount > 0 && <span className="nav-badge">{newSosCount}</span>}
          </button>

          <button
            type="button"
            className={`nav-btn ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <span className="nav-btn-left">
              <ClipboardList size={18} />
              Civic Reports
            </span>
            {openReportsCount > 0 && <span className="nav-badge">{openReportsCount}</span>}
          </button>

          <button
            type="button"
            className={`nav-btn ${activeTab === 'advisories' ? 'active' : ''}`}
            onClick={() => setActiveTab('advisories')}
          >
            <span className="nav-btn-left">
              <Megaphone size={18} />
              Advisories
            </span>
          </button>

          <button
            type="button"
            className={`nav-btn ${activeTab === 'shelters' ? 'active' : ''}`}
            onClick={() => setActiveTab('shelters')}
          >
            <span className="nav-btn-left">
              <Building2 size={18} />
              Shelters
            </span>
          </button>

          <button
            type="button"
            className={`nav-btn ${activeTab === 'funds' ? 'active' : ''}`}
            onClick={() => setActiveTab('funds')}
          >
            <span className="nav-btn-left">
              <DollarSign size={18} />
              Relief Funds
            </span>
          </button>
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">ARGOS — Government Web Command Center</h1>
          <span className={`status-pill ${isSupabaseConfigured ? '' : 'offline'}`}>
            {isSupabaseConfigured ? 'Supabase Connected' : 'Env Not Configured'}
          </span>
        </header>

        <div className="page-body">
          {!isSupabaseConfigured && (
            <div className="alert-banner">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Supabase environment variables not configured.</strong> Create{' '}
                <code>.env.local</code> with <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> (see <code>.env.example</code>) to
                connect to the shared database.
              </div>
            </div>
          )}

          {error && (
            <div className="alert-banner error">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Database Error:</strong> {error}
              </div>
            </div>
          )}

          {loading ? (
            <div className="card">
              <div className="empty-state">Loading command center data...</div>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div className="stats-grid">
                    <div className="stat-card">
                      <span className="stat-label">Active SOS (New)</span>
                      <span className="stat-value">{newSosCount}</span>
                      <span className="stat-sub">{sosRequests.length} total requests</span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">Open Civic Reports</span>
                      <span className="stat-value">{openReportsCount}</span>
                      <span className="stat-sub">{reports.length} total reports</span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">Open Shelters</span>
                      <span className="stat-value">{openSheltersCount}</span>
                      <span className="stat-sub">{shelters.length} total shelters</span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">Relief Fund Balance</span>
                      <span className="stat-value">
                        ₹{(totalDonations - totalExpenses).toLocaleString()}
                      </span>
                      <span className="stat-sub">
                        ₹{totalDonations.toLocaleString()} raised
                      </span>
                    </div>
                  </div>

                  <div className="card">
                    <h2 className="card-title">Quick Navigation</h2>
                    <p className="stat-sub">
                      Select a module from the sidebar to monitor SOS requests, update civic report
                      statuses, publish advisories, manage shelters, or record relief funds.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'sos' && (
                <SosModule requests={sosRequests} onUpdateSos={handleUpdateSos} />
              )}

              {activeTab === 'reports' && (
                <ReportsModule
                  reports={reports}
                  onUpdateStatus={handleUpdateReportStatus}
                />
              )}

              {activeTab === 'advisories' && (
                <AdvisoriesModule
                  advisories={advisories}
                  onCreateAdvisory={handleCreateAdvisory}
                />
              )}

              {activeTab === 'shelters' && (
                <SheltersModule
                  shelters={shelters}
                  onUpdateShelter={handleUpdateShelter}
                />
              )}

              {activeTab === 'funds' && (
                <FundsModule
                  funds={funds}
                  onCreateTransaction={handleCreateTransaction}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
