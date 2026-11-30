import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Download, Upload, Check, Pencil, Search, KeyRound, Share2, Cloud } from 'lucide-react';
import { shareBackupToPhone, downloadBackupFile } from '../utils/phoneStorage.js';

export default function MasterSettingsModal({
  isOpen,
  onClose,
  initialTab = 'customers',
  storageMode = 'local',
  lastBackupAt = '',
  onBackupCompleted,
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
  currentUsername = '',
  onCredentialsUpdated,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  // Security / Login credentials state
  const [authCurrentOrMaster, setAuthCurrentOrMaster] = useState('');
  const [authNewUsername, setAuthNewUsername] = useState(currentUsername);
  const [authNewPassword, setAuthNewPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authErr, setAuthErr] = useState('');
  const [authSaving, setAuthSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab || 'customers');
      setAuthNewUsername(currentUsername || '');
      setAuthCurrentOrMaster('');
      setAuthNewPassword('');
      setAuthConfirmPassword('');
      setAuthMsg('');
      setAuthErr('');
      setBackupMsg('');
    }
  }, [isOpen, currentUsername, initialTab]);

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
    const res = downloadBackupFile(fullData);
    setBackupMsg(`Downloaded: ${res.filename}`);
    if (onBackupCompleted) onBackupCompleted(res.savedAt);
  }

  async function handleSharePhoneBackup() {
    const res = await shareBackupToPhone(fullData);
    if (res.method === 'shared') {
      setBackupMsg(`Backup shared/saved: ${res.filename}`);
      if (onBackupCompleted) onBackupCompleted(res.savedAt);
    } else if (res.method === 'downloaded') {
      setBackupMsg(`Backup downloaded to phone: ${res.filename}`);
      if (onBackupCompleted) onBackupCompleted(res.savedAt);
    }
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

  async function handleChangeCredentials(e) {
    e.preventDefault();
    setAuthMsg('');
    setAuthErr('');

    if (!authCurrentOrMaster) {
      setAuthErr('Current Password ya Master Password enter karein.');
      return;
    }
    if (!authNewUsername.trim()) {
      setAuthErr('Username khaali nahi ho sakta.');
      return;
    }
    if (authNewPassword && authNewPassword !== authConfirmPassword) {
      setAuthErr('New Password aur Confirm Password match nahi kar rahe.');
      return;
    }

    setAuthSaving(true);
    try {
      const res = await fetch('/api/auth/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentOrMasterPassword: authCurrentOrMaster,
          newUsername: authNewUsername.trim(),
          newPassword: authNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthErr(data.error || 'Credentials update nahi ho sake.');
        return;
      }
      setAuthMsg(`Saved! Naya Username "${data.username}" set ho gaya hai.`);
      setAuthCurrentOrMaster('');
      setAuthNewPassword('');
      setAuthConfirmPassword('');
      if (onCredentialsUpdated) onCredentialsUpdated(data.username);
    } catch {
      setAuthErr('Server se connect nahi ho pa raha.');
    } finally {
      setAuthSaving(false);
    }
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
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'security' ? 'btn-primary' : ''}`}
              onClick={() => setActiveTab('security')}
            >
              <KeyRound size={13} /> Login &amp; Password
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
                <>
                  <div className="table-wrap desktop-only">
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

                  <div className="mobile-cards-list mobile-only">
                    {filteredCustomers.map((c) => (
                      <div key={c.id} className="mobile-item-card">
                        <div className="mobile-item-head">
                          <strong>{c.name || 'Unnamed'}</strong>
                          <button
                            type="button"
                            className="btn btn-danger-ghost"
                            onClick={() => removeCustomer(c)}
                            title="Remove Customer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <div className="mobile-field-grid-2">
                          <div className="field">
                            <label>Name *</label>
                            <input
                              className="input input-sm"
                              value={c.name || ''}
                              onChange={(e) => updateCustomerField(c.id, 'name', e.target.value)}
                            />
                          </div>
                          <div className="field">
                            <label>Shop Name</label>
                            <input
                              className="input input-sm"
                              value={c.shopName || ''}
                              onChange={(e) => updateCustomerField(c.id, 'shopName', e.target.value)}
                            />
                          </div>
                          <div className="field">
                            <label>Mobile</label>
                            <input
                              type="tel"
                              className="input input-sm mono"
                              value={c.mobile || ''}
                              onChange={(e) => updateCustomerField(c.id, 'mobile', e.target.value)}
                            />
                          </div>
                          <div className="field">
                            <label>Address</label>
                            <input
                              className="input input-sm"
                              value={c.address || ''}
                              onChange={(e) => updateCustomerField(c.id, 'address', e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="mobile-field-grid-2">
                          <div className="field">
                            <label>Gold Wastage %</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.001"
                              className="input input-sm input-num"
                              value={c.defaultGoldWastage ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'defaultGoldWastage', e.target.value)}
                            />
                          </div>
                          <div className="field">
                            <label>Silver Wastage %</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.001"
                              className="input input-sm input-num"
                              value={c.defaultSilverWastage ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'defaultSilverWastage', e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="mobile-field-grid-3">
                          <div className="field">
                            <label>Old Au (g)</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.001"
                              className="input input-sm input-num"
                              value={c.openingGoldFine ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'openingGoldFine', e.target.value)}
                            />
                          </div>
                          <div className="field">
                            <label>Old Ag (g)</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.001"
                              className="input input-sm input-num"
                              value={c.openingSilverFine ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'openingSilverFine', e.target.value)}
                            />
                          </div>
                          <div className="field">
                            <label>Old ₹</label>
                            <input
                              type="number"
                              inputMode="numeric"
                              step="1"
                              className="input input-sm input-num"
                              value={c.openingRupeeBalance ?? c.rupeeBalance ?? 0}
                              onChange={(e) => updateCustomerField(c.id, 'openingRupeeBalance', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="sub-panel" style={{ marginTop: 0 }}>
                <div className="sub-panel-title">
                  <span>
                    <Cloud size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    Storage Status
                  </span>
                  <span className="metal-pill gold">
                    {storageMode === 'cloud'
                      ? 'Multi-Device Cloud Sync ✓'
                      : storageMode === 'browser'
                      ? 'Phone Storage (IndexedDB)'
                      : 'Local PC File (data/ledger.json)'}
                  </span>
                </div>
                <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', margin: 0 }}>
                  {storageMode === 'cloud'
                    ? 'Aapka poora ledger Vercel Cloud Storage par automatic sync ho raha hai — kisi bhi phone ya PC se login karke same live data access aur save kar sakte hain.'
                    : storageMode === 'browser'
                    ? 'Data aapke phone ke browser storage (IndexedDB) mein save ho raha hai. Niche buttons se phone Files / WhatsApp / Google Drive mein backup zaroor save karein.'
                    : 'Data local PC par data/ledger.json mein save ho raha hai. Phone ya Drive par backup rakhne ke liye niche buttons use karein.'}
                </p>
                {lastBackupAt && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--success)', marginTop: 6, fontWeight: 600 }}>
                    Last Phone Backup: {new Date(lastBackupAt).toLocaleString()}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn btn-gold" onClick={handleSharePhoneBackup}>
                  <Share2 size={15} /> Save / Share to Phone (Drive / WhatsApp)
                </button>
                <button type="button" className="btn btn-primary" onClick={handleExportJson}>
                  <Download size={15} /> Download Backup (.json)
                </button>
                <label className="btn" style={{ cursor: 'pointer' }}>
                  <Upload size={15} /> Restore Backup (.json)
                  <input type="file" accept="application/json" onChange={handleImportJson} style={{ display: 'none' }} />
                </label>
              </div>
              {backupMsg && <div className="alert-credit">{backupMsg}</div>}

              {storageMode !== 'cloud' && (
                <div className="sub-panel" style={{ marginTop: 2 }}>
                  <div className="sub-panel-title">Vercel par Web / Multi-Phone Cloud Sync kaise chalu karein?</div>
                  <ol style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    <li>Vercel Dashboard mein apna project kholein → <strong>Storage</strong> tab → <strong>Create / Connect Upstash Redis</strong> (Free tier).</li>
                    <li>Redis connect karte hi Vercel automatic <code>UPSTASH_REDIS_REST_URL</code> aur <code>UPSTASH_REDIS_REST_TOKEN</code> add kar dega.</li>
                    <li>Ek baar <strong>Redeploy</strong> karein — bas, aapka data live cloud par sync hone lagega!</li>
                  </ol>
                </div>
              )}
            </div>
          )}

          {activeTab === 'security' && (
            <div style={{ maxWidth: 520 }}>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 0 }}>
                Website kholne ka <strong>Username</strong> aur <strong>Password</strong> yahan se badlein. Change confirm karne ke liye apna <strong>Current Password</strong> ya <strong>Master Password</strong> enter karein.
              </p>

              {authErr && (
                <div
                  className="alert-warn"
                  style={{ marginBottom: 12, color: '#b91c1c', background: '#fef2f2', borderColor: '#fecaca' }}
                >
                  {authErr}
                </div>
              )}
              {authMsg && <div className="alert-credit" style={{ marginBottom: 12 }}>{authMsg}</div>}

              <form onSubmit={handleChangeCredentials} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="field">
                  <label>Current Password OR Master Password *</label>
                  <input
                    type="password"
                    className="input"
                    value={authCurrentOrMaster}
                    onChange={(e) => setAuthCurrentOrMaster(e.target.value)}
                    placeholder="Verify current or master password"
                  />
                </div>
                <div className="field">
                  <label>New Username *</label>
                  <input
                    className="input"
                    value={authNewUsername}
                    onChange={(e) => setAuthNewUsername(e.target.value)}
                    placeholder="Enter username"
                  />
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label>New Password (Optional if keeping same)</label>
                    <input
                      type="password"
                      className="input"
                      value={authNewPassword}
                      onChange={(e) => setAuthNewPassword(e.target.value)}
                      placeholder="Leave blank to keep existing"
                    />
                  </div>
                  <div className="field">
                    <label>Confirm New Password</label>
                    <input
                      type="password"
                      className="input"
                      value={authConfirmPassword}
                      onChange={(e) => setAuthConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                    />
                  </div>
                </div>
                <div>
                  <button type="submit" className="btn btn-primary" disabled={authSaving}>
                    <KeyRound size={15} /> {authSaving ? 'Updating...' : 'Update Username & Password'}
                  </button>
                </div>
              </form>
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
