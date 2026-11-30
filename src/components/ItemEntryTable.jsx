import React from 'react';
import { Plus, Trash2, Copy } from 'lucide-react';
import { calculateItemRow, formatWeight, formatCurrency } from '../utils/ledgerMath.js';

export default function ItemEntryTable({
  items,
  onChangeItems,
  goldItems,
  goldStamps,
  silverItems,
  selectedCustomer,
}) {
  function createBlankRow(metal) {
    if (metal === 'Silver') {
      const firstSilver = silverItems[0];
      return {
        id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        metal: 'Silver',
        itemName: firstSilver?.name || 'Payal',
        stamp: '',
        grossWt: '',
        lessWt: '',
        touch: firstSilver ? String(firstSilver.touch) : '0',
        wastage: selectedCustomer ? String(selectedCustomer.defaultSilverWastage ?? 10) : '10',
        labour: firstSilver ? String(firstSilver.labour) : '0',
      };
    }

    const firstStamp = goldStamps[0];
    return {
      id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      metal: 'Gold',
      itemName: goldItems[0] || 'J Tops',
      stamp: firstStamp?.name || 'RR',
      grossWt: '',
      lessWt: '',
      touch: firstStamp ? String(firstStamp.touch) : '91.6',
      wastage: selectedCustomer ? String(selectedCustomer.defaultGoldWastage ?? 10) : '10',
      labour: firstStamp ? String(firstStamp.labour) : '0',
    };
  }

  function addRow(metal) {
    onChangeItems([...items, createBlankRow(metal)]);
  }

  function duplicateRow(row) {
    onChangeItems([
      ...items,
      {
        ...row,
        id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      },
    ]);
  }

  function removeRow(id) {
    onChangeItems(items.filter((r) => r.id !== id));
  }

  function updateRow(id, patch) {
    onChangeItems(items.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function handleMetalChange(row, newMetal) {
    if (newMetal === row.metal) return;
    const blank = createBlankRow(newMetal);
    updateRow(row.id, {
      metal: newMetal,
      itemName: blank.itemName,
      stamp: blank.stamp,
      touch: blank.touch,
      wastage: blank.wastage,
      labour: blank.labour,
    });
  }

  function handleStampChange(row, stampName) {
    const found = goldStamps.find((s) => s.name === stampName);
    updateRow(row.id, {
      stamp: stampName,
      touch: found ? String(found.touch) : row.touch,
      labour: found ? String(found.labour) : row.labour,
    });
  }

  function handleSilverItemChange(row, itemName) {
    const found = silverItems.find((s) => s.name === itemName);
    updateRow(row.id, {
      itemName,
      touch: found ? String(found.touch) : row.touch,
      labour: found ? String(found.labour) : row.labour,
    });
  }

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            Mixed-Metal Item Entry Table
            <span style={{ fontWeight: 500, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              (Ek hi bill mein Gold aur Silver dono items add karein)
            </span>
          </h3>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-gold btn-sm" onClick={() => addRow('Gold')}>
            <Plus size={14} /> Add Gold Item
          </button>
          <button type="button" className="btn btn-silver btn-sm" onClick={() => addRow('Silver')}>
            <Plus size={14} /> Add Silver Item
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div
          style={{
            border: '1px dashed var(--border-strong)',
            borderRadius: 8,
            padding: '22px 16px',
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          <p style={{ margin: 0, fontWeight: 600 }}>Abhi koi item row add nahi hai.</p>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem' }}>
            Naya item jodne ke liye upar <strong>Add Gold Item</strong> ya <strong>Add Silver Item</strong> click karein (ya sirf payment entry ke liye neeche payment daalkar save karein).
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th style={{ width: 34 }}>#</th>
                <th style={{ width: 96 }}>Metal</th>
                <th style={{ minWidth: 135 }}>Item</th>
                <th style={{ minWidth: 100 }}>Stamp</th>
                <th className="num" style={{ minWidth: 96 }}>Gross Wt (g)</th>
                <th className="num" style={{ minWidth: 90 }}>Less Wt (g)</th>
                <th className="num" style={{ minWidth: 90 }}>Net Wt (g)</th>
                <th className="num" style={{ minWidth: 86 }}>Touch (%)</th>
                <th className="num" style={{ minWidth: 112 }}>Wastage (%)</th>
                <th className="num" style={{ minWidth: 96 }}>Labour (₹)</th>
                <th className="num" style={{ minWidth: 102 }}>Fine (g)</th>
                <th style={{ width: 72 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row, index) => {
                const calc = calculateItemRow(row);
                const isGold = row.metal === 'Gold';

                return (
                  <tr key={row.id} className={isGold ? 'row-gold' : 'row-silver'}>
                    <td className="mono">{index + 1}</td>
                    <td>
                      <select
                        className="select input-sm"
                        value={row.metal}
                        onChange={(e) => handleMetalChange(row, e.target.value)}
                      >
                        <option value="Gold">Gold</option>
                        <option value="Silver">Silver</option>
                      </select>
                    </td>

                    <td>
                      {isGold ? (
                        <select
                          className="select input-sm"
                          value={row.itemName}
                          onChange={(e) => updateRow(row.id, { itemName: e.target.value })}
                        >
                          {!goldItems.includes(row.itemName) && row.itemName ? (
                            <option value={row.itemName}>{row.itemName}</option>
                          ) : null}
                          {goldItems.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          className="select input-sm"
                          value={row.itemName}
                          onChange={(e) => handleSilverItemChange(row, e.target.value)}
                        >
                          {!silverItems.some((s) => s.name === row.itemName) && row.itemName ? (
                            <option value={row.itemName}>{row.itemName}</option>
                          ) : null}
                          {silverItems.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    <td>
                      {isGold ? (
                        <select
                          className="select input-sm"
                          value={row.stamp}
                          onChange={(e) => handleStampChange(row, e.target.value)}
                        >
                          {!goldStamps.some((s) => s.name === row.stamp) && row.stamp ? (
                            <option value={row.stamp}>{row.stamp}</option>
                          ) : null}
                          {goldStamps.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', display: 'block', textAlign: 'center' }}>—</span>
                      )}
                    </td>

                    <td>
                      <input
                        type="number"
                        step="0.001"
                        className="input input-sm input-num"
                        value={row.grossWt}
                        onChange={(e) => updateRow(row.id, { grossWt: e.target.value })}
                        placeholder="0.000"
                      />
                    </td>

                    <td>
                      <input
                        type="number"
                        step="0.001"
                        className="input input-sm input-num"
                        value={row.lessWt}
                        onChange={(e) => updateRow(row.id, { lessWt: e.target.value })}
                        placeholder="0.000"
                      />
                    </td>

                    <td className="num mono" style={{ fontWeight: 700, background: 'rgba(0,0,0,0.02)' }}>
                      {formatWeight(calc.netWt)}
                    </td>

                    <td>
                      <input
                        type="number"
                        step="0.001"
                        className="input input-sm input-num"
                        value={row.touch}
                        onChange={(e) => updateRow(row.id, { touch: e.target.value })}
                        placeholder="0.000"
                      />
                    </td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                        <button
                          type="button"
                          className={`chip ${String(row.wastage) === '10' ? 'active' : ''}`}
                          style={{ padding: '2px 5px', fontSize: '0.68rem' }}
                          onClick={() => updateRow(row.id, { wastage: '10' })}
                          title="Set wastage 10"
                        >
                          10
                        </button>
                        <button
                          type="button"
                          className={`chip ${String(row.wastage) === '9' ? 'active' : ''}`}
                          style={{ padding: '2px 5px', fontSize: '0.68rem' }}
                          onClick={() => updateRow(row.id, { wastage: '9' })}
                          title="Set wastage 9"
                        >
                          9
                        </button>
                        <input
                          type="number"
                          step="0.001"
                          className="input input-sm input-num"
                          value={row.wastage}
                          onChange={(e) => updateRow(row.id, { wastage: e.target.value })}
                          placeholder="0"
                        />
                      </div>
                    </td>

                    <td>
                      <input
                        type="number"
                        step="1"
                        className="input input-sm input-num"
                        value={row.labour}
                        onChange={(e) => updateRow(row.id, { labour: e.target.value })}
                        placeholder="0"
                      />
                    </td>

                    <td
                      className="num mono"
                      style={{
                        fontWeight: 800,
                        color: isGold ? 'var(--gold)' : 'var(--silver)',
                        background: isGold ? 'var(--gold-bg)' : 'var(--silver-bg)',
                      }}
                    >
                      {formatWeight(calc.fine)}
                    </td>

                    <td>
                      <div style={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: '4px 6px' }}
                          onClick={() => duplicateRow(row)}
                          title="Duplicate row"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost"
                          style={{ padding: '4px 6px' }}
                          onClick={() => removeRow(row.id)}
                          title="Remove row"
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
      )}

      {items.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            justifyContent: 'flex-end',
            marginTop: 10,
            fontSize: '0.84rem',
            color: 'var(--text-muted)',
          }}
        >
          <span>
            Formula: <code>Net = Gross − Less</code> &amp; <code>Fine = Net × (Touch + Wastage) / 100</code>
          </span>
          <span>
            Gold Labour:{' '}
            <strong className="mono" style={{ color: 'var(--text)' }}>
              {formatCurrency(
                items.filter((i) => i.metal === 'Gold').reduce((s, r) => s + calculateItemRow(r).labourNum, 0)
              )}
            </strong>
          </span>
          <span>
            Silver Labour:{' '}
            <strong className="mono" style={{ color: 'var(--text)' }}>
              {formatCurrency(
                items.filter((i) => i.metal === 'Silver').reduce((s, r) => s + calculateItemRow(r).labourNum, 0)
              )}
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}
