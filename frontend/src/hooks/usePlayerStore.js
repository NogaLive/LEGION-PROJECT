import { create } from 'zustand';

export const usePlayerStore = create((set, get) => ({
  isPlaying: false,
  currentTrack: null,
  queue: [],
  volume: 0.5,
  isExpanded: false, // Para móvil: si el reproductor está expandido

  // Acciones
  setVolume: (vol) => set({ volume: vol }),
  
  playTrack: (track) => {
    // Si seleccionamos una nueva canción, la ponemos actual y play
    set({ currentTrack: track, isPlaying: true });
  },

  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),

  addToQueue: (track) => set((state) => ({ queue: [...state.queue, track] })),

  nextTrack: () => {
    const { queue } = get();
    if (queue.length > 0) {
      const next = queue[0];
      set({ 
        currentTrack: next, 
        queue: queue.slice(1), // Remover el primero
        isPlaying: true 
      });
    } else {
      set({ isPlaying: false }); // Se acabó la fiesta
    }
  },
  
  toggleExpand: () => set((state) => ({ isExpanded: !state.isExpanded }))
}));