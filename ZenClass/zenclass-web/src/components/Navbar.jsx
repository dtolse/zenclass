import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import logo from '../assets/ZenClass.png';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogoClick = () => {
    // Si ya estamos en el home, subimos suavemente
    if (location.pathname === '/') {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    } else {
      // Si estamos en otra página, navegamos al home
      navigate('/');
    }
  };

  return (
    <nav className="flex items-center justify-between px-6 md:px-12 py-4 bg-white/90 backdrop-blur-md border-b border-purple-100 sticky top-0 z-50">
      <div 
        className="flex items-center gap-3 cursor-pointer group" 
        onClick={handleLogoClick}
      >
        <img 
          src={logo} 
          alt="ZenClass Logo" 
          className="w-12 h-12 rounded-xl object-cover shadow-sm group-hover:scale-105 transition-transform" 
        />
        <span className="text-2xl font-black tracking-tighter text-zen-dark group-hover:text-zen-primary transition-colors">
          ZenClass
        </span>
      </div>
      
      <div className="hidden md:flex items-center gap-10 font-bold text-slate-500">
        <button 
          onClick={() => navigate('/')} 
          className="hover:text-zen-primary transition-colors cursor-pointer outline-none"
        >
          Inicio
        </button>
        <button 
          onClick={() => navigate('/planes')} 
          className="hover:text-zen-primary transition-colors cursor-pointer outline-none"
        >
          Planes
        </button>
      </div>
    </nav>
  );
};

export default Navbar;