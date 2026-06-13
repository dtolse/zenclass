import React, { useState, useEffect } from 'react';
import SchoolLayout from './SchoolLayout';
import { Users, CheckCircle2, Clock, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { db, auth } from '../../firebase';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

const SchoolDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [schoolId, setSchoolId] = useState(null);
  const [stats, setStats] = useState({
    totalStudents: 0,
    presentToday: 0,
    attendancePercentage: 0
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const id = userDoc.data().schoolId;
            setSchoolId(id);
            fetchDashboardData(id);
          }
        } catch (error) {
          console.error("Error en dashboard:", error);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchDashboardData = async (id) => {
    setLoading(true);
    try {
      // 1. Contar Total de Alumnos del colegio
      const qStudents = query(collection(db, "students"), where("schoolId", "==", id));
      const studentsSnap = await getDocs(qStudents);
      const total = studentsSnap.size;

      // 2. Contar Asistencias de HOY
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const qAttendance = query(
        collection(db, "access_logs"),
        where("schoolId", "==", id),
        where("type", "==", "ENTRADA"),
        where("timestamp", ">=", today)
      );
      const attendanceSnap = await getDocs(qAttendance);
      const present = attendanceSnap.size;

      setStats({
        totalStudents: total,
        presentToday: present,
        attendancePercentage: total > 0 ? Math.round((present / total) * 100) : 0
      });
    } catch (error) {
      console.error("Error cargando stats:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SchoolLayout title="Resumen del Día">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-40 bg-white border border-slate-100 rounded-[32px] animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* PANEL DE ESTADÍSTICAS RÁPIDAS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Card: Total Alumnos */}
              <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm flex items-center gap-6">
                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
                  <Users size={32} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Matrícula Total</p>
                  <h4 className="text-3xl font-black text-slate-800">{stats.totalStudents}</h4>
                </div>
              </div>

              {/* Card: Presentes Hoy */}
              <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm flex items-center gap-6">
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
                  <CheckCircle2 size={32} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Presentes Hoy</p>
                  <h4 className="text-3xl font-black text-slate-800">{stats.presentToday}</h4>
                </div>
              </div>

              {/* Card: Porcentaje */}
              <div className="bg-slate-900 p-8 rounded-[32px] shadow-xl flex items-center gap-6">
                <div className="w-16 h-16 bg-white/10 text-emerald-400 rounded-2xl flex items-center justify-center shrink-0">
                  <span className="font-black text-xl">{stats.attendancePercentage}%</span>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Rendimiento Diario</p>
                  <h4 className="text-3xl font-black text-white">Asistencia</h4>
                </div>
              </div>

            </div>

            {/* SECCIÓN INFERIOR: ACCESOS DIRECTOS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              <div className="bg-purple-600 p-10 rounded-[40px] text-white relative overflow-hidden group">
                <div className="relative z-10">
                  <h3 className="text-2xl font-black mb-2 text-white">Control de Portería</h3>
                  <p className="text-purple-100 font-medium mb-6 opacity-80">Inicia el escaneo de credenciales para el ingreso de hoy.</p>
                  <button className="bg-white text-purple-600 px-6 py-3 rounded-xl font-black text-sm flex items-center gap-2 hover:scale-105 transition-transform cursor-pointer">
                    ABRIR ESCÁNER <ArrowRight size={18} />
                  </button>
                </div>
                <Clock className="absolute -right-8 -bottom-8 text-white/10 w-48 h-48 rotate-12" />
              </div>

              <div className="bg-white p-10 rounded-[40px] border border-slate-200 flex flex-col justify-center">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-xl"><AlertCircle size={24} /></div>
                  <h3 className="text-xl font-black text-slate-800 text-white">Próximos Avisos</h3>
                </div>
                <p className="text-slate-500 font-medium leading-relaxed">
                  No hay notificaciones pendientes. El sistema está funcionando correctamente y los respaldos de asistencia están al día.
                </p>
              </div>

            </div>
          </>
        )}
      </div>
    </SchoolLayout>
  );
};

export default SchoolDashboard;