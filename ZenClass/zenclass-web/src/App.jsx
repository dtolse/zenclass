import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// --- PÁGINAS PÚBLICAS ---
import Home from './pages/public/Home';
import Planes from './pages/public/Planes';

// --- PÁGINAS MASTER (TU PANEL) ---
import MasterLogin from './pages/admin/MasterLogin';
import MasterDashboard from './pages/admin/MasterDashboard';
import ColegiosAdmin from './pages/admin/ColegiosAdmin';
import SuscripcionesAdmin from './pages/admin/SuscripcionesAdmin';
import UsuariosSACAdmin from './pages/admin/UsuariosSACAdmin';

// --- PÁGINAS COLEGIO (MARCA BLANCA) ---
import SchoolLogin from './pages/school/SchoolLogin';
import SchoolDashboard from './pages/school/SchoolDashboard';
import SchoolUsuarios from './pages/school/SchoolUsuarios';
import SchoolAsistencia from './pages/school/SchoolAsistencia';
import SchoolConfiguracion from './pages/school/SchoolConfiguracion'; // 👈 Importación agregada

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/planes" element={<Planes />} />

        {/* --- RUTAS MASTER --- */}
        <Route path="/master-login" element={<MasterLogin />} />
        <Route path="/master-panel" element={<MasterDashboard />} />
        <Route path="/master-panel/colegios" element={<ColegiosAdmin />} />
        <Route path="/master-panel/suscripciones" element={<SuscripcionesAdmin />} />
        <Route path="/master-panel/usuarios-sac" element={<UsuariosSACAdmin />} />

        {/* --- RUTAS COLEGIO --- */}
        <Route path="/colaboradores/:schoolSlug" element={<SchoolLogin />} /> 
        <Route path="/panel" element={<SchoolDashboard />} />
        <Route path="/panel/usuarios" element={<SchoolUsuarios />} />
        <Route path="/panel/control-acceso" element={<SchoolAsistencia />} />
        <Route path="/panel/configuracion" element={<SchoolConfiguracion />} /> {/* 👈 Ruta nueva agregada */}

        {/* Ruta comodín: si la URL no existe, manda al Home */}
        <Route path="*" element={<Home />} />
      </Routes>
    </Router>
  );
}

export default App;