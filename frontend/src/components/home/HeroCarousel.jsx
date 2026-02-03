import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '../../services/api';
import Button from '../ui/Button';
import { ArrowRight } from 'lucide-react';

const HeroCarousel = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCarousel = async () => {
        try {
            const data = await api.getCarousel();
            // Si la API no devuelve nada, usamos datos demo para que se vea bonito
            if (!data || data.length === 0) throw new Error("No data");
            setItems(data);
        } catch (error) {
            // FALLBACK DATA (Demo visual)
            setItems([
                {
                    id: 1,
                    title: "Bienvenido a la Legión",
                    image_url: "https://images.unsplash.com/photo-1542831371-29b0f74f9713?q=80&w=1920&auto=format&fit=crop", 
                    target_link: "#"
                }
            ]);
        } finally {
            setLoading(false);
        }
    };
    fetchCarousel();
  }, []);

  if (loading) return <div className="w-full h-[400px] bg-gray-900 animate-pulse rounded-2xl mb-8"></div>;

  // Por ahora mostramos solo el primer item como Banner Hero (más minimalista que un slider complejo)
  const hero = items[0];

  return (
    <div className="relative w-full h-[400px] md:h-[500px] rounded-3xl overflow-hidden mb-12 group">
        {/* Imagen de Fondo */}
        <img 
            src={hero.image_url} 
            alt={hero.title} 
            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
        />
        
        {/* Gradiente Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-legion-dark via-legion-dark/60 to-transparent"></div>

        {/* Contenido */}
        <div className="absolute inset-0 flex flex-col justify-center px-8 md:px-16 max-w-2xl">
            <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
            >
                <span className="inline-block py-1 px-3 rounded-full bg-legion-accent/20 text-legion-accent border border-legion-accent/30 text-xs font-bold tracking-wider mb-4 uppercase">
                    Destacado
                </span>
                <h1 className="text-4xl md:text-6xl font-heading font-extrabold text-white mb-4 leading-tight">
                    {hero.title}
                </h1>
                <p className="text-gray-300 text-lg mb-8 line-clamp-2">
                   Explora el contenido más reciente de nuestra comunidad. 
                   Arte, música y tecnología en un solo lugar.
                </p>
                
                <Button variant="primary" onClick={() => console.log("Ir a:", hero.target_link)}>
                    Explorar Ahora <ArrowRight size={18} />
                </Button>
            </motion.div>
        </div>
    </div>
  );
};

export default HeroCarousel;