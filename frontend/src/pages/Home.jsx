import React, { useEffect, useState } from 'react';
import HeroCarousel from '../components/home/HeroCarousel';
import PostCard from '../components/media/PostCard';
import PostDetailModal from '../components/media/PostDetailModal'; // Importar Modal de Detalle
import { api } from '../services/api';
import { Loader2 } from 'lucide-react';

const Home = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState(null); // Estado para abrir el modal

  useEffect(() => {
    const loadFeed = async () => {
        try {
            const data = await api.getPosts();
            setPosts(data);
        } catch (error) {
            console.error("Error cargando feed:", error);
        } finally {
            setLoading(false);
        }
    };
    loadFeed();
  }, []);

  return (
    <div className="pb-20">
      {/* 1. SECCIÓN HERO */}
      <HeroCarousel />

      {/* 2. FEED SECTION HEADER */}
      <div className="mb-8 flex items-end justify-between">
         <div>
            <h2 className="text-2xl font-heading font-bold text-white">Feed Reciente</h2>
            <p className="text-gray-400 text-sm">Lo último de la comunidad</p>
         </div>
         
         {/* Filtros Simples */}
         <div className="flex gap-2">
            <button className="px-3 py-1 rounded-full bg-white/10 text-xs text-white hover:bg-white/20 transition-colors">Todo</button>
            <button className="px-3 py-1 rounded-full text-xs text-gray-500 hover:text-white transition-colors">Video</button>
            <button className="px-3 py-1 rounded-full text-xs text-gray-500 hover:text-white transition-colors">Arte</button>
         </div>
      </div>

      {/* 3. GRID DE POSTS */}
      {loading ? (
        <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-legion-accent" size={40} />
        </div>
      ) : posts.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {posts.map((post) => (
                <div key={post.id} onClick={() => setSelectedPost(post)}>
                    <PostCard post={post} />
                </div>
            ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-legion-card rounded-2xl border border-dashed border-gray-800">
            <p className="text-gray-500">Aún no hay publicaciones. ¡Sé el primero!</p>
        </div>
      )}

      {/* 4. MODAL DE DETALLE (Solo renderiza si hay un post seleccionado) */}
      <PostDetailModal 
         post={selectedPost} 
         isOpen={!!selectedPost} 
         onClose={() => setSelectedPost(null)} 
      />
    </div>
  );
};

export default Home;