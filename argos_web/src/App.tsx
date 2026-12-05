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
import { supabase } from './lib/supabase';
import { SosMap, type SosPin, type ShelterPin } from './components/SosMap';

type Tab = 'sos' | 'reports' | 'advisories' | 'shelters' | 'funds';

interface CitizenReport {
  id: string;
  category: string;
  description: string;
  photo_url?: string | null;
  status: 'open' | 'in_progress' | 'resolved';
  upvotes: number;
  created_at: string;
}

interface Advisory {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  area: string;
  created_at: string;
}

interface FundRow {
  id: string;
  type: 'donation' | 'expense';
  amount: number;
  category: string;
  area: string;
  description: string;
  created_at: string;
}

export function App() {
  const [tab, setTab] = useState<Tab>('sos');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [realtimeOk, setRealtimeOk] = useState(true);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [enlargedPhoto, setEnlargedPhoto] = useState<string | null>(null);

  const [sosList, setSosList] = useState<SosPin[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [shelters, setShelters] = useState<ShelterPin[]>([]);
  const [funds, setFunds] = useState<FundRow[]>([]);

  const [advTitle, setAdvTitle] = useState('');
  const [advMsg, setAdvMsg] = useState('');
  const [advSeverity, setAdvSeverity] = useState<'info' | 'warning' | 'critical'>('warning');
  const [advArea, setAdvArea] = useState('All Wards');

  const [fundType, setFundType] = useState<'donation' | 'expense'>('expense');
  const [fundAmount, setFundAmount] = useState('');
  const [fundCategory, setFundCategory] = useState('Food');
  const [fundArea, setFundArea] = useState('Shivajinagar');
  const [fundDesc, setFundDesc] = useState('');

  // Shelter form
  const [shName, setShName] = useState('');
  const [shArea, setShArea] = useState('Bengaluru');
  const [shLat, setShLat] = useState('12.9716');
  const [shLng, setShLng] = useState('77.5946');
  const [shCap, setShCap] = useState('150');

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const fetchAll = async () => {
    try {
      const [s, r, a, sh, f] = await Promise.all([
        supabase.from('sos_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('citizen_reports').select('*').order('upvotes', { ascending: false }),
        supabase.from('advisories').select('*').order('created_at', { ascending: false }),
        supabase.from('shelters').select('*').order('name', { ascending: true }),
        supabase.from('relief_funds').select('*').order('created_at', { ascending: false }),
      ]);
      if (s.data) setSosList(s.data as SosPin[]);
      if (r.data) setReports(r.data as CitizenReport[]);
      if (a.data) setAdvisories(a.data as Advisory[]);
      if (sh.data) setShelters(sh.data as ShelterPin[]);
      if (f.data) setFunds(f.data as FundRow[]);
      setRealtimeOk(true);
    } catch {
      setRealtimeOk(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const channel = supabase
      .channel('web-command-center')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sos_requests' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'citizen_reports' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'advisories' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shelters' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'relief_funds' }, fetchAll)
      .subscribe((status) => {
        setRealtimeOk(status === 'SUBSCRIBED');
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const activeSos = sosList.filter((s) => s.status === 'new');
  const dispatchedSos = sosList.filter((s) => s.status === 'dispatched');
  const resolvedSos = sosList.filter((s) => s.status === 'resolved');
  const unassignedSos = activeSos.filter((s) => !s.assigned_team);

  const assignTeam = async (id: string, team: string) => {
    const { error } = await supabase
      .from('sos_requests')
      .update({ assigned_team: team, status: 'dispatched' })
      .eq('id', id);
    if (!error) showToast(`Dispatched ${team}`);
    fetchAll();
  };

  const updateSosStatus = async (id: string, status: 'new' | 'dispatched' | 'resolved') => {
    if (status === 'resolved' && !window.confirm('Mark this SOS as resolved?')) return;
    const { error } = await supabase.from('sos_requests').update({ status }).eq('id', id);
    if (!error) showToast(`SOS marked ${status}`);
    fetchAll();
  };

  const updateReportStatus = async (id: string, status: 'open' | 'in_progress' | 'resolved') => {
    const { error } = await supabase.from('citizen_reports').update({ status }).eq('id', id);
    if (!error) showToast(`Report updated to ${status.replace('_', ' ')}`);
    fetchAll();
  };

  const publishAdvisory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!advTitle.trim() || !advMsg.trim()) return;
    const { error } = await supabase.from('advisories').insert({
      title: advTitle.trim(),
      message: advMsg.trim(),
      severity: advSeverity,
      area: advArea.trim() || 'All Wards',
    });
    if (!error) {
      setAdvTitle('');
      setAdvMsg('');
      showToast('Advisory published to mobile feed');
      fetchAll();
    }
  };

  const toggleShelterStatus = async (sh: ShelterPin) => {
    const next = sh.status === 'open' ? 'full' : 'open';
    const { error } = await supabase.from('shelters').update({ status: next }).eq('id', sh.id);
    if (!error) showToast(`${sh.name} marked ${next.toUpperCase()}`);
    fetchAll();
  };

  const addShelter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shName.trim()) return;
    const { error } = await supabase.from('shelters').insert({
      name: shName.trim(),
      area: shArea.trim() || 'Bengaluru',
      lat: Number(shLat) || 12.9716,
      lng: Number(shLng) || 77.5946,
      capacity: Number(shCap) || 100,
      occupied: 0,
      status: 'open',
    });
    if (!error) {
      setShName('');
      showToast('Shelter added to map & synced to mobile');
      fetchAll();
    }
  };

  const addFundEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(fundAmount);
    if (!amt || amt <= 0) return;
    const { error } = await supabase.from('relief_funds').insert({
      type: fundType,
      amount: amt,
      category: fundCategory,
      area: fundArea,
      description: fundDesc.trim() || fundCategory,
    });
    if (!error) {
      setFundAmount('');
      setFundDesc('');
      showToast('Fund entry recorded');
      fetchAll();
    }
  };

  const totalReceived = funds
    .filter((f) => f.type === 'donation')
    .reduce((sum, f) => sum + Number(f.amount), 0);
  const totalSpent = funds
    .filter((f) => f.type === 'expense')
    .reduce((sum, f) => sum + Number(f.amount), 0);

  const navItems: { key: Tab; label: string; icon: any }[] = [
    { key: 'sos', label: `SOS & Dispatch (${sosList.length})`, icon: AlertTriangle },
    { key: 'reports', label: `Civic Reports (${reports.length})`, icon: FileText },
    { key: 'advisories', label: `Advisories (${advisories.length})`, icon: Megaphone },
    { key: 'shelters', label: `Shelters (${shelters.length})`, icon: Home },
    { key: 'funds', label: 'Relief Funds', icon: Wallet },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#EAF2FA', fontFamily: 'system-ui, sans-serif', color: '#0F172A' }}>
      {/* Left Sidebar */}
      <aside
        style={{
          width: 248,
          background: '#FFFFFF',
          borderRight: '1px solid #E2E8F0',
          color: '#0F2942',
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
              <div style={{ fontSize: 11, color: '#0D9488', fontWeight: 600 }}>Be Safe. Always.</div>
            </div>
          </div>
          {sidebarOpen && (
            <button onClick={() => setSidebarOpen(false)} style={{ background: 'none', border: 'none', color: '#0F2942', cursor: 'pointer' }}>
              <X size={20} />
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
                color: active ? (item.key === 'sos' ? '#DC2626' : '#0F5A63') : '#475569',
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

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ background: '#FFF', borderBottom: '1px solid #E2E8F0', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'none' }}>
              <Menu size={22} />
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
              ● {realtimeOk ? 'Realtime Connected' : 'Reconnecting...'}
            </span>
            <button onClick={fetchAll} style={btnStyle('#0F2942')} title="Refresh">
              <RefreshCw size={14} />
            </button>
          </div>
        </header>

        {feedback && (
          <div style={{ background: '#0D9488', color: '#FFF', padding: '8px 24px', fontSize: 13, fontWeight: 700 }}>
            ✓ {feedback}
          </div>
        )}

        <main style={{ padding: 20, width: '100%', boxSizing: 'border-box' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>Loading live data...</div>
          ) : (
            <>
              {tab === 'sos' && (
                <div style={{ display: 'grid', gap: 18 }}>
                  {/* KPI Strip */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                    {[
                      { label: 'Active SOS', val: activeSos.length, bg: '#DC2626' },
                      { label: 'Dispatched', val: dispatchedSos.length, bg: '#D97706' },
                      { label: 'Resolved', val: resolvedSos.length, bg: '#16A34A' },
                      { label: 'Unattended Gaps', val: unassignedSos.length, bg: '#0F2942' },
                    ].map((k) => (
                      <div key={k.label} style={{ background: '#FFF', borderRadius: 16, padding: 16, border: '1px solid #E2E8F0', boxShadow: '0 2px 8px rgba(15,41,66,0.05)' }}>
                        <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>{k.label}</div>
                        <div style={{ fontSize: 28, fontWeight: 900, color: k.bg, marginTop: 4 }}>{k.val}</div>
                      </div>
                    ))}
                  </div>

                  {unassignedSos.length > 0 && (
                    <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', padding: 14, borderRadius: 14, color: '#991B1B', fontWeight: 700 }}>
                      ⚠ Coverage Gap Alert: {unassignedSos.length} active SOS request(s) have no rescue team assigned!
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 18, alignItems: 'start' }}>
                    <SosMap sosList={sosList} shelters={shelters} />

                    <div style={cardStyle}>
                      <h3 style={{ marginTop: 0, color: '#0F2942' }}>Incoming SOS Queue</h3>
                      {sosList.length === 0 ? (
                        <div style={{ color: '#64748B', fontSize: 14 }}>No SOS requests yet.</div>
                      ) : (
                        sosList.map((s) => (
                          <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #F1F5F9', gap: 12, flexWrap: 'wrap' }}>
                            <div>
                              <strong style={{ color: '#0F2942' }}>{s.category}</strong> ·{' '}
                              <span style={{ fontSize: 12, color: '#64748B' }}>
                                {s.lat.toFixed(4)}, {s.lng.toFixed(4)} · Via {s.source.toUpperCase()} · {new Date(s.created_at).toLocaleTimeString()}
                              </span>
                              <div style={{ fontSize: 12, color: '#0D9488', marginTop: 2, fontWeight: 600 }}>
                                Status: {s.status.toUpperCase()} · Team: {s.assigned_team || 'Unassigned'}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 8 }}>
                              {!s.assigned_team && (
                                <button onClick={() => assignTeam(s.id, 'Alpha Rescue')} style={btnStyle('#0F2942')}>
                                  Dispatch Alpha
                                </button>
                              )}
                              {s.status !== 'resolved' && (
                                <button onClick={() => updateSosStatus(s.id, 'resolved')} style={btnStyle('#16A34A')}>
                                  Mark Resolved
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'reports' && (
                <div style={{ display: 'grid', gap: 14 }}>
                  {reports.map((r) => (
                    <div key={r.id} style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, color: '#0F2942' }}>
                          {r.category} · <span style={{ color: '#DC2626' }}>♥ {r.upvotes}</span>
                        </div>
                        <p style={{ margin: '6px 0', color: '#475569', fontSize: 14 }}>{r.description}</p>
                        {r.photo_url && (
                          <img
                            src={r.photo_url}
                            alt="Report"
                            onClick={() => setEnlargedPhoto(r.photo_url!)}
                            style={{ maxHeight: 110, borderRadius: 10, marginTop: 6, cursor: 'pointer', border: '1px solid #E2E8F0' }}
                          />
                        )}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {(['open', 'in_progress', 'resolved'] as const).map((st) => (
                          <button
                            key={st}
                            onClick={() => updateReportStatus(r.id, st)}
                            style={btnStyle(r.status === st ? '#0F2942' : '#94A3B8')}
                          >
                            {st.replace('_', ' ').toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'advisories' && (
                <div style={{ display: 'grid', gap: 18 }}>
                  <form onSubmit={publishAdvisory} style={{ ...cardStyle, display: 'grid', gap: 10 }}>
                    <h3 style={{ margin: 0, color: '#0F2942' }}>Broadcast Official Advisory</h3>
                    <input placeholder="Title" value={advTitle} onChange={(e) => setAdvTitle(e.target.value)} style={inputStyle} />
                    <textarea placeholder="Message..." value={advMsg} onChange={(e) => setAdvMsg(e.target.value)} style={inputStyle} />
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <select value={advSeverity} onChange={(e) => setAdvSeverity(e.target.value as any)} style={inputStyle}>
                        <option value="info">Info</option>
                        <option value="warning">Warning</option>
                        <option value="critical">Critical</option>
                      </select>
                      <input placeholder="Area / Ward" value={advArea} onChange={(e) => setAdvArea(e.target.value)} style={inputStyle} />
                      <button type="submit" style={btnStyle('#0F2942')}>Publish Advisory</button>
                    </div>
                  </form>
                  {advisories.map((a) => (
                    <div key={a.id} style={cardStyle}>
                      <strong style={{ color: '#0F2942' }}>{a.title}</strong>{' '}
                      <span style={{ fontSize: 11, fontWeight: 700, color: a.severity === 'critical' ? '#DC2626' : '#0D9488' }}>
                        ({a.severity.toUpperCase()} · {a.area})
                      </span>
                      <p style={{ margin: '6px 0 0', color: '#475569', fontSize: 14 }}>{a.message}</p>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'shelters' && (
                <div style={{ display: 'grid', gap: 18 }}>
                  <SosMap sosList={[]} shelters={shelters} />

                  <form onSubmit={addShelter} style={{ ...cardStyle, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <input placeholder="Shelter / Camp Name" value={shName} onChange={(e) => setShName(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
                    <input placeholder="Area" value={shArea} onChange={(e) => setShArea(e.target.value)} style={inputStyle} />
                    <input placeholder="Lat" value={shLat} onChange={(e) => setShLat(e.target.value)} style={{ ...inputStyle, width: 90 }} />
                    <input placeholder="Lng" value={shLng} onChange={(e) => setShLng(e.target.value)} style={{ ...inputStyle, width: 90 }} />
                    <input placeholder="Capacity" type="number" value={shCap} onChange={(e) => setShCap(e.target.value)} style={{ ...inputStyle, width: 90 }} />
                    <button type="submit" style={btnStyle('#0F2942')}>+ Add Camp</button>
                  </form>

                  {shelters.length === 0 ? (
                    <div style={{ ...cardStyle, textAlign: 'center', color: '#64748B', padding: 32 }}>
                      No shelters listed yet. Use the form above to add your first relief camp.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                    {shelters.map((sh) => {
                      const pct = sh.capacity > 0 ? Math.min(100, Math.round((sh.occupied / sh.capacity) * 100)) : 0;
                      return (
                        <div key={sh.id} style={cardStyle}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong style={{ color: '#0F2942' }}>{sh.name}</strong>
                            <button onClick={() => toggleShelterStatus(sh)} style={btnStyle(sh.status === 'open' ? '#16A34A' : '#DC2626')}>
                              {sh.status.toUpperCase()}
                            </button>
                          </div>
                          <div style={{ fontSize: 13, color: '#64748B', marginTop: 4 }}>
                            {sh.area} · {sh.occupied}/{sh.capacity} occupied ({pct}%)
                          </div>
                          <div style={{ height: 8, background: '#E2E8F0', borderRadius: 4, marginTop: 10, overflow: 'hidden' }}>
                            <div style={{ height: 8, width: `${pct}%`, background: sh.status === 'open' ? '#0D9488' : '#DC2626' }} />
                          </div>
                        </div>
                      );
                    })}
                    </div>
                  )}
                </div>
              )}

              {tab === 'funds' && (
                <div style={{ display: 'grid', gap: 18 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                    <div style={{ background: '#0F2942', color: '#FFF', padding: 18, borderRadius: 16 }}>
                      <div style={{ fontSize: 12, color: '#CBD5E1' }}>Total Received</div>
                      <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>₹{totalReceived.toLocaleString('en-IN')}</div>
                    </div>
                    <div style={{ background: '#0D9488', color: '#FFF', padding: 18, borderRadius: 16 }}>
                      <div style={{ fontSize: 12, color: '#CCFBF1' }}>Total Spent</div>
                      <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>₹{totalSpent.toLocaleString('en-IN')}</div>
                    </div>
                    <div style={{ ...cardStyle }}>
                      <div style={{ fontSize: 12, color: '#64748B' }}>Remaining Balance</div>
                      <div style={{ fontSize: 26, fontWeight: 900, color: '#0F2942', marginTop: 4 }}>
                        ₹{(totalReceived - totalSpent).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>

                  <form onSubmit={addFundEntry} style={{ ...cardStyle, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <select value={fundType} onChange={(e) => setFundType(e.target.value as any)} style={inputStyle}>
                      <option value="expense">Expense</option>
                      <option value="donation">Donation</option>
                    </select>
                    <input placeholder="Amount (₹)" type="number" value={fundAmount} onChange={(e) => setFundAmount(e.target.value)} style={inputStyle} />
                    <select value={fundCategory} onChange={(e) => setFundCategory(e.target.value)} style={inputStyle}>
                      <option value="Food">Food</option>
                      <option value="Medical">Medical</option>
                      <option value="Shelter">Shelter</option>
                      <option value="Infrastructure">Infrastructure</option>
                    </select>
                    <input placeholder="Area" value={fundArea} onChange={(e) => setFundArea(e.target.value)} style={inputStyle} />
                    <input placeholder="Description" value={fundDesc} onChange={(e) => setFundDesc(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
                    <button type="submit" style={btnStyle('#0F2942')}>Add Entry</button>
                  </form>

                  <div style={cardStyle}>
                    <h3 style={{ marginTop: 0, color: '#0F2942' }}>Recent Transactions</h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                      <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid #E2E8F0', color: '#64748B' }}>
                          <th style={{ padding: '8px 4px' }}>Type</th>
                          <th style={{ padding: '8px 4px' }}>Category</th>
                          <th style={{ padding: '8px 4px' }}>Area</th>
                          <th style={{ padding: '8px 4px' }}>Description</th>
                          <th style={{ padding: '8px 4px', textAlign: 'right' }}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {funds.map((f) => (
                          <tr key={f.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                            <td style={{ padding: '10px 4px', fontWeight: 700, color: f.type === 'donation' ? '#16A34A' : '#DC2626' }}>
                              {f.type.toUpperCase()}
                            </td>
                            <td style={{ padding: '10px 4px' }}>{f.category}</td>
                            <td style={{ padding: '10px 4px' }}>{f.area}</td>
                            <td style={{ padding: '10px 4px', color: '#475569' }}>{f.description}</td>
                            <td style={{ padding: '10px 4px', textAlign: 'right', fontWeight: 700 }}>
                              {f.type === 'donation' ? '+' : '-'}₹{Number(f.amount).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Enlarged Photo Modal */}
      {enlargedPhoto && (
        <div
          onClick={() => setEnlargedPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 20,
          }}
        >
          <img src={enlargedPhoto} alt="Enlarged report" style={{ maxWidth: '90%', maxHeight: '85vh', borderRadius: 14 }} />
        </div>
      )}
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  borderRadius: 16,
  padding: 18,
  border: '1px solid #E2E8F0',
  boxShadow: '0 2px 8px rgba(15,41,66,0.05)',
};

const btnStyle = (bg: string): React.CSSProperties => ({
  background: bg,
  color: '#FFF',
  border: 'none',
  padding: '8px 14px',
  borderRadius: 10,
  fontWeight: 700,
  fontSize: 12,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
});

const inputStyle: React.CSSProperties = {
  padding: '9px 12px',
  borderRadius: 10,
  border: '1px solid #CBD5E1',
  fontSize: 13,
};

export default App;
