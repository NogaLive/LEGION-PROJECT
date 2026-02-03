import React from 'react';
import { motion } from 'framer-motion'; // Animaciones suaves

const Button = ({ children, onClick, variant = 'primary', className = '', type = 'button', disabled }) => {
  const baseStyle = "px-6 py-2.5 rounded-lg font-heading font-bold transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-legion-accent text-white hover:bg-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:shadow-[0_0_25px_rgba(139,92,246,0.6)]",
    secondary: "bg-legion-card border border-gray-700 text-gray-300 hover:border-legion-accent hover:text-white",
    ghost: "text-gray-400 hover:text-white hover:bg-white/5"
  };

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyle} ${variants[variant]} ${className}`}
    >
      {children}
    </motion.button>
  );
};

export default Button;