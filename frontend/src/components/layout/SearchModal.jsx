import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, User, X, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import { Link } from 'react-router-dom';

const SearchModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  // Debounce simple para no saturar la API
  useEffect(() => {
    const timer = setTimeout(async () => {
        if (query.trim().length > 2) {
            setLoading(true);
            try {
                const data = await api.searchUsers(query);
                setResults(data);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        } else {
            setResults([]);
        }
    }, 500); // Espera 500ms tras dejar de escribir

    return () => clearTimeout(timer);
  }, [query]);

  // Limpiar al cerrar
  useEffect(() => {
    if (!isOpen) {
        setQuery('');
        setResults([]);
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
            <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={onClose}
                className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
            />
            <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4 pointer-events-none">
                <motion.div
                    initial={{ scale: 0.95, opacity: 0, y: -20 }} 
                    animate={{ scale: 1, opacity: 1, y: 0 }} 
                    exit={{ scale: 0.95, opacity: 0, y: -20 }}
                    className="bg-legion-card border border-white/10 w-full max-w-2xl rounded-xl shadow-2xl pointer-events-auto overflow-hidden flex flex-col max-h-[60vh]"
                >
                    {/* Input Gigante */}
                    <div className="flex items-center px-6 py-4 border-b border-white/5">
                        <Search className="text-gray-500 mr-4" size={24} />
                        <input 
                            type="text" 
                            autoFocus
                            placeholder="Buscar usuarios, artistas, chamanes..." 
                            className="bg-transparent border-none focus:ring-0 text-xl text-white w-full placeholder-gray-600 font-heading"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                        <button onClick={onClose} className="text-gray-500 hover:text-white bg-white/5 p-1 rounded ml-2 text-xs border border-white/10">ESC</button>
                    </div>

                    {/* Resultados */}
                    <div className="flex-1 overflow-y-auto p-2">
                        {loading ? (
                            <div className="p-4 text-center text-legion-accent flex items-center justify-center gap-2">
                                <Loader2 className="animate-spin" size={18}/> Buscando en la matrix...
                            </div>
                        ) : results.length > 0 ? (
                            <div className="space-y-1">
                                <p className="px-4 py-2 text-xs font-bold text-gray-500 uppercase">Usuarios</p>
                                {results.map(user => (
                                    <Link 
                                        key={user.id} 
                                        to="/profile" // Idealmente sería /profile/:username
                                        onClick={onClose}
                                        className="flex items-center gap-4 p-3 rounded-lg hover:bg-legion-accent/10 hover:border-l-4 border-l-4 border-transparent hover:border-legion-accent transition-all cursor-pointer group"
                                    >
                                        <div className="w-10 h-10 rounded-full bg-gray-700 overflow-hidden">
                                            {user.avatar_url ? <img src={user.avatar_url} className="w-full h-full object-cover"/> : <User className="p-2 text-gray-400"/>}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-white group-hover:text-legion-accent">{user.username}</h4>
                                            <p className="text-xs text-gray-500">{user.role}</p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        ) : query.length > 0 ? (
                            <div className="p-8 text-center text-gray-500">
                                No encontramos nada. ¿Quizás en otra dimensión?
                            </div>
                        ) : (
                            <div className="p-10 text-center text-gray-600 text-sm">
                                Escribe para buscar...
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SearchModal;