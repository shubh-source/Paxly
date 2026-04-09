import React, { useEffect, useState } from 'react';
import { partnerApi } from '../services/api';

const Dashboard = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ pending: 0, confirmed: 0, total: 0 });

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const res = await partnerApi.getMyBookings();
      setBookings(res.data);
      
      const p = res.data.filter(b => b.status === 'pending').length;
      const c = res.data.filter(b => b.status === 'confirmed').length;
      setStats({ pending: p, confirmed: c, total: res.data.length });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await partnerApi.updateBookingStatus(id, status);
      fetchBookings();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  return (
    <div className="fade-in">
      <header className="mb-10">
        <h1 className="text-3xl font-bold mb-2">Partner Dashboard</h1>
        <p className="text-text-muted">Welcome back! Here's what's happening today.</p>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="glass p-6">
          <p className="text-text-muted text-sm font-medium mb-1">New Requests</p>
          <p className="text-3xl font-bold text-primary">{stats.pending}</p>
        </div>
        <div className="glass p-6">
          <p className="text-text-muted text-sm font-medium mb-1">Confirmed</p>
          <p className="text-3xl font-bold text-accent">{stats.confirmed}</p>
        </div>
        <div className="glass p-6">
          <p className="text-text-muted text-sm font-medium mb-1">Total Bookings</p>
          <p className="text-3xl font-bold">{stats.total}</p>
        </div>
      </div>

      <div className="glass overflow-hidden">
        <div className="p-6 border-b border-white/5 flex justify-between items-center">
          <h2 className="text-xl font-bold">Recent Booking Requests</h2>
          <button onClick={fetchBookings} className="text-primary text-sm font-medium hover:underline">Refresh</button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-white/5 text-text-muted text-xs uppercase letter-spacing-wide">
              <tr>
                <th className="px-6 py-4">Theatre</th>
                <th className="px-6 py-4">Date & Slot</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan="5" className="px-6 py-10 text-center text-text-muted">Loading requests...</td></tr>
              ) : bookings.length === 0 ? (
                <tr><td colSpan="5" className="px-6 py-10 text-center text-text-muted">No bookings found.</td></tr>
              ) : (
                bookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 font-medium">{booking.theatre_name}</td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <p>{booking.date}</p>
                        <p className="text-text-muted text-xs">{booking.slot}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">{booking.user_name}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-[10px] uppercase font-bold ${
                        booking.status === 'confirmed' ? 'bg-green-500/10 text-green-500' :
                        booking.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500' :
                        'bg-red-500/10 text-red-500'
                      }`}>
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {booking.status === 'pending' && (
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleStatus(booking.booking_id, 'confirmed')}
                            className="bg-accent text-bg-dark text-xs px-3 py-1.5 rounded-lg font-bold hover:opacity-90 transition-opacity"
                          >
                            Confirm
                          </button>
                          <button 
                            onClick={() => handleStatus(booking.booking_id, 'declined')}
                            className="bg-red-500/10 text-red-500 text-xs px-3 py-1.5 rounded-lg font-bold hover:bg-red-500/20 transition-all border border-red-500/20"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
