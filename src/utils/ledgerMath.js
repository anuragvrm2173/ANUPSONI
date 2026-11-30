/**
 * Core calculation and rounding utilities for Gold & Silver Wholesale Fine Ledger.
 * Internal calculations preserve full floating precision; display checkpoints use
 * exact round-half-up (4th decimal 0-4 -> keep, 5-9 -> round up for 3 decimals).
 */

export function toNum(val) {
  if (val === '' || val === null || val === undefined) return 0;
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Exact round-half-up (away from zero) to `decimals` places,
 * immune to binary floating-point representation drift (e.g. 1.005 or 2.3455).
 */
export function roundHalfUp(value, decimals = 3) {
  const num = toNum(value);
  if (num === 0) return 0;

  const sign = num < 0 ? -1 : 1;
  const abs = Math.abs(num);

  // Clean binary float noise (e.g. 9.144000000000001 or 1.0049999999999999)
  const clean = Number(abs.toPrecision(13));

  let str = clean.toString();
  if (str.includes('e') || str.includes('E')) {
    str = clean.toFixed(Math.max(decimals + 6, 12));
  }

  const [intPartRaw, fracPartRaw = ''] = str.split('.');
  const paddedFrac = fracPartRaw.padEnd(decimals + 2, '0');
  const keepFrac = paddedFrac.slice(0, decimals);
  const nextDigit = Number(paddedFrac[decimals] || '0');

  let scaled = BigInt(intPartRaw + keepFrac);
  if (nextDigit >= 5) {
    scaled += 1n;
  }

  const divisor = 10n ** BigInt(decimals);
  const intOut = scaled / divisor;
  const fracOut = (scaled % divisor).toString().padStart(decimals, '0');
  const result = Number(decimals > 0 ? `${intOut}.${fracOut}` : `${intOut}`);
  return result === 0 ? 0 : sign * result;
}

export function formatWeight(value, decimals = 3) {
  const rounded = roundHalfUp(value, decimals);
  return rounded.toFixed(decimals);
}

export function formatCurrency(value) {
  const num = roundHalfUp(value, 2);
  const isNeg = num < 0;
  const abs = Math.abs(num);
  const hasPaise = abs % 1 !== 0;
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return isNeg ? `-₹ ${formatted}` : `₹ ${formatted}`;
}

export function formatWeightBalance(value, decimals = 3) {
  const rounded = roundHalfUp(value, decimals);
  if (rounded < 0) {
    return `= ${Math.abs(rounded).toFixed(decimals)} g advance jama`;
  }
  return `${rounded.toFixed(decimals)} g`;
}

export function formatRupeeBalance(value) {
  const rounded = roundHalfUp(value, 2);
  if (rounded < 0) {
    return `= ${formatCurrency(Math.abs(rounded))} advance jama`;
  }
  return formatCurrency(rounded);
}

export function formatDateDisplay(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export function formatTimeDisplay(timeStr) {
  if (!timeStr) return '';
  const [hRaw, mRaw] = timeStr.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[monthIdx] || parts[1]}`;
}

/**
 * Computes Net Weight, Fine Weight, and Labour/Cash for a Gold, Silver, or Dibba item row.
 */
export function calculateItemRow(row) {
  if (row.metal === 'Dibba') {
    const cashAmount = toNum(row.cashAmount ?? row.labour);
    return {
      ...row,
      grossWtNum: 0,
      lessWtNum: 0,
      netWt: 0,
      touchNum: 0,
      wastageNum: 0,
      labourNum: 0,
      cashAmountNum: cashAmount,
      fine: 0,
    };
  }

  const grossWt = toNum(row.grossWt);
  const lessWt = toNum(row.lessWt);
  const netWt = grossWt - lessWt;
  const touch = toNum(row.touch);
  const wastage = toNum(row.wastage);
  const labour = toNum(row.labour);
  const fine = netWt * ((touch + wastage) / 100);

  return {
    ...row,
    grossWtNum: grossWt,
    lessWtNum: lessWt,
    netWt,
    touchNum: touch,
    wastageNum: wastage,
    labourNum: labour,
    cashAmountNum: 0,
    fine,
  };
}

/**
 * Computes Gold payment totals (Gold Form + Cash converted using today's 24K rate / 10g).
 */
export function calculateGoldPayment(goldPayment = {}, goldRatePer10g = 0) {
  const forms = Array.isArray(goldPayment.forms) ? goldPayment.forms : [];
  const formFineTotal = forms.reduce((sum, f) => sum + toNum(f.fineGold), 0);
  const cashReceived = toNum(goldPayment.cashReceived);
  const rate = toNum(goldRatePer10g);
  const cashConvertedFine = rate > 0 && cashReceived > 0 ? (cashReceived / rate) * 10 : 0;
  const totalPaymentFine = formFineTotal + cashConvertedFine;

  return {
    forms: forms.map((f) => ({
      ...f,
      fineGoldNum: toNum(f.fineGold),
    })),
    formFineTotal,
    cashReceived,
    cashConvertedFine,
    totalPaymentFine,
  };
}

/**
 * Computes Silver payment totals:
 * - Silver Form: Silver Weight * (Touch / 100), calculated to 4 decimal places.
 * - Cash: (Money Received / Silver Rate per kg) * 1000.
 */
export function calculateSilverPayment(silverPayment = {}, silverRatePerKg = 0) {
  const forms = Array.isArray(silverPayment.forms) ? silverPayment.forms : [];
  const computedForms = forms.map((f) => {
    const silverWeight = toNum(f.silverWeight);
    const touch = toNum(f.touch);
    const fineSilver = roundHalfUp(silverWeight * (touch / 100), 4);
    return {
      ...f,
      silverWeightNum: silverWeight,
      touchNum: touch,
      fineSilver,
    };
  });

  const formFineTotal = computedForms.reduce((sum, f) => sum + f.fineSilver, 0);
  const cashReceived = toNum(silverPayment.cashReceived);
  const rate = toNum(silverRatePerKg);
  const cashConvertedFine = rate > 0 && cashReceived > 0 ? (cashReceived / rate) * 1000 : 0;
  const totalPaymentFine = formFineTotal + cashConvertedFine;

  return {
    forms: computedForms,
    formFineTotal,
    cashReceived,
    cashConvertedFine,
    totalPaymentFine,
  };
}

/**
 * Computes complete Gold, Silver, and Labour/Rupee summary for a transaction.
 */
export function calculateTransactionSummary({
  items = [],
  goldRatePer10g = 0,
  silverRatePerKg = 0,
  goldPayment = {},
  silverPayment = {},
  labourPayment = {},
  prevGoldFine = 0,
  prevSilverFine = 0,
  prevRupeeDue = 0,
  includePrevGold = true,
  includePrevSilver = true,
  includePrevRupee = true,
}) {
  const computedItems = items.map(calculateItemRow);
  const goldItems = computedItems.filter((item) => item.metal === 'Gold');
  const silverItems = computedItems.filter((item) => item.metal === 'Silver');
  const dibbaItems = computedItems.filter((item) => item.metal === 'Dibba');

  const goldFineTotal = goldItems.reduce((sum, item) => sum + item.fine, 0);
  const goldLabourTotal = goldItems.reduce((sum, item) => sum + item.labourNum, 0);
  const silverFineTotal = silverItems.reduce((sum, item) => sum + item.fine, 0);
  const silverLabourTotal = silverItems.reduce((sum, item) => sum + item.labourNum, 0);
  const dibbaTotal = dibbaItems.reduce((sum, item) => sum + item.cashAmountNum, 0);

  const goldPay = calculateGoldPayment(goldPayment, goldRatePer10g);
  const silverPay = calculateSilverPayment(silverPayment, silverRatePerKg);

  const hasGoldForm = goldPay.forms.some((f) => (f.formNo || '').trim() !== '' || f.fineGoldNum > 0);
  const hasGoldActivity = goldItems.length > 0 || hasGoldForm || goldPay.cashReceived > 0;

  const hasSilverForm = silverPay.forms.some(
    (f) => (f.formNo || '').trim() !== '' || f.silverWeightNum > 0
  );
  const hasSilverActivity = silverItems.length > 0 || hasSilverForm || silverPay.cashReceived > 0;
  const hasDibbaActivity = dibbaItems.length > 0;

  const prevGold = toNum(prevGoldFine);
  const prevSilver = toNum(prevSilverFine);
  const appliedPrevGold = includePrevGold ? prevGold : 0;
  const appliedPrevSilver = includePrevSilver ? prevSilver : 0;

  const goldGrossDue = appliedPrevGold + goldFineTotal;
  const goldRemainingFine = goldGrossDue - goldPay.totalPaymentFine;
  const goldNetChange = goldFineTotal - goldPay.totalPaymentFine;

  const silverGrossDue = appliedPrevSilver + silverFineTotal;
  const silverRemainingFine = silverGrossDue - silverPay.totalPaymentFine;
  const silverNetChange = silverFineTotal - silverPay.totalPaymentFine;

  // Separate Labour + Dibba / Rupee account
  const totalLabour = goldLabourTotal + silverLabourTotal;
  const totalRupeeBilled = totalLabour + dibbaTotal;
  const prevRupee = toNum(prevRupeeDue);
  const appliedPrevRupee = includePrevRupee ? prevRupee : 0;
  const labourCashReceived = toNum(labourPayment?.cashReceived);
  const labourGrossDue = appliedPrevRupee + totalRupeeBilled;
  const remainingRupee = labourGrossDue - labourCashReceived;
  const labourNetChange = totalRupeeBilled - labourCashReceived;
  const hasLabourActivity = totalRupeeBilled > 0 || labourCashReceived > 0 || hasDibbaActivity;

  return {
    computedItems,
    gold: {
      hasActivity: hasGoldActivity,
      itemCount: goldItems.length,
      fineTotal: goldFineTotal,
      labourTotal: goldLabourTotal,
      prevFine: prevGold,
      appliedPrevFine: appliedPrevGold,
      includePrevBalance: includePrevGold,
      grossDue: goldGrossDue,
      payment: goldPay,
      remainingFine: goldRemainingFine,
      netChange: goldNetChange,
      hasCredit: roundHalfUp(goldRemainingFine, 3) < 0,
    },
    silver: {
      hasActivity: hasSilverActivity,
      itemCount: silverItems.length,
      fineTotal: silverFineTotal,
      labourTotal: silverLabourTotal,
      prevFine: prevSilver,
      appliedPrevFine: appliedPrevSilver,
      includePrevBalance: includePrevSilver,
      grossDue: silverGrossDue,
      payment: silverPay,
      remainingFine: silverRemainingFine,
      netChange: silverNetChange,
      hasCredit: roundHalfUp(silverRemainingFine, 3) < 0,
    },
    dibba: {
      hasActivity: hasDibbaActivity,
      itemCount: dibbaItems.length,
      totalAmount: dibbaTotal,
    },
    labour: {
      hasActivity: hasLabourActivity,
      goldLabourTotal,
      silverLabourTotal,
      totalLabour,
      dibbaTotal,
      totalRupeeBilled,
      prevRupee,
      appliedPrevRupee,
      includePrevBalance: includePrevRupee,
      grossDue: labourGrossDue,
      cashReceived: labourCashReceived,
      remainingRupee,
      netChange: labourNetChange,
      hasCredit: roundHalfUp(remainingRupee, 2) < 0,
    },
  };
}

export function getCustomerOpeningRupee(customer) {
  if (!customer) return 0;
  if (customer.openingRupeeBalance !== undefined && customer.openingRupeeBalance !== null) {
    return toNum(customer.openingRupeeBalance);
  }
  return toNum(customer.rupeeBalance);
}

/**
 * Chronologically computes running Gold, Silver, and Rupee/Labour balances across all
 * saved transactions for every customer.
 */
export function computeCustomerLedgers(customers = [], transactions = []) {
  const customerBalances = {};
  const txLedgers = {};

  for (const c of customers) {
    customerBalances[c.id] = {
      goldFineDue: toNum(c.openingGoldFine),
      silverFineDue: toNum(c.openingSilverFine),
      rupeeBalance: getCustomerOpeningRupee(c),
      transactions: [],
    };
  }

  const sortedTxs = [...transactions].sort((a, b) => {
    const dateCmp = (a.date || '').localeCompare(b.date || '');
    if (dateCmp !== 0) return dateCmp;
    const timeCmp = (a.time || '').localeCompare(b.time || '');
    if (timeCmp !== 0) return timeCmp;
    return (a.createdAt || '').localeCompare(b.createdAt || '');
  });

  for (const tx of sortedTxs) {
    if (!customerBalances[tx.customerId]) {
      customerBalances[tx.customerId] = {
        goldFineDue: 0,
        silverFineDue: 0,
        rupeeBalance: 0,
        transactions: [],
      };
    }

    const bucket = customerBalances[tx.customerId];
    const summary = calculateTransactionSummary({
      items: tx.items || [],
      goldRatePer10g: tx.goldRatePer10g,
      silverRatePerKg: tx.silverRatePerKg,
      goldPayment: tx.goldPayment,
      silverPayment: tx.silverPayment,
      labourPayment: tx.labourPayment,
      prevGoldFine: bucket.goldFineDue,
      prevSilverFine: bucket.silverFineDue,
      prevRupeeDue: bucket.rupeeBalance,
      includePrevGold: tx.includePrevGold !== false,
      includePrevSilver: tx.includePrevSilver !== false,
      includePrevRupee: tx.includePrevRupee !== false,
    });

    bucket.goldFineDue += summary.gold.netChange;
    bucket.silverFineDue += summary.silver.netChange;
    bucket.rupeeBalance += summary.labour.netChange;

    summary.accountAfter = {
      goldFineDue: bucket.goldFineDue,
      silverFineDue: bucket.silverFineDue,
      rupeeBalance: bucket.rupeeBalance,
    };

    bucket.transactions.push({ tx, summary });
    txLedgers[tx.id] = summary;
  }

  return { customerBalances, txLedgers };
}

/**
 * Builds concise item label for short old-history display (e.g., "Jhumka" or "J Tops, Bali").
 */
export function getShortItemsLabel(tx) {
  const items = tx?.items || [];
  if (items.length === 0) {
    const hasGoldPay =
      toNum(tx?.goldPayment?.cashReceived) > 0 ||
      (tx?.goldPayment?.forms || []).some((f) => toNum(f.fineGold) > 0);
    const hasSilverPay =
      toNum(tx?.silverPayment?.cashReceived) > 0 ||
      (tx?.silverPayment?.forms || []).some((f) => toNum(f.silverWeight) > 0);
    const hasLabourPay = toNum(tx?.labourPayment?.cashReceived) > 0;
    const parts = [];
    if (hasGoldPay) parts.push('Gold');
    if (hasSilverPay) parts.push('Silver');
    if (hasLabourPay) parts.push('Labour');
    return parts.length ? `${parts.join(' + ')} Payment` : 'Entry';
  }
  const names = items.map((i) => i.itemName).filter(Boolean);
  if (names.length <= 2) return names.join(', ');
  return `${names[0]}, ${names[1]} +${names.length - 2}`;
}

/**
 * Computes daily hisaab totals (billed fine, form/cash received, labour & cash in) for a specific ISO date.
 */
export function computeDateSummary(transactions = [], targetDate = '') {
  const dayTxs = targetDate ? transactions.filter((t) => t.date === targetDate) : transactions;

  const acc = {
    date: targetDate,
    entryCount: dayTxs.length,
    goldFineBilled: 0,
    goldFormFineReceived: 0,
    goldCashReceived: 0,
    goldCashConvertedFine: 0,
    goldTotalFineReceived: 0,
    silverFineBilled: 0,
    silverFormFineReceived: 0,
    silverCashReceived: 0,
    silverCashConvertedFine: 0,
    silverTotalFineReceived: 0,
    totalLabourBilled: 0,
    totalDibbaBilled: 0,
    labourCashReceived: 0,
    totalCashReceived: 0,
  };

  for (const tx of dayTxs) {
    const s = calculateTransactionSummary({
      items: tx.items || [],
      goldRatePer10g: tx.goldRatePer10g,
      silverRatePerKg: tx.silverRatePerKg,
      goldPayment: tx.goldPayment,
      silverPayment: tx.silverPayment,
      labourPayment: tx.labourPayment,
    });

    acc.goldFineBilled += s.gold.fineTotal;
    acc.goldFormFineReceived += s.gold.payment.formFineTotal;
    acc.goldCashReceived += s.gold.payment.cashReceived;
    acc.goldCashConvertedFine += s.gold.payment.cashConvertedFine;
    acc.goldTotalFineReceived += s.gold.payment.totalPaymentFine;

    acc.silverFineBilled += s.silver.fineTotal;
    acc.silverFormFineReceived += s.silver.payment.formFineTotal;
    acc.silverCashReceived += s.silver.payment.cashReceived;
    acc.silverCashConvertedFine += s.silver.payment.cashConvertedFine;
    acc.silverTotalFineReceived += s.silver.payment.totalPaymentFine;

    acc.totalLabourBilled += s.labour.totalLabour;
    acc.totalDibbaBilled += s.dibba.totalAmount;
    acc.labourCashReceived += s.labour.cashReceived;
  }

  acc.totalCashReceived = acc.goldCashReceived + acc.silverCashReceived + acc.labourCashReceived;
  return acc;
}

/**
 * Computes total market receivable, customer advance credits, and ranked due list across all customers.
 */
export function computeMarketTotals(customers = [], customerBalances = {}) {
  let netGoldDue = 0;
  let netSilverDue = 0;
  let netRupeeDue = 0;
  let totalGoldReceivable = 0;
  let totalSilverReceivable = 0;
  let totalRupeeReceivable = 0;
  let totalGoldAdvance = 0;
  let totalSilverAdvance = 0;
  let totalRupeeAdvance = 0;

  const customerRows = customers.map((c) => {
    const bal = customerBalances[c.id];
    const goldDue = bal ? bal.goldFineDue : toNum(c.openingGoldFine);
    const silverDue = bal ? bal.silverFineDue : toNum(c.openingSilverFine);
    const rupeeDue = bal ? bal.rupeeBalance : getCustomerOpeningRupee(c);

    netGoldDue += goldDue;
    netSilverDue += silverDue;
    netRupeeDue += rupeeDue;

    if (roundHalfUp(goldDue, 3) > 0) totalGoldReceivable += goldDue;
    else if (roundHalfUp(goldDue, 3) < 0) totalGoldAdvance += Math.abs(goldDue);

    if (roundHalfUp(silverDue, 3) > 0) totalSilverReceivable += silverDue;
    else if (roundHalfUp(silverDue, 3) < 0) totalSilverAdvance += Math.abs(silverDue);

    if (roundHalfUp(rupeeDue, 2) > 0) totalRupeeReceivable += rupeeDue;
    else if (roundHalfUp(rupeeDue, 2) < 0) totalRupeeAdvance += Math.abs(rupeeDue);

    return {
      customer: c,
      goldDue,
      silverDue,
      rupeeDue,
      txCount: bal?.transactions?.length || 0,
    };
  });

  const rankedCustomers = [...customerRows].sort((a, b) => {
    const scoreA = Math.abs(a.goldDue) * 1000 + Math.abs(a.silverDue) * 10 + Math.abs(a.rupeeDue) * 0.01;
    const scoreB = Math.abs(b.goldDue) * 1000 + Math.abs(b.silverDue) * 10 + Math.abs(b.rupeeDue) * 0.01;
    return scoreB - scoreA;
  });

  return {
    netGoldDue,
    netSilverDue,
    netRupeeDue,
    totalGoldReceivable,
    totalSilverReceivable,
    totalRupeeReceivable,
    totalGoldAdvance,
    totalSilverAdvance,
    totalRupeeAdvance,
    rankedCustomers,
  };
}

/**
 * Builds a chronological Customer Khata Statement for an optional [fromDate, toDate] range.
 */
export function computeCustomerStatement({ customer, transactions = [], fromDate = '', toDate = '' }) {
  if (!customer) return null;

  let runningGold = toNum(customer.openingGoldFine);
  let runningSilver = toNum(customer.openingSilverFine);
  let runningRupee = getCustomerOpeningRupee(customer);

  const custTxs = transactions
    .filter((t) => t.customerId === customer.id)
    .sort((a, b) => {
      const d = (a.date || '').localeCompare(b.date || '');
      if (d !== 0) return d;
      const tm = (a.time || '').localeCompare(b.time || '');
      if (tm !== 0) return tm;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });

  let periodOpening = {
    gold: runningGold,
    silver: runningSilver,
    rupee: runningRupee,
  };
  let periodStarted = !fromDate;
  const rows = [];

  for (const tx of custTxs) {
    const s = calculateTransactionSummary({
      items: tx.items || [],
      goldRatePer10g: tx.goldRatePer10g,
      silverRatePerKg: tx.silverRatePerKg,
      goldPayment: tx.goldPayment,
      silverPayment: tx.silverPayment,
      labourPayment: tx.labourPayment,
      prevGoldFine: runningGold,
      prevSilverFine: runningSilver,
      prevRupeeDue: runningRupee,
    });

    runningGold += s.gold.netChange;
    runningSilver += s.silver.netChange;
    runningRupee += s.labour.netChange;

    if (fromDate && (tx.date || '') < fromDate) {
      periodOpening = { gold: runningGold, silver: runningSilver, rupee: runningRupee };
      continue;
    }

    periodStarted = true;
    if (toDate && (tx.date || '') > toDate) {
      continue;
    }

    const goldForms = (tx.goldPayment?.forms || []).map((f) => f.formNo?.trim()).filter(Boolean);
    const silverForms = (tx.silverPayment?.forms || []).map((f) => f.formNo?.trim()).filter(Boolean);
    const formTags = [...goldForms.map((n) => `Au:${n}`), ...silverForms.map((n) => `Ag:${n}`)];

    rows.push({
      tx,
      summary: s,
      itemsLabel: getShortItemsLabel(tx),
      formTags,
      afterGold: runningGold,
      afterSilver: runningSilver,
      afterRupee: runningRupee,
    });
  }

  if (!periodStarted) {
    periodOpening = { gold: runningGold, silver: runningSilver, rupee: runningRupee };
  }

  const lastRow = rows[rows.length - 1];
  const closingBalance = lastRow
    ? { gold: lastRow.afterGold, silver: lastRow.afterSilver, rupee: lastRow.afterRupee }
    : { ...periodOpening };

  return {
    customer,
    fromDate,
    toDate,
    periodOpening,
    rows,
    closingBalance,
  };
}
