import { useState, type FormEvent } from 'react';
import type { FundTransactionType, ReliefFund } from '../types/database';

interface FundsModuleProps {
  funds: ReliefFund[];
  onCreateTransaction: (payload: {
    type: FundTransactionType;
    amount: number;
    category: string;
    area: string | null;
    description: string | null;
  }) => Promise<void>;
}

const DEFAULT_CATEGORIES = ['Food', 'Medical', 'Shelter', 'Infrastructure', 'General'];

export function FundsModule({ funds, onCreateTransaction }: FundsModuleProps) {
  const [type, setType] = useState<FundTransactionType>('donation');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('General');
  const [area, setArea] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalDonations = funds
    .filter((f) => f.type === 'donation')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const totalExpenses = funds
    .filter((f) => f.type === 'expense')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const balance = totalDonations - totalExpenses;

  // Preserve all categories present in DB (including General or custom ones)
  const expenseByCategory = funds
    .filter((f) => f.type === 'expense')
    .reduce<Record<string, number>>((acc, f) => {
      const cat = f.category || 'General';
      acc[cat] = (acc[cat] || 0) + Number(f.amount || 0);
      return acc;
    }, {});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return;

    setSubmitting(true);
    try {
      await onCreateTransaction({
        type,
        amount: numericAmount,
        category: category.trim() || 'General',
        area: area.trim() || null,
        description: description.trim() || null,
      });
      setAmount('');
      setArea('');
      setDescription('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Donations</span>
          <span className="stat-value">₹{totalDonations.toLocaleString()}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Expenses</span>
          <span className="stat-value">₹{totalExpenses.toLocaleString()}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Remaining Balance</span>
          <span className="stat-value">₹{balance.toLocaleString()}</span>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Record Transaction</h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="fund-type">Type</label>
                <select
                  id="fund-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as FundTransactionType)}
                >
                  <option value="donation">donation</option>
                  <option value="expense">expense</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="fund-amount">Amount</label>
                <input
                  id="fund-amount"
                  type="number"
                  min="1"
                  step="any"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="fund-category">Category</label>
                <select
                  id="fund-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {DEFAULT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="fund-area">Area (Optional)</label>
                <input
                  id="fund-area"
                  type="text"
                  placeholder="e.g. District North"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                />
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="fund-desc">Description (Optional)</label>
              <input
                id="fund-desc"
                type="text"
                placeholder="Transaction details"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div>
              <button type="submit" className="btn" disabled={submitting}>
                {submitting ? 'Recording...' : 'Record Transaction'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">Category-Wise Expenditure</h2>
          {Object.keys(expenseByCategory).length === 0 ? (
            <div className="empty-state">No expenses recorded yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Total Spent</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(expenseByCategory).map(([cat, total]) => (
                    <tr key={cat}>
                      <td>
                        <strong>{cat}</strong>
                      </td>
                      <td>₹{total.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Transactions</h2>
          <span className="stat-sub">{funds.length} records</span>
        </div>
        {funds.length === 0 ? (
          <div className="empty-state">No financial transactions recorded yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Category</th>
                  <th>Area</th>
                  <th>Description</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {funds.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <span className={`badge badge-${tx.type === 'donation' ? 'open' : 'warning'}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td>₹{Number(tx.amount).toLocaleString()}</td>
                    <td>{tx.category}</td>
                    <td>{tx.area || '—'}</td>
                    <td>{tx.description || '—'}</td>
                    <td>{new Date(tx.created_at).toLocaleString()}</td>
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
