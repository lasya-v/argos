import React, { useState } from 'react';
import type { ReliefFund } from '../types/database';

interface FundsModuleProps {
  funds: ReliefFund[];
  onCreateTransaction: (payload: {
    type: ReliefFund['type'];
    amount: number;
    category: string;
    area: string;
    description: string;
  }) => Promise<void>;
}

const EXPENSE_CATEGORIES = [
  { name: 'Food', color: '#df6e2d' },
  { name: 'Medical', color: '#2563EB' },
  { name: 'Shelter', color: '#287c78' },
  { name: 'Infrastructure', color: '#64748B' },
];

export const FundsModule: React.FC<FundsModuleProps> = ({
  funds,
  onCreateTransaction,
}) => {
  const [type, setType] = useState<ReliefFund['type']>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [area, setArea] = useState('Shivajinagar');
  const [description, setDescription] = useState('');

  const totalDonations = funds
    .filter((f) => f.type === 'donation')
    .reduce((sum, f) => sum + Number(f.amount), 0);
  const totalExpenses = funds
    .filter((f) => f.type === 'expense')
    .reduce((sum, f) => sum + Number(f.amount), 0);
  const balance = totalDonations - totalExpenses;

  const expenseByCategory = funds
    .filter((f) => f.type === 'expense')
    .reduce<Record<string, number>>((acc, f) => {
      acc[f.category] = (acc[f.category] || 0) + Number(f.amount);
      return acc;
    }, {});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    await onCreateTransaction({
      type,
      amount: amt,
      category,
      area: area.trim() || 'Central',
      description: description.trim() || category,
    });
    setAmount('');
    setDescription('');
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        <div style={{ background: '#0F2942', color: '#FFF', padding: 18, borderRadius: 16 }}>
          <div style={{ fontSize: 12, color: '#CBD5E1' }}>Total Received</div>
          <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>
            ₹{totalDonations.toLocaleString('en-IN')}
          </div>
        </div>
        <div style={{ background: '#287c78', color: '#FFF', padding: 18, borderRadius: 16 }}>
          <div style={{ fontSize: 12, color: '#CCFBF1' }}>Total Spent</div>
          <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>
            ₹{totalExpenses.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="argos-card">
          <div style={{ fontSize: 12, color: '#64748B' }}>Remaining Balance</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#0F2942', marginTop: 4 }}>
            ₹{balance.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="argos-card">
        <h3 style={{ marginTop: 0, color: '#0F2942' }}>Spending by Category</h3>
        <div style={{ display: 'grid', gap: 12 }}>
          {EXPENSE_CATEGORIES.map((cat) => {
            const catSum = expenseByCategory[cat.name] || 0;
            const pct = totalExpenses > 0 ? Math.min(100, Math.round((catSum / totalExpenses) * 100)) : 0;
            return (
              <div key={cat.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
                  <span>{cat.name}</span>
                  <span>₹{catSum.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ height: 8, background: '#E2E8F0', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: 8, width: `${pct}%`, background: cat.color }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Log Transaction Form */}
      <form onSubmit={handleSubmit} className="argos-card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <select className="argos-input" value={type} onChange={(e) => setType(e.target.value as ReliefFund['type'])}>
          <option value="expense">Expense</option>
          <option value="donation">Donation</option>
        </select>
        <input
          className="argos-input"
          placeholder="Amount (₹)"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <select className="argos-input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="Food">Food</option>
          <option value="Medical">Medical</option>
          <option value="Shelter">Shelter</option>
          <option value="Infrastructure">Infrastructure</option>
          <option value="General">General</option>
        </select>
        <input className="argos-input" placeholder="Area" value={area} onChange={(e) => setArea(e.target.value)} />
        <input
          className="argos-input"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ flex: 1, minWidth: 160 }}
        />
        <button type="submit" className="argos-btn" style={{ background: '#0F2942' }}>
          Add Entry
        </button>
      </form>

      {/* Transactions Table */}
      <div className="argos-card" style={{ overflowX: 'auto' }}>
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
                <td style={{ padding: '10px 4px', fontWeight: 700, color: f.type === 'donation' ? '#287c78' : '#a40101' }}>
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
  );
};
