import React, { useState, useMemo } from 'react';
import { FileUp, FileText, TrendingUp, Wallet, Coins, MessageCircle } from 'lucide-react';
import { getTodayIsoDate } from '../utils/defaults.js';
import {
  computeDateSummary,
  computeMarketTotals,
  computeCustomerStatement,
  formatWeight,
  formatWeightBalance,
  formatRupeeBalance,
  formatCurrency,
  formatDateDisplay,
} from '../utils/ledgerMath.js';
import { shareStatementPdfDirectly } from '../utils/billPdf.js';
import { openWhatsAppReminder } from '../utils/whatsappReminder.js';

export default function DashboardView({
  customers,
  transactions,
  customerBalances,
  onStartBillForCustomer,
}) {
  const [selectedDate, setSelectedDate] = useState(getTodayIsoDate());

  const daySummary = useMemo(
    () => computeDateSummary(transactions, selectedDate),
    [transactions, selectedDate]
  );

  const market = useMemo(
    () => computeMarketTotals(customers, customerBalances),
    [customers, customerBalances]
  );

  async function handleShareCustomerStatement(customer) {
    const stmt = computeCustomerStatement({ customer, transactions });
    if (stmt) {
      await shareStatementPdfDirectly(stmt);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* AAJ KA HISAAB */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <TrendingUp size={18} /> Aaj ka Hisaab ({formatDateDisplay(selectedDate)})
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="date"
              className="input input-sm mono"
              style={{ width: 155 }}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <span className="metal-pill gold">{daySummary.entryCount} Bills</span>
          </div>
        </div>

        <div className="summary-payment-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          <div className="sub-panel" style={{ marginTop: 0, borderLeft: '4px solid #b4831b', background: '#fffdf7' }}>
            <div className="sub-panel-title" style={{ color: 'var(--gold)' }}>Gold (Selected Date)</div>
            <div className="summary-kv">
              <span>Gold Fine Billed</span>
              <strong className="mono">{formatWeight(daySummary.goldFineBilled)} g</strong>
            </div>
            <div className="summary-kv">
              <span>Form Received</span>
              <strong className="mono">{formatWeight(daySummary.goldFormFineReceived)} g</strong>
            </div>
            <div className="summary-kv">
              <span>Cash → Fine</span>
              <strong className="mono">
                {formatWeight(daySummary.goldCashConvertedFine)} g ({formatCurrency(daySummary.goldCashReceived)})
              </strong>
            </div>
            <div className="summary-kv" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <span>Total Gold In</span>
              <strong className="mono" style={{ color: 'var(--success)' }}>
                {formatWeight(daySummary.goldTotalFineReceived)} g
              </strong>
            </div>
          </div>

          <div className="sub-panel" style={{ marginTop: 0, borderLeft: '4px solid #475569', background: '#f9fbfd' }}>
            <div className="sub-panel-title" style={{ color: 'var(--silver)' }}>Silver (Selected Date)</div>
            <div className="summary-kv">
              <span>Silver Fine Billed</span>
              <strong className="mono">{formatWeight(daySummary.silverFineBilled)} g</strong>
            </div>
            <div className="summary-kv">
              <span>Form Received</span>
              <strong className="mono">{formatWeight(daySummary.silverFormFineReceived)} g</strong>
            </div>
            <div className="summary-kv">
              <span>Cash → Fine</span>
              <strong className="mono">
                {formatWeight(daySummary.silverCashConvertedFine)} g ({formatCurrency(daySummary.silverCashReceived)})
              </strong>
            </div>
            <div className="summary-kv" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <span>Total Silver In</span>
              <strong className="mono" style={{ color: 'var(--success)' }}>
                {formatWeight(daySummary.silverTotalFineReceived)} g
              </strong>
            </div>
          </div>

          <div className="sub-panel" style={{ marginTop: 0, borderLeft: '4px solid var(--rupee)', background: '#f0fdfa' }}>
            <div className="sub-panel-title" style={{ color: 'var(--rupee)' }}>Labour &amp; Cash Collection</div>
            <div className="summary-kv">
              <span>Total Labour Billed</span>
              <strong className="mono">{formatCurrency(daySummary.totalLabourBilled)}</strong>
            </div>
            {(daySummary.totalDibbaBilled || 0) > 0 && (
              <div className="summary-kv">
                <span>Dibba Cash Billed</span>
                <strong className="mono">{formatCurrency(daySummary.totalDibbaBilled)}</strong>
              </div>
            )}
            <div className="summary-kv">
              <span>Labour Cash Paid</span>
              <strong className="mono">{formatCurrency(daySummary.labourCashReceived)}</strong>
            </div>
            <div className="summary-kv">
              <span>Metal Cash (Au + Ag)</span>
              <strong className="mono">
                {formatCurrency(daySummary.goldCashReceived + daySummary.silverCashReceived)}
              </strong>
            </div>
            <div className="summary-kv" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <span>Total Cash Received</span>
              <strong className="mono" style={{ color: 'var(--rupee)' }}>
                {formatCurrency(daySummary.totalCashReceived)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* TOTAL MARKET BAAKI */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Wallet size={18} /> Total Market Baaki ({customers.length} Customers)
          </h2>
        </div>

        <div className="balance-kpi-grid">
          <div className="kpi-box gold">
            <div className="kpi-label">Market Gold Baaki</div>
            <div className="kpi-value mono" style={{ color: 'var(--gold)' }}>
              {formatWeight(market.totalGoldReceivable)} g
            </div>
            <div className="kpi-sub">
              {market.totalGoldAdvance > 0
                ? `Advance Jama: ${formatWeight(market.totalGoldAdvance)} g | Net: ${formatWeight(market.netGoldDue)} g`
                : `Net Market: ${formatWeight(market.netGoldDue)} g`}
            </div>
          </div>

          <div className="kpi-box silver">
            <div className="kpi-label">Market Silver Baaki</div>
            <div className="kpi-value mono" style={{ color: 'var(--silver)' }}>
              {formatWeight(market.totalSilverReceivable)} g
            </div>
            <div className="kpi-sub">
              {market.totalSilverAdvance > 0
                ? `Advance Jama: ${formatWeight(market.totalSilverAdvance)} g | Net: ${formatWeight(market.netSilverDue)} g`
                : `Net Market: ${formatWeight(market.netSilverDue)} g`}
            </div>
          </div>

          <div className="kpi-box rupee">
            <div className="kpi-label">Market Rupee Baaki</div>
            <div className="kpi-value mono" style={{ color: 'var(--rupee)' }}>
              {formatCurrency(market.totalRupeeReceivable)}
            </div>
            <div className="kpi-sub">
              {market.totalRupeeAdvance > 0
                ? `Advance Jama: ${formatCurrency(market.totalRupeeAdvance)} | Net: ${formatCurrency(market.netRupeeDue)}`
                : `Net Market: ${formatCurrency(market.netRupeeDue)}`}
            </div>
          </div>
        </div>
      </div>

      {/* CUSTOMER-WISE BAAKI LIST WITH KHATA PDF */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Coins size={17} /> Party-Wise Baaki &amp; Khata Statement
          </h3>
        </div>

        {market.rankedCustomers.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem', padding: 12, textAlign: 'center' }}>
            Abhi koi customer add nahi hai.
          </div>
        ) : (
          <>
            <div className="table-wrap desktop-only">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Shop / Mobile</th>
                    <th className="num">Gold Baaki</th>
                    <th className="num">Silver Baaki</th>
                    <th className="num">Rupee Baaki</th>
                    <th style={{ width: 280 }}>Quick Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {market.rankedCustomers.map(({ customer, goldDue, silverDue, rupeeDue }) => (
                    <tr key={customer.id}>
                      <td>
                        <strong>{customer.name}</strong>
                      </td>
                      <td>
                        {customer.shopName || '—'} {customer.mobile ? `• ${customer.mobile}` : ''}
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
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-whatsapp"
                            onClick={() => openWhatsAppReminder({ customer, goldDue, silverDue, rupeeDue })}
                            title="1-Tap WhatsApp Baaki Reminder"
                          >
                            <MessageCircle size={13} /> Reminder
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-gold"
                            onClick={() => handleShareCustomerStatement(customer)}
                            title="Share Customer Khata Statement PDF"
                          >
                            <FileUp size={13} /> Khata
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => onStartBillForCustomer(customer.id)}
                          >
                            <FileText size={13} /> Bill
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mobile-cards-list mobile-only">
              {market.rankedCustomers.map(({ customer, goldDue, silverDue, rupeeDue }) => (
                <div key={customer.id} className="mobile-item-card">
                  <div className="mobile-item-head">
                    <div>
                      <strong>{customer.name}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {customer.shopName || '—'} {customer.mobile ? `• ${customer.mobile}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-whatsapp"
                        onClick={() => openWhatsAppReminder({ customer, goldDue, silverDue, rupeeDue })}
                        title="WhatsApp Reminder"
                      >
                        <MessageCircle size={13} /> Remind
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-gold"
                        onClick={() => handleShareCustomerStatement(customer)}
                      >
                        <FileUp size={13} /> Khata
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onStartBillForCustomer(customer.id)}
                      >
                        <FileText size={13} /> Bill
                      </button>
                    </div>
                  </div>
                  <div className="mobile-field-grid-3" style={{ fontSize: '0.74rem' }}>
                    <div className="kpi-box gold" style={{ padding: '5px 7px' }}>
                      <div className="kpi-label">Gold</div>
                      <div className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>
                        {formatWeightBalance(goldDue)}
                      </div>
                    </div>
                    <div className="kpi-box silver" style={{ padding: '5px 7px' }}>
                      <div className="kpi-label">Silver</div>
                      <div className="mono" style={{ fontWeight: 700, color: 'var(--silver)' }}>
                        {formatWeightBalance(silverDue)}
                      </div>
                    </div>
                    <div className="kpi-box rupee" style={{ padding: '5px 7px' }}>
                      <div className="kpi-label">Rupee</div>
                      <div className="mono" style={{ fontWeight: 700, color: 'var(--rupee)' }}>
                        {formatRupeeBalance(rupeeDue)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
