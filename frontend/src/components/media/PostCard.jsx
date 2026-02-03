import React from 'react';
import { motion } from 'framer-motion';
import { Heart, MessageCircle, Play } from 'lucide-react';

const PostCard = ({ post }) => {
  // Detectar si es video (lógica simple por extensión o tipo)
  const isVideo = post.media_url?.match(/\.(mp4|webm|ogg)$/i) || post.media_type === 'video';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      transition={{ duration: 0.3 }}
      className="group relative bg-legion-card rounded-xl overflow-hidden border border-white/5 hover:border-legion-accent/50 shadow-lg shadow-black/50 cursor-pointer"
    >
      {/* 1. EL MEDIA (Imagen o Video) */}
      <div className="aspect-[4/5] w-full relative bg-gray-900 overflow-hidden">
        {isVideo ? (
          <div className="w-full h-full flex items-center justify-center relative">
             <video src={post.media_url} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" muted loop />
             {/* Icono de Play Overlay */}
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-12 h-12 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 group-hover:bg-legion-accent group-hover:border-legion-accent transition-colors">
                    <Play size={20} fill="currentColor" className="ml-1" />
                </div>
             </div>
          </div>
        ) : (
          <img 
            src={post.media_url} 
            alt={post.title} 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
        )}
        
        {/* 2. OVERLAY (Información al Hover) */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
            
            <h3 className="text-white font-heading font-bold text-lg leading-tight line-clamp-2 drop-shadow-md">
              {post.title}
            </h3>
            
            <div className="flex items-center justify-between mt-3 text-sm text-gray-300">
                <div className="flex items-center gap-2">
                    {/* Avatar pequeño del autor */}
                    <div className="w-6 h-6 rounded-full bg-gray-700 overflow-hidden">
                        {post.owner?.avatar_url && <img src={post.owner.avatar_url} className="w-full h-full object-cover" />}
                    </div>
                    <span className="text-xs font-medium truncate max-w-[80px]">{post.owner?.username || 'Anon'}</span>
                </div>

                <div className="flex gap-3">
                    <div className="flex items-center gap-1">
                        <Heart size={14} className="group-hover:text-legion-secondary transition-colors" />
                        <span className="text-xs">{post.likes_count || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <MessageCircle size={14} />
                        <span className="text-xs">0</span>
                    </div>
                </div>
            </div>
        </div>
      </div>
    </motion.div>
  );
};

export default PostCard;