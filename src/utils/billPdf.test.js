import { describe, it, expect } from 'vitest';
import { calculateTransactionSummary, computeCustomerStatement } from './ledgerMath.js';
import { generateBillPdfDoc, generateStatementPdfDoc } from './billPdf.js';

describe('billPdf generator', () => {
  it('generates a valid PDF for Gold-only bill with advance jama', () => {
    const items = [
      {
        id: 'r1',
        metal: 'Gold',
        itemName: 'J Tops',
        stamp: 'RR',
        grossWt: '2',
        lessWt: '1',
        touch: '65',
        wastage: '10',
        labour: '30',
      },
    ];
    const summary = calculateTransactionSummary({
      items,
      goldRatePer10g: 130000,
      goldPayment: { forms: [{ formNo: 'GF-1', fineGold: '2' }], cashReceived: '' },
      prevGoldFine: 0,
    });

    const doc = generateBillPdfDoc({
      date: '2026-11-30',
      time: '22:15',
      customer: { name: 'Anurag Verma', shopName: 'Anchal Jewellers', mobile: '9984750136' },
      goldRatePer10g: 130000,
      silverRatePerKg: 0,
      items,
      summary,
    });

    const bytes = new Uint8Array(doc.output('arraybuffer'));
    const header = String.fromCharCode(...bytes.slice(0, 5));
    expect(header).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(800);
  });

  it('generates a valid PDF for mixed Gold & Silver bill', () => {
    const items = [
      { metal: 'Gold', itemName: 'J Tops', stamp: 'RR', grossWt: '5', lessWt: '0.5', touch: '91.6', wastage: '10', labour: '100' },
      { metal: 'Silver', itemName: 'Payal', stamp: '', grossWt: '100', lessWt: '5', touch: '80', wastage: '10', labour: '200' },
    ];
    const summary = calculateTransactionSummary({
      items,
      goldRatePer10g: 130000,
      silverRatePerKg: 200000,
      prevGoldFine: 1,
      prevSilverFine: 10,
    });

    const doc = generateBillPdfDoc({
      date: '2026-11-30',
      time: '22:20',
      customer: { name: 'Ramesh', shopName: 'Laxmi Jewellers', mobile: '9876543210' },
      goldRatePer10g: 130000,
      silverRatePerKg: 200000,
      items,
      summary,
    });

    const bytes = new Uint8Array(doc.output('arraybuffer'));
    const header = String.fromCharCode(...bytes.slice(0, 5));
    expect(header).toBe('%PDF-');
  });

  it('generates a valid Customer Khata Statement PDF', () => {
    const customer = { id: 'c1', name: 'Anurag Verma', shopName: 'Anchal Jewellers', mobile: '9984750136', openingGoldFine: 2 };
    const transactions = [
      {
        id: 't1',
        customerId: 'c1',
        date: '2026-11-30',
        time: '22:15',
        goldRatePer10g: 130000,
        items: [{ metal: 'Gold', itemName: 'J Tops', stamp: 'RR', grossWt: 2, lessWt: 1, touch: 65, wastage: 10, labour: 30 }],
        goldPayment: { forms: [{ formNo: 'GF-1', fineGold: 3 }], cashReceived: 0 },
      },
    ];
    const stmt = computeCustomerStatement({ customer, transactions });
    const doc = generateStatementPdfDoc(stmt);
    const bytes = new Uint8Array(doc.output('arraybuffer'));
    expect(String.fromCharCode(...bytes.slice(0, 5))).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(800);
  });
});
