import React, { useState, useEffect } from 'react';
import SchoolLayout from './SchoolLayout';
import { Calendar as CalendarIcon, Users, CheckCircle2, AlertCircle, Loader2, Clock, Sun, Sunset, Moon } from 'lucide-react';
import { db } from '../../firebase';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';

const SchoolCalendario = () => {
  const [loading, setLoading] = useState(true);
  const [schoolData, setSchoolData] = useState(null);
  const [stats, setStats] = useState({
    totalAlumnos: 0,
    presentesHoy: 0,
    porcentaje: 0,
    porJornada: {
      manana: { total: 0, presentes: 0, pct: 0 },
      tarde: { total: 0, presentes: 0, pct: 0 },
      noche: { total: 0, presentes: 0, pct: 0 }
    }
  });

  const SCHOOL_ID = "colegio_demo_id";

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. Traemos la configuración del colegio (Jornadas activas)
        const schoolSnap = await getDoc(doc(db, "schools", SCHOOL_ID));
        const sData = schoolSnap.data();
        setSchoolData(sData);

        // 2. Traemos TODOS los alumnos del colegio
        const qAlumnos = query(collection(db, "students"), where("schoolId", "==", SCHOOL_ID));
        const snapAlumnos = await getDocs(qAlumnos);
        const listaAlumnos = snapAlumnos.docs.map(doc => doc.data());

        // 3. Traemos las asistencias de HOY (usando un rango de fecha)
        const hoyStart = new Date(); hoyStart.setHours(0,0,0,0);
        const hoyEnd = new Date(); hoyEnd.setHours(23,59,59,999);

        const qAsistencia = query(
          collection(db, "access_logs"), 
          where("schoolId", "==", SCHOOL_ID),
          where("type", "==", "ENTRADA"),
          where("timestamp", ">=", hoyStart),
          where("timestamp", "<=", hoyEnd)
        );
        const snapAsistencia = await getDocs(qAsistencia);
        const logsHoy = snapAsistencia.docs.map(doc => doc.data());

        // --- CÁLCULOS MATEMÁTICOS ---
        const rutsPresentes = new Set(logsHoy.map(log => log.studentId)); // Usamos Set para no contar duplicados
        
        let rawStats = {
          totalAlumnos: listaAlumnos.length,
          presentesHoy: rutsPresentes.size,
          porJornada: {
            manana: { total: 0, presentes: 0 },
            tarde: { total: 0, presentes: 0 },
            noche: { total: 0, presentes: 0 }
          }
        };

        listaAlumnos.forEach(alumno => {
          const j = alumno.jornada || 'manana';
          if (rawStats.porJornada[j]) {
            rawStats.porJornada[j].total++;
            if (rutsPresentes.has(alumno.rut)) {
              rawStats.porJornada[j].presentes++;
            }
          }
        });

        // Calculamos porcentajes finales
        setStats({
          totalAlumnos: rawStats.totalAlumnos,
          presentesHoy: rawStats.presentesHoy,
          porcentaje: rawStats.totalAlumnos > 0 ? Math.round((rawStats.presentesHoy / rawStats.totalAlumnos) * 100) : 0,
          porJornada: {
            manana: { 
              ...rawStats.porJornada.manana, 
              pct: rawStats.porJornada.manana.total > 0 ? Math.round((rawStats.porJornada.manana.presentes / rawStats.porJornada.manana.total) * 100) : 0 
            },
            tarde: { 
              ...rawStats.porJornada.tarde, 
              pct: rawStats.porJornada.tarde.total > 0 ? Math.round((rawStats.porJornada.tarde.presentes / rawStats.porJornada.tarde.total) * 100) : 0 
            },
            noche: { 
              ...rawStats.porJornada.noche, 
              pct: rawStats.porJornada.noche.total > 0 ? Math.round((rawStats.porJornada.noche.presentes / rawStats.porJornada.noche.total) * 100) : 0 
            }
          }
        });

      } catch (error) {
        console.error("Error cargando calendario:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <SchoolLayout title="Calendario y Asistencia">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {loading ? (
          <div className="p-20 text-center"><Loader2 className="animate-spin mx-auto text-purple-600" size={48} /></div>
        ) : (
          <>
            {/* TARJETA MAESTRA: RESUMEN DEL DÍA */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="lg:col-span-1 bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl"><CheckCircle2 size={24}/></div>
                    <h4 className="font-black text-slate-800 text-xl tracking-tight">Asistencia Hoy</h4>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-6xl font-black text-slate-900">{stats.porcentaje}%</span>
                    <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Global</span>
                  </div>
                </div>
                <div className="mt-8 pt-6 border-t border-slate-50 flex justify-between items-center">
                  <div className="flex items-center gap-2 text-slate-500 font-bold text-sm">
                    <Users size={16}/> {stats.presentesHoy} / {stats.totalAlumnos} Alumnos
                  </div>
                  <div className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-black uppercase tracking-tighter">
                    En Tiempo Real
                  </div>
                </div>
              </div>

              {/* DESGLOSE POR JORNADAS */}
              <div className="lg:col-span-2 bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
                <h4 className="font-black text-slate-800 text-lg mb-6 flex items-center gap-2">
                  <Clock size={18} className="text-purple-600" /> Rendimiento por Jornada
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* JORNADA MAÑANA */}
                  <div className="p-6 rounded-[24px] bg-amber-50/50 border border-amber-100 flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-amber-600 font-black text-xs uppercase tracking-widest">
                      <Sun size={16}/> Mañana
                    </div>
                    <div className="text-3xl font-black text-slate-800">{stats.porJornada.manana.pct}%</div>
                    <div className="w-full bg-amber-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-full transition-all duration-1000" style={{ width: `${stats.porJornada.manana.pct}%` }}></div>
                    </div>
                  </div>

                  {/* JORNADA TARDE */}
                  <div className="p-6 rounded-[24px] bg-orange-50/50 border border-orange-100 flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-orange-600 font-black text-xs uppercase tracking-widest">
                      <Sunset size={16}/> Tarde
                    </div>
                    <div className="text-3xl font-black text-slate-800">{stats.porJornada.tarde.pct}%</div>
                    <div className="w-full bg-orange-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-orange-500 h-full transition-all duration-1000" style={{ width: `${stats.porJornada.tarde.pct}%` }}></div>
                    </div>
                  </div>

                  {/* JORNADA NOCHE */}
                  <div className="p-6 rounded-[24px] bg-indigo-50/50 border border-indigo-100 flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-indigo-600 font-black text-xs uppercase tracking-widest">
                      <Moon size={16}/> Noche
                    </div>
                    <div className="text-3xl font-black text-slate-800">{stats.porJornada.noche.pct}%</div>
                    <div className="w-full bg-indigo-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-indigo-600 h-full transition-all duration-1000" style={{ width: `${stats.porJornada.noche.pct}%` }}></div>
                    </div>
                  </div>

                </div>
              </div>

            </div>

            {/* AQUÍ IRÁ TU CALENDARIO DE EVENTOS POSTERIORMENTE */}
            <div className="bg-white p-12 rounded-[32px] border border-slate-200 shadow-sm text-center">
              <CalendarIcon size={48} className="mx-auto text-slate-100 mb-4" />
              <h3 className="text-xl font-black text-slate-800">Calendario Académico</h3>
              <p className="text-slate-400 font-medium">Próximamente: Gestión de pruebas, feriados y eventos del colegio.</p>
            </div>
          </>
        )}

      </div>
    </SchoolLayout>
  );
};

export default SchoolCalendario;