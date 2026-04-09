import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getTodayMoods, getSpace } from '../services/api';
import BottomNav from '../components/layout/BottomNav';
import Sidebar from '../components/layout/Sidebar';
import axios from 'axios';

const CORE_QUICK = [
  { to: '/chat',    icon: '💬', label: 'Chat',       sub: 'Send a message' },
  { to: '/voice',   icon: '🎵', label: 'Voice Notes', sub: 'Audio messages' },
  { to: '/memories',icon: '📸', label: 'Memories',   sub: 'Our timeline' },
  { to: '/explore', icon: '🗺️', label: 'Explore',    sub: 'Find date spots' },
  { to: '/ai',      icon: '✨', label: 'AI',          sub: 'Get advice' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [moods, setMoods] = useState(null);
  const [partner, setPartner] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sharedNotes, setSharedNotes] = useState([]);
  const [suggestion, setSuggestion] = useState(null);

  useEffect(() => {
    getTodayMoods().then(setMoods).catch(() => {});
    getSpace().then(d => setPartner(d.partner)).catch(() => {});
    
    // Fetch shared note alerts
    axios.get('/api/notes/dashboard-alerts')
      .then(res => setSharedNotes(res.data))
      .catch(() => {});

    // Fetch AI Suggestions (dates, apologies, etc)
    axios.get('/api/dates/').then(res => {
      const today = new Date();
      const upcoming = res.data.find(d => {
        const annDate = new Date(d.date);
        annDate.setFullYear(today.getFullYear());
        const diff = (annDate - today) / (1000 * 60 * 60 * 24);
        return diff > 0 && diff <= 7;
      });
      if (upcoming) {
        setSuggestion({
          type: 'milestone',
          title: `Upcoming: ${upcoming.title}`,
          body: `It's almost time for your ${upcoming.title.toLowerCase()}! Want me to design a surprise Vibe Site for ${partner?.name || 'your partner'}?`,
          action: '/website/vibe'
        });
      }
    }).catch(() => {});
  }, []);

  const dismissNote = async (id) => {
    try {
      await axios.post(`/api/notes/${id}/dismiss-alert`);
      setSharedNotes(prev => prev.filter(n => n.id !== id));
    } catch {}
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Header with Sidebar Trigger */}
      <div style={{ padding: '24px 20px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <button 
            onClick={() => setSidebarOpen(true)}
            style={{ background: 'var(--s1)', border: '1px solid var(--border)', borderRadius: 12, padding: 8, fontSize: '1.2rem', cursor: 'pointer' }}
          >
            ☰
          </button>
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: '1.4rem' }}>{greeting}, {user?.name}</h2>
            {partner && <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>with <strong style={{ color: 'var(--accent)' }}>{partner.name}</strong></p>}
          </div>
        </div>
        <button onClick={() => nav('/profile')} style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--accent)', border: 'none', cursor: 'pointer', color: '#0D0D0F', fontWeight: 700, padding: 0, overflow: 'hidden' }}>
          {user?.avatar_url ? (
            <img src={user.avatar_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            user?.name?.[0]?.toUpperCase()
          )}
        </button>
      </div>

      {/* Mood card */}
      <div style={{ padding: '0 20px 16px' }}>
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--grad-p)', color: '#0D0D0F' }}>
          <div style={{ display: 'flex', gap: 20 }}>
            <div>
              <p style={{ margin: 0, fontSize: '0.7rem', opacity: 0.7, fontWeight: 600 }}>Your Mood</p>
              <p style={{ margin: 0, fontSize: '1.5rem' }}>{moods?.my_mood?.emoji || '❔'}</p>
            </div>
            <div style={{ width: 1, height: 30, background: 'rgba(0,0,0,0.1)', alignSelf: 'center' }} />
            <div>
              <p style={{ margin: 0, fontSize: '0.7rem', opacity: 0.7, fontWeight: 600 }}>{partner?.name || 'Partner'}</p>
              <p style={{ margin: 0, fontSize: '1.5rem' }}>{moods?.partner_mood?.emoji || '❔'}</p>
            </div>
          </div>
          <Link to="/mood" style={{ textDecoration: 'none', background: 'rgba(0,0,0,0.1)', padding: '6px 12px', borderRadius: 99, color: 'inherit', fontSize: '0.75rem', fontWeight: 600 }}>Sync Mood →</Link>
        </div>
      </div>

      {/* Proactive AI Suggestion */}
      {suggestion && (
        <div style={{ padding: '0 20px 16px' }}>
          <div className="card" style={{ background: 'var(--s1)', borderLeft: '4px solid var(--accent)', display: 'flex', gap: 14, alignItems: 'center', animation: 'fadeIn 0.5s ease' }}>
            <span style={{ fontSize: '1.8rem' }}>✨</span>
            <div style={{ flex: 1 }}>
              <p style={{ margin: '0 0 2px', fontWeight: 600, fontSize: '0.9rem' }}>{suggestion.title}</p>
              <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--muted)' }}>{suggestion.body}</p>
              <Link to={suggestion.action} className="btn btn-p" style={{ marginTop: 10, display: 'inline-block', padding: '6px 14px', fontSize: '0.75rem', textDecoration: 'none' }}>Start Designing →</Link>
            </div>
            <button onClick={() => setSuggestion(null)} style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '1.2rem', cursor: 'pointer' }}>×</button>
          </div>
        </div>
      )}

      {/* Shared Note Banners */}
      {sharedNotes.length > 0 && (
        <div style={{ padding: '0 20px 16px' }}>
          {sharedNotes.map(note => (
            <div key={note.id} className="card" style={{ background: 'var(--s1)', border: '2px solid var(--accent)', display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8, animation: 'fadeIn 0.5s ease' }}>
              <span style={{ fontSize: '1.5rem' }}>💌</span>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>{partner?.name || 'Partner'} shared a note:</p>
                <p style={{ margin: 0, fontWeight: 600 }}>{note.title}</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Link to="/notes" onClick={() => dismissNote(note.id)} className="btn btn-p" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>Open</Link>
                <button onClick={() => dismissNote(note.id)} style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '1.2rem', cursor: 'pointer' }}>×</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Primary Grid */}
      <div style={{ padding: '0 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {CORE_QUICK.map((q, idx) => (
            <Link key={q.to} to={q.to} style={{ textDecoration: 'none', gridColumn: idx === 0 ? 'span 2' : 'span 1' }}>
              <div className="card" style={{ padding: '20px 16px', height: idx === 0 ? 100 : 'auto', display: 'flex', flexDirection: idx === 0 ? 'row' : 'column', gap: idx === 0 ? 16 : 6, alignItems: idx === 0 ? 'center' : 'flex-start' }}>
                <span style={{ fontSize: idx === 0 ? '2.2rem' : '1.8rem' }}>{q.icon}</span>
                <div>
                  <p style={{ margin: '0 0 2px', fontWeight: 600, fontSize: '1rem' }}>{q.label}</p>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted)' }}>{q.sub}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
      <BottomNav />
    </div>
  );
}
