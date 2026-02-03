import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UploadCloud, Image as ImageIcon, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import Button from '../ui/Button';
import Input from '../ui/Input';
import imageCompression from 'browser-image-compression'; // <--- MAGIA DE COMPRESIÓN
import { v4 as uuidv4 } from 'uuid'; // <--- RENOMBRADO SEGURO

const UploadModal = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState(''); // Para mostrar qué está haciendo
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
    }
  };

  // Función para comprimir imagen
  const compressImage = async (imageFile) => {
    const options = {
      maxSizeMB: 1,           // Máximo 1MB
      maxWidthOrHeight: 1920, // Redimensionar si es gigante (ej. 4K)
      useWebWorker: true,     // Usar hilos para no congelar la pantalla
    };
    try {
      return await imageCompression(imageFile, options);
    } catch (error) {
      console.error("Error comprimiendo:", error);
      return imageFile; // Si falla, devolvemos el original
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !title) return;

    setLoading(true);
    setStatusText('Preparando archivo...');

    try {
      let fileToUpload = file;
      
      // 1. COMPRESIÓN (Solo si es imagen)
      if (file.type.startsWith('image')) {
        setStatusText('Comprimiendo imagen...');
        fileToUpload = await compressImage(file);
      }

      // 2. RENOMBRADO SEGURO (UUID)
      // Ejemplo: user_id/a1b2c3d4-e5f6....jpg
      const fileExt = file.name.split('.').pop();
      const uniqueName = `${uuidv4()}.${fileExt}`;
      const filePath = `${user.id}/${uniqueName}`;

      setStatusText('Subiendo a la nube...');

      // 3. SUBIR A SUPABASE STORAGE
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('legion-media')
        .upload(filePath, fileToUpload, {
            cacheControl: '3600',
            upsert: false
        });

      if (uploadError) throw uploadError;

      // 4. OBTENER URL PÚBLICA
      const { data: { publicUrl } } = supabase.storage
        .from('legion-media')
        .getPublicUrl(filePath);

      setStatusText('Guardando datos...');

      // 5. GUARDAR EN BACKEND (POSTGRES)
      await api.createPost({
        title: title,
        media_url: publicUrl,
        media_type: file.type.startsWith('video') ? 'video' : 'image',
        description: '' // Puedes agregar un input para esto luego si quieres
      });

      // 6. ÉXITO
      setFile(null);
      setPreview(null);
      setTitle('');
      onSuccess?.(); 
      onClose();

    } catch (error) {
      console.error("Error subiendo:", error);
      alert("Error al subir contenido: " + error.message);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50"
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-legion-card border border-white/10 w-full max-w-lg rounded-2xl p-6 shadow-2xl pointer-events-auto relative"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-heading font-bold text-white flex items-center gap-2">
                  <UploadCloud className="text-legion-accent" /> Nueva Publicación
                </h2>
                <button onClick={onClose}><X className="text-gray-500 hover:text-white" /></button>
              </div>

              <form onSubmit={handleUpload} className="space-y-6">
                {/* ÁREA DE DRAG & DROP / PREVIEW */}
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative border-2 border-dashed rounded-xl h-64 flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden
                    ${preview ? 'border-legion-accent/50 bg-black' : 'border-gray-700 hover:border-gray-500 hover:bg-white/5'}`}
                >
                  {preview ? (
                    file.type.startsWith('video') ? 
                        <video src={preview} className="w-full h-full object-contain" controls /> :
                        <img src={preview} alt="Preview" className="w-full h-full object-contain" />
                  ) : (
                    <div className="text-center text-gray-500">
                      <ImageIcon size={48} className="mx-auto mb-2 opacity-50" />
                      <p className="text-sm font-medium">Click para subir imagen o video</p>
                      <p className="text-xs opacity-60 mt-1">Imágenes se comprimirán automáticamente</p>
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*,video/*" hidden onChange={handleFileChange} />
                </div>

                {/* INPUTS DE TEXTO */}
                <Input 
                  type="text" 
                  placeholder="Título de tu obra..." 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)} 
                  required 
                />

                <Button type="submit" variant="primary" className="w-full" disabled={loading || !file}>
                  {loading ? (
                    <span className="flex items-center gap-2">
                        <Loader2 className="animate-spin" size={18}/> {statusText}
                    </span>
                  ) : 'Publicar Ahora'}
                </Button>
              </form>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default UploadModal;