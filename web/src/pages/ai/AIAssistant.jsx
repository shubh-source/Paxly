import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { askAI } from '../../services/api';
import BottomNav from '../../components/layout/BottomNav';

const QUICK = ['How can we communicate better?','We had a small argument. Any advice?','How can I show appreciation today?','Fun date ideas at home?','How do we keep the spark alive?'];

export default function AIAssistant() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [msgs]);

  const send = async (text) => {
    if (!text.trim() || loading) return;
    const updated = [...msgs, { role:'user', content:text }];
    setMsgs(updated);
    setInput('');
    setLoading(true);
    try {
      const { reply } = await askAI(updated.map(m => ({ role:m.role, content:m.content })));
      setMsgs([...updated, { role:'assistant', content:reply }]);
    } catch {
      setMsgs([...updated, { role:'assistant', content:'Sorry, I could not respond. Try again.' }]);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', background:'var(--bg)' }}>
      <header className="header">
        <Link to="/dashboard" style={{ color:'var(--muted)' }}>←</Link>
        <div style={{ textAlign:'center' }}>
          <span className="header-title">AI Assistant</span>
          <div style={{ fontSize:'0.68rem', color:'var(--muted)' }}>Private & confidential</div>
        </div>
        <div style={{ width:24 }} />
      </header>

      <div style={{ flex:1, overflowY:'auto', padding:'14px 16px' }}>
        {msgs.length === 0 && (
          <>
            <Link to="/ai/lab" className="btn btn-p" style={{ marginBottom: 16, padding: '14px', borderRadius: 16, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <span style={{ fontSize: '1.4rem' }}>✨</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Start Relationship Workshop</div>
                <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>Deep analysis & conflict resolution</div>
              </div>
            </Link>

            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {QUICK.map(q => <button key={q} onClick={() => send(q)} className="btn btn-s" style={{ fontSize:'0.84rem', justifyContent:'flex-start' }}>{q}</button>)}
            </div>
          </>
        )}
        {msgs.map((m,i) => (
          <div key={i} style={{ marginBottom:14, display:'flex', flexDirection:'column', alignItems: m.role==='user'?'flex-end':'flex-start' }}>
            <div style={{ maxWidth:'80%', padding:'10px 14px', borderRadius:14, borderBottomRightRadius: m.role==='user'?4:14, borderBottomLeftRadius: m.role==='user'?14:4, background: m.role==='user'?'var(--accent)':'var(--s1)', color: m.role==='user'?'#0D0D0F':'var(--text)', border: m.role==='user'?'none':'1px solid var(--border)', fontSize:'0.92rem', lineHeight:1.65, whiteSpace:'pre-wrap' }}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && <div style={{ display:'flex', gap:5, padding:12 }}>{[0,1,2].map(i => <div key={i} style={{ width:7, height:7, borderRadius:'50%', background:'var(--muted)', animation:`pulse 1.2s ${i*0.2}s infinite` }} />)}</div>}
        <div ref={bottomRef} />
      </div>

      <div style={{ background:'var(--s1)', borderTop:'1px solid var(--border)', padding:'10px 14px', display:'flex', gap:8, alignItems:'flex-end' }}>
        <textarea className="inp" placeholder="Ask anything..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(input);}}} rows={1} style={{ flex:1, resize:'none', borderRadius:20, padding:'9px 14px', minHeight:40 }} />
        <button className="btn btn-p" style={{ padding:'9px 14px', borderRadius:20, flexShrink:0 }} onClick={() => send(input)} disabled={loading||!input.trim()}>→</button>
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:0.3}50%{opacity:1}}`}</style>
    </div>
  );
}
