import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { 
  LayoutDashboard, BookOpen, Calendar, LogOut, Settings, 
  ScanFace, ChevronDown, ChevronUp, Loader2, ClipboardCheck, 
  UserCheck, History, ShieldAlert, Briefcase, GraduationCap, ChevronRight
} from 'lucide-react';
import defaultLogo from '../../assets/ZenClass.png';
import { db, auth } from '../../firebase'; 
import { doc, getDoc, onSnapshot } from 'firebase/firestore'; 
import { onAuthStateChanged } from 'firebase/auth';

const SchoolLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [schoolData, setSchoolData] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [openSubMenus, setOpenSubMenus] = useState({});

  useEffect(() => {
    let unsubscribeSchool = () => {}; 

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const userData = userDoc.data();
            setUserProfile(userData); 
            const schoolId = userData.schoolId;

            unsubscribeSchool = onSnapshot(doc(db, "schools", schoolId), (schoolSnap) => {
              if (schoolSnap.exists()) {
                setSchoolData({ id: schoolId, ...schoolSnap.data() });
              }
              setLoading(false);
            }, (error) => {
              console.error("Error escuchando cambios de escuela:", error);
              setLoading(false);
            });

          } else {
            setLoading(false);
          }
        } catch (error) { 
          console.error("Error en layout:", error); 
          setLoading(false); 
        }
      } else {
        navigate('/login');
      }
    });

    return () => {
      unsubscribeAuth();
      unsubscribeSchool();
    };
  }, [navigate]);

  const toggleSubMenu = (label) => {
    setOpenSubMenus(prev => ({ ...prev, [label]: !prev[label] }));
  };

  const menuItems = [
    { icon: <LayoutDashboard size={20} />, label: 'Inicio', path: '/panel', alwaysShow: true },
    { 
      icon: <ScanFace size={20} />, label: 'Control de Accesos', permisoId: 'control_acceso',
      subItems: [
        { label: 'Registro de Accesos', path: '/panel/control-acceso', moduloRequerido: 'control_acceso' },
        { label: 'Gestión Credenciales', path: '/panel/credenciales', moduloRequerido: 'credenciales' },
        { label: 'Salidas Educativas', path: '/panel/salidas-educativas', moduloRequerido: 'control_acceso' },
        // 👈 NUEVO: Lo agregamos al menú lateral. Requerirá que el colegio tenga 'asistencia' (portería) habilitada.
        { label: 'Justificativos y Licencias', path: '/panel/justificativos', moduloRequerido: 'asistencia' },
      ]
    },
    { 
      icon: <UserCheck size={20} />, label: 'Secretaría y Matrícula', permisoId: 'matriculas',
      subItems: [
        { label: 'Directorio Estudiantes', path: '/panel/estudiantes', moduloRequerido: 'matriculas' },
        { label: 'Matricular Alumno', path: '/panel/matricula', moduloRequerido: 'matriculas' },
        { label: 'Libro de Matrícula', path: '/panel/libro-matricula', moduloRequerido: 'libro_matricula' },
        { label: 'Cambios de Curso', path: '/panel/cambios-curso', moduloRequerido: 'matriculas' },
        { label: 'Proceso de Retiro', path: '/panel/retiros', moduloRequerido: 'matriculas' },
        { label: 'Certificados', path: '/panel/certificados', moduloRequerido: 'certificados' },
      ]
    },
    { icon: <ShieldAlert size={20} />, label: 'Convivencia Escolar', path: '/panel/convivencia', permisoId: 'convivencia', moduloRequerido: 'convivencia' }, 
    { icon: <Briefcase size={20} />, label: 'Trabajadores', path: '/panel/trabajadores', permisoId: 'trabajadores', moduloRequerido: 'profesionales' },
    { icon: <History size={20} />, label: 'Bitácora', path: '/panel/bitacora', permisoId: 'bitacora', moduloRequerido: 'comunicacion' }, 
    { icon: <BookOpen size={20} />, label: 'Asignaturas', path: '/panel/asignaturas', permisoId: 'asignaturas', moduloRequerido: 'asignaturas' },
    { icon: <Calendar size={20} />, label: 'Calendario', path: '/panel/calendario', permisoId: 'calendario', moduloRequerido: 'calendario' },
  ];

  const visibleMenuItems = menuItems.map(item => {
    if (item.subItems) {
      const filteredSubItems = item.subItems.filter(sub => {
        return schoolData?.modules?.[sub.moduloRequerido] === true;
      });
      return { ...item, subItems: filteredSubItems };
    }
    return item;
  }).filter(item => {
    if (item.alwaysShow) return true;
    
    if (item.subItems) {
      if (item.subItems.length === 0) return false;
    } else {
      if (item.moduloRequerido && schoolData?.modules?.[item.moduloRequerido] !== true) {
        return false;
      }
    }

    if (userProfile?.role === 'staff' && item.permisoId) {
      if (item.permisoId === 'trabajadores') return userProfile.permisos?.trabajadores === true || userProfile.permisos?.usuarios === true;
      return userProfile.permisos?.[item.permisoId] === true;
    }

    return true;
  });

  const showConfig = !loading && userProfile?.role !== 'staff' && (schoolData?.modules?.usuarios_roles || schoolData?.modules?.credenciales);

  const getPageTitle = (pathname) => {
    if (pathname.includes('/panel/estudiantes')) return "Directorio de Estudiantes";
    if (pathname.includes('/panel/trabajadores')) return "Trabajadores";
    if (pathname.includes('/panel/matricula')) return "Matricular Alumno";
    if (pathname.includes('/panel/control-acceso')) return "Portería (Control de Acceso)";
    if (pathname.includes('/panel/credenciales')) return "Gestión de Credenciales";
    if (pathname.includes('/panel/configuracion')) return "Configuración del Establecimiento";
    if (pathname.includes('/panel/bitacora')) return "Bitácora de Comunicaciones";
    if (pathname.includes('/panel/convivencia')) return "Convivencia Escolar";
    if (pathname.includes('/panel/asignaturas')) return "Asignaturas";
    if (pathname.includes('/panel/calendario')) return "Calendario y Asistencia";
    // 👈 NUEVO: Nombre del título de la barra superior
    if (pathname.includes('/panel/justificativos')) return "Justificativos de Inasistencia";
    return "Resumen del Día";
  };

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col fixed h-full z-50">
        <div className="p-6 flex items-center gap-3 border-b border-slate-50">
          <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center p-1 overflow-hidden shrink-0">
            {loading ? <div className="w-full h-full bg-slate-100 animate-pulse" /> : <img src={schoolData?.logoUrl || defaultLogo} alt="Logo" className="w-full h-full object-contain" />}
          </div>
          <div className="min-w-0">
            {loading ? <div className="h-4 w-24 bg-slate-100 animate-pulse rounded" /> : <h1 className="text-base font-black text-slate-800 leading-tight truncate">{schoolData?.schoolName || schoolData?.name || 'Mi Colegio'}</h1>}
            <p className="text-[9px] text-purple-600 font-black uppercase tracking-widest mt-0.5">{userProfile?.role === 'staff' ? 'Portal Docente' : 'Portal Educativo'}</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="space-y-4">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-50 animate-pulse rounded-2xl" />)}</div>
          ) : (
            visibleMenuItems.map((item) => (
              <div key={item.label} className="flex flex-col">
                {item.subItems ? (
                  <>
                    <button onClick={() => toggleSubMenu(item.label)} className={`w-full flex items-center justify-between px-4 py-3 font-bold text-sm transition-colors cursor-pointer rounded-2xl ${openSubMenus[item.label] || item.subItems.some(sub => location.pathname === sub.path) ? 'text-purple-700 bg-purple-50' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>
                      <div className="flex items-center gap-3">{item.icon} {item.label}</div>
                      {openSubMenus[item.label] || item.subItems.some(sub => location.pathname === sub.path) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>
                    {(openSubMenus[item.label] || item.subItems.some(sub => location.pathname === sub.path)) && (
                      <div className="pl-11 pr-2 py-1 space-y-1 my-1">
                        {item.subItems.map(subItem => (
                          <button key={subItem.path} onClick={() => navigate(subItem.path)} className={`w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-bold transition-all cursor-pointer ${location.pathname === subItem.path ? 'text-purple-700 bg-purple-100 shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}>
                            {subItem.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <button onClick={() => navigate(item.path)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm transition-all cursor-pointer outline-none mt-1 ${location.pathname === item.path ? 'bg-purple-600 text-white shadow-md shadow-purple-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>
                    {item.icon} {item.label}
                  </button>
                )}
              </div>
            ))
          )}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-1 bg-white">
          {showConfig && (
            <button onClick={() => navigate('/panel/configuracion')} className={`w-full flex items-center gap-3 px-4 py-3 font-bold text-sm transition-colors cursor-pointer rounded-2xl ${location.pathname === '/panel/configuracion' ? 'text-purple-700 bg-purple-50' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}>
              <Settings size={20} className={location.pathname === '/panel/configuracion' ? 'text-purple-600' : ''} /> Configuración
            </button>
          )}
          <button onClick={() => { auth.signOut(); navigate('/login'); }} className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-red-500 font-bold text-sm transition-colors cursor-pointer rounded-2xl hover:bg-red-50 mt-2">
            <LogOut size={20} /> Cerrar Sesión
          </button>
        </div>
      </aside>

      <main className="flex-1 ml-64 p-10 overflow-y-auto">
        <header className="mb-10"><h2 className="text-3xl font-black text-slate-800 tracking-tight">{getPageTitle(location.pathname)}</h2></header>
        <Outlet />
      </main>
    </div>
  );
};

export default SchoolLayout;