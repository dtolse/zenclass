import React, { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { collection, getDocs, doc, updateDoc, getDoc } from 'firebase/firestore';
import { CheckCircle2, XCircle, LayoutGrid, Loader2, School } from 'lucide-react';
import AdminLayout from './AdminLayout';

const MODULOS_SISTEMA = [
  { id: 'matriculas', label: 'Matrículas' },
  { id: 'libro_matricula', label: 'Libro de Matrícula' },
  { id: 'asistencia', label: 'Asistencia' },
  { id: 'anotaciones', label: 'Anotaciones' },
  { id: 'calendario', label: 'Calendario de Evaluación' },
  { id: 'asignaturas', label: 'Asignaturas' }, // 👈 Módulo añadido para control total
  { id: 'apoderados', label: 'Apoderados' },
  { id: 'comunicacion', label: 'Comunicación' },
  { id: 'salud', label: 'Salud' },
  { id: 'pie', label: 'PIE' },
  { id: 'profesionales', label: 'Profesionales' },
  { id: 'biblioteca', label: 'Biblioteca' },
  { id: 'alimentacion', label: 'Alimentación' },
  { id: 'control_acceso', label: 'Control de Acceso' },
  { id: 'certificados', label: 'Certificados' },
  { id: 'reportes', label: 'Reportes' },
  { id: 'credenciales', label: 'Credenciales' },
  { id: 'usuarios_roles', label: 'Usuarios y Roles' },
];

const SuscripcionesAdmin = () => {
  const [schools, setSchools] = useState([]);
  const [selectedSchoolId, setSelectedSchoolId] = useState('');
  const [activeModules, setActiveModules] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSchools = async () => {
      const querySnapshot = await getDocs(collection(db, "schools"));
      setSchools(querySnapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name })));
    };
    fetchSchools();
  }, []);

  useEffect(() => {
    if (!selectedSchoolId) {
      setActiveModules({});
      return;
    }
    const fetchSchoolModules = async () => {
      setLoading(true);
      const schoolDoc = await getDoc(doc(db, "schools", selectedSchoolId));
      if (schoolDoc.exists()) {
        setActiveModules(schoolDoc.data().modules || {});
      }
      setLoading(false);
    };
    fetchSchoolModules();
  }, [selectedSchoolId]);

  const toggleModule = async (moduleId) => {
    if (!selectedSchoolId) return;
    const currentStatus = activeModules[moduleId] || false;
    const newModulesState = { ...activeModules, [moduleId]: !currentStatus };
    setActiveModules(newModulesState);
    try {
      await updateDoc(doc(db, "schools", selectedSchoolId), { modules: newModulesState });
    } catch (error) {
      console.error("Error Firebase:", error);
    }
  };

  const countActive = Object.values(activeModules).filter(v => v).length;

  return (
    <AdminLayout title="Suscripciones">
      {/* Header Compacto */}
      <div className="mb-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex-1 min-w-[300px]">
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1 mb-1 block">Establecimiento</label>
          <select 
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 font-bold text-slate-800 cursor-pointer text-sm"
            value={selectedSchoolId}
            onChange={(e) => setSelectedSchoolId(e.target.value)}
          >
            <option value="">Selecciona un colegio...</option>
            {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div className="flex gap-3">
          <div className="px-5 py-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center gap-3 shadow-sm">
            <CheckCircle2 size={16} />
            <p className="text-lg font-black">{countActive} <span className="text-[9px] uppercase opacity-60">Activos</span></p>
          </div>
          <div className="px-5 py-3 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center gap-3 shadow-sm">
            <XCircle size={16} />
            <p className="text-lg font-black">{MODULOS_SISTEMA.length - countActive} <span className="text-[9px] uppercase opacity-60">Inactivos</span></p>
          </div>
        </div>
      </div>

      {/* Grid de Modulos Compacto */}
      <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm relative min-h-[400px]">
        {loading && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-md z-20 flex items-center justify-center rounded-[32px]">
            <Loader2 className="animate-spin text-purple-600" size={40} />
          </div>
        )}

        <div className="flex items-center gap-2 mb-6">
          <LayoutGrid className="text-purple-600" size={18} />
          <h3 className="font-black text-slate-800 text-lg tracking-tight">Panel de Módulos</h3>
        </div>

        {!selectedSchoolId ? (
          <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-3xl flex flex-col items-center">
            <School className="text-slate-100 mb-2" size={48} />
            <p className="text-slate-300 font-black text-sm uppercase tracking-tighter italic">Selecciona arriba para gestionar</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {MODULOS_SISTEMA.map((mod) => (
              <div 
                key={mod.id} 
                className="p-4 rounded-2xl border flex items-center justify-between transition-all duration-300 bg-white shadow-sm"
                style={{
                  borderColor: activeModules[mod.id] ? '#ddd6fe' : '#f1f5f9',
                  backgroundColor: activeModules[mod.id] ? '#f5f3ff' : '#ffffff'
                }}
              >
                <div className="overflow-hidden mr-2">
                  <p className="font-black text-sm truncate" style={{ color: activeModules[mod.id] ? '#1e293b' : '#94a3b8' }}>
                    {mod.label}
                  </p>
                  <p className="text-[8px] font-black uppercase tracking-widest truncate" style={{ color: activeModules[mod.id] ? '#7c3aed' : '#cbd5e1' }}>
                    {activeModules[mod.id] ? '● ACTIVO' : '○ INACTIVO'}
                  </p>
                </div>

                <button 
                  onClick={() => toggleModule(mod.id)}
                  style={{
                    width: '44px',
                    height: '24px',
                    backgroundColor: activeModules[mod.id] ? '#7c3aed' : '#334155',
                    borderRadius: '999px',
                    position: 'relative',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    flexShrink: 0,
                    boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)'
                  }}
                >
                  <div 
                    style={{
                      width: '18px',
                      height: '18px',
                      backgroundColor: 'white',
                      borderRadius: '50%',
                      position: 'absolute',
                      top: '3px',
                      left: activeModules[mod.id] ? '22px' : '4px',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}
                  />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default SuscripcionesAdmin;