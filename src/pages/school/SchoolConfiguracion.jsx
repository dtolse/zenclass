import React, { useState, useEffect, useRef } from 'react';
import { Settings, Image as ImageIcon, UploadCloud, Loader2, CheckCircle2, Save, Building2, Sun, Sunset, Moon, Briefcase, Plus, Trash2, GraduationCap, Edit3, X, AlertTriangle, Calendar, ArrowRightLeft, FileText, UserCheck, ChevronRight, Clock } from 'lucide-react';
import { db, storage, auth } from '../../firebase';
import { doc, getDoc, setDoc, serverTimestamp, collection, query, where, getDocs, updateDoc, deleteDoc, writeBatch, arrayUnion } from 'firebase/firestore'; 
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth';
import toast from 'react-hot-toast'; // 👈 Agregado toast para notificaciones modernas

const defaultJornadas = {
  manana: { activa: true, entrada: '08:00', salida: '13:00', nombre: 'Jornada Mañana' },
  tarde: { activa: false, entrada: '14:00', salida: '19:00', nombre: 'Jornada Tarde' },
  noche: { activa: false, entrada: '19:00', salida: '23:00', nombre: 'Jornada Noche (Vespertina)' }
};

const SchoolConfiguracion = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [schoolId, setSchoolId] = useState(null); 
  
  const [nuevoCargoNombre, setNuevoCargoNombre] = useState('');
  const [nuevoCargoAtributos, setNuevoCargoAtributos] = useState({ pideEspecialidad: false, pideJefatura: false, pidePIE: false });
  const [nuevoCursoNombre, setNuevoCursoNombre] = useState('');
  const [nuevoCursoJornada, setNuevoCursoJornada] = useState('manana');
  const [editingCurso, setEditingCurso] = useState(null);
  
  const [nuevoPeriodoNombre, setNuevoPeriodoNombre] = useState('');
  const [cierreState, setCierreState] = useState({ isOpen: false, paso: 1, periodoActual: '', nuevoPeriodo: '' });
  const [isPromocionModalOpen, setIsPromocionModalOpen] = useState(false);
  const [promoConfig, setPromoConfig] = useState({ periodo: '', cursoOrigen: '', cursoDestinoMasivo: '' });
  const [alumnosPromocion, setAlumnosPromocion] = useState([]);
  const [loadingPromocion, setLoadingPromocion] = useState(false);
  
  const [isResetting, setIsResetting] = useState(false); 

  const [schoolData, setSchoolData] = useState({ schoolName: '', logoUrl: '', bgUrl: '', cargosList: [], cursosList: [], periodosList: [], jornadas: defaultJornadas });
  const logoInputRef = useRef(null);
  const bgInputRef = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const id = userDoc.data().schoolId;
            setSchoolId(id);
            await fetchConfig(id);
          } else {
            setLoading(false);
          }
        } catch (error) {
          console.error(error);
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchConfig = async (id) => {
    try {
      const docSnap = await getDoc(doc(db, "schools", id));
      if (docSnap.exists()) {
        const data = docSnap.data();
        const cargosNormalizados = data.cargosList ? data.cargosList.map(c => typeof c === 'string' ? { nombre: c, pideEspecialidad: false, pideJefatura: false, pidePIE: false } : c) : [];
        const cursosNormalizados = data.cursosList ? data.cursosList.map(c => typeof c === 'string' ? { nombre: c, jornada: 'manana' } : c) : [];
        
        const jornadasSeguras = {
          manana: { ...defaultJornadas.manana, ...(data.jornadas?.manana || {}) },
          tarde: { ...defaultJornadas.tarde, ...(data.jornadas?.tarde || {}) },
          noche: { ...defaultJornadas.noche, ...(data.jornadas?.noche || {}) }
        };

        setSchoolData({ 
          schoolName: data.schoolName || '', 
          logoUrl: data.logoUrl || '',
          bgUrl: data.bgUrl || '', 
          jornadas: jornadasSeguras, 
          cargosList: cargosNormalizados, 
          cursosList: cursosNormalizados, 
          periodosList: data.periodosList || [] 
        });
      }
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !schoolId) return;
    setSaving(true);
    try {
      const storageRef = ref(storage, `schools/${schoolId}_logo`);
      await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(storageRef);
      setSchoolData(prev => ({ ...prev, logoUrl: downloadUrl }));
      await setDoc(doc(db, "schools", schoolId), { logoUrl: downloadUrl, updatedAt: serverTimestamp() }, { merge: true });
      toast.success("Logo actualizado.");
    } catch (error) { toast.error("Error al subir el logo"); } finally { setSaving(false); }
  };

  const handleBgUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !schoolId) return;
    setSaving(true);
    try {
      const storageRef = ref(storage, `schools/${schoolId}_bg`);
      await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(storageRef);
      setSchoolData(prev => ({ ...prev, bgUrl: downloadUrl }));
      await setDoc(doc(db, "schools", schoolId), { bgUrl: downloadUrl, updatedAt: serverTimestamp() }, { merge: true });
      toast.success("Fondo actualizado.");
    } catch (error) { toast.error("Error al subir el fondo"); } finally { setSaving(false); }
  };

  const handleSaveData = async () => {
    if (!schoolId) return;
    setSaving(true);
    try {
      await setDoc(doc(db, "schools", schoolId), {
        schoolName: schoolData.schoolName || '', 
        jornadas: schoolData.jornadas || defaultJornadas, 
        cargosList: schoolData.cargosList || [], 
        cursosList: schoolData.cursosList || [], 
        periodosList: schoolData.periodosList || [], 
        updatedAt: serverTimestamp()
      }, { merge: true });
      toast.success("Configuración guardada correctamente.");
    } catch (error) { toast.error("Error al guardar"); } finally { setSaving(false); }
  };

  const updateJornada = (jornadaKey, field, value) => {
    setSchoolData(prev => ({ ...prev, jornadas: { ...prev.jornadas, [jornadaKey]: { ...prev.jornadas[jornadaKey], [field]: value } } }));
  };

  const handleAddPeriodo = async () => {
    const nombreTrimmed = nuevoPeriodoNombre.trim();
    if (!nombreTrimmed || (schoolData.periodosList || []).some(p => (typeof p === 'string' ? p : p?.nombre || '').toLowerCase() === nombreTrimmed.toLowerCase())) return;
    const nuevaLista = [...(schoolData.periodosList || []), { nombre: nombreTrimmed, activo: (schoolData.periodosList || []).length === 0 }];
    setSchoolData(prev => ({ ...prev, periodosList: nuevaLista }));
    setNuevoPeriodoNombre('');
    if (schoolId) {
      await setDoc(doc(db, "schools", schoolId), { periodosList: nuevaLista }, { merge: true });
      toast.success("Año académico agregado.");
    }
  };

  const handleSetActivePeriodo = async (nombrePeriodoActivar) => {
    const nuevaLista = (schoolData.periodosList || []).map(p => ({ ...p, activo: (typeof p === 'string' ? p : p?.nombre || '') === nombrePeriodoActivar }));
    setSchoolData(prev => ({ ...prev, periodosList: nuevaLista }));
    if (schoolId) {
      await setDoc(doc(db, "schools", schoolId), { periodosList: nuevaLista }, { merge: true });
      toast.success("Periodo marcado como activo.");
    }
  };

  const handleRemovePeriodo = async (nombreToRemove) => {
    if (!window.confirm("¿Estás seguro de eliminar este periodo?")) return;
    const nuevaLista = (schoolData.periodosList || []).filter(p => (typeof p === 'string' ? p : p?.nombre || '') !== nombreToRemove);
    setSchoolData(prev => ({ ...prev, periodosList: nuevaLista }));
    if (schoolId) {
      await setDoc(doc(db, "schools", schoolId), { periodosList: nuevaLista }, { merge: true });
      toast.success("Periodo eliminado.");
    }
  };

  const iniciarCierreAño = (nombrePeriodo) => setCierreState({ isOpen: true, paso: 1, periodoActual: nombrePeriodo, nuevoPeriodo: '' });
  const avanzarPasoCierre = () => { toast.success("Preparando descarga..."); setCierreState(prev => ({ ...prev, paso: 2 })); };

  const confirmarCierreYCrearNuevoAño = async (e) => {
    e.preventDefault();
    const nuevoNombre = cierreState.nuevoPeriodo.trim();
    if (!nuevoNombre || (schoolData.periodosList || []).some(p => (typeof p === 'string' ? p : p?.nombre || '').toLowerCase() === nuevoNombre.toLowerCase())) return;
    setSaving(true);
    try {
      const nuevaLista = (schoolData.periodosList || []).map(p => ({ ...p, activo: false }));
      nuevaLista.push({ nombre: nuevoNombre, activo: true });
      await setDoc(doc(db, "schools", schoolId), { periodosList: nuevaLista }, { merge: true });
      setSchoolData(prev => ({ ...prev, periodosList: nuevaLista }));
      setCierreState({ isOpen: false, paso: 1, periodoActual: '', nuevoPeriodo: '' });
      setPromoConfig({ periodo: cierreState.periodoActual, cursoOrigen: '', cursoDestinoMasivo: '' });
      setAlumnosPromocion([]);
      setIsPromocionModalOpen(true);
    } catch (error) { toast.error("Error al procesar el cierre."); } finally { setSaving(false); }
  };

  const cargarAlumnosParaPromocion = async () => {
    if (!promoConfig.cursoOrigen) return;
    setLoadingPromocion(true);
    const q = query(collection(db, "students"), where("schoolId", "==", schoolId), where("curso", "==", promoConfig.cursoOrigen));
    const snap = await getDocs(q);
    const list = snap.docs.map(d => ({ id: d.id, nombre: d.data().nombre || '', rut: d.data().rut || '', destino: '' }));
    list.sort((a, b) => a.nombre.localeCompare(b.nombre));
    setAlumnosPromocion(list);
    setLoadingPromocion(false);
  };

  useEffect(() => {
    if (promoConfig.cursoDestinoMasivo && alumnosPromocion.length > 0) setAlumnosPromocion(prev => prev.map(a => ({ ...a, destino: promoConfig.cursoDestinoMasivo })));
  }, [promoConfig.cursoDestinoMasivo]);

  const updateDestinoAlumno = (id, nuevoDestino) => setAlumnosPromocion(prev => prev.map(a => a.id === id ? { ...a, destino: nuevoDestino } : a));

  const handleEjecutarPromocionAvanzada = async (e) => {
    e.preventDefault();
    if (!promoConfig.periodo || alumnosPromocion.length === 0 || alumnosPromocion.some(a => !a.destino)) return toast.error("Faltan datos de destino.");
    setSaving(true);
    try {
      const batch = writeBatch(db);
      alumnosPromocion.forEach(alumno => {
        let nuevoCurso = alumno.destino, estadoFinal = 'Promovido';
        if (nuevoCurso === 'EGRESADO') { nuevoCurso = 'Egresado / Archivado'; estadoFinal = 'Egresado'; }
        else if (nuevoCurso === 'REPITENTE') { nuevoCurso = promoConfig.cursoOrigen; estadoFinal = 'Reprobado'; }
        const infoCurso = (schoolData.cursosList || []).find(c => (typeof c === 'string' ? c : c?.nombre) === nuevoCurso);
        batch.update(doc(db, "students", alumno.id), { 
          curso: nuevoCurso || '', jornada: infoCurso ? (infoCurso.jornada || 'manana') : 'manana',
          historialPeriodos: arrayUnion({ periodo: promoConfig.periodo, cursoArchivado: promoConfig.cursoOrigen, estadoFinal, fechaCierre: new Date().toISOString() })
        });
      });
      await batch.commit();
      toast.success("¡Promoción de alumnos completada!");
      setAlumnosPromocion([]);
      setPromoConfig({ periodo: '', cursoOrigen: '', cursoDestinoMasivo: '' });
      setIsPromocionModalOpen(false);
    } catch (error) { toast.error("Error crítico al promover alumnos."); } finally { setSaving(false); }
  };

  const handleAddCargo = async () => {
    const nombreTrimmed = nuevoCargoNombre.trim();
    if (!nombreTrimmed || (schoolData.cargosList || []).some(c => (typeof c === 'string' ? c : c?.nombre || '').toLowerCase() === nombreTrimmed.toLowerCase())) return;
    const nuevaLista = [...(schoolData.cargosList || []), { nombre: nombreTrimmed, ...nuevoCargoAtributos }];
    setSchoolData(prev => ({ ...prev, cargosList: nuevaLista }));
    setNuevoCargoNombre(''); 
    setNuevoCargoAtributos({ pideEspecialidad: false, pideJefatura: false, pidePIE: false });
    if (schoolId) {
      await setDoc(doc(db, "schools", schoolId), { cargosList: nuevaLista }, { merge: true });
      toast.success("Cargo agregado correctamente.");
    }
  };

  const handleRemoveCargo = async (nombreToRemove) => {
    const nuevaLista = (schoolData.cargosList || []).filter(c => (typeof c === 'string' ? c : c?.nombre || '') !== nombreToRemove);
    setSchoolData(prev => ({ ...prev, cargosList: nuevaLista }));
    if (schoolId) {
      await setDoc(doc(db, "schools", schoolId), { cargosList: nuevaLista }, { merge: true });
      toast.success("Cargo eliminado.");
    }
  };

  const handleAddCurso = async () => {
    const nombreTrimmed = nuevoCursoNombre.trim();
    if (!nombreTrimmed || (schoolData.cursosList || []).some(c => (typeof c === 'string' ? c : c?.nombre || '').toLowerCase() === nombreTrimmed.toLowerCase())) return;
    const nuevaLista = [...(schoolData.cursosList || []), { nombre: nombreTrimmed, jornada: nuevoCursoJornada }];
    setSchoolData(prev => ({ ...prev, cursosList: nuevaLista }));
    setNuevoCursoNombre('');
    if (schoolId) {
      await setDoc(doc(db, "schools", schoolId), {cursosList: nuevaLista}, {merge: true});
      toast.success("Curso agregado correctamente.");
    }
  };

  const handleRemoveCurso = async (cursoNombre) => {
    const nuevaLista = (schoolData.cursosList || []).filter(c => (typeof c === 'string' ? c : c?.nombre || '') !== cursoNombre);
    setSchoolData(prev => ({ ...prev, cursosList: nuevaLista }));
    if (schoolId) {
      await setDoc(doc(db, "schools", schoolId), { cursosList: nuevaLista }, { merge: true });
      toast.success("Curso eliminado.");
    }
  };

  const handleUpdateCurso = async (e) => {
    e.preventDefault();
    const nombreNuevo = editingCurso.nombre.trim();
    if (!nombreNuevo) return;
    setSaving(true);
    try {
      const nuevaLista = (schoolData.cursosList || []).map(c => (typeof c === 'string' ? c : c?.nombre || '') === editingCurso.originalNombre ? { nombre: nombreNuevo, jornada: editingCurso.jornada } : c);
      setSchoolData(prev => ({ ...prev, cursosList: nuevaLista }));
      if (schoolId) await setDoc(doc(db, "schools", schoolId), { cursosList: nuevaLista }, { merge: true });

      const norm = s => (s || '').replace(/[\s\uFEFF\xA0]+/g, ' ').trim().toLowerCase();
      const viejoNorm = norm(editingCurso.originalNombre);
      const updatePromises = [];
      
      const snapEstudiantes = await getDocs(query(collection(db, "students"), where("schoolId", "==", schoolId)));
      snapEstudiantes.forEach(d => { if (norm(d.data().curso) === viejoNorm) updatePromises.push(updateDoc(doc(db, "students", d.id), { curso: nombreNuevo, jornada: editingCurso.jornada })); });

      const snapStaff = await getDocs(query(collection(db, "staff"), where("schoolId", "==", schoolId)));
      snapStaff.forEach(d => { if (d.data().esProfesorJefe && norm(d.data().cursoJefatura) === viejoNorm) updatePromises.push(updateDoc(doc(db, "staff", d.id), { cursoJefatura: nombreNuevo })); });

      if (updatePromises.length > 0) await Promise.all(updatePromises);
      setEditingCurso(null);
      toast.success("Curso sincronizado exitosamente.");
    } catch (error) { toast.error("Error al sincronizar."); } finally { setSaving(false); }
  };

  const handleFactoryReset = async () => {
    if (!schoolId) return;
    if (!window.confirm("🚨 ADVERTENCIA NUCLEAR 🚨\n\n¿Estás absolutamente seguro de continuar?")) return;
    if (window.prompt(`Escribe exactamente:\n"${schoolData.schoolName}"`) !== schoolData.schoolName) {
      toast.error("Abortado. Verificación fallida.");
      return;
    }

    setIsResetting(true);
    try {
      const snapEstudiantes = await getDocs(query(collection(db, "students"), where("schoolId", "==", schoolId)));
      await Promise.all(snapEstudiantes.docs.map(d => deleteDoc(doc(db, "students", d.id))));
      const snapStaff = await getDocs(query(collection(db, "staff"), where("schoolId", "==", schoolId)));
      await Promise.all(snapStaff.docs.map(d => deleteDoc(doc(db, "staff", d.id))));

      await updateDoc(doc(db, "schools", schoolId), { logoUrl: '', bgUrl: '', cargosList: [], cursosList: [], periodosList: [], jornadas: defaultJornadas, updatedAt: serverTimestamp() });
      setSchoolData(prev => ({ ...prev, logoUrl: '', bgUrl: '', cargosList: [], cursosList: [], periodosList: [], jornadas: defaultJornadas }));
      toast.success("El colegio ha sido restablecido a fábrica.");
    } catch (error) { toast.error("Error al restablecer."); } finally { setIsResetting(false); }
  };

  return (
    <>
      <div className="max-w-4xl mx-auto space-y-8 pb-12">
        {loading ? <div className="p-12 text-center text-slate-400"><Loader2 className="animate-spin mx-auto" size={32}/></div> : (
          <div className="space-y-6 animate-in fade-in">
            
            {/* IDENTIDAD INSTITUCIONAL MODIFICADA */}
            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Building2 size={24}/></div>
                <div><h4 className="font-black text-slate-800 text-xl">Identidad Institucional</h4><p className="text-sm font-medium text-slate-500">Datos principales y personalización del portal.</p></div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
                {/* 1. Logo */}
                <div className="flex flex-col items-center text-center">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Logo Oficial</label>
                  <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-200 mb-4 flex items-center justify-center bg-slate-50 overflow-hidden relative group">
                    {schoolData.logoUrl ? <img src={schoolData.logoUrl} alt="Logo" className="w-full h-full object-contain p-2" /> : <ImageIcon size={32} className="text-slate-300" />}
                    <div onClick={() => logoInputRef.current.click()} className="absolute inset-0 bg-slate-900/50 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <UploadCloud size={20} className="mb-1"/><span className="text-[10px] font-bold">Cambiar</span>
                    </div>
                  </div>
                  <input type="file" accept="image/*" className="hidden" ref={logoInputRef} onChange={handleImageUpload} />
                  <button onClick={() => logoInputRef.current.click()} disabled={saving} className="bg-slate-100 text-slate-700 px-4 py-2 rounded-xl font-bold text-xs hover:bg-slate-200 transition-colors w-full cursor-pointer">Subir Logo</button>
                </div>

                {/* 2. Fondo Login */}
                <div className="flex flex-col items-center text-center">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Fondo Login</label>
                  <div className="w-full h-32 rounded-2xl border-2 border-dashed border-slate-200 mb-4 flex items-center justify-center bg-slate-50 overflow-hidden relative group">
                    {schoolData.bgUrl ? <img src={schoolData.bgUrl} alt="Fondo" className="w-full h-full object-cover" /> : <ImageIcon size={32} className="text-slate-300" />}
                    <div onClick={() => bgInputRef.current.click()} className="absolute inset-0 bg-slate-900/50 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <UploadCloud size={20} className="mb-1"/><span className="text-[10px] font-bold">Cambiar</span>
                    </div>
                  </div>
                  <input type="file" accept="image/*" className="hidden" ref={bgInputRef} onChange={handleBgUpload} />
                  <button onClick={() => bgInputRef.current.click()} disabled={saving} className="bg-slate-100 text-slate-700 px-4 py-2 rounded-xl font-bold text-xs hover:bg-slate-200 transition-colors w-full cursor-pointer">Subir Fondo</button>
                </div>

                {/* 3. Nombre */}
                <div className="space-y-2 flex flex-col justify-center h-full">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Nombre Oficial</label>
                  <input type="text" value={schoolData.schoolName || ''} onChange={(e) => setSchoolData({...schoolData, schoolName: e.target.value})} placeholder="Ej: Liceo Pablo Neruda" className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800" />
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
                <div className="p-3 bg-teal-50 text-teal-600 rounded-xl"><Calendar size={24}/></div>
                <div><h4 className="font-black text-slate-800 text-xl">Gestión de Años Académicos</h4></div>
              </div>
              <div className="space-y-6">
                <div className="flex gap-3 flex-wrap">
                  <input type="text" value={nuevoPeriodoNombre} onChange={(e) => setNuevoPeriodoNombre(e.target.value)} placeholder="Ej: Año Escolar 2026" className="flex-1 min-w-[200px] px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-teal-500 font-bold text-slate-800" />
                  <button onClick={handleAddPeriodo} type="button" className="bg-teal-100 text-teal-700 px-6 py-3 rounded-xl font-black text-sm hover:bg-teal-200 transition-colors flex items-center gap-2 cursor-pointer"><Plus size={18} /> AGREGAR PERIODO</button>
                </div>
                <div className="p-5 border border-slate-100 rounded-2xl bg-slate-50/50">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">Periodos Creados</p>
                  <div className="flex flex-col gap-2">
                    {(schoolData.periodosList || []).map((periodo, index) => {
                      const pName = typeof periodo === 'string' ? periodo : periodo?.nombre || '';
                      const pActivo = typeof periodo === 'string' ? false : periodo?.activo || false;
                      return (
                      <div key={index} className="flex justify-between items-center bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-sm flex-wrap gap-2">
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-slate-700">{pName}</span>
                          {pActivo && <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">AÑO ACTIVO</span>}
                        </div>
                        <div className="flex items-center gap-3">
                          {pActivo ? (
                            <button onClick={() => iniciarCierreAño(pName)} className="bg-amber-100 text-amber-700 px-4 py-2 rounded-lg text-xs font-black uppercase flex items-center gap-2 shadow-sm cursor-pointer"><FileText size={16}/> Finalizar Año</button>
                          ) : (
                            <>
                              <button onClick={() => { setPromoConfig({ periodo: pName, cursoOrigen: '', cursoDestinoMasivo: '' }); setAlumnosPromocion([]); setIsPromocionModalOpen(true); }} className="bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"><ArrowRightLeft size={12}/> Promover Alumnos</button>
                              <button onClick={() => handleSetActivePeriodo(pName)} className="text-[10px] font-bold text-teal-600 cursor-pointer ml-2 uppercase">Reabrir Año</button>
                            </>
                          )}
                          <div className="w-px h-4 bg-slate-200 mx-1"></div>
                          <button onClick={() => handleRemovePeriodo(pName)} className="text-slate-300 hover:text-red-500 cursor-pointer"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    )})}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><GraduationCap size={24}/></div>
                <div><h4 className="font-black text-slate-800 text-xl">Cursos y Niveles</h4></div>
              </div>
              <div className="space-y-6">
                <div className="flex gap-3 flex-wrap">
                  <input type="text" value={nuevoCursoNombre} onChange={(e) => setNuevoCursoNombre(e.target.value)} placeholder="Ej: 1ro Medio A" className="flex-1 min-w-[200px] px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-slate-800" />
                  <select value={nuevoCursoJornada} onChange={(e) => setNuevoCursoJornada(e.target.value)} className="px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-slate-700 cursor-pointer">
                    <option value="manana">☀️ Jornada Mañana</option><option value="tarde">🌇 Jornada Tarde</option><option value="noche">🌙 Jornada Noche</option>
                  </select>
                  <button onClick={handleAddCurso} type="button" className="bg-indigo-100 text-indigo-700 px-6 py-3 rounded-xl font-black text-sm cursor-pointer"><Plus size={18} /> AGREGAR</button>
                </div>
                <div className="p-5 border border-slate-100 rounded-2xl bg-slate-50/50">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3">Cursos Activos</p>
                  <div className="flex flex-wrap gap-2">
                    {(schoolData.cursosList || []).map((cursoObj, index) => {
                      const cName = typeof cursoObj === 'string' ? cursoObj : cursoObj?.nombre || '';
                      const cJornada = typeof cursoObj === 'string' ? 'manana' : cursoObj?.jornada || 'manana';
                      return (
                      <div key={index} className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm">
                        <span className="text-sm font-bold text-slate-700">{cName}</span>
                        <span className={`text-[10px] font-black uppercase px-2 py-1 rounded ${cJornada === 'manana' ? 'bg-amber-50 text-amber-600' : cJornada === 'tarde' ? 'bg-orange-50 text-orange-600' : 'bg-indigo-50 text-indigo-600'}`}>{cJornada}</span>
                        <div className="w-px h-4 bg-slate-200 mx-1"></div>
                        <button onClick={() => setEditingCurso({ originalNombre: cName, nombre: cName, jornada: cJornada })} className="text-slate-300 hover:text-blue-500 cursor-pointer"><Edit3 size={14} /></button>
                        <button onClick={() => handleRemoveCurso(cName)} className="text-slate-300 hover:text-red-500 cursor-pointer"><Trash2 size={14} /></button>
                      </div>
                    )})}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
                <div className="p-3 bg-rose-50 text-rose-600 rounded-xl"><Briefcase size={24}/></div>
                <div><h4 className="font-black text-slate-800 text-xl">Cargos Educativos Avanzados</h4></div>
              </div>
              <div className="space-y-6">
                <div className="p-5 border border-slate-200 rounded-2xl bg-white shadow-sm space-y-4">
                  <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nombre del Nuevo Cargo</label><input type="text" value={nuevoCargoNombre} onChange={(e) => setNuevoCargoNombre(e.target.value)} placeholder="Ej: Docente PIE" className="w-full px-5 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 font-bold" /></div>
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-4 py-2 rounded-lg border border-slate-200"><input type="checkbox" checked={nuevoCargoAtributos.pideEspecialidad} onChange={(e) => setNuevoCargoAtributos({...nuevoCargoAtributos, pideEspecialidad: e.target.checked})} className="w-4 h-4 rounded text-rose-600" /><span className="font-bold text-xs">Pide Especialidad</span></label>
                      <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-4 py-2 rounded-lg border border-slate-200"><input type="checkbox" checked={nuevoCargoAtributos.pideJefatura} onChange={(e) => setNuevoCargoAtributos({...nuevoCargoAtributos, pideJefatura: e.target.checked})} className="w-4 h-4 rounded text-rose-600" /><span className="font-bold text-xs">Permite ser Profesor Jefe</span></label>
                      <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-4 py-2 rounded-lg border border-slate-200"><input type="checkbox" checked={nuevoCargoAtributos.pidePIE} onChange={(e) => setNuevoCargoAtributos({...nuevoCargoAtributos, pidePIE: e.target.checked})} className="w-4 h-4 rounded text-rose-600" /><span className="font-bold text-xs">Permite acceso a PIE</span></label>
                    </div>
                  </div>
                  <div className="flex justify-end pt-2"><button onClick={handleAddCargo} type="button" className="bg-rose-600 text-white px-6 py-3 rounded-xl font-black text-sm flex items-center gap-2 cursor-pointer"><Plus size={18} /> AGREGAR CARGO</button></div>
                </div>
                
                {/* 👈 AQUÍ ESTÁ EL CAMBIO SOLICITADO: Renderizamos las etiquetas de los atributos */}
                <div className="p-5 border border-slate-100 rounded-2xl bg-slate-50/50">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(schoolData.cargosList || []).map((cargoObj, index) => {
                      const cName = typeof cargoObj === 'string' ? cargoObj : cargoObj?.nombre || '';
                      
                      // Extraemos los atributos si existen para mostrar las etiquetas (píldoras)
                      const hasEspecialidad = typeof cargoObj === 'object' && cargoObj.pideEspecialidad;
                      const hasJefatura = typeof cargoObj === 'object' && cargoObj.pideJefatura;
                      const hasPIE = typeof cargoObj === 'object' && cargoObj.pidePIE;

                      return (
                      <div key={index} className="flex flex-col gap-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex justify-between items-start">
                          <span className="text-sm font-black text-slate-800">{cName}</span>
                          <button onClick={() => handleRemoveCargo(cName)} className="text-slate-300 hover:text-red-500 cursor-pointer"><Trash2 size={16} /></button>
                        </div>
                        
                        {/* Renderizado de Etiquetas visuales */}
                        {(hasEspecialidad || hasJefatura || hasPIE) && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {hasEspecialidad && <span className="text-[9px] font-bold bg-purple-50 text-purple-600 px-2 py-0.5 rounded border border-purple-100">Pide Especialidad</span>}
                            {hasJefatura && <span className="text-[9px] font-bold bg-amber-50 text-amber-600 px-2 py-0.5 rounded border border-amber-100">Permite Jefatura</span>}
                            {hasPIE && <span className="text-[9px] font-bold bg-rose-50 text-rose-600 px-2 py-0.5 rounded border border-rose-100">Acceso PIE</span>}
                          </div>
                        )}
                      </div>
                    )})}
                  </div>
                </div>

              </div>
            </div>

            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><Clock size={24}/></div>
                <div><h4 className="font-black text-slate-800 text-xl">Jornadas y Horarios de Acceso</h4></div>
              </div>
              <div className="space-y-4">
                <div className={`p-5 rounded-2xl border-2 ${schoolData.jornadas?.manana?.activa ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-100 bg-slate-50 opacity-60'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3"><div className={`p-2 rounded-lg ${schoolData.jornadas?.manana?.activa ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-400'}`}><Sun size={20}/></div><h5 className="font-bold text-slate-800">Jornada Mañana</h5></div>
                    <div onClick={() => updateJornada('manana', 'activa', !schoolData.jornadas?.manana?.activa)} className={`w-12 h-6 rounded-full cursor-pointer transition-colors relative ${schoolData.jornadas?.manana?.activa ? 'bg-emerald-500' : 'bg-slate-300'}`}><div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${schoolData.jornadas?.manana?.activa ? 'left-7' : 'left-1'}`}></div></div>
                  </div>
                  {schoolData.jornadas?.manana?.activa && (
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Entrada</label><input type="time" value={schoolData.jornadas?.manana?.entrada || '08:00'} onChange={(e) => updateJornada('manana', 'entrada', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold" /></div>
                      <div><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Salida</label><input type="time" value={schoolData.jornadas?.manana?.salida || '13:00'} onChange={(e) => updateJornada('manana', 'salida', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold" /></div>
                    </div>
                  )}
                </div>
                <div className={`p-5 rounded-2xl border-2 ${schoolData.jornadas?.tarde?.activa ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-100 bg-slate-50 opacity-60'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3"><div className={`p-2 rounded-lg ${schoolData.jornadas?.tarde?.activa ? 'bg-orange-100 text-orange-600' : 'bg-slate-200 text-slate-400'}`}><Sunset size={20}/></div><h5 className="font-bold text-slate-800">Jornada Tarde</h5></div>
                    <div onClick={() => updateJornada('tarde', 'activa', !schoolData.jornadas?.tarde?.activa)} className={`w-12 h-6 rounded-full cursor-pointer transition-colors relative ${schoolData.jornadas?.tarde?.activa ? 'bg-emerald-500' : 'bg-slate-300'}`}><div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${schoolData.jornadas?.tarde?.activa ? 'left-7' : 'left-1'}`}></div></div>
                  </div>
                  {schoolData.jornadas?.tarde?.activa && (
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Entrada</label><input type="time" value={schoolData.jornadas?.tarde?.entrada || '14:00'} onChange={(e) => updateJornada('tarde', 'entrada', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold" /></div>
                      <div><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Salida</label><input type="time" value={schoolData.jornadas?.tarde?.salida || '19:00'} onChange={(e) => updateJornada('tarde', 'salida', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold" /></div>
                    </div>
                  )}
                </div>
                <div className={`p-5 rounded-2xl border-2 ${schoolData.jornadas?.noche?.activa ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-100 bg-slate-50 opacity-60'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3"><div className={`p-2 rounded-lg ${schoolData.jornadas?.noche?.activa ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-400'}`}><Moon size={20}/></div><h5 className="font-bold text-slate-800">Jornada Noche</h5></div>
                    <div onClick={() => updateJornada('noche', 'activa', !schoolData.jornadas?.noche?.activa)} className={`w-12 h-6 rounded-full cursor-pointer transition-colors relative ${schoolData.jornadas?.noche?.activa ? 'bg-emerald-500' : 'bg-slate-300'}`}><div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${schoolData.jornadas?.noche?.activa ? 'left-7' : 'left-1'}`}></div></div>
                  </div>
                  {schoolData.jornadas?.noche?.activa && (
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Entrada</label><input type="time" value={schoolData.jornadas?.noche?.entrada || '19:00'} onChange={(e) => updateJornada('noche', 'entrada', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold" /></div>
                      <div><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Salida</label><input type="time" value={schoolData.jornadas?.noche?.salida || '23:00'} onChange={(e) => updateJornada('noche', 'salida', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold" /></div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button onClick={handleSaveData} disabled={saving} className="bg-slate-900 text-white px-8 py-4 rounded-xl font-black text-sm flex items-center gap-2 cursor-pointer shadow-xl"><Save size={20} /> GUARDAR CONFIGURACIÓN</button>
            </div>
            
            <div className="mt-12 pt-8 border-t border-red-100">
              <div className="bg-red-50 border border-red-200 p-8 rounded-[32px]">
                <div className="flex items-center gap-4 mb-4"><div className="p-3 bg-red-100 text-red-600 rounded-xl"><AlertTriangle size={24}/></div><div><h4 className="font-black text-red-800 text-xl">Zona de Peligro</h4></div></div>
                <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-red-100">
                  <div className="max-w-md"><p className="font-bold text-slate-800">Restablecimiento de Fábrica</p></div>
                  <button onClick={handleFactoryReset} disabled={isResetting} className="bg-red-600 text-white px-6 py-3 rounded-xl font-black text-sm cursor-pointer shadow-lg">{isResetting ? <Loader2 className="animate-spin" size={18}/> : "RESTABLECER COLEGIO"}</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {editingCurso && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-sm w-full shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black text-xl text-slate-800">Editar Curso</h3>
              <button onClick={() => setEditingCurso(null)} className="text-slate-400 hover:text-red-500 cursor-pointer"><X size={24}/></button>
            </div>
            <form onSubmit={handleUpdateCurso} className="space-y-4">
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nombre del Curso</label><input required type="text" value={editingCurso.nombre} onChange={(e) => setEditingCurso({...editingCurso, nombre: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold mt-1" /></div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Jornada</label>
                <select value={editingCurso.jornada} onChange={(e) => setEditingCurso({...editingCurso, jornada: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold mt-1 cursor-pointer">
                  <option value="manana">Jornada Mañana</option><option value="tarde">Jornada Tarde</option><option value="noche">Jornada Noche</option>
                </select>
              </div>
              <button type="submit" disabled={saving} className="w-full bg-indigo-600 text-white py-4 rounded-xl font-black flex justify-center items-center gap-2 cursor-pointer mt-4">{saving ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle2 size={20} />} GUARDAR CAMBIOS</button>
            </form>
          </div>
        </div>
      )}

      {cierreState.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black text-2xl text-slate-800">Cierre de Año</h3>
              <button onClick={() => setCierreState({isOpen: false, paso: 1, periodoActual: '', nuevoPeriodo: ''})} className="text-slate-400 hover:text-red-500 cursor-pointer"><X size={24}/></button>
            </div>
            {cierreState.paso === 1 && (
              <div className="space-y-6">
                <button onClick={avanzarPasoCierre} className="w-full bg-slate-900 text-white py-4 rounded-xl font-black flex justify-between px-6 items-center cursor-pointer"><span>Descargar Reporte (PDF)</span><FileText size={18} /></button>
                <button onClick={() => setCierreState(prev => ({...prev, paso: 2}))} className="w-full text-slate-400 text-xs font-bold hover:text-slate-600">Saltar este paso</button>
              </div>
            )}
            {cierreState.paso === 2 && (
              <form onSubmit={confirmarCierreYCrearNuevoAño} className="space-y-6">
                <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Apertura del Próximo Año Escolar</label><input required autoFocus type="text" value={cierreState.nuevoPeriodo} onChange={(e) => setCierreState({...cierreState, nuevoPeriodo: e.target.value})} placeholder="Ej: Año Escolar 2027" className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold mt-1 text-lg text-slate-800" /></div>
                <button type="submit" disabled={saving} className="w-full bg-teal-600 text-white py-4 rounded-xl font-black flex justify-center items-center gap-2 cursor-pointer disabled:opacity-50">{saving ? <Loader2 className="animate-spin" size={20} /> : <>CREAR Y AVANZAR <ChevronRight size={20}/></>}</button>
              </form>
            )}
          </div>
        </div>
      )}

      {isPromocionModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-4xl w-full shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center mb-6 shrink-0">
              <div><h3 className="font-black text-2xl text-slate-800">Promover Alumnos</h3></div>
              <button onClick={() => { setIsPromocionModalOpen(false); setAlumnosPromocion([]); }} className="text-slate-400 hover:text-red-500 cursor-pointer"><X size={24}/></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 shrink-0">
              <div className="bg-teal-50 p-4 rounded-xl border border-teal-100">
                <label className="text-[10px] font-black uppercase text-teal-600 ml-1">1. Bitácora</label>
                <select value={promoConfig.periodo} onChange={(e) => setPromoConfig({...promoConfig, periodo: e.target.value})} className="w-full px-4 py-2 mt-1 bg-white border border-teal-200 rounded-lg cursor-pointer text-sm font-bold">
                  <option value="">Seleccionar...</option>
                  {(schoolData.periodosList || []).map((p, idx) => { const name = typeof p === 'string' ? p : p?.nombre || ''; return name ? <option key={idx} value={name}>{name}</option> : null; })}
                </select>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="text-[10px] font-black uppercase text-slate-500 ml-1">2. Curso a Evaluar</label>
                <select value={promoConfig.cursoOrigen} onChange={(e) => setPromoConfig({...promoConfig, cursoOrigen: e.target.value})} className="w-full px-4 py-2 mt-1 bg-white border border-slate-300 rounded-lg cursor-pointer text-sm font-bold">
                  <option value="">Elegir curso...</option>
                  {(schoolData.cursosList || []).map((c, idx) => { const name = typeof c === 'string' ? c : c?.nombre || ''; return name ? <option key={idx} value={name}>{name}</option> : null; })}
                </select>
                <button onClick={cargarAlumnosParaPromocion} disabled={loadingPromocion || !promoConfig.cursoOrigen} className="w-full mt-2 bg-slate-900 text-white py-2 rounded-lg font-bold text-xs cursor-pointer disabled:opacity-50">CARGAR ALUMNOS</button>
              </div>
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                <label className="text-[10px] font-black uppercase text-blue-600 ml-1">3. Destino Masivo</label>
                <select disabled={alumnosPromocion.length === 0} value={promoConfig.cursoDestinoMasivo} onChange={(e) => setPromoConfig({...promoConfig, cursoDestinoMasivo: e.target.value})} className="w-full px-4 py-2 mt-1 bg-white border border-blue-200 rounded-lg cursor-pointer text-sm font-bold disabled:opacity-50">
                  <option value="">Manual...</option><option value="EGRESADO">Egresar</option><option value="REPITENTE">Repite</option>
                  <optgroup label="Promover a:">{(schoolData.cursosList || []).map((c, idx) => { const name = typeof c === 'string' ? c : c?.nombre || ''; return name ? <option key={idx} value={name}>{name}</option> : null; })}</optgroup>
                </select>
              </div>
            </div>
            {alumnosPromocion.length > 0 && (
              <div className="flex-1 overflow-y-auto border border-slate-200 rounded-2xl bg-white mb-6">
                <table className="w-full text-left text-sm"><thead className="bg-slate-50 sticky top-0"><tr className="text-slate-400 font-black text-[10px] uppercase"><th className="px-6 py-4">Estudiante</th><th className="px-6 py-4">RUT</th><th className="px-6 py-4">Decisión</th></tr></thead>
                  <tbody className="divide-y divide-slate-50">
                    {alumnosPromocion.map((alumno) => (
                      <tr key={alumno.id} className={!alumno.destino ? 'bg-rose-50/30' : ''}>
                        <td className="px-6 py-3 font-bold">{alumno.nombre}</td><td className="px-6 py-3 text-xs text-slate-500">{alumno.rut}</td>
                        <td className="px-6 py-3">
                          <select value={alumno.destino || ''} onChange={(e) => updateDestinoAlumno(alumno.id, e.target.value)} className="w-full px-3 py-2 border rounded-lg text-xs font-bold cursor-pointer"><option value="">-- Elegir --</option><option value="EGRESADO">Egresar</option><option value="REPITENTE">Repite</option><optgroup label="Cursos:">{(schoolData.cursosList || []).map((c, idx) => { const name = typeof c === 'string' ? c : c?.nombre || ''; return name ? <option key={idx} value={name}>{name}</option> : null; })}</optgroup></select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <button onClick={handleEjecutarPromocionAvanzada} disabled={saving || alumnosPromocion.length === 0} className="shrink-0 w-full bg-teal-600 text-white py-4 rounded-xl font-black cursor-pointer disabled:opacity-50">GUARDAR CAMBIOS</button>
          </div>
        </div>
      )}
    </>
  );
};

export default SchoolConfiguracion;