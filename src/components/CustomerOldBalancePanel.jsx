import React from 'react';
import { Eye, Pencil, History, MessageCircle } from 'lucide-react';
import {
  formatWeight,
  formatCurrency,
  formatShortDate,
  getShortItemsLabel,
  roundHalfUp,
} from '../utils/ledgerMath.js';
import { openWhatsAppReminder } from '../utils/whatsappReminder.js';

export default function CustomerOldBalancePanel({
  customer,
  balanceInfo,
  onEditCustomer,
  onOpenTransaction,
  onOpenFullHistory,
}) {
  if (!customer) {
    return (
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 190 }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <p style={{ margin: 0, fontWeight: 600 }}>Customer select karte hi purane accounts yahan dikhenge</p>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem' }}>
            Old Rupee Balance • Old Gold Fine Due • Old Silver Fine Due • Old Transactions
          </p>
        </div>
      </div>
    );
  }

  const goldDue = balanceInfo?.goldFineDue ?? customer.openingGoldFine ?? 0;
  const silverDue = balanceInfo?.silverFineDue ?? customer.openingSilverFine ?? 0;
  const rupeeDue = balanceInfo?.rupeeBalance ?? customer.rupeeBalance ?? 0;
  const recentRecords = [...(balanceInfo?.transactions || [])].reverse().slice(0, 5);

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">
          Customer Outstanding — <span style={{ color: 'var(--gold)' }}>{customer.name}</span>
          {customer.shopName ? (
            <span style={{ fontWeight: 500, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              ({customer.shopName})
            </span>
          ) : null}
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm btn-whatsapp"
            onClick={() => openWhatsAppReminder({ customer, goldDue, silverDue, rupeeDue })}
            title="Send Baaki Reminder on WhatsApp"
          >
            <MessageCircle size={13} /> Reminder
          </button>
          <button type="button" className="btn btn-sm" onClick={onEditCustomer} title="Edit customer / Rupee balance">
            <Pencil size={13} /> Edit Account
          </button>
          <button type="button" className="btn btn-sm" onClick={onOpenFullHistory}>
            <History size={13} /> Full History
          </button>
        </div>
      </div>

      <div className="balance-kpi-grid">
        <div className="kpi-box rupee">
          <div className="kpi-label">Old Rupee Balance</div>
          <div className="kpi-value mono" style={{ color: 'var(--rupee)' }}>
            {formatCurrency(rupeeDue)}
          </div>
          <div className="kpi-sub">Labour &amp; Rupee account</div>
        </div>

        <div className="kpi-box gold">
          <div className="kpi-label">Old Gold Fine Due</div>
          <div className="kpi-value mono" style={{ color: 'var(--gold)' }}>
            {formatWeight(goldDue)} g
          </div>
          <div className="kpi-sub">
            {roundHalfUp(goldDue, 3) < 0 ? 'Customer Gold Credit' : `Default Wastage: ${customer.defaultGoldWastage ?? 0}%`}
          </div>
        </div>

        <div className="kpi-box silver">
          <div className="kpi-label">Old Silver Fine Due</div>
          <div className="kpi-value mono" style={{ color: 'var(--silver)' }}>
            {formatWeight(silverDue)} g
          </div>
          <div className="kpi-sub">
            {roundHalfUp(silverDue, 3) < 0 ? 'Customer Silver Credit' : `Default Wastage: ${customer.defaultSilverWastage ?? 0}%`}
          </div>
        </div>
      </div>

      <div className="sub-panel" style={{ marginTop: 0 }}>
        <div className="sub-panel-title">
          <span>Old Transactions (Short View)</span>
          <span>{(balanceInfo?.transactions || []).length} saved entries</span>
        </div>

        {recentRecords.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '6px 0' }}>
            Abhi koi purani saved entry nahi hai.
          </div>
        ) : (
          <div className="table-wrap" style={{ background: '#fff' }}>
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Item</th>
                  <th className="num">Remaining</th>
                  <th style={{ width: 64 }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {recentRecords.map(({ tx, summary }) => {
                  const hasGold = summary.gold.hasActivity;
                  const hasSilver = summary.silver.hasActivity;
                  const hasLabour = summary.labour.hasActivity;
                  const remParts = [];
                  if (hasGold) remParts.push(`${formatWeight(summary.gold.remainingFine)} g Au`);
                  if (hasSilver) remParts.push(`${formatWeight(summary.silver.remainingFine)} g Ag`);
                  if (hasLabour || remParts.length === 0) {
                    remParts.push(formatCurrency(summary.labour.remainingRupee));
                  }

                  return (
                    <tr key={tx.id}>
                      <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                        {formatShortDate(tx.date)}
                      </td>
                      <td>{getShortItemsLabel(tx)}</td>
                      <td className="num mono" style={{ fontWeight: 700 }}>
                        {remParts.join(' | ')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: '3px 7px' }}
                          onClick={() => onOpenTransaction(tx)}
                          title="View full bill details"
                        >
                          <Eye size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
