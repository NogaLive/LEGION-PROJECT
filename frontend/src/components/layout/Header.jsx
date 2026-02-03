import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import AuthModal from '../auth/AuthModal';
import UploadModal from '../media/UploadModal';
import SearchModal from './SearchModal'; // Asegúrate de haber creado este archivo
import Button from '../ui/Button';
import { LogOut, Settings, PlusSquare, User as UserIcon, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Header = () => {
  const { user, signOut } = useAuth();
  
  // Estados de Modales y Menús
  const [isAuthOpen, setAuthOpen] = useState(false);
  const [isUploadOpen, setUploadOpen] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false); // Estado para el buscador
  const [isMenuOpen, setMenuOpen] = useState(false);

  // Escuchar atajo de teclado Ctrl+K para abrir buscador
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <header className="fixed top-0 left-0 w-full h-16 bg-legion-dark/80 backdrop-blur-md border-b border-white/5 z-40 flex items-center justify-between px-6">
        
        {/* LOGO */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-8 h-8 bg-gradient-to-tr from-legion-secondary to-legion-accent rounded-lg shadow-lg shadow-legion-accent/20 group-hover:shadow-legion-accent/40 transition-all"></div>
          <span className="font-heading font-bold text-xl tracking-tighter text-white">LEGION</span>
        </Link>

        {/* NAVEGACIÓN (Desktop) */}
        <nav className="hidden md:flex items-center gap-8">
          <Link to="/" className="text-sm font-medium text-gray-400 hover:text-white transition-colors relative group">
            Feed
            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-legion-accent transition-all group-hover:w-full"></span>
          </Link>
          <Link to="/music" className="text-sm font-medium text-gray-400 hover:text-white transition-colors relative group">
            Música
            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-legion-accent transition-all group-hover:w-full"></span>
          </Link>
          <Link to="/communities" className="text-sm font-medium text-gray-400 hover:text-white transition-colors relative group">
            Comunidades
            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-legion-accent transition-all group-hover:w-full"></span>
          </Link>
        </nav>

        {/* BARRA DE BÚSQUEDA (Botón Trigger) */}
        <div className="hidden md:block flex-1 max-w-md mx-6">
            <button 
                onClick={() => setSearchOpen(true)}
                className="w-full bg-black/20 border border-white/10 rounded-full py-2 px-4 flex items-center text-gray-500 hover:bg-black/40 hover:border-white/20 transition-all text-sm group"
            >
                <Search size={16} className="mr-3 group-hover:text-legion-accent transition-colors" />
                <span>Buscar en Legion...</span>
                <span className="ml-auto text-xs bg-white/5 px-2 py-0.5 rounded border border-white/5 text-gray-600 group-hover:text-gray-400">Ctrl+K</span>
            </button>
        </div>

        {/* ACCIONES DE USUARIO */}
        <div className="flex items-center gap-4">
          {!user ? (
            <Button variant="primary" onClick={() => setAuthOpen(true)} className="!py-1.5 !px-5 text-sm">
              Acceder
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              
              {/* BOTÓN NUEVO POST */}
              <button 
                onClick={() => setUploadOpen(true)}
                className="p-2 text-gray-400 hover:text-legion-accent hover:bg-white/5 rounded-full transition-all"
                title="Nueva Publicación"
              >
                <PlusSquare size={24} />
              </button>

              {/* MENU USUARIO */}
              <div className="relative">
                <button 
                  onClick={() => setMenuOpen(!isMenuOpen)}
                  className="flex items-center gap-3 hover:bg-white/5 p-1 pr-3 rounded-full transition-all border border-transparent hover:border-white/10"
                >
                  <div className="w-8 h-8 rounded-full bg-gray-800 overflow-hidden border border-gray-700">
                    {user.user_metadata?.avatar_url ? (
                      <img src={user.user_metadata.avatar_url} alt="User" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-legion-accent text-white font-bold text-xs">
                        {user.email[0].toUpperCase()}
                      </div>
                    )}
                  </div>
                  <span className="text-sm font-medium hidden sm:block max-w-[100px] truncate">
                    {user.user_metadata?.username || 'Usuario'}
                  </span>
                </button>

                {/* Dropdown Menu */}
                <AnimatePresence>
                  {isMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-48 bg-legion-card border border-white/10 rounded-xl shadow-xl overflow-hidden py-1"
                    >
                      <div className="px-4 py-2 border-b border-white/5">
                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Cuenta</p>
                        <p className="text-xs text-white truncate">{user.email}</p>
                      </div>

                      <Link 
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-white/5 hover:text-white flex items-center gap-2"
                      >
                        <UserIcon size={14} /> Mi Perfil
                      </Link>

                      <button className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-white/5 hover:text-white flex items-center gap-2">
                        <Settings size={14} /> Configuración
                      </button>
                      
                      <div className="border-t border-white/5 mt-1">
                        <button onClick={signOut} className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2">
                          <LogOut size={14} /> Cerrar Sesión
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Renderizado Global de Modales */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setAuthOpen(false)} />
      
      <UploadModal 
        isOpen={isUploadOpen} 
        onClose={() => setUploadOpen(false)} 
        onSuccess={() => window.location.reload()} 
      />

      <SearchModal 
        isOpen={isSearchOpen}
        onClose={() => setSearchOpen(false)}
      />
    </>
  );
};

export default Header;