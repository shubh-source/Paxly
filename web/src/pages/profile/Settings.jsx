import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BottomNav from '../../components/layout/BottomNav';

const TERMS = [
  { heading: '1. Acceptance of Terms', body: 'By using Relationship OS, you agree to these Terms and Conditions. If you do not agree, please do not use the app.' },
  { heading: '2. Account Responsibility', body: 'You are responsible for maintaining the security of your account. You must not share your credentials with anyone other than your connected partner.' },
  { heading: '3. Acceptable Use', body: 'Relationship OS is intended for use by consenting adults in a romantic relationship. You agree not to use the app for any illegal, harmful, or abusive purposes.' },
  { heading: '4. Data and Content', body: 'You retain ownership of all content you create in the app. By using the service, you grant us a limited license to store and transmit your content solely to provide the service.' },
  { heading: '5. Privacy', body: 'Your data is encrypted and stored securely. We do not sell, share, or monetize your personal data. See our Privacy Policy for full details.' },
  { heading: '6. Partner Connection', body: 'When you connect with a partner, both parties agree to share their app data with each other within the platform.' },
  { heading: '7. Service Availability', body: 'We strive for 24/7 availability but do not guarantee uninterrupted service. We are not liable for any losses due to service downtime.' },
  { heading: '8. Account Termination', body: 'We reserve the right to terminate accounts that violate these terms. You may delete your account at any time from Settings.' },
  { heading: '9. Changes to Terms', body: 'We may update these terms from time to time. Continued use after changes constitutes acceptance.' },
  { heading: '10. Contact', body: 'For any questions, contact us through the Help & Support section.' },
];

const PRIVACY = [
  { heading: 'Our Commitment', body: 'Relationship OS is built privacy-first. We collect the minimum data necessary to provide our service and never sell your data.' },
  { heading: 'Data We Collect', body: 'We collect your name, email, and content you create (messages, moods, notes, memories). We also collect basic device info for security.' },
  { heading: 'How We Use Your Data', body: 'Your data is used exclusively to provide app functionality and sync between you and your partner. Nothing else.' },
  { heading: 'Data Encryption', body: 'All data is encrypted in transit using TLS/HTTPS. Sensitive data is stored with encryption at rest.' },
  { heading: 'Data Sharing', body: 'We do not share your data with any third parties, advertisers, or analytics services.' },
  { heading: 'Data Retention', body: 'Your data is retained as long as your account exists. Upon deletion, all data is permanently removed within 30 days.' },
  { heading: 'Your Rights', body: 'You have the right to access, export, or delete your data at any time from Settings.' },
  { heading: 'Cookies & Tracking', body: 'We use only essential session cookies. No advertising cookies or tracking pixels.' },
  { heading: 'Contact Us', body: 'Privacy concerns? Reach us through Help & Support. We respond within 72 hours.' },
];

