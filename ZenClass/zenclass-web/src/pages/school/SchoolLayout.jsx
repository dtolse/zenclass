import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, BookOpen, Calendar, LogOut, Settings, 
  ScanFace, ChevronDown, ChevronUp, Loader2, ClipboardCheck, 
  UserCheck 
} from 'lucide-react';
import defaultLogo from '../../assets/ZenClass.png';
import { db, auth } from '../../firebase'; // 👈 Asegúrate de importar 'auth'
import { doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

const SchoolLayout = ({ children, title }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [schoolData, setSchoolData] = useState(null);

  useEffect(() => {
    // Escuchamos quién está logueado
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // 1. Buscamos el perfil del usuario para saber a qué colegio pertenece
          const userDoc = await getDoc(doc(db, "users", user.uid));
          
          if (userDoc.exists() && userDoc.data().schoolId) {
            const schoolId = userDoc.data().schoolId;
            
            // 2. Con el ID del colegio, traemos su configuración (módulos, logo, etc.)
            const schoolSnap = await getDoc(doc(db, "schools", schoolId));
            
            if (schoolSnap.exists()) {
              setSchoolData({ id: schoolId, ...schoolSnap.data() });
            } else {
              console.error("Colección 'schools' no tiene el ID:", schoolId);
            }
          } else {
            console.warn("El usuario no tiene un 'schoolId' asignado.");
            // Opcional: navigate('/login');
          }
        } catch (error) {
          console.error("Error en el túnel de datos SaaS:", error);
        } finally {
          setLoading(false);
        }
      } else {
        // Si no hay nadie logueado, al login
        navigate('/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // El resto de la lógica de menuItems se mantiene igual...
  const menuItems = [
    { icon: <LayoutDashboard size={20} />, label: 'Inicio', path: '/panel' },
    { icon: <Users size={20} />, label: 'Usuarios y Roles', path: '/panel/usuarios', moduleId: 'usuarios_roles' },
    { icon: <UserCheck size={20} />, label: 'Matrículas', path: '/panel/matriculas', moduleId: 'matriculas' },
    { icon: <ScanFace size={20} />, label: 'Control Acceso', path: '/panel/control-acceso', moduleId: 'control_acceso' },
    { icon: <ClipboardCheck size={20} />, label: 'Asistencia', path: '/panel/asistencia', moduleId: 'asistencia' },
    { icon: <BookOpen size={20} />, label: 'Asignaturas', path: '/panel/asignaturas', moduleId: 'asignaturas' },
    { icon: <Calendar size={20} />, label: 'Calendario', path: '/panel/calendario', moduleId: 'calendario' },
  ];

  const visibleMenuItems = menuItems.filter(item => {
    if (!item.moduleId) return true;
    return schoolData?.modules?.[item.moduleId] === true;
  });

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col fixed h-full z-50">
        
        {/* Cabecera del Sidebar */}
        <div className="p-6 flex items-center gap-3 border-b border-slate-50">
          <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center p-1 overflow-hidden shrink-0">
            {loading ? (
              <div className="w-full h-full bg-slate-100 animate-pulse" />
            ) : (
              <img src={schoolData?.logoUrl || defaultLogo} alt="Logo" className="w-full h-full object-contain" />
            )}
          </div>
          <div className="min-w-0">
            {loading ? (
              <div className="h-4 w-24 bg-slate-100 animate-pulse rounded" />
            ) : (
              <h1 className="text-base font-black text-slate-800 leading-tight truncate">
                {schoolData?.schoolName || 'Mi Colegio'}
              </h1>
            )}
            <p className="text-[9px] text-purple-600 font-black uppercase tracking-widest mt-0.5">Portal Educativo</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {loading ? (
            <div className="space-y-4">
              {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-50 animate-pulse rounded-2xl" />)}
            </div>
          ) : (
            visibleMenuItems.map((item) => (
              <button 
                key={item.path} 
                onClick={() => navigate(item.path)} 
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm transition-all cursor-pointer outline-none ${ location.pathname === item.path ? 'bg-purple-600 text-white shadow-md shadow-purple-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800' }`}
              >
                {item.icon} {item.label}
              </button>
            ))
          )}
        </nav>

        {/* Zona inferior */}
        <div className="p-4 border-t border-slate-100 space-y-1">
          {!loading && (schoolData?.modules?.usuarios_roles || schoolData?.modules?.credenciales) && (
            <div className="flex flex-col">
              <button onClick={() => setIsConfigOpen(!isConfigOpen)} className={`w-full flex items-center justify-between px-4 py-3 font-bold text-sm transition-colors cursor-pointer rounded-2xl ${ isConfigOpen || location.pathname.includes('/panel/configuracion') ? 'text-slate-800 bg-slate-50' : 'text-slate-400 hover:text-slate-800 hover:bg-slate-50' }`}>
                <div className="flex items-center gap-3"><Settings size={20} className={isConfigOpen ? 'text-purple-600' : ''} /> Configuración</div>
                {isConfigOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {isConfigOpen && (
                <div className="pl-12 pr-2 py-2 space-y-1">
                  <button onClick={() => navigate('/panel/configuracion')} className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${ location.pathname === '/panel/configuracion' ? 'text-purple-700 bg-purple-50' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100' }`}>
                    Portal y Credenciales
                  </button>
                </div>
              )}
            </div>
          )}
          <button 
            onClick={() => { auth.signOut(); navigate('/login'); }} 
            className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-red-500 font-bold text-sm transition-colors cursor-pointer rounded-2xl hover:bg-red-50 mt-2"
          >
            <LogOut size={20} /> Cerrar Sesión
          </button>
        </div>
      </aside>

      <main className="flex-1 ml-64 p-10 overflow-y-auto">
        <header className="mb-10"><h2 className="text-3xl font-black text-slate-800 tracking-tight">{title}</h2></header>
        {children}
      </main>
    </div>
  );
};

export default SchoolLayout;