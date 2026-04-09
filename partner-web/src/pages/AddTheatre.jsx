import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { partnerApi } from '../services/api';

const AddTheatre = () => {
  const [formData, setFormData] = useState({
    name: '',
    city: '',
    address: '',
    latitude: 12.9716, // Default for BLR, update as needed
    longitude: 77.5946,
    description: '',
    capacity: 2,
    price_per_hour: 500,
    amenities: [],
    slots: ["10:00 AM", "1:00 PM", "4:00 PM", "7:00 PM", "10:00 PM"],
    contact_phone: '',
    contact_email: '',
    contact_whatsapp: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [currentAmenity, setCurrentAmenity] = useState('');
  const navigate = useNavigate();

  const handleAddAmenity = () => {
    if (currentAmenity && !formData.amenities.includes(currentAmenity)) {
      setFormData({ ...formData, amenities: [...formData.amenities, currentAmenity] });
      setCurrentAmenity('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await partnerApi.addTheatre(formData);
      navigate('/theatres');
    } catch (err) {
      alert('Failed to add theatre. Check all fields.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in max-w-4xl">
      <header className="mb-10">
        <h1 className="text-3xl font-bold mb-2">List New Theatre</h1>
        <p className="text-text-muted">Fill in the details to register your theatre for approval.</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-8 pb-20">
        <div className="glass p-8 space-y-6">
          <h2 className="text-xl font-bold border-b border-white/5 pb-4">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Theatre Name</label>
              <input 
                type="text" required className="input-field" placeholder="Grand Cineworld"
                value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">City</label>
              <input 
                type="text" required className="input-field" placeholder="Bangalore"
                value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Full Address</label>
            <textarea 
              required className="input-field min-h-[100px]" placeholder="123, Luxury Lane, Indiranagar..."
              value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <textarea 
              required className="input-field min-h-[120px]" placeholder="Describe the vibe, screen quality, and luxury features..."
              value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>
        </div>

        <div className="glass p-8 space-y-6">
          <h2 className="text-xl font-bold border-b border-white/5 pb-4">Capacity & Pricing</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Max Guest Capacity</label>
              <input 
                type="number" required className="input-field"
                value={formData.capacity} onChange={(e) => setFormData({...formData, capacity: parseInt(e.target.value)})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Price Per Hour (₹)</label>
              <input 
                type="number" required className="input-field"
                value={formData.price_per_hour} onChange={(e) => setFormData({...formData, price_per_hour: parseFloat(e.target.value)})}
              />
            </div>
          </div>
        </div>

        <div className="glass p-8 space-y-6">
          <h2 className="text-xl font-bold border-b border-white/5 pb-4">Amenities & Slots</h2>
          <div>
            <label className="block text-sm font-medium mb-2">Add Amenity</label>
            <div className="flex gap-2">
              <input 
                type="text" className="input-field" placeholder="e.g., 4K Projector, AC, etc."
                value={currentAmenity} onChange={(e) => setCurrentAmenity(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddAmenity())}
              />
              <button type="button" onClick={handleAddAmenity} className="btn-primary whitespace-nowrap px-4">Add Item</button>
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              {formData.amenities.map(a => (
                <span key={a} className="bg-primary/20 text-primary px-3 py-1 rounded-full text-xs font-bold border border-primary/20 flex items-center gap-2">
                  {a}
                  <button type="button" onClick={() => setFormData({...formData, amenities: formData.amenities.filter(x => x !== a)})} className="hover:text-white">✕</button>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="glass p-8 space-y-6">
          <h2 className="text-xl font-bold border-b border-white/5 pb-4">Contact Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Contact Phone</label>
              <input 
                type="tel" required className="input-field"
                value={formData.contact_phone} onChange={(e) => setFormData({...formData, contact_phone: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">WhatsApp Number</label>
              <input 
                type="tel" required className="input-field"
                value={formData.contact_whatsapp} onChange={(e) => setFormData({...formData, contact_whatsapp: e.target.value})}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Booking Email</label>
            <input 
              type="email" required className="input-field"
              value={formData.contact_email} onChange={(e) => setFormData({...formData, contact_email: e.target.value})}
            />
          </div>
        </div>

        <div className="flex justify-end gap-4">
          <button type="button" onClick={() => navigate(-1)} className="px-8 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-all">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary min-w-[200px]">
            {loading ? 'Submitting...' : 'Register Theatre'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddTheatre;
