import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { partnerApi } from '../services/api';

const MyTheatres = () => {
  const [theatres, setTheatres] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTheatres();
  }, []);

  const fetchTheatres = async () => {
    try {
      const res = await partnerApi.getMyTheatres();
      setTheatres(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in">
      <header className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Theatre Listings</h1>
          <p className="text-text-muted">Manage your theatre details and availability.</p>
        </div>
        <Link to="/add-theatre" className="btn-primary">Add New Theatre</Link>
      </header>

      {loading ? (
        <div className="flex justify-center p-20 text-text-muted">Loading your theatres...</div>
      ) : theatres.length === 0 ? (
        <div className="glass p-20 text-center">
          <div className="text-5xl mb-4">🎬</div>
          <h3 className="text-xl font-bold mb-2">No theatres listed yet</h3>
          <p className="text-text-muted mb-6">Start growing your business by adding your first theatre.</p>
          <Link to="/add-theatre" className="btn-primary">Get Started</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {theatres.map((theatre) => (
            <div key={theatre.id} className="glass p-6 flex gap-6">
              <div className="w-32 h-32 rounded-xl bg-white/5 flex items-center justify-center text-3xl shrink-0 overflow-hidden">
                {theatre.images?.[0] ? (
                  <img src={theatre.images[0]} alt={theatre.name} className="w-full h-full object-cover" />
                ) : '🎞️'}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-bold">{theatre.name}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-black ${
                    theatre.is_approved ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'
                  }`}>
                    {theatre.is_approved ? 'Active & Approved' : 'Pending Approval'}
                  </span>
                </div>
                <p className="text-sm text-text-muted mb-4 line-clamp-2">{theatre.description}</p>
                <div className="flex items-center gap-4 text-xs text-text-muted">
                  <span className="flex items-center gap-1">📍 {theatre.city}</span>
                  <span className="flex items-center gap-1">👥 {theatre.capacity} Guests</span>
                  <span className="flex items-center gap-1 text-accent font-bold">₹{theatre.price_per_hour}/hr</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyTheatres;
