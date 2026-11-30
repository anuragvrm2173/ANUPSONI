import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatWeight, formatCurrency, formatWeightBalance, formatRupeeBalance, toNum } from '../utils/ledgerMath.js';

export default function PaymentSummarySection({
  summary,
  goldRatePer10g,
  silverRatePerKg,
  goldPayment,
  setGoldPayment,
  silverPayment,
  setSilverPayment,
  labourPayment,
  setLabourPayment,
  includePrevGold,
  setIncludePrevGold,
  includePrevSilver,
  setIncludePrevSilver,
  includePrevRupee,
  setIncludePrevRupee,
}) {
  function addGoldForm() {
    setGoldPayment({
      ...goldPayment,
      forms: [
        ...(goldPayment.forms || []),
        { id: `gf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, formNo: '', fineGold: '' },
      ],
    });
  }

  function updateGoldForm(id, field, value) {
    setGoldPayment({
      ...goldPayment,
      forms: (goldPayment.forms || []).map((f) => (f.id === id ? { ...f, [field]: value } : f)),
    });
  }

  function removeGoldForm(id) {
    const remaining = (goldPayment.forms || []).filter((f) => f.id !== id);
    setGoldPayment({
      ...goldPayment,
      forms: remaining.length ? remaining : [{ id: `gf-${Date.now()}`, formNo: '', fineGold: '' }],
    });
  }

  function addSilverForm() {
    setSilverPayment({
      ...silverPayment,
      forms: [
        ...(silverPayment.forms || []),
        {
          id: `sf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          formNo: '',
          silverWeight: '',
          touch: '',
        },
      ],
    });
  }

  function updateSilverForm(id, field, value) {
    setSilverPayment({
      ...silverPayment,
      forms: (silverPayment.forms || []).map((f) => (f.id === id ? { ...f, [field]: value } : f)),
    });
  }

  function removeSilverForm(id) {
    const remaining = (silverPayment.forms || []).filter((f) => f.id !== id);
    setSilverPayment({
      ...silverPayment,
      forms: remaining.length
        ? remaining
        : [{ id: `sf-${Date.now()}`, formNo: '', silverWeight: '', touch: '' }],
    });
  }

  const goldCashEntered = toNum(goldPayment.cashReceived) > 0;
  const goldRateMissing = goldCashEntered && toNum(goldRatePer10g) <= 0;
  const silverCashEntered = toNum(silverPayment.cashReceived) > 0;
  const silverRateMissing = silverCashEntered && toNum(silverRatePerKg) <= 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="summary-payment-grid">
        {/* GOLD BILL SUMMARY & PAYMENT */}
        <div className="card summary-card-gold">
          <div className="card-header">
            <h3 className="card-title" style={{ color: 'var(--gold)' }}>
              GOLD BILL SUMMARY &amp; PAYMENT
            </h3>
            <span className="metal-pill gold">
              24K Rate: {toNum(goldRatePer10g) > 0 ? `${formatCurrency(goldRatePer10g)} / 10g` : 'Not set'}
            </span>
          </div>

          <div className="summary-kv">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, cursor: 'pointer', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={includePrevGold}
                onChange={(e) => setIncludePrevGold(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#9a6b13', cursor: 'pointer' }}
              />
              <span>Add Old Gold Fine Due ({formatWeight(summary.gold.prevFine)} g)</span>
            </label>
            <strong className="mono" style={{ color: includePrevGold ? 'var(--text)' : 'var(--text-muted)' }}>
              {includePrevGold ? `${formatWeight(summary.gold.appliedPrevFine)} g` : 'Excluded'}
            </strong>
          </div>

          <div className="summary-kv">
            <span>Current Bill F Gold Total</span>
            <strong className="mono">{formatWeight(summary.gold.fineTotal)} g</strong>
          </div>
          <div className="summary-kv">
            <span>Total Gold Payable</span>
            <strong className="mono">{formatWeight(summary.gold.grossDue)} g</strong>
          </div>
          <div className="summary-kv">
            <span>Gold Labour Total (₹ Account mein neeche)</span>
            <strong className="mono">{formatCurrency(summary.gold.labourTotal)}</strong>
          </div>

          {/* A. Gold Form Payment */}
          <div className="sub-panel">
            <div className="sub-panel-title">
              <span>A. Gold Form Payment (Fine Gold)</span>
              <button type="button" className="btn btn-sm" onClick={addGoldForm} style={{ padding: '2px 8px' }}>
                <Plus size={12} /> Add Form
              </button>
            </div>
            {(goldPayment.forms || []).map((form) => (
              <div
                key={form.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr auto',
                  gap: 8,
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <input
                  className="input input-sm"
                  placeholder="Form No. (e.g. GF-101)"
                  value={form.formNo}
                  onChange={(e) => updateGoldForm(form.id, 'formNo', e.target.value)}
                />
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.001"
                  className="input input-sm input-num"
                  placeholder="Fine Gold (g)"
                  value={form.fineGold}
                  onChange={(e) => updateGoldForm(form.id, 'fineGold', e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-danger-ghost"
                  onClick={() => removeGoldForm(form.id)}
                  title="Remove form"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <div className="summary-kv" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Fine Gold Received (Forms)</span>
              <strong className="mono">{formatWeight(summary.gold.payment.formFineTotal)} g</strong>
            </div>
          </div>

          {/* B. Gold Cash Payment */}
          <div className="sub-panel">
            <div className="sub-panel-title">
              <span>B. Gold Cash Payment (Auto Convert to Fine Gold via 10g Rate)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'center' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: 3 }}>
                  Cash Received for Gold (₹)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  step="1"
                  className="input input-sm input-num"
                  placeholder="₹ 0"
                  value={goldPayment.cashReceived}
                  onChange={(e) => setGoldPayment({ ...goldPayment, cashReceived: e.target.value })}
                />
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cash Converted to Fine Gold</div>
                <div className="mono" style={{ fontWeight: 700, fontSize: '0.96rem', marginTop: 4 }}>
                  {formatWeight(summary.gold.payment.cashConvertedFine)} g
                </div>
              </div>
            </div>
            {goldRateMissing && (
              <div className="alert-warn">
                Upar <strong>Today&apos;s Gold Rate (₹/10g)</strong> feed karein taaki cash fine gold mein convert ho sake.
              </div>
            )}
          </div>

          <div className="summary-kv" style={{ marginTop: 10 }}>
            <span>Total Payment in Fine Gold</span>
            <strong className="mono" style={{ color: 'var(--success)' }}>
              − {formatWeight(summary.gold.payment.totalPaymentFine)} g
            </strong>
          </div>
          <div className="summary-kv total">
            <span>Fine Gold Remaining {includePrevGold ? '' : '(This Bill)'}</span>
            <span className="mono" style={{ color: summary.gold.hasCredit ? '#1d4ed8' : 'var(--gold)' }}>
              {formatWeightBalance(summary.gold.remainingFine)}
            </span>
          </div>

          {summary.gold.hasCredit && (
            <div className="alert-credit">
              Excess Gold Payment: Customer credit / advance of {formatWeight(Math.abs(summary.gold.remainingFine))} g recorded.
            </div>
          )}
        </div>

        {/* SILVER BILL SUMMARY & PAYMENT */}
        <div className="card summary-card-silver">
          <div className="card-header">
            <h3 className="card-title" style={{ color: 'var(--silver)' }}>
              SILVER BILL SUMMARY &amp; PAYMENT
            </h3>
            <span className="metal-pill silver">
              100% Rate: {toNum(silverRatePerKg) > 0 ? `${formatCurrency(silverRatePerKg)} / kg` : 'Not set'}
            </span>
          </div>

          <div className="summary-kv">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, cursor: 'pointer', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={includePrevSilver}
                onChange={(e) => setIncludePrevSilver(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#475569', cursor: 'pointer' }}
              />
              <span>Add Old Silver Fine Due ({formatWeight(summary.silver.prevFine)} g)</span>
            </label>
            <strong className="mono" style={{ color: includePrevSilver ? 'var(--text)' : 'var(--text-muted)' }}>
              {includePrevSilver ? `${formatWeight(summary.silver.appliedPrevFine)} g` : 'Excluded'}
            </strong>
          </div>

          <div className="summary-kv">
            <span>Current Bill F Silver Total</span>
            <strong className="mono">{formatWeight(summary.silver.fineTotal)} g</strong>
          </div>
          <div className="summary-kv">
            <span>Total Silver Payable</span>
            <strong className="mono">{formatWeight(summary.silver.grossDue)} g</strong>
          </div>
          <div className="summary-kv">
            <span>Silver Labour Total (₹ Account mein neeche)</span>
            <strong className="mono">{formatCurrency(summary.silver.labourTotal)}</strong>
          </div>

          {/* A. Silver Form Payment */}
          <div className="sub-panel">
            <div className="sub-panel-title">
              <span>A. Silver Form Payment (Wt × Touch / 100 → 4 dec)</span>
              <button type="button" className="btn btn-sm" onClick={addSilverForm} style={{ padding: '2px 8px' }}>
                <Plus size={12} /> Add Form
              </button>
            </div>
            {(silverPayment.forms || []).map((form, idx) => {
              const computedFine = summary.silver.payment.forms[idx]?.fineSilver ?? 0;
              return (
                <div key={form.id} className="silver-form-row">
                  <input
                    className="input input-sm"
                    placeholder="Form No. (SF-125)"
                    value={form.formNo}
                    onChange={(e) => updateSilverForm(form.id, 'formNo', e.target.value)}
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.0001"
                    className="input input-sm input-num"
                    placeholder="Wt (g)"
                    value={form.silverWeight}
                    onChange={(e) => updateSilverForm(form.id, 'silverWeight', e.target.value)}
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    className="input input-sm input-num"
                    placeholder="Touch %"
                    value={form.touch}
                    onChange={(e) => updateSilverForm(form.id, 'touch', e.target.value)}
                  />
                  <div className="mono" style={{ textAlign: 'right', fontSize: '0.82rem', fontWeight: 700 }}>
                    {formatWeight(computedFine, 4)} g
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger-ghost"
                    onClick={() => removeSilverForm(form.id)}
                    title="Remove form"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
            <div className="summary-kv" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Fine Silver Received (Forms)</span>
              <strong className="mono">{formatWeight(summary.silver.payment.formFineTotal, 4)} g</strong>
            </div>
          </div>

          {/* B. Silver Cash Payment */}
          <div className="sub-panel">
            <div className="sub-panel-title">
              <span>B. Silver Cash Payment (Auto Convert to Fine Silver via kg Rate)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'center' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: 3 }}>
                  Cash Received for Silver (₹)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  step="1"
                  className="input input-sm input-num"
                  placeholder="₹ 0"
                  value={silverPayment.cashReceived}
                  onChange={(e) => setSilverPayment({ ...silverPayment, cashReceived: e.target.value })}
                />
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cash Converted to Fine Silver</div>
                <div className="mono" style={{ fontWeight: 700, fontSize: '0.96rem', marginTop: 4 }}>
                  {formatWeight(summary.silver.payment.cashConvertedFine)} g
                </div>
              </div>
            </div>
            {silverRateMissing && (
              <div className="alert-warn">
                Upar <strong>Today&apos;s Silver Rate (₹/kg)</strong> feed karein taaki cash fine silver mein convert ho sake.
              </div>
            )}
          </div>

          <div className="summary-kv" style={{ marginTop: 10 }}>
            <span>Total Payment in Fine Silver</span>
            <strong className="mono" style={{ color: 'var(--success)' }}>
              − {formatWeight(summary.silver.payment.totalPaymentFine)} g
            </strong>
          </div>
          <div className="summary-kv total">
            <span>Fine Silver Remaining {includePrevSilver ? '' : '(This Bill)'}</span>
            <span className="mono" style={{ color: summary.silver.hasCredit ? '#1d4ed8' : 'var(--silver)' }}>
              {formatWeightBalance(summary.silver.remainingFine)}
            </span>
          </div>

          {summary.silver.hasCredit && (
            <div className="alert-credit">
              Excess Silver Payment: Customer credit / advance of {formatWeight(Math.abs(summary.silver.remainingFine))} g recorded.
            </div>
          )}
        </div>
      </div>

      {/* SEPARATE LABOUR & RUPEE ACCOUNT AT THE BOTTOM */}
      <div className="card" style={{ borderTop: '4px solid var(--rupee)' }}>
        <div className="card-header">
          <h3 className="card-title" style={{ color: 'var(--rupee)' }}>
            LABOUR &amp; RUPEE ACCOUNT (Alag Rupee Hisab — Fine mein convert nahi hoga)
          </h3>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              cursor: 'pointer',
              fontSize: '0.84rem',
              fontWeight: 600,
            }}
          >
            <input
              type="checkbox"
              checked={includePrevRupee}
              onChange={(e) => setIncludePrevRupee(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: '#0f766e', cursor: 'pointer' }}
            />
            <span>Add Old Rupee Balance ({formatCurrency(summary.labour.prevRupee)})</span>
          </label>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
            alignItems: 'center',
          }}
        >
          <div className="sub-panel" style={{ marginTop: 0 }}>
            <div className="summary-kv" style={{ paddingTop: 2 }}>
              <span>Gold Labour + Silver Labour</span>
              <strong className="mono">
                {formatCurrency(summary.labour.goldLabourTotal)} + {formatCurrency(summary.labour.silverLabourTotal)}
              </strong>
            </div>
            {(summary.dibba?.totalAmount || 0) > 0 && (
              <div className="summary-kv">
                <span>Dibba Total (₹)</span>
                <strong className="mono">{formatCurrency(summary.dibba.totalAmount)}</strong>
              </div>
            )}
            <div className="summary-kv">
              <span>{(summary.dibba?.totalAmount || 0) > 0 ? 'Current Bill Rupee Total (Labour + Dibba)' : 'Current Bill Labour Total'}</span>
              <strong className="mono">{formatCurrency(summary.labour.totalRupeeBilled ?? summary.labour.totalLabour)}</strong>
            </div>
            <div className="summary-kv" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <span>Old Rupee Balance</span>
              <strong className="mono" style={{ color: includePrevRupee ? 'var(--text)' : 'var(--text-muted)' }}>
                {includePrevRupee ? formatCurrency(summary.labour.appliedPrevRupee) : 'Excluded'}
              </strong>
            </div>
          </div>

          <div className="sub-panel" style={{ marginTop: 0 }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--rupee)', display: 'block', marginBottom: 4 }}>
              Labour / Rupee Cash Paid (₹) — Alag Cash Payment
            </label>
            <input
              type="number"
              inputMode="numeric"
              step="1"
              className="input input-lg input-num"
              placeholder="₹ 0"
              value={labourPayment.cashReceived}
              onChange={(e) => setLabourPayment({ ...labourPayment, cashReceived: e.target.value })}
            />
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Yeh cash sirf Labour / Rupee balance mein se minus hoga.
            </div>
          </div>

          <div className="kpi-box rupee" style={{ padding: '14px 16px' }}>
            <div className="kpi-label">Total Payable: {formatCurrency(summary.labour.grossDue)}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Labour Cash Paid: <strong className="mono">− {formatCurrency(summary.labour.cashReceived)}</strong>
            </div>
            <div
              className="kpi-value mono"
              style={{
                color: summary.labour.hasCredit ? '#1d4ed8' : 'var(--rupee)',
                marginTop: 6,
                fontSize: summary.labour.hasCredit ? '1.12rem' : '1.35rem',
              }}
            >
              {summary.labour.hasCredit
                ? formatRupeeBalance(summary.labour.remainingRupee)
                : `Baaki: ${formatCurrency(summary.labour.remainingRupee)}`}
            </div>
            <div className="kpi-sub">
              {summary.labour.hasCredit
                ? 'Customer Rupee Advance / Credit'
                : includePrevRupee
                ? 'Total Rupee Baaki'
                : 'This Bill Rupee Baaki'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
