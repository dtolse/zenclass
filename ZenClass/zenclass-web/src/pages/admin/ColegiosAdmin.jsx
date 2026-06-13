import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit3, Trash2, School as SchoolIcon } from 'lucide-react';
import AdminLayout from './AdminLayout';
import NuevoColegioModal from '../../components/NuevoColegioModal';
import { db } from '../../firebase';
import { collection, getDocs, orderBy, query, doc, deleteDoc } from 'firebase/firestore';

const ColegiosAdmin = () => {
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState(null); // 👈 Para saber qué colegio editar

  const fetchSchools = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "schools"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      setSchools(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSchools(); }, []);

  // --- FUNCIÓN PARA BORRAR ---
  const handleDelete = async (id, name) => {
    if (window.confirm(`¿Estás seguro de eliminar el colegio "${name}"? Esta acción no se puede deshacer.`)) {
      try {
        await deleteDoc(doc(db, "schools", id));
        fetchSchools(); // Refrescar lista
      } catch (error) {
        alert("Error al eliminar: " + error.message);
      }
    }
  };

  // --- FUNCIÓN PARA ABRIR EDICIÓN ---
  const handleEdit = (school) => {
    setSelectedSchool(school);
    setIsModalOpen(true);
  };

  return (
    <AdminLayout title="Gestión de Colegios">
      <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
          <div className="relative w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
            <input type="text" placeholder="Buscar establecimiento..." className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none text-sm font-medium" />
          </div>
          <button 
            onClick={() => { setSelectedSchool(null); setIsModalOpen(true); }} // Nuevo = school null
            className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-black transition-all cursor-pointer"
          >
            <Plus size={18} /> Nuevo Colegio
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-slate-900">
            <thead>
              <tr className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                <th className="px-8 py-4">Nombre</th>
                <th className="px-6 py-4 text-center">Estudiantes</th>
                <th className="px-6 py-4 text-center">Valor Mensual</th>
                <th className="px-6 py-4 text-center">Estado</th>
                <th className="px-8 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {schools.map((school) => (
                <tr key={school.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3 font-bold text-slate-800">{school.name}</div>
                  </td>
                  <td className="px-6 py-5 text-center font-extrabold text-slate-700">{school.students}</td>
                  <td className="px-6 py-5 text-center font-black text-purple-600">${Number(school.price || 0).toLocaleString()}</td>
                  <td className="px-6 py-5 text-center">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${school.status === 'activo' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                      {school.status}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right flex justify-end gap-1">
                    <button 
                      onClick={() => handleEdit(school)} // 👈 Conectado
                      className="p-2 text-slate-300 hover:text-purple-600 transition-all cursor-pointer"
                    >
                      <Edit3 size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(school.id, school.name)} // 👈 Conectado
                      className="p-2 text-slate-300 hover:text-red-500 transition-all cursor-pointer"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <NuevoColegioModal 
        isOpen={isModalOpen} 
        schoolData={selectedSchool} // 👈 Pasamos los datos del colegio si vamos a editar
        onClose={() => { setIsModalOpen(false); setSelectedSchool(null); }} 
        onRefresh={fetchSchools} 
      />
    </AdminLayout>
  );
};

export default ColegiosAdmin;