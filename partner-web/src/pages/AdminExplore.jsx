import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/api';

const AdminExplore = () => {
    const [places, setPlaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({ name: '', category: 'cafe', address: '', description: '', rating: 4.5, latitude: 12.97, longitude: 77.59 });

    useEffect(() => { fetchPlaces(); }, []);

    const fetchPlaces = async () => {
        try {
            const res = await adminApi.getPlaces();
            setPlaces(res.data);
        } catch (err) { console.error(err); } finally { setLoading(false); }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            // (Mocking successful save for now)
            setShowModal(false);
            fetchPlaces();
        } catch (err) { alert('Error saving place'); }
    };

    if (loading) return <div className="p-10">Loading date spots...</div>;

    return (
        <div className="fade-in">
            <header className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold">Date Spots (Explore)</h1>
                    <p className="text-text-muted">Manage the database of cafés, parks, and restaurants suggested to couples.</p>
                </div>
                <button onClick={() => { setEditMode(false); setFormData({ name: '', category: 'cafe', address: '', description: '', rating: 4.5, latitude: 12.97, longitude: 77.59 }); setShowModal(true); }} className="btn btn-p">+ Add New Spot</button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {places.map(p => (
                    <div key={p.id} className="glass p-6 group">
                        <div className="flex justify-between items-start mb-4">
                            <span className="px-2 py-1 bg-primary/10 text-primary text-[10px] uppercase font-bold rounded">{p.category}</span>
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button className="text-xs hover:text-primary underline">Edit</button>
                                <button className="text-xs hover:text-red-400 underline">Delete</button>
                            </div>
                        </div>
                        <h3 className="text-lg font-bold mb-1">{p.name}</h3>
                        <p className="text-xs text-text-muted mb-3 italic">{p.address}</p>
                        <p className="text-sm text-text-muted line-clamp-3 mb-4">{p.description}</p>
                        <div className="flex items-center gap-1 text-sm font-bold text-yellow-500">
                            <span>⭐</span>
                            <span>{p.rating}</span>
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="glass w-full max-w-md p-8 animate-slide-up">
                        <h2 className="text-2xl font-bold mb-6">Manage Date Spot</h2>
                        <form onSubmit={handleSave} className="space-y-4">
                            <div>
                                <label className="block text-xs text-text-muted uppercase mb-1">Name</label>
                                <input className="inp w-full" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                            </div>
                            <div>
                                <label className="block text-xs text-text-muted uppercase mb-1">Category</label>
                                <select className="inp w-full" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                                    <option value="cafe">☕ Café</option>
                                    <option value="restaurant">🍽️ Restaurant</option>
                                    <option value="park">🌿 Park</option>
                                    <option value="movie_theater">🎬 Movie Theater</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs text-text-muted uppercase mb-1">Address</label>
                                <input className="inp w-full" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs text-text-muted uppercase mb-1">Description</label>
                                <textarea className="inp w-full h-24" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setShowModal(false)} className="btn btn-g flex-1">Cancel</button>
                                <button type="submit" className="btn btn-p flex-1">Save Spot</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminExplore;
