import React, { useState } from 'react';
import { X, Plus, Trash2, Download, Upload, Check, Pencil, Search } from 'lucide-react';

export default function MasterSettingsModal({
  isOpen,
  onClose,
  customers = [],
  setCustomers,
  transactions = [],
  goldStamps,
  setGoldStamps,
  goldItems,
  setGoldItems,
  silverItems,
  setSilverItems,
  fullData,
  onRestoreBackup,
}) {
  const [activeTab, setActiveTab] = useState('customers');

  // Customer master state
  const [custSearch, setCustSearch] = useState('');
  const [newCustName, setNewCustName] = useState('');
  const [newCustShop, setNewCustShop] = useState('');
  const [newCustMobile, setNewCustMobile] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustGoldWastage, setNewCustGoldWastage] = useState('10');
  const [newCustSilverWastage, setNewCustSilverWastage] = useState('10');
  const [newCustOpenGold, setNewCustOpenGold] = useState('0');
  const [newCustOpenSilver, setNewCustOpenSilver] = useState('0');
  const [newCustRupee, setNewCustRupee] = useState('0');
  const [custError, setCustError] = useState('');

  // Gold stamp add state
  const [newStampName, setNewStampName] = useState('');
  const [newStampTouch, setNewStampTouch] = useState('');
  const [newStampLabour, setNewStampLabour] = useState('');

  // Gold item add / rename state
  const [newGoldItem, setNewGoldItem] = useState('');
  const [editingGoldIdx, setEditingGoldIdx] = useState(null);
  const [editingGoldVal, setEditingGoldVal] = useState('');

  // Silver item add state
  const [newSilverName, setNewSilverName] = useState('');
  const [newSilverTouch, setNewSilverTouch] = useState('');
  const [newSilverLabour, setNewSilverLabour] = useState('');
  const [backupMsg, setBackupMsg] = useState('');

  if (!isOpen) return null;

  function handleAddStamp(e) {
    e.preventDefault();
    const name = newStampName.trim();
    if (!name) return;
    if (goldStamps.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    setGoldStamps([
      ...goldStamps,
      {
        id: `stamp-${Date.now()}`,
        name,
        touch: Number(newStampTouch) || 0,
        labour: Number(newStampLabour) || 0,
      },
    ]);
    setNewStampName('');
    setNewStampTouch('');
    setNewStampLabour('');
  }

  function updateStampField(id, field, value) {
    setGoldStamps(
      goldStamps.map((s) =>
        s.id === id
          ? { ...s, [field]: field === 'name' ? value : value === '' ? 0 : Number(value) || 0 }
          : s
      )
    );
  }

  function removeStamp(id) {
    setGoldStamps(goldStamps.filter((s) => s.id !== id));
  }

  function handleAddGoldItem(e) {
    e.preventDefault();
    const val = newGoldItem.trim();
    if (!val || goldItems.some((item) => item.toLowerCase() === val.toLowerCase())) return;
    setGoldItems([...goldItems, val]);
    setNewGoldItem('');
  }

  function saveRenameGoldItem(idx) {
    const trimmed = editingGoldVal.trim();
    if (!trimmed) return;
    setGoldItems(goldItems.map((item, i) => (i === idx ? trimmed : item)));
    setEditingGoldIdx(null);
    setEditingGoldVal('');
  }

  function removeGoldItem(idx) {
    setGoldItems(goldItems.filter((_, i) => i !== idx));
  }

  function handleAddSilverItem(e) {
    e.preventDefault();
    const name = newSilverName.trim();
    if (!name) return;
    if (silverItems.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    setSilverItems([
      ...silverItems,
      {
        id: `silver-${Date.now()}`,
        name,
        touch: Number(newSilverTouch) || 0,
        labour: Number(newSilverLabour) || 0,
      },
    ]);
    setNewSilverName('');
    setNewSilverTouch('');
    setNewSilverLabour('');
  }

  function updateSilverField(id, field, value) {
    setSilverItems(
      silverItems.map((s) =>
        s.id === id
          ? { ...s, [field]: field === 'name' ? value : value === '' ? 0 : Number(value) || 0 }
          : s
      )
    );
  }

  function removeSilverItem(id) {
    setSilverItems(silverItems.filter((s) => s.id !== id));
  }

  function handleAddCustomer(e) {
    e.preventDefault();
    const trimmed = newCustName.trim();
    if (!trimmed) {
      setCustError('Customer Name zaroori hai.');
      return;
    }
    setCustError('');
    const nowIso = new Date().toISOString();
    setCustomers([
      ...customers,
      {
        id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        shopName: newCustShop.trim(),
        mobile: newCustMobile.trim(),
        address: newCustAddress.trim(),
        defaultGoldWastage: newCustGoldWastage === '' ? 0 : Number(newCustGoldWastage) || 0,
        defaultSilverWastage: newCustSilverWastage === '' ? 0 : Number(newCustSilverWastage) || 0,
        openingGoldFine: Number(newCustOpenGold) || 0,
        openingSilverFine: Number(newCustOpenSilver) || 0,
        openingRupeeBalance: Number(newCustRupee) || 0,
        rupeeBalance: Number(newCustRupee) || 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ]);
    setNewCustName('');
    setNewCustShop('');
    setNewCustMobile('');
    setNewCustAddress('');
    setNewCustGoldWastage('10');
    setNewCustSilverWastage('10');
    setNewCustOpenGold('0');
    setNewCustOpenSilver('0');
    setNewCustRupee('0');
  }

  function updateCustomerField(id, field, value) {
    const numericFields = new Set([
      'defaultGoldWastage',
      'defaultSilverWastage',
      'openingGoldFine',
      'openingSilverFine',
      'openingRupeeBalance',
      'rupeeBalance',
    ]);
    setCustomers(
      customers.map((c) => {
        if (c.id !== id) return c;
        const parsed = numericFields.has(field) ? (value === '' ? 0 : Number(value) || 0) : value;
        const extra = field === 'openingRupeeBalance' ? { rupeeBalance: parsed } : {};
        return {
          ...c,
          [field]: parsed,
          ...extra,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }

  function removeCustomer(cust) {
    const txCount = transactions.filter((t) => t.customerId === cust.id).length;
    const msg =
      txCount > 0
        ? `"${cust.name}" ke ${txCount} saved bills/entries hain. Phir bhi customer master se hatayein?`
        : `Customer "${cust.name}" ko master list se remove karein?`;
    if (!window.confirm(msg)) return;
    setCustomers(customers.filter((c) => c.id !== cust.id));
  }

  const filteredCustomers = customers.filter((c) => {
    const q = custSearch.trim().toLowerCase();
    if (!q) return true;
    return `${c.name} ${c.shopName} ${c.mobile} ${c.address}`.toLowerCase().includes(q);
  });

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(fullData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fine-ledger-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('Backup JSON downloaded.');
  }

  function handleImportJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.customers) || !Array.isArray(parsed.transactions)) {
          setBackupMsg('Invalid backup file format.');
          return;
        }
        onRestoreBackup(parsed);
        setBackupMsg('Backup restored successfully!');
      } catch {
        setBackupMsg('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Master Setup — Customer Master, Gold Stamps, Items, Silver Master &amp; Backup</h2>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'customers' ? 'btn-primary' : ''}`}
              onClick={() => setActiveTab('customers')}
            >
              Customer Master ({customers.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'stamps' ? 'btn-gold' : ''}`}
              onClick={() => setActiveTab('stamps')}
            >
              Gold Stamp Master (Touch &amp; Labour)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'goldItems' ? 'btn-gold' : ''}`}
              onClick={() => setActiveTab('goldItems')}
            >
              Gold Items List
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'silverItems' ? 'btn-silver' : ''}`}
              onClick={() => setActiveTab('silverItems')}
            >
              Silver Item Master (Touch &amp; Labour)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'backup' ? 'btn-primary' : ''}`}
              onClick={() => setActiveTab('backup')}
            >
              Backup / Restore
            </button>
          </div>

          {activeTab === 'customers' && (
            <div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 0 }}>
                Yahan se sabhi customers ki details, default Gold/Silver wastage, aur old opening balances feed ya edit kar sakte hain.
              </p>

              {/* Quick Add Customer Form */}
              <form onSubmit={handleAddCustomer} className="sub-panel" style={{ marginBottom: 14, marginTop: 0 }}>
                <div className="sub-panel-title">Add New Customer to Master</div>
                {custError && (
                  <div
                    className="alert-warn"
                    style={{ marginBottom: 8, color: '#b91c1c', background: '#fef2f2', borderColor: '#fecaca' }}
                  >
                    {custError}
                  </div>
                )}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <div className="field">
                    <label>Customer Name *</label>
                    <input
                      className="input input-sm"
                      value={newCustName}
                      onChange={(e) => setNewCustName(e.target.value)}
                      placeholder="e.g. Ramesh Soni"
                    />
                  </div>
                  <div className="field">
                    <label>Shop Name</label>
                    <input
                      className="input input-sm"
                      value={newCustShop}
                      onChange={(e) => setNewCustShop(e.target.value)}
                      placeholder="Shop Name"
                    />
                  </div>
                  <div className="field">
                    <label>Mobile Number</label>
                    <input
                      className="input input-sm"
                      value={newCustMobile}
                      onChange={(e) => setNewCustMobile(e.target.value)}
                      placeholder="9876543210"
                    />
                  </div>
                  <div className="field">
                    <label>Address</label>
                    <input
                      className="input input-sm"
                      value={newCustAddress}
                      onChange={(e) => setNewCustAddress(e.target.value)}
                      placeholder="City / Market"
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: 8,
                    alignItems: 'end',
                  }}
                >
                  <div className="field">
                    <label>Gold Wastage (%)</label>
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <button
                        type="button"
                        className={`chip ${newCustGoldWastage === '10' ? 'active' : ''}`}
                        onClick={() => setNewCustGoldWastage('10')}
                      >
                        10
                      </button>
                      <button
                        type="button"
                        className={`chip ${newCustGoldWastage === '9' ? 'active' : ''}`}
                        onClick={() => setNewCustGoldWastage('9')}
                      >
                        9
                      </button>
                      <input
                        type="number"
                        step="0.001"
                        className="input input-sm input-num"
                        value={newCustGoldWastage}
                        onChange={(e) => setNewCustGoldWastage(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Silver Wastage (%)</label>
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <button
                        type="button"
                        className={`chip ${newCustSilverWastage === '10' ? 'active' : ''}`}
                        onClick={() => setNewCustSilverWastage('10')}
                      >
                        10
                      </button>
                      <button
                        type="button"
                        className={`chip ${newCustSilverWastage === '9' ? 'active' : ''}`}
                        onClick={() => setNewCustSilverWastage('9')}
                      >
                        9
                      </button>
                      <input
                        type="number"
                        step="0.001"
                        className="input input-sm input-num"
                        value={newCustSilverWastage}
                        onChange={(e) => setNewCustSilverWastage(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Old Gold Due (g)</label>
                    <input
                      type="number"
                      step="0.001"
                      className="input input-sm input-num"
                      value={newCustOpenGold}
                      onChange={(e) => setNewCustOpenGold(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Old Silver Due (g)</label>
                    <input
                      type="number"
                      step="0.001"
                      className="input input-sm input-num"
                      value={newCustOpenSilver}
                      onChange={(e) => setNewCustOpenSilver(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Old ₹ Balance</label>
                    <input
                      type="number"
                      step="1"
                      className="input input-sm input-num"
                      value={newCustRupee}
                      onChange={(e) => setNewCustRupee(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={14} /> Add Customer
                  </button>
                </div>
              </form>

              {/* Search & Inline Editable Customer Master Table */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                <strong style={{ fontSize: '0.85rem' }}>Saved Customers ({filteredCustomers.length})</strong>
                <div style={{ position: 'relative' }}>
                  <Search
                    size={13}
                    style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                  />
                  <input
                    className="input input-sm"
                    style={{ paddingLeft: 28, width: 220 }}
                    placeholder="Filter customer / shop / mobile..."
                    value={custSearch}
                    onChange={(e) => setCustSearch(e.target.value)}
                  />
                </div>
              </div>

              {filteredCustomers.length === 0 ? (
                <div style={{ padding: 14, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                  Koi customer nahi mila. Upar form se naya customer add karein.
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="ledger-table">
                    <thead>
                      <tr>
                        <th style={{ minWidth: 130 }}>Name *</th>
                        <th style={{ minWidth: 130 }}>Shop Name</th>
                        <th style={{ minWidth: 110 }}>Mobile</th>
                        <th style={{ minWidth: 110 }}>Address</th>
                        <th className="num" style={{ minWidth: 78 }}>Au Wast%</th>
                        <th className="num" style={{ minWidth: 78 }}>Ag Wast%</th>
                        <th className="num" style={{ minWidth: 86 }}>Old Au (g)</th>
                        <th className="num" style={{ minWidth: 86 }}>Old Ag (g)</th>
                        <th className="num" style={{ minWidth: 88 }}>Old ₹</th>
                        <th style={{ width: 50 }}>Del</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCustomers.map((c) => (
                        <tr key={c.id}>
                          <td>
                            <input
                              className="input input-sm"
                              value={c.name || ''}
                              onChange={(e) => updateCustomerField(c.id, 'name', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              className="input input-sm"
                              value={c.shopName || ''}
                              onChange={(e) => updateCustomerField(c.id, 'shopName', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              className="input input-sm mono"
                              value={c.mobile || ''}
                              onChange={(e) => updateCustomerField(c.id, 'mobile', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              className="input input-sm"
                              value={c.address || ''}
                              onChange={(e) => updateCustomerField(c.id, 'address', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.001"
                              className="input input-sm input-num"
                              value={c.defaultGoldWastage ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'defaultGoldWastage', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.001"
                              className="input input-sm input-num"
                              value={c.defaultSilverWastage ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'defaultSilverWastage', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.001"
                              className="input input-sm input-num"
                              value={c.openingGoldFine ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'openingGoldFine', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.001"
                              className="input input-sm input-num"
                              value={c.openingSilverFine ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'openingSilverFine', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="1"
                              className="input input-sm input-num"
                              value={c.openingRupeeBalance ?? c.rupeeBalance ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'openingRupeeBalance', e.target.value)}
                            />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              className="btn btn-danger-ghost"
                              onClick={() => removeCustomer(c)}
                              title="Remove Customer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'stamps' && (
            <div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 0 }}>
                Har Gold Stamp ka default <strong>Touch (%)</strong> aur <strong>Fixed Labour (₹ per item row)</strong> yahan set karein. Bill mein select karte hi auto fill hoga.
              </p>
              <div className="table-wrap" style={{ marginBottom: 12 }}>
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Stamp Name</th>
                      <th className="num">Touch (%)</th>
                      <th className="num">Labour (₹ / row)</th>
                      <th style={{ width: 60 }}>Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {goldStamps.map((stamp) => (
                      <tr key={stamp.id}>
                        <td>
                          <input
                            className="input input-sm"
                            value={stamp.name}
                            onChange={(e) => updateStampField(stamp.id, 'name', e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.001"
                            className="input input-sm input-num"
                            value={stamp.touch}
                            onChange={(e) => updateStampField(stamp.id, 'touch', e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="1"
                            className="input input-sm input-num"
                            value={stamp.labour}
                            onChange={(e) => updateStampField(stamp.id, 'labour', e.target.value)}
                          />
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-danger-ghost"
                            onClick={() => removeStamp(stamp.id)}
                            title="Delete Stamp"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleAddStamp} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'end' }}>
                <div className="field" style={{ flex: '1 1 160px' }}>
                  <label>New Stamp</label>
                  <input
                    className="input input-sm"
                    value={newStampName}
                    onChange={(e) => setNewStampName(e.target.value)}
                    placeholder="e.g. KDM"
                  />
                </div>
                <div className="field" style={{ flex: '1 1 130px' }}>
                  <label>Touch (%)</label>
                  <input
                    type="number"
                    step="0.001"
                    className="input input-sm input-num"
                    value={newStampTouch}
                    onChange={(e) => setNewStampTouch(e.target.value)}
                    placeholder="91.600"
                  />
                </div>
                <div className="field" style={{ flex: '1 1 130px' }}>
                  <label>Labour (₹)</label>
                  <input
                    type="number"
                    step="1"
                    className="input input-sm input-num"
                    value={newStampLabour}
                    onChange={(e) => setNewStampLabour(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <button type="submit" className="btn btn-gold btn-sm">
                  <Plus size={14} /> Add Stamp
                </button>
              </form>
            </div>
          )}

          {activeTab === 'goldItems' && (
            <div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 0 }}>
                Gold Items list editable hai — naye item add, rename, ya remove kar sakte hain.
              </p>
              <form onSubmit={handleAddGoldItem} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <input
                  className="input input-sm"
                  value={newGoldItem}
                  onChange={(e) => setNewGoldItem(e.target.value)}
                  placeholder="New Gold Item name (e.g. Nath, Pendant)..."
                />
                <button type="submit" className="btn btn-gold btn-sm">
                  <Plus size={14} /> Add Item
                </button>
              </form>

              <div className="table-wrap">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th style={{ width: 50 }}>#</th>
                      <th>Gold Item Name</th>
                      <th style={{ width: 120 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {goldItems.map((item, idx) => (
                      <tr key={`${item}-${idx}`}>
                        <td>{idx + 1}</td>
                        <td>
                          {editingGoldIdx === idx ? (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <input
                                className="input input-sm"
                                value={editingGoldVal}
                                onChange={(e) => setEditingGoldVal(e.target.value)}
                                autoFocus
                              />
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={() => saveRenameGoldItem(idx)}
                              >
                                <Check size={14} />
                              </button>
                            </div>
                          ) : (
                            <strong>{item}</strong>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => {
                                setEditingGoldIdx(idx);
                                setEditingGoldVal(item);
                              }}
                              title="Rename"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-ghost"
                              onClick={() => removeGoldItem(idx)}
                              title="Remove"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'silverItems' && (
            <div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 0 }}>
                Har Silver Item ka default <strong>Touch (%)</strong> aur <strong>Labour (₹ per row)</strong> set karein.
              </p>
              <div className="table-wrap" style={{ marginBottom: 12 }}>
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Silver Item</th>
                      <th className="num">Touch (%)</th>
                      <th className="num">Labour (₹ / row)</th>
                      <th style={{ width: 60 }}>Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {silverItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <input
                            className="input input-sm"
                            value={item.name}
                            onChange={(e) => updateSilverField(item.id, 'name', e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.001"
                            className="input input-sm input-num"
                            value={item.touch}
                            onChange={(e) => updateSilverField(item.id, 'touch', e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="1"
                            className="input input-sm input-num"
                            value={item.labour}
                            onChange={(e) => updateSilverField(item.id, 'labour', e.target.value)}
                          />
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-danger-ghost"
                            onClick={() => removeSilverItem(item.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleAddSilverItem} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'end' }}>
                <div className="field" style={{ flex: '1 1 160px' }}>
                  <label>New Silver Item</label>
                  <input
                    className="input input-sm"
                    value={newSilverName}
                    onChange={(e) => setNewSilverName(e.target.value)}
                    placeholder="e.g. Ring, Murti"
                  />
                </div>
                <div className="field" style={{ flex: '1 1 130px' }}>
                  <label>Touch (%)</label>
                  <input
                    type="number"
                    step="0.001"
                    className="input input-sm input-num"
                    value={newSilverTouch}
                    onChange={(e) => setNewSilverTouch(e.target.value)}
                    placeholder="80.000"
                  />
                </div>
                <div className="field" style={{ flex: '1 1 130px' }}>
                  <label>Labour (₹)</label>
                  <input
                    type="number"
                    step="1"
                    className="input input-sm input-num"
                    value={newSilverLabour}
                    onChange={(e) => setNewSilverLabour(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <button type="submit" className="btn btn-silver btn-sm">
                  <Plus size={14} /> Add Silver Item
                </button>
              </form>
            </div>
          )}

          {activeTab === 'backup' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: 0 }}>
                Aapka poora ledger PC par <code>data/ledger.json</code> mein automatic save hota rehta hai. Extra safety ke liye JSON backup download ya restore kar sakte hain.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn btn-primary" onClick={handleExportJson}>
                  <Download size={15} /> Download Full Backup (JSON)
                </button>
                <label className="btn" style={{ cursor: 'pointer' }}>
                  <Upload size={15} /> Restore Backup (JSON)
                  <input type="file" accept="application/json" onChange={handleImportJson} style={{ display: 'none' }} />
                </label>
              </div>
              {backupMsg && <div className="alert-credit">{backupMsg}</div>}
            </div>
          )}
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
