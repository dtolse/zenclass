import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { HardHat } from 'lucide-react'; 
import { Toaster } from 'react-hot-toast';

import Home from './pages/public/Home';
import Planes from './pages/public/Planes';

import MasterLogin from './pages/admin/MasterLogin';
import MasterDashboard from './pages/admin/MasterDashboard';
import ColegiosAdmin from './pages/admin/ColegiosAdmin';
import SuscripcionesAdmin from './pages/admin/SuscripcionesAdmin';
import UsuariosSACAdmin from './pages/admin/UsuariosSACAdmin';

import SchoolLogin from './pages/school/SchoolLogin';
import SchoolDashboard from './pages/school/SchoolDashboard';

import SchoolTrabajadores from './pages/school/SchoolTrabajadores';
import SchoolEstudiantes from './pages/school/SchoolEstudiantes';
import SchoolAsistencia from './pages/school/SchoolAsistencia';
import SchoolConfiguracion from './pages/school/SchoolConfiguracion'; 
import SchoolMatricula from './pages/school/SchoolMatricula'; 
import SchoolBitacora from './pages/school/SchoolBitacora'; 
import SchoolConvivencia from './pages/school/SchoolConvivencia';
import SchoolCredenciales from './pages/school/SchoolCredenciales'; 
import SchoolCalendario from './pages/school/SchoolCalendario'; 

// 👈 NUEVO: Importamos el módulo de justificativos
import SchoolJustificativos from './pages/school/SchoolJustificativos'; 

import SchoolLayout from './pages/school/SchoolLayout';

const ModuloEnConstruccion = () => (
  <div className="flex flex-col items-center justify-center h-[50vh] text-slate-400 bg-white rounded-[32px] border border-slate-200 shadow-sm">
    <HardHat size={64} className="mb-4 text-purple-200" />
    <h2 className="text-2xl font-black text-slate-700">Módulo en Desarrollo</h2>
    <p className="font-medium text-slate-500 mt-2">Estamos trabajando en esta sección. ¡Estará lista pronto!</p>
  </div>
);

function App() {
  return (
    <Router>
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            borderRadius: '16px',
            background: '#fff',
            color: '#1e293b',
            fontWeight: 'bold',
            fontSize: '14px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
          }
        }} 
      />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/planes" element={<Planes />} />

        <Route path="/master-login" element={<MasterLogin />} />
        <Route path="/master-panel" element={<MasterDashboard />} />
        <Route path="/master-panel/colegios" element={<ColegiosAdmin />} />
        <Route path="/master-panel/suscripciones" element={<SuscripcionesAdmin />} />
        <Route path="/master-panel/usuarios-sac" element={<UsuariosSACAdmin />} />

        <Route path="/colaboradores/:schoolSlug" element={<SchoolLogin />} /> 
        
        <Route path="/panel" element={<SchoolLayout />}>
          <Route index element={<SchoolDashboard />} />
          
          <Route path="control-acceso" element={<SchoolAsistencia />} />
          <Route path="credenciales" element={<SchoolCredenciales />} /> 
          <Route path="salidas-educativas" element={<ModuloEnConstruccion />} />
          
          {/* 👈 NUEVO: Asignamos la ruta al nuevo módulo */}
          <Route path="justificativos" element={<SchoolJustificativos />} /> 

          <Route path="matricula" element={<SchoolMatricula />} /> 
          <Route path="estudiantes" element={<SchoolEstudiantes />} />
          <Route path="libro-matricula" element={<ModuloEnConstruccion />} />
          <Route path="cambios-curso" element={<ModuloEnConstruccion />} />
          <Route path="retiros" element={<ModuloEnConstruccion />} />
          <Route path="certificados" element={<ModuloEnConstruccion />} />

          <Route path="convivencia" element={<SchoolConvivencia />} /> 
          <Route path="trabajadores" element={<SchoolTrabajadores />} />
          
          <Route path="bitacora" element={<SchoolBitacora />} />
          <Route path="configuracion" element={<SchoolConfiguracion />} /> 
          <Route path="asignaturas" element={<ModuloEnConstruccion />} /> 
          <Route path="calendario" element={<SchoolCalendario />} /> 
        </Route>

        <Route path="*" element={<Home />} />
      </Routes>
    </Router>
  );
}

export default App;