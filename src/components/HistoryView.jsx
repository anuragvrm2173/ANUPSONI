import React, { useState, useMemo } from 'react';
import { Printer, Pencil, Trash2, Search, History, X, FileUp, MessageCircle } from 'lucide-react';
import {
  formatWeight,
  formatWeightBalance,
  formatRupeeBalance,
  formatCurrency,
  formatDateDisplay,
  formatTimeDisplay,
  getShortItemsLabel,
  computeCustomerStatement,
  getCustomerOpeningRupee,
  toNum,
} from '../utils/ledgerMath.js';
import { shareStatementPdfDirectly } from '../utils/billPdf.js';
import { openWhatsAppReminder } from '../utils/whatsappReminder.js';

export default function HistoryView({
  customers,
  transactions,
  customerBalances,
  txLedgers,
  onEditTransaction,
  onDeleteTransaction,
  onPrintTransaction,
  onEditCustomer,
}) {
  const [selectedCustomerId, setSelectedCustomerId] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [revisionsTx, setRevisionsTx] = useState(null);

  const customerMap = useMemo(() => {
    const m = {};
    for (const c of customers) m[c.id] = c;
    return m;
  }, [customers]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...transactions]
      .sort((a, b) => {
        const d = (b.date || '').localeCompare(a.date || '');
        if (d !== 0) return d;
        const t = (b.time || '').localeCompare(a.time || '');
        if (t !== 0) return t;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      })
      .filter((tx) => {
        if (selectedCustomerId !== 'ALL' && tx.customerId !== selectedCustomerId) return false;
        if (fromDate && (tx.date || '') < fromDate) return false;
        if (toDate && (tx.date || '') > toDate) return false;
        if (!q) return true;
        const cust = customerMap[tx.customerId];
        const hay = [
          cust?.name,
          cust?.shopName,
          cust?.mobile,
          tx.date,
          ...(tx.items || []).map((i) => `${i.itemName} ${i.stamp}`),
          ...(tx.goldPayment?.forms || []).map((f) => f.formNo),
          ...(tx.silverPayment?.forms || []).map((f) => f.formNo),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
  }, [transactions, selectedCustomerId, searchQuery, customerMap]);

  const activeCustomer = selectedCustomerId !== 'ALL' ? customerMap[selectedCustomerId] : null;
  const activeBalance = activeCustomer ? customerBalances[activeCustomer.id] : null;

  async function handleShareStatement(cust, useDateRange = false) {
    if (!cust) return;
    const stmt = computeCustomerStatement({
      customer: cust,
      transactions,
      fromDate: useDateRange ? fromDate : '',
      toDate: useDateRange ? toDate : '',
    });
    if (stmt) {
      await shareStatementPdfDirectly(stmt);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Customer Accounts &amp; Date-Wise Ledger History</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <select
              className="select input-sm"
              style={{ width: 220 }}
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
            >
              <option value="ALL">All Customers ({customers.length})</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.shopName ? `(${c.shopName})` : ''}
                </option>
              ))}
            </select>
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
              />
              <input
                className="input input-sm"
                style={{ paddingLeft: 28, width: 230 }}
                placeholder="Search customer, item, form no..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="date"
                className="input input-sm mono"
                style={{ width: 145 }}
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                title="From Date"
              />
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>to</span>
              <input
                type="date"
                className="input input-sm mono"
                style={{ width: 145 }}
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                title="To Date"
              />
              {activeCustomer && (
                <>
                  <button
                    type="button"
                    className="btn btn-whatsapp btn-sm"
                    onClick={() =>
                      openWhatsAppReminder({
                        customer: activeCustomer,
                        goldDue: activeBalance?.goldFineDue ?? activeCustomer.openingGoldFine ?? 0,
                        silverDue: activeBalance?.silverFineDue ?? activeCustomer.openingSilverFine ?? 0,
                        rupeeDue: activeBalance?.rupeeBalance ?? getCustomerOpeningRupee(activeCustomer),
                      })
                    }
                  >
                    <MessageCircle size={14} /> WhatsApp Reminder
                  </button>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => handleShareStatement(activeCustomer, true)}
                  >
                    <FileUp size={14} /> Khata Statement PDF
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {activeCustomer && activeBalance && (
          <div className="balance-kpi-grid" style={{ marginBottom: 14 }}>
            <div className="kpi-box rupee">
              <div className="kpi-label">Rupee Balance</div>
              <div className="kpi-value mono" style={{ color: 'var(--rupee)' }}>
                {formatRupeeBalance(activeBalance.rupeeBalance)}
              </div>
              <button
                type="button"
                className="btn btn-sm"
                style={{ marginTop: 6, padding: '3px 8px' }}
                onClick={() => onEditCustomer(activeCustomer)}
              >
                Update Account
              </button>
            </div>
            <div className="kpi-box gold">
              <div className="kpi-label">Current Gold Fine Due</div>
              <div className="kpi-value mono" style={{ color: 'var(--gold)' }}>
                {formatWeightBalance(activeBalance.goldFineDue)}
              </div>
              <div className="kpi-sub">Opening: {formatWeight(activeCustomer.openingGoldFine)} g</div>
            </div>
            <div className="kpi-box silver">
              <div className="kpi-label">Current Silver Fine Due</div>
              <div className="kpi-value mono" style={{ color: 'var(--silver)' }}>
                {formatWeightBalance(activeBalance.silverFineDue)}
              </div>
              <div className="kpi-sub">Opening: {formatWeight(activeCustomer.openingSilverFine)} g</div>
            </div>
          </div>
        )}

        {filteredTransactions.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
            Koi matching transaction record nahi mila.
          </div>
        ) : (
          <>
            <div className="table-wrap desktop-only">
              <table className="ledger-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th className="num">Gold Bill / Pay / Bal</th>
                  <th className="num">Silver Bill / Pay / Bal</th>
                  <th className="num">Labour / ₹ Pay / Bal</th>
                  <th>Form No(s)</th>
                  <th style={{ width: 145 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((tx) => {
                  const cust = customerMap[tx.customerId];
                  const sum = txLedgers[tx.id];
                  const goldFormNos = (tx.goldPayment?.forms || [])
                    .map((f) => f.formNo?.trim())
                    .filter(Boolean);
                  const silverFormNos = (tx.silverPayment?.forms || [])
                    .map((f) => f.formNo?.trim())
                    .filter(Boolean);
                  const formTags = [...goldFormNos.map((n) => `Au:${n}`), ...silverFormNos.map((n) => `Ag:${n}`)];

                  return (
                    <tr key={tx.id}>
                      <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                        <div>{formatDateDisplay(tx.date)}</div>
                        {tx.time ? (
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {formatTimeDisplay(tx.time)}
                          </div>
                        ) : null}
                        {tx.editHistory?.length ? (
                          <div>
                            <button
                              type="button"
                              className="chip"
                              style={{ marginTop: 4, fontSize: '0.68rem' }}
                              onClick={() => setRevisionsTx(tx)}
                            >
                              <History size={10} /> Edited ({tx.editHistory.length})
                            </button>
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <strong>{cust?.name || 'Unknown'}</strong>
                        {cust?.shopName ? (
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{cust.shopName}</div>
                        ) : null}
                      </td>
                      <td>
                        <div>{getShortItemsLabel(tx)}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {(tx.items || []).length} row(s)
                          {toNum(tx.goldRatePer10g) > 0 ? ` • Au ₹${toNum(tx.goldRatePer10g).toLocaleString('en-IN')}` : ''}
                          {toNum(tx.silverRatePerKg) > 0 ? ` • Ag ₹${toNum(tx.silverRatePerKg).toLocaleString('en-IN')}` : ''}
                        </div>
                      </td>
                      <td className="num mono" style={{ fontSize: '0.8rem' }}>
                        {sum && sum.gold.hasActivity ? (
                          <>
                            <div>Bill: {formatWeight(sum.gold.fineTotal)}g</div>
                            <div style={{ color: 'var(--success)' }}>Pay: {formatWeight(sum.gold.payment.totalPaymentFine)}g</div>
                            <div style={{ fontWeight: 700, color: 'var(--gold)' }}>
                              Bal: {formatWeight(sum.gold.remainingFine)}g
                            </div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="num mono" style={{ fontSize: '0.8rem' }}>
                        {sum && sum.silver.hasActivity ? (
                          <>
                            <div>Bill: {formatWeight(sum.silver.fineTotal)}g</div>
                            <div style={{ color: 'var(--success)' }}>Pay: {formatWeight(sum.silver.payment.totalPaymentFine)}g</div>
                            <div style={{ fontWeight: 700, color: 'var(--silver)' }}>
                              Bal: {formatWeight(sum.silver.remainingFine)}g
                            </div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="num mono" style={{ fontSize: '0.8rem' }}>
                        {sum && (sum.labour.hasActivity || sum.labour.remainingRupee !== 0) ? (
                          <>
                            <div>
                              {sum.dibba?.hasActivity ? '₹ Bill' : 'Lab'}:{' '}
                              {formatCurrency(sum.labour.totalRupeeBilled ?? sum.labour.totalLabour)}
                            </div>
                            <div style={{ color: 'var(--success)' }}>Pay: {formatCurrency(sum.labour.cashReceived)}</div>
                            <div style={{ fontWeight: 700, color: 'var(--rupee)' }}>
                              Bal: {formatCurrency(sum.labour.remainingRupee)}
                            </div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: '0.78rem' }}>
                        {formTags.length ? formTags.join(', ') : '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => onPrintTransaction(tx)}
                            title="Print / PDF / Share"
                          >
                            <Printer size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => onEditTransaction(tx)}
                            title="Edit entry"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-ghost"
                            onClick={() => onDeleteTransaction(tx)}
                            title="Delete entry"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards-list mobile-only">
            {filteredTransactions.map((tx) => {
              const cust = customerMap[tx.customerId];
              const sum = txLedgers[tx.id];
              return (
                <div key={tx.id} className="mobile-item-card">
                  <div className="mobile-item-head">
                    <div>
                      <strong>{cust?.name || 'Unknown'}</strong>
                      <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {formatDateDisplay(tx.date)}
                        {tx.time ? ` • ${formatTimeDisplay(tx.time)}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button type="button" className="btn btn-sm" onClick={() => onPrintTransaction(tx)}>
                        <Printer size={14} />
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => onEditTransaction(tx)}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="btn btn-danger-ghost" onClick={() => onDeleteTransaction(tx)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.82rem' }}>{getShortItemsLabel(tx)}</div>
                  {sum && (
                    <div className="mobile-field-grid-3" style={{ fontSize: '0.76rem' }}>
                      <div className="kpi-box gold" style={{ padding: '5px 7px' }}>
                        <div className="kpi-label">Gold Bal</div>
                        <div className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>
                          {sum.gold.hasActivity ? `${formatWeight(sum.gold.remainingFine)}g` : '—'}
                        </div>
                      </div>
                      <div className="kpi-box silver" style={{ padding: '5px 7px' }}>
                        <div className="kpi-label">Silver Bal</div>
                        <div className="mono" style={{ fontWeight: 700, color: 'var(--silver)' }}>
                          {sum.silver.hasActivity ? `${formatWeight(sum.silver.remainingFine)}g` : '—'}
                        </div>
                      </div>
                      <div className="kpi-box rupee" style={{ padding: '5px 7px' }}>
                        <div className="kpi-label">Rupee</div>
                        <div className="mono" style={{ fontWeight: 700, color: 'var(--rupee)' }}>
                          {sum.labour.hasActivity || sum.labour.remainingRupee !== 0
                            ? formatCurrency(sum.labour.remainingRupee)
                            : '—'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          </>
        )}
      </div>

      {/* Customer Directory Summary */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">All Customers Balance Overview</h3>
        </div>
        {customers.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Abhi koi customer add nahi hai.</div>
        ) : (
          <>
            <div className="table-wrap desktop-only">
              <table className="ledger-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Shop / Mobile</th>
                  <th className="num">Default Wastage (Au / Ag)</th>
                  <th className="num">Gold Fine Due</th>
                  <th className="num">Silver Fine Due</th>
                  <th className="num">Rupee Balance</th>
                  <th style={{ width: 230 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => {
                  const bal = customerBalances[c.id];
                  const goldDue = bal?.goldFineDue ?? c.openingGoldFine ?? 0;
                  const silverDue = bal?.silverFineDue ?? c.openingSilverFine ?? 0;
                  const rupeeDue = bal?.rupeeBalance ?? getCustomerOpeningRupee(c);
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.name}</strong>
                      </td>
                      <td>
                        {c.shopName || '—'} {c.mobile ? `• ${c.mobile}` : ''}
                      </td>
                      <td className="num mono">
                        {c.defaultGoldWastage ?? 0}% / {c.defaultSilverWastage ?? 0}%
                      </td>
                      <td className="num mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>
                        {formatWeightBalance(goldDue)}
                      </td>
                      <td className="num mono" style={{ fontWeight: 700, color: 'var(--silver)' }}>
                        {formatWeightBalance(silverDue)}
                      </td>
                      <td className="num mono" style={{ fontWeight: 700, color: 'var(--rupee)' }}>
                        {formatRupeeBalance(rupeeDue)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-whatsapp"
                            onClick={() => openWhatsAppReminder({ customer: c, goldDue, silverDue, rupeeDue })}
                            title="1-Tap WhatsApp Baaki Reminder"
                          >
                            <MessageCircle size={13} /> Remind
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-gold"
                            onClick={() => handleShareStatement(c, false)}
                            title="Share Customer Khata PDF"
                          >
                            <FileUp size={13} /> Khata
                          </button>
                          <button type="button" className="btn btn-sm" onClick={() => onEditCustomer(c)}>
                            <Pencil size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards-list mobile-only">
            {customers.map((c) => {
              const bal = customerBalances[c.id];
              const goldDue = bal?.goldFineDue ?? c.openingGoldFine ?? 0;
              const silverDue = bal?.silverFineDue ?? c.openingSilverFine ?? 0;
              const rupeeDue = bal?.rupeeBalance ?? getCustomerOpeningRupee(c);
              return (
                <div key={c.id} className="mobile-item-card">
                  <div className="mobile-item-head">
                    <div>
                      <strong>{c.name}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {c.shopName || '—'} {c.mobile ? `• ${c.mobile}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-whatsapp"
                        onClick={() => openWhatsAppReminder({ customer: c, goldDue, silverDue, rupeeDue })}
                      >
                        <MessageCircle size={13} /> Remind
                      </button>
                      <button type="button" className="btn btn-sm btn-gold" onClick={() => handleShareStatement(c, false)}>
                        <FileUp size={13} /> Khata
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => onEditCustomer(c)}>
                        <Pencil size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="mobile-field-grid-3" style={{ fontSize: '0.76rem' }}>
                    <div className="kpi-box gold" style={{ padding: '5px 7px' }}>
                      <div className="kpi-label">Gold Due</div>
                      <div className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>
                        {formatWeight(bal?.goldFineDue ?? c.openingGoldFine ?? 0)}g
                      </div>
                    </div>
                    <div className="kpi-box silver" style={{ padding: '5px 7px' }}>
                      <div className="kpi-label">Silver Due</div>
                      <div className="mono" style={{ fontWeight: 700, color: 'var(--silver)' }}>
                        {formatWeight(bal?.silverFineDue ?? c.openingSilverFine ?? 0)}g
                      </div>
                    </div>
                    <div className="kpi-box rupee" style={{ padding: '5px 7px' }}>
                      <div className="kpi-label">Rupee</div>
                      <div className="mono" style={{ fontWeight: 700, color: 'var(--rupee)' }}>
                        {formatCurrency(bal?.rupeeBalance ?? c.rupeeBalance ?? 0)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          </>
        )}
      </div>

      {/* Edit Revision History Modal */}
      {revisionsTx && (
        <div className="modal-backdrop" onClick={() => setRevisionsTx(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Entry Edit History ({formatDateDisplay(revisionsTx.date)})</h2>
              <button type="button" className="btn btn-sm" onClick={() => setRevisionsTx(null)}>
                <X size={15} />
              </button>
            </div>
            <div className="modal-body">
              {(revisionsTx.editHistory || []).map((rev, idx) => (
                <div key={idx} className="sub-panel">
                  <div className="sub-panel-title">
                    <span>Revision #{idx + 1}</span>
                    <span>Saved before edit: {new Date(rev.editedAt).toLocaleString()}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem' }}>
                    Date: <span className="mono">{formatDateDisplay(rev.snapshot.date)}</span> • Items:{' '}
                    {(rev.snapshot.items || []).length} • Gold Cash:{' '}
                    {formatCurrency(rev.snapshot.goldPayment?.cashReceived || 0)} • Silver Cash:{' '}
                    {formatCurrency(rev.snapshot.silverPayment?.cashReceived || 0)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
