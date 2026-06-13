import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, School, CreditCard, Users, 
  FileText, Receipt, LogOut 
} from 'lucide-react';
import logo from '../../assets/ZenClass.png';

const AdminLayout = ({ children, title }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/master-panel' },
    { icon: <School size={20} />, label: 'Colegios', path: '/master-panel/colegios' },
    { icon: <CreditCard size={20} />, label: 'Suscripciones', path: '/master-panel/suscripciones' },
    { icon: <Users size={20} />, label: 'Usuarios SAC', path: '/master-panel/usuarios-sac' }, // 👈 CORREGIDO: Coincide con App.jsx
    { icon: <FileText size={20} />, label: 'Cotizaciones', path: '/master-panel/cotizaciones' },
    { icon: <Receipt size={20} />, label: 'Facturación', path: '/master-panel/facturacion' },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans">
      {/* Sidebar Fijo */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col fixed h-full z-50">
        <div className="p-6 flex items-center gap-3">
          <img src={logo} alt="ZenClass" className="w-8 h-8 rounded-lg" />
          <div>
            <h1 className="text-lg font-black text-slate-800 leading-none">ZenClass</h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Panel de Administración</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer outline-none ${
                location.pathname === item.path 
                ? 'bg-purple-50 text-purple-600 shadow-sm shadow-purple-100' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <button 
            onClick={() => navigate('/')} 
            className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-red-500 font-bold text-sm transition-colors cursor-pointer"
          >
            <LogOut size={20} /> Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content (con margen para no quedar debajo del sidebar) */}
      <main className="flex-1 ml-64 p-10 overflow-y-auto">
        <header className="mb-10">
          <h2 className="text-4xl font-black text-slate-800 tracking-tight">{title}</h2>
          <p className="text-slate-500 font-bold text-sm mt-1">Gestiona tu sistema ZenClass</p>
        </header>
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;