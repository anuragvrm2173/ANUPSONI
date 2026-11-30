import React, { useState } from 'react';
import { X, Printer, Share2, Copy, Check, FileUp } from 'lucide-react';
import PrintableBill from './PrintableBill.jsx';
import { shareBillPdfDirectly } from '../utils/billPdf.js';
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

export function buildBillShareText(billData) {
  if (!billData) return '';
  const { date, time, customer, goldRatePer10g, silverRatePerKg, items = [], summary } = billData;

  const showGold = Boolean(summary?.gold?.hasActivity);
  const showSilver = Boolean(summary?.silver?.hasActivity);
  const showDibba = Boolean(summary?.dibba?.hasActivity);
  const showLabour =
    Boolean(summary?.labour?.hasActivity) ||
    (summary?.labour?.includePrevBalance && toNum(summary?.labour?.prevRupee) !== 0);

  let title = '*GOLD & SILVER WHOLESALE LEDGER*';
  if (!showGold && !showSilver && showDibba) title = '*DIBBA / RUPEE WHOLESALE LEDGER*';
  else if (showGold && !showSilver) title = '*GOLD WHOLESALE LEDGER*';
  else if (!showGold && showSilver) title = '*SILVER WHOLESALE LEDGER*';

  const lines = [
    title,
    `Date: ${formatDateDisplay(date)}`,
    time ? `Time: ${formatTimeDisplay(time)}` : null,
    `Customer: ${customer?.name || '—'}${customer?.shopName ? ` (${customer.shopName})` : ''}`,
    customer?.mobile ? `Mobile: ${customer.mobile}` : null,
    showGold && toNum(goldRatePer10g) > 0 ? `Gold Rate (24K/10g): ${formatCurrency(goldRatePer10g)}` : null,
    showSilver && toNum(silverRatePerKg) > 0 ? `Silver Rate (100%/kg): ${formatCurrency(silverRatePerKg)}` : null,
    '',
  ].filter((l) => l !== null);

  const visibleItems = items.filter((row) => {
    if (row.metal === 'Gold') return showGold;
    if (row.metal === 'Silver') return showSilver;
    if (row.metal === 'Dibba') return showDibba;
    return true;
  });

  if (visibleItems.length > 0) {
    lines.push('*Items:*');
    visibleItems.forEach((row, idx) => {
      const c = calculateItemRow(row);
      if (row.metal === 'Dibba') {
        lines.push(`${idx + 1}. Dibba - ${row.itemName} | Cash: ${formatCurrency(c.cashAmountNum)}`);
        return;
      }
      const stampPart = row.metal === 'Gold' && row.stamp ? ` [${row.stamp}]` : '';
      lines.push(
        `${idx + 1}. ${row.metal} - ${row.itemName}${stampPart} | Net: ${formatWeight(c.netWt)}g | T:${formatWeight(
          c.touchNum
        )} W:${c.wastageNum} | Fine: ${formatWeight(c.fine)}g | Labour: ${formatCurrency(c.labourNum)}`
      );
    });
    lines.push('');
  }

  const singleMetal = (showGold && !showSilver) || (!showGold && showSilver);
  const hasSeparateRupeeDetail =
    toNum(summary?.labour?.cashReceived) > 0 ||
    (summary?.labour?.includePrevBalance && toNum(summary?.labour?.prevRupee) !== 0);

  if (showGold) {
    const prevPart = summary.gold.includePrevBalance
      ? `Prev ${formatWeight(summary.gold.appliedPrevFine)}g | `
      : '';
    lines.push(
      `*Gold Summary:* ${prevPart}Bill ${formatWeight(summary.gold.fineTotal)}g | Pay ${formatWeight(
        summary.gold.payment.totalPaymentFine
      )}g`
    );
    const goldBalLabel = singleMetal ? 'Baaki' : 'Gold Baaki';
    lines.push(
      summary.gold.hasCredit
        ? `${goldBalLabel} ${formatWeightBalance(summary.gold.remainingFine)}`
        : `${goldBalLabel} = ${formatWeight(summary.gold.remainingFine)} g`
    );
    lines.push(`${singleMetal ? 'Labour' : 'Gold Labour'} = ${formatCurrency(summary.gold.labourTotal)}`);
  }

  if (showSilver) {
    if (showGold) lines.push('');
    const prevPart = summary.silver.includePrevBalance
      ? `Prev ${formatWeight(summary.silver.appliedPrevFine)}g | `
      : '';
    lines.push(
      `*Silver Summary:* ${prevPart}Bill ${formatWeight(summary.silver.fineTotal)}g | Pay ${formatWeight(
        summary.silver.payment.totalPaymentFine
      )}g`
    );
    const silverBalLabel = singleMetal ? 'Baaki' : 'Silver Baaki';
    lines.push(
      summary.silver.hasCredit
        ? `${silverBalLabel} ${formatWeightBalance(summary.silver.remainingFine)}`
        : `${silverBalLabel} = ${formatWeight(summary.silver.remainingFine)} g`
    );
    lines.push(`${singleMetal ? 'Labour' : 'Silver Labour'} = ${formatCurrency(summary.silver.labourTotal)}`);
  }

  if (showLabour && (!singleMetal || showDibba || hasSeparateRupeeDetail)) {
    lines.push('');
    const prevPart = summary.labour.includePrevBalance
      ? `Old ${formatCurrency(summary.labour.appliedPrevRupee)} | `
      : '';
    const isDibbaOnly = !showGold && !showSilver && showDibba;
    const rupeeHeading = isDibbaOnly ? '*Dibba / Rupee Account:*' : '*Rupee / Labour Account:*';
    const billPart =
      showDibba && toNum(summary.labour.totalLabour) > 0
        ? `Labour ${formatCurrency(summary.labour.totalLabour)} + Dibba ${formatCurrency(summary.dibba.totalAmount)}`
        : showDibba
        ? `Dibba ${formatCurrency(summary.dibba.totalAmount)}`
        : `Bill ${formatCurrency(summary.labour.totalLabour)}`;
    lines.push(
      `${rupeeHeading} ${prevPart}${billPart} | Paid ${formatCurrency(summary.labour.cashReceived)}`
    );
    lines.push(
      summary.labour.hasCredit
        ? `Rupee Baaki ${formatRupeeBalance(summary.labour.remainingRupee)}`
        : `Rupee Baaki = ${formatCurrency(summary.labour.remainingRupee)}`
    );
  }

  return lines.join('\n');
}

