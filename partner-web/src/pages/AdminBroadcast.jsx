import React, { useState } from 'react';
import { adminApi } from '../services/api';

const AdminBroadcast = () => {
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [target, setTarget] = useState('all');
    const [sending, setSending] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSend = async (e) => {
        e.preventDefault();
        setSending(true);
        try {
            await adminApi.sendBroadcast({ title, body, target });
            setSuccess(true);
            setTitle('');
            setBody('');
            setTimeout(() => setSuccess(false), 3000);
        } catch (err) {
            alert('Failed to send broadcast');
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="fade-in max-w-2xl mx-auto">
            <header className="mb-10 text-center">
                <h1 className="text-3xl font-bold">Broadcast Center</h1>
                <p className="text-text-muted">Communicate with all users or specific segments instantly.</p>
            </header>

            <div className="glass p-10 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -mr-16 -mt-16 blur-2xl" />
                
                <form onSubmit={handleSend} className="space-y-6 relative z-10">
                    <div>
                        <label className="block text-xs text-text-muted uppercase font-bold mb-3 tracking-widest">Target Audience</label>
                        <div className="flex gap-4">
                            {['all', 'premium', 'partners'].map(t => (
                                <button 
                                    key={t}
                                    type="button"
                                    onClick={() => setTarget(t)}
                                    className={`flex-1 py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${target === t ? 'bg-primary/20 border-primary text-primary' : 'bg-white/5 border-white/5 text-text-muted hover:bg-white/10'}`}
                                >
                                    {t.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs text-text-muted uppercase font-bold mb-3 tracking-widest">Notification Title</label>
                        <input 
                            className="inp w-full py-4 px-6 text-lg" 
                            placeholder="e.g. Weekly Update! 🚀" 
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-xs text-text-muted uppercase font-bold mb-3 tracking-widest">Message Body</label>
                        <textarea 
                            className="inp w-full h-40 py-4 px-6 leading-relaxed" 
                            placeholder="Write your message here... Supports emojis! ✨" 
                            value={body}
                            onChange={e => setBody(e.target.value)}
                            required
                        />
                    </div>

                    <div className="pt-4">
                        <button 
                            type="submit" 
                            disabled={sending || !title || !body}
                            className={`btn btn-p w-full py-5 text-lg font-bold shadow-2xl shadow-primary/20 transition-all ${sending ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02]'}`}
                        >
                            {sending ? 'Sending Dispatch...' : '🚀 Blast Announcement'}
                        </button>
                    </div>
                </form>

                {success && (
                    <div className="mt-6 p-4 bg-green-500/20 border border-green-500/30 text-green-500 rounded-xl text-center animate-bounce">
                        ✅ Broadcast sent successfully!
                    </div>
                )}
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4">
                <div className="glass p-6">
                    <p className="text-xs text-text-muted uppercase font-bold mb-2">History</p>
                    <p className="text-sm">Last sent: 2 days ago</p>
                </div>
                <div className="glass p-6">
                    <p className="text-xs text-text-muted uppercase font-bold mb-2">Queue</p>
                    <p className="text-sm">Currently empty</p>
                </div>
            </div>
        </div>
    );
};

export default AdminBroadcast;
