import React from 'react';
import {
  calculateItemRow,
  formatWeight,
  formatCurrency,
  formatWeightBalance,
  formatRupeeBalance,
  formatDateDisplay,
  formatTimeDisplay,
  toNum,
} from '../utils/ledgerMath.js';

export default function PrintableBill({ billData }) {
  if (!billData) return null;

  const {
    date,
    time,
    customer,
    goldRatePer10g,
    silverRatePerKg,
    items = [],
    summary,
  } = billData;

  const showGold = Boolean(summary?.gold?.hasActivity);
  const showSilver = Boolean(summary?.silver?.hasActivity);
  const showDibba = Boolean(summary?.dibba?.hasActivity);

  // Filter table rows to only active metals (unless neither has items, e.g. pure payment)
  const visibleItems = items.filter((row) => {
    if (row.metal === 'Gold') return showGold;
    if (row.metal === 'Silver') return showSilver;
    if (row.metal === 'Dibba') return showDibba;
    return true;
  });

  const showMetalCol = [showGold, showSilver, showDibba].filter(Boolean).length > 1;
  const isDibbaOnly = !showGold && !showSilver && showDibba;

  const goldForms = (summary?.gold?.payment?.forms || []).filter(
    (f) => f.formNo?.trim() || toNum(f.fineGold) > 0
  );
  const silverForms = (summary?.silver?.payment?.forms || []).filter(
    (f) => f.formNo?.trim() || toNum(f.silverWeight) > 0
  );

  const showLabourBox =
    Boolean(summary?.labour?.hasActivity) ||
    (summary?.labour?.includePrevBalance && toNum(summary?.labour?.prevRupee) !== 0);

  let headerTitle = 'GOLD & SILVER WHOLESALE LEDGER';
  if (isDibbaOnly) headerTitle = 'DIBBA / RUPEE WHOLESALE LEDGER';
  else if (showGold && !showSilver) headerTitle = 'GOLD WHOLESALE LEDGER';
  else if (!showGold && showSilver) headerTitle = 'SILVER WHOLESALE LEDGER';

  return (
    <div className="print-sheet">
      <div className="print-header-title">{headerTitle}</div>

      <div className="print-meta-grid">
        <div>
          <strong>Date &amp; Time:</strong>{' '}
          <span className="mono">
            {formatDateDisplay(date)}
            {time ? ` • ${formatTimeDisplay(time)}` : ''}
          </span>
        </div>
        <div>
          <strong>Customer:</strong> {customer?.name || '—'}
        </div>
        <div>
          <strong>Shop:</strong> {customer?.shopName || '—'}
        </div>
        <div>
          <strong>Mobile:</strong> <span className="mono">{customer?.mobile || '—'}</span>
        </div>
        {showGold && (
          <div>
            <strong>Gold Rate (24K/10g):</strong>{' '}
            <span className="mono">{toNum(goldRatePer10g) > 0 ? formatCurrency(goldRatePer10g) : '—'}</span>
          </div>
        )}
        {showSilver && (
          <div>
            <strong>Silver Rate (100%/kg):</strong>{' '}
            <span className="mono">{toNum(silverRatePerKg) > 0 ? formatCurrency(silverRatePerKg) : '—'}</span>
          </div>
        )}
      </div>

      <table className="print-table">
        <thead>
          <tr>
            {showMetalCol && <th>Metal</th>}
            <th>Item</th>
            {!isDibbaOnly && showGold && <th>Stamp</th>}
            {!isDibbaOnly && (
              <>
                <th className="num">Gross</th>
                <th className="num">Less</th>
                <th className="num">Net</th>
                <th className="num">Touch</th>
                <th className="num">Wastage</th>
              </>
            )}
            <th className="num">{isDibbaOnly ? 'Cash (₹)' : showDibba ? 'Labour / Cash (₹)' : 'Labour (₹)'}</th>
            {!isDibbaOnly && <th className="num">Fine (g)</th>}
          </tr>
        </thead>
        <tbody>
          {visibleItems.length === 0 ? (
            <tr>
              <td colSpan={isDibbaOnly ? 2 : 10} style={{ textAlign: 'center', color: '#64748b' }}>
                Payment Entry (No New Items)
              </td>
            </tr>
          ) : (
            visibleItems.map((row, idx) => {
              const calc = calculateItemRow(row);
              if (isDibbaOnly) {
                return (
                  <tr key={row.id || idx}>
                    <td>{row.itemName}</td>
                    <td className="num" style={{ fontWeight: 700 }}>
                      {formatCurrency(calc.cashAmountNum)}
                    </td>
                  </tr>
                );
              }
              const isDibba = row.metal === 'Dibba';
              return (
                <tr key={row.id || idx}>
                  {showMetalCol && <td>{row.metal}</td>}
                  <td>{row.itemName}</td>
                  {showGold && <td>{row.metal === 'Gold' ? row.stamp || '—' : '—'}</td>}
                  <td className="num">{isDibba ? '—' : formatWeight(calc.grossWtNum)}</td>
                  <td className="num">{isDibba ? '—' : formatWeight(calc.lessWtNum)}</td>
                  <td className="num">{isDibba ? '—' : formatWeight(calc.netWt)}</td>
                  <td className="num">{isDibba ? '—' : formatWeight(calc.touchNum)}</td>
                  <td className="num">{isDibba ? '—' : calc.wastageNum}</td>
                  <td className="num">{formatCurrency(isDibba ? calc.cashAmountNum : calc.labourNum)}</td>
                  <td className="num" style={{ fontWeight: 700 }}>
                    {isDibba ? '—' : formatWeight(calc.fine)}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {(showGold || showSilver) && (
        <div
          className="print-summary-grid"
          style={{ gridTemplateColumns: showGold && showSilver ? '1fr 1fr' : '1fr' }}
        >
          {showGold && (
            <div className="print-summary-box">
              <h4>Gold Summary</h4>
              {summary.gold.includePrevBalance ? (
                <div className="print-kv">
                  <span>Previous Gold Balance:</span>
                  <span className="mono">{formatWeight(summary.gold.appliedPrevFine)} g</span>
                </div>
              ) : null}
              <div className="print-kv">
                <span>Fine Gold Total (Bill):</span>
                <span className="mono">{formatWeight(summary.gold.fineTotal)} g</span>
              </div>
              <div className="print-kv">
                <span>Gold Labour Total:</span>
                <span className="mono">{formatCurrency(summary.gold.labourTotal)}</span>
              </div>
              <div className="print-kv">
                <span>Gold Rate (24K / 10g):</span>
                <span className="mono">{toNum(goldRatePer10g) > 0 ? formatCurrency(goldRatePer10g) : '—'}</span>
              </div>
              <div className="print-kv">
                <span>
                  Gold Form Received
                  {goldForms.length > 0
                    ? ` (${goldForms.map((f) => `${f.formNo || 'No#'}: ${formatWeight(f.fineGoldNum)}g`).join(', ')})`
                    : ''}
                  :
                </span>
                <span className="mono">{formatWeight(summary.gold.payment.formFineTotal)} g</span>
              </div>
              <div className="print-kv">
                <span>
                  Cash Payment ({formatCurrency(summary.gold.payment.cashReceived)}) → Fine:
                </span>
                <span className="mono">{formatWeight(summary.gold.payment.cashConvertedFine)} g</span>
              </div>
              <div className="print-kv">
                <span>Total Gold Payment Received:</span>
                <span className="mono">{formatWeight(summary.gold.payment.totalPaymentFine)} g</span>
              </div>
              <div className="print-kv bold">
                <span>Balance Fine Gold{summary.gold.includePrevBalance ? '' : ' (This Bill)'}:</span>
                <span className="mono">{formatWeightBalance(summary.gold.remainingFine)}</span>
              </div>
            </div>
          )}

          {showSilver && (
            <div className="print-summary-box">
              <h4>Silver Summary</h4>
              {summary.silver.includePrevBalance ? (
                <div className="print-kv">
                  <span>Previous Silver Balance:</span>
                  <span className="mono">{formatWeight(summary.silver.appliedPrevFine)} g</span>
                </div>
              ) : null}
              <div className="print-kv">
                <span>Fine Silver Total (Bill):</span>
                <span className="mono">{formatWeight(summary.silver.fineTotal)} g</span>
              </div>
              <div className="print-kv">
                <span>Silver Labour Total:</span>
                <span className="mono">{formatCurrency(summary.silver.labourTotal)}</span>
              </div>
              <div className="print-kv">
                <span>Silver Rate (100% / 1 kg):</span>
                <span className="mono">{toNum(silverRatePerKg) > 0 ? formatCurrency(silverRatePerKg) : '—'}</span>
              </div>
              <div className="print-kv">
                <span>
                  Silver Form Received
                  {silverForms.length > 0
                    ? ` (${silverForms
                        .map(
                          (f) =>
                            `${f.formNo || 'No#'}: ${formatWeight(f.silverWeightNum)}g@${f.touchNum}%=${formatWeight(
                              f.fineSilver,
                              4
                            )}g`
                        )
                        .join(', ')})`
                    : ''}
                  :
                </span>
                <span className="mono">{formatWeight(summary.silver.payment.formFineTotal, 4)} g</span>
              </div>
              <div className="print-kv">
                <span>
                  Cash Payment ({formatCurrency(summary.silver.payment.cashReceived)}) → Fine:
                </span>
                <span className="mono">{formatWeight(summary.silver.payment.cashConvertedFine)} g</span>
              </div>
              <div className="print-kv">
                <span>Total Silver Payment Received:</span>
                <span className="mono">{formatWeight(summary.silver.payment.totalPaymentFine)} g</span>
              </div>
              <div className="print-kv bold">
                <span>Balance Fine Silver{summary.silver.includePrevBalance ? '' : ' (This Bill)'}:</span>
                <span className="mono">{formatWeightBalance(summary.silver.remainingFine)}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {showLabourBox && (
        <div className="print-summary-box" style={{ marginTop: 10 }}>
          <h4>{isDibbaOnly ? 'Dibba / Rupee Account' : 'Labour & Rupee Account (Alag Hisab)'}</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {summary.labour.includePrevBalance ? (
              <div className="print-kv">
                <span>Old Rupee Balance:</span>
                <span className="mono">{formatCurrency(summary.labour.appliedPrevRupee)}</span>
              </div>
            ) : null}
            {(!isDibbaOnly || toNum(summary.labour.totalLabour) > 0) && (
              <div className="print-kv">
                <span>Bill Labour Total:</span>
                <span className="mono">{formatCurrency(summary.labour.totalLabour)}</span>
              </div>
            )}
            {showDibba && (
              <div className="print-kv">
                <span>Dibba Total (₹):</span>
                <span className="mono">{formatCurrency(summary.dibba.totalAmount)}</span>
              </div>
            )}
            <div className="print-kv">
              <span>{showDibba ? 'Rupee Cash Paid:' : 'Labour Cash Paid:'}</span>
              <span className="mono">{formatCurrency(summary.labour.cashReceived)}</span>
            </div>
            <div className="print-kv bold" style={{ borderTop: 'none', marginTop: 0, paddingTop: 2 }}>
              <span>Rupee Baaki{summary.labour.includePrevBalance ? '' : ' (This Bill)'}:</span>
              <span className="mono">{formatRupeeBalance(summary.labour.remainingRupee)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
