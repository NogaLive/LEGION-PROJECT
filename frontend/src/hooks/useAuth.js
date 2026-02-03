import { create } from 'zustand';
import { supabase } from '../lib/supabaseClient';

export const useAuth = create((set) => ({
  user: null,
  session: null,
  loading: true,

  // Inicializar: Ver si ya hay sesión al cargar la página
  initializeAuth: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    set({ user: session?.user ?? null, session, loading: false });

    // Escuchar cambios (login, logout, token refresh)
    supabase.auth.onAuthStateChange((_event, session) => {
      set({ user: session?.user ?? null, session, loading: false });
    });
  },

  // Login (Llama a tu Backend o directo a Supabase, usaremos directo por eficiencia en frontend)
  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  // Registro
  signUp: async (email, password, username) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    if (error) throw error;
    return data;
  },

  // Cerrar Sesión
  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    set({ user: null, session: null });
  },

  // Recuperar Contraseña
  resetPassword: async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'http://localhost:5173/reset-password',
    });
    if (error) throw error;
  }
}));