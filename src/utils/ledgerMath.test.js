import { describe, it, expect } from 'vitest';
import {
  roundHalfUp,
  formatWeight,
  formatWeightBalance,
  formatRupeeBalance,
  calculateItemRow,
  calculateGoldPayment,
  calculateSilverPayment,
  calculateTransactionSummary,
  computeCustomerLedgers,
} from './ledgerMath.js';

describe('Rounding rules (3 decimal places, 4th digit 0-4 keep / 5-9 round up)', () => {
  it('matches all examples from the specification', () => {
    expect(formatWeight(2.3451)).toBe('2.345');
    expect(formatWeight(2.3454)).toBe('2.345');
    expect(formatWeight(2.3455)).toBe('2.346');
    expect(formatWeight(2.3459)).toBe('2.346');
    expect(formatWeight(7.9995)).toBe('8.000');
  });

  it('handles negative balances and float edge cases cleanly', () => {
    expect(formatWeight(-39.5)).toBe('-39.500');
    expect(formatWeight(-2.3455)).toBe('-2.346');
    expect(roundHalfUp(1.005, 2)).toBe(1.01);
    expect(roundHalfUp(0, 3)).toBe(0);
  });
});

describe('Gold item & payment calculations', () => {
  it('calculates Net Weight and Fine Gold per spec example', () => {
    const row = calculateItemRow({
      metal: 'Gold',
      itemName: 'J Tops',
      stamp: 'RR',
      grossWt: 10,
      lessWt: 1,
      touch: 91.6,
      wastage: 10,
      labour: 250,
    });

    expect(row.netWt).toBe(9);
    expect(formatWeight(row.fine)).toBe('9.144');
    expect(row.labourNum).toBe(250);
  });

  it('calculates Gold Form + Cash conversion per spec example', () => {
    const payment = calculateGoldPayment(
      {
        forms: [{ formNo: 'GF-101', fineGold: 2 }],
        cashReceived: 26000,
      },
      130000
    );

    expect(formatWeight(payment.formFineTotal)).toBe('2.000');
    expect(formatWeight(payment.cashConvertedFine)).toBe('2.000');
    expect(formatWeight(payment.totalPaymentFine)).toBe('4.000');

    const summary = calculateTransactionSummary({
      items: [],
      goldRatePer10g: 130000,
      goldPayment: {
        forms: [{ formNo: 'GF-101', fineGold: 2 }],
        cashReceived: 26000,
      },
      prevGoldFine: 10.5,
    });
    expect(formatWeight(summary.gold.remainingFine)).toBe('6.500');
  });
});

describe('Silver item & payment calculations', () => {
  it('calculates Net Weight and Fine Silver per spec example', () => {
    const row = calculateItemRow({
      metal: 'Silver',
      itemName: 'Payal',
      stamp: '',
      grossWt: 100,
      lessWt: 5,
      touch: 80,
      wastage: 10,
      labour: 300,
    });

    expect(row.netWt).toBe(95);
    expect(formatWeight(row.fine)).toBe('85.500');
  });

  it('calculates Silver Form to 4 decimal places and Cash via kg rate per spec example', () => {
    const payment = calculateSilverPayment(
      {
        forms: [{ formNo: 'SF-125', silverWeight: 100, touch: 90 }],
        cashReceived: 40000,
      },
      200000
    );

    expect(payment.forms[0].fineSilver).toBe(90);
    expect(formatWeight(payment.forms[0].fineSilver, 4)).toBe('90.0000');
    expect(formatWeight(payment.cashConvertedFine)).toBe('200.000');

    const summary = calculateTransactionSummary({
      items: [],
      silverRatePerKg: 200000,
      silverPayment: {
        forms: [{ formNo: 'SF-125', silverWeight: 100, touch: 90 }],
        cashReceived: 40000,
      },
      prevSilverFine: 250.5,
    });
    expect(formatWeight(summary.silver.remainingFine)).toBe('-39.500');
    expect(summary.silver.hasCredit).toBe(true);
  });
});

