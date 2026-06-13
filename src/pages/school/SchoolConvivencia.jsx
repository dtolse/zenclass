import React, { useState, useEffect, useRef } from 'react';
import { ShieldAlert, Search, Filter, Plus, Loader2, User, Clock, CheckCircle2, AlertTriangle, FileText, Settings, ShieldCheck, FileSignature, MessageSquare, AlertCircle, X, Save, Paperclip, FileDown, UploadCloud, Edit3, Calendar, Trash2, UserPlus, Users, HelpCircle } from 'lucide-react';
import { db, auth, storage } from '../../firebase'; 
import { collection, query, where, getDocs, addDoc, serverTimestamp, getDoc, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'; 
import { onAuthStateChanged } from 'firebase/auth';
import toast from 'react-hot-toast';

const SchoolConvivencia = () => {
  const [activeTab, setActiveTab] = useState('casos'); 
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [schoolId, setSchoolId] = useState(null);
  const [currentUserData, setCurrentUserData] = useState({ nombre: 'Usuario', email: '' });

  const [students, setStudents] = useState([]);
  const [casos, setCasos] = useState([]);
  
  const [convivenciaConfig, setConvivenciaConfig] = useState({
    categoriasFaltas: ['Acoso Escolar (Bullying)', 'Ciberacoso', 'Agresión Física', 'Violencia Psicológica', 'Falta de Respeto a Docente', 'Daño a Infraestructura'],
    protocolos: ['Protocolo de Acoso Escolar', 'Protocolo de Agresión', 'Protocolo de Drogas y Alcohol', 'Protocolo de Vulneración de Derechos', 'Protocolo de Accidentes'],
    medidasDisciplinarias: ['Citación Apoderado', 'Amonestación Verbal', 'Amonestación Escrita', 'Mediación Escolar', 'Suspensión Interna', 'Suspensión Externa', 'Derivación a Redes (CESFAM/OPD)', 'Condicionalidad de Matrícula']
  });

  const [newItemFalta, setNewItemFalta] = useState('');
  const [newItemProtocolo, setNewItemProtocolo] = useState('');
  const [newItemMedida, setNewItemMedida] = useState('');

  const [isNewCasoModalOpen, setIsNewCasoModalOpen] = useState(false);
  const [isViewCasoModalOpen, setIsViewCasoModalOpen] = useState(false);
  const [selectedCaso, setSelectedCaso] = useState(null);

  const [newCaso, setNewCaso] = useState({
    gravedad: 'Leve', categoria: '', protocolo: '', descripcion: '', fechaIncidente: new Date().toISOString().split('T')[0]
  });

  const [searchInvolucradoTerm, setSearchInvolucradoTerm] = useState('');
  const [showInvolucradoDropdown, setShowInvolucradoDropdown] = useState(false);
  const [newInvolucradoPersona, setNewInvolucradoPersona] = useState({
    tipo: 'Estudiante', rol: 'Agresor', nombreManual: '', rutManual: '', cursoManual: ''
  });

  const [newActuacion, setNewActuacion] = useState({ 
    involucradoIndex: '', 
    tipo: 'Entrevista', 
    detalle: '', 
    medidaAplicada: '', 
    fecha: new Date().toISOString().split('T')[0],
    fechaInicioSuspension: '',
    fechaFinSuspension: ''
  });
  
  const [isEditingRelato, setIsEditingRelato] = useState(false);
  const [editedRelatoText, setEditedRelatoText] = useState('');

  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            setSchoolId(data.schoolId);
            setCurrentUserData({ nombre: data.name || data.nombre || user.email, email: user.email });
            fetchInitialData(data.schoolId);
          }
        } catch (error) { console.error(error); }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchInitialData = async (id) => {
    setLoading(true);
    try {
      const schoolDoc = await getDoc(doc(db, "schools", id));
      if (schoolDoc.exists() && schoolDoc.data().convivenciaConfig) {
        setConvivenciaConfig(schoolDoc.data().convivenciaConfig);
      }

      const qStudents = query(collection(db, "students"), where("schoolId", "==", id));
      const snapStudents = await getDocs(qStudents);
      const listaAlumnos = snapStudents.docs.map(d => ({ id: d.id, ...d.data() }));
      listaAlumnos.sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')));
      setStudents(listaAlumnos);

      await fetchCasos(id);
    } catch (error) { console.error("Error obteniendo datos iniciales:", error); } finally { setLoading(false); }
  };

  const fetchCasos = async (id) => {
    const qCasos = query(collection(db, "convivencia_casos"), where("schoolId", "==", id));
    const snapCasos = await getDocs(qCasos);
    const listaCasos = snapCasos.docs.map(d => ({ id: d.id, ...d.data() }));
    
    // 👈 NUEVO: Ordenar para que los casos 'Cerrado' vayan siempre al final
    listaCasos.sort((a, b) => {
      const aIsCerrado = a.estado === 'Cerrado' ? 1 : 0;
      const bIsCerrado = b.estado === 'Cerrado' ? 1 : 0;
      
      // Si uno está cerrado y el otro no, el cerrado va después
      if (aIsCerrado !== bIsCerrado) {
        return aIsCerrado - bIsCerrado;
      }
      
      // Si ambos están en el mismo estado, los ordenamos por fecha más reciente
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return timeB - timeA;
    });

    setCasos(listaCasos);
  };

  const handleSaveNuevoCaso = async (e) => {
    e.preventDefault();
    if (!newCaso.categoria || !newCaso.protocolo || !newCaso.descripcion) return toast.error("Faltan datos obligatorios.");
    
    setSaving(true);
    try {
      const casoData = {
        schoolId,
        gravedad: newCaso.gravedad,
        categoria: newCaso.categoria,
        protocolo: newCaso.protocolo,
        descripcion: newCaso.descripcion,
        fechaIncidente: newCaso.fechaIncidente,
        estado: 'Abierto', 
        reportadoPor: currentUserData.nombre,
        createdAt: new Date().toISOString(), 
        historialEdicionesRelato: [],
        involucrados: [], 
        actuaciones: [],
        archivos: [] 
      };

      await addDoc(collection(db, "convivencia_casos"), casoData);
      setIsNewCasoModalOpen(false);
      setNewCaso({ gravedad: 'Leve', categoria: '', protocolo: '', descripcion: '', fechaIncidente: new Date().toISOString().split('T')[0] });
      await fetchCasos(schoolId);
      toast.success("Ficha inicial del caso creada. Ahora puedes añadir involucrados.");
    } catch (error) {
      console.error(error);
      toast.error("Error al registrar el caso.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRelatoEdit = async () => {
    if (!editedRelatoText.trim()) return toast.error("El relato no puede estar vacío.");
    setSaving(true);
    try {
      const cambioLog = {
        fechaEdicion: new Date().toISOString(),
        editadoPor: currentUserData.nombre,
        textoAnterior: selectedCaso.descripcion
      };

      const casoRef = doc(db, "convivencia_casos", selectedCaso.id);
      await updateDoc(casoRef, {
        descripcion: editedRelatoText,
        historialEdicionesRelato: arrayUnion(cambioLog)
      });

      setSelectedCaso(prev => ({
        ...prev,
        descripcion: editedRelatoText,
        historialEdicionesRelato: [...(prev.historialEdicionesRelato || []), cambioLog]
      }));
      setIsEditingRelato(false);
      await fetchCasos(schoolId);
      toast.success("Relato inicial corregido con registro de auditoría.");
    } catch (error) {
      toast.error("No se pudo editar el relato.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddInvolucrado = async (studentData = null) => {
    let persona = {};
    if (studentData) {
      persona = {
        id: studentData.id,
        nombre: studentData.nombre,
        rut: studentData.rut,
        curso: studentData.curso,
        tipo: 'Estudiante',
        rol: newInvolucradoPersona.rol
      };
    } else {
      if (!newInvolucradoPersona.nombreManual.trim()) return toast.error("Ingresa el nombre del participante.");
      persona = {
        id: 'manual_' + Date.now(),
        nombre: newInvolucradoPersona.nombreManual,
        rut: newInvolucradoPersona.rutManual || 'N/A',
        curso: newInvolucradoPersona.cursoManual || 'N/A',
        tipo: newInvolucradoPersona.tipo,
        rol: newInvolucradoPersona.rol
      };
    }

    try {
      const casoRef = doc(db, "convivencia_casos", selectedCaso.id);
      const nuevosInvolucrados = [...(selectedCaso.involucrados || []), persona];
      await updateDoc(casoRef, { involucrados: nuevosInvolucrados });

      setSelectedCaso(prev => ({ ...prev, involucrados: nuevosInvolucrados }));
      setSearchInvolucradoTerm('');
      setNewInvolucradoPersona(prev => ({ ...prev, nombreManual: '', rutManual: '', cursoManual: '' }));
      setShowInvolucradoDropdown(false);
      await fetchCasos(schoolId);
      toast.success("Participante añadido al caso.");
    } catch (error) {
      toast.error("No se pudo agregar al involucrado.");
    }
  };

  const handleAddActuacion = async (e) => {
    e.preventDefault();
    if (newActuacion.involucradoIndex === '') return toast.error("Debes seleccionar a qué participante aplica esta acción.");
    if (!newActuacion.detalle) return toast.error("Ingresa el detalle de la actuación.");
    
    if (newActuacion.medidaAplicada.includes('Suspensión')) {
      if (!newActuacion.fechaInicioSuspension || !newActuacion.fechaFinSuspension) {
        return toast.error("Especifica el rango de fechas (Desde / Hasta) de la suspensión.");
      }
    }
    
    setSaving(true);
    try {
      const involucrado = selectedCaso.involucrados[Number(newActuacion.involucradoIndex)];
      const actuacionItem = {
        fecha: new Date(newActuacion.fecha + 'T12:00:00').toISOString(),
        tipo: newActuacion.tipo,
        targetPersona: involucrado.nombre,
        targetRol: involucrado.rol,
        detalle: newActuacion.detalle,
        medidaAplicada: newActuacion.medidaAplicada || 'Ninguna',
        suspensionDesde: newActuacion.medidaAplicada.includes('Suspensión') ? newActuacion.fechaInicioSuspension : '',
        suspensionHasta: newActuacion.medidaAplicada.includes('Suspensión') ? newActuacion.fechaFinSuspension : '',
        registradoPor: currentUserData.nombre,
        eliminado: false
      };

      const casoRef = doc(db, "convivencia_casos", selectedCaso.id);
      await updateDoc(casoRef, {
        actuaciones: arrayUnion(actuacionItem),
        estado: 'En Proceso' 
      });

      setSelectedCaso(prev => ({ ...prev, actuaciones: [...(prev.actuaciones || []), actuacionItem], estado: 'En Proceso' }));
      setNewActuacion({ involucradoIndex: '', tipo: 'Entrevista Alumno', detalle: '', medidaAplicada: '', fecha: new Date().toISOString().split('T')[0], fechaInicioSuspension: '', fechaFinSuspension: '' });
      await fetchCasos(schoolId);
      toast.success("Actuación registrada para el participante.");
    } catch (error) {
      console.error(error);
      toast.error("Error al guardar la actuación.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateActuacion = async (index) => {
    if (!editingActuacionForm.detalle.trim()) return toast.error("El detalle no puede estar vacío."); 
    if (editingActuacionForm.medidaAplicada.includes('Suspensión') && !editingActuacionForm.diasSuspension) {
      return toast.error("Debes especificar los días de suspensión."); 
    }

    setSaving(true);
    try {
      const updatedActuaciones = [...selectedCaso.actuaciones];
      const itemAnterior = updatedActuaciones[index];

      const registroCambio = {
        fechaModificacion: new Date().toISOString(),
        modificadoPor: currentUserData.nombre,
        detalleAnterior: itemAnterior.detalle,
        medidaAnterior: itemAnterior.medidaAplicada,
        diasAnterior: itemAnterior.diasSuspension || 'No aplica',
        fechaAnterior: itemAnterior.fecha,
        tipoCambio: 'Edición'
      };

      updatedActuaciones[index] = {
        ...itemAnterior,
        detalle: editingActuacionForm.detalle,
        medidaAplicada: editingActuacionForm.medidaAplicada || 'Ninguna',
        diasSuspension: editingActuacionForm.medidaAplicada.includes('Suspensión') ? editingActuacionForm.diasSuspension : '',
        fecha: new Date(editingActuacionForm.fecha + 'T12:00:00').toISOString(),
        historialEdiciones: [...(itemAnterior.historialEdiciones || []), registroCambio]
      };

      await updateDoc(doc(db, "convivencia_casos", selectedCaso.id), { actuaciones: updatedActuaciones });
      setSelectedCaso(prev => ({ ...prev, actuaciones: updatedActuaciones }));
      setEditingActuacionIndex(null);
      await fetchCasos(schoolId);
      toast.success("Actuación actualizada."); 
    } catch (error) {
      console.error(error);
      toast.error("Error al actualizar la actuación."); 
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteActuacion = async (index) => {
    if (!window.confirm("¿Estás seguro de eliminar este registro? Quedará oculto, pero disponible para auditorías.")) return;
    
    setSaving(true);
    try {
      const updatedActuaciones = [...selectedCaso.actuaciones];
      const itemToBorrar = updatedActuaciones[index];

      const registroCambio = {
        fechaModificacion: new Date().toISOString(),
        modificadoPor: currentUserData.nombre,
        detalleAnterior: itemToBorrar.detalle, 
        tipoCambio: 'Eliminación (Oculto)'
      };

      updatedActuaciones[index] = {
        ...itemToBorrar,
        eliminado: true,
        historialEdiciones: [...(itemToBorrar.historialEdiciones || []), registroCambio]
      };

      await updateDoc(doc(db, "convivencia_casos", selectedCaso.id), { actuaciones: updatedActuaciones });
      setSelectedCaso(prev => ({ ...prev, actuaciones: updatedActuaciones }));
      await fetchCasos(schoolId);
      toast.success("Registro eliminado exitosamente."); 
    } catch (error) {
      console.error(error);
      toast.error("Error al intentar eliminar."); 
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedCaso || !schoolId) return;
    
    setUploadingFile(true);
    try {
      const fileRef = ref(storage, `convivencia/${schoolId}/${selectedCaso.id}/${Date.now()}_${file.name}`);
      await uploadBytes(fileRef, file);
      const url = await getDownloadURL(fileRef);

      const nuevoArchivo = {
        id: 'file_' + Date.now(),
        nombre: file.name,
        url: url,
        fechaSubida: new Date().toISOString(),
        subidoPor: currentUserData.nombre,
        eliminado: false 
      };

      const casoRef = doc(db, "convivencia_casos", selectedCaso.id);
      await updateDoc(casoRef, { archivos: arrayUnion(nuevoArchivo) });

      setSelectedCaso(prev => ({ ...prev, archivos: [...(prev.archivos || []), nuevoArchivo] }));
      await fetchCasos(schoolId);
      toast.success("Documento de evidencia adjuntado.");
    } catch (error) {
      toast.error("No se pudo subir el archivo.");
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteFile = async (fileId) => {
    if (!window.confirm("¿Seguro que deseas eliminar este archivo de evidencia? Quedará registrado en la auditoría fiscal.")) return;
    try {
      const nuevosArchivos = selectedCaso.archivos.map(f => f.id === fileId ? { ...f, eliminado: true, borradoPor: currentUserData.nombre, fechaBorrado: new Date().toISOString() } : f);
      await updateDoc(doc(db, "convivencia_casos", selectedCaso.id), { archivos: nuevosArchivos });
      
      setSelectedCaso(prev => ({ ...prev, archivos: nuevosArchivos }));
      await fetchCasos(schoolId);
      toast.success("Evidencia retirada de la vista activa.");
    } catch (error) {
      toast.error("No se pudo ocultar el archivo.");
    }
  };

  const handleCerrarCaso = async () => {
    if (!window.confirm("¿Estás seguro de cerrar este caso? Ya no se podrán agregar más actuaciones.")) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "convivencia_casos", selectedCaso.id), { estado: 'Cerrado' });
      setSelectedCaso(prev => ({ ...prev, estado: 'Cerrado' }));
      await fetchCasos(schoolId);
      toast.success("Caso cerrado reglamentariamente.");
    } catch (error) { console.error(error); } finally { setSaving(false); }
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      await updateDoc(doc(db, "schools", schoolId), { convivenciaConfig });
      toast.success("Configuración de protocolos actualizada.");
    } catch (error) { console.error(error); } finally { setSaving(false); }
  };

  const addItemToConfig = (field, value, setterFunc) => {
    if (!value.trim()) return;
    setConvivenciaConfig(prev => ({ ...prev, [field]: [...prev[field], value.trim()] }));
    setterFunc('');
  };

  // 👈 NUEVO: En vez de simplemente cambiar el estado, ahora invoca la función para agregar al involucrado
  const handlePredictiveSearchClick = (e, student) => {
    e.preventDefault(); 
    handleAddInvolucrado(student);
  };

  const filteredStudentsPredictive = students.filter(s => {
    if (!searchInvolucradoTerm.trim()) return false;
    return s.nombre.toLowerCase().includes(searchInvolucradoTerm.toLowerCase()) || s.rut.includes(searchInvolucradoTerm);
  });

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        
        <div className="flex bg-white p-2 rounded-2xl border border-slate-200 shadow-sm w-fit">
          <button onClick={() => setActiveTab('casos')} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all outline-none cursor-pointer ${ activeTab === 'casos' ? 'bg-purple-50 text-purple-600' : 'text-slate-500 hover:bg-slate-50' }`}><ShieldAlert size={18} /> Gestión de Casos</button>
          <button onClick={() => setActiveTab('configuracion')} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all outline-none cursor-pointer ${ activeTab === 'configuracion' ? 'bg-purple-50 text-purple-600' : 'text-slate-500 hover:bg-slate-50' }`}><Settings size={18} /> Protocolos (RICE)</button>
        </div>

        {activeTab === 'casos' && (
          <div className="space-y-6 animate-in fade-in">
            <div className="flex justify-between items-center bg-white p-6 rounded-[24px] border border-slate-200 shadow-sm flex-wrap gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-800">Casos Disciplinarios y Clima</h3>
                <p className="text-sm font-medium text-slate-500">Supervisa incidentes, aplica protocolos y gestiona múltiples implicados.</p>
              </div>
              <button onClick={() => setIsNewCasoModalOpen(true)} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-black text-sm hover:bg-black flex items-center gap-2 transition-all shadow-lg shadow-slate-200 cursor-pointer">
                <Plus size={18}/> DECRETAR NUEVO CASO
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {loading ? (
                <div className="col-span-full py-12 flex justify-center"><Loader2 className="animate-spin text-purple-500" size={40}/></div>
              ) : casos.length === 0 ? (
                <div className="col-span-full bg-white p-12 rounded-[32px] border border-slate-200 text-center shadow-sm">
                  <ShieldCheck size={64} className="mx-auto text-emerald-200 mb-4" />
                  <h3 className="text-xl font-black text-slate-700">Comunidad Pacífica</h3>
                  <p className="text-sm font-medium text-slate-500 mt-2">No hay bitácoras de convivencia abiertas.</p>
                </div>
              ) : (
                casos.map(caso => (
                  <div key={caso.id} onClick={() => { setSelectedCaso(caso); setEditedRelatoText(caso.descripcion); setIsViewCasoModalOpen(true); }} className="bg-white p-6 rounded-[24px] border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-4">
                      <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border bg-amber-50 text-amber-700 border-amber-200`}>
                        {caso.gravedad}
                      </span>
                      <span className={`text-[10px] font-black uppercase tracking-widest ${caso.estado === 'Cerrado' ? 'text-emerald-500' : 'text-blue-500'}`}>
                        {caso.estado}
                      </span>
                    </div>
                    <h4 className="font-black text-base text-slate-800 leading-tight mb-1 group-hover:text-purple-600 transition-colors truncate">Caso: {caso.categoria}</h4>
                    <p className="text-xs font-bold text-slate-400 mb-4">Incidente: {new Date(caso.fechaIncidente + 'T12:00:00').toLocaleDateString('es-CL')}</p>
                    
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mb-4 text-xs font-medium text-slate-600 line-clamp-2">
                      {caso.descripcion}
                    </div>
                    
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest pt-3 border-t border-slate-100">
                      <span>{caso.involucrados?.length || 0} Implicados | {caso.actuaciones?.length || 0} Acciones</span>
                      <span className="flex items-center gap-1">Ver Ficha Completa <FileText size={12}/></span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'configuracion' && (
          <div className="space-y-6 animate-in fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-xl"><AlertTriangle size={24}/></div>
                  <h4 className="font-black text-slate-800 text-lg">Tipos de Faltas</h4>
                </div>
                <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                  {convivenciaConfig.categoriasFaltas.map((cat, index) => (
                    <div key={index} className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                      <input type="text" value={cat} onChange={(e) => {
                        const updated = [...convivenciaConfig.categoriasFaltas];
                        updated[index] = e.target.value;
                        setConvivenciaConfig({...convivenciaConfig, categoriasFaltas: updated});
                      }} className="w-full bg-transparent font-bold text-sm text-slate-700 outline-none" />
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <input type="text" value={newItemFalta} onChange={(e) => setNewItemFalta(e.target.value)} placeholder="Nueva falta..." className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium outline-none" />
                  <button onClick={() => addItemToConfig('categoriasFaltas', newItemFalta, setNewItemFalta)} className="bg-amber-100 text-amber-700 px-3 rounded-xl"><Plus size={18}/></button>
                </div>
              </div>

              <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                  <div className="p-3 bg-purple-50 text-purple-600 rounded-xl"><ShieldAlert size={24}/></div>
                  <h4 className="font-black text-slate-800 text-lg">Protocolos de Actuación</h4>
                </div>
                <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                  {(convivenciaConfig.protocolos || []).map((prot, index) => (
                    <div key={index} className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                      <input type="text" value={prot} onChange={(e) => {
                        const updated = [...(convivenciaConfig.protocolos || [])];
                        updated[index] = e.target.value;
                        setConvivenciaConfig({...convivenciaConfig, protocolos: updated});
                      }} className="w-full bg-transparent font-bold text-sm text-slate-700 outline-none" />
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <input type="text" value={newItemProtocolo} onChange={(e) => setNewItemProtocolo(e.target.value)} placeholder="Nuevo protocolo..." className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium outline-none" />
                  <button onClick={() => addItemToConfig('protocolos', newItemProtocolo, setNewItemProtocolo)} className="bg-purple-100 text-purple-700 px-3 rounded-xl"><Plus size={18}/></button>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><FileSignature size={24}/></div>
                <h4 className="font-black text-slate-800 text-xl">Medidas Disciplinarias / Reglamento</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[250px] overflow-y-auto pr-1">
                {convivenciaConfig.medidasDisciplinarias.map((medida, index) => (
                  <div key={index} className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                    <input type="text" value={medida} onChange={(e) => {
                      const updated = [...convivenciaConfig.medidasDisciplinarias];
                      updated[index] = e.target.value;
                      setConvivenciaConfig({...convivenciaConfig, medidasDisciplinarias: updated});
                    }} className="w-full bg-transparent font-bold text-sm text-slate-700 outline-none" />
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <input type="text" value={newItemMedida} onChange={(e) => setNewItemMedida(e.target.value)} placeholder="Nueva medida..." className="w-full max-w-md bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium outline-none" />
                <button onClick={() => addItemToConfig('medidasDisciplinarias', newItemMedida, setNewItemMedida)} className="bg-emerald-100 text-emerald-700 px-6 font-bold rounded-xl flex items-center gap-1"><Plus size={16}/> Agregar</button>
              </div>
            </div>

            <div className="flex justify-end">
              <button onClick={handleSaveConfig} disabled={saving} className="bg-slate-900 text-white px-8 py-4 rounded-xl font-black text-sm flex items-center gap-2 hover:bg-black transition-all shadow-xl disabled:opacity-50">
                {saving ? <Loader2 className="animate-spin" size={20}/> : <Save size={20}/>} GUARDAR EN RICE
              </button>
            </div>
          </div>
        )}

      </div>

      {/* MODAL: APERTURAR CASO BASE */}
      {isNewCasoModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-black text-2xl text-slate-800">Apertura de Expediente</h3>
                <p className="text-sm font-medium text-slate-500">Registra el evento y el relato oficial inicial.</p>
              </div>
              <button onClick={() => setIsNewCasoModalOpen(false)} className="text-slate-400 hover:text-red-500"><X size={24}/></button>
            </div>
            
            <form onSubmit={handleSaveNuevoCaso} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Falta Reglamentaria</label>
                  <select required value={newCaso.categoria} onChange={(e) => setNewCaso({...newCaso, categoria: e.target.value})} className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-xs text-slate-700">
                    <option value="">Seleccionar Falta...</option>
                    {convivenciaConfig.categoriasFaltas.map((cat, idx) => <option key={idx} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Fecha del Suceso</label>
                  <input required type="date" value={newCaso.fechaIncidente} onChange={(e) => setNewCaso({...newCaso, fechaIncidente: e.target.value})} className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm text-slate-700" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nivel de Gravedad inicial</label>
                  <select required value={newCaso.gravedad} onChange={(e) => setNewCaso({...newCaso, gravedad: e.target.value})} className="w-full px-4 py-3 mt-1 border rounded-xl outline-none font-black text-xs bg-amber-50 text-amber-700 border-amber-200">
                    <option value="Leve">Falta Leve</option>
                    <option value="Grave">Falta Grave</option>
                    <option value="Gravísima">Falta Gravísima</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-purple-500 ml-1">Protocolo Activado</label>
                  <select required value={newCaso.protocolo} onChange={(e) => setNewCaso({...newCaso, protocolo: e.target.value})} className="w-full px-4 py-3 mt-1 bg-purple-50 border border-purple-200 rounded-xl outline-none font-bold text-xs text-purple-900">
                    <option value="">Seleccionar Protocolo...</option>
                    {(convivenciaConfig.protocolos || []).map((prot, idx) => <option key={idx} value={prot}>{prot}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Relato Inicial de los Hechos</label>
                <textarea required value={newCaso.descripcion} onChange={(e) => setNewCaso({...newCaso, descripcion: e.target.value})} placeholder="Escribe la bitácora exacta de lo acontecido..." className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm text-slate-700 h-36 resize-none" />
              </div>

              <button type="submit" disabled={saving} className="w-full bg-purple-600 text-white py-4 rounded-xl font-black flex justify-center items-center gap-2 hover:bg-purple-700 shadow-lg mt-4 disabled:opacity-50">
                {saving ? <Loader2 className="animate-spin" size={18}/> : <CheckCircle2 size={18}/>} APERTURAR EXPEDIENTE BASAL
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VER CASO Y SUB-SISTEMA COMPLETO DE INVOLUCRADOS / ACTUACIONES */}
      {isViewCasoModalOpen && selectedCaso && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-6xl shadow-2xl h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 relative">
            
            <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex justify-between items-start shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest border bg-amber-50 text-amber-700 border-amber-200">{selectedCaso.gravedad}</span>
                  <span className="px-3 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-purple-100 text-purple-700">{selectedCaso.protocolo}</span>
                  <span className="px-3 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-slate-900 text-white">Estado: {selectedCaso.estado}</span>
                </div>
                <h3 className="font-black text-2xl text-slate-800">Expediente RICE: {selectedCaso.categoria}</h3>
                <p className="text-xs font-bold text-slate-400">Creado el {new Date(selectedCaso.createdAt || Date.now()).toLocaleDateString('es-CL')} • Reportado por {selectedCaso.reportadoPor}</p>
              </div>
              <button onClick={() => setIsViewCasoModalOpen(false)} className="text-slate-400 hover:text-red-500 bg-white p-2 rounded-xl shadow-sm border border-slate-100"><X size={24}/></button>
            </div>

            <div className="flex flex-1 overflow-hidden flex-col lg:flex-row relative">
              
              <div className="w-full lg:w-1/3 border-r border-slate-100 bg-white flex flex-col overflow-hidden p-6 overflow-y-auto space-y-6">
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Relato del Suceso</h4>
                    {!isEditingRelato && selectedCaso.estado !== 'Cerrado' && (
                      <button onClick={() => setIsEditingRelato(true)} className="text-xs text-blue-600 font-bold flex items-center gap-1"><Edit3 size={12}/> Corregir Relato</button>
                    )}
                  </div>
                  
                  {isEditingRelato ? (
                    <div className="space-y-2">
                      <textarea value={editedRelatoText} onChange={(e) => setEditedRelatoText(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium h-32 resize-none h-[200px]" />
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setIsEditingRelato(false)} className="px-2 py-1 text-xs font-bold text-slate-400">Cancelar</button>
                        <button onClick={handleSaveRelatoEdit} disabled={saving} className="bg-blue-600 text-white px-3 py-1 rounded-lg text-xs font-black flex items-center gap-1">{saving ? <Loader2 size={12} className="animate-spin"/> : <Save size={12}/>} Guardar Cambio</button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs font-medium text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-100 whitespace-pre-wrap leading-relaxed h-[200px] overflow-y-auto">
                      {selectedCaso.descripcion}
                    </div>
                  )}

                  {selectedCaso.historialEdicionesRelato && selectedCaso.historialEdicionesRelato.length > 0 && (
                    <div className="bg-amber-50/50 p-2.5 rounded-xl border border-amber-100 space-y-1 mt-2">
                      <p className="text-[9px] font-black text-amber-700 uppercase tracking-tight">Logs de Corrección Legal:</p>
                      {selectedCaso.historialEdicionesRelato.map((log, lIdx) => (
                        <p key={lIdx} className="text-[8px] font-medium text-slate-400 leading-none">Corregido por {log.editadoPor} el {new Date(log.fechaEdicion).toLocaleDateString('es-CL')}</p>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Evidencias Adjuntas</h4>
                    {selectedCaso.estado !== 'Cerrado' && (
                      <div>
                        <input type="file" id="evidencia-file" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                        <label htmlFor="evidencia-file" className="text-[10px] font-bold bg-purple-50 text-purple-600 px-2.5 py-1.5 rounded-lg border border-purple-100 flex items-center gap-1 cursor-pointer hover:bg-purple-100">
                          {uploadingFile ? <Loader2 size={12} className="animate-spin"/> : <UploadCloud size={12}/>} Adjuntar Acta
                        </label>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
                    {selectedCaso.archivos?.filter(f => !f.eliminado).length === 0 ? (
                      <p className="text-[11px] text-slate-400 font-medium text-center p-4 border border-dashed rounded-xl bg-slate-50/50">No hay documentos cargados.</p>
                    ) : (
                      selectedCaso.archivos?.filter(f => !f.eliminado).map((file) => (
                        <div key={file.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-bold shadow-sm">
                          <a href={file.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-slate-700 truncate mr-2 flex-1 hover:text-purple-600">
                            <Paperclip size={14} className="text-slate-400 shrink-0"/>
                            <span className="truncate">{file.nombre}</span>
                          </a>
                          {selectedCaso.estado !== 'Cerrado' && (
                            <button onClick={() => handleDeleteFile(file.id)} className="text-slate-300 hover:text-red-500 p-1 rounded shrink-0"><Trash2 size={14}/></button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {selectedCaso.estado !== 'Cerrado' && (
                  <button onClick={handleCerrarCaso} className="w-full bg-slate-900 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-md hover:bg-black transition-colors">
                    <ShieldCheck size={16}/> CERRAR EXPEDIENTE (RICE)
                  </button>
                )}
              </div>

              {/* PANEL CENTRAL: INVOLUCRADOS MÚLTIPLES Y REGISTRO DE ACTUACIONES */}
              <div className="w-full lg:w-2/3 flex flex-col bg-slate-50/30 overflow-hidden p-6 space-y-6 flex-1 relative">
                
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-1"><Users size={14}/> Participantes Involucrados</h4>
                  
                  {selectedCaso.estado !== 'Cerrado' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-slate-50 p-3 rounded-xl border border-slate-100 relative z-40">
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase">Tipo Participante</label>
                        <select value={newInvolucradoPersona.tipo} onChange={(e) => setNewInvolucradoPersona({...newInvolucradoPersona, tipo: e.target.value})} className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold outline-none cursor-pointer focus:ring-1 focus:ring-purple-500">
                          <option value="Estudiante">Estudiante</option>
                          <option value="Apoderado">Apoderado / Tutor</option>
                          <option value="Docente">Docente / Funcionario</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase">Rol en el Incidente</label>
                        <select value={newInvolucradoPersona.rol} onChange={(e) => setNewInvolucradoPersona({...newInvolucradoPersona, rol: e.target.value})} className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold outline-none cursor-pointer focus:ring-1 focus:ring-purple-500">
                          <option value="Agresor">Agresor / Denunciado</option>
                          <option value="Víctima">Víctima / Afectado</option>
                          <option value="Testigo">Testigo</option>
                        </select>
                      </div>

                      {newInvolucradoPersona.tipo === 'Estudiante' ? (
                        <div className="relative">
                          <label className="text-[9px] font-black text-purple-600 uppercase">Buscar Alumno (Nombre o RUT)</label>
                          <div className="flex items-center bg-white border border-purple-200 rounded-lg px-2 py-1.5 focus-within:ring-1 focus-within:ring-purple-500">
                            <Search size={14} className="text-slate-400 mr-1"/>
                            <input type="text" value={searchInvolucradoTerm} onChange={(e) => { setSearchInvolucradoTerm(e.target.value); setShowInvolucradoDropdown(true); }} placeholder="Escribe..." className="w-full bg-transparent text-xs font-bold outline-none" />
                          </div>
                          
                          {showInvolucradoDropdown && filteredStudentsPredictive.length > 0 && (
                            <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-40 overflow-y-auto z-50 divide-y divide-slate-50 shadow-purple-200 animate-in fade-in zoom-in-95">
                              {filteredStudentsPredictive.map(s => (
                                <button type="button" key={s.id} onClick={(e) => handlePredictiveSearchClick(e, s)} className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-purple-50 flex justify-between items-center transition-colors">
                                  <span>{s.nombre}</span><span className="text-[10px] text-slate-400">{s.curso}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex gap-2 sm:col-span-1 items-end relative z-30">
                          <div className="flex-1 min-w-0">
                            <label className="text-[9px] font-black text-slate-400 uppercase truncate">Nombre Completo</label>
                            <input type="text" value={newInvolucradoPersona.nombreManual} onChange={(e) => setNewInvolucradoPersona({...newInvolucradoPersona, nombreManual: e.target.value})} placeholder="Ej: Juan Pérez" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold outline-none focus:ring-1 focus:ring-purple-500" />
                          </div>
                          <button onClick={() => handleAddInvolucrado(null)} className="bg-slate-900 text-white p-2 rounded-lg text-xs font-bold h-9 flex items-center justify-center shrink-0 hover:bg-black transition-colors"><Plus size={16}/></button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 max-h-[100px] overflow-y-auto pr-1">
                    {selectedCaso.involucrados?.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No se han registrado participantes vinculados a este expediente.</p>
                    ) : (
                      selectedCaso.involucrados?.map((inv, idx) => (
                        <div key={idx} className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-black shadow-sm ${inv.rol === 'Agresor' ? 'bg-rose-50 text-rose-800 border-rose-100' : inv.rol === 'Víctima' ? 'bg-blue-50 text-blue-800 border-blue-100' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                          <User size={12}/>
                          <div>
                            <p className="leading-none">{inv.nombre} <span className="text-[9px] opacity-60">({inv.tipo})</span></p>
                            <p className="text-[8px] uppercase font-bold tracking-wider mt-0.5 opacity-80 truncate max-w-[200px]">Rol: {inv.rol} {inv.curso !== 'N/A' && `• ${inv.curso}`}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar relative z-10">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Historial de Acciones Obradas / Debido Proceso</h4>
                  
                  {(selectedCaso.actuaciones?.filter(act => !act.eliminado) || []).length === 0 ? (
                    <div className="text-center p-6 border-2 border-dashed border-slate-200 rounded-2xl bg-white text-slate-400 font-bold text-xs mt-3 h-[100px] flex items-center justify-center shadow-sm">
                      Aún no hay citaciones, entrevistas ni medidas registradas en este caso.
                    </div>
                  ) : (
                    selectedCaso.actuaciones.map((act, indexOriginal) => {
                      if(act.eliminado) return null;
                      return (
                      <div key={indexOriginal} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative before:absolute before:left-0 before:top-3 before:bottom-3 before:w-1 before:bg-purple-500 before:rounded-r-md flex justify-between items-start transition-shadow hover:shadow-purple-100 hover:shadow-md animate-in fade-in-50 duration-200">
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-black uppercase bg-purple-50 text-purple-700 px-2 py-0.5 rounded shadow-inner">{act.tipo}</span>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded shadow-inner ${act.targetRol === 'Agresor' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'}`}>Para: {act.targetPersona} ({act.targetRol})</span>
                            
                            {act.medidaAplicada && act.medidaAplicada !== 'Ninguna' && (
                              <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-100 px-2 py-0.5 rounded flex items-center gap-1 shadow-inner">
                                <AlertTriangle size={10}/> {act.medidaAplicada}
                                {act.suspensionDesde && ` [${new Date(act.suspensionDesde + 'T12:00:00').toLocaleDateString('es-CL')} al ${new Date(act.suspensionHasta + 'T12:00:00').toLocaleDateString('es-CL')}]`}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-medium text-slate-600 leading-relaxed whitespace-pre-wrap">{act.disabled ? 'Registro reservado por reajuste.' : act.detalle}</p>
                          <p className="text-[9px] font-bold text-slate-400 uppercase pt-1 border-t border-slate-50 text-right">Sustanciado por: {act.registradoPor} • {new Date(act.fecha).toLocaleDateString('es-CL')}</p>
                        </div>
                        {selectedCaso.estado !== 'Cerrado' && (
                          <button onClick={() => handleDeleteActuacion(indexOriginal)} className="text-slate-300 hover:text-red-500 p-1 rounded shrink-0 ml-2"><Trash2 size={14}/></button>
                        )}
                      </div>
                    )})
                  )}
                </div>

                {selectedCaso.estado !== 'Cerrado' && selectedCaso.involucrados?.length > 0 && (
                  <form onSubmit={handleAddActuacion} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xl shrink-0 space-y-3 shadow-purple-50">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase truncate">Aplicar Acción A:</label>
                        <select required value={newActuacion.involucradoIndex} onChange={(e) => setNewActuacion({...newActuacion, involucradoIndex: e.target.value})} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer focus:ring-1 focus:ring-purple-500">
                          <option value="">Selecciona Implicado...</option>
                          {selectedCaso.involucrados?.map((inv, idx) => (
                            <option key={idx} value={idx}>{inv.nombre} ({inv.rol})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase">Tipo de Acción</label>
                        <select value={newActuacion.tipo} onChange={(e) => setNewActuacion({...newActuacion, tipo: e.target.value})} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer focus:ring-1 focus:ring-purple-500">
                          <option value="Entrevista Alumno">Entrevista Alumno</option>
                          <option value="Entrevista Apoderado">Entrevista Apoderado</option>
                          <option value="Mediación Escolar">Mediación Escolar</option>
                          <option value="Aplicación de Medida">Aplicación de Medida Disciplinaria</option>
                          <option value="Derivación Externa">Derivación a CESFAM/OPD</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase">Medida / Sanción RICE</label>
                        <select value={newActuacion.medidaAplicada} onChange={(e) => setNewActuacion({...newActuacion, medidaAplicada: e.target.value})} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer focus:ring-1 focus:ring-purple-500">
                          <option value="">Ninguna / Solo Bitácora</option>
                          {convivenciaConfig.medidasDisciplinarias.map((medida, idx) => <option key={idx} value={medida}>{medida}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase">Fecha Actuación</label>
                        <input type="date" value={newActuacion.fecha} onChange={(e) => setNewActuacion({...newActuacion, fecha: e.target.value})} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-1 focus:ring-purple-500" />
                      </div>
                    </div>

                    {newActuacion.medidaAplicada.includes('Suspensión') && (
                      <div className="grid grid-cols-2 gap-4 p-3 bg-rose-50/50 border border-rose-100 rounded-xl animate-in slide-in-from-top-2 duration-300">
                        <div>
                          <label className="text-[9px] font-black text-rose-700 uppercase">Suspensión Desde</label>
                          <input required type="date" value={newActuacion.fechaInicioSuspension} onChange={(e) => setNewActuacion({...newActuacion, fechaInicioSuspension: e.target.value})} className="w-full p-2 bg-white border border-rose-200 rounded-lg text-xs font-bold outline-none focus:ring-1 focus:ring-rose-500" />
                        </div>
                        <div>
                          <label className="text-[9px] font-black text-rose-700 uppercase">Suspensión Hasta (Inclusivo)</label>
                          <input required type="date" value={newActuacion.fechaFinSuspension} onChange={(e) => setNewActuacion({...newActuacion, fechaFinSuspension: e.target.value})} className="w-full p-2 bg-white border border-rose-200 rounded-lg text-xs font-bold outline-none focus:ring-1 focus:ring-rose-500" />
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2 items-end">
                      <textarea required value={newActuacion.detalle} onChange={(e) => setNewActuacion({...newActuacion, detalle: e.target.value})} placeholder="Registra las actas, declaraciones firmadas, descargos o compromisos acordados..." className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium h-16 resize-none outline-none focus:ring-1 focus:ring-purple-500 h-[80px]" />
                      <button type="submit" disabled={saving} className="bg-purple-600 text-white px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider hover:bg-purple-700 h-11 shrink-0 flex items-center justify-center shadow-md shadow-purple-200 disabled:opacity-50 transition-colors h-[80px] w-[80px] shrink-0">
                        {saving ? <Loader2 size={16} className="animate-spin"/> : <MessageSquare size={16}/>}
                      </button>
                    </div>
                  </form>
                )}
              </div>

            </div>

          </div>
        </div>
      )}

    </>
  );
};

export default SchoolConvivencia;