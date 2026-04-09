import React, { useEffect, useState } from 'react';
import { adminApi } from '../services/api';
import { Link } from 'react-router-dom';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await adminApi.getStats();
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-10 text-text-muted">Loading platform analytics...</div>;

  const stats = data?.stats;

  return (
    <div className="fade-in pb-10">
      <header className="mb-10 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold mb-2 tracking-tight">System Analytics</h1>
          <p className="text-text-muted">An overview of global platform performance and growth metrics.</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em]">Last Sync</p>
          <p className="text-xs font-mono">{new Date().toLocaleTimeString()}</p>
        </div>
      </header>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Revenue', val: `₹${stats?.revenue?.total}`, color: 'green-500', icon: '💰' },
          { label: 'Platform Fees', val: `₹${stats?.revenue?.platform_fees}`, color: 'primary', icon: '🏧' },
          { label: 'Partner Comm', val: `₹${stats?.revenue?.commissions}`, color: 'accent', icon: '🤝' },
          { label: 'Live Partners', val: (stats?.theatres + stats?.places), color: 'purple-500', icon: '🏢' },
        ].map(s => (
          <div key={s.label} className="glass p-8 relative overflow-hidden group">
            <div className={`absolute top-0 right-0 w-24 h-24 bg-${s.color}/5 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-110`} />
            <p className="text-text-muted text-[10px] font-bold uppercase tracking-widest mb-2">{s.label}</p>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold">{s.val}</span>
              <span className="text-xs text-green-500">↑ 100%</span>
            </div>
          </div>
        ))}
      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <div className="glass p-8">
          <div className="flex justify-between items-center mb-10">
            <h3 className="font-bold">Revenue Trend (7 Days)</h3>
            <span className="text-xs text-text-muted">INR (₹)</span>
          </div>
          <div className="flex items-end justify-between h-40 gap-2">
            {data?.revenue_trend.map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center group">
                <div className="w-full bg-primary/20 rounded-t-lg transition-all group-hover:bg-primary/40 relative" style={{ height: `${(h/400)*100}%` }}>
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">₹{h}</div>
                </div>
                <p className="text-[9px] mt-2 text-text-muted">Day {i+1}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass p-8">
          <div className="flex justify-between items-center mb-10">
            <h3 className="font-bold">User Acquisition</h3>
            <span className="text-xs text-text-muted font-bold text-green-500">GROWING</span>
          </div>
          <div className="flex items-end justify-between h-40 gap-2">
            {data?.user_growth.map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center group">
                <div className="w-full bg-accent/20 rounded-t-lg transition-all group-hover:bg-accent/40 relative" style={{ height: `${(h/100)*100}%` }}>
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">+{h}</div>
                </div>
                <p className="text-[9px] mt-2 text-text-muted">Day {i+1}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* TOOLS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <ToolLink to="/admin/cms" icon="🌐" title="Content CMS" desc="Live update branding & policies" />
        <ToolLink to="/admin/inventory" icon="📦" title="Shop Controls" desc="Manage gifts and pricing" />
        <ToolLink to="/admin/broadcast" icon="📣" title="Broadcaster" desc="Send targeted announcements" />
      </div>
    </div>
  );
};

const ToolLink = ({ to, icon, title, desc }) => (
  <Link to={to} className="glass p-8 hover:bg-white/5 transition-all group">
    <div className="text-3xl mb-4">{icon}</div>
    <h3 className="font-bold mb-1">{title}</h3>
    <p className="text-xs text-text-muted">{desc}</p>
    <div className="mt-4 text-xs font-bold text-primary opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1">
      Open Section <span>→</span>
    </div>
  </Link>
);

export default AdminDashboard;
