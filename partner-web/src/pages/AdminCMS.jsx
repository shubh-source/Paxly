import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/api';

const AdminCMS = () => {
    const [config, setConfig] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => { fetchConfig(); }, []);

    const fetchConfig = async () => {
        try {
            const res = await adminApi.getConfig();
            setConfig(res.data);
        } catch (err) { console.error(err); } finally { setLoading(false); }
    };

    const handleUpdate = async (key, val) => {
        setSaving(true);
        try {
            await adminApi.updateConfig(key, val);
            setConfig(prev => ({ ...prev, [key]: val }));
        } catch (err) { alert('Failed to update'); } finally { setSaving(false); }
    };

    if (loading) return <div className="p-10">Loading configuration...</div>;

    const sections = [
        { title: 'App Branding', key: 'app_name', label: 'App Name', placeholder: 'Vlynxly' },
        { title: 'Branding', key: 'app_slogan', label: 'App Slogan', placeholder: 'Private Spaces for Private People' },
        { title: 'Support', key: 'support_email', label: 'Support Email', placeholder: 'support@vlynxly.app' },
        { title: 'Legal', key: 'terms_policy', label: 'Terms of Service', type: 'textarea' },
        { title: 'Legal', key: 'privacy_policy', label: 'Privacy Policy', type: 'textarea' },
    ];

    return (
        <div className="fade-in">
            <header className="mb-10">
                <h1 className="text-3xl font-bold">App Content (CMS)</h1>
                <p className="text-text-muted">Manage the app's identity, branding, and policies from one place.</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {['App Branding', 'Support', 'Legal'].map(section => (
                    <div key={section} className="glass p-8">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                           <span className="w-2 h-2 rounded-full bg-primary" /> {section}
                        </h2>
                        <div className="space-y-6">
                            {sections.filter(s => s.title === section).map(s => (
                                <div key={s.key}>
                                    <label className="block text-xs text-text-muted uppercase font-bold mb-2 tracking-widest">{s.label}</label>
                                    {s.type === 'textarea' ? (
                                        <textarea 
                                            className="inp w-full h-48" 
                                            placeholder={s.placeholder}
                                            defaultValue={config[s.key] || ''}
                                            onBlur={(e) => handleUpdate(s.key, e.target.value)}
                                        />
                                    ) : (
                                        <input 
                                            className="inp w-full" 
                                            placeholder={s.placeholder}
                                            defaultValue={config[s.key] || ''}
                                            onBlur={(e) => handleUpdate(s.key, e.target.value)}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
                
                <div className="glass p-8">
                    <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-red-400" /> Maintenance & Safety
                    </h2>
                    <div className="p-6 bg-red-400/10 border border-red-400/20 rounded-2xl mb-6">
                        <p className="text-sm font-semibold text-red-400 mb-2">Maintenance Mode</p>
                        <p className="text-xs text-text-muted mb-4">When enabled, users will see a "Service Under Maintenance" screen and will not be able to use the app.</p>
                        <button className="btn btn-g text-red-400 border-red-400/20">Enable Maintenance</button>
                    </div>
                    <div className="p-6 bg-primary/10 border border-primary/20 rounded-2xl">
                        <p className="text-sm font-semibold text-primary mb-2">App Versioning</p>
                        <p className="text-xs text-text-muted mb-4">Current build: v1.0.4. Force update required for clients below v1.0.0.</p>
                        <button className="btn btn-p">Set Force Update</button>
                    </div>
                </div>
            </div>
            {saving && <div className="fixed bottom-10 right-10 bg-primary text-black px-6 py-3 rounded-full font-bold shadow-2xl animate-bounce">Saving Changes...</div>}
        </div>
    );
};

export default AdminCMS;