describe('Mixed Gold & Silver bill + Labour cash + Previous balance toggles', () => {
  it('tracks separate Gold, Silver, and Labour/Rupee balances', () => {
    const customers = [
      {
        id: 'c1',
        name: 'Ramesh Jewellers',
        openingGoldFine: 12.45,
        openingSilverFine: 250,
        openingRupeeBalance: 25000,
      },
    ];
    const transactions = [
      {
        id: 't1',
        customerId: 'c1',
        date: '2026-11-30',
        createdAt: '2026-11-30T10:00:00Z',
        goldRatePer10g: 130000,
        silverRatePerKg: 200000,
        items: [
          {
            metal: 'Gold',
            itemName: 'J Tops',
            stamp: 'RR',
            grossWt: 10,
            lessWt: 1,
            touch: 91.6,
            wastage: 10,
            labour: 500,
          },
          {
            metal: 'Silver',
            itemName: 'Payal',
            stamp: '',
            grossWt: 100,
            lessWt: 5,
            touch: 80,
            wastage: 10,
            labour: 300,
          },
        ],
        goldPayment: { forms: [{ formNo: 'GF-1', fineGold: 2 }], cashReceived: 26000 },
        silverPayment: { forms: [{ formNo: 'SF-1', silverWeight: 100, touch: 90 }], cashReceived: 40000 },
        labourPayment: { cashReceived: 1000 },
      },
    ];

    const { customerBalances, txLedgers } = computeCustomerLedgers(customers, transactions);
    expect(formatWeight(customerBalances.c1.goldFineDue)).toBe('17.594');
    expect(formatWeight(customerBalances.c1.silverFineDue)).toBe('45.500');
    // Rupee: 25000 + (500 + 300) - 1000 = 24800
    expect(customerBalances.c1.rupeeBalance).toBe(24800);
    expect(txLedgers.t1.labour.totalLabour).toBe(800);
    expect(txLedgers.t1.labour.remainingRupee).toBe(24800);
  });

  it('supports excluding previous balance on bill while preserving true account due and activity flags', () => {
    const customers = [
      {
        id: 'c1',
        name: 'Suresh',
        openingGoldFine: 10,
        openingSilverFine: 50,
        openingRupeeBalance: 2000,
      },
    ];
    const transactions = [
      {
        id: 't1',
        customerId: 'c1',
        date: '2026-11-30',
        createdAt: '2026-11-30T10:00:00Z',
        goldRatePer10g: 130000,
        silverRatePerKg: 200000,
        includePrevGold: false,
        includePrevSilver: true,
        includePrevRupee: false,
        items: [
          {
            metal: 'Gold',
            itemName: 'J Tops',
            stamp: 'RR',
            grossWt: 10,
            lessWt: 1,
            touch: 91.6,
            wastage: 10,
            labour: 500,
          },
        ],
        goldPayment: { forms: [], cashReceived: 0 },
        silverPayment: { forms: [], cashReceived: 0 },
        labourPayment: { cashReceived: 200 },
      },
    ];

    const { customerBalances, txLedgers } = computeCustomerLedgers(customers, transactions);
    // Standalone bill shows only today's gold (9.144) and today's labour balance (500 - 200 = 300)
    expect(formatWeight(txLedgers.t1.gold.remainingFine)).toBe('9.144');
    expect(txLedgers.t1.labour.remainingRupee).toBe(300);
    expect(txLedgers.t1.gold.hasActivity).toBe(true);
    expect(txLedgers.t1.silver.hasActivity).toBe(false);

    // Overall customer account keeps opening + today's delta
    expect(formatWeight(customerBalances.c1.goldFineDue)).toBe('19.144');
    expect(customerBalances.c1.rupeeBalance).toBe(2300);
  });

  it('formats advance jama cleanly when payment exceeds due', () => {
    expect(formatWeightBalance(-39.5)).toBe('= 39.500 g advance jama');
    expect(formatWeightBalance(9.144)).toBe('9.144 g');
    expect(formatRupeeBalance(-500)).toBe('= ₹ 500 advance jama');
    expect(formatRupeeBalance(500)).toBe('₹ 500');
  });
});
