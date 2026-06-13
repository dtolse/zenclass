import React, { useState, useEffect } from 'react';
import { ShieldCheck, Zap, MessageSquare, BarChart3, ChevronDown, ArrowRight, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

// Step 1: Importamos los 3 PNGs por separado
import appMockup1 from '../../assets/appMockup1.png'; // Dashboard
import appMockup2 from '../../assets/appMockup2.png'; // Asistencia
import appMockup3 from '../../assets/appMockup3.png'; // Notificaciones

// Definición de las pantallas del slider (fuera del componente para optimizar)
const appSlides = [
  {
    id: 1,
    title: "RESUMEN DE HOY", // Mantenemos los titulares originales
    desc: "Panel principal con el greeting '¡Hola, Carmen!' y resumen rápido de asistencia diaria.",
    img: appMockup1
  },
  {
    id: 2,
    title: "CONTROL DE ASISTENCIA",
    desc: "Registro cronológico de asistencia, atrasos violetas y ausencias justificadas.",
    img: appMockup2
  },
  {
    id: 3,
    title: "NOTIFICACIONES IMPORTANTE",
    desc: "Feed de mensajes críticos de inspectoria, secretaría y profesores en tiempo real.",
    img: appMockup3
  }
];

const Home = () => {
  const navigate = useNavigate();
  const [activeFaq, setActiveFaq] = useState(null);

  // Step 2: Estado para controlar el slider activo
  const [activeSlide, setActiveSlide] = useState(0);

  const faqs = [
    { q: "¿Es difícil de implementar en mi colegio?", a: "Para nada. ZenClass está diseñado para estar operativo en menos de 48 horas. Nosotros nos encargamos de la carga inicial de datos." },
    { q: "¿Los apoderados deben pagar por la App?", a: "No. La aplicación es totalmente gratuita para los padres y apoderados de los colegios que contratan ZenClass." },
    { q: "¿Qué pasa si mi colegio no tiene buena conexión a internet?", a: "ZenClass cuenta con un sistema híbrido que permite registrar asistencia offline y sincronizarla automáticamente cuando vuelva la conexión." }
  ];

  // Step 3: Efecto para auto-reproducir el slider (cada 5 segundos)
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % appSlides.length);
    }, 5000); // 5000ms = 5 segundos

    // Limpieza del intervalo al desmontar el componente
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 scroll-smooth flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* --- HERO SECTION --- */}
        <header className="relative overflow-hidden pt-32 pb-32">
          <div className="max-w-7xl mx-auto px-8 flex flex-col items-center text-center relative z-10">
            <div className="inline-flex items-center gap-2 bg-purple-100 text-zen-primary px-6 py-2 rounded-full text-sm font-black mb-8 border border-purple-200 uppercase tracking-widest">
              <Zap size={14} fill="currentColor" /> Versión 2026
            </div>
            <h1 className="text-5xl md:text-8xl font-black text-zen-dark tracking-tight mb-8 leading-[0.9]">
              Gestión escolar <br />
              <span className="bg-zen-gradient bg-clip-text text-transparent">ahora es Zen.</span>
            </h1>
            <p className="text-xl md:text-2xl text-slate-600 max-w-3xl mb-12 font-medium leading-relaxed">
              La plataforma definitiva para digitalizar tu colegio con la elegancia y calma que tu equipo merece.
            </p>
            <button 
              onClick={() => navigate('/planes')} 
              className="bg-zen-gradient text-white px-12 py-6 rounded-3xl font-black text-xl shadow-2xl shadow-purple-200 hover:scale-105 transition-all active:scale-95 cursor-pointer"
            >
              Explorar Planes
            </button>
          </div>
          
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-0 opacity-40 pointer-events-none">
             <div className="absolute top-20 left-10 w-72 h-72 bg-purple-300 rounded-full blur-[120px]"></div>
             <div className="absolute bottom-10 right-10 w-96 h-96 bg-violet-400 rounded-full blur-[120px]"></div>
          </div>
        </header>

        {/* --- FEATURES SECTION --- */}
        <section id="features" className="bg-white py-32 border-y border-purple-50">
          <div className="max-w-7xl mx-auto px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<ShieldCheck size={40} className="text-zen-primary" />} 
              title="Seguridad Zen" 
              desc="Encriptación total de datos para la tranquilidad de tu comunidad escolar." 
            />
            <FeatureCard 
              icon={<MessageSquare size={40} className="text-violet-500" />} 
              title="Comunicación" 
              desc="Avisos instantáneos al celular de los apoderados en tiempo real." 
            />
            <FeatureCard 
              icon={<BarChart3 size={40} className="text-purple-600" />} 
              title="Analíticas" 
              desc="Reportes automáticos de asistencia con un solo clic para directivos." 
            />
          </div>
        </section>

        {/* --- MOBILE APP SHOWCASE (NUEVO REDISEÑO CON SLIDER) --- */}
        <section id="app" className="py-24 px-8 bg-slate-50 border-b border-purple-50">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            
            {/* Columna Izquierda: Texto y Botones */}
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 bg-violet-100 text-zen-secondary px-5 py-2 rounded-full text-xs font-black uppercase tracking-wider">
                <Users size={14}/> Para Padres y Apoderados
              </div>
              <h2 className="text-4xl md:text-6xl font-black text-zen-dark tracking-tight leading-tight">
                El colegio de sus hijos, <br/> <span className="text-zen-primary">en su bolsillo.</span>
              </h2>
              <p className="text-xl text-slate-600 font-medium leading-relaxed">
                Con la App ZenClass, los apoderados reciben notificaciones en tiempo real sobre asistencia, atrasos, eventos y comunicaciones importantes, directamente en su celular. Simple, rápido y seguro.
              </p>
              
              {/* Botones de Descarga */}
              <div className="flex flex-wrap gap-4 pt-6">
                <a href="https://play.google.com/store" target="_blank" rel="noopener noreferrer" className="hover:scale-105 transition-transform cursor-pointer shadow-lg shadow-black/5 rounded-xl">
                  <img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Get it on Google Play" className="h-16"/>
                </a>
                <a href="https://www.apple.com/app-store" target="_blank" rel="noopener noreferrer" className="hover:scale-105 transition-transform cursor-pointer shadow-lg shadow-black/5 rounded-xl">
                  <img src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" alt="Download on the App Store" className="h-16"/>
                </a>
              </div>
            </div>

            {/* Columna Derecha: EL NUEVO SLIDER DINÁMICO */}
            <div className="relative p-6 bg-white rounded-3xl shadow-zen border border-purple-50 overflow-hidden">
              
              {/* Slider Track Container (Overflow Hidden) */}
              <div className="w-full relative flex flex-col items-center">
                
                {/* Slides Track (Sujeto a TranslateX) */}
                <div 
                  className="flex transition-transform duration-500 ease-in-out"
                  style={{ transform: `translateX(-${activeSlide * 100}%)` }}
                >
                  {appSlides.map((slide, index) => (
                    // Individual Slide (W-full, flex justify-center)
                    <div key={slide.id} className="min-w-full flex flex-col items-center p-4">
                      {/* La imagen del celular ahora es mucho más grande (h-[500px]) */}
                      <img 
                        src={slide.img} 
                        alt={slide.title} 
                        className="rounded-xl w-auto h-[500px] object-contain shadow-2xl shadow-purple-900/10"
                      />
                      
                      {/* Leyenda Dinámica (Reemplazando los titulares fijos) */}
                      <div className="mt-8 text-center animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <h4 className="font-extrabold text-xl text-zen-dark uppercase tracking-wide">{slide.title}</h4>
                        <p className="text-slate-500 font-medium text-sm max-w-sm mt-1 leading-relaxed">{slide.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination Dots (Puntos de Navegación) */}
                <div className="flex gap-2 mt-8 mb-4">
                  {appSlides.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setActiveSlide(index)}
                      className={`w-3 h-3 rounded-full transition-all duration-300 cursor-pointer ${
                        activeSlide === index ? 'bg-zen-primary w-6' : 'bg-slate-200'
                      }`}
                      aria-label={`Go to slide ${index + 1}`}
                    />
                  ))}
                </div>

              </div>

              {/* Decoración de fondo violeta sutil */}
              <div className="absolute -top-10 -right-10 w-24 h-24 bg-zen-primary/10 rounded-full blur-2xl pointer-events-none"></div>
            </div>
          </div>
        </section>

        {/* --- FAQ SECTION --- */}
        <section id="faq" className="py-32 px-8 bg-white">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-4xl font-black text-center mb-16 text-zen-dark">Preguntas Frecuentes</h2>
            <div className="space-y-4">
              {faqs.map((faq, i) => (
                <div key={i} className="border border-purple-50 rounded-3xl overflow-hidden">
                  <button 
                    onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                    className="w-full flex justify-between items-center p-8 text-left font-black text-xl text-slate-800 hover:bg-purple-50 transition-colors outline-none"
                  >
                    {faq.q}
                    <ChevronDown className={`transition-transform duration-300 ${activeFaq === i ? 'rotate-180' : ''}`} />
                  </button>
                  <div className={`transition-all duration-300 overflow-hidden ${activeFaq === i ? 'max-h-96' : 'max-h-0'}`}>
                    <p className="p-8 pt-0 text-slate-500 font-medium text-lg border-t border-purple-50">{faq.a}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

const FeatureCard = ({ icon, title, desc }) => (
  <div className="p-10 rounded-[40px] bg-slate-50 border border-slate-100 hover:border-purple-200 transition-all hover:translate-y-[-8px] group shadow-sm">
    <div className="mb-8 p-4 bg-white rounded-2xl w-fit shadow-sm group-hover:scale-110 transition-transform">{icon}</div>
    <h3 className="text-2xl font-black mb-4 text-zen-dark tracking-tight">{title}</h3>
    <p className="text-slate-500 font-medium leading-relaxed text-lg">{desc}</p>
  </div>
);

export default Home;