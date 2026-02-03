import React from 'react';

const Input = ({ type, placeholder, value, onChange, icon: Icon, required }) => {
  return (
    <div className="relative group">
      {Icon && (
        <Icon 
          size={18} 
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-legion-accent transition-colors" 
        />
      )}
      <input 
        type={type} 
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full bg-black/40 border border-gray-800 rounded-lg py-3 pl-10 pr-4 text-gray-100 
                   focus:outline-none focus:border-legion-accent focus:ring-1 focus:ring-legion-accent 
                   placeholder-gray-600 transition-all font-sans text-sm"
      />
    </div>
  );
};

export default Input;