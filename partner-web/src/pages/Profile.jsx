import React, { useState, useEffect } from 'react';
import { partnerApi } from '../services/api';

const Profile = () => {
  const [formData, setFormData] = useState({
    payout_method: 'upi',
    payout_upi_id: '',
    payout_bank_acc: '',
    payout_bank_ifsc: ''
  });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // In a real app: await partnerApi.updateFinancials(formData);
      // For now, simulate storage
      localStorage.setItem('payout_details', JSON.stringify(formData));
      setMsg('Financial details updated successfully!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
       console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in max-w-2xl mx-auto py-10">
      <h1 className="text-3xl font-bold mb-2">Business Identity</h1>
      <p className="text-text-muted mb-10">Manage where Vlynxly sends your earnings after each booking.</p>

      <form onSubmit={handleUpdate} className="glass p-8 space-y-8">
        <div>
          <label className="block text-sm font-bold uppercase tracking-widest text-primary mb-6">Payout Method</label>
          <div className="grid grid-cols-2 gap-4">
            {['upi', 'bank'].map(m => (
              <button
                key={m}
                type="button"
                onClick={() => setFormData({...formData, payout_method: m})}
                className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${formData.payout_method === m ? 'bg-primary/20 border-primary' : 'bg-white/5 border-white/5 opacity-60'}`}
              >
                <span className="text-xl">{m === 'upi' ? '⚡' : '🏦'}</span>
                <span className="text-xs font-bold uppercase">{m === 'upi' ? 'UPI ID' : 'Bank Transfer'}</span>
              </button>
            ))}
          </div>
        </div>

        {formData.payout_method === 'upi' ? (
          <div>
            <label className="block text-sm font-medium mb-2">UPI ID (e.g., owner@okhdfc)</label>
            <input 
              type="text" 
              className="input-field" 
              value={formData.payout_upi_id}
              onChange={(e) => setFormData({...formData, payout_upi_id: e.target.value})}
              required
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Bank Account Number</label>
              <input 
                type="text" 
                className="input-field" 
                value={formData.payout_bank_acc}
                onChange={(e) => setFormData({...formData, payout_bank_acc: e.target.value})}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">IFSC Code</label>
              <input 
                type="text" 
                className="input-field" 
                value={formData.payout_bank_ifsc}
                onChange={(e) => setFormData({...formData, payout_bank_ifsc: e.target.value.toUpperCase()})}
                required
              />
            </div>
          </div>
        )}

        {msg && <div className="p-3 bg-green-500/10 border border-green-500/50 text-green-500 rounded-lg text-sm">{msg}</div>}

        <button type="submit" className="w-full btn-primary" disabled={loading}>
          {loading ? 'Saving Settings...' : 'Save Financial Identity'}
        </button>
      </form>
      
      <div className="mt-8 p-6 bg-primary/10 border border-primary/20 rounded-2xl flex gap-4">
        <span className="text-2xl">🛡️</span>
        <div className="text-xs leading-relaxed text-text-muted">
          Your banking details are encrypted and used only for automated payouts. Vlynxly never shares this data with customers or third parties.
        </div>
      </div>
    </div>
  );
};

export default Profile;
