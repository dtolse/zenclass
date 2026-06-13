import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { db } from '../../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { Send, CheckCircle } from 'lucide-react';
import Navbar from '../../components/Navbar';

const Cotizar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const selectedPlan = location.state?.plan || "No especificado";

  const [sent, setSent] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    school: '',
    message: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "quotes"), {
        ...formData,
        plan: selectedPlan,
        date: new Date(),
        status: 'pending'
      });
      setSent(true);
      setTimeout(() => navigate('/'), 4000);
    } catch (error) {
      alert("Error al enviar. Inténtalo de nuevo.");
    }
  };

  if (sent) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-8 animate-bounce">
          <CheckCircle size={48} />
        </div>
        <h2 className="text-4xl font-black text-zen-dark mb-4">¡Solicitud Enviada!</h2>
        <p className="text-xl text-slate-500 max-w-md font-medium">
          Gracias por confiar en ZenClass. Un ejecutivo te contactará en las próximas 24 horas con tu cotización formal.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <Navbar />
      <div className="max-w-2xl mx-auto py-20 px-8">
        <div className="bg-white p-10 md:p-14 rounded-[40px] shadow-2xl border border-purple-50">
          <h1 className="text-4xl font-black text-zen-dark mb-2">Solicitar Cotización</h1>
          <p className="text-slate-500 font-bold mb-10 uppercase tracking-widest text-sm">
            Plan Seleccionado: <span className="text-zen-primary">{selectedPlan}</span>
          </p>

          <form onSubmit={handleSubmit} className="space-y-6 text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase ml-1">Tu Nombre</label>
                <input required type="text" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary transition-all" 
                  onChange={(e) => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase ml-1">Colegio / Institución</label>
                <input required type="text" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary transition-all" 
                  onChange={(e) => setFormData({...formData, school: e.target.value})} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase ml-1">Email de contacto</label>
                <input required type="email" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary transition-all" 
                  onChange={(e) => setFormData({...formData, email: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase ml-1">WhatsApp / Teléfono</label>
                <input required type="tel" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary transition-all" 
                  onChange={(e) => setFormData({...formData, phone: e.target.value})} />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase ml-1">Mensaje adicional (Opcional)</label>
              <textarea rows="4" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary transition-all" 
                onChange={(e) => setFormData({...formData, message: e.target.value})} placeholder="Cuéntanos un poco sobre tu colegio..." />
            </div>

            <button type="submit" className="w-full bg-zen-gradient text-white py-6 rounded-3xl font-black text-xl shadow-xl shadow-purple-200 flex items-center justify-center gap-3 hover:scale-105 transition-all cursor-pointer">
              ENVIAR SOLICITUD <Send size={24} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Cotizar;