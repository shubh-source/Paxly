import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import MyTheatres from './pages/MyTheatres';
import AddTheatre from './pages/AddTheatre';
import AdminDashboard from './pages/AdminDashboard';
import AdminUsers from './pages/AdminUsers';
import AdminTheatres from './pages/AdminTheatres';
import AdminInventory from './pages/AdminInventory';
import AdminExplore from './pages/AdminExplore';
import AdminCMS from './pages/AdminCMS';
import AdminBroadcast from './pages/AdminBroadcast';
import AdminPayouts from './pages/AdminPayouts';
import Profile from './pages/Profile';
import Navbar from './components/Navbar';
import './index.css';

function App() {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  const ProtectedRoute = ({ children }) => {
    if (!token || (role !== 'partner' && role !== 'admin')) {
      return <Navigate to="/login" replace />;
    }
    return children;
  };

  const AdminRoute = ({ children }) => {
    if (role !== 'admin') {
      return <Navigate to="/" replace />;
    }
    return children;
  };

  return (
    <Router>
      <div className="min-h-screen bg-[#0f0f13] text-white">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <div className="flex flex-col md:flex-row">
                  <Navbar />
                  <main className="flex-1 p-4 md:p-8">
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/theatres" element={<MyTheatres />} />
                      <Route path="/add-theatre" element={<AddTheatre />} />
                      <Route path="/profile" element={<Profile />} />
                      {role === 'admin' && (
                        <>
                          <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                          <Route path="/admin/payouts" element={<AdminRoute><AdminPayouts /></AdminRoute>} />
                          <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
                          <Route path="/admin/theatres" element={<AdminRoute><AdminTheatres /></AdminRoute>} />
                          <Route path="/admin/inventory" element={<AdminRoute><AdminInventory /></AdminRoute>} />
                          <Route path="/admin/explore" element={<AdminRoute><AdminExplore /></AdminRoute>} />
                          <Route path="/admin/cms" element={<AdminRoute><AdminCMS /></AdminRoute>} />
                          <Route path="/admin/broadcast" element={<AdminRoute><AdminBroadcast /></AdminRoute>} />
                        </>
                      )}
                    </Routes>
                  </main>
                </div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
