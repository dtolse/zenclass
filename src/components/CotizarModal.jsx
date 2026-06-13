import React, { useState } from 'react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { Send, CheckCircle, X } from 'lucide-react';

const CotizarModal = ({ isOpen, onClose, planName }) => {
  const [sent, setSent] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    school: '',
    message: ''
  });

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "quotes"), {
        ...formData,
        plan: planName,
        date: new Date(),
        status: 'pending'
      });
      setSent(true);
      // Cerramos el modal automáticamente después de 3 segundos de éxito
      setTimeout(() => {
        setSent(false);
        onClose();
      }, 3000);
    } catch (error) {
      alert("Error al enviar. Inténtalo de nuevo.");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
      {/* Fondo difuminado (Backdrop) */}
      <div 
        className="absolute inset-0 bg-zen-dark/40 backdrop-blur-md"
        onClick={onClose}
      ></div>

      {/* Contenedor del Modal */}
      <div className="relative bg-white w-full max-w-2xl rounded-[40px] shadow-2xl border border-purple-50 overflow-hidden animate-in fade-in zoom-in duration-300">
        
        {/* Botón Cerrar */}
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 text-slate-400 hover:text-zen-primary transition-colors cursor-pointer"
        >
          <X size={24} />
        </button>

        {sent ? (
          <div className="py-20 px-10 text-center flex flex-col items-center">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6 animate-bounce">
              <CheckCircle size={40} />
            </div>
            <h2 className="text-3xl font-black text-zen-dark mb-2">¡Solicitud Enviada!</h2>
            <p className="text-slate-500 font-medium">Nos pondremos en contacto contigo muy pronto.</p>
          </div>
        ) : (
          <div className="p-8 md:p-12">
            <h2 className="text-3xl font-black text-zen-dark mb-1">Solicitar Cotización</h2>
            <p className="text-sm font-bold text-zen-primary uppercase tracking-widest mb-8">
              Plan: {planName}
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <input required placeholder="Tu Nombre" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary text-sm font-medium" 
                  onChange={(e) => setFormData({...formData, name: e.target.value})} />
                <input required placeholder="Colegio / Institución" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary text-sm font-medium" 
                  onChange={(e) => setFormData({...formData, school: e.target.value})} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <input required type="email" placeholder="Email de contacto" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary text-sm font-medium" 
                  onChange={(e) => setFormData({...formData, email: e.target.value})} />
                <input required type="tel" placeholder="WhatsApp / Teléfono" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary text-sm font-medium" 
                  onChange={(e) => setFormData({...formData, phone: e.target.value})} />
              </div>

              <textarea rows="3" placeholder="Mensaje adicional (Opcional)" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary text-sm font-medium" 
                onChange={(e) => setFormData({...formData, message: e.target.value})} />

              <button type="submit" className="w-full bg-zen-gradient text-white py-5 rounded-2xl font-black text-lg shadow-xl shadow-purple-200 flex items-center justify-center gap-3 hover:scale-[1.02] transition-all cursor-pointer">
                ENVIAR SOLICITUD <Send size={20} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default CotizarModal;