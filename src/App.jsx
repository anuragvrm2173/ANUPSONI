import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  UserPlus,
  Settings,
  Save,
  Printer,
  RotateCcw,
  FileText,
  History,
  Coins,
  CheckCircle2,
  AlertCircle,
  LogOut,
  HardDriveDownload,
  RefreshCw,
  FileUp,
  TrendingUp,
  Smartphone,
} from 'lucide-react';
import { DEFAULT_LEDGER_DATA, DEFAULT_DIBBA_ITEMS, getTodayIsoDate, getCurrentTimeString } from './utils/defaults.js';
import {
  calculateTransactionSummary,
  computeCustomerLedgers,
  getCustomerOpeningRupee,
  toNum,
} from './utils/ledgerMath.js';
import { shareBillPdfDirectly } from './utils/billPdf.js';
import {
  readPhoneLedger,
  writePhoneLedger,
  getLastBackupTimestamp,
} from './utils/phoneStorage.js';
import {
  getSavedGoogleClientId,
  isDrivePrimaryEnabled,
  setDrivePrimaryEnabled,
  getStoredDriveSession,
  clearStoredDriveSession,
  getLastDriveSyncTimestamp,
  requestDriveAccessToken,
  readLiveLedgerFromDrive,
  saveLiveLedgerToDrive,
} from './utils/googleDrive.js';
import LoginScreen from './components/LoginScreen.jsx';
import CustomerModal from './components/CustomerModal.jsx';
import MasterSettingsModal from './components/MasterSettingsModal.jsx';
import CustomerOldBalancePanel from './components/CustomerOldBalancePanel.jsx';
import ItemEntryTable from './components/ItemEntryTable.jsx';
import PaymentSummarySection from './components/PaymentSummarySection.jsx';
import PrintLedgerModal from './components/PrintLedgerModal.jsx';
import PrintableBill from './components/PrintableBill.jsx';
import HistoryView from './components/HistoryView.jsx';
import DashboardView from './components/DashboardView.jsx';

const LOCAL_CACHE_KEY = 'gold_silver_fine_ledger_cache_v1';

function createEmptyGoldPayment() {
  return {
    forms: [{ id: `gf-${Date.now()}`, formNo: '', fineGold: '' }],
    cashReceived: '',
  };
}

function createEmptySilverPayment() {
  return {
    forms: [{ id: `sf-${Date.now()}`, formNo: '', silverWeight: '', touch: '' }],
    cashReceived: '',
  };
}

