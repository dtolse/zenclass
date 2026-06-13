import React, { useState, useEffect } from 'react';
import { Plus, Search, Trash2, UserCheck, Mail, Shield } from 'lucide-react';
import AdminLayout from './AdminLayout';
import NuevoUsuarioSACModal from '../../components/NuevoUsuarioSACModal';
import { db } from '../../firebase';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';

const UsuariosSACAdmin = () => {
  const [users, setUsers] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, "sac_users"));
      setUsers(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDelete = async (id, name) => {
    if (window.confirm(`¿Quitar acceso a ${name}?`)) {
      await deleteDoc(doc(db, "sac_users", id));
      fetchUsers();
    }
  };

  return (
    <AdminLayout title="Gestión de Usuarios SAC">
      <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
            <input type="text" placeholder="Buscar colaborador..." className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none text-sm font-medium" />
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-purple-600 text-white px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-purple-700 transition-all cursor-pointer shadow-lg shadow-purple-100"
          >
            <Plus size={18} /> Agregar Operador
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-8">
          {users.map((user) => (
            <div key={user.id} className="bg-slate-50/50 border border-slate-100 p-6 rounded-[32px] relative group hover:border-purple-200 transition-all">
              <button 
                onClick={() => handleDelete(user.id, user.name)}
                className="absolute top-4 right-4 p-2 text-slate-300 hover:text-red-500 transition-colors cursor-pointer"
              >
                <Trash2 size={18} />
              </button>
              
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-purple-600 shadow-sm border border-slate-100">
                  <UserCheck size={24} />
                </div>
                <div>
                  <h4 className="font-black text-slate-800 leading-tight">{user.name}</h4>
                  <p className="text-[10px] font-black text-purple-600 uppercase tracking-widest">{user.role || 'Soporte Técnico'}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-400">
                  <Mail size={14} />
                  <span className="text-xs font-bold">{user.email}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <Shield size={14} />
                  <span className="text-[10px] font-black uppercase tracking-tighter">Acceso: {user.accessLevel || 'Nivel 1'}</span>
                </div>
              </div>
            </div>
          ))}

          {users.length === 0 && !loading && (
            <div className="col-span-full py-20 text-center border-4 border-dashed border-slate-50 rounded-[40px]">
              <p className="text-slate-300 font-black italic uppercase tracking-widest">No hay operadores registrados</p>
            </div>
          )}
        </div>
      </div>

      <NuevoUsuarioSACModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onRefresh={fetchUsers} 
      />
    </AdminLayout>
  );
};

export default UsuariosSACAdmin;