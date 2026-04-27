import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/api';

const AdminPayouts = () => {
  const [filter, setFilter] = useState('all'); // all, weekly, monthly
  const [bookings, setBookings] = useState([
    { id: 'BK_101', partner: 'StarBox Cinemas', amount: 1200, commission: 120, net: 1080, status: 'Ready', method: 'UPI', address: 'starbox@upi', eligible: 'Available Now', date: '2026-04-05' },
    { id: 'BK_102', partner: 'The Golden Fork', amount: 3500, commission: 350, net: 3150, status: 'On Hold', method: 'Bank', address: 'XXXXX9872', eligible: 'Holds for 72h', date: '2026-04-07' },
    { id: 'BK_103', partner: 'Sky Lounge', amount: 800, commission: 80, net: 720, status: 'Disputed', method: 'UPI', address: 'sky@upi', eligible: 'Blocked', date: '2026-04-03' },
    { id: 'BK_104', partner: 'Neon Theatre', amount: 2000, commission: 200, net: 1800, status: 'Ready', method: 'UPI', address: 'neon@upi', eligible: 'Available Now', date: '2026-03-28' },
  ]);
  const [loading, setLoading] = useState(false);

  const releasePayout = async (id) => {
    if (!window.confirm('Are you sure you want to release this payment?')) return;
    setLoading(true);
    setTimeout(() => {
        setBookings(prev => prev.filter(b => b.id !== id));
        setLoading(false);
    }, 1000);
  };

  const releaseAllReady = () => {
    const readyCount = bookings.filter(b => b.status === 'Ready').length;
    if (readyCount === 0) return alert('No payments are currently ready for release.');
    if (window.confirm(`Are you sure you want to batch-release ${readyCount} payments?`)) {
        setLoading(true);
        setTimeout(() => {
            setBookings(prev => prev.filter(b => b.status !== 'Ready'));
            setLoading(false);
            alert(`Batch payout of ${readyCount} items completed!`);
        }, 1500);
    }
  };

  return (
    <div className="fade-in pb-10">
      <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-4xl font-bold mb-2 tracking-tight text-white">Payout Command Center</h1>
          <p className="text-text-muted">Manage the 72h Release Guard and execute partner transfers.</p>
        </div>
        
        <div className="flex gap-4">
           <div className="bg-white/5 p-1 rounded-xl flex gap-1 border border-white/5">
              {['all', 'weekly', 'monthly'].map(f => (
                <button 
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 text-[10px] font-bold uppercase rounded-lg transition-all ${filter === f ? 'bg-primary text-white' : 'text-text-muted hover:text-white'}`}
                >
                  {f === 'all' ? 'All Due' : f}
                </button>
              ))}
           </div>
           <button 
             onClick={releaseAllReady}
             className="px-6 py-3 bg-primary text-white text-[10px] font-bold uppercase rounded-xl hover:shadow-[0_0_20px_rgba(var(--primary-rgb),0.4)] transition-all"
           >
             Release All Ready
           </button>
        </div>
      </header>

      <div className="glass overflow-hidden rounded-2xl border border-white/5">
        <table className="w-full text-left">
          <thead className="bg-white/5 text-[10px] font-bold uppercase tracking-widest text-text-muted">
            <tr>
              <th className="p-6">Booking / Partner</th>
              <th className="p-6">Total Amount</th>
              <th className="p-6">Net Payout</th>
              <th className="p-6">Guard Status</th>
              <th className="p-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {bookings.map((b) => (
              <tr key={b.id} className="hover:bg-white/[0.02] transition-all group">
                <td className="p-6">
                  <p className="font-bold text-white mb-1">{b.partner}</p>
                  <p className="text-[10px] text-text-muted font-mono">{b.id} • {b.date} • {b.method}</p>
                </td>
                <td className="p-6 text-sm">₹{b.amount}</td>
                <td className="p-6">
                  <span className="text-primary font-bold">₹{b.net}</span>
                  <p className="text-[10px] text-text-muted font-bold">Vlynxly Fee: ₹{b.commission}</p>
                </td>
                <td className="p-6 uppercase">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${
                      b.status === 'Ready' ? 'bg-green-500 animate-pulse' : 
                      b.status === 'On Hold' ? 'bg-yellow-500' : 'bg-red-500'
                    }`} />
                    <span className={`text-[10px] font-bold ${
                      b.status === 'Ready' ? 'text-green-500' : 
                      b.status === 'On Hold' ? 'text-yellow-500' : 'text-red-500'
                    }`}>{b.status}</span>
                  </div>
                  <p className="text-[10px] text-text-muted mt-1">{b.eligible}</p>
                </td>
                <td className="p-6 text-right">
                  {b.status === 'Ready' && (
                    <button 
                      onClick={() => releasePayout(b.id)}
                      disabled={loading}
                      className="px-4 py-2 bg-white/5 border border-white/10 text-white text-[10px] font-bold uppercase rounded-lg hover:bg-primary transition-all"
                    >
                      Release
                    </button>
                  )}
                  {b.status === 'On Hold' && <span className="text-[10px] text-text-muted font-bold tracking-widest opacity-40">Guarded</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass p-8 flex gap-5 items-center">
            <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center text-green-500 text-xl">✅</div>
            <div>
                <p className="text-text-muted text-[10px] font-bold uppercase tracking-widest mb-1">Weekly Sent</p>
                <p className="text-2xl font-bold text-white">₹12,400</p>
            </div>
        </div>
        <div className="glass p-8 flex gap-5 items-center">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary text-xl">🏧</div>
            <div>
                <p className="text-text-muted text-[10px] font-bold uppercase tracking-widest mb-1">Net Balance</p>
                <p className="text-2xl font-bold text-white">₹45,200</p>
            </div>
        </div>
        <div className="glass p-8 flex gap-5 items-center">
            <div className="w-12 h-12 bg-yellow-500/10 rounded-xl flex items-center justify-center text-yellow-500 text-xl">🛡️</div>
            <div>
                <p className="text-text-muted text-[10px] font-bold uppercase tracking-widest mb-1">Held in Guard</p>
                <p className="text-2xl font-bold text-white">₹8,450</p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPayouts;
