import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import CotizarModal from '../../components/CotizarModal';

const Planes = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("");
  
  // Estado para manejar qué tarjeta tiene el color morado (por defecto la Pro: index 1)
  const [activeIndex, setActiveIndex] = useState(1);

  const plans = [
    {
      name: "Básico",
      price: "$80.000",
      period: "/mes por colegio",
      desc: "Ideal para colegios pequeños que inician su digitalización.",
      features: ["Asistencia mediante QR", "Reportes básicos mensual", "Soporte vía email", "App para apoderados"],
    },
    {
      name: "Pro",
      price: "$150.000",
      period: "/mes por colegio",
      desc: "Nuestra solución más completa para alta demanda.",
      features: ["Todo lo del Básico", "Notificaciones push ilimitadas", "Analíticas en tiempo real", "Soporte prioritario 24/7"],
    },
    {
      name: "Elite",
      price: "Personalizado",
      period: "",
      desc: "Para corporaciones educativas y holdings.",
      features: ["Todo lo del Pro", "API personalizada", "Servidor dedicado", "Branding blanco"],
    }
  ];

  const handleOpenModal = (e, name) => {
    e.stopPropagation(); // Evita que al tocar el botón se dispare el click de la tarjeta
    setSelectedPlan(name);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-10 px-8">
        <div className="max-w-7xl mx-auto text-center mb-12">
          <h1 className="text-5xl md:text-7xl font-black mb-4 tracking-tight text-zen-dark">
            Nuestros Planes
          </h1>
          <p className="text-xl text-slate-600 font-medium max-w-2xl mx-auto">
            Selecciona el plan de tu interés y solicita una cotización formal.
          </p>
        </div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 items-center h-full">
          {plans.map((plan, i) => {
            const isActive = i === activeIndex;
            
            return (
              <div 
                key={i} 
                onClick={() => setActiveIndex(i)} // Al tocar la tarjeta, se vuelve la activa (morada)
                className={`relative p-10 rounded-[40px] border cursor-pointer transition-all duration-500 transform 
                ${isActive 
                  ? 'bg-zen-dark text-white border-zen-dark scale-105 shadow-2xl py-14' 
                  : 'bg-white text-zen-dark border-slate-200 shadow-sm hover:scale-102 hover:shadow-lg'
                } 
                hover:-translate-y-2`} // Hace que "crezca" y suba un poco al pasar el mouse
              >
                {isActive && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-zen-primary text-white px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest shadow-lg animate-in fade-in zoom-in duration-300">
                    Seleccionado
                  </div>
                )}
                
                <h3 className="text-2xl font-black mb-2">{plan.name}</h3>
                <p className={`text-sm mb-6 font-medium transition-colors ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                  {plan.desc}
                </p>

                <div className="mb-10 flex items-baseline gap-1">
                  <span className={`text-5xl font-black tracking-tighter transition-colors ${isActive ? 'text-white' : 'text-zen-primary'}`}>
                    {plan.price}
                  </span>
                  <span className={`font-bold text-sm opacity-60 ml-2 transition-colors ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                    {plan.period}
                  </span>
                </div>

                <ul className="space-y-4 mb-12">
                  {plan.features.map((f, j) => (
                    <li key={j} className="flex items-start gap-3 font-bold text-sm">
                      <CheckCircle2 size={18} className={isActive ? 'text-zen-accent' : 'text-zen-primary'} />
                      <span className={isActive ? 'text-slate-100' : 'text-slate-700'}>{f}</span>
                    </li>
                  ))}
                </ul>

                <button 
                  onClick={(e) => handleOpenModal(e, plan.name)}
                  className={`w-full py-5 rounded-2xl font-black text-lg transition-all active:scale-95 cursor-pointer ${
                    isActive 
                    ? 'bg-zen-gradient text-white hover:opacity-90 shadow-xl' 
                    : 'bg-zen-dark text-white hover:bg-black'
                  }`}
                >
                  COTIZAR
                </button>
              </div>
            );
          })}
        </div>
      </main>

      <Footer />

      <CotizarModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        planName={selectedPlan} 
      />
    </div>
  );
};

export default Planes;