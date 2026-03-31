import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getTodayMoods, getSpace } from '../services/api';
import BottomNav from '../components/layout/BottomNav';

const QUICK = [
  { to: '/chat',    icon: '💬', label: 'Chat',       sub: 'Send a message' },
  { to: '/mood',    icon: '🌙', label: 'Mood',       sub: 'Daily check-in' },
  { to: '/voice',   icon: '🎵', label: 'Voice Notes', sub: 'Recorded messages' },
  { to: '/notes',   icon: '💌', label: 'Love Notes', sub: 'Secret messages' },
  { to: '/dates',   icon: '📅', label: 'Dates',      sub: 'Special days' },
  { to: '/bucket',  icon: '🎯', label: 'Bucket List',sub: 'Dreams together' },
  { to: '/memories',icon: '📸', label: 'Memories',   sub: 'Our timeline' },
  { to: '/shop',    icon: '🛍️', label: 'Love Shop',  sub: 'Gift your person' },
  { to: '/explore', icon: '🗺️', label: 'Explore',    sub: 'Find date spots' },
  { to: '/ai',      icon: '✨', label: 'AI',          sub: 'Get advice' },
  { to: '/call',    icon: '📹', label: 'Call',        sub: 'Video or voice' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [moods, setMoods] = useState(null);
  const [partner, setPartner] = useState(null);

  useEffect(() => {
    getTodayMoods().then(setMoods).catch(() => {});
    getSpace().then(d => setPartner(d.partner)).catch(() => {});
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ padding: '24px 20px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: '1.5rem' }}>{greeting}, {user?.name} 👋</h2>
          {partner && <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--muted)' }}>Connected with <strong style={{ color: 'var(--accent)' }}>{partner.name}</strong></p>}
        </div>
        <button onClick={() => nav('/profile')} style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--accent)', border: 'none', cursor: 'pointer', color: '#0D0D0F', fontWeight: 700, fontSize: '1rem' }}>
          {user?.name?.[0]?.toUpperCase()}
        </button>
      </div>

      {/* Mood card */}
      <div style={{ padding: '0 20px 16px' }}>
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ margin: '0 0 4px', fontSize: '0.8rem', color: 'var(--muted)' }}>Today's Moods</p>
            <div style={{ display: 'flex', gap: 16 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted)' }}>You</p>
                <p style={{ margin: 0, fontSize: '1.4rem' }}>{moods?.my_mood?.emoji || '—'}</p>
              </div>
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted)' }}>{partner?.name || 'Partner'}</p>
                <p style={{ margin: 0, fontSize: '1.4rem' }}>{moods?.partner_mood?.emoji || '—'}</p>
              </div>
            </div>
          </div>
          <Link to="/mood" style={{ textDecoration: 'none', color: 'var(--accent)', fontSize: '0.85rem' }}>Update →</Link>
        </div>
      </div>

      {/* Quick Access Grid */}
      <div style={{ padding: '0 20px' }}>
        <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Quick Access</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {QUICK.map(q => (
            <Link key={q.to} to={q.to} style={{ textDecoration: 'none' }}>
              <div className="card" style={{ padding: '16px 14px' }}>
                <span style={{ fontSize: '1.6rem', display: 'block', marginBottom: 6 }}>{q.icon}</span>
                <p style={{ margin: '0 0 2px', fontWeight: 500, fontSize: '0.9rem' }}>{q.label}</p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted)' }}>{q.sub}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
