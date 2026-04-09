import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/api';

const AdminInventory = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [formData, setFormData] = useState({ name: '', description: '', price: '', category: 'gift', emoji: '🎁', stock: 100 });

    useEffect(() => { fetchProducts(); }, []);

    const fetchProducts = async () => {
        try {
            const res = await adminApi.getProducts();
            setProducts(res.data);
        } catch (err) { console.error(err); } finally { setLoading(false); }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            if (editMode) {
                // await adminApi.updateProduct(selectedProduct.id, formData);
            } else {
                // await adminApi.addProduct(formData);
            }
            fetchProducts();
            setShowModal(false);
        } catch (err) { alert('Error saving product'); }
    };

    if (loading) return <div className="p-10">Loading inventory...</div>;

    return (
        <div className="fade-in">
            <header className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold">Shop Inventory</h1>
                    <p className="text-text-muted">Manage products, pricing, and stock levels.</p>
                </div>
                <button onClick={() => { setEditMode(false); setFormData({ name: '', description: '', price: '', category: 'gift', emoji: '🎁', stock: 100 }); setShowModal(true); }} className="btn btn-p">+ Add Product</button>
            </header>

            <div className="glass overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-white/5 text-xs uppercase text-text-muted">
                        <tr>
                            <th className="p-4">Product</th>
                            <th className="p-4">Category</th>
                            <th className="p-4">Price</th>
                            <th className="p-4">Stock</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {products.map(p => (
                            <tr key={p.id} className="hover:bg-white/5 transition-colors">
                                <td className="p-4">
                                    <div className="flex items-center gap-3">
                                        <span className="text-2xl">{p.emoji}</span>
                                        <div>
                                            <p className="font-semibold">{p.name}</p>
                                            <p className="text-xs text-text-muted truncate w-40">{p.description}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="p-4 text-sm"><span className="px-2 py-1 bg-white/10 rounded">{p.category}</span></td>
                                <td className="p-4 font-mono">₹{p.price}</td>
                                <td className="p-4">{p.stock}</td>
                                <td className="p-4">
                                    <span className={`w-2 h-2 rounded-full inline-block mr-2 ${p.active ? 'bg-green-500' : 'bg-red-500'}`} />
                                    {p.active ? 'Active' : 'Inactive'}
                                </td>
                                <td className="p-4 text-right">
                                    <button className="text-primary text-sm hover:underline mr-4">Edit</button>
                                    <button className="text-red-400 text-sm hover:underline">Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="glass w-full max-w-md p-8 animate-slide-up">
                        <h2 className="text-2xl font-bold mb-6">{editMode ? 'Edit Product' : 'Add New Product'}</h2>
                        <form onSubmit={handleSave} className="space-y-4">
                            <div>
                                <label className="block text-xs text-text-muted uppercase mb-1">Name</label>
                                <input className="inp w-full" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs text-text-muted uppercase mb-1">Price (₹)</label>
                                    <input type="number" className="inp w-full" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} required />
                                </div>
                                <div>
                                    <label className="block text-xs text-text-muted uppercase mb-1">Stock</label>
                                    <input type="number" className="inp w-full" value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs text-text-muted uppercase mb-1">Description</label>
                                <textarea className="inp w-full h-24" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setShowModal(false)} className="btn btn-g flex-1">Cancel</button>
                                <button type="submit" className="btn btn-p flex-1">Save Product</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminInventory;
