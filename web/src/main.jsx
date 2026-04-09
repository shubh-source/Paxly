import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppGuard from './components/security/AppGuard';
import './index.css';

import Welcome        from './pages/auth/Welcome';
import Signup         from './pages/auth/Signup';
import Login          from './pages/auth/Login';
import Connect        from './pages/auth/Connect';
import Dashboard      from './pages/Dashboard';
import Chat           from './pages/chat/Chat';
import CallScreen     from './pages/calls/CallScreen';
import MoodSync       from './pages/mood/MoodSync';
import MoodHistory    from './pages/mood/MoodHistory';
import MemoryVault    from './pages/memories/MemoryVault';
import AddMemory      from './pages/memories/AddMemory';
import Explore        from './pages/explore/Explore';
import PlaceDetail    from './pages/explore/PlaceDetail';
import AIAssistant    from './pages/ai/AIAssistant';
import AILab          from './pages/ai/AILab';
import VibeEditor     from './pages/website/VibeEditor';
import VibeViewer     from './pages/website/VibeViewer';
import Profile        from './pages/profile/Profile';
import Settings       from './pages/profile/Settings';
import VoiceNotes    from './pages/voice/VoiceNotes';
import LoveNotes      from './pages/notes/LoveNotes';
import AnniversaryTracker from './pages/dates/AnniversaryTracker';
import BucketList     from './pages/bucket/BucketList';
import LoveShop       from './pages/shop/LoveShop';
import Checkout       from './pages/shop/Checkout';
import OrderSuccess   from './pages/shop/OrderSuccess';

function Guard({ children, needsPartner = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page center"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/welcome" replace />;
  if (needsPartner && !user.couple_space_id) return <Navigate to="/connect" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page center"><div className="spinner" /></div>;
  if (user) return <Navigate to={user.couple_space_id ? '/dashboard' : '/connect'} replace />;
  return children;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppGuard>
          <Routes>
            <Route path="/"         element={<Navigate to="/welcome" replace />} />
          <Route path="/welcome"  element={<PublicRoute><Welcome /></PublicRoute>} />
          <Route path="/signup"   element={<PublicRoute><Signup /></PublicRoute>} />
          <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/connect"  element={<Guard><Connect /></Guard>} />
          <Route path="/invite/:code" element={<Guard><Connect /></Guard>} />

          <Route path="/dashboard"  element={<Guard needsPartner><Dashboard /></Guard>} />
          <Route path="/chat"       element={<Guard needsPartner><Chat /></Guard>} />
          <Route path="/call"       element={<Guard needsPartner><CallScreen /></Guard>} />
          <Route path="/mood"       element={<Guard needsPartner><MoodSync /></Guard>} />
          <Route path="/mood/history" element={<Guard needsPartner><MoodHistory /></Guard>} />
          <Route path="/memories"   element={<Guard needsPartner><MemoryVault /></Guard>} />
          <Route path="/memories/add" element={<Guard needsPartner><AddMemory /></Guard>} />
          <Route path="/explore"    element={<Guard needsPartner><Explore /></Guard>} />
          <Route path="/explore/:id" element={<Guard needsPartner><PlaceDetail /></Guard>} />
          <Route path="/ai"         element={<Guard needsPartner><AIAssistant /></Guard>} />
          <Route path="/ai/lab"     element={<Guard needsPartner><AILab /></Guard>} />
          <Route path="/profile"    element={<Guard needsPartner><Profile /></Guard>} />
          <Route path="/settings"   element={<Guard needsPartner><Settings /></Guard>} />

          {/* New features */}
          <Route path="/notes"      element={<Guard needsPartner><LoveNotes /></Guard>} />
          <Route path="/dates"      element={<Guard needsPartner><AnniversaryTracker /></Guard>} />
          <Route path="/bucket"     element={<Guard needsPartner><BucketList /></Guard>} />
          <Route path="/shop"       element={<Guard needsPartner><LoveShop /></Guard>} />
          <Route path="/shop/checkout" element={<Guard needsPartner><Checkout /></Guard>} />
          <Route path="/voice"         element={<Guard needsPartner><VoiceNotes /></Guard>} />
          <Route path="/shop/success"  element={<Guard needsPartner><OrderSuccess /></Guard>} />

          <Route path="/ai/lab"     element={<Guard needsPartner><AILab /></Guard>} />
          
          <Route path="/website/vibe" element={<Guard needsPartner><VibeEditor /></Guard>} />
          <Route path="/website/:id"   element={<Guard needsPartner><VibeViewer /></Guard>} />

            <Route path="*" element={<Navigate to="/welcome" replace />} />
          </Routes>
        </AppGuard>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
