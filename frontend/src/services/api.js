import { supabase } from '../lib/supabaseClient';

// La URL base de tu Backend FastAPI
const API_URL = 'http://127.0.0.1:8000/api/v1';

// Función helper para hacer peticiones
const apiRequest = async (endpoint, options = {}) => {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }), // Inyecta el token si existe
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`Error API: ${response.statusText}`);
  }

  // Si no hay contenido (204 No Content), devolver null
  if (response.status === 204) return null;

  return response.json();
};

export const api = {
  // --- MEDIA (FEED) ---
  getPosts: () => apiRequest('/media/'),
  
  // --- CARRUSEL (ADMIN/LANDING) ---
  getCarousel: () => apiRequest('/admin/carousel'),

  // --- USUARIOS ---
  getProfile: (username) => apiRequest(`/users/${username}`),

  createPost: (postData) => apiRequest('/media/', {
    method: 'POST',
    body: JSON.stringify(postData),
  }),

  // --- NUEVO: OBTENER POSTS DE UN USUARIO ---
  getUserPosts: (userId) => apiRequest(`/media/?user_id=${userId}`), // Asumiendo que el backend soporta filtro o lo implementaremos
  
  // Si tu backend no tiene filtro por user_id en /media, usaremos el endpoint de perfil:
  getUserProfileFull: (username) => apiRequest(`/users/${username}`),

  getComments: (postId) => apiRequest(`/comments/${postId}`),
  
  createComment: (postId, content) => apiRequest(`/comments/${postId}`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  }),

  deleteComment: (commentId) => apiRequest(`/comments/${commentId}`, { method: 'DELETE' }),

  toggleLike: (postId) => apiRequest(`/media/${postId}/like`, {
    method: 'POST',
  }),

  // --- BÚSQUEDA ---
  searchUsers: (query) => apiRequest(`/users/search/${query}`),
  
};