export default function Settings() {
  const { user, logoutUser, setUser } = useAuth();
  const nav = useNavigate();
  const [sub, setSub] = useState(null); // null | 'profile' | 'terms' | 'privacy' | 'about' | 'delete'
  const [notifEnabled, setNotifEnabled] = useState(true);

  const logout = () => { logoutUser(); nav('/'); };

  // ── PROFILE ───────────────────────────────────────────────
  if (sub === 'profile') return <ProfileSub user={user} setUser={setUser} onBack={() => setSub(null)} />;
  if (sub === 'terms')   return <LegalSub title="Terms & Conditions" content={TERMS} onBack={() => setSub(null)} />;
  if (sub === 'privacy') return <LegalSub title="Privacy Policy" content={PRIVACY} onBack={() => setSub(null)} />;
  if (sub === 'about')   return <AboutSub onBack={() => setSub(null)} />;
  if (sub === 'delete')  return <DeleteSub onBack={() => setSub(null)} onDeleted={logout} />;

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      <header className="header">
        <Link to="/dashboard" style={{ color: 'var(--muted)' }}>←</Link>
        <span className="header-title">Settings</span>
        <div style={{ width: 24 }} />
      </header>

      <div className="content" style={{ maxWidth: 560 }}>

        {/* Profile Card */}
        <div className="card card-hover" onClick={() => setSub('profile')}
          style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24, cursor: 'pointer', padding: '16px 18px' }}>
          <div className="avatar" style={{ width: 52, height: 52, fontSize: '1.2rem', flexShrink: 0 }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)', marginBottom: 2 }}>{user?.name}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{user?.email}</div>
          </div>
          <span style={{ color: 'var(--muted)' }}>›</span>
        </div>

        {/* ACCOUNT */}
        <p style={{ fontSize: '0.72rem', letterSpacing: '0.1em', color: 'var(--muted)', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase' }}>Account</p>
        <div className="card" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
          <SettingRow icon="👤" title="Edit Profile" desc="Change your name and details" onClick={() => setSub('profile')} />
        </div>

        {/* PREFERENCES */}
        <p style={{ fontSize: '0.72rem', letterSpacing: '0.1em', color: 'var(--muted)', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase' }}>Preferences</p>
        <div className="card" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
          <SettingRow icon="🔔" title="Notifications" desc="Mood reminders, message alerts"
            right={<Toggle value={notifEnabled} onChange={setNotifEnabled} />} />
          <Divider />
          <SettingRow icon="🌙" title="Theme" desc="Dark mode (default)" />
          <Divider />
          <SettingRow icon="💾" title="Data & Storage" desc="Manage cached data" />
        </div>

        {/* LEGAL */}
        <p style={{ fontSize: '0.72rem', letterSpacing: '0.1em', color: 'var(--muted)', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase' }}>Legal</p>
        <div className="card" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
          <SettingRow icon="📄" title="Terms & Conditions" onClick={() => setSub('terms')} />
          <Divider />
          <SettingRow icon="🔐" title="Privacy Policy" onClick={() => setSub('privacy')} />
          <Divider />
          <SettingRow icon="ℹ️" title="About" desc="Version, credits" onClick={() => setSub('about')} />
        </div>

        {/* ACCOUNT ACTIONS */}
        <p style={{ fontSize: '0.72rem', letterSpacing: '0.1em', color: 'var(--muted)', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase' }}>Account Actions</p>
        <div className="card" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
          <SettingRow icon="🚪" title="Log Out" titleColor="var(--danger)" onClick={logout} />
          <Divider />
          <SettingRow icon="🗑️" title="Delete Account" titleColor="var(--danger)" onClick={() => setSub('delete')} />
        </div>

        <p style={{ textAlign: 'center', fontSize: '0.72rem', opacity: 0.35, marginTop: 8 }}>
          Relationship OS v1.0.0 · Private by design
        </p>
      </div>
      <BottomNav />
    </div>
  );
}

// ── HELPER COMPONENTS ─────────────────────────────────────────
function SettingRow({ icon, title, desc, onClick, right, titleColor }) {
  return (
    <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', cursor: onClick ? 'pointer' : 'default', transition: 'background 0.15s' }}
      onMouseEnter={e => onClick && (e.currentTarget.style.background = 'var(--s2)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
      <span style={{ fontSize: '1.1rem', width: 28 }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 500, fontSize: '0.88rem', color: titleColor || 'var(--text)', marginBottom: desc ? 2 : 0 }}>{title}</div>
        {desc && <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>{desc}</div>}
      </div>
      {right ? right : onClick ? <span style={{ color: 'var(--muted)', fontSize: '1rem' }}>›</span> : null}
    </div>
  );
}

function Divider() {
  return <div style={{ height: 1, background: 'var(--border)', marginLeft: 58 }} />;
}

function Toggle({ value, onChange }) {
  return (
    <div onClick={() => onChange(!value)} style={{ width: 44, height: 24, borderRadius: 12, background: value ? 'var(--accent)' : 'var(--s3)', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
      <div style={{ position: 'absolute', top: 3, left: value ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: value ? 'var(--bg)' : 'var(--muted)', transition: 'left 0.2s' }} />
    </div>
  );
}

// ── PROFILE SUB ───────────────────────────────────────────────
function ProfileSub({ user, setUser, onBack }) {
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState('');

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await fetch('/api/auth/me', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('ros_token')}` }, body: JSON.stringify({ name }) }).then(r => r.json());
      setUser(data);
      setOk('Saved!');
      setTimeout(() => setOk(''), 2500);
    } catch {}
    setSaving(false);
  };

  return (
    <div className="page">
      <header className="header">
        <button className="btn btn-g" onClick={onBack} style={{ padding: '6px 10px' }}>← Back</button>
        <span className="header-title">Edit Profile</span>
        <div style={{ width: 60 }} />
      </header>
      <div className="content" style={{ maxWidth: 480 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div className="avatar" style={{ width: 72, height: 72, fontSize: '1.8rem', margin: '0 auto 12px' }}>{name?.[0]?.toUpperCase()}</div>
          <p>{user?.email}</p>
        </div>
        {ok && <div className="alert alert-s">{ok}</div>}
        <div className="card">
          <div className="inp-wrap">
            <label>Display Name</label>
            <input className="inp" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <button className="btn btn-p btn-full" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
        </div>
      </div>
    </div>
  );
}

// ── LEGAL SUB ─────────────────────────────────────────────────
function LegalSub({ title, content, onBack }) {
  return (
    <div className="page">
      <header className="header">
        <button className="btn btn-g" onClick={onBack} style={{ padding: '6px 10px' }}>← Back</button>
        <span className="header-title">{title}</span>
        <div style={{ width: 60 }} />
      </header>
      <div className="content" style={{ maxWidth: 680 }}>
        {content.map((s, i) => (
          <div key={i} style={{ marginBottom: 24 }}>
            <h3 style={{ fontFamily: 'var(--font-b)', fontWeight: 600, fontSize: '0.9rem', color: 'var(--text)', marginBottom: 8 }}>{s.heading}</h3>
            <p style={{ lineHeight: 1.8, fontSize: '0.88rem' }}>{s.body}</p>
          </div>
        ))}
        <p style={{ textAlign: 'center', fontSize: '0.72rem', opacity: 0.35, marginTop: 16 }}>Last updated: March 2026</p>
      </div>
    </div>
  );
}

// ── ABOUT SUB ─────────────────────────────────────────────────
function AboutSub({ onBack }) {
  return (
    <div className="page">
      <header className="header">
        <button className="btn btn-g" onClick={onBack} style={{ padding: '6px 10px' }}>← Back</button>
        <span className="header-title">About</span>
        <div style={{ width: 60 }} />
      </header>
      <div className="content center" style={{ maxWidth: 480 }}>
        <div style={{ width: 72, height: 72, borderRadius: '50%', border: '1px solid rgba(201,169,110,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', margin: '0 auto 20px' }}>🔒</div>
        <h1 style={{ marginBottom: 6 }}>Relationship OS</h1>
        <p style={{ color: 'var(--accent)', marginBottom: 32 }}>Version 1.0.0</p>

        <div className="card" style={{ marginBottom: 12, textAlign: 'left', width: '100%' }}>
          <h3 style={{ fontFamily: 'var(--font-b)', fontWeight: 600, fontSize: '0.9rem', marginBottom: 10 }}>What is Relationship OS?</h3>
          <p style={{ lineHeight: 1.8, fontSize: '0.88rem' }}>A private, encrypted space designed exclusively for couples. No ads, no feeds, no distractions — just you and your person.</p>
        </div>

        <div className="card" style={{ marginBottom: 12, textAlign: 'left', width: '100%' }}>
          <h3 style={{ fontFamily: 'var(--font-b)', fontWeight: 600, fontSize: '0.9rem', marginBottom: 10 }}>Features</h3>
          {['💬 Private Chat', '🌙 Mood Sync', '📸 Memory Vault', '🎯 Bucket List', '💌 Love Notes', '🎵 Voice Notes', '✨ AI Assistant', '🔒 End-to-end Security'].map((f, i) => (
            <p key={i} style={{ fontSize: '0.85rem', marginBottom: 6 }}>{f}</p>
          ))}
        </div>

        <div className="card" style={{ textAlign: 'left', width: '100%' }}>
          <h3 style={{ fontFamily: 'var(--font-b)', fontWeight: 600, fontSize: '0.9rem', marginBottom: 8 }}>Built with ❤️</h3>
          <p style={{ lineHeight: 1.8, fontSize: '0.88rem' }}>React · FastAPI · MongoDB<br />Designed for privacy-first couples.</p>
        </div>

        <p style={{ marginTop: 28, fontSize: '0.72rem', opacity: 0.35 }}>© 2026 Relationship OS · Private by design</p>
      </div>
    </div>
  );
}

// ── DELETE SUB ────────────────────────────────────────────────
function DeleteSub({ onBack, onDeleted }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [err, setErr] = useState('');

  const deleteAccount = async () => {
    setErr('');
    setLoading(true);
    try {
      await fetch('/api/auth/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('ros_token')}` },
        body: JSON.stringify({ password })
      });
      localStorage.removeItem('ros_token');
      onDeleted();
    } catch {
      setErr('Incorrect password or error. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="page">
      <header className="header">
        <button className="btn btn-g" onClick={onBack} style={{ padding: '6px 10px' }}>← Back</button>
        <span className="header-title">Delete Account</span>
        <div style={{ width: 60 }} />
      </header>
      <div className="content center" style={{ maxWidth: 440 }}>
        <div style={{ fontSize: '3rem', marginBottom: 16 }}>⚠️</div>
        <h2 style={{ color: 'var(--danger)', marginBottom: 8 }}>Delete Account?</h2>
        <p style={{ marginBottom: 28, lineHeight: 1.8 }}>This will permanently delete your account, all messages, memories, notes and data. This action <strong style={{ color: 'var(--danger)' }}>cannot be undone</strong>.</p>

        <div className="card" style={{ marginBottom: 20, width: '100%', textAlign: 'left', borderColor: 'rgba(224,112,112,0.2)' }}>
          <p style={{ fontSize: '0.82rem', marginBottom: 8 }}>What will be deleted:</p>
          {['All messages and chat history', 'Memories and photos', 'Love notes and voice messages', 'Mood history', 'Bucket list', 'Partner connection'].map((item, i) => (
            <p key={i} style={{ fontSize: '0.82rem', marginBottom: 4, color: 'var(--danger)' }}>✗ {item}</p>
          ))}
        </div>

        {err && <div className="alert alert-e" style={{ width: '100%' }}>{err}</div>}

        {!confirmed ? (
          <button className="btn btn-d btn-full" onClick={() => setConfirmed(true)}>I understand, continue</button>
        ) : (
          <div className="card" style={{ width: '100%' }}>
            <div className="inp-wrap">
              <label>Enter your password to confirm</label>
              <input className="inp" type="password" placeholder="Your account password" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <button className="btn btn-d btn-full" onClick={deleteAccount} disabled={loading || !password}>
              {loading ? 'Deleting...' : 'Permanently Delete Account'}
            </button>
            <button className="btn btn-g btn-full" onClick={onBack} style={{ marginTop: 8 }}>Cancel</button>
          </div>
        )}
      </div>
    </div>
  );
}
