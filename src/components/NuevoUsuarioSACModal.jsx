import React, { useState } from 'react';
import { X, Save, User, Mail, ShieldCheck } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const NuevoUsuarioSACModal = ({ isOpen, onClose, onRefresh }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'Soporte Técnico',
    accessLevel: 'Nivel 1'
  });

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, "sac_users"), {
        ...formData,
        createdAt: serverTimestamp()
      });
      onRefresh();
      onClose();
    } catch (error) {
      alert("Error: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 text-slate-900">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-white w-full max-w-md rounded-[40px] shadow-2xl border border-slate-100 overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
          <h3 className="text-2xl font-black text-slate-800 tracking-tight">Nuevo Operador</h3>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-purple-600 cursor-pointer"><X size={24} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nombre Completo</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
              <input required placeholder="Ej: Juan Pérez" className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 font-medium" 
                onChange={(e) => setFormData({...formData, name: e.target.value})} />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Correo Corporativo</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
              <input required type="email" placeholder="juan@zenclass.cl" className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 font-medium" 
                onChange={(e) => setFormData({...formData, email: e.target.value})} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Rol</label>
              <select className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-xs"
                onChange={(e) => setFormData({...formData, role: e.target.value})}>
                <option value="Soporte Técnico">Soporte Técnico</option>
                <option value="Administrativo">Administrativo</option>
                <option value="Supervisor">Supervisor</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Acceso</label>
              <select className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-xs"
                onChange={(e) => setFormData({...formData, accessLevel: e.target.value})}>
                <option value="Nivel 1">Nivel 1 (Básico)</option>
                <option value="Nivel 2">Nivel 2 (Intermedio)</option>
                <option value="Nivel 3">Nivel 3 (Total)</option>
              </select>
            </div>
          </div>

          <button disabled={loading} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 hover:bg-black transition-all mt-4 cursor-pointer">
            <ShieldCheck size={20} /> {loading ? 'AGREGANDO...' : 'HABILITAR ACCESO'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default NuevoUsuarioSACModal;