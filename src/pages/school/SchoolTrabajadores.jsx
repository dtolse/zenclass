import React, { useState, useEffect } from 'react';
import CredencialModal from '../../components/CredencialModal'; 
import { Briefcase, CheckCircle2, AlertCircle, Loader2, Filter, Camera, Printer, User, UserPlus, X, ShieldCheck, HeartPulse, Edit3, Trash2, Key } from 'lucide-react';
import { db, storage, auth } from '../../firebase'; 
import { collection, doc, serverTimestamp, getDocs, query, where, updateDoc, getDoc, addDoc, deleteDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth'; 
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import toast from 'react-hot-toast'; // 👈 Importamos toast

const SchoolTrabajadores = () => {
  const [staff, setStaff] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [schoolId, setSchoolId] = useState(null); 
  const [schoolData, setSchoolData] = useState(null);

  const [cargosDisponibles, setCargosDisponibles] = useState([]);
  const [cursosDisponibles, setCursosDisponibles] = useState([]); 
  const [filterCargo, setFilterCargo] = useState('Todos');

  const [uploadingPhotoId, setUploadingPhotoId] = useState(null);
  const [selectedPersonForId, setSelectedPersonForId] = useState(null);

  const [isAddStaffModalOpen, setIsAddStaffModalOpen] = useState(false);
  const [savingNewStaff, setSavingNewStaff] = useState(false);
  
  const [newStaff, setNewStaff] = useState({ 
    nombre: '', rut: '', cargo: '', jornada: 'manana', especialidad: '', esProfesorJefe: false, cursoJefatura: '', esPIE: false,
    crearAcceso: false, email: '', 
    permisos: { matricula: false, bitacora: false, asistencia: false, trabajadores: false, estudiantes: false, convivencia: false }
  });

  const [editingStaff, setEditingStaff] = useState(null);
  const [isEditStaffModalOpen, setIsEditStaffModalOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const idEncontrado = userDoc.data().schoolId;
            setSchoolId(idEncontrado);
            fetchSchoolData(idEncontrado);
            fetchStaff(idEncontrado);
          }
        } catch (error) { console.error("Error al obtener perfil:", error); }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchSchoolData = async (id) => {
    try {
      const docSnap = await getDoc(doc(db, "schools", id));
      if (docSnap.exists()) {
        const data = docSnap.data();
        setSchoolData(data);
        
        let cargosNormalizados = [];
        if (data.cargosList && Array.isArray(data.cargosList)) {
          cargosNormalizados = data.cargosList.map(c => 
            typeof c === 'string' ? { nombre: c, pideEspecialidad: false, pideJefatura: false, pidePIE: false } : c
          );
        }

        if (cargosNormalizados.length > 0) {
          setCargosDisponibles(cargosNormalizados);
          setNewStaff(prev => ({...prev, cargo: cargosNormalizados[0].nombre})); 
        } else {
          setCargosDisponibles([]);
        }

        let cursosNormalizados = [];
        if (data.cursosList && Array.isArray(data.cursosList)) {
          cursosNormalizados = data.cursosList.map(c => 
            typeof c === 'string' ? { nombre: c, jornada: 'manana' } : c
          );
        }
        setCursosDisponibles(cursosNormalizados);
      }
    } catch (error) { console.error(error); }
  };

  const fetchStaff = async (id) => {
    if (!id) return;
    setLoadingStaff(true);
    try {
      const q = query(collection(db, "staff"), where("schoolId", "==", id));
      const querySnapshot = await getDocs(q);
      setStaff(querySnapshot.docs.map(doc => ({ id: String(doc.id), ...doc.data() })));
    } catch (error) { console.error(error); } finally { setLoadingStaff(false); }
  };

  const handleAddSingleStaff = async (e) => {
    e.preventDefault();
    if (!newStaff.nombre || !newStaff.rut || !newStaff.cargo || !schoolId) return;
    if (newStaff.esProfesorJefe && !newStaff.cursoJefatura) return toast.error("Por favor, selecciona un curso para el profesor jefe."); // 👈 Usamos toast
    if (newStaff.crearAcceso && !newStaff.email) return toast.error("Debes ingresar un correo electrónico para crearle la cuenta."); // 👈 Usamos toast

    setSavingNewStaff(true);
    try {
      let authUid = null;

      if (newStaff.crearAcceso && newStaff.email) {
        const secondaryApp = initializeApp(auth.app.options, `SecondaryApp_${Date.now()}`);
        const secondaryAuth = getAuth(secondaryApp);
        
        try {
          const userCredential = await createUserWithEmailAndPassword(secondaryAuth, newStaff.email, "Zenclass123.");
          authUid = userCredential.user.uid;
          
          await setDoc(doc(db, "users", authUid), {
            email: newStaff.email,
            name: newStaff.nombre,
            role: "staff",
            schoolId: String(schoolId),
            permisos: newStaff.permisos,
            createdAt: serverTimestamp()
          });

          await secondaryAuth.signOut();
        } catch (error) {
          console.error("Error al crear cuenta Firebase Auth:", error);
          toast.error(`Hubo un error al intentar crear la cuenta (Asegúrate que el correo no exista ya). Código: ${error.code}`); // 👈 Usamos toast
          return; 
        } finally {
          await deleteApp(secondaryApp);
        }
      }

      const cargoSeleccionado = cargosDisponibles.find(c => c.nombre === newStaff.cargo);
      const staffDataToSave = {
        nombre: newStaff.nombre, rut: newStaff.rut, cargo: newStaff.cargo, schoolId: String(schoolId),
        createdAt: serverTimestamp(), isActive: true, photoUrl: "",
        hasAccount: newStaff.crearAcceso,
        authUid: authUid || "",
        ...(cargoSeleccionado?.pideEspecialidad && { especialidad: newStaff.especialidad }),
        ...(cargoSeleccionado?.pidePIE && { esPIE: newStaff.esPIE }),
        ...(!cargoSeleccionado?.pideEspecialidad && { jornada: newStaff.jornada }),
        ...(cargoSeleccionado?.pideJefatura && { 
          esProfesorJefe: newStaff.esProfesorJefe, cursoJefatura: newStaff.esProfesorJefe ? newStaff.cursoJefatura : '' 
        })
      };

      await addDoc(collection(db, "staff"), staffDataToSave);
      setIsAddStaffModalOpen(false);
      setNewStaff({ 
        nombre: '', rut: '', cargo: cargosDisponibles[0]?.nombre || '', jornada: 'manana', especialidad: '', esProfesorJefe: false, cursoJefatura: '', esPIE: false,
        crearAcceso: false, email: '', permisos: { matricula: false, bitacora: false, asistencia: false, trabajadores: false, estudiantes: false, convivencia: false }
      });
      fetchStaff(schoolId);

      if (newStaff.crearAcceso) {
        toast.success("Trabajador registrado y cuenta creada. Su contraseña temporal es: Zenclass123.", { duration: 5000 }); // 👈 Usamos toast
      } else {
        toast.success("Trabajador registrado exitosamente."); // 👈 Usamos toast
      }
    } catch (error) { console.error(error); } finally { setSavingNewStaff(false); }
  };

  const handleUpdateStaff = async (e) => {
    e.preventDefault();
    if (editingStaff.esProfesorJefe && !editingStaff.cursoJefatura) return toast.error("Selecciona un curso para la jefatura."); // 👈 Usamos toast
    
    setSavingEdit(true);
    try {
      const cargoSeleccionado = cargosDisponibles.find(c => c.nombre === editingStaff.cargo);
      const { id, ...dataBase } = editingStaff;
      
      if (!cargoSeleccionado?.pideEspecialidad) dataBase.especialidad = '';
      if (!cargoSeleccionado?.pidePIE) dataBase.esPIE = false;
      if (!cargoSeleccionado?.pideJefatura) { dataBase.esProfesorJefe = false; dataBase.cursoJefatura = ''; }
      if (cargoSeleccionado?.pideEspecialidad) dataBase.jornada = ''; 

      await updateDoc(doc(db, "staff", id), dataBase);
      setStaff(prev => prev.map(s => s.id === id ? { id, ...dataBase } : s));
      setIsEditStaffModalOpen(false);
      setEditingStaff(null);
      toast.success("Trabajador actualizado."); // 👈 Usamos toast
    } catch (error) { console.error("Error al actualizar:", error); } finally { setSavingEdit(false); }
  };

  const handleDeleteStaff = async (id) => {
    if (!window.confirm("¿Estás seguro de que deseas eliminar este trabajador?")) return;
    try {
      await deleteDoc(doc(db, "staff", id));
      setStaff(prev => prev.filter(s => s.id !== id));
      toast.success("Trabajador eliminado."); // 👈 Usamos toast
    } catch (error) { console.error("Error al eliminar:", error); }
  };

  const handleDeleteAllStaff = async () => {
    if (staff.length === 0) return toast.error("No hay trabajadores para eliminar."); // 👈 Usamos toast
    const confirmText = window.prompt("⚠️ PELIGRO: Esto borrará a TODOS los trabajadores de este colegio. Escribe la palabra ELIMINAR para confirmar:");
    if (confirmText !== "ELIMINAR") {
      toast.error("Operación cancelada. Escribiste mal la palabra."); // 👈 Usamos toast
      return;
    }
    
    setIsDeletingAll(true);
    try {
      const deletePromises = staff.map(s => deleteDoc(doc(db, "staff", s.id)));
      await Promise.all(deletePromises);
      setStaff([]);
      toast.success("Todos los trabajadores fueron eliminados correctamente."); // 👈 Usamos toast
    } catch (error) {
      console.error("Error borrando masivamente:", error);
      toast.error("Hubo un error al eliminar los trabajadores."); // 👈 Usamos toast
    } finally {
      setIsDeletingAll(false);
    }
  };

  const handlePhotoUpload = async (e, id, collectionName) => {
    const photoFile = e.target.files[0];
    if (!photoFile) return;
    setUploadingPhotoId(id);
    try {
      const storageRef = ref(storage, `${collectionName}/${id}_foto`);
      await uploadBytes(storageRef, photoFile);
      const photoUrl = await getDownloadURL(storageRef);
      await updateDoc(doc(db, collectionName, id), { photoUrl });
      fetchStaff(schoolId);
    } catch (error) { console.error("Error al subir foto:", error); } finally { setUploadingPhotoId(null); }
  };

  const handleJornadaChange = async (id, newJornada, collectionName) => {
    try {
      await updateDoc(doc(db, collectionName, id), { jornada: newJornada });
      setStaff(prev => prev.map(s => s.id === id ? { ...s, jornada: newJornada } : s));
    } catch (error) { console.error(error); }
  };

  const cargosUnicosFiltro = ['Todos', ...new Set(staff.map(s => s.cargo).filter(Boolean))].sort();
  const staffFiltrado = staff.filter(s => {
    const cumpleCargo = filterCargo === 'Todos' || s.cargo === filterCargo;
    return cumpleCargo;
  });

  const cargoActualInfo = cargosDisponibles.find(c => c.nombre === newStaff.cargo);
  const cargoActualInfoEdit = editingStaff ? cargosDisponibles.find(c => c.nombre === editingStaff.cargo) : null;

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-8 pb-12 animate-in fade-in">
        <div className="flex justify-between items-center bg-white p-6 rounded-[24px] border border-slate-200 shadow-sm flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2 bg-slate-50 px-4 py-3 rounded-xl border border-slate-100">
              <Filter size={18} className="text-slate-400" />
              <select className="bg-transparent font-bold text-sm text-slate-700 outline-none cursor-pointer" value={filterCargo} onChange={(e) => setFilterCargo(e.target.value)}>
                {cargosUnicosFiltro.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={handleDeleteAllStaff} disabled={isDeletingAll} className="bg-red-50 text-red-600 px-4 py-3 rounded-xl font-black text-sm hover:bg-red-100 transition-all shadow-sm cursor-pointer disabled:opacity-50" title="Eliminar a todos los trabajadores">
              {isDeletingAll ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
            </button>
            <button onClick={() => setIsAddStaffModalOpen(true)} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-black text-sm hover:bg-black flex items-center gap-2 transition-all shadow-lg shadow-slate-200 cursor-pointer">
              <UserPlus size={18}/> NUEVO TRABAJADOR
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-[32px] overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-black text-[10px] uppercase tracking-widest border-b border-slate-100">
                <th className="px-6 py-5 w-16 text-center">Foto</th>
                <th className="px-6 py-5">Nombre Completo</th>
                <th className="px-6 py-5">RUT</th>
                <th className="px-6 py-5">Cargo / Especialidad</th>
                <th className="px-6 py-5">Atributos / Jornada</th>
                <th className="px-6 py-5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loadingStaff ? <tr><td colSpan="6" className="text-center p-12"><Loader2 className="animate-spin mx-auto text-purple-500" size={32}/></td></tr> : 
                staffFiltrado.length === 0 ? <tr><td colSpan="6" className="text-center p-12 text-slate-400 font-bold">No hay trabajadores registrados.</td></tr> :
                staffFiltrado.map((worker) => {
                  const infoCargoFila = cargosDisponibles.find(c => c.nombre === worker.cargo);
                  return (
                  <tr key={worker.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center shrink-0 relative">
                        {uploadingPhotoId === worker.id ? <Loader2 size={16} className="animate-spin text-purple-600" /> : 
                        worker.photoUrl ? <img src={worker.photoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={20} className="text-slate-300" />}
                        
                        {worker.hasAccount && (
                          <div className="absolute -bottom-1 -right-1 bg-green-500 text-white p-1 rounded-full border-2 border-white" title="Tiene acceso al sistema">
                            <Key size={10} />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4"><p className="font-black text-slate-800">{String(worker.nombre || '')}</p></td>
                    <td className="px-6 py-4 font-bold text-slate-600">{String(worker.rut || '')}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col items-start gap-1">
                        <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider">{String(worker.cargo || '')}</span>
                        {worker.especialidad && <span className="text-xs font-bold text-slate-500">{String(worker.especialidad)}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1 items-start">
                        {worker.esProfesorJefe && <span className="flex items-center gap-1 text-[10px] font-black uppercase text-amber-600 bg-amber-50 px-2 py-1 rounded w-fit"><ShieldCheck size={12}/> Jefatura: {String(worker.cursoJefatura)}</span>}
                        {worker.esPIE && <span className="flex items-center gap-1 text-[10px] font-black uppercase text-rose-600 bg-rose-50 px-2 py-1 rounded w-fit"><HeartPulse size={12}/> Equipo PIE</span>}
                        
                        {worker.jornada && !infoCargoFila?.pideEspecialidad && (
                          <select value={worker.jornada} onChange={(e) => handleJornadaChange(worker.id, e.target.value, 'staff')} className="text-xs font-bold rounded-lg px-2 py-1 outline-none cursor-pointer border bg-slate-50 w-fit mt-1">
                            <option value="manana">Mañana</option><option value="tarde">Tarde</option><option value="noche">Noche</option>
                            <option value="manana-tarde">Mañ y Tar</option><option value="manana-noche">Mañ y Noc</option>
                          </select>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right flex items-center justify-end gap-1">
                      <input type="file" accept="image/*" id={`photo-${worker.id}`} className="hidden" onChange={(e) => handlePhotoUpload(e, worker.id, 'staff')} />
                      <label htmlFor={`photo-${worker.id}`} className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-all cursor-pointer" title="Subir Foto"><Camera size={18} /></label>
                      <button onClick={() => setSelectedPersonForId({...worker, curso: worker.especialidad ? `${worker.cargo} ${worker.especialidad}` : worker.cargo})} className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all cursor-pointer" title="Imprimir Credencial"><Printer size={18} /></button>
                      
                      <div className="w-px h-6 bg-slate-200 mx-1"></div>
                      <button onClick={() => { setEditingStaff(worker); setIsEditStaffModalOpen(true); }} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer" title="Editar"><Edit3 size={18} /></button>
                      <button onClick={() => handleDeleteStaff(worker.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer" title="Eliminar"><Trash2 size={18} /></button>
                    </td>
                  </tr>
                )})}
            </tbody>
          </table>
        </div>
      </div>

      {isAddStaffModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black text-2xl text-slate-800">Nuevo Trabajador</h3>
              <button onClick={() => setIsAddStaffModalOpen(false)} className="text-slate-400 hover:text-red-500 transition-colors"><X size={24}/></button>
            </div>
            
            {cargosDisponibles.length === 0 ? (
              <div className="p-6 bg-orange-50 border border-orange-200 rounded-2xl text-center">
                <AlertCircle className="mx-auto text-orange-500 mb-2" size={32} />
                <h4 className="font-black text-orange-700 mb-1">Aún no hay cargos creados</h4>
                <p className="text-sm font-medium text-orange-600">Ve a <b>Configuración</b> para definir los cargos de tu establecimiento antes de agregar trabajadores.</p>
              </div>
            ) : (
              <form onSubmit={handleAddSingleStaff} className="space-y-4">
                
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">Información Pública</h4>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nombre Completo</label>
                    <input required type="text" value={newStaff.nombre} onChange={(e) => setNewStaff({...newStaff, nombre: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none font-bold mt-1 text-sm" placeholder="Ej: Mario Soto" />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">RUT</label>
                      <input required type="text" value={newStaff.rut} onChange={(e) => setNewStaff({...newStaff, rut: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none font-bold mt-1 text-sm" placeholder="15.123.456-7" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Cargo</label>
                      <select required value={newStaff.cargo} onChange={(e) => setNewStaff({...newStaff, cargo: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none font-bold mt-1 cursor-pointer text-sm">
                        {cargosDisponibles.map(c => <option key={c.nombre} value={c.nombre}>{c.nombre}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3 mt-3">
                    {cargoActualInfo?.pideEspecialidad && (
                      <div className="animate-in zoom-in-95 duration-200">
                        <label className="text-[10px] font-black uppercase text-purple-400 ml-1">Asignatura o Especialidad</label>
                        <input type="text" value={newStaff.especialidad} onChange={(e) => setNewStaff({...newStaff, especialidad: e.target.value})} className="w-full px-4 py-3 bg-white border border-purple-200 rounded-xl outline-none font-bold mt-1 text-purple-900 text-sm" placeholder="Ej: Matemáticas..." />
                      </div>
                    )}

                    {(cargoActualInfo?.pideJefatura || cargoActualInfo?.pidePIE) && (
                      <div className="flex flex-col gap-3 p-3 bg-white rounded-xl border border-slate-200 animate-in zoom-in-95 duration-200">
                        <div className="flex items-center gap-4 flex-wrap">
                          {cargoActualInfo?.pideJefatura && (
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input type="checkbox" checked={newStaff.esProfesorJefe} onChange={(e) => setNewStaff({...newStaff, esProfesorJefe: e.target.checked})} className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />
                              <span className="font-bold text-xs text-slate-800">Profesor Jefe</span>
                            </label>
                          )}
                          {cargoActualInfo?.pidePIE && (
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input type="checkbox" checked={newStaff.esPIE} onChange={(e) => setNewStaff({...newStaff, esPIE: e.target.checked})} className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer" />
                              <span className="font-bold text-xs text-slate-800">Equipo PIE</span>
                            </label>
                          )}
                        </div>
                        {cargoActualInfo?.pideJefatura && newStaff.esProfesorJefe && (
                          <div className="animate-in slide-in-from-top-2">
                            <select value={newStaff.cursoJefatura} onChange={(e) => setNewStaff({...newStaff, cursoJefatura: e.target.value})} className="w-full px-3 py-2 mt-1 bg-white border border-amber-200 rounded-lg outline-none font-bold text-amber-900 cursor-pointer text-xs">
                              <option value="">Selecciona curso jefe...</option>
                              {cursosDisponibles.map(c => <option key={c.nombre} value={c.nombre}>{c.nombre}</option>)}
                            </select>
                          </div>
                        )}
                      </div>
                    )}

                    {!cargoActualInfo?.pideEspecialidad && (
                      <div className="animate-in zoom-in-95 duration-200">
                        <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Jornada Laboral</label>
                        <select value={newStaff.jornada} onChange={(e) => setNewStaff({...newStaff, jornada: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none font-bold mt-1 cursor-pointer text-sm">
                          <option value="manana">Mañana</option><option value="tarde">Tarde</option><option value="noche">Noche</option>
                          <option value="manana-tarde">Mañana y Tarde</option><option value="manana-noche">Mañana y Noche</option><option value="tarde-noche">Tarde y Noche</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                <div className={`p-4 rounded-2xl border transition-all ${newStaff.crearAcceso ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-slate-200'}`}>
                  <label className="flex items-center justify-between cursor-pointer w-full group">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl transition-colors ${newStaff.crearAcceso ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}><Key size={18}/></div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-800">Crear Acceso al Portal</h4>
                        <p className="text-[10px] font-medium text-slate-500">Permitir que entre al sistema</p>
                      </div>
                    </div>
                    <div className={`w-10 h-5 rounded-full relative transition-colors ${newStaff.crearAcceso ? 'bg-indigo-500' : 'bg-slate-300'}`}>
                      <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-[3px] transition-all ${newStaff.crearAcceso ? 'left-6' : 'left-1'}`}></div>
                    </div>
                    <input type="checkbox" className="hidden" checked={newStaff.crearAcceso} onChange={(e) => setNewStaff({...newStaff, crearAcceso: e.target.checked})} />
                  </label>

                  {newStaff.crearAcceso && (
                    <div className="mt-4 space-y-4 animate-in slide-in-from-top-2 duration-300 border-t border-indigo-100 pt-4">
                      <div>
                        <label className="text-[10px] font-black uppercase text-indigo-600 ml-1">Correo Electrónico (Para iniciar sesión)</label>
                        <input required={newStaff.crearAcceso} type="email" value={newStaff.email} onChange={(e) => setNewStaff({...newStaff, email: e.target.value})} className="w-full px-4 py-3 bg-white border border-indigo-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold mt-1 text-sm text-indigo-900" placeholder="profesor@colegio.cl" />
                        <p className="text-[10px] font-bold text-slate-500 mt-2 ml-1">Clave por defecto: <span className="text-indigo-600 bg-white px-2 py-0.5 rounded border border-indigo-100">Zenclass123.</span></p>
                      </div>

                      <div>
                        <label className="text-[10px] font-black uppercase text-indigo-600 ml-1">Permisos Especiales (Módulos)</label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-1">
                          <label className="flex items-center gap-2 cursor-pointer bg-white p-2.5 rounded-xl border border-indigo-100 hover:border-indigo-300 transition-colors">
                            <input type="checkbox" checked={newStaff.permisos.estudiantes} onChange={(e) => setNewStaff({...newStaff, permisos: {...newStaff.permisos, estudiantes: e.target.checked}})} className="w-4 h-4 rounded text-indigo-600" />
                            <span className="font-bold text-[11px] text-slate-700">Estudiantes</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer bg-white p-2.5 rounded-xl border border-indigo-100 hover:border-indigo-300 transition-colors">
                            <input type="checkbox" checked={newStaff.permisos.trabajadores} onChange={(e) => setNewStaff({...newStaff, permisos: {...newStaff.permisos, trabajadores: e.target.checked}})} className="w-4 h-4 rounded text-indigo-600" />
                            <span className="font-bold text-[11px] text-slate-700">Trabajadores</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer bg-white p-2.5 rounded-xl border border-indigo-100 hover:border-indigo-300 transition-colors">
                            <input type="checkbox" checked={newStaff.permisos.matricula} onChange={(e) => setNewStaff({...newStaff, permisos: {...newStaff.permisos, matricula: e.target.checked}})} className="w-4 h-4 rounded text-indigo-600" />
                            <span className="font-bold text-[11px] text-slate-700">Matrículas</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer bg-white p-2.5 rounded-xl border border-indigo-100 hover:border-indigo-300 transition-colors">
                            <input type="checkbox" checked={newStaff.permisos.bitacora} onChange={(e) => setNewStaff({...newStaff, permisos: {...newStaff.permisos, bitacora: e.target.checked}})} className="w-4 h-4 rounded text-indigo-600" />
                            <span className="font-bold text-[11px] text-slate-700">Bitácora</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer bg-white p-2.5 rounded-xl border border-indigo-100 hover:border-indigo-300 transition-colors">
                            <input type="checkbox" checked={newStaff.permisos.convivencia} onChange={(e) => setNewStaff({...newStaff, permisos: {...newStaff.permisos, convivencia: e.target.checked}})} className="w-4 h-4 rounded text-indigo-600" />
                            <span className="font-bold text-[11px] text-slate-700">Convivencia</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer bg-white p-2.5 rounded-xl border border-indigo-100 hover:border-indigo-300 transition-colors">
                            <input type="checkbox" checked={newStaff.permisos.asistencia} onChange={(e) => setNewStaff({...newStaff, permisos: {...newStaff.permisos, asistencia: e.target.checked}})} className="w-4 h-4 rounded text-indigo-600" />
                            <span className="font-bold text-[11px] text-slate-700">Portería y QR</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <button type="submit" disabled={savingNewStaff} className="w-full bg-slate-900 text-white py-4 rounded-xl font-black flex justify-center items-center gap-2 hover:bg-black shadow-lg cursor-pointer mt-4 transition-all disabled:opacity-50">
                  {savingNewStaff ? <Loader2 className="animate-spin" size={18}/> : <CheckCircle2 size={18}/>} GUARDAR TRABAJADOR
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {isEditStaffModalOpen && editingStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black text-2xl text-slate-800">Editar Trabajador</h3>
              <button onClick={() => {setIsEditStaffModalOpen(false); setEditingStaff(null);}} className="text-slate-400 hover:text-red-500 transition-colors"><X size={24}/></button>
            </div>
            <form onSubmit={handleUpdateStaff} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nombre Completo</label>
                <input required type="text" value={editingStaff.nombre} onChange={(e) => setEditingStaff({...editingStaff, nombre: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-blue-500 font-bold mt-1" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">RUT</label>
                  <input required type="text" value={editingStaff.rut} onChange={(e) => setEditingStaff({...editingStaff, rut: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-blue-500 font-bold mt-1" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Cargo</label>
                  <select required value={editingStaff.cargo} onChange={(e) => setEditingStaff({...editingStaff, cargo: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-blue-500 font-bold mt-1 cursor-pointer">
                    {cargosDisponibles.map(c => <option key={c.nombre} value={c.nombre}>{c.nombre}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                {cargoActualInfoEdit?.pideEspecialidad && (
                  <div className="animate-in zoom-in-95 duration-200">
                    <label className="text-[10px] font-black uppercase text-purple-400 ml-1">Asignatura o Especialidad</label>
                    <input type="text" value={editingStaff.especialidad || ''} onChange={(e) => setEditingStaff({...editingStaff, especialidad: e.target.value})} className="w-full px-5 py-3 bg-purple-50 border border-purple-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 font-bold mt-1 text-purple-900" />
                  </div>
                )}

                {(cargoActualInfoEdit?.pideJefatura || cargoActualInfoEdit?.pidePIE) && (
                  <div className="flex flex-col gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100 animate-in zoom-in-95 duration-200">
                    <div className="flex items-center gap-6">
                      {cargoActualInfoEdit?.pideJefatura && (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={editingStaff.esProfesorJefe || false} onChange={(e) => setEditingStaff({...editingStaff, esProfesorJefe: e.target.checked})} className="w-5 h-5 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />
                          <span className="font-bold text-sm text-slate-800">Profesor Jefe</span>
                        </label>
                      )}
                      {cargoActualInfoEdit?.pidePIE && (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={editingStaff.esPIE || false} onChange={(e) => setEditingStaff({...editingStaff, esPIE: e.target.checked})} className="w-5 h-5 rounded text-rose-600 focus:ring-rose-500 cursor-pointer" />
                          <span className="font-bold text-sm text-slate-800">Equipo PIE</span>
                        </label>
                      )}
                    </div>
                    
                    {cargoActualInfoEdit?.pideJefatura && editingStaff.esProfesorJefe && (
                      <div className="animate-in slide-in-from-top-2">
                        <label className="text-[10px] font-black uppercase text-amber-600 ml-1">Seleccionar Curso de Jefatura</label>
                        {cursosDisponibles.length > 0 ? (
                          <select value={editingStaff.cursoJefatura || ''} onChange={(e) => setEditingStaff({...editingStaff, ...{cursoJefatura: e.target.value}})} className="w-full px-4 py-2 mt-1 bg-white border border-amber-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 font-bold text-amber-900 cursor-pointer">
                            <option value="">Selecciona un curso...</option>
                            {cursosDisponibles.map(c => <option key={c.nombre} value={c.nombre}>{c.nombre}</option>)}
                          </select>
                        ) : (
                          <p className="text-xs text-rose-500 font-bold mt-1 bg-rose-50 p-2 rounded border border-rose-100">⚠️ No hay cursos creados en Configuración.</p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {!cargoActualInfoEdit?.pideEspecialidad && (
                  <div className="animate-in zoom-in-95 duration-200">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Jornada Laboral</label>
                    <select value={editingStaff.jornada || 'manana'} onChange={(e) => setEditingStaff({...editingStaff, jornada: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-blue-500 font-bold mt-1 cursor-pointer">
                      <option value="manana">Mañana</option><option value="tarde">Tarde</option><option value="noche">Noche</option>
                      <option value="manana-tarde">Mañana y Tarde</option><option value="manana-noche">Mañana y Noche</option><option value="tarde-noche">Tarde y Noche</option>
                    </select>
                  </div>
                )}
              </div>
              <button type="submit" disabled={savingEdit} className="w-full bg-blue-600 text-white py-4 rounded-xl font-black flex justify-center items-center gap-2 hover:bg-blue-700 shadow-lg cursor-pointer mt-4">{savingEdit ? <Loader2 className="animate-spin"/> : <CheckCircle2 />} GUARDAR CAMBIOS</button>
            </form>
          </div>
        </div>
      )}

      <CredencialModal isOpen={!!selectedPersonForId} onClose={() => setSelectedPersonForId(null)} student={selectedPersonForId} schoolData={schoolData} />
    </>
  );
};

export default SchoolTrabajadores;