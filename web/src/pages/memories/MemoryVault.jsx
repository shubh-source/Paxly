import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getMemories, deleteMemory } from '../../services/api';
import { format, parseISO } from 'date-fns';
import BottomNav from '../../components/layout/BottomNav';

export function MemoryVault() {
  const [memories, setMemories] = useState([]);

  useEffect(() => { getMemories().then(setMemories); }, []);

  const del = async (id) => {
    if (!confirm('Delete this memory?')) return;
    await deleteMemory(id);
    setMemories(m => m.filter(x => x.id !== id));
  };

  return (
    <div className="page" style={{ paddingBottom:80 }}>
      <header className="header">
        <Link to="/dashboard" style={{ color:'var(--muted)' }}>←</Link>
        <span className="header-title">Memory Vault</span>
        <Link to="/memories/add" className="btn btn-p" style={{ padding:'5px 12px', fontSize:'0.82rem' }}>+ Add</Link>
      </header>
      <div className="content">
        {memories.length === 0 ? (
          <div style={{ textAlign:'center', marginTop:80 }}>
            <div style={{ fontSize:'3rem', marginBottom:14 }}>📸</div>
            <h3 style={{ marginBottom:8 }}>Your first memory awaits</h3>
            <p>Save moments — trips, firsts, everyday magic.</p>
            <Link to="/memories/add" className="btn btn-p" style={{ marginTop:22 }}>Add First Memory</Link>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {memories.map(m => (
              <div key={m.id} className="card" style={{ overflow:'hidden', padding:0 }}>
                <div style={{ position: 'relative' }}>
                  {m.image_url && (
                    <img 
                      src={m.image_url} 
                      alt={m.title} 
                      style={{ width:'100%', height:200, objectFit:'cover' }} 
                      onContextMenu={e => !m.allow_download && e.preventDefault()}
                    />
                  )}
                  {!m.allow_download && (
                    <div style={{ position: 'absolute', inset: 0, cursor: 'not-allowed' }} title="Saving media is disabled by partner" />
                  )}
                </div>
                <div style={{ padding:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                    <div>
                      <h3 style={{ fontSize:'1rem', marginBottom:3 }}>{m.title}</h3>
                      <span style={{ fontSize:'0.75rem', color:'var(--accent)' }}>{m.date ? format(parseISO(m.date),'MMMM d, yyyy') : ''}</span>
                    </div>
                    <button onClick={() => del(m.id)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--muted)', fontSize:'1.1rem', padding:4 }}>×</button>
                  </div>
                  {m.description && <p style={{ marginTop:9, fontSize:'0.86rem', lineHeight:1.6 }}>{m.description}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}

export default MemoryVault;
