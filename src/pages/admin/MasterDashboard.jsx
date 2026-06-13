import React, { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { 
  Users, 
  School, 
  CreditCard,
  DollarSign,
  Activity,
  Loader2
} from 'lucide-react';
import AdminLayout from './AdminLayout';

const MasterDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    schools: 0,
    revenue: 0,
    subscriptions: 0,
    sacUsers: 0
  });

  const [recentSchools, setRecentSchools] = useState([]);

  useEffect(() => {
    const fetchRealData = async () => {
      setLoading(true);
      try {
        // 1. Obtener todos los colegios
        const schoolsSnapshot = await getDocs(collection(db, "schools"));
        const schoolsData = schoolsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        // 2. Obtener usuarios SAC (asumiendo colección 'sac_users')
        const sacSnapshot = await getDocs(collection(db, "sac_users"));
        
        // 3. Cálculos dinámicos
        const totalSchools = schoolsData.length;
        const activeSubs = schoolsData.filter(s => s.status === 'activo').length;
        
        // Sumar ingresos si tienes un campo 'monthlyFee' o similar (por ahora será 0)
        const totalRevenue = schoolsData.reduce((acc, curr) => acc + (Number(curr.price) || 0), 0);

        setStats({
          schools: totalSchools,
          revenue: totalRevenue,
          subscriptions: activeSubs,
          sacUsers: sacSnapshot.docs.length
        });

        // Ordenar por creación y tomar los últimos 4
        const sorted = schoolsData.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds);
        setRecentSchools(sorted.slice(0, 4));

      } catch (error) {
        console.error("Error cargando datos reales:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRealData();
  }, []);

  return (
    <AdminLayout title="Dashboard General">
      {/* Tarjetas de Estadísticas Reales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard 
          title="Colegios Registrados" 
          value={stats.schools} 
          trend={stats.schools > 0 ? "Sistema Online" : "Sin registros"} 
          icon={<School size={24} />} 
        />
        <StatCard 
          title="Ingresos Mensuales" 
          value={`$${stats.revenue.toLocaleString()}`} 
          trend="Facturación Real" 
          icon={<DollarSign size={24} />} 
        />
        <StatCard 
          title="Suscripciones Activas" 
          value={stats.subscriptions} 
          trend="Módulos Habilitados" 
          icon={<Activity size={24} />} 
        />
        <StatCard 
          title="Usuarios SAC" 
          value={stats.sacUsers} 
          trend="Equipo de Soporte" 
          icon={<Users size={24} />} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        {/* Gráfico de Ingresos (Ahora vacío si no hay ingresos) */}
        <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm h-80 flex flex-col">
          <h3 className="font-black text-slate-800 mb-2">Proyección de Ingresos</h3>
          <div className="flex-1 flex items-end gap-3 px-4 pb-4">
            {stats.revenue === 0 ? (
              <div className="w-full h-full flex items-center justify-center border-2 border-dashed border-slate-50 rounded-2xl">
                <p className="text-slate-300 font-bold italic text-sm">Esperando primera facturación...</p>
              </div>
            ) : (
              [30, 45, 35, 60].map((h, i) => (
                <div key={i} className="flex-1 bg-purple-600 rounded-t-xl" style={{ height: `${h}%` }}></div>
              ))
            )}
          </div>
        </div>

        {/* Gráfico de Crecimiento */}
        <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm h-80 flex flex-col">
          <h3 className="font-black text-slate-800 mb-2">Crecimiento de Red</h3>
          <div className="flex-1 flex items-center justify-center">
            {stats.schools === 0 ? (
               <p className="text-slate-300 font-bold italic">Sin datos de crecimiento</p>
            ) : (
              <svg className="w-full h-full p-4" viewBox="0 0 400 200">
                <path d="M0,180 L100,150 L200,160 L300,120 L400,80" fill="none" stroke="#7c3aed" strokeWidth="4" strokeLinecap="round" />
              </svg>
            )}
          </div>
        </div>
      </div>

      {/* Lista de Colegios Recientes */}
      <div className="bg-white rounded-[40px] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center">
          <h3 className="font-black text-slate-800 text-xl tracking-tight">Últimos Registros</h3>
          {loading && <Loader2 className="animate-spin text-purple-600" size={20} />}
        </div>
        <div className="divide-y divide-slate-50">
          {recentSchools.map((school) => (
            <div key={school.id} className="p-6 px-10 flex justify-between items-center hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400">
                  <School size={24} />
                </div>
                <div>
                  <p className="font-black text-slate-800 text-lg leading-tight">{school.name}</p>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">
                    {school.students || 0} alumnos • {school.address || 'Ubicación pendiente'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-8">
                <span className="text-[11px] font-black uppercase text-slate-400 tracking-widest">{school.plan}</span>
                <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase border ${
                  school.status === 'activo' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-400 border-slate-100'
                }`}>
                  {school.status}
                </span>
              </div>
            </div>
          ))}
          {recentSchools.length === 0 && !loading && (
            <div className="p-20 text-center text-slate-300 font-bold italic">
              Aún no has registrado ningún colegio.
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

const StatCard = ({ title, value, trend, icon }) => (
  <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm flex justify-between items-center group hover:border-purple-500 transition-all duration-300">
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</p>
      <p className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{value}</p>
      <p className={`text-[9px] font-black px-2 py-1 rounded-lg inline-block ${value > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
        {trend}
      </p>
    </div>
    <div className="w-16 h-16 bg-slate-50 rounded-[24px] flex items-center justify-center text-slate-300 group-hover:bg-purple-50 group-hover:text-purple-600 transition-all duration-300">
      {icon}
    </div>
  </div>
);

export default MasterDashboard;