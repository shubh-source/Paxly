import React, { useEffect, useState } from 'react';
import { adminApi } from '../services/api';

const AdminTheatres = () => {
  const [theatres, setTheatres] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTheatres();
  }, []);

  const fetchTheatres = async () => {
    try {
      const res = await adminApi.getPendingTheatres();
      setTheatres(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await adminApi.approveTheatre(id);
      fetchTheatres();
    } catch (err) {
      alert('Approval failed');
    }
  };

  return (
    <div className="fade-in">
      <header className="mb-10">
        <h1 className="text-3xl font-bold mb-2">Theatre Approvals</h1>
        <p className="text-text-muted">Review and authorize new theatre listings for the Vlynxly App.</p>
      </header>

      <div className="glass overflow-hidden">
        <div className="p-6 border-b border-white/5 flex justify-between items-center">
          <h2 className="text-xl font-bold">Pending Applications ({theatres.length})</h2>
          <button onClick={fetchTheatres} className="text-primary text-sm font-medium hover:underline">Refresh</button>
        </div>

        <div className="divide-y divide-white/5">
          {loading ? (
            <div className="p-10 text-center text-text-muted">Checking for applications...</div>
          ) : theatres.length === 0 ? (
            <div className="p-10 text-center text-text-muted">No pending theatre applications at the moment.</div>
          ) : (
            theatres.map((t) => (
              <div key={t.id} className="p-6 flex flex-col md:flex-row gap-6 hover:bg-white/5 transition-colors">
                <div className="w-full md:w-32 h-32 bg-white/5 rounded-xl flex items-center justify-center shrink-0">
                  {t.images?.[0] ? <img src={t.images[0]} className="w-full h-full object-cover rounded-xl" /> : '🎬'}
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-1">{t.name}</h3>
                  <p className="text-sm text-text-muted mb-4 line-clamp-2">{t.description}</p>
                  <div className="flex flex-wrap gap-4 text-xs text-text-muted">
                    <span>📍 {t.city}</span>
                    <span>👤 Capacity: {t.capacity}</span>
                    <span>💰 ₹{t.price_per_hour}/hr</span>
                    <span className="text-accent font-bold">📞 {t.contact_phone}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => handleApprove(t.id)}
                    className="btn-primary py-2 px-6 rounded-lg text-sm"
                  >
                    Approve Listing
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminTheatres;
