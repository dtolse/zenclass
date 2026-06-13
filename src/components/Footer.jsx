import React, { useState } from 'react';
import { Mail, Camera, Lock, School, ArrowRight, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/ZenClass.png';
import { db } from '../firebase'; // 👈 Añadido para buscar el colegio
import { collection, query, where, getDocs } from 'firebase/firestore';

const Footer = () => {
  const navigate = useNavigate();
  const [collabEmail, setCollabEmail] = useState('');
  const [loading, setLoading] = useState(false); // 👈 Añadido para el efecto de carga

  const handleCollabLogin = async (e) => {
    e.preventDefault();
    if (!collabEmail) return;

    setLoading(true);
    try {
      // 1. Buscamos el colegio que tiene este correo registrado
      const q = query(collection(db, "schools"), where("collabEmail", "==", collabEmail));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const schoolData = querySnapshot.docs[0].data();
        
        // 2. Creamos el slug (ej: "Paulo Freire" -> "paulofreire")
        const slug = schoolData.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
        
        // 3. Redirigimos al portal del colegio enviando los datos por state
        navigate(`/colaboradores/${slug}`, { 
          state: { email: collabEmail, schoolName: schoolData.name } 
        });
      } else {
        alert("Este correo no está vinculado a ningún establecimiento activo de ZenClass.");
      }
    } catch (error) {
      console.error(error);
      alert("Error al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer className="bg-white border-t border-purple-100 pt-24 pb-12 px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-20">
        
        {/* Columna 1: Brand */}
        <div className="col-span-1">
          <div className="flex items-center gap-3 mb-6">
            <img src={logo} alt="ZenClass" className="w-10 h-10 rounded-lg object-cover" />
            <span className="text-2xl font-black tracking-tighter text-zen-dark">ZenClass</span>
          </div>
          <p className="text-slate-500 font-medium leading-relaxed">
            Transformando la comunicación escolar en Chile con tecnología elegante y humana.
          </p>
        </div>

        {/* Columna 2: Nosotros */}
        <div className="space-y-4">
          <h4 className="font-black text-xs uppercase tracking-widest text-slate-400 mb-6">Nosotros</h4>
          <div className="flex flex-col gap-3 font-bold text-slate-600">
            <span onClick={() => navigate('/planes')} className="hover:text-zen-primary cursor-pointer transition-colors">Planes 2026</span>
            <span className="hover:text-zen-primary cursor-pointer transition-colors">Soporte Técnico</span>
            <span className="hover:text-zen-primary cursor-pointer transition-colors">Privacidad</span>
          </div>
        </div>

        {/* Columna 3: Colaboradores (El recuadro destacado CONECTADO) */}
        <div className="col-span-1 bg-slate-50 p-8 rounded-[32px] border border-slate-100 shadow-sm">
          <h4 className="font-black text-xl text-zen-dark mb-4 flex items-center gap-2">
            <School size={20} className="text-zen-primary" /> Colaboradores
          </h4>
          <p className="text-sm text-slate-500 font-medium mb-6">Ingresa tu correo para acceder al portal de tu establecimiento.</p>
          <form onSubmit={handleCollabLogin} className="space-y-3">
            <input 
              type="email" 
              required
              value={collabEmail}
              onChange={(e) => setCollabEmail(e.target.value)}
              placeholder="correo@colegio.cl"
              className="w-full p-4 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-zen-primary text-sm font-medium"
            />
            <button 
              disabled={loading}
              className="w-full bg-zen-dark text-white py-4 rounded-2xl font-black text-sm hover:bg-black transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <><ArrowRight size={16} /> INGRESAR</>}
            </button>
          </form>
        </div>

        {/* Columna 4: Contacto y Admin */}
        <div className="space-y-4">
          <h4 className="font-black text-xs uppercase tracking-widest text-slate-400 mb-6">Contacto</h4>
          <div className="flex flex-col gap-4 font-bold text-slate-600 text-sm">
            <p className="flex items-center gap-3"><Mail size={18} className="text-zen-primary" /> contacto@zenclass.cl</p>
            <p className="flex items-center gap-3"><Camera size={18} className="text-zen-primary" /> @zenclass.cl</p>
            
            <div className="pt-6 border-t border-slate-100 mt-2">
              <button 
                onClick={() => navigate('/master-login')}
                className="flex items-center gap-2 text-slate-400 hover:text-zen-dark transition-colors text-xs uppercase tracking-tighter cursor-pointer"
              >
                <Lock size={14} /> Acceso Administración
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-12 border-t border-slate-100 text-center">
        <p className="text-slate-400 font-bold text-xs">© 2026 ZenClass Software Educativo. Todos los derechos reservados. San Fernando, Chile.</p>
      </div>
    </footer>
  );
};

export default Footer;