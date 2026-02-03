import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/layout/Header';
import MusicPlayer from './components/layout/MusicPlayer';
import Home from './pages/Home';
import { useAuth } from './hooks/useAuth';
import Profile from './pages/Profile';
import Music from './pages/Music';

function App() {
  const { initializeAuth } = useAuth();

  useEffect(() => {
    initializeAuth();
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-legion-dark text-white font-sans selection:bg-legion-accent selection:text-white">
        <Header />
        
        <main className="pt-24 px-6 max-w-7xl mx-auto">
           <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/music" element={<Music />} />
           </Routes>
        </main>
        <MusicPlayer />
      </div>
    </BrowserRouter>
  );
}

export default App;