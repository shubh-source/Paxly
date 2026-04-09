import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../services/api';

const Signup = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'partner', business_category: 'theatre' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await authApi.signup(formData);
      navigate('/login', { state: { message: 'Registration successful! Please login.' } });
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 bg-[#0f0f13]">
      <div className="w-full max-w-md glass p-8 fade-in">
        <h1 className="text-3xl font-bold text-center mb-2">Join as Partner</h1>
        <p className="text-center text-muted mb-8">List your private theatre and grow your business</p>

        {error && <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-lg mb-6 text-sm">{error}</div>}

        <form onSubmit={handleSignup} className="space-y-6">
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { id: 'theatre', label: 'Theatre', icon: '🎬' },
              { id: 'restaurant', label: 'Restaurant', icon: '🍽️' },
              { id: 'cafe', label: 'Café', icon: '☕' }
            ].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFormData({...formData, business_category: cat.id})}
                className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${formData.business_category === cat.id ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(var(--primary-rgb),0.3)]' : 'bg-white/5 border-white/5 opacity-60 hover:opacity-100'}`}
              >
                <span className="text-2xl">{cat.icon}</span>
                <span className="text-[10px] font-bold uppercase">{cat.label}</span>
              </button>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Business/Owner Name</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="StarBox Cinemas" 
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Email Address</label>
            <input 
              type="email" 
              className="input-field" 
              placeholder="owner@theatre.com" 
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Create Password</label>
            <input 
              type="password" 
              className="input-field" 
              placeholder="••••••••" 
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              required
            />
          </div>

          <button type="submit" className="w-full btn-primary" disabled={loading}>
            {loading ? 'Creating Account...' : 'Register as Partner'}
          </button>
        </form>

        <p className="mt-8 text-center text-muted text-sm">
          Already have an account? <Link to="/login" className="text-primary hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;
