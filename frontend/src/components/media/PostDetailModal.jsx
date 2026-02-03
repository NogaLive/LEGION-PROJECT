import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Heart, Send, MessageCircle, Share2, MoreHorizontal, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';

const PostDetailModal = ({ post, isOpen, onClose }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post?.likes_count || 0);
  const [loadingComments, setLoadingComments] = useState(false);
  
  const commentsEndRef = useRef(null);
  const [activeMenuCommentId, setActiveMenuCommentId] = useState(null);

  const scrollToBottom = () => {
    commentsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen && post) {
      const fetchComments = async () => {
        setLoadingComments(true);
        try {
          const data = await api.getComments(post.id);
          setComments(data);
          if (post.likes?.some(l => l.user_id === user?.id)) {
             setIsLiked(true);
          }
        } catch (e) {
          console.error("Error comentarios", e);
        } finally {
          setLoadingComments(false);
        }
      };
      fetchComments();
      setLikesCount(post.likes_count);
    }
  }, [isOpen, post, user]);

  const handleLike = async () => {
    if (!user) return alert("Inicia sesión para dar amor.");
    const previousState = isLiked;
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
    try {
      const res = await api.toggleLike(post.id);
      setIsLiked(res.liked);
    } catch (error) {
      setIsLiked(previousState);
      setLikesCount(prev => isLiked ? prev + 1 : prev - 1);
    }
  };

  const handleSendComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const tempId = Date.now().toString(); 
    const content = newComment;
    
    const optimisticComment = {
      id: tempId,
      content: content,
      created_at: new Date().toISOString(),
      user_id: user.id, 
      author: {
        username: user.user_metadata?.username || 'Yo',
        avatar_url: user.user_metadata?.avatar_url,
        id: user.id // Aseguramos que author.id también exista aquí
      },
      isOptimistic: true 
    };

    setComments(prev => [...prev, optimisticComment]);
    setNewComment('');
    setTimeout(scrollToBottom, 100);

    try {
      const realComment = await api.createComment(post.id, content);
      setComments(prev => prev.map(c => 
        c.id === tempId ? { ...realComment, user_id: user.id } : c
      ));
    } catch (error) {
      console.error("Error enviando comentario", error);
      setComments(prev => prev.filter(c => c.id !== tempId));
      setNewComment(content);
      alert("Error de conexión. Inténtalo de nuevo.");
    }
  };

  const handleDeleteComment = async (commentId) => {
    const previousComments = [...comments];
    setComments(comments.filter(c => c.id !== commentId));
    setActiveMenuCommentId(null);
    try {
        await api.deleteComment(commentId);
    } catch (error) {
        alert("Error al eliminar comentario");
        setComments(previousComments);
    }
  };

  if (!post) return null;
  const isVideo = post.media_type === 'video';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-50"
          />
          
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-10 pointer-events-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-legion-card border border-white/10 w-full max-w-6xl h-[85vh] rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden pointer-events-auto relative"
            >
              <button onClick={onClose} className="absolute top-4 right-4 z-10 bg-black/50 p-2 rounded-full text-white hover:bg-red-500 transition-colors md:hidden">
                <X size={20} />
              </button>

              {/* MEDIA */}
              <div className="w-full md:w-2/3 bg-black flex items-center justify-center relative">
                {isVideo ? (
                  <video src={post.media_url} controls autoPlay className="max-w-full max-h-full" />
                ) : (
                  <img src={post.media_url} alt={post.title} className="max-w-full max-h-full object-contain" />
                )}
              </div>

              {/* INFO Y CHAT */}
              <div className="w-full md:w-1/3 flex flex-col bg-legion-card border-l border-white/5">
                <div className="p-4 border-b border-white/5 flex items-center justify-between shrink-0">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-700 overflow-hidden">
                         <img src={post.owner?.avatar_url || "https://via.placeholder.com/150"} className="w-full h-full object-cover"/>
                      </div>
                      <div>
                         <h3 className="font-bold text-sm text-white">{post.owner?.username}</h3>
                         <p className="text-xs text-gray-500">Publicado recientemente</p>
                      </div>
                   </div>
                   <button onClick={onClose} className="hidden md:block text-gray-500 hover:text-white"><X /></button>
                </div>

                <div className="p-4 shrink-0 max-h-32 overflow-y-auto">
                    <h2 className="font-heading font-bold text-xl mb-2">{post.title}</h2>
                    {post.description && <p className="text-gray-400 text-sm">{post.description}</p>}
                </div>

                {/* LISTA DE COMENTARIOS */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent bg-black/10">
                   {loadingComments ? (
                      <div className="flex justify-center py-4">
                        <p className="text-gray-500 text-xs animate-pulse">Cargando...</p>
                      </div>
                   ) : comments.length === 0 ? (
                      <div className="text-center py-10 opacity-50">
                         <MessageCircle size={32} className="mx-auto mb-2"/>
                         <p className="text-sm">Sé el primero en comentar.</p>
                      </div>
                   ) : (
                      comments.map((comment) => (
                        <div 
                            key={comment.id} 
                            className={`flex gap-3 items-start group relative transition-opacity duration-300 ${comment.isOptimistic ? 'opacity-60' : 'opacity-100'}`}
                        >
                            <div className="w-8 h-8 rounded-full bg-gray-800 shrink-0 overflow-hidden mt-1">
                                <img src={comment.author?.avatar_url} className="w-full h-full object-cover"/>
                            </div>
                            
                            <div className="flex-1 min-w-0">
                                <div className="bg-white/5 p-3 rounded-tr-xl rounded-br-xl rounded-bl-xl text-sm w-full relative group-hover:bg-white/10 transition-colors">
                                    <span className="font-bold text-legion-accent text-xs block mb-0.5">{comment.author?.username}</span>
                                    <p className="text-gray-200 break-words">{comment.content}</p>
                                </div>
                                <span className="text-[10px] text-gray-600 ml-1 mt-1 block">
                                    {comment.isOptimistic ? 'Enviando...' : new Date(comment.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </span>
                            </div>

                            {/* --- CORRECCIÓN AQUÍ: Chequeamos tanto user_id como author.id --- */}
                            {user && (user.id === comment.user_id || user.id === comment.author?.id) && !comment.isOptimistic && (
                                <div className="relative self-center shrink-0">
                                    <button 
                                        onClick={() => setActiveMenuCommentId(activeMenuCommentId === comment.id ? null : comment.id)}
                                        className={`text-gray-500 hover:text-white transition-opacity p-1 ${activeMenuCommentId === comment.id ? 'opacity-100 text-white' : 'opacity-0 group-hover:opacity-100'}`}
                                    >
                                        <MoreHorizontal size={16} />
                                    </button>

                                    {activeMenuCommentId === comment.id && (
                                        <div className="absolute right-0 top-6 z-20 w-32 bg-legion-card border border-white/10 shadow-xl rounded-lg overflow-hidden flex flex-col animate-fade-in">
                                            <button 
                                                onClick={() => handleDeleteComment(comment.id)}
                                                className="px-4 py-2 text-xs text-red-400 hover:bg-red-500/10 text-left flex items-center gap-2 w-full"
                                            >
                                                <Trash2 size={12}/> Eliminar
                                            </button>
                                            <button 
                                                onClick={() => setActiveMenuCommentId(null)}
                                                className="px-4 py-2 text-xs text-gray-400 hover:bg-white/5 text-left border-t border-white/5 w-full"
                                            >
                                                Cancelar
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                      ))
                   )}
                   <div ref={commentsEndRef} />
                </div>

                <div className="p-4 border-t border-white/5 flex items-center gap-4 shrink-0 bg-legion-card">
                    <button onClick={handleLike} className={`flex items-center gap-2 text-sm font-bold transition-colors ${isLiked ? 'text-legion-secondary' : 'text-gray-400 hover:text-white'}`}>
                        <Heart size={24} fill={isLiked ? "currentColor" : "none"} />
                        {likesCount} Likes
                    </button>
                    <button className="text-gray-400 hover:text-white transition-colors">
                        <Share2 size={24} />
                    </button>
                </div>

                <form onSubmit={handleSendComment} className="p-4 border-t border-white/5 bg-black/20 flex gap-2 shrink-0">
                    <input 
                       type="text" 
                       placeholder={user ? "Escribe un comentario..." : "Inicia sesión para comentar"}
                       value={newComment}
                       onChange={(e) => setNewComment(e.target.value)}
                       disabled={!user}
                       className="flex-1 bg-transparent border-none focus:ring-0 text-sm placeholder-gray-600 text-white"
                    />
                    <button type="submit" disabled={!user || !newComment.trim()} className="text-legion-accent disabled:opacity-50 hover:text-white transition-colors">
                        <Send size={20} />
                    </button>
                </form>

              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default PostDetailModal;