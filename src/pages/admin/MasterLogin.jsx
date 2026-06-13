import React, { useState } from 'react';
import { auth } from '../../firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, Loader2 } from 'lucide-react';
import logo from '../../assets/ZenClass.png';

const MasterLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const ADMIN_AUTORIZADOS = [
    'test@admin.cl', 
    'hola@zenclass.cl',
    'dtolse@zenclass.cl'
  ];

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      if (ADMIN_AUTORIZADOS.includes(user.email.toLowerCase())) {
        navigate('/master-panel');
      } else {
        await auth.signOut();
        alert("Acceso denegado: Tu correo no está en la lista de administradores.");
      }
    } catch (error) {
      console.error("Error completo de Firebase:", error.code);
      
      // Mensajes específicos para debuggear
      switch (error.code) {
        case 'auth/invalid-credential':
          alert("Credenciales incorrectas. Revisa el correo y la contraseña.");
          break;
        case 'auth/user-not-found':
          alert("El usuario no existe en Firebase. Créalo en la consola.");
          break;
        case 'auth/wrong-password':
          alert("Contraseña incorrecta.");
          break;
        case 'auth/operation-not-allowed':
          alert("¡ERROR CRÍTICO! Debes habilitar 'Correo/Contraseña' en la pestaña Sign-in Method de Firebase.");
          break;
        default:
          alert("Error: " + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 font-sans text-slate-900">
      <div className="bg-white w-full max-w-md rounded-[40px] p-10 shadow-2xl">
        <div className="flex flex-col items-center mb-10 text-center">
          <div className="w-16 h-16 bg-purple-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
            <img src={logo} alt="Z" className="w-10 h-10 object-cover rounded-lg" />
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">ZenClass Master</h1>
          <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Panel de Control Global</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Email de Dueño</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
              <input 
                required
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="test@admin.cl"
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Clave Maestra</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
              <input 
                required
                type={showPassword ? "text" : "password"} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 font-medium"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button 
            disabled={loading}
            className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black text-lg hover:bg-black transition-all flex items-center justify-center gap-3 cursor-pointer"
          >
            {loading ? <Loader2 className="animate-spin" /> : 'INGRESAR'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default MasterLogin;