import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  calculateItemRow,
  formatWeight,
  formatWeightBalance,
  formatDateDisplay,
  formatTimeDisplay,
  roundHalfUp,
  toNum,
} from './ledgerMath.js';

export function formatPdfCurrency(value) {
  const num = roundHalfUp(value, 2);
  const isNeg = num < 0;
  const abs = Math.abs(num);
  const hasPaise = abs % 1 !== 0;
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return isNeg ? `-Rs. ${formatted}` : `Rs. ${formatted}`;
}

export function formatPdfRupeeBalance(value) {
  const rounded = roundHalfUp(value, 2);
  if (rounded < 0) {
    return `= ${formatPdfCurrency(Math.abs(rounded))} advance jama`;
  }
  return formatPdfCurrency(rounded);
}

function buildFilename(billData) {
  const rawName = (billData?.customer?.name || 'Customer')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const datePart = billData?.date || new Date().toISOString().slice(0, 10);
  return `${rawName || 'Ledger'}_${datePart}.pdf`;
}

export function generateBillPdfDoc(billData) {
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
  const showLabourBox =
    Boolean(summary?.labour?.hasActivity) ||
    (summary?.labour?.includePrevBalance && toNum(summary?.labour?.prevRupee) !== 0);

  let headerTitle = 'GOLD & SILVER WHOLESALE LEDGER';
  if (showGold && !showSilver) headerTitle = 'GOLD WHOLESALE LEDGER';
  else if (!showGold && showSilver) headerTitle = 'SILVER WHOLESALE LEDGER';

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(headerTitle, pageWidth / 2, 15, { align: 'center' });
  doc.setDrawColor(28, 25, 23);
  doc.setLineWidth(0.6);
  doc.line(margin, 18, pageWidth - margin, 18);

  // Meta Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(180, 190, 200);
  doc.setLineWidth(0.3);
  doc.rect(margin, 21, contentWidth, 16, 'FD');

  doc.setFontSize(9.5);
  const dateText = `${formatDateDisplay(date)}${time ? `  |  ${formatTimeDisplay(time)}` : ''}`;
  const colW = contentWidth / 4;

  const drawMeta = (colIdx, rowIdx, label, val) => {
    const x = margin + 3 + colIdx * colW;
    const y = 26.5 + rowIdx * 6.5;
    doc.setFont('helvetica', 'bold');
    doc.text(label, x, y);
    const labelW = doc.getTextWidth(label + ' ');
    doc.setFont('helvetica', 'normal');
    doc.text(String(val || '—'), x + labelW, y);
  };

  drawMeta(0, 0, 'Date:', dateText);
  drawMeta(1, 0, 'Customer:', customer?.name || '—');
  drawMeta(2, 0, 'Shop:', customer?.shopName || '—');
  drawMeta(3, 0, 'Mobile:', customer?.mobile || '—');

  let rateCol = 0;
  if (showGold) {
    drawMeta(rateCol++, 1, 'Gold Rate (24K/10g):', toNum(goldRatePer10g) > 0 ? formatPdfCurrency(goldRatePer10g) : '—');
  }
  if (showSilver) {
    drawMeta(rateCol++, 1, 'Silver Rate (100%/kg):', toNum(silverRatePerKg) > 0 ? formatPdfCurrency(silverRatePerKg) : '—');
  }

  // Filter table rows
  const visibleItems = items.filter((row) => {
    if (row.metal === 'Gold') return showGold;
    if (row.metal === 'Silver') return showSilver;
    return true;
  });

  const headCols = [];
  if (showGold && showSilver) headCols.push('Metal');
  headCols.push('Item');
  if (showGold) headCols.push('Stamp');
  headCols.push('Gross', 'Less', 'Net', 'Touch', 'Wastage', 'Labour (Rs.)', 'Fine (g)');

  const bodyRows =
    visibleItems.length === 0
      ? [[{ content: 'Payment Entry (No New Items)', colSpan: headCols.length, styles: { halign: 'center' } }]]
      : visibleItems.map((row) => {
          const c = calculateItemRow(row);
          const cols = [];
          if (showGold && showSilver) cols.push(row.metal);
          cols.push(row.itemName || '—');
          if (showGold) cols.push(row.metal === 'Gold' ? row.stamp || '—' : '—');
          cols.push(
            formatWeight(c.grossWtNum),
            formatWeight(c.lessWtNum),
            formatWeight(c.netWt),
            formatWeight(c.touchNum),
            String(c.wastageNum),
            formatPdfCurrency(c.labourNum),
            formatWeight(c.fine)
          );
          return cols;
        });

  const numericStartIdx = (showGold && showSilver ? 1 : 0) + 1 + (showGold ? 1 : 0);
  const columnStyles = {};
  for (let i = numericStartIdx; i < headCols.length; i++) {
    columnStyles[i] = { halign: 'right' };
  }

  autoTable(doc, {
    startY: 41,
    margin: { left: margin, right: margin },
    head: [headCols],
    body: bodyRows,
    theme: 'grid',
    styles: {
      fontSize: 8.8,
      cellPadding: 2.2,
      lineColor: [71, 85, 105],
      lineWidth: 0.25,
      textColor: [17, 17, 17],
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [28, 25, 23],
      fontStyle: 'bold',
    },
    columnStyles,
  });

  let cursorY = (doc.lastAutoTable?.finalY || 60) + 6;
  const pageHeight = doc.internal.pageSize.getHeight();
  if (cursorY > pageHeight - 60) {
    doc.addPage();
    cursorY = 15;
  }

  const drawSummaryBox = (x, y, width, title, rows) => {
    const lineH = 5.4;
    const boxH = 10 + rows.length * lineH + 3;
    doc.setDrawColor(71, 85, 105);
    doc.setLineWidth(0.35);
    doc.rect(x, y, width, boxH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(title, x + 3, y + 5.8);
    doc.setDrawColor(148, 163, 184);
    doc.line(x + 2, y + 7.5, x + width - 2, y + 7.5);

    let rowY = y + 12.2;
    rows.forEach((r) => {
      if (r.bold) {
        doc.setDrawColor(203, 213, 225);
        doc.line(x + 2, rowY - 3.6, x + width - 2, rowY - 3.6);
      }
      doc.setFont('helvetica', r.bold ? 'bold' : 'normal');
      doc.setFontSize(r.bold ? 9.2 : 8.5);
      doc.text(r.label, x + 3, rowY);
      doc.text(r.value, x + width - 3, rowY, { align: 'right' });
      rowY += lineH;
    });
    return boxH;
  };

  const goldForms = (summary?.gold?.payment?.forms || []).filter(
    (f) => f.formNo?.trim() || toNum(f.fineGold) > 0
  );
  const silverForms = (summary?.silver?.payment?.forms || []).filter(
    (f) => f.formNo?.trim() || toNum(f.silverWeight) > 0
  );

  const goldRows = showGold
    ? [
        ...(summary.gold.includePrevBalance
          ? [{ label: 'Previous Gold Balance:', value: `${formatWeight(summary.gold.appliedPrevFine)} g` }]
          : []),
        { label: 'Fine Gold Total (Bill):', value: `${formatWeight(summary.gold.fineTotal)} g` },
        { label: 'Gold Labour Total:', value: formatPdfCurrency(summary.gold.labourTotal) },
        {
          label: `Gold Form${goldForms.length ? ` (${goldForms.map((f) => f.formNo || 'No#').join(', ')})` : ''}:`,
          value: `${formatWeight(summary.gold.payment.formFineTotal)} g`,
        },
        {
          label: `Cash (${formatPdfCurrency(summary.gold.payment.cashReceived)}) -> Fine:`,
          value: `${formatWeight(summary.gold.payment.cashConvertedFine)} g`,
        },
        { label: 'Total Gold Payment:', value: `${formatWeight(summary.gold.payment.totalPaymentFine)} g` },
        {
          label: `Balance Fine Gold${summary.gold.includePrevBalance ? '' : ' (This Bill)'}:`,
          value: formatWeightBalance(summary.gold.remainingFine),
          bold: true,
        },
      ]
    : [];

  const silverRows = showSilver
    ? [
        ...(summary.silver.includePrevBalance
          ? [{ label: 'Previous Silver Balance:', value: `${formatWeight(summary.silver.appliedPrevFine)} g` }]
          : []),
        { label: 'Fine Silver Total (Bill):', value: `${formatWeight(summary.silver.fineTotal)} g` },
        { label: 'Silver Labour Total:', value: formatPdfCurrency(summary.silver.labourTotal) },
        {
          label: `Silver Form${silverForms.length ? ` (${silverForms.map((f) => f.formNo || 'No#').join(', ')})` : ''}:`,
          value: `${formatWeight(summary.silver.payment.formFineTotal, 4)} g`,
        },
        {
          label: `Cash (${formatPdfCurrency(summary.silver.payment.cashReceived)}) -> Fine:`,
          value: `${formatWeight(summary.silver.payment.cashConvertedFine)} g`,
        },
        { label: 'Total Silver Payment:', value: `${formatWeight(summary.silver.payment.totalPaymentFine)} g` },
        {
          label: `Balance Fine Silver${summary.silver.includePrevBalance ? '' : ' (This Bill)'}:`,
          value: formatWeightBalance(summary.silver.remainingFine),
          bold: true,
        },
      ]
    : [];

  let maxBoxH = 0;
  if (showGold && showSilver) {
    const halfW = (contentWidth - 6) / 2;
    const h1 = drawSummaryBox(margin, cursorY, halfW, 'GOLD SUMMARY', goldRows);
    const h2 = drawSummaryBox(margin + halfW + 6, cursorY, halfW, 'SILVER SUMMARY', silverRows);
    maxBoxH = Math.max(h1, h2);
  } else if (showGold) {
    maxBoxH = drawSummaryBox(margin, cursorY, contentWidth, 'GOLD SUMMARY', goldRows);
  } else if (showSilver) {
    maxBoxH = drawSummaryBox(margin, cursorY, contentWidth, 'SILVER SUMMARY', silverRows);
  }

  if (showLabourBox) {
    const labourY = cursorY + (maxBoxH > 0 ? maxBoxH + 4 : 0);
    const labourRows = [
      ...(summary.labour.includePrevBalance
        ? [{ label: 'Old Rupee Balance:', value: formatPdfCurrency(summary.labour.appliedPrevRupee) }]
        : []),
      { label: 'Bill Labour Total:', value: formatPdfCurrency(summary.labour.totalLabour) },
      { label: 'Labour Cash Paid:', value: formatPdfCurrency(summary.labour.cashReceived) },
      {
        label: `Rupee Baaki${summary.labour.includePrevBalance ? '' : ' (This Bill)'}:`,
        value: formatPdfRupeeBalance(summary.labour.remainingRupee),
        bold: true,
      },
    ];
    drawSummaryBox(margin, labourY, contentWidth, 'LABOUR & RUPEE ACCOUNT', labourRows);
  }

  return doc;
}

export function generateBillPdfFile(billData) {
  const doc = generateBillPdfDoc(billData);
  const filename = buildFilename(billData);
  const blob = doc.output('blob');
  const file = new File([blob], filename, { type: 'application/pdf' });
  return { blob, file, filename };
}

export async function shareBillPdfDirectly(billData) {
  const { blob, file, filename } = generateBillPdfFile(billData);

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Ledger Bill - ${billData?.customer?.name || 'Customer'}`,
          files: [file],
        });
        return { status: 'shared', filename };
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { status: 'cancelled', filename };
      }
    }
  }

  // Fallback for desktop browsers that do not support Web Share with PDF files:
  // Open in-memory PDF preview tab without downloading to disk.
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return { status: 'opened_preview', filename };
}
