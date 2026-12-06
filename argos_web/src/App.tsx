import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Megaphone,
  Home,
  Wallet,
  ShieldCheck,
  Menu,
  X,
  RefreshCw,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import type {
  SosRequest,
  CitizenReport,
  Advisory,
  Shelter,
  ReliefFund,
} from './types/database';
import { SosModule } from './components/SosModule';
import { ReportsModule } from './components/ReportsModule';
import { AdvisoriesModule } from './components/AdvisoriesModule';
import { SheltersModule } from './components/SheltersModule';
import { FundsModule } from './components/FundsModule';

type Tab = 'sos' | 'reports' | 'advisories' | 'shelters' | 'funds';

export function App() {
  const [tab, setTab] = useState<Tab>('sos');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [realtimeOk, setRealtimeOk] = useState(true);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [sosRequests, setSosRequests] = useState<SosRequest[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [funds, setFunds] = useState<ReliefFund[]>([]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const fetchAll = async () => {
    if (!supabase) {
      setLoading(false);
      setRealtimeOk(false);
      return;
    }
    try {
      const [s, r, a, sh, f] = await Promise.all([
        supabase.from('sos_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('citizen_reports').select('*').order('upvotes', { ascending: false }),
        supabase.from('advisories').select('*').order('created_at', { ascending: false }),
        supabase.from('shelters').select('*').order('updated_at', { ascending: false }),
        supabase.from('relief_funds').select('*').order('created_at', { ascending: false }),
      ]);
      if (s.data) setSosRequests(s.data as SosRequest[]);
      if (r.data) setReports(r.data as CitizenReport[]);
      if (a.data) setAdvisories(a.data as Advisory[]);
      if (sh.data) setShelters(sh.data as Shelter[]);
      if (f.data) setFunds(f.data as ReliefFund[]);
      setRealtimeOk(true);
    } catch {
      setRealtimeOk(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    if (!supabase) return;

    const channel = supabase
      .channel('argos-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sos_requests' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'citizen_reports' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'advisories' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shelters' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'relief_funds' }, fetchAll)
      .subscribe((status) => {
        setRealtimeOk(status === 'SUBSCRIBED');
      });

    return () => {
      supabase?.removeChannel(channel);
    };
  }, []);

  const handleUpdateSos = async (
    id: string,
    status: SosRequest['status'],
    assignedTeam: string
  ) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('sos_requests')
      .update({ status, assigned_team: assignedTeam })
      .eq('id', id);
    if (!error) showToast(`SOS updated (${status})`);
    fetchAll();
  };

  const handleUpdateReportStatus = async (id: string, status: CitizenReport['status']) => {
    if (!supabase) return;
    const { error } = await supabase.from('citizen_reports').update({ status }).eq('id', id);
    if (!error) showToast(`Report marked ${status.replace('_', ' ')}`);
    fetchAll();
  };

  const handleCreateAdvisory = async (payload: {
    title: string;
    message: string;
    severity: Advisory['severity'];
    area: string;
  }) => {
    if (!supabase) return;
    const { error } = await supabase.from('advisories').insert(payload);
    if (!error) showToast('Advisory published to mobile feed');
    fetchAll();
  };

  const handleCreateShelter = async (payload: {
    name: string;
    area: string;
    lat: number;
    lng: number;
    capacity: number;
  }) => {
    if (!supabase) return;
    const { error } = await supabase.from('shelters').insert({
      ...payload,
      occupied: 0,
      status: 'open',
      updated_at: new Date().toISOString(),
    });
    if (!error) showToast('Shelter camp added & synced');
    fetchAll();
  };

  const handleUpdateShelter = async (
    id: string,
    occupied: number,
    status: Shelter['status']
  ) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('shelters')
      .update({ occupied, status, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) showToast('Shelter updated & synced');
    fetchAll();
  };

  const handleCreateTransaction = async (payload: {
    type: ReliefFund['type'];
    amount: number;
    category: string;
    area: string;
    description: string;
  }) => {
    if (!supabase) return;
    const { error } = await supabase.from('relief_funds').insert(payload);
    if (!error) showToast('Relief fund entry recorded');
    fetchAll();
  };

  const navItems: { key: Tab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { key: 'sos', label: `SOS & Dispatch (${sosRequests.length})`, icon: AlertTriangle },
    { key: 'reports', label: `Civic Reports (${reports.length})`, icon: FileText },
    { key: 'advisories', label: `Advisories (${advisories.length})`, icon: Megaphone },
    { key: 'shelters', label: `Shelters (${shelters.length})`, icon: Home },
    { key: 'funds', label: 'Relief Funds', icon: Wallet },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#EAF2FA', color: '#0F172A' }}>
      <aside
        className={`argos-sidebar ${sidebarOpen ? 'open' : ''}`}
        style={{
          width: 252,
          background: '#FFFFFF',
          borderRight: '1px solid #E2E8F0',
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#0F2942', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={20} color="#2DD4BF" />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 17, color: '#0F2942' }}>Argos</div>
              <div style={{ fontSize: 11, color: '#287c78', fontWeight: 600 }}>Be Safe. Always.</div>
            </div>
          </div>
          {sidebarOpen && (
            <button onClick={() => setSidebarOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              <X size={20} color="#0F2942" />
            </button>
          )}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => {
                setTab(item.key);
                setSidebarOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 10,
                border: 'none',
                background: active ? (item.key === 'sos' ? '#FEF2F2' : '#CCFBF1') : 'transparent',
                color: active ? (item.key === 'sos' ? '#a40101' : '#0F5A63') : '#475569',
                fontWeight: active ? 700 : 500,
                fontSize: 13,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Icon size={17} />
              {item.label}
            </button>
          );
        })}
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="argos-mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              style={{ display: 'none', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <Menu size={22} color="#0F2942" />
            </button>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F2942' }}>
              Command Center · {navItems.find((n) => n.key === tab)?.label}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                padding: '5px 12px',
                borderRadius: 20,
                background: realtimeOk ? '#DCFCE7' : '#FEF3C7',
                color: realtimeOk ? '#166534' : '#92400E',
              }}
            >
              ● {realtimeOk ? 'Realtime Connected' : 'Offline / Reconnecting'}
            </span>
            <button onClick={fetchAll} className="argos-btn" style={{ background: '#0F2942' }} title="Refresh">
              <RefreshCw size={14} />
            </button>
          </div>
        </header>

        {!isSupabaseConfigured && (
          <div style={{ background: '#FEF3C7', color: '#92400E', padding: '10px 20px', fontSize: 13, fontWeight: 700 }}>
            ⚠ Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
          </div>
        )}

        {feedback && (
          <div style={{ background: '#287c78', color: '#FFFFFF', padding: '8px 20px', fontSize: 13, fontWeight: 700 }}>
            ✓ {feedback}
          </div>
        )}

        <main style={{ padding: 20, width: '100%' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>
              Loading Command Center data...
            </div>
          ) : (
            <>
              {tab === 'sos' && (
                <SosModule
                  sosRequests={sosRequests}
                  shelters={shelters}
                  onUpdateSos={handleUpdateSos}
                />
              )}
              {tab === 'reports' && (
                <ReportsModule
                  reports={reports}
                  onUpdateStatus={handleUpdateReportStatus}
                />
              )}
              {tab === 'advisories' && (
                <AdvisoriesModule
                  advisories={advisories}
                  onCreateAdvisory={handleCreateAdvisory}
                />
              )}
              {tab === 'shelters' && (
                <SheltersModule
                  shelters={shelters}
                  onCreateShelter={handleCreateShelter}
                  onUpdateShelter={handleUpdateShelter}
                />
              )}
              {tab === 'funds' && (
                <FundsModule
                  funds={funds}
                  onCreateTransaction={handleCreateTransaction}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