export default function App() {
  const [authState, setAuthState] = useState({ checked: false, authenticated: false, username: '' });
  const [storageMode, setStorageMode] = useState('local'); // 'local' | 'cloud' | 'browser'
  const [lastBackupAt, setLastBackupAt] = useState(() => getLastBackupTimestamp());
  const [driveClientId, setDriveClientId] = useState(() => getSavedGoogleClientId());
  const [driveToken, setDriveToken] = useState(() => getStoredDriveSession()?.accessToken || '');
  const [drivePrimary, setDrivePrimary] = useState(() => isDrivePrimaryEnabled());
  const [lastDriveSyncAt, setLastDriveSyncAt] = useState(() => getLastDriveSyncTimestamp());
  const [ledgerData, setLedgerData] = useState(DEFAULT_LEDGER_DATA);
  const [isLoaded, setIsLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'offline'

  // Navigation & Modals
  const [activeView, setActiveView] = useState('entry'); // 'entry' | 'history' | 'dashboard'
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('customers');
  const [printBillData, setPrintBillData] = useState(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  // Current Transaction Form State
  const [editingTxId, setEditingTxId] = useState(null);
  const [savedBillTxId, setSavedBillTxId] = useState(null);
  const [savedBillFingerprint, setSavedBillFingerprint] = useState(null);
  const [txDate, setTxDate] = useState(getTodayIsoDate());
  const [txTime, setTxTime] = useState(getCurrentTimeString());
  const [goldRatePer10g, setGoldRatePer10g] = useState('');
  const [silverRatePerKg, setSilverRatePerKg] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [items, setItems] = useState([]);
  const [goldPayment, setGoldPayment] = useState(createEmptyGoldPayment);
  const [silverPayment, setSilverPayment] = useState(createEmptySilverPayment);
  const [labourPayment, setLabourPayment] = useState({ cashReceived: '' });
  const [includePrevGold, setIncludePrevGold] = useState(true);
  const [includePrevSilver, setIncludePrevSilver] = useState(true);
  const [includePrevRupee, setIncludePrevRupee] = useState(true);
  const [toast, setToast] = useState(null);

  const skipNextPersist = useRef(true);
  const isSavingRef = useRef(false);
  const currentLedgerJsonRef = useRef('');

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }

  async function handleConnectDrive(clientIdToUse) {
    const token = await requestDriveAccessToken(clientIdToUse || driveClientId, 'consent');
    setDriveToken(token);
    setDrivePrimary(true);
    setDrivePrimaryEnabled(true);

    try {
      const driveRes = await readLiveLedgerFromDrive(token);
      if (driveRes.exists && driveRes.data) {
        const hasLocalRecords =
          (ledgerData.customers || []).length > 0 || (ledgerData.transactions || []).length > 0;
        const driveCount =
          (driveRes.data.customers || []).length + (driveRes.data.transactions || []).length;
        if (!hasLocalRecords || (driveCount > 0 && window.confirm('Google Drive par purana ledger mila hai. Kya Drive ka data load karein? (Cancel karne par current data Drive par upload hoga)'))) {
          const merged = { ...DEFAULT_LEDGER_DATA, ...driveRes.data };
          skipNextPersist.current = true;
          currentLedgerJsonRef.current = JSON.stringify(merged);
          setLedgerData(merged);
          setGoldRatePer10g(merged?.lastRates?.goldRatePer10g ?? '');
          setSilverRatePerKg(merged?.lastRates?.silverRatePerKg ?? '');
          await writePhoneLedger(merged);
          showToast('Ledger loaded from Google Drive ✓');
          return token;
        }
      }
      const saved = await saveLiveLedgerToDrive(token, ledgerData, { includeDailySnapshot: true });
      setLastDriveSyncAt(saved.syncedAt);
      setSaveStatus('saved');
      showToast('Current data uploaded to Google Drive ✓');
    } catch (err) {
      showToast(err.message || 'Drive sync error', 'error');
    }
    return token;
  }

  function handleDisconnectDrive() {
    clearStoredDriveSession();
    setDriveToken('');
    setDrivePrimary(false);
  }

  async function saveToDriveSafely(nextLedger, isBillSave = false) {
    if (!driveToken) return { ok: false, skipped: true };
    try {
      const res = await saveLiveLedgerToDrive(driveToken, nextLedger, {
        includeDailySnapshot: isBillSave,
      });
      setLastDriveSyncAt(res.syncedAt);
      return { ok: true };
    } catch (err) {
      if (err?.message === 'DRIVE_TOKEN_EXPIRED') {
        clearStoredDriveSession();
        setDriveToken('');
        showToast('Google Drive session expired — header mein Drive Sync tap karke reconnect karein.', 'error');
      }
      return { ok: false, error: err };
    }
  }

  async function persistLedgerImmediately(nextLedger, { isBillSave = false } = {}) {
    const serialized = JSON.stringify(nextLedger);
    currentLedgerJsonRef.current = serialized;
    skipNextPersist.current = true;
    isSavingRef.current = true;
    setSaveStatus('saving');
    setLedgerData(nextLedger);

    await writePhoneLedger(nextLedger);

    if (driveToken && drivePrimary) {
      const driveResult = await saveToDriveSafely(nextLedger, isBillSave);
      isSavingRef.current = false;
      setSaveStatus(driveResult.ok ? 'saved' : 'offline');
      return driveResult.ok;
    }

    if (driveToken) {
      await saveToDriveSafely(nextLedger, isBillSave);
    }

    if (storageMode === 'browser') {
      isSavingRef.current = false;
      setSaveStatus('saved');
      return true;
    }

    try {
      const res = await fetch('/api/ledger', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: serialized,
      });
      if (res.status === 401) {
        isSavingRef.current = false;
        setAuthState({ checked: true, authenticated: false, username: '' });
        return false;
      }
      isSavingRef.current = false;
      setSaveStatus(res.ok ? 'saved' : 'offline');
      return res.ok;
    } catch {
      isSavingRef.current = false;
      setSaveStatus('offline');
      return false;
    }
  }

  async function pullLatestFromServer(silent = false) {
    if (!authState.authenticated || isSavingRef.current) return;

    if (drivePrimary) {
      if (!driveToken) {
        if (!silent && driveClientId) {
          try {
            await handleConnectDrive(driveClientId);
          } catch (err) {
            showToast(err.message || 'Drive reconnect failed', 'error');
          }
        }
        return;
      }
      try {
        const driveRes = await readLiveLedgerFromDrive(driveToken);
        if (driveRes.exists && driveRes.data) {
          const merged = { ...DEFAULT_LEDGER_DATA, ...driveRes.data };
          const serialized = JSON.stringify(merged);
          if (serialized !== currentLedgerJsonRef.current) {
            skipNextPersist.current = true;
            currentLedgerJsonRef.current = serialized;
            setLedgerData(merged);
            await writePhoneLedger(merged);
            if (!silent) showToast('Latest data synced from Google Drive.');
          } else if (!silent) {
            showToast('Google Drive data already up to date.');
          }
        } else if (!silent) {
          showToast('Google Drive synced.');
        }
        setSaveStatus('saved');
      } catch (err) {
        if (err?.message === 'DRIVE_TOKEN_EXPIRED') {
          clearStoredDriveSession();
          setDriveToken('');
          if (!silent) showToast('Drive session expired — Connect Google Drive again.', 'error');
        } else if (!silent) {
          showToast('Google Drive sync failed.', 'error');
        }
      }
      return;
    }

    try {
      const res = await fetch('/api/ledger', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthState({ checked: true, authenticated: false, username: '' });
        return;
      }
      if (!res.ok) return;
      const payload = await res.json();
      const mode = payload?.mode || 'local';
      setStorageMode(mode);
      if (mode === 'browser') return;

      const serverData = payload?.data !== undefined ? payload.data : payload;
      const merged = { ...DEFAULT_LEDGER_DATA, ...(serverData || {}) };
      const serialized = JSON.stringify(merged);
      if (serialized !== currentLedgerJsonRef.current) {
        skipNextPersist.current = true;
        currentLedgerJsonRef.current = serialized;
        setLedgerData(merged);
        await writePhoneLedger(merged);
        if (!silent) showToast('Latest data synced from cloud.');
      } else if (!silent) {
        showToast('Data already up to date.');
      }
      setSaveStatus('saved');
    } catch {
      if (!silent) showToast('Cloud sync failed. Check internet.', 'error');
    }
  }

  // Check server authentication status on mount
  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/status', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setAuthState({
              checked: true,
              authenticated: Boolean(data.authenticated),
              username: data.username || '',
            });
            if (data.mode) setStorageMode(data.mode);
            return;
          }
        }
      } catch {
        // Server unreachable
      }
      if (!cancelled) {
        setAuthState({ checked: true, authenticated: false, username: '' });
      }
    }
    checkAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load ledger data only once authenticated
  useEffect(() => {
    if (!authState.authenticated) {
      setIsLoaded(false);
      skipNextPersist.current = true;
      isSavingRef.current = false;
      return;
    }

    let cancelled = false;
    async function load() {
      if (drivePrimary && driveToken) {
        try {
          const driveRes = await readLiveLedgerFromDrive(driveToken);
          if (!cancelled && driveRes.exists && driveRes.data) {
            const merged = { ...DEFAULT_LEDGER_DATA, ...driveRes.data };
            currentLedgerJsonRef.current = JSON.stringify(merged);
            setLedgerData(merged);
            setGoldRatePer10g(merged?.lastRates?.goldRatePer10g ?? '');
            setSilverRatePerKg(merged?.lastRates?.silverRatePerKg ?? '');
            await writePhoneLedger(merged);
            setIsLoaded(true);
            return;
          }
        } catch {
          // Fall back to cached/server below
        }
      }

      try {
        const res = await fetch('/api/ledger', { cache: 'no-store' });
        if (res.status === 401) {
          if (!cancelled) {
            setAuthState({ checked: true, authenticated: false, username: '' });
          }
          return;
        }
        if (res.ok) {
          const payload = await res.json();
          const mode = payload?.mode || 'local';
          const serverData = payload?.data !== undefined ? payload.data : payload;

          if (!cancelled) {
            setStorageMode(mode);
            if (mode === 'browser') {
              const phoneData = await readPhoneLedger();
              const merged = phoneData ? { ...DEFAULT_LEDGER_DATA, ...phoneData } : DEFAULT_LEDGER_DATA;
              setLedgerData(merged);
              setGoldRatePer10g(merged?.lastRates?.goldRatePer10g ?? '');
              setSilverRatePerKg(merged?.lastRates?.silverRatePerKg ?? '');
              setIsLoaded(true);
              return;
            }
            const merged = { ...DEFAULT_LEDGER_DATA, ...(serverData || {}) };
            currentLedgerJsonRef.current = JSON.stringify(merged);
            setLedgerData(merged);
            setGoldRatePer10g(merged?.lastRates?.goldRatePer10g ?? '');
            setSilverRatePerKg(merged?.lastRates?.silverRatePerKg ?? '');
            await writePhoneLedger(merged);
            setIsLoaded(true);
            return;
          }
        }
      } catch {
        // Fallback below only if authenticated
      }

      try {
        const phoneData = await readPhoneLedger();
        if (phoneData && !cancelled) {
          const merged = { ...DEFAULT_LEDGER_DATA, ...phoneData };
          setLedgerData(merged);
          setGoldRatePer10g(merged?.lastRates?.goldRatePer10g ?? '');
          setSilverRatePerKg(merged?.lastRates?.silverRatePerKg ?? '');
          setSaveStatus('offline');
        }
      } catch {
        // Use defaults
      }
      if (!cancelled) setIsLoaded(true);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [authState.authenticated]);

  // Auto-sync from Google Drive or Cloud when switching back to this tab/device or every 25s
  useEffect(() => {
    if (!authState.authenticated || !isLoaded) return;
    if (storageMode === 'browser' && !(drivePrimary && driveToken)) return;

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        pullLatestFromServer(true);
      }
    };
    const onFocus = () => pullLatestFromServer(true);

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        pullLatestFromServer(true);
      }
    }, 25000);

    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(interval);
    };
  }, [authState.authenticated, isLoaded, storageMode, drivePrimary, driveToken]);

  // Persist changes to Cloud/PC store + Phone IndexedDB
  useEffect(() => {
    if (!authState.authenticated || !isLoaded) return;
    currentLedgerJsonRef.current = JSON.stringify(ledgerData);
    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }

    let cancelled = false;
    isSavingRef.current = true;
    setSaveStatus('saving');
    const timer = setTimeout(async () => {
      await writePhoneLedger(ledgerData);

      if (driveToken && drivePrimary) {
        const driveResult = await saveToDriveSafely(ledgerData, false);
        isSavingRef.current = false;
        if (!cancelled) setSaveStatus(driveResult.ok ? 'saved' : 'offline');
        return;
      }

      if (driveToken) {
        await saveToDriveSafely(ledgerData, false);
      }

      if (storageMode === 'browser') {
        isSavingRef.current = false;
        if (!cancelled) setSaveStatus('saved');
        return;
      }

      try {
        const res = await fetch('/api/ledger', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(ledgerData),
        });
        if (res.status === 401 && !cancelled) {
          isSavingRef.current = false;
          setAuthState({ checked: true, authenticated: false, username: '' });
          return;
        }
        isSavingRef.current = false;
        if (!cancelled) {
          setSaveStatus(res.ok ? 'saved' : 'offline');
        }
      } catch {
        isSavingRef.current = false;
        if (!cancelled) setSaveStatus('offline');
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ledgerData, isLoaded, authState.authenticated, storageMode, driveToken, drivePrimary]);

  // Compute running balances for all customers
  const { customerBalances, txLedgers } = useMemo(
    () => computeCustomerLedgers(ledgerData.customers, ledgerData.transactions),
    [ledgerData.customers, ledgerData.transactions]
  );

  const selectedCustomer = useMemo(
    () => ledgerData.customers.find((c) => c.id === selectedCustomerId) || null,
    [ledgerData.customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return ledgerData.customers;
    return ledgerData.customers.filter((c) =>
      `${c.name} ${c.shopName} ${c.mobile}`.toLowerCase().includes(q)
    );
  }, [ledgerData.customers, customerSearch]);

  // Previous balances for current bill (if editing or viewing a just-saved bill, use balance BEFORE that tx!)
  const { prevGoldFine, prevSilverFine, prevRupeeDue } = useMemo(() => {
    if (!selectedCustomer) return { prevGoldFine: 0, prevSilverFine: 0, prevRupeeDue: 0 };
    const activeTxId = editingTxId || savedBillTxId;
    if (activeTxId && txLedgers[activeTxId]) {
      return {
        prevGoldFine: txLedgers[activeTxId].gold.prevFine,
        prevSilverFine: txLedgers[activeTxId].silver.prevFine,
        prevRupeeDue: txLedgers[activeTxId].labour.prevRupee,
      };
    }
    const bal = customerBalances[selectedCustomer.id];
    return {
      prevGoldFine: bal?.goldFineDue ?? selectedCustomer.openingGoldFine ?? 0,
      prevSilverFine: bal?.silverFineDue ?? selectedCustomer.openingSilverFine ?? 0,
      prevRupeeDue: bal?.rupeeBalance ?? getCustomerOpeningRupee(selectedCustomer),
    };
  }, [selectedCustomer, editingTxId, savedBillTxId, txLedgers, customerBalances]);

  const currentSummary = useMemo(
    () =>
      calculateTransactionSummary({
        items,
        goldRatePer10g,
        silverRatePerKg,
        goldPayment,
        silverPayment,
        labourPayment,
        prevGoldFine,
        prevSilverFine,
        prevRupeeDue,
        includePrevGold,
        includePrevSilver,
        includePrevRupee,
      }),
    [
      items,
      goldRatePer10g,
      silverRatePerKg,
      goldPayment,
      silverPayment,
      labourPayment,
      prevGoldFine,
      prevSilverFine,
      prevRupeeDue,
      includePrevGold,
      includePrevSilver,
      includePrevRupee,
    ]
  );

  // Handlers for updating master data
  function updateLedgerField(patch) {
    setLedgerData((prev) => ({ ...prev, ...patch }));
  }

  function handleSaveCustomer(cust) {
    const exists = ledgerData.customers.some((c) => c.id === cust.id);
    const updatedCustomers = exists
      ? ledgerData.customers.map((c) => (c.id === cust.id ? cust : c))
      : [...ledgerData.customers, cust];

    updateLedgerField({ customers: updatedCustomers });
    setSelectedCustomerId(cust.id);
    setCustomerModalOpen(false);
    setEditingCustomer(null);
    showToast(exists ? 'Customer account updated.' : `Customer "${cust.name}" added.`);
  }

  function handleSelectCustomer(id) {
    if (id !== selectedCustomerId) {
      setSavedBillTxId(null);
      setSavedBillFingerprint(null);
    }
    setSelectedCustomerId(id);
    const cust = ledgerData.customers.find((c) => c.id === id);
    if (!cust || items.length === 0) return;

    // Auto-fill wastage only on blank/unmodified new rows if desired; keep existing rows intact if editing
    if (!editingTxId && !savedBillTxId) {
      setItems((prev) =>
        prev.map((row) => ({
          ...row,
          wastage:
            row.metal === 'Gold'
              ? String(cust.defaultGoldWastage ?? 10)
              : String(cust.defaultSilverWastage ?? 10),
        }))
      );
    }
  }

  function resetBillForm(keepCustomer = true) {
    setEditingTxId(null);
    setSavedBillTxId(null);
    setSavedBillFingerprint(null);
    setTxDate(getTodayIsoDate());
    setTxTime(getCurrentTimeString());
    if (!keepCustomer) setSelectedCustomerId('');
    setItems([]);
    setGoldPayment(createEmptyGoldPayment());
    setSilverPayment(createEmptySilverPayment());
    setLabourPayment({ cashReceived: '' });
    setIncludePrevGold(true);
    setIncludePrevSilver(true);
    setIncludePrevRupee(true);
  }

  function getCurrentDraftFingerprint() {
    return JSON.stringify({
      customerId: selectedCustomerId,
      date: txDate,
      time: txTime,
      goldRatePer10g: toNum(goldRatePer10g),
      silverRatePerKg: toNum(silverRatePerKg),
      items,
      goldPayment,
      silverPayment,
      labourPayment,
      includePrevGold,
      includePrevSilver,
      includePrevRupee,
    });
  }

  function validateCurrentBill() {
    if (!selectedCustomerId) {
      showToast('Pehle Customer select ya add karein.', 'error');
      return false;
    }

    const hasGoldCash = toNum(goldPayment.cashReceived) > 0;
    const hasSilverCash = toNum(silverPayment.cashReceived) > 0;
    if (hasGoldCash && toNum(goldRatePer10g) <= 0) {
      showToast("Gold cash payment ke liye Today's Gold Rate (₹/10g) feed karein.", 'error');
      return false;
    }
    if (hasSilverCash && toNum(silverRatePerKg) <= 0) {
      showToast("Silver cash payment ke liye Today's Silver Rate (₹/kg) feed karein.", 'error');
      return false;
    }

    const hasAnyItem = items.length > 0;
    const hasAnyPayment =
      currentSummary.gold.payment.totalPaymentFine > 0 ||
      currentSummary.silver.payment.totalPaymentFine > 0 ||
      currentSummary.labour.cashReceived > 0;

    if (!hasAnyItem && !hasAnyPayment) {
      showToast('Kam se kam ek item row ya payment enter karein.', 'error');
      return false;
    }
    return true;
  }

  function buildCurrentBillSnapshot() {
    return {
      date: txDate,
      time: txTime,
      customer: selectedCustomer,
      goldRatePer10g: toNum(goldRatePer10g),
      silverRatePerKg: toNum(silverRatePerKg),
      items,
      summary: currentSummary,
    };
  }

  function handleSaveTransaction(andPrint = false, { autoFromExport = false } = {}) {
    if (!validateCurrentBill()) return false;

    const fp = getCurrentDraftFingerprint();
    const isSameBillAlreadySaved = !editingTxId && savedBillFingerprint === fp;

    if (isSameBillAlreadySaved) {
      if (autoFromExport) {
        return true;
      }
      const saveAgain = window.confirm(
        'This bill is already saved. Do you want to save bill again?'
      );
      if (!saveAgain) {
        if (andPrint) {
          setPrintBillData(buildCurrentBillSnapshot());
          setPrintModalOpen(true);
        }
        return false;
      }
    }

    const nowIso = new Date().toISOString();
    const cleanedItems = items.map((r) => ({ ...r }));

    let updatedTransactions;
    let savedTx;
    const targetEditId = editingTxId || (!isSameBillAlreadySaved ? savedBillTxId : null);

    if (targetEditId) {
      updatedTransactions = ledgerData.transactions.map((tx) => {
        if (tx.id !== targetEditId) return tx;
        const snapshot = {
          date: tx.date,
          time: tx.time,
          goldRatePer10g: tx.goldRatePer10g,
          silverRatePerKg: tx.silverRatePerKg,
          items: tx.items,
          goldPayment: tx.goldPayment,
          silverPayment: tx.silverPayment,
          labourPayment: tx.labourPayment,
          includePrevGold: tx.includePrevGold,
          includePrevSilver: tx.includePrevSilver,
          includePrevRupee: tx.includePrevRupee,
        };
        savedTx = {
          ...tx,
          customerId: selectedCustomerId,
          date: txDate,
          time: txTime,
          goldRatePer10g: toNum(goldRatePer10g),
          silverRatePerKg: toNum(silverRatePerKg),
          items: cleanedItems,
          goldPayment,
          silverPayment,
          labourPayment,
          includePrevGold,
          includePrevSilver,
          includePrevRupee,
          updatedAt: nowIso,
          editHistory: [...(tx.editHistory || []), { editedAt: nowIso, snapshot }],
        };
        return savedTx;
      });
    } else {
      savedTx = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        customerId: selectedCustomerId,
        date: txDate,
        time: txTime,
        goldRatePer10g: toNum(goldRatePer10g),
        silverRatePerKg: toNum(silverRatePerKg),
        items: cleanedItems,
        goldPayment,
        silverPayment,
        labourPayment,
        includePrevGold,
        includePrevSilver,
        includePrevRupee,
        createdAt: nowIso,
        updatedAt: nowIso,
        editHistory: [],
      };
      updatedTransactions = [...ledgerData.transactions, savedTx];
    }

    const nextLedger = {
      ...ledgerData,
      transactions: updatedTransactions,
      lastRates: {
        goldRatePer10g: goldRatePer10g === '' ? '' : toNum(goldRatePer10g),
        silverRatePerKg: silverRatePerKg === '' ? '' : toNum(silverRatePerKg),
      },
    };

    persistLedgerImmediately(nextLedger, { isBillSave: true });
    setSavedBillTxId(savedTx.id);
    setSavedBillFingerprint(fp);

    if (andPrint) {
      setPrintBillData(buildCurrentBillSnapshot());
      setPrintModalOpen(true);
    }

    showToast(
      editingTxId
        ? 'Bill updated & synced ✓'
        : autoFromExport
        ? 'Bill auto-saved to cloud ✓'
        : 'Bill saved to cloud ✓'
    );

    if (editingTxId) {
      resetBillForm(true);
    }
    return true;
  }

  function handleLoadTransactionForEdit(tx) {
    setEditingTxId(tx.id);
    setSavedBillTxId(null);
    setSavedBillFingerprint(null);
    setTxDate(tx.date || getTodayIsoDate());
    setTxTime(tx.time || getCurrentTimeString());
    setSelectedCustomerId(tx.customerId || '');
    setGoldRatePer10g(tx.goldRatePer10g ? String(tx.goldRatePer10g) : '');
    setSilverRatePerKg(tx.silverRatePerKg ? String(tx.silverRatePerKg) : '');
    setItems((tx.items || []).map((r) => ({ ...r })));
    setGoldPayment(
      tx.goldPayment?.forms?.length
        ? { ...tx.goldPayment, forms: tx.goldPayment.forms.map((f) => ({ ...f })) }
        : createEmptyGoldPayment()
    );
    setSilverPayment(
      tx.silverPayment?.forms?.length
        ? { ...tx.silverPayment, forms: tx.silverPayment.forms.map((f) => ({ ...f })) }
        : createEmptySilverPayment()
    );
    setLabourPayment({ cashReceived: tx.labourPayment?.cashReceived ?? '' });
    setIncludePrevGold(tx.includePrevGold !== false);
    setIncludePrevSilver(tx.includePrevSilver !== false);
    setIncludePrevRupee(tx.includePrevRupee !== false);
    setActiveView('entry');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleDeleteTransaction(tx) {
    const cust = ledgerData.customers.find((c) => c.id === tx.customerId);
    const ok = window.confirm(
      `Delete entry dated ${tx.date} for ${cust?.name || 'Customer'}?`
    );
    if (!ok) return;
    updateLedgerField({
      transactions: ledgerData.transactions.filter((t) => t.id !== tx.id),
    });
    if (editingTxId === tx.id) resetBillForm(true);
    showToast('Entry deleted.');
  }

  function handlePrintSavedTransaction(tx) {
    const cust = ledgerData.customers.find((c) => c.id === tx.customerId);
    const summary = txLedgers[tx.id];
    if (!summary) return;
    setPrintBillData({
      date: tx.date,
      time: tx.time,
      customer: cust,
      goldRatePer10g: tx.goldRatePer10g,
      silverRatePerKg: tx.silverRatePerKg,
      items: tx.items || [],
      summary,
      isHistorical: true,
    });
    setPrintModalOpen(true);
  }

  async function handleDirectSharePdf() {
    if (!validateCurrentBill()) return;
    handleSaveTransaction(false, { autoFromExport: true });
    const snapshot = buildCurrentBillSnapshot();
    const res = await shareBillPdfDirectly(snapshot);
    if (res.status === 'opened_preview') {
      showToast('In-memory PDF preview opened (desktop browser).');
    }
  }

  // Capture PWA Install Prompt on mobile/desktop Chrome
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const onInstalled = () => setInstallPromptEvent(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function handleInstallApp() {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    const choice = await installPromptEvent.userChoice;
    if (choice?.outcome === 'accepted') {
      setInstallPromptEvent(null);
      showToast('App installed on your device ✓');
    }
  }

  function triggerPrint() {
    window.print();
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network error on logout
    }
    setLedgerData(DEFAULT_LEDGER_DATA);
    setSelectedCustomerId('');
    setSettingsOpen(false);
    setPrintModalOpen(false);
    setCustomerModalOpen(false);
    setAuthState({ checked: true, authenticated: false, username: '' });
  }

  if (!authState.checked) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#1c1917',
          color: '#f6d57a',
          fontWeight: 700,
        }}
      >
        Loading Ledger...
      </div>
    );
  }

  if (!authState.authenticated) {
    return (
      <LoginScreen
        onLoginSuccess={(data) => {
          setAuthState({
            checked: true,
            authenticated: true,
            username: data.username || '',
          });
        }}
      />
    );
  }

  return (
    <>
      <div className="app-shell no-print">
        {/* TOP NAVIGATION HEADER */}
        <header className="top-header">
          <div className="top-header-inner">
            <div className="brand-block">
              <h1>
                <Coins size={20} /> GOLD WHOLESALE — FINE LEDGER
              </h1>
              <div className="brand-breadcrumb">
                Date • Gold Rate • Silver Rate • Customer • Item Entries • Fine • Payment • Balance • PDF
              </div>
            </div>

            <div className="nav-actions">
              <button
                type="button"
                className={`save-badge ${saveStatus === 'saving' ? 'saving' : ''}`}
                onClick={() => pullLatestFromServer(false)}
                title="Tap to sync latest data from cloud"
                style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <RefreshCw size={11} />
                {saveStatus === 'saving'
                  ? 'Saving...'
                  : drivePrimary && !driveToken
                  ? 'Reconnect Drive'
                  : driveToken && drivePrimary
                  ? 'Google Drive ✓'
                  : saveStatus === 'offline'
                  ? 'Phone Cache'
                  : storageMode === 'cloud'
                  ? 'Cloud Sync ✓'
                  : storageMode === 'browser'
                  ? 'Phone Saved ✓'
                  : 'PC Saved ✓'}
              </button>

              <button
                type="button"
                className={`nav-tab desktop-nav-tab ${activeView === 'entry' ? 'active' : ''}`}
                onClick={() => setActiveView('entry')}
              >
                <FileText size={15} /> New Bill / Ledger
              </button>
              <button
                type="button"
                className={`nav-tab desktop-nav-tab ${activeView === 'history' ? 'active' : ''}`}
                onClick={() => setActiveView('history')}
              >
                <History size={15} /> History ({ledgerData.transactions.length})
              </button>
              <button
                type="button"
                className={`nav-tab desktop-nav-tab ${activeView === 'dashboard' ? 'active' : ''}`}
                onClick={() => setActiveView('dashboard')}
              >
                <TrendingUp size={15} /> Hisaab
              </button>
              {installPromptEvent && (
                <button
                  type="button"
                  className="nav-tab"
                  style={{ background: '#d4a63a', color: '#1c1917', borderColor: '#d4a63a' }}
                  onClick={handleInstallApp}
                  title="Install as Phone App"
                >
                  <Smartphone size={14} /> Install App
                </button>
              )}
              <button
                type="button"
                className="nav-tab desktop-nav-tab"
                onClick={() => {
                  setSettingsTab('customers');
                  setSettingsOpen(true);
                }}
              >
                <Settings size={15} /> Settings / Master Setup
              </button>
              <button
                type="button"
                className="nav-tab"
                onClick={handleLogout}
                title={`Logged in as ${authState.username}`}
              >
                <LogOut size={15} /> <span className="desktop-only">Logout ({authState.username})</span>
              </button>
            </div>
          </div>
        </header>

        {/* TOAST */}
        {toast && (
          <div
            style={{
              position: 'fixed',
              bottom: 20,
              right: 20,
              zIndex: 80,
              padding: '10px 16px',
              borderRadius: 9,
              background: toast.type === 'error' ? '#991b1b' : '#1c1917',
              color: '#ffffff',
              boxShadow: 'var(--shadow-md)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.86rem',
              fontWeight: 600,
            }}
          >
            {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} color="#86efac" />}
            {toast.message}
          </div>
        )}

        <main className="main-content">
          {activeView === 'dashboard' ? (
            <DashboardView
              customers={ledgerData.customers}
              transactions={ledgerData.transactions}
              customerBalances={customerBalances}
              onStartBillForCustomer={(custId) => {
                resetBillForm(false);
                setSelectedCustomerId(custId);
                setActiveView('entry');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : activeView === 'history' ? (
            <HistoryView
              customers={ledgerData.customers}
              transactions={ledgerData.transactions}
              customerBalances={customerBalances}
              txLedgers={txLedgers}
              onEditTransaction={handleLoadTransactionForEdit}
              onDeleteTransaction={handleDeleteTransaction}
              onPrintTransaction={handlePrintSavedTransaction}
              onEditCustomer={(cust) => {
                setEditingCustomer(cust);
                setCustomerModalOpen(true);
              }}
            />
          ) : (
            <>
              {editingTxId && (
                <div
                  className="card"
                  style={{
                    background: '#fffbeb',
                    borderColor: '#f59e0b',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 16px',
                  }}
                >
                  <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#92400e' }}>
                    Editing saved entry (Date: {txDate}) — Update karne par purana record revision history mein safe rahega.
                  </div>
                  <button type="button" className="btn btn-sm" onClick={() => resetBillForm(true)}>
                    Cancel Edit
                  </button>
                </div>
              )}

              {/* 1. TOP SECTION — DATE AUR AAJ KA BHAO */}
              <section className="card">
                <div className="card-header">
                  <h2 className="card-title">Today&apos;s Date &amp; Rate (Aaj ka Bhao)</h2>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Rate har transaction mein save hota hai — baad mein badalne par purani entries nahi badlengi.
                  </span>
                </div>

                <div className="rate-bar">
                  <div className="rate-box">
                    <div className="rate-label">
                      <span>Date &amp; Time (Auto / Editable)</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr', gap: 8 }}>
                      <input
                        type="date"
                        className="input input-lg mono"
                        value={txDate}
                        onChange={(e) => setTxDate(e.target.value)}
                      />
                      <input
                        type="time"
                        className="input input-lg mono"
                        value={txTime}
                        onChange={(e) => setTxTime(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="rate-box gold">
                    <div className="rate-label">
                      <span>GOLD 24K</span>
                      <span>Rate / 10 grams</span>
                    </div>
                    <div className="rate-input-row">
                      <span className="prefix">₹</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        step="1"
                        className="input input-lg input-num"
                        placeholder="e.g. 130000"
                        value={goldRatePer10g}
                        onChange={(e) => setGoldRatePer10g(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="rate-box silver">
                    <div className="rate-label">
                      <span>SILVER 100%</span>
                      <span>Rate / 1 kilogram</span>
                    </div>
                    <div className="rate-input-row">
                      <span className="prefix">₹</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        step="1"
                        className="input input-lg input-num"
                        placeholder="e.g. 200000"
                        value={silverRatePerKg}
                        onChange={(e) => setSilverRatePerKg(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* 2 & 3. CUSTOMER SELECTION & OLD BALANCE PANEL */}
              <section className="customer-grid">
                <div className="card">
                  <div className="card-header">
                    <h2 className="card-title">Add / Select Customer</h2>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setEditingCustomer(null);
                        setCustomerModalOpen(true);
                      }}
                    >
                      <UserPlus size={14} /> Add Customer
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="field">
                      <label>Search Customer (Name / Shop / Mobile)</label>
                      <input
                        className="input"
                        placeholder="Type name, shop, or mobile to filter..."
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                      />
                    </div>

                    <div className="field">
                      <label>Select Customer</label>
                      <select
                        className="select"
                        value={selectedCustomerId}
                        onChange={(e) => handleSelectCustomer(e.target.value)}
                      >
                        <option value="">-- Choose Customer --</option>
                        {filteredCustomers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                            {c.shopName ? ` — ${c.shopName}` : ''}
                            {c.mobile ? ` (${c.mobile})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedCustomer && (
                      <div
                        className="sub-panel"
                        style={{
                          marginTop: 4,
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: 8,
                          fontSize: '0.82rem',
                        }}
                      >
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>Shop:</span>{' '}
                          <strong>{selectedCustomer.shopName || '—'}</strong>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>Mobile:</span>{' '}
                          <strong className="mono">{selectedCustomer.mobile || '—'}</strong>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>Address:</span>{' '}
                          <strong>{selectedCustomer.address || '—'}</strong>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>Saved Wastage:</span>{' '}
                          <strong className="mono">
                            Au {selectedCustomer.defaultGoldWastage ?? 0}% | Ag {selectedCustomer.defaultSilverWastage ?? 0}%
                          </strong>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <CustomerOldBalancePanel
                  customer={selectedCustomer}
                  balanceInfo={selectedCustomer ? customerBalances[selectedCustomer.id] : null}
                  onEditCustomer={() => {
                    if (!selectedCustomer) return;
                    setEditingCustomer(selectedCustomer);
                    setCustomerModalOpen(true);
                  }}
                  onOpenTransaction={handlePrintSavedTransaction}
                  onOpenFullHistory={() => setActiveView('history')}
                />
              </section>

              {/* 4, 5, 6. MIXED METAL ITEM ENTRY TABLE */}
              <ItemEntryTable
                items={items}
                onChangeItems={setItems}
                goldItems={ledgerData.goldItems}
                goldStamps={ledgerData.goldStamps}
                silverItems={ledgerData.silverItems}
                dibbaItems={ledgerData.dibbaItems || DEFAULT_DIBBA_ITEMS}
                selectedCustomer={selectedCustomer}
              />

              {/* 7 & 8. GOLD & SILVER SUMMARY + PAYMENT + LABOUR RUPEE ACCOUNT */}
              <PaymentSummarySection
                summary={currentSummary}
                goldRatePer10g={goldRatePer10g}
                silverRatePerKg={silverRatePerKg}
                goldPayment={goldPayment}
                setGoldPayment={setGoldPayment}
                silverPayment={silverPayment}
                setSilverPayment={setSilverPayment}
                labourPayment={labourPayment}
                setLabourPayment={setLabourPayment}
                includePrevGold={includePrevGold}
                setIncludePrevGold={setIncludePrevGold}
                includePrevSilver={includePrevSilver}
                setIncludePrevSilver={setIncludePrevSilver}
                includePrevRupee={includePrevRupee}
                setIncludePrevRupee={setIncludePrevRupee}
              />

              {/* 10 & 11. SAVE / PRINT / PDF ACTION BAR */}
              {savedBillTxId && !editingTxId && (
                <div
                  className="card"
                  style={{
                    background: '#f0fdf4',
                    borderColor: '#86efac',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 14px',
                  }}
                >
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#15803d' }}>
                    {savedBillFingerprint === getCurrentDraftFingerprint()
                      ? 'Bill Saved to Database ✓ (Copy / Share / PDF bina duplicate ke ready hai)'
                      : 'Bill modified — Save Bill dabakar update karein'}
                  </div>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => resetBillForm(true)}>
                    + New Bill
                  </button>
                </div>
              )}

              <section
                className="card"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  background: '#faf8f4',
                }}
              >
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn" onClick={() => resetBillForm(true)}>
                    <RotateCcw size={15} /> {savedBillTxId ? 'New Bill' : 'Reset Bill'}
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      if (!selectedCustomerId) {
                        showToast('Preview ke liye customer select karein.', 'error');
                        return;
                      }
                      setPrintBillData(buildCurrentBillSnapshot());
                      setPrintModalOpen(true);
                    }}
                  >
                    <Printer size={15} /> Preview PDF / Share
                  </button>
                  <button
                    type="button"
                    className="btn btn-gold"
                    onClick={() => handleSaveTransaction(false)}
                  >
                    <Save size={15} /> {editingTxId ? 'Update Bill' : 'Save Bill'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleDirectSharePdf}
                  >
                    <FileUp size={15} /> Share PDF
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => handleSaveTransaction(true)}
                  >
                    <Printer size={15} /> {editingTxId ? 'Update & Print' : 'Print / Save PDF'}
                  </button>
                </div>
              </section>
            </>
          )}
        </main>

        {/* Modals */}
        <CustomerModal
          isOpen={customerModalOpen}
          onClose={() => {
            setCustomerModalOpen(false);
            setEditingCustomer(null);
          }}
          onSave={handleSaveCustomer}
          initialCustomer={editingCustomer}
        />

        <MasterSettingsModal
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          initialTab={settingsTab}
          storageMode={storageMode}
          lastBackupAt={lastBackupAt}
          onBackupCompleted={(ts) => setLastBackupAt(ts)}
          driveClientId={driveClientId}
          setDriveClientId={setDriveClientId}
          driveToken={driveToken}
          drivePrimary={drivePrimary}
          lastDriveSyncAt={lastDriveSyncAt}
          onConnectDrive={handleConnectDrive}
          onDisconnectDrive={handleDisconnectDrive}
          onToggleDrivePrimary={(val) => {
            setDrivePrimary(val);
            setDrivePrimaryEnabled(val);
            showToast(val ? 'Google Drive set as Primary Storage.' : 'Switched back to Vercel / Local Storage.');
          }}
          onDriveSynced={(ts) => setLastDriveSyncAt(ts)}
          customers={ledgerData.customers}
          setCustomers={(nextCustomers) => {
            updateLedgerField({ customers: nextCustomers });
            if (selectedCustomerId && !nextCustomers.some((c) => c.id === selectedCustomerId)) {
              setSelectedCustomerId('');
            }
          }}
          transactions={ledgerData.transactions}
          goldStamps={ledgerData.goldStamps}
          setGoldStamps={(stamps) => updateLedgerField({ goldStamps: stamps })}
          goldItems={ledgerData.goldItems}
          setGoldItems={(gItems) => updateLedgerField({ goldItems: gItems })}
          silverItems={ledgerData.silverItems}
          setSilverItems={(sItems) => updateLedgerField({ silverItems: sItems })}
          dibbaItems={ledgerData.dibbaItems || DEFAULT_DIBBA_ITEMS}
          setDibbaItems={(dItems) => updateLedgerField({ dibbaItems: dItems })}
          fullData={ledgerData}
          onRestoreBackup={(restored) => {
            setLedgerData({ ...DEFAULT_LEDGER_DATA, ...restored });
            setSelectedCustomerId('');
            resetBillForm(false);
          }}
          currentUsername={authState.username}
          onCredentialsUpdated={(newUser) => {
            setAuthState((prev) => ({ ...prev, username: newUser }));
            showToast(`Login updated (${newUser}).`);
          }}
        />

        <PrintLedgerModal
          isOpen={printModalOpen}
          onClose={() => setPrintModalOpen(false)}
          billData={printBillData}
          onPrint={triggerPrint}
          onBeforeExport={() => handleSaveTransaction(false, { autoFromExport: true })}
        />

        {/* Mobile Bottom Navigation Bar */}
        <nav className="mobile-bottom-nav no-print">
          <button
            type="button"
            className={`mobile-nav-btn ${activeView === 'entry' && !settingsOpen ? 'active' : ''}`}
            onClick={() => {
              setSettingsOpen(false);
              setActiveView('entry');
            }}
          >
            <FileText size={18} />
            <span>New Bill</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-btn ${activeView === 'history' && !settingsOpen ? 'active' : ''}`}
            onClick={() => {
              setSettingsOpen(false);
              setActiveView('history');
            }}
          >
            <History size={18} />
            <span>History</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-btn ${activeView === 'dashboard' && !settingsOpen ? 'active' : ''}`}
            onClick={() => {
              setSettingsOpen(false);
              setActiveView('dashboard');
            }}
          >
            <TrendingUp size={18} />
            <span>Hisaab</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-btn ${settingsOpen && settingsTab !== 'backup' ? 'active' : ''}`}
            onClick={() => {
              setSettingsTab('customers');
              setSettingsOpen(true);
            }}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-btn ${settingsOpen && settingsTab === 'backup' ? 'active' : ''}`}
            onClick={() => {
              setSettingsTab('backup');
              setSettingsOpen(true);
            }}
          >
            <HardDriveDownload size={18} />
            <span>Backup</span>
          </button>
        </nav>
      </div>

      {/* Dedicated clean landscape print root (only visible during window.print()) */}
      <div className="print-only-root">
        <PrintableBill billData={printBillData || buildCurrentBillSnapshot()} />
      </div>
    </>
  );
}
