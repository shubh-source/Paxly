import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { wsService } from '../../services/websocket';
import { getMessages, uploadMedia, getSpace } from '../../services/api';
import { format } from 'date-fns';

const EMOJIS = ['❤️','😂','😮','😢','🔥','👏'];

export default function Chat() {
  const { user } = useAuth();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [partner, setPartner] = useState(null);
  const [typing, setTyping] = useState(false);
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [reactTo, setReactTo] = useState(null);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const typingTimer = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    getSpace().then(d => setPartner(d.partner));
    getMessages().then(setMsgs);

    const offs = [
      wsService.on('chat_message', msg => setMsgs(prev => [...prev, msg])),
      wsService.on('typing', d => { if (d.user_id !== user?.id) setTyping(d.is_typing); }),
      wsService.on('presence', d => { if (d.user_id !== user?.id) setPartnerOnline(d.online); }),
      wsService.on('reaction', d => setMsgs(prev => prev.map(m => m.id === d.message_id ? { ...m, reactions: { ...m.reactions, [d.user_id]: d.emoji } } : m))),
    ];
    return () => offs.forEach(off => off());
  }, [user?.id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [msgs]);

  const handleType = e => {
    setText(e.target.value);
    wsService.sendTyping(true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => wsService.sendTyping(false), 1500);
  };

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    wsService.sendMessage(text.trim());
    setText('');
    setSending(false);
  };

  const sendFile = async e => {
    const file = e.target.files[0];
    if (!file) return;
    setSending(true);
    try {
      const { media_url } = await uploadMedia(file);
      const type = file.type.startsWith('image') ? 'image' : 'voice';
      wsService.sendMessage('', type, media_url);
    } finally { setSending(false); e.target.value = ''; }
  };

  const isMe = m => m.sender_id === user?.id;
  const ts = m => m.timestamp ? format(new Date(m.timestamp), 'h:mm a') : '';

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', background:'var(--bg)' }}>
      {/* Header */}
      <header className="header">
        <Link to="/dashboard" style={{ color:'var(--muted)' }}>←</Link>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div className="avatar" style={{ width:32, height:32, fontSize:'0.78rem' }}>{partner?.name?.[0]?.toUpperCase()}</div>
          <div>
            <div style={{ fontWeight:500 }}>{partner?.name || 'Partner'}</div>
            <div style={{ fontSize:'0.7rem', color: partnerOnline ? 'var(--success)' : 'var(--muted)' }}>{partnerOnline ? '● Online' : '○ Offline'}</div>
          </div>
        </div>
        <Link to="/call" style={{ fontSize:'1.2rem', color:'var(--muted)' }}>📹</Link>
      </header>

      {/* Messages */}
      <div style={{ flex:1, overflowY:'auto', padding:'12px 16px', paddingBottom:80 }}>
        {msgs.length === 0 && (
          <div style={{ textAlign:'center', marginTop:60, color:'var(--muted)' }}>
            <div style={{ fontSize:'2.5rem', marginBottom:10 }}>💬</div>
            <p>Your private space. Send the first message.</p>
          </div>
        )}
        {msgs.map(msg => (
          <div key={msg.id} style={{ marginBottom:10, display:'flex', flexDirection:'column', alignItems: isMe(msg) ? 'flex-end' : 'flex-start' }}>
            <div
              onClick={() => setReactTo(reactTo === msg.id ? null : msg.id)}
              style={{ maxWidth:'72%', padding:'9px 13px', borderRadius:14, cursor:'pointer', borderBottomRightRadius: isMe(msg)?4:14, borderBottomLeftRadius: isMe(msg)?14:4, background: isMe(msg)?'var(--accent)':'var(--s1)', color: isMe(msg)?'#0D0D0F':'var(--text)', border: isMe(msg)?'none':'1px solid var(--border)' }}
            >
              {msg.message_type === 'image' ? <img src={msg.media_url} alt="img" style={{ maxWidth:220, borderRadius:8, display:'block' }} />
              : <span style={{ fontSize:'0.93rem', whiteSpace:'pre-wrap' }}>{msg.text}</span>}
              {Object.keys(msg.reactions||{}).length > 0 && (
                <div style={{ display:'flex', gap:3, marginTop:5, flexWrap:'wrap' }}>
                  {Object.values(msg.reactions).map((e,i) => <span key={i} style={{ fontSize:'0.82rem' }}>{e}</span>)}
                </div>
              )}
            </div>
            {reactTo === msg.id && (
              <div style={{ display:'flex', gap:6, padding:'7px 12px', background:'var(--s1)', borderRadius:99, border:'1px solid var(--border)', marginTop:4 }}>
                {EMOJIS.map(e => <button key={e} onClick={() => { wsService.sendReaction(msg.id, e); setReactTo(null); }} style={{ background:'none', border:'none', cursor:'pointer', fontSize:'1.05rem' }}>{e}</button>)}
              </div>
            )}
            <span style={{ fontSize:'0.67rem', color:'var(--muted)', marginTop:2 }}>{ts(msg)}</span>
          </div>
        ))}
        {typing && (
          <div style={{ display:'flex', gap:4, padding:'10px 14px', width:60 }}>
            {[0,1,2].map(i => <div key={i} style={{ width:7, height:7, borderRadius:'50%', background:'var(--muted)', animation:`pulse 1.2s ${i*0.2}s infinite` }} />)}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ position:'fixed', bottom:0, left:0, right:0, background:'var(--s1)', borderTop:'1px solid var(--border)', padding:'10px 14px', display:'flex', gap:8, alignItems:'flex-end' }}>
        <input type="file" ref={fileRef} accept="image/*,audio/*" onChange={sendFile} style={{ display:'none' }} />
        <button className="btn btn-g" style={{ padding:8, flexShrink:0 }} onClick={() => fileRef.current?.click()}>📷</button>
        <textarea className="inp" value={text} onChange={handleType} onKeyDown={e => { if (e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); send(); }}} placeholder="Message..." rows={1} style={{ flex:1, resize:'none', borderRadius:20, padding:'9px 14px', minHeight:40 }} />
        <button className="btn btn-p" style={{ padding:'9px 14px', borderRadius:20, flexShrink:0 }} onClick={send} disabled={sending||!text.trim()}>→</button>
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:0.3}50%{opacity:1}}`}</style>
    </div>
  );
}