export default function PrintLedgerModal({ isOpen, onClose, billData, onPrint, onBeforeExport }) {
  const [copied, setCopied] = useState(false);
  const [pdfNotice, setPdfNotice] = useState('');

  if (!isOpen || !billData) return null;

  function triggerAutoSave() {
    if (onBeforeExport && !billData.isHistorical) {
      onBeforeExport();
    }
  }

  async function handleSharePdf() {
    triggerAutoSave();
    setPdfNotice('');
    const res = await shareBillPdfDirectly(billData);
    if (res.status === 'opened_preview') {
      setPdfNotice('Is browser par direct PDF file share supported nahi hai — in-memory PDF preview tab khola gaya hai.');
    }
  }

  async function handleCopyText() {
    triggerAutoSave();
    const text = buildBillShareText(billData);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  }

  async function handleShare() {
    triggerAutoSave();
    const text = buildBillShareText(billData);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Wholesale Ledger - ${billData.customer?.name || 'Customer'}`,
          text,
        });
        return;
      } catch {
        // User cancelled or share unsupported; fall back to WhatsApp URL
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  function handlePrintClick() {
    triggerAutoSave();
    onPrint();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Print / Save as PDF / Share Ledger (Landscape Format)</h2>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="modal-body" style={{ background: '#e7e5e4' }}>
          <PrintableBill billData={billData} />
        </div>

        <div className="modal-foot" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {pdfNotice || 'Share PDF dabane par bill memory mein PDF banakar bina device save kiye share hoga.'}
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={handleCopyText}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Copied!' : 'Copy Text'}
            </button>
            <button type="button" className="btn" onClick={handleShare}>
              <Share2 size={15} /> Share Text
            </button>
            <button type="button" className="btn btn-gold" onClick={handleSharePdf}>
              <FileUp size={15} /> Share PDF
            </button>
            <button type="button" className="btn btn-primary" onClick={handlePrintClick}>
              <Printer size={15} /> Print / Save PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
