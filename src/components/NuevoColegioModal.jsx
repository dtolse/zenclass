import React, { useState, useEffect } from 'react';
import { X, Save, DollarSign } from 'lucide-react';
import { db, firebaseConfig } from '../firebase'; 
import { collection, addDoc, doc, updateDoc, setDoc, serverTimestamp } from 'firebase/firestore'; 
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import toast from 'react-hot-toast'; // 👈 Importamos toast

const NuevoColegioModal = ({ isOpen, onClose, onRefresh, schoolData }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    students: '',
    collabEmail: '',
    plan: 'Básico',
    price: 80000,
    status: 'activo'
  });

  useEffect(() => {
    if (schoolData) {
      setFormData({
        name: schoolData.name || '',
        students: schoolData.students || '',
        collabEmail: schoolData.collabEmail || '',
        plan: schoolData.plan || 'Básico',
        price: schoolData.price || 0,
        status: schoolData.status || 'activo'
      });
    } else {
      setFormData({ name: '', students: '', collabEmail: '', plan: 'Básico', price: 80000, status: 'activo' });
    }
  }, [schoolData, isOpen]);

  if (!isOpen) return null;

  const handlePlanChange = (plan) => {
    let price = 0;
    if (plan === 'Básico') price = 80000;
    if (plan === 'Pro') price = 150000;
    if (plan === 'Elite') price = formData.price;
    setFormData({ ...formData, plan, price });
  };

  const generateSlug = (name) => {
    return name.toLowerCase()
               .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
               .replace(/[^a-z0-9]/g, ''); 
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (schoolData) {
        // MODO EDICIÓN
        await updateDoc(doc(db, "schools", schoolData.id), {
          ...formData,
          price: Number(formData.price),
          updatedAt: serverTimestamp()
        });
        toast.success("Colegio actualizado correctamente.");
      } else {
        // MODO CREACIÓN
        const cleanSlug = generateSlug(formData.name);

        let secondaryApp;
        if (getApps().filter(app => app.name === "SecondaryApp").length === 0) {
          secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
        } else {
          secondaryApp = getApp("SecondaryApp");
        }
        
        const secondaryAuth = getAuth(secondaryApp);
        
        const userCredential = await createUserWithEmailAndPassword(
          secondaryAuth, 
          formData.collabEmail, 
          "ZenClass2026!"
        );
        const newUid = userCredential.user.uid;
        await secondaryAuth.signOut(); 
        
        await setDoc(doc(db, "schools", cleanSlug), {
          ...formData,
          schoolName: formData.name, 
          slug: cleanSlug,
          price: Number(formData.price),
          createdAt: serverTimestamp(),
          modules: {
            usuarios_roles: true,
            matriculas: true,
            asistencia: true,
            control_acceso: true,
            credenciales: true,
            convivencia: true,
            profesionales: true, // 👈 CORREGIDO
            comunicacion: true,  // 👈 CORREGIDO
            asignaturas: true,
            calendario: true
          }
        });

        await setDoc(doc(db, "users", newUid), {
          nombre: `Admin ${formData.name}`, 
          email: formData.collabEmail,
          role: "admin_colegio",
          schoolId: cleanSlug,
          createdAt: serverTimestamp()
        });
        toast.success("Colegio y cuenta de acceso creados exitosamente.");
      }
      onRefresh();
      onClose();
    } catch (error) {
      console.error(error);
      if (error.code === 'auth/email-already-in-use') {
        toast.error("Ese correo ya existe en el sistema.");
      } else {
        toast.error("Error: " + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 text-slate-900">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-white w-full max-w-xl rounded-[40px] shadow-2xl border border-slate-100 overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
          <h3 className="text-2xl font-black text-slate-800">{schoolData ? 'Editar Colegio' : 'Nuevo Colegio'}</h3>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-purple-600 cursor-pointer"><X size={24} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nombre del Establecimiento</label>
            <input required value={formData.name} className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 font-bold" 
              onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="Ej: Escuela Paulo Freire" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Plan contratado</label>
              <select className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl font-bold outline-none"
                value={formData.plan} onChange={(e) => handlePlanChange(e.target.value)}>
                <option value="Básico">Básico</option>
                <option value="Pro">Pro</option>
                <option value="Elite">Elite</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Valor Mensual (CLP)</label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                <input required type="number" value={formData.price} className="w-full pl-10 pr-4 py-3 bg-white border border-purple-200 rounded-2xl font-black text-purple-600 outline-none"
                  onChange={(e) => setFormData({...formData, price: e.target.value})} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400 ml-1">N° de Alumnos</label>
              <input required type="number" value={formData.students} className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold"
                onChange={(e) => setFormData({...formData, students: e.target.value})} placeholder="Ej: 200" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Estado de Cuenta</label>
              <select className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl font-bold outline-none"
                value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Email de Acceso (Usuario)</label>
            <input 
              required 
              type="email" 
              value={formData.collabEmail} 
              disabled={!!schoolData} 
              className={`w-full px-5 py-3 border border-slate-100 rounded-2xl outline-none font-bold ${schoolData ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-slate-50'}`}
              onChange={(e) => setFormData({...formData, collabEmail: e.target.value})} 
              placeholder="pablo.gutierrez@gmail.com"
            />
            {!schoolData && <p className="text-[9px] text-slate-400 ml-2 mt-1">Se creará con la clave: **ZenClass2026!**</p>}
          </div>

          <button disabled={loading} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 hover:bg-black transition-all mt-4 cursor-pointer disabled:opacity-50">
            {loading ? 'PROCESANDO REGISTRO...' : <><Save size={20} /> {schoolData ? 'ACTUALIZAR DATOS' : 'CREAR COLEGIO Y ACCESO'}</>}
          </button>
        </form>
      </div>
    </div>
  );
};

export default NuevoColegioModal;