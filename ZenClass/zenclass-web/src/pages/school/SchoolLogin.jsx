import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom'; // 👈 Usaremos useParams
import { School as SchoolIcon, Mail, Lock, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { signInWithEmailAndPassword } from 'firebase/auth'; // 👈 Importamos el login real
import { db, auth } from '../../firebase';
import defaultLogo from '../../assets/ZenClass.png';

const SchoolLogin = () => {
  const navigate = useNavigate();
  const { schoolId } = useParams(); // 👈 Captura el ID desde la URL (ej: /login/0XTjz...)
  
  const [schoolData, setSchoolData] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(''); // 👈 Para mostrar si la clave está mala

  // 1. Cargar la identidad del colegio ANTES de loguear
  useEffect(() => {
    const fetchConfig = async () => {
      if (!schoolId) return;
      try {
        const docSnap = await getDoc(doc(db, "schools", schoolId));
        if (docSnap.exists()) {
          setSchoolData(docSnap.data());
        }
      } catch (error) { 
        console.error("Error cargando branding:", error); 
      }
    };
    fetchConfig();
  }, [schoolId]);

  // 2. LOGIN REAL CON FIREBASE
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Intentamos el login en Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      // Buscamos el perfil en la colección 'users' para verificar el rol
      const userDoc = await getDoc(doc(db, "users", uid));

      if (userDoc.exists()) {
        const userData = userDoc.data();
        
        // Redirección inteligente según el rol que configuramos en Firestore
        if (userData.role === 'admin_maestro') {
          navigate('/master-panel');
        } else {
          // Pablo caerá aquí e irá a su panel con sus módulos activos
          navigate('/panel');
        }
      } else {
        setError('No se encontró perfil de usuario en la base de datos.');
      }

    } catch (err) {
      console.error(err);
      // Traducción de errores comunes de Firebase
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        setError('Correo o contraseña incorrectos.');
      } else {
        setError('Error al intentar ingresar. Intenta nuevamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const schoolName = schoolData?.name || 'Portal ZenClass';

  return (
    <div className="min-h-screen flex font-sans bg-slate-50">
      
      {/* LADO IZQUIERDO: DINÁMICO */}
      <div 
        className="hidden lg:flex flex-col justify-between w-1/2 p-14 relative overflow-hidden"
        style={{
          backgroundColor: '#7c3aed',
          backgroundImage: schoolData?.bgUrl ? `url(${schoolData.bgUrl})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-purple-900/70 mix-blend-multiply"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 to-transparent"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-12">
            <div className="bg-white p-2 rounded-xl shadow-lg">
              <img src={schoolData?.logoUrl || defaultLogo} alt="Logo" className="w-10 h-10 object-contain" />
            </div>
            <span className="text-2xl font-black tracking-tight text-white">{schoolName}</span>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="text-5xl font-black text-white mb-6 leading-tight">Tu comunidad escolar en un solo lugar.</h2>
          <p className="text-lg text-purple-100 font-medium leading-relaxed opacity-90">
            Gestiona asistencia, matrículas y credenciales de forma inteligente.
          </p>
        </div>
      </div>

      {/* LADO DERECHO: FORMULARIO */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          
          <div className="w-16 h-16 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center mb-8 mx-auto lg:mx-0 shadow-inner">
            <SchoolIcon size={32} />
          </div>
          
          <h2 className="text-3xl font-black text-slate-800 mb-2">Bienvenido a<br/><span className="text-purple-600">{schoolName}</span></h2>
          <p className="text-slate-500 font-medium mb-10">Ingresa tus credenciales para continuar</p>

          {/* ALERTA DE ERROR */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 flex items-center gap-3 rounded-r-xl animate-in fade-in zoom-in duration-300">
              <AlertCircle size={20} />
              <p className="text-xs font-bold uppercase tracking-tight">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Correo Institucional</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-white border-2 border-slate-100 rounded-2xl outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-50 font-bold text-slate-700 transition-all"
                  placeholder="ejemplo@colegio.cl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center ml-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Contraseña</label>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-4 bg-white border-2 border-slate-100 rounded-2xl outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-50 font-bold text-slate-700 transition-all"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-600 transition-colors">
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button disabled={loading} className="w-full bg-purple-600 text-white py-4 rounded-2xl font-black text-sm hover:bg-purple-700 transition-all shadow-lg shadow-purple-200 flex items-center justify-center gap-2 mt-4 cursor-pointer disabled:opacity-50">
              {loading ? <Loader2 size={20} className="animate-spin" /> : 'INGRESAR AL PORTAL'}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};

export default SchoolLogin;