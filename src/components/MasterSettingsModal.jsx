import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Download,
  Upload,
  Check,
  Pencil,
  Search,
  KeyRound,
  Share2,
  Cloud,
  RefreshCw,
  HardDrive,
} from 'lucide-react';
import { shareBackupToPhone, downloadBackupFile } from '../utils/phoneStorage.js';
import { DEFAULT_DIBBA_ITEMS } from '../utils/defaults.js';
import {
  saveGoogleClientId,
  listDriveBackups,
  downloadDriveFileJson,
  createManualDriveBackup,
} from '../utils/googleDrive.js';

export default function MasterSettingsModal({
  isOpen,
  onClose,
  initialTab = 'customers',
  storageMode = 'local',
  lastBackupAt = '',
  onBackupCompleted,
  driveClientId = '',
  setDriveClientId,
  driveToken = '',
  drivePrimary = false,
  lastDriveSyncAt = '',
  onConnectDrive,
  onDisconnectDrive,
  onToggleDrivePrimary,
  onDriveSynced,
  customers = [],
  setCustomers,
  transactions = [],
  goldStamps,
  setGoldStamps,
  goldItems,
  setGoldItems,
  silverItems,
  setSilverItems,
  dibbaItems = DEFAULT_DIBBA_ITEMS,
  setDibbaItems,
  fullData,
  onRestoreBackup,
  currentUsername = '',
  onCredentialsUpdated,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  // Google Drive UI state
  const [clientIdInput, setClientIdInput] = useState(driveClientId);
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveMsg, setDriveMsg] = useState('');
  const [driveErr, setDriveErr] = useState('');
  const [driveBackups, setDriveBackups] = useState([]);
  const [showDriveSetupHelp, setShowDriveSetupHelp] = useState(false);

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
      setClientIdInput(driveClientId || '');
      setDriveMsg('');
      setDriveErr('');
      setAuthNewUsername(currentUsername || '');
      setAuthCurrentOrMaster('');
      setAuthNewPassword('');
      setAuthConfirmPassword('');
      setAuthMsg('');
      setAuthErr('');
      setBackupMsg('');
    }
  }, [isOpen, currentUsername, initialTab, driveClientId]);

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

  // Dibba item add / rename state
  const [newDibbaItem, setNewDibbaItem] = useState('');
  const [editingDibbaIdx, setEditingDibbaIdx] = useState(null);
  const [editingDibbaVal, setEditingDibbaVal] = useState('');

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

  function addNamedItem(rawVal, list, setList, clearInput) {
    const val = rawVal.trim();
    if (!val || !setList || list.some((item) => item.toLowerCase() === val.toLowerCase())) return;
    setList([...list, val]);
    clearInput('');
  }

  function renameNamedItem(idx, rawVal, list, setList, clearIdx, clearVal) {
    const trimmed = rawVal.trim();
    if (!trimmed || !setList) return;
    setList(list.map((item, i) => (i === idx ? trimmed : item)));
    clearIdx(null);
    clearVal('');
  }

  function handleAddGoldItem(e) {
    e.preventDefault();
    addNamedItem(newGoldItem, goldItems, setGoldItems, setNewGoldItem);
  }

  function saveRenameGoldItem(idx) {
    renameNamedItem(idx, editingGoldVal, goldItems, setGoldItems, setEditingGoldIdx, setEditingGoldVal);
  }

  function removeGoldItem(idx) {
    setGoldItems(goldItems.filter((_, i) => i !== idx));
  }

  function handleAddDibbaItem(e) {
    e.preventDefault();
    addNamedItem(newDibbaItem, dibbaItems, setDibbaItems, setNewDibbaItem);
  }

  function saveRenameDibbaItem(idx) {
    renameNamedItem(idx, editingDibbaVal, dibbaItems, setDibbaItems, setEditingDibbaIdx, setEditingDibbaVal);
  }

  function removeDibbaItem(idx) {
    if (!setDibbaItems) return;
    setDibbaItems(dibbaItems.filter((_, i) => i !== idx));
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

  async function handleConnectDriveClick() {
    setDriveErr('');
    setDriveMsg('');
    const trimmed = clientIdInput.trim();
    if (!trimmed) {
      setDriveErr('Pehle Google OAuth Client ID enter karein.');
      setShowDriveSetupHelp(true);
      return;
    }
    saveGoogleClientId(trimmed);
    if (setDriveClientId) setDriveClientId(trimmed);

    setDriveBusy(true);
    try {
      const token = await onConnectDrive(trimmed);
      if (token) {
        const list = await listDriveBackups(token);
        setDriveBackups(list.files || []);
        setDriveMsg('Google Drive connected ✓ Ab har bill save par automatic Drive backup hoga.');
      }
    } catch (err) {
      setDriveErr(err.message || 'Google Drive connect nahi ho saka.');
    } finally {
      setDriveBusy(false);
    }
  }

  async function handleRefreshDriveList() {
    if (!driveToken) return;
    setDriveErr('');
    setDriveBusy(true);
    try {
      const list = await listDriveBackups(driveToken);
      setDriveBackups(list.files || []);
      setDriveMsg(`Drive folder "FineLedger_Backups" mein ${(list.files || []).length} file(s) mili.`);
    } catch (err) {
      setDriveErr(err.message === 'DRIVE_TOKEN_EXPIRED' ? 'Session expired — Reconnect Google Drive dabayein.' : err.message);
    } finally {
      setDriveBusy(false);
    }
  }

  async function handleBackupNowToDrive() {
    if (!driveToken) return;
    setDriveErr('');
    setDriveMsg('');
    setDriveBusy(true);
    try {
      const res = await createManualDriveBackup(driveToken, fullData);
      if (onDriveSynced) onDriveSynced(res.syncedAt);
      const list = await listDriveBackups(driveToken);
      setDriveBackups(list.files || []);
      setDriveMsg(`Backup saved to Google Drive: ${res.backupFile?.name || 'fine-ledger-backup.json'}`);
    } catch (err) {
      setDriveErr(err.message === 'DRIVE_TOKEN_EXPIRED' ? 'Session expired — Reconnect Google Drive dabayein.' : err.message);
    } finally {
      setDriveBusy(false);
    }
  }

  async function handleRestoreFromDriveFile(file) {
    if (!driveToken || !file?.id) return;
    const ok = window.confirm(
      `Google Drive file "${file.name}" se saara data restore karein? Current unsaved changes replace ho jayenge.`
    );
    if (!ok) return;

    setDriveErr('');
    setDriveMsg('');
    setDriveBusy(true);
    try {
      const parsed = await downloadDriveFileJson(driveToken, file.id);
      if (!parsed || !Array.isArray(parsed.customers) || !Array.isArray(parsed.transactions)) {
        setDriveErr('Selected Drive file valid ledger backup nahi hai.');
        return;
      }
      onRestoreBackup(parsed);
      setDriveMsg(`Restored from Google Drive: ${file.name}`);
    } catch (err) {
      setDriveErr(err.message === 'DRIVE_TOKEN_EXPIRED' ? 'Session expired — Reconnect Google Drive dabayein.' : err.message);
    } finally {
      setDriveBusy(false);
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
              className={`btn btn-sm ${activeTab === 'dibbaItems' ? 'btn-primary' : ''}`}
              onClick={() => setActiveTab('dibbaItems')}
            >
              Dibba Items List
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

          {(activeTab === 'goldItems' || activeTab === 'dibbaItems') && (() => {
            const isGold = activeTab === 'goldItems';
            const list = isGold ? goldItems : dibbaItems;
            const newVal = isGold ? newGoldItem : newDibbaItem;
            const setNewVal = isGold ? setNewGoldItem : setNewDibbaItem;
            const editIdx = isGold ? editingGoldIdx : editingDibbaIdx;
            const setEditIdx = isGold ? setEditingGoldIdx : setEditingDibbaIdx;
            const editVal = isGold ? editingGoldVal : editingDibbaVal;
            const setEditVal = isGold ? setEditingGoldVal : setEditingDibbaVal;
            const onAdd = isGold ? handleAddGoldItem : handleAddDibbaItem;
            const onRename = isGold ? saveRenameGoldItem : saveRenameDibbaItem;
            const onRemove = isGold ? removeGoldItem : removeDibbaItem;

            return (
              <div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 0 }}>
                  {isGold
                    ? 'Gold Items list editable hai — naye item add, rename, ya remove kar sakte hain.'
                    : 'Dibba Items list editable hai (Sirf Item Name + Cash ₹ wale items) — naye item add, rename, ya remove kar sakte hain.'}
                </p>
                <form onSubmit={onAdd} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <input
                    className="input input-sm"
                    value={newVal}
                    onChange={(e) => setNewVal(e.target.value)}
                    placeholder={
                      isGold
                        ? 'New Gold Item name (e.g. Nath, Pendant)...'
                        : 'New Dibba Item name (e.g. Velvet Dibba, Fancy Box)...'
                    }
                  />
                  <button type="submit" className={`btn ${isGold ? 'btn-gold' : 'btn-primary'} btn-sm`}>
                    <Plus size={14} /> Add Item
                  </button>
                </form>

                <div className="table-wrap">
                  <table className="ledger-table">
                    <thead>
                      <tr>
                        <th style={{ width: 50 }}>#</th>
                        <th>{isGold ? 'Gold Item Name' : 'Dibba Item Name'}</th>
                        <th style={{ width: 120 }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((item, idx) => (
                        <tr key={`${item}-${idx}`}>
                          <td>{idx + 1}</td>
                          <td>
                            {editIdx === idx ? (
                              <div style={{ display: 'flex', gap: 6 }}>
                                <input
                                  className="input input-sm"
                                  value={editVal}
                                  onChange={(e) => setEditVal(e.target.value)}
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  onClick={() => onRename(idx)}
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
                                  setEditIdx(idx);
                                  setEditVal(item);
                                }}
                                title="Rename"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger-ghost"
                                onClick={() => onRemove(idx)}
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
            );
          })()}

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
              {/* GOOGLE DRIVE PRIMARY STORAGE & AUTO-BACKUP */}
              <div className="sub-panel" style={{ marginTop: 0, borderColor: driveToken ? '#86efac' : 'var(--border-strong)', background: driveToken ? '#f0fdf4' : '#ffffff' }}>
                <div className="sub-panel-title">
                  <span style={{ color: driveToken ? '#15803d' : 'var(--text)' }}>
                    <HardDrive size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    Google Drive Direct Sync &amp; Auto-Backup
                  </span>
                  <span className="metal-pill" style={{ background: driveToken ? '#dcfce7' : '#f1f5f9', color: driveToken ? '#15803d' : '#475569' }}>
                    {driveToken ? 'Connected ✓' : 'Not Connected'}
                  </span>
                </div>

                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 10px' }}>
                  Google Drive connect karne ke baad <strong>Vercel ke jagah seedha aapke Google Drive</strong> (folder <code>FineLedger_Backups</code>) par live data save hoga, aur har baar Bill save karte hi automatic backup banega.
                </p>

                <div className="field" style={{ marginBottom: 10 }}>
                  <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Google OAuth Client ID</span>
                    <button
                      type="button"
                      onClick={() => setShowDriveSetupHelp((v) => !v)}
                      style={{ background: 'transparent', border: 'none', color: 'var(--gold)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {showDriveSetupHelp ? 'Hide Setup Guide' : 'Client ID kaise banayein?'}
                    </button>
                  </label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <input
                      className="input input-sm mono"
                      style={{ flex: '1 1 240px' }}
                      value={clientIdInput}
                      onChange={(e) => {
                        setClientIdInput(e.target.value);
                        saveGoogleClientId(e.target.value);
                        if (setDriveClientId) setDriveClientId(e.target.value);
                      }}
                      placeholder="1234567890-xxxx.apps.googleusercontent.com"
                    />
                    {!driveToken ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={driveBusy}
                        onClick={handleConnectDriveClick}
                      >
                        {driveBusy ? 'Connecting...' : 'Connect Google Drive'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={driveBusy}
                        onClick={() => {
                          if (onDisconnectDrive) onDisconnectDrive();
                          setDriveBackups([]);
                          setDriveMsg('Google Drive disconnected.');
                        }}
                      >
                        Disconnect
                      </button>
                    )}
                  </div>
                </div>

                {showDriveSetupHelp && (
                  <div className="alert-warn" style={{ marginBottom: 10, fontSize: '0.78rem', lineHeight: 1.55 }}>
                    <strong>Google Client ID Setup (2 min, Free):</strong>
                    <ol style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                      <li><a href="https://console.cloud.google.com/apis/library/drive.googleapis.com" target="_blank" rel="noreferrer">Google Cloud Console</a> mein project banayein → <strong>Google Drive API</strong> Enable karein.</li>
                      <li><strong>APIs &amp; Services → OAuth consent screen</strong> (External → Test users mein apna Gmail add karein).</li>
                      <li><strong>Credentials → Create Credentials → OAuth client ID (Web application)</strong> → <strong>Authorized JavaScript origins</strong> mein add karein: <code>{typeof window !== 'undefined' ? window.location.origin : 'https://ramwholesale.vercel.app'}</code></li>
                      <li>Jo Client ID mile use upar paste karke <strong>Connect Google Drive</strong> dabayein.</li>
                    </ol>
                  </div>
                )}

                {driveToken && (
                  <>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: '0.84rem',
                        fontWeight: 600,
                        marginBottom: 10,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={drivePrimary}
                        onChange={(e) => onToggleDrivePrimary && onToggleDrivePrimary(e.target.checked)}
                        style={{ width: 16, height: 16, accentColor: '#15803d' }}
                      />
                      <span>Vercel ke jagah Google Drive ko Primary Storage banayein (Auto-Sync &amp; Auto-Backup)</span>
                    </label>

                    {lastDriveSyncAt && (
                      <div style={{ fontSize: '0.78rem', color: '#15803d', fontWeight: 600, marginBottom: 8 }}>
                        Last Drive Sync: {new Date(lastDriveSyncAt).toLocaleString()}
                      </div>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-gold btn-sm"
                        disabled={driveBusy}
                        onClick={handleBackupNowToDrive}
                      >
                        <Upload size={14} /> Backup Now to Drive
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={driveBusy}
                        onClick={handleRefreshDriveList}
                      >
                        <RefreshCw size={14} /> Load Drive Backups ({driveBackups.length})
                      </button>
                    </div>
                  </>
                )}

                {driveErr && (
                  <div className="alert-warn" style={{ marginTop: 8, color: '#b91c1c', background: '#fef2f2', borderColor: '#fecaca' }}>
                    {driveErr}
                  </div>
                )}
                {driveMsg && <div className="alert-credit" style={{ marginTop: 8 }}>{driveMsg}</div>}

                {driveToken && driveBackups.length > 0 && (
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                      GOOGLE DRIVE BACKUPS (Tap Restore to load):
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                      {driveBackups.map((file) => (
                        <div
                          key={file.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            background: '#ffffff',
                            border: '1px solid var(--border)',
                            borderRadius: 7,
                            padding: '6px 10px',
                            fontSize: '0.8rem',
                          }}
                        >
                          <div>
                            <strong className="mono">{file.name}</strong>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              {file.modifiedTime ? new Date(file.modifiedTime).toLocaleString() : ''}
                              {file.size ? ` • ${Math.max(1, Math.round(Number(file.size) / 1024))} KB` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={driveBusy}
                            onClick={() => handleRestoreFromDriveFile(file)}
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* VERCEL / PC / PHONE FILE BACKUP */}
              <div className="sub-panel" style={{ marginTop: 0 }}>
                <div className="sub-panel-title">
                  <span>
                    <Cloud size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {driveToken && drivePrimary ? 'Fallback Local / Phone Backup' : 'Storage Status'}
                  </span>
                  <span className="metal-pill gold">
                    {driveToken && drivePrimary
                      ? 'Google Drive Primary ✓'
                      : storageMode === 'cloud'
                      ? 'Multi-Device Cloud Sync ✓'
                      : storageMode === 'browser'
                      ? 'Phone Storage (IndexedDB)'
                      : 'Local PC File (data/ledger.json)'}
                  </span>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                  {driveToken && drivePrimary
                    ? 'Primary storage Google Drive par set hai. Neeche se manual phone file (.json) backup bhi le sakte hain.'
                    : storageMode === 'cloud'
                    ? 'Abhi Vercel Cloud Storage par sync ho raha hai. Upar se Google Drive connect karke Drive par shift kar sakte hain.'
                    : 'Data local/phone storage mein save ho raha hai. Extra safety ke liye JSON download ya share karein.'}
                </p>
                {lastBackupAt && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--success)', marginTop: 6, fontWeight: 600 }}>
                    Last Phone Backup: {new Date(lastBackupAt).toLocaleString()}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn btn-gold" onClick={handleSharePhoneBackup}>
                  <Share2 size={15} /> Save / Share File to Phone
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
