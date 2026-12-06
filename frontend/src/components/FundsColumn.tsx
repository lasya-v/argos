import { type FormEvent, useState } from 'react';
import type { FundAllocation } from '../types';

interface FundsColumnProps {
  funds: FundAllocation[];
  onCreateFund: (payload: {
    category_name: string;
    description: string;
    allocated_amount: number;
    color_hex: string;
  }) => Promise<void>;
  onUpdateFund: (
    id: string,
    payload: {
      category_name?: string;
      description?: string;
      allocated_amount?: number;
      color_hex?: string;
    }
  ) => Promise<void>;
  onDeleteFund: (id: string) => Promise<void>;
}

const PRESET_COLORS = ['#14243e', '#398BCB', '#287C78', '#df6e2d', '#8BAFC4', '#a40101'];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(amount);
}

export function FundsColumn({
  funds,
  onCreateFund,
  onUpdateFund,
  onDeleteFund
}: FundsColumnProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAmount, setNewAmount] = useState('1000000');
  const [newColor, setNewColor] = useState('#df6e2d');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editColor, setEditColor] = useState('#287C78');

  const totalFunds = funds.reduce((sum, item) => sum + Number(item.allocated_amount || 0), 0);
  const maxFundAmount = funds.reduce(
    (max, item) => Math.max(max, Number(item.allocated_amount || 0)),
    0
  );

  async function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const amount = Number(newAmount);
    if (Number.isNaN(amount) || amount < 0) {
      setFormError('Please enter a valid non-negative amount.');
      return;
    }
    setSaving(true);
    try {
      await onCreateFund({
        category_name: newName.trim().toUpperCase(),
        description: newDesc.trim(),
        allocated_amount: amount,
        color_hex: newColor
      });
      setNewName('');
      setNewDesc('');
      setNewAmount('1000000');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add category');
    } finally {
      setSaving(false);
    }
  }

  function startEditing(fund: FundAllocation) {
    setEditingId(fund.id);
    setEditName(fund.category_name);
    setEditDesc(fund.description);
    setEditAmount(String(fund.allocated_amount));
    setEditColor(fund.color_hex);
    setFormError(null);
  }

  async function handleSaveEdit(id: string) {
    const amount = Number(editAmount);
    if (Number.isNaN(amount) || amount < 0) {
      setFormError('Amount must be a non-negative number.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await onUpdateFund(id, {
        category_name: editName.trim().toUpperCase(),
        description: editDesc.trim(),
        allocated_amount: amount,
        color_hex: editColor
      });
      setEditingId(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to update category');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="portal-column funds-column" aria-label="Funds Allotted">
      <div className="column-header">
        <div>
          <h2 className="column-title">FUNDS ALLOTED</h2>
          <p className="column-subtitle">Public donation &amp; crisis budget utilization</p>
        </div>
        <button
          type="button"
          className="btn-accent-sm"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setFormError(null);
          }}
        >
          {showAddForm ? 'Cancel' : '+ Add Group'}
        </button>
      </div>

      <div className="funds-summary-card">
        <div className="funds-total-row">
          <span className="funds-total-label">Total Allotted Funds</span>
          <strong className="funds-total-value">{formatCurrency(totalFunds)}</strong>
        </div>

        {/* Stacked proportional bar across all categories */}
        <div className="stacked-bar" aria-label="Combined fund distribution bar">
          {funds.map((fund) => {
            const pct = totalFunds > 0 ? (fund.allocated_amount / totalFunds) * 100 : 0;
            return (
              <div
                key={fund.id}
                className="stacked-segment"
                style={{
                  width: `${pct}%`,
                  backgroundColor: fund.color_hex
                }}
                title={`${fund.category_name}: ${formatCurrency(fund.allocated_amount)} (${pct.toFixed(1)}%)`}
              />
            );
          })}
        </div>
      </div>

      {formError && (
        <div className="inline-error" role="alert">
          {formError}
        </div>
      )}

      {showAddForm && (
        <form className="inline-panel-form" onSubmit={handleAddSubmit}>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Category Name (e.g. MEDICAL RELIEF)"
            required
          />
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Details of how funds are used..."
          />
          <div className="form-row-2">
            <input
              type="number"
              min="0"
              step="1000"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="Amount"
              required
            />
            <div className="color-picker-row">
              <input
                type="color"
                aria-label="Category color"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
              />
              <div className="color-swatches">
                {PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`swatch-btn ${newColor === hex ? 'selected' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => setNewColor(hex)}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>
            </div>
          </div>
          <button type="submit" className="btn-accent full-width" disabled={saving}>
            {saving ? 'Saving...' : 'Save Fund Category'}
          </button>
        </form>
      )}

      <div className="column-scroll">
        {funds.length === 0 ? (
          <div className="empty-state">No fund categories configured. Add one above.</div>
        ) : (
          funds.map((fund) => {
            const sharePct =
              totalFunds > 0 ? (fund.allocated_amount / totalFunds) * 100 : 0;
            const barWidthPct =
              maxFundAmount > 0 ? (fund.allocated_amount / maxFundAmount) * 100 : 0;
            const isEditing = editingId === fund.id;

            return (
              <article key={fund.id} className="fund-item-card">
                {isEditing ? (
                  <div className="fund-edit-form">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      aria-label="Edit category name"
                    />
                    <textarea
                      rows={2}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      aria-label="Edit category description"
                    />
                    <div className="form-row-2">
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        aria-label="Edit allocated amount"
                      />
                      <input
                        type="color"
                        value={editColor}
                        onChange={(e) => setEditColor(e.target.value)}
                        aria-label="Edit category color"
                      />
                    </div>
                    <div className="fund-edit-actions">
                      <button
                        type="button"
                        className="btn-accent-sm"
                        disabled={saving}
                        onClick={() => handleSaveEdit(fund.id)}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn-compact-outline"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="fund-item-header">
                      <div className="fund-title-wrap">
                        <span
                          className="fund-color-dot"
                          style={{ backgroundColor: fund.color_hex }}
                        />
                        <h3 className="fund-name">{fund.category_name}</h3>
                      </div>
                      <span className="fund-amount">
                        {formatCurrency(fund.allocated_amount)}
                      </span>
                    </div>

                    {/* Horizontal bar graph */}
                    <div className="hbar-track" aria-label={`${fund.category_name} bar`}>
                      <div
                        className="hbar-fill"
                        style={{
                          width: `${Math.max(barWidthPct, 2)}%`,
                          backgroundColor: fund.color_hex
                        }}
                      />
                    </div>

                    <div className="fund-meta-row">
                      <span className="fund-share">{sharePct.toFixed(1)}% of total</span>
                      <div className="fund-actions">
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => startEditing(fund)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="link-btn danger"
                          onClick={() => onDeleteFund(fund.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {fund.description && (
                      <p className="fund-description">{fund.description}</p>
                    )}
                  </>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
