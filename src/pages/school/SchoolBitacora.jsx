import React, { useState, useEffect } from 'react';
import { Search, Filter, Phone, MessageCircle, Building2, MapPin, Plus, Loader2, User, Clock, CheckCircle2, History, Save, Edit3, X, Contact, Users, CalendarDays, ShieldAlert } from 'lucide-react';
import { db, auth } from '../../firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, getDoc, doc, updateDoc } from 'firebase/firestore'; 
import { onAuthStateChanged } from 'firebase/auth';
import toast from 'react-hot-toast'; 

const SchoolBitacora = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [schoolId, setSchoolId] = useState(null);
  const [currentUserData, setCurrentUserData] = useState({ nombre: 'Usuario Administrativo', email: '' });

  const [students, setStudents] = useState([]);
  const [cursosUnicos, setCursosUnicos] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCurso, setFilterCurso] = useState('Todos');

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [bitacoraHistory, setBitacoraHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // 👈 NUEVO: Estado con fecha editable para el formulario nuevo
  const [newEntry, setNewEntry] = useState({ 
    tipoContacto: 'Llamada Telefónica', 
    observacion: '',
    fechaRegistro: new Date().toISOString().slice(0, 16) // Toma fecha y hora actual en formato local (YYYY-MM-DDTHH:mm)
  });

  const [filterHistoryType, setFilterHistoryType] = useState('Todos');
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [editingObservacion, setEditingObservacion] = useState('');
  const [updatingEntry, setUpdatingEntry] = useState(false);

  const [isEditContactModalOpen, setIsEditContactModalOpen] = useState(false);
  
  // 👈 NUEVO: Formulario de contacto actualizado con los nuevos campos
  const [contactForm, setContactForm] = useState({
    telefono: '', email: '', direccion: '', programaIntervencion: '',
    nombreApoderado: '', telefonoApoderado: '', emailApoderado: '',
    apoderadoSuplente: ''
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            setSchoolId(data.schoolId);
            setCurrentUserData({ nombre: String(data.name || data.nombre || user.email || 'Usuario'), email: String(user.email || '') });
            fetchStudents(data.schoolId);
          }
        } catch (error) { console.error(error); }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchStudents = async (id) => {
    setLoading(true);
    try {
      const q = query(collection(db, "students"), where("schoolId", "==", id));
      const snap = await getDocs(q);
      const lista = snap.docs.map(d => ({ id: String(d.id), ...d.data() }));
      lista.sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')));
      setStudents(lista);
      const cursos = [...new Set(lista.map(s => String(s.curso || '')).filter(Boolean))].sort();
      setCursosUnicos(cursos);
    } catch (error) {
      console.error("Error obteniendo alumnos:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async (studentId) => {
    setLoadingHistory(true);
    setFilterHistoryType('Todos'); 
    setEditingEntryId(null);
    try {
      const q = query(collection(db, "bitacoras"), where("studentId", "==", String(studentId)));
      const snap = await getDocs(q);
      const listaRegistros = snap.docs.map(d => ({ id: String(d.id), ...d.data() }));
      if (Array.isArray(listaRegistros)) {
        listaRegistros.sort((a, b) => {
          // Si tiene fecha editada manualmente, la usamos para ordenar, sino la de Firebase
          const timeA = a.fechaPersonalizada ? new Date(a.fechaPersonalizada).getTime() : (a?.createdAt?.seconds * 1000) || 0;
          const timeB = b.fechaPersonalizada ? new Date(b.fechaPersonalizada).getTime() : (b?.createdAt?.seconds * 1000) || 0;
          return timeB - timeA;
        });
      }
      setBitacoraHistory(listaRegistros);
    } catch (error) {
      console.error("Error obteniendo bitácora:", error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSelectStudent = (student) => {
    setSelectedStudent(student);
    fetchHistory(student.id);
    
    // Resetear formulario con fecha actual
    setNewEntry({ 
      tipoContacto: 'Llamada Telefónica', 
      observacion: '',
      fechaRegistro: new Date().toISOString().slice(0, 16)
    });
    
    // Poblar formulario de edición
    setContactForm({
      telefono: student.telefono || student.celular || '',
      email: student.email || '',
      direccion: student.direccion || '',
      programaIntervencion: student.programaIntervencion || '',
      nombreApoderado: student.nombreApoderado || '',
      telefonoApoderado: student.telefonoApoderado || '',
      emailApoderado: student.emailApoderado || '',
      apoderadoSuplente: student.apoderadoSuplente || ''
    });
  };

  const handleSaveContactInfo = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const studentRef = doc(db, "students", selectedStudent.id);
      await updateDoc(studentRef, contactForm);
      
      const updatedStudent = { ...selectedStudent, ...contactForm };
      setSelectedStudent(updatedStudent);
      setStudents(prev => prev.map(s => s.id === selectedStudent.id ? updatedStudent : s));
      setIsEditContactModalOpen(false);
      toast.success("Información de contacto actualizada."); 
    } catch (error) {
      console.error(error);
      toast.error("Error al actualizar la información del estudiante."); 
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!newEntry.observacion.trim()) return toast.error("Debes escribir una observación."); 
    
    setSaving(true);
    try {
      const entryData = {
        schoolId: String(schoolId),
        studentId: String(selectedStudent.id),
        studentName: String(selectedStudent.nombre || 'Sin nombre'),
        tipoContacto: String(newEntry.tipoContacto),
        observacion: String(newEntry.observacion),
        fechaPersonalizada: newEntry.fechaRegistro, // 👈 Guardamos la fecha que el profe eligió
        registradoPorNombre: String(currentUserData.nombre),
        registradoPorEmail: String(currentUserData.email),
        createdAt: serverTimestamp() // Seguimos guardando el timestamp real del servidor por seguridad
      };
      
      const docRef = await addDoc(collection(db, "bitacoras"), entryData);
      
      // Creamos la nueva entrada local para que se vea de inmediato
      const nuevaEntrada = { 
        id: String(docRef.id), 
        ...entryData, 
        createdAt: { toDate: () => new Date(), seconds: Math.floor(Date.now() / 1000) } 
      };
      
      // Actualizamos historial y ordenamos por la fecha que acabamos de meter
      setBitacoraHistory(prev => [nuevaEntrada, ...prev].sort((a, b) => {
        const timeA = a.fechaPersonalizada ? new Date(a.fechaPersonalizada).getTime() : (a?.createdAt?.seconds * 1000) || 0;
        const timeB = b.fechaPersonalizada ? new Date(b.fechaPersonalizada).getTime() : (b?.createdAt?.seconds * 1000) || 0;
        return timeB - timeA;
      }));
      
      // Reset form
      setNewEntry({ 
        tipoContacto: 'Llamada Telefónica', 
        observacion: '',
        fechaRegistro: new Date().toISOString().slice(0, 16)
      });
      setFilterHistoryType('Todos'); 
      toast.success("Registro guardado exitosamente."); 
    } catch (error) {
      console.error("Error guardando bitácora:", error);
      toast.error("Hubo un error al guardar el registro."); 
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateEntry = async (entryId) => {
    if (!editingObservacion.trim()) return toast.error("La observación no puede quedar vacía."); 
    setUpdatingEntry(true);
    try {
      await updateDoc(doc(db, "bitacoras", entryId), { observacion: editingObservacion });
      setBitacoraHistory(prev => prev.map(entry => entry.id === entryId ? { ...entry, observacion: editingObservacion } : entry));
      setEditingEntryId(null);
      setEditingObservacion('');
      toast.success("Registro actualizado."); 
    } catch (error) {
      console.error("Error actualizando registro:", error);
      toast.error("No se pudo actualizar el registro."); 
    } finally {
      setUpdatingEntry(false);
    }
  };

  const filteredStudents = students.filter(s => {
    const matchName = String(s.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) || String(s.rut || '').includes(searchTerm);
    const matchCurso = filterCurso === 'Todos' || String(s.curso || '') === filterCurso;
    return matchName && matchCurso;
  });

  const filteredHistory = bitacoraHistory.filter(entry => {
    if (filterHistoryType === 'Todos') return true;
    return entry.tipoContacto === filterHistoryType;
  });

  const getIconForType = (tipoStr) => {
    const tipo = String(tipoStr || '');
    if (tipo.includes('Llamada')) return <Phone size={16} className="text-blue-500" />;
    if (tipo.includes('WhatsApp')) return <MessageCircle size={16} className="text-emerald-500" />;
    if (tipo.includes('Colegio')) return <Building2 size={16} className="text-purple-500" />;
    if (tipo.includes('Domicilio')) return <MapPin size={16} className="text-rose-500" />;
    return <History size={16} className="text-slate-500" />;
  };

  return (
    <>
      {/* 👈 NUEVO: En flex-col-reverse el lado derecho se va para arriba en celulares, y flex-col lg:flex-row en PC. Así la tarjeta de estudiante sale primero en el celular */}
      <div className="flex flex-col-reverse lg:flex-row gap-6 max-w-7xl mx-auto lg:h-[calc(100vh-140px)] pb-6">
        
        {/* LADO IZQUIERDO: LISTA DE ALUMNOS (Abajo en móviles) */}
        <div className="w-full lg:w-1/3 flex flex-col bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden shrink-0 h-[600px] lg:h-auto">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input type="text" placeholder="Buscar alumno o RUT..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-purple-500" />
            </div>
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-slate-200">
              <Filter size={16} className="text-slate-400" />
              <select value={filterCurso} onChange={(e) => setFilterCurso(e.target.value)} className="w-full bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer">
                <option value="Todos">Todos los Cursos</option>
                {cursosUnicos.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
            {loading ? (
              <div className="flex justify-center p-8"><Loader2 className="animate-spin text-purple-500" size={32}/></div>
            ) : filteredStudents.length === 0 ? (
              <p className="text-center text-slate-400 font-medium text-sm p-8">No se encontraron alumnos.</p>
            ) : (
              filteredStudents.map(student => (
                <button key={student.id} onClick={() => handleSelectStudent(student)} className={`w-full text-left px-4 py-3 rounded-xl transition-all border outline-none ${selectedStudent?.id === student.id ? 'bg-purple-50 border-purple-200 shadow-sm' : 'bg-white border-transparent hover:bg-slate-50'}`}>
                  <p className={`font-black text-sm ${selectedStudent?.id === student.id ? 'text-purple-900' : 'text-slate-700'}`}>{String(student.nombre || 'Sin Nombre')}</p>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-xs font-bold text-slate-500">{String(student.curso || 'Sin Curso')}</span>
                    <span className="text-[10px] font-medium text-slate-400">{String(student.rut || '')}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* LADO DERECHO: TARJETA Y FORMULARIO (Arriba en móviles) */}
        <div className="w-full lg:w-2/3 flex flex-col gap-6 lg:overflow-y-auto pr-2 pb-8 custom-scrollbar">
          {selectedStudent ? (
            <>
              {/* TARJETA DEL ESTUDIANTE */}
              <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm shrink-0 animate-in fade-in zoom-in-95">
                <div className="flex justify-between items-start mb-4 flex-wrap gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden">
                      {selectedStudent?.photoUrl ? <img src={selectedStudent.photoUrl} alt="Foto" className="w-full h-full object-cover" /> : <User size={28}/>}
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-slate-800 leading-tight">{String(selectedStudent?.nombre || 'Alumno')}</h2>
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-xs font-bold text-slate-600 mt-1 inline-block">{String(selectedStudent?.curso || 'Sin curso')}</span>
                      
                      {/* 👈 NUEVO: Visualizador de Programa Social */}
                      {selectedStudent?.programaIntervencion && (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-black uppercase ml-2 inline-flex items-center gap-1">
                          <ShieldAlert size={10}/> {selectedStudent.programaIntervencion}
                        </span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => setIsEditContactModalOpen(true)} className="bg-purple-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 hover:bg-purple-700 transition-colors shadow-md shadow-purple-100">
                    <Contact size={14}/> Editar Contactos
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1"><User size={12}/> Datos del Estudiante</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="group/item relative">
                        <p className="text-[9px] font-bold uppercase text-slate-400">Teléfono</p>
                        <p className="font-bold text-slate-700 text-xs truncate" title={String(selectedStudent?.telefono || selectedStudent?.celular || 'No registrado')}>{String(selectedStudent?.telefono || selectedStudent?.celular || 'No registrado')}</p>
                      </div>
                      <div className="group/item relative">
                        <p className="text-[9px] font-bold uppercase text-slate-400">Email</p>
                        <p className="font-bold text-slate-700 text-xs truncate transition-all group-hover/item:whitespace-normal group-hover/item:bg-white group-hover/item:p-1 group-hover/item:rounded group-hover/item:border group-hover/item:shadow-sm" title={String(selectedStudent?.email || 'No registrado')}>{String(selectedStudent?.email || 'No registrado')}</p>
                      </div>
                      <div className="col-span-2 group/item relative mt-1">
                        <p className="text-[9px] font-bold uppercase text-slate-400">Dirección</p>
                        <p className="font-bold text-slate-700 text-xs truncate transition-all group-hover/item:whitespace-normal" title={String(selectedStudent?.direccion || 'No registrada')}>{String(selectedStudent?.direccion || 'No registrada')}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-100 space-y-3 relative">
                    <h4 className="text-[10px] font-black uppercase text-purple-500 flex items-center gap-1"><Users size={12}/> Red de Apoderados</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="col-span-2 group/item relative">
                        <p className="text-[9px] font-bold uppercase text-purple-400">Titular Principal</p>
                        <p className="font-black text-purple-900 text-sm truncate" title={String(selectedStudent?.nombreApoderado || 'No registrado')}>{String(selectedStudent?.nombreApoderado || 'No registrado')}</p>
                        {selectedStudent?.telefonoApoderado && <p className="font-bold text-purple-800 text-[10px] truncate mt-0.5">📞 {selectedStudent.telefonoApoderado}</p>}
                      </div>
                      
                      {/* 👈 NUEVO: Muestra Apoderado Suplente */}
                      <div className="col-span-2 group/item relative mt-1 pt-2 border-t border-purple-100">
                        <p className="text-[9px] font-bold uppercase text-slate-400">Apoderado Suplente / Contacto Emergencia</p>
                        <p className="font-bold text-slate-700 text-xs truncate" title={String(selectedStudent?.apoderadoSuplente || 'Sin suplente')}>
                          {String(selectedStudent?.apoderadoSuplente || 'No registrado en ficha')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* FORMULARIO BITÁCORA */}
              <div className="flex flex-col bg-white rounded-[32px] border border-slate-200 shadow-sm animate-in fade-in slide-in-from-bottom-4 shrink-0">
                <form onSubmit={handleSaveEntry} className="p-6 bg-slate-50 border-b border-slate-200 shrink-0 rounded-t-[32px]">
                  <h3 className="text-sm font-black text-slate-800 mb-3 flex items-center gap-2"><Plus size={16} className="text-purple-600"/> Registrar Nueva Comunicación</h3>
                  <div className="flex flex-col gap-3">
                    
                    <div className="flex gap-3 flex-wrap md:flex-nowrap">
                      <select value={newEntry.tipoContacto} onChange={(e) => setNewEntry({...newEntry, tipoContacto: e.target.value})} className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer shadow-sm">
                        <option value="Llamada Telefónica">📞 Llamada Telefónica</option>
                        <option value="WhatsApp / Mensaje">💬 WhatsApp / Mensaje</option>
                        <option value="Entrevista en Colegio">🏫 Entrevista en Colegio</option>
                        <option value="Visita a Domicilio">📍 Visita a Domicilio</option>
                      </select>
                      
                      {/* 👈 NUEVO: Campo de Fecha Editable */}
                      <div className="w-full md:w-48 bg-white border border-slate-200 rounded-xl px-3 py-1 flex items-center shadow-sm focus-within:ring-2 focus-within:ring-purple-500">
                        <CalendarDays size={16} className="text-slate-400 mr-2" />
                        <input 
                          type="datetime-local" 
                          value={newEntry.fechaRegistro} 
                          onChange={(e) => setNewEntry({...newEntry, fechaRegistro: e.target.value})} 
                          className="w-full bg-transparent text-[11px] font-bold text-slate-700 outline-none"
                        />
                      </div>
                    </div>

                    <textarea required value={newEntry.observacion} onChange={(e) => setNewEntry({...newEntry, observacion: e.target.value})} placeholder="Escribe los detalles, acuerdos o motivos del contacto..." className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-purple-500 resize-none h-24 shadow-sm" />
                    
                    <div className="flex justify-between items-center mt-1">
                      <p className="text-xs font-bold text-slate-400">Registrado por: <span className="text-purple-600">{String(currentUserData?.nombre || 'Usuario')}</span></p>
                      <button type="submit" disabled={saving} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl font-black text-xs hover:bg-black transition-colors flex items-center gap-2 shadow-lg disabled:opacity-50">
                        {saving ? <Loader2 size={16} className="animate-spin"/> : <Save size={16}/>} GUARDAR REGISTRO
                      </button>
                    </div>
                  </div>
                </form>

                <div className="p-6 bg-slate-50/50 rounded-b-[32px]">
                  <div className="flex justify-between items-center mb-6 border-b border-slate-200 pb-3">
                    <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Historial de Bitácora</h3>
                    <select value={filterHistoryType} onChange={(e) => setFilterHistoryType(e.target.value)} className="bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 px-3 py-1.5 outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer shadow-sm">
                      <option value="Todos">Todas las comunicaciones</option>
                      <option value="Llamada Telefónica">📞 Llamadas</option>
                      <option value="WhatsApp / Mensaje">💬 WhatsApp / Mensaje</option>
                      <option value="Entrevista en Colegio">🏫 Entrevistas presenciales</option>
                      <option value="Visita a Domicilio">📍 Visitas a Domicilio</option>
                    </select>
                  </div>
                  
                  {loadingHistory ? (
                    <div className="flex justify-center p-8"><Loader2 className="animate-spin text-purple-500" size={24}/></div>
                  ) : filteredHistory.length === 0 ? (
                    <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-2xl bg-white">
                      <History size={32} className="mx-auto text-slate-300 mb-2" />
                      <p className="text-sm font-bold text-slate-500">
                        {bitacoraHistory.length === 0 ? "Este alumno no tiene registros aún." : "No hay registros que coincidan con este filtro."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                      {filteredHistory.map((entry, idx) => {
                        // 👈 Lógica para mostrar la fecha editada manualmente, sino la original.
                        let dateObj = new Date();
                        if (entry.fechaPersonalizada) {
                          dateObj = new Date(entry.fechaPersonalizada);
                        } else if (entry?.createdAt?.toDate) {
                          dateObj = entry.createdAt.toDate();
                        } else if (entry?.createdAt?.seconds) {
                          dateObj = new Date(entry.createdAt.seconds * 1000);
                        }

                        const dateStr = dateObj.toLocaleDateString('es-CL');
                        const timeStr = dateObj.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
                        const tipoC = String(entry?.tipoContacto || 'Contacto Histórico');

                        return (
                          <div key={entry?.id || idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active animate-in fade-in zoom-in-95">
                            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-slate-50 bg-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                              {getIconForType(tipoC)}
                            </div>
                            
                            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                              <div className="flex justify-between items-start mb-3">
                                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                                  tipoC.includes('Llamada') ? 'bg-blue-50 text-blue-600' :
                                  tipoC.includes('WhatsApp') ? 'bg-emerald-50 text-emerald-600' :
                                  tipoC.includes('Colegio') ? 'bg-purple-50 text-purple-600' : 'bg-rose-50 text-rose-600'
                                }`}>
                                  {tipoC}
                                </span>
                                <div className="text-right">
                                  <p className="text-[10px] font-bold text-slate-400 flex items-center justify-end gap-1"><Clock size={10}/> {dateStr} • {timeStr}</p>
                                </div>
                              </div>
                              
                              {editingEntryId === entry.id ? (
                                <div className="space-y-2">
                                  <textarea 
                                    autoFocus
                                    value={editingObservacion}
                                    onChange={(e) => setEditingObservacion(e.target.value)}
                                    className="w-full px-3 py-2 bg-blue-50/50 border border-blue-200 rounded-xl text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px] resize-y"
                                  />
                                  <div className="flex justify-end gap-2">
                                    <button onClick={() => setEditingEntryId(null)} className="px-3 py-1.5 text-xs font-bold text-slate-400 hover:bg-slate-100 rounded-lg transition-colors">Cancelar</button>
                                    <button onClick={() => handleUpdateEntry(entry.id)} disabled={updatingEntry} className="px-3 py-1.5 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1 transition-colors disabled:opacity-50">
                                      {updatingEntry ? <Loader2 size={12} className="animate-spin"/> : <Save size={12}/>} Guardar
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-sm font-medium text-slate-600 whitespace-pre-wrap leading-relaxed">{String(entry?.observacion || 'Sin observación')}</p>
                              )}

                              <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100">
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">
                                  Por: {String(entry?.registradoPorNombre || 'Usuario Desconocido')}
                                </p>
                                
                                {editingEntryId !== entry.id && (
                                  <button 
                                    onClick={() => { setEditingEntryId(entry.id); setEditingObservacion(entry.observacion); }}
                                    className="text-slate-300 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                                    title="Editar este registro"
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white rounded-[32px] border border-slate-200 shadow-sm text-slate-400">
              <History size={64} className="opacity-20 mb-4" />
              <h3 className="text-xl font-black text-slate-700">Bitácora de Comunicaciones</h3>
              <p className="text-sm font-medium text-slate-500 mt-2 text-center max-w-sm">Selecciona un alumno en el panel izquierdo para registrar llamadas, entrevistas o revisar su historial.</p>
            </div>
          )}
        </div>
      </div>

      {isEditContactModalOpen && selectedStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-2xl w-full shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-black text-2xl text-slate-800">Actualizar Ficha de Contacto</h3>
                <p className="text-sm font-medium text-slate-500">Modifica la información base para comunicaciones.</p>
              </div>
              <button onClick={() => setIsEditContactModalOpen(false)} className="text-slate-400 hover:text-red-500"><X size={24}/></button>
            </div>

            <form onSubmit={handleSaveContactInfo} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h4 className="font-black text-xs uppercase tracking-widest text-slate-400 flex items-center gap-2 border-b border-slate-100 pb-2"><User size={14}/> Datos del Estudiante</h4>
                  <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Teléfono Estudiante</label><input type="text" value={contactForm.telefono} onChange={(e) => setContactForm({...contactForm, telefono: e.target.value})} className="w-full px-4 py-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-purple-500" /></div>
                  <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Email Institucional/Personal</label><input type="email" value={contactForm.email} onChange={(e) => setContactForm({...contactForm, email: e.target.value})} className="w-full px-4 py-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-purple-500" /></div>
                  <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Dirección Residencial</label><textarea value={contactForm.direccion} onChange={(e) => setContactForm({...contactForm, direccion: e.target.value})} className="w-full px-4 py-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-purple-500 h-20 resize-none" /></div>
                  
                  {/* 👈 NUEVO: Campo Programa de Intervención en Bitácora */}
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-100 mt-2">
                    <label className="text-[9px] font-black uppercase text-amber-700 tracking-widest ml-1">Programa Intervención (ACJ, OPD...)</label>
                    <input type="text" value={contactForm.programaIntervencion || ''} onChange={(e) => setContactForm({...contactForm, programaIntervencion: e.target.value})} placeholder="Ej: ACJ, Opción..." className="w-full px-4 py-2 mt-1 bg-white border border-amber-200 rounded-xl text-sm font-bold text-amber-900 outline-none focus:ring-2 focus:ring-amber-500 shadow-sm" />
                  </div>
                </div>
                <div className="space-y-4 bg-purple-50/30 p-4 rounded-2xl border border-purple-100/50">
                  <h4 className="font-black text-xs uppercase tracking-widest text-purple-500 flex items-center gap-2 border-b border-purple-100 pb-2"><Users size={14}/> Apoderados</h4>
                  <div><label className="text-[10px] font-black uppercase text-purple-400 ml-1">Nombre Apoderado Titular</label><input type="text" value={contactForm.nombreApoderado} onChange={(e) => setContactForm({...contactForm, nombreApoderado: e.target.value})} className="w-full px-4 py-2.5 mt-1 bg-white border border-purple-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-purple-500 shadow-sm" /></div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><label className="text-[10px] font-black uppercase text-purple-400 ml-1">Teléfono</label><input type="text" value={contactForm.telefonoApoderado} onChange={(e) => setContactForm({...contactForm, telefonoApoderado: e.target.value})} className="w-full px-3 py-2 mt-1 bg-white border border-purple-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-purple-500 shadow-sm" /></div>
                    <div><label className="text-[10px] font-black uppercase text-purple-400 ml-1">Email</label><input type="email" value={contactForm.emailApoderado} onChange={(e) => setContactForm({...contactForm, emailApoderado: e.target.value})} className="w-full px-3 py-2 mt-1 bg-white border border-purple-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-purple-500 shadow-sm" /></div>
                  </div>
                  
                  {/* 👈 NUEVO: Campo Apoderado Suplente en Bitácora */}
                  <div className="pt-3 border-t border-purple-100">
                    <label className="text-[10px] font-black uppercase text-slate-500 ml-1">Apoderado Suplente / Contacto Emergencia</label>
                    <input type="text" value={contactForm.apoderadoSuplente || ''} onChange={(e) => setContactForm({...contactForm, apoderadoSuplente: e.target.value})} placeholder="Ej: Abuela, Tío, Hermano..." className="w-full px-4 py-2.5 mt-1 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-purple-500 shadow-sm" />
                  </div>
                </div>
              </div>
              <div className="flex gap-2 justify-end pt-4 border-t border-slate-100 mt-6">
                <button type="button" onClick={() => setIsEditContactModalOpen(false)} className="px-6 py-3 text-sm font-bold text-slate-400 hover:bg-slate-100 rounded-xl">Cancelar</button>
                <button type="submit" disabled={saving} className="bg-purple-600 text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-wide flex items-center gap-2 shadow-lg hover:bg-purple-700 transition-colors disabled:opacity-50">
                  {saving ? <Loader2 size={16} className="animate-spin"/> : <Save size={16}/>} Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default SchoolBitacora;