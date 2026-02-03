import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/api';
import PostCard from '../components/media/PostCard';
import Button from '../components/ui/Button';
import { Settings, Grid, Heart, MapPin, Calendar } from 'lucide-react';

const Profile = () => {
  const { user } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' | 'likes'
  const [loading, setLoading] = useState(true);

  // NOTA: En un caso real, leeríamos el username de la URL (useParams)
  // Por ahora, cargamos el perfil del usuario logueado (Mi Perfil)
  
  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.user_metadata?.username) return;
      try {
        const data = await api.getProfile(user.user_metadata.username);
        setProfileData(data);
      } catch (error) {
        console.error("Error cargando perfil", error);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [user]);

  if (!user) return <div className="text-center py-20 text-gray-500">Inicia sesión para ver tu perfil.</div>;
  if (loading) return <div className="h-screen flex items-center justify-center text-legion-accent">Cargando perfil...</div>;

  return (
    <div className="-mt-6"> {/* Margen negativo para pegar el banner al header */}
      
      {/* 1. BANNER (Gradient o Imagen) */}
      <div className="h-64 md:h-80 w-full bg-gradient-to-r from-violet-900 via-legion-dark to-black relative overflow-hidden">
        {/* Patrón decorativo o imagen de fondo */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-legion-dark to-transparent"></div>
      </div>

      {/* 2. INFO DEL USUARIO */}
      <div className="max-w-5xl mx-auto px-6 relative -top-20 mb-4">
        <div className="flex flex-col md:flex-row items-end gap-6">
          
          {/* Avatar Gigante */}
          <div className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-legion-dark bg-gray-800 overflow-hidden shadow-2xl">
            {profileData?.avatar_url ? (
              <img src={profileData.avatar_url} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-legion-accent text-4xl font-bold">
                {user.email[0].toUpperCase()}
              </div>
            )}
          </div>

          {/* Textos y Botones */}
          <div className="flex-1 mb-2">
             <h1 className="text-3xl md:text-4xl font-heading font-bold text-white flex items-center gap-3">
                {profileData?.username}
                <span className="text-xs bg-legion-accent/20 text-legion-accent border border-legion-accent/50 px-2 py-0.5 rounded uppercase tracking-wider">
                  {profileData?.role || 'User'}
                </span>
             </h1>
             <p className="text-gray-400 mt-1 max-w-md">
                {profileData?.bio || "Sin biografía... un ninja misterioso."}
             </p>
             
             {/* Metadata pequeña */}
             <div className="flex gap-4 mt-3 text-sm text-gray-500">
                <span className="flex items-center gap-1"><MapPin size={14}/> Mundo Digital</span>
                <span className="flex items-center gap-1"><Calendar size={14}/> Unido en 2024</span>
             </div>
          </div>

          {/* Botón Editar */}
          <div className="mb-4">
            <Button variant="secondary" className="!py-2 !px-4 text-sm">
                <Settings size={16} /> Editar Perfil
            </Button>
          </div>
        </div>
      </div>

      {/* 3. TABS Y CONTENIDO */}
      <div className="max-w-6xl mx-auto px-6 mt-8">
        {/* Tab Navigation */}
        <div className="flex gap-8 border-b border-gray-800 mb-8">
            <button 
                onClick={() => setActiveTab('posts')}
                className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'posts' ? 'border-legion-accent text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
                <Grid size={18} /> PUBLICACIONES <span className="text-xs bg-gray-800 px-2 rounded-full">{profileData?.posts?.length || 0}</span>
            </button>
            <button 
                onClick={() => setActiveTab('likes')}
                className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'likes' ? 'border-legion-accent text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
                <Heart size={18} /> ME GUSTA
            </button>
        </div>

        {/* Grid de Posts */}
        {activeTab === 'posts' && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {profileData?.posts?.map(post => (
                    <PostCard key={post.id} post={{...post, owner: profileData}} /> 
                ))}
                {(!profileData?.posts || profileData.posts.length === 0) && (
                    <div className="col-span-full py-20 text-center text-gray-600">
                        Este usuario aún no ha publicado nada.
                    </div>
                )}
            </div>
        )}
      </div>
    </div>
  );
};

export default Profile;