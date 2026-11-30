import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export default function CustomerModal({ isOpen, onClose, onSave, initialCustomer = null }) {
  const [name, setName] = useState('');
  const [shopName, setShopName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [defaultGoldWastage, setDefaultGoldWastage] = useState('10');
  const [defaultSilverWastage, setDefaultSilverWastage] = useState('10');
  const [rupeeBalance, setRupeeBalance] = useState('0');
  const [openingGoldFine, setOpeningGoldFine] = useState('0');
  const [openingSilverFine, setOpeningSilverFine] = useState('0');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialCustomer) {
      setName(initialCustomer.name || '');
      setShopName(initialCustomer.shopName || '');
      setMobile(initialCustomer.mobile || '');
      setAddress(initialCustomer.address || '');
      setDefaultGoldWastage(
        initialCustomer.defaultGoldWastage !== undefined && initialCustomer.defaultGoldWastage !== null
          ? String(initialCustomer.defaultGoldWastage)
          : ''
      );
      setDefaultSilverWastage(
        initialCustomer.defaultSilverWastage !== undefined && initialCustomer.defaultSilverWastage !== null
          ? String(initialCustomer.defaultSilverWastage)
          : ''
      );
      setRupeeBalance(String(initialCustomer.openingRupeeBalance ?? initialCustomer.rupeeBalance ?? 0));
      setOpeningGoldFine(String(initialCustomer.openingGoldFine ?? 0));
      setOpeningSilverFine(String(initialCustomer.openingSilverFine ?? 0));
    } else {
      setName('');
      setShopName('');
      setMobile('');
      setAddress('');
      setDefaultGoldWastage('10');
      setDefaultSilverWastage('10');
      setRupeeBalance('0');
      setOpeningGoldFine('0');
      setOpeningSilverFine('0');
    }
    setError('');
  }, [isOpen, initialCustomer]);

  if (!isOpen) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Customer Name zaroori hai.');
      return;
    }

    onSave({
      id: initialCustomer?.id || `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      shopName: shopName.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      defaultGoldWastage: defaultGoldWastage === '' ? 0 : Number(defaultGoldWastage) || 0,
      defaultSilverWastage: defaultSilverWastage === '' ? 0 : Number(defaultSilverWastage) || 0,
      openingRupeeBalance: Number(rupeeBalance) || 0,
      rupeeBalance: Number(rupeeBalance) || 0,
      openingGoldFine: Number(openingGoldFine) || 0,
      openingSilverFine: Number(openingSilverFine) || 0,
      createdAt: initialCustomer?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{initialCustomer ? 'Edit Customer Details' : 'Add New Customer'}</h2>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert-warn" style={{ marginBottom: 12, color: '#b91c1c', background: '#fef2f2', borderColor: '#fecaca' }}>
                {error}
              </div>
            )}
            <div className="form-grid">
              <div className="field">
                <label>Customer Name * (Primary)</label>
                <input
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramesh Soni"
                  autoFocus
                />
              </div>
              <div className="field">
                <label>Shop Name (Optional)</label>
                <input
                  className="input"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Maa Laxmi Jewellers"
                />
              </div>
              <div className="field">
                <label>Mobile Number (Optional)</label>
                <input
                  className="input"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="e.g. 9876543210"
                />
              </div>
              <div className="field">
                <label>Address (Optional)</label>
                <input
                  className="input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="City / Market"
                />
              </div>

              <div className="field">
                <label>Default Gold Wastage (%)</label>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button
                    type="button"
                    className={`chip ${defaultGoldWastage === '10' ? 'active' : ''}`}
                    onClick={() => setDefaultGoldWastage('10')}
                  >
                    10
                  </button>
                  <button
                    type="button"
                    className={`chip ${defaultGoldWastage === '9' ? 'active' : ''}`}
                    onClick={() => setDefaultGoldWastage('9')}
                  >
                    9
                  </button>
                  <input
                    type="number"
                    step="0.001"
                    className="input input-num"
                    value={defaultGoldWastage}
                    onChange={(e) => setDefaultGoldWastage(e.target.value)}
                    placeholder="Custom"
                  />
                </div>
              </div>

              <div className="field">
                <label>Default Silver Wastage (%)</label>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button
                    type="button"
                    className={`chip ${defaultSilverWastage === '10' ? 'active' : ''}`}
                    onClick={() => setDefaultSilverWastage('10')}
                  >
                    10
                  </button>
                  <button
                    type="button"
                    className={`chip ${defaultSilverWastage === '9' ? 'active' : ''}`}
                    onClick={() => setDefaultSilverWastage('9')}
                  >
                    9
                  </button>
                  <input
                    type="number"
                    step="0.001"
                    className="input input-num"
                    value={defaultSilverWastage}
                    onChange={(e) => setDefaultSilverWastage(e.target.value)}
                    placeholder="Custom"
                  />
                </div>
              </div>
            </div>

            <div className="sub-panel" style={{ marginTop: 14 }}>
              <div className="sub-panel-title">Old / Opening Balances (Separate Metal &amp; Rupee)</div>
              <div className="form-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="field">
                  <label>Old Gold Fine Due (g)</label>
                  <input
                    type="number"
                    step="0.001"
                    className="input input-num"
                    value={openingGoldFine}
                    onChange={(e) => setOpeningGoldFine(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Old Silver Fine Due (g)</label>
                  <input
                    type="number"
                    step="0.001"
                    className="input input-num"
                    value={openingSilverFine}
                    onChange={(e) => setOpeningSilverFine(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Old Rupee Balance (₹)</label>
                  <input
                    type="number"
                    step="1"
                    className="input input-num"
                    value={rupeeBalance}
                    onChange={(e) => setRupeeBalance(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="modal-foot">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {initialCustomer ? 'Save Changes' : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
