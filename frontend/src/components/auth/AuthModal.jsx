import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import Button from '../ui/Button';
import Input from '../ui/Input';

const AuthModal = ({ isOpen, onClose }) => {
  const [mode, setMode] = useState('login'); // login | register | forgot
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const { signIn, signUp, resetPassword } = useAuth();

  // Resetear estados al cerrar o cambiar modo
  const switchMode = (newMode) => {
    setMode(newMode);
    setMsg({ type: '', text: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: '', text: '' });

    try {
      if (mode === 'login') {
        await signIn(email, password);
        onClose();
      } else if (mode === 'register') {
        await signUp(email, password, username);
        setMsg({ type: 'success', text: '¡Revisa tu correo para confirmar!' });
      } else if (mode === 'forgot') {
        await resetPassword(email);
        setMsg({ type: 'success', text: 'Enlace de recuperación enviado.' });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Error desconocido' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Fondo Oscuro (Backdrop) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
          />

          {/* Modal Centrado */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-legion-card border border-white/10 w-full max-w-md rounded-2xl p-8 shadow-2xl shadow-legion-accent/10 pointer-events-auto relative overflow-hidden"
            >
              {/* Decoración de fondo */}
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-legion-accent/20 blur-3xl rounded-full pointer-events-none" />
              
              <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors">
                <X size={20} />
              </button>

              <div className="text-center mb-6">
                <motion.div 
                   key={mode}
                   initial={{ opacity: 0, y: -10 }}
                   animate={{ opacity: 1, y: 0 }}
                   className="inline-flex items-center gap-2 text-legion-accent mb-2"
                >
                  <Sparkles size={16} />
                  <span className="text-xs font-bold tracking-widest uppercase">Legion ID</span>
                </motion.div>
                <h2 className="text-2xl font-bold text-white">
                  {mode === 'login' && 'Bienvenido de nuevo'}
                  {mode === 'register' && 'Únete a la Legión'}
                  {mode === 'forgot' && 'Recuperar Acceso'}
                </h2>
                <p className="text-gray-400 text-sm mt-1">
                  {mode === 'login' ? 'Tu portal al contenido exclusivo.' : 
                   mode === 'register' ? 'Crea tu identidad digital.' : 
                   'Te enviaremos un enlace mágico.'}
                </p>
              </div>

              {/* Mensajes de Error/Éxito */}
              {msg.text && (
                <div className={`p-3 rounded-lg text-xs font-bold text-center mb-4 ${
                  msg.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}>
                  {msg.text}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <Input 
                    type="text" placeholder="Nombre de Usuario" icon={User} required
                    value={username} onChange={(e) => setUsername(e.target.value)}
                  />
                )}
                
                <Input 
                  type="email" placeholder="Correo Electrónico" icon={Mail} required
                  value={email} onChange={(e) => setEmail(e.target.value)}
                />

                {mode !== 'forgot' && (
                  <Input 
                    type="password" placeholder="Contraseña" icon={Lock} required
                    value={password} onChange={(e) => setPassword(e.target.value)}
                  />
                )}

                <Button type="submit" variant="primary" className="w-full" disabled={loading}>
                  {loading ? 'Procesando...' : (
                    <>
                      {mode === 'login' ? 'Ingresar' : mode === 'register' ? 'Crear Cuenta' : 'Enviar Correo'}
                      <ArrowRight size={16} />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-6 flex flex-col items-center gap-3 text-sm">
                {mode === 'login' ? (
                  <>
                    <p className="text-gray-500">
                      ¿No tienes cuenta? <button onClick={() => switchMode('register')} className="text-legion-accent hover:underline">Regístrate</button>
                    </p>
                    <button onClick={() => switchMode('forgot')} className="text-xs text-gray-400 hover:text-white transition-colors">Olvidé mi contraseña</button>
                  </>
                ) : (
                  <p className="text-gray-500">
                    ¿Ya tienes cuenta? <button onClick={() => switchMode('login')} className="text-legion-accent hover:underline">Inicia Sesión</button>
                  </p>
                )}
              </div>

            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;