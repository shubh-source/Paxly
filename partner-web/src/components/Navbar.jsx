import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

const Navbar = () => {
  const navigate = useNavigate();
  const name = localStorage.getItem('userName');

  const role = localStorage.getItem('role');

  const userCategory = localStorage.getItem('businessCategory');
  const isTheatre = userCategory === 'theatre';
  const isFood = ['restaurant', 'cafe'].includes(userCategory);

  const partnerLinks = [
    { name: 'Dashboard', path: '/', icon: '📊' },
    isTheatre ? { name: 'My Theatres', path: '/theatres', icon: '🎬' } : null,
    isTheatre ? { name: 'Add Theatre', path: '/add-theatre', icon: '➕' } : null,
    isFood ? { name: 'My Table Slots', path: '/theatres', icon: '🍽️' } : null, // Reusing same listing page for now
    isFood ? { name: 'Add My Spot', path: '/add-theatre', icon: '➕' } : null,
  ].filter(Boolean);

  const adminLinks = [
    { name: 'Global Analytics', path: '/admin', icon: '📈' },
    { name: 'App Content (CMS)', path: '/admin/cms', icon: '🌐' },
    { name: 'Shop Inventory', path: '/admin/inventory', icon: '📦' },
    { name: 'Date Spots', path: '/admin/explore', icon: '📍' },
    { name: 'User Directory', path: '/admin/users', icon: '👤' },
    { name: 'Approve Theatres', path: '/admin/theatres', icon: '✅' },
    { name: 'Revenue & Payouts', path: '/admin/payouts', icon: '💰' },
    { name: 'Broadcast tool', path: '/admin/broadcast', icon: '📣' }
  ];

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <nav className="w-full md:w-64 bg-card-bg md:min-h-screen p-6 border-r border-white/5">
      <div className="flex items-center gap-3 mb-10">
        <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center text-xl font-bold">P</div>
        <span className="text-xl font-bold tracking-tight">Vlynxly <span className="text-primary">Ops</span></span>
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <p className="px-3 text-[10px] font-bold text-text-muted uppercase tracking-[0.15em] mb-3">Partner Tools</p>
          <div className="flex flex-col gap-1">
            {partnerLinks.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => 
                  `flex items-center gap-3 p-3 rounded-xl transition-all ${
                    isActive ? 'bg-primary/20 text-primary font-semibold' : 'text-text-muted hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <span>{item.icon}</span>
                <span>{item.name}</span>
              </NavLink>
            ))}
          </div>
        </div>

        {role === 'admin' && (
          <div>
            <p className="px-3 text-[10px] font-bold text-primary uppercase tracking-[0.15em] mb-3">Super Owner Panel</p>
            <div className="flex flex-col gap-1">
              {adminLinks.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => 
                    `flex items-center gap-3 p-3 rounded-xl transition-all ${
                      isActive ? 'bg-primary/20 text-primary font-semibold shadow-lg shadow-primary/5' : 'text-text-muted hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <span>{item.icon}</span>
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-auto pt-10 border-t border-white/5 flex flex-col gap-4">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-xs">{name?.charAt(0) || 'P'}</div>
          <div className="text-sm">
            <p className="font-semibold truncate w-32">{name || 'Partner'}</p>
            <p className="text-xs text-text-muted">{role === 'admin' ? 'Super Admin' : 'Theatre Owner'}</p>
          </div>
        </div>
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 p-3 rounded-xl text-red-400 hover:bg-red-400/10 transition-all text-sm font-medium"
        >
          <span>🚪</span>
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
