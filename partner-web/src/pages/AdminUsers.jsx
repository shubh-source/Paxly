import React, { useEffect, useState } from 'react';
import { adminApi } from '../services/api';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await adminApi.getUsers();
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in">
      <header className="mb-10 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold mb-2">User Directory</h1>
          <p className="text-text-muted">Manage roles, premium memberships, and promotional vouchers.</p>
        </div>
        <button 
          onClick={async () => {
            const res = await adminApi.generatePromo(100, 1);
            alert(`New 100% Free Promo Code Generated: ${res.data.codes[0]}`);
          }}
          className="btn btn-p"
        >
          🎁 Generate Free Promo Code
        </button>
      </header>

      <div className="glass overflow-hidden">
        <div className="p-6 border-b border-white/5 flex justify-between items-center">
          <h2 className="text-xl font-bold">Registered Users ({users.length})</h2>
          <button onClick={fetchUsers} className="text-primary text-sm font-medium hover:underline">Refresh List</button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-white/5 text-text-muted text-xs uppercase letter-spacing-wide">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Join Date</th>
                <th className="px-6 py-4">Premium Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan="6" className="px-6 py-10 text-center text-text-muted">Fetching users...</td></tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-white/5 transition-colors text-sm">
                    <td className="px-6 py-4 font-medium">{user.name}</td>
                    <td className="px-6 py-4 text-text-muted">{user.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-[10px] uppercase font-bold ${
                        user.role === 'admin' ? 'bg-purple-500/10 text-purple-500' :
                        user.role === 'partner' ? 'bg-accent/10 text-accent' :
                        'bg-white/10 text-text-muted'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs">{new Date(user.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <span className={`flex items-center gap-2 font-bold ${user.is_premium ? 'text-yellow-500' : 'text-text-muted'}`}>
                        {user.is_premium ? '⭐ Premium' : 'Free Tier'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={async () => {
                          await adminApi.togglePremium(user.id, !user.is_premium);
                          fetchUsers();
                        }}
                        className={`text-[10px] uppercase font-bold px-3 py-1 rounded-lg border transition-all ${user.is_premium ? 'text-red-400 border-red-400/20 hover:bg-red-400/10' : 'text-primary border-primary/20 hover:bg-primary/20'}`}
                      >
                        {user.is_premium ? 'Revoke Premium' : 'Gift Premium'}
                      </button>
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

export default AdminUsers;
