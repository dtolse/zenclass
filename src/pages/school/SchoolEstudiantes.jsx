import React, { useState, useEffect } from 'react';
import { Filter, Camera, User, Clock, Loader2, Edit3, Trash2, X, CheckCircle2 } from 'lucide-react';
import { db, storage, auth } from '../../firebase'; 
import { collection, doc, getDocs, query, where, updateDoc, getDoc, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth'; 
import toast from 'react-hot-toast'; // 👈 Importamos toast

const SchoolEstudiantes = () => {
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [schoolId, setSchoolId] = useState(null); 
  const [cursosDisponibles, setCursosDisponibles] = useState([]); 

  const [filterCurso, setFilterCurso] = useState('Todos');
  const [filterJornada, setFilterJornada] = useState('Todas'); 
  const [uploadingPhotoId, setUploadingPhotoId] = useState(null);

  const [editingStudent, setEditingStudent] = useState(null);
  const [isEditStudentModalOpen, setIsEditStudentModalOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const idEncontrado = userDoc.data().schoolId;
            setSchoolId(idEncontrado);
            fetchSchoolData(idEncontrado);
            fetchStudents(idEncontrado);
          }
        } catch (error) { console.error(error); }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchSchoolData = async (id) => {
    try {
      const docSnap = await getDoc(doc(db, "schools", id));
      if (docSnap.exists()) {
        const data = docSnap.data();
        let cursosNormalizados = [];
        if (data.cursosList && Array.isArray(data.cursosList)) {
          cursosNormalizados = data.cursosList.map(c => typeof c === 'string' ? { nombre: c, jornada: 'manana' } : c);
        }
        setCursosDisponibles(cursosNormalizados);
      }
    } catch (error) { console.error(error); }
  };

  const fetchStudents = async (id) => {
    if (!id) return;
    setLoadingStudents(true);
    try {
      const q = query(collection(db, "students"), where("schoolId", "==", id));
      const querySnapshot = await getDocs(q);
      setStudents(querySnapshot.docs.map(doc => ({ id: String(doc.id), ...doc.data() })));
    } catch (error) { console.error(error); } finally { setLoadingStudents(false); }
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const { id, ...dataToUpdate } = editingStudent;
      await updateDoc(doc(db, "students", id), dataToUpdate);
      setStudents(prev => prev.map(s => s.id === id ? { ...s, ...dataToUpdate } : s));
      setIsEditStudentModalOpen(false);
      setEditingStudent(null);
      toast.success("Ficha del estudiante actualizada."); // 👈 Usamos toast
    } catch (error) { 
      console.error(error); 
      toast.error("Error al actualizar.");
    } finally { setSavingEdit(false); }
  };

  const handleDeleteStudent = async (id) => {
    if (!window.confirm("¿Estás seguro de que deseas eliminar este alumno? Esta acción no se puede deshacer.")) return;
    try {
      await deleteDoc(doc(db, "students", id));
      setStudents(prev => prev.filter(s => s.id !== id));
      toast.success("Estudiante eliminado del sistema."); // 👈 Usamos toast
    } catch (error) { console.error(error); }
  };

  const handlePhotoUpload = async (e, id) => {
    const photoFile = e.target.files[0];
    if (!photoFile) return;
    setUploadingPhotoId(id);
    try {
      const storageRef = ref(storage, `students/${id}_foto`);
      await uploadBytes(storageRef, photoFile);
      const photoUrl = await getDownloadURL(storageRef);
      await updateDoc(doc(db, "students", id), { photoUrl });
      fetchStudents(schoolId);
      toast.success("Foto subida correctamente."); // 👈 Usamos toast
    } catch (error) { 
      console.error(error); 
      toast.error("No se pudo subir la foto.");
    } finally { setUploadingPhotoId(null); }
  };

  const cursosUnicos = ['Todos', ...new Set(students.map(s => s.curso).filter(Boolean))].sort();
  
  const estudiantesFiltrados = students.filter(s => {
    const cumpleCurso = filterCurso === 'Todos' || s.curso === filterCurso;
    const cumpleJornada = filterJornada === 'Todas' || (s.jornada && s.jornada.includes(filterJornada));
    return cumpleCurso && cumpleJornada;
  });

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-8 pb-12 animate-in fade-in">
        
        <div className="flex justify-between items-center bg-white p-6 rounded-[24px] border border-slate-200 shadow-sm flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-wrap w-full">
            <div className="flex items-center gap-2 bg-slate-50 px-4 py-3 rounded-xl border border-slate-100 flex-1 sm:flex-none">
              <Filter size={18} className="text-slate-400" />
              <select className="bg-transparent font-bold text-sm text-slate-700 outline-none cursor-pointer w-full" value={filterCurso} onChange={(e) => setFilterCurso(e.target.value)}>
                {cursosUnicos.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 px-4 py-3 rounded-xl border border-slate-100 flex-1 sm:flex-none">
              <Clock size={18} className="text-slate-400" />
              <select className="bg-transparent font-bold text-sm text-slate-700 outline-none cursor-pointer w-full" value={filterJornada} onChange={(e) => setFilterJornada(e.target.value)}>
                <option value="Todas">Todas las Jornadas</option>
                <option value="manana">Solo Mañana</option>
                <option value="tarde">Solo Tarde</option>
                <option value="noche">Solo Noche</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-[32px] overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-black text-[10px] uppercase tracking-widest border-b border-slate-100">
                <th className="px-6 py-5 w-16 text-center">Foto</th>
                <th className="px-6 py-5">Nombre Completo</th>
                <th className="px-6 py-5">RUT</th>
                <th className="px-6 py-5">Curso</th>
                <th className="px-6 py-5">Jornada</th>
                <th className="px-6 py-5">F. Matrícula</th>
                <th className="px-6 py-5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loadingStudents ? <tr><td colSpan="7" className="text-center p-12"><Loader2 className="animate-spin mx-auto text-purple-500" size={32}/></td></tr> : 
                estudiantesFiltrados.length === 0 ? <tr><td colSpan="7" className="text-center p-12 text-slate-400 font-bold">No hay alumnos registrados.</td></tr> :
                estudiantesFiltrados.map((alumno) => (
                <tr key={alumno.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center shrink-0">
                      {uploadingPhotoId === alumno.id ? <Loader2 size={16} className="animate-spin text-purple-600" /> : 
                       alumno.photoUrl ? <img src={alumno.photoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={20} className="text-slate-300" />}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-black text-slate-800">{String(alumno.nombre || '')}</p>
                    {/* 👈 Mostramos si tiene programa social de forma rápida visual */}
                    {alumno.programaIntervencion && <span className="text-[9px] font-black uppercase text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100 mt-1 inline-block">ACJ/Prog: {alumno.programaIntervencion}</span>}
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-600">{String(alumno.rut || '')}</td>
                  <td className="px-6 py-4"><span className="bg-slate-100 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600">{String(alumno.curso || '')}</span></td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-bold px-3 py-1.5 rounded-lg ${alumno.jornada === 'manana' ? 'bg-amber-50 text-amber-700' : alumno.jornada === 'tarde' ? 'bg-orange-50 text-orange-700' : 'bg-indigo-50 text-indigo-700'}`}>
                      {alumno.jornada === 'manana' ? '☀️ Mañana' : alumno.jornada === 'tarde' ? '🌇 Tarde' : '🌙 Noche'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs font-bold text-slate-500">{String(alumno.fechaMatricula || 'No registrada')}</td>
                  <td className="px-6 py-4 text-right flex items-center justify-end gap-1">
                    <input type="file" accept="image/*" id={`photo-${alumno.id}`} className="hidden" onChange={(e) => handlePhotoUpload(e, alumno.id)} />
                    <label htmlFor={`photo-${alumno.id}`} className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-all cursor-pointer" title="Subir Foto"><Camera size={18} /></label>
                    <div className="w-px h-6 bg-slate-200 mx-1"></div>
                    <button onClick={() => { setEditingStudent(alumno); setIsEditStudentModalOpen(true); }} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer" title="Editar"><Edit3 size={18} /></button>
                    <button onClick={() => handleDeleteStudent(alumno.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer" title="Eliminar"><Trash2 size={18} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isEditStudentModalOpen && editingStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black text-2xl text-slate-800">Editar Alumno</h3>
              <button onClick={() => {setIsEditStudentModalOpen(false); setEditingStudent(null);}} className="text-slate-400 hover:text-red-500 transition-colors"><X size={24}/></button>
            </div>
            <form onSubmit={handleUpdateStudent} className="space-y-4 max-h-[70vh] overflow-y-auto px-1 custom-scrollbar">
              
              <div className="space-y-2">
                <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nombre Completo</label><input required type="text" value={editingStudent.nombre} onChange={(e) => setEditingStudent({...editingStudent, nombre: e.target.value})} className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-bold mt-1" /></div>
                <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">RUT</label><input required type="text" value={editingStudent.rut} onChange={(e) => setEditingStudent({...editingStudent, rut: e.target.value})} className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-bold mt-1" /></div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Fecha Matrícula</label><input type="text" value={editingStudent.fechaMatricula || ''} onChange={(e) => setEditingStudent({...editingStudent, fechaMatricula: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-bold mt-1 text-sm" /></div>
                <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Teléfono/Celular</label><input type="text" value={editingStudent.telefono || editingStudent.celular || ''} onChange={(e) => setEditingStudent({...editingStudent, telefono: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-bold mt-1 text-sm" /></div>
              </div>
              
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Dirección Residencial</label><input type="text" value={editingStudent.direccion || ''} onChange={(e) => setEditingStudent({...editingStudent, direccion: e.target.value})} className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-bold mt-1 text-sm" /></div>
              
              <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-100 space-y-3">
                <h4 className="text-[10px] font-black uppercase text-purple-600 tracking-widest">Información de Apoderados</h4>
                <div><label className="text-[10px] font-bold text-slate-500 ml-1">Nombre Apoderado Titular</label><input type="text" value={editingStudent.nombreApoderado || ''} onChange={(e) => setEditingStudent({...editingStudent, nombreApoderado: e.target.value})} className="w-full px-4 py-2 bg-white border border-purple-200 rounded-xl outline-none focus:border-purple-500 font-bold mt-1 text-sm shadow-sm" /></div>
                <div><label className="text-[10px] font-bold text-slate-500 ml-1">Email Apoderado Titular</label><input type="email" value={editingStudent.email || ''} onChange={(e) => setEditingStudent({...editingStudent, email: e.target.value})} className="w-full px-4 py-2 bg-white border border-purple-200 rounded-xl outline-none focus:border-purple-500 font-bold mt-1 text-sm shadow-sm" /></div>
                
                {/* 👈 NUEVO: Campo Apoderado Suplente */}
                <div className="border-t border-purple-100 pt-3">
                  <label className="text-[10px] font-bold text-slate-500 ml-1 flex items-center gap-1">Nombre Apoderado Suplente <span className="text-[8px] bg-purple-100 text-purple-600 px-1 py-0.5 rounded uppercase">Opcional</span></label>
                  <input type="text" value={editingStudent.apoderadoSuplente || ''} onChange={(e) => setEditingStudent({...editingStudent, apoderadoSuplente: e.target.value})} placeholder="Ej: Abuela, Tío..." className="w-full px-4 py-2 bg-white border border-purple-200 rounded-xl outline-none focus:border-purple-500 font-bold mt-1 text-sm shadow-sm" />
                </div>
              </div>

              {/* 👈 NUEVO: Campo Programa de Intervención */}
              <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
                <label className="text-[10px] font-black uppercase text-amber-700 tracking-widest">Programa de Intervención (ACJ u otros)</label>
                <input type="text" value={editingStudent.programaIntervencion || ''} onChange={(e) => setEditingStudent({...editingStudent, programaIntervencion: e.target.value})} placeholder="Ej: ACJ, OPD, PIE..." className="w-full px-4 py-3 bg-white border border-amber-200 rounded-xl outline-none focus:border-amber-500 font-bold mt-2 text-sm shadow-sm text-amber-900" />
              </div>

              <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 mt-2">
                <label className="text-[10px] font-black uppercase text-blue-500 ml-1">Cambiar Curso</label>
                {cursosDisponibles.length > 0 ? (
                  <select required value={editingStudent.curso} onChange={(e) => {
                    const cursoSeleccionado = cursosDisponibles.find(c => c.nombre === e.target.value);
                    setEditingStudent({...editingStudent, curso: e.target.value, jornada: cursoSeleccionado?.jornada || 'manana'});
                  }} className="w-full px-5 py-4 bg-white border border-blue-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-bold mt-1 cursor-pointer">
                    <option value="">Selecciona un curso...</option>
                    {cursosDisponibles.map(c => <option key={c.nombre} value={c.nombre}>{c.nombre}</option>)}
                  </select>
                ) : (
                  <input required type="text" value={editingStudent.curso} onChange={(e) => setEditingStudent({...editingStudent, curso: e.target.value})} className="w-full px-5 py-4 bg-white border border-slate-200 rounded-xl outline-none font-bold mt-1" />
                )}
                <p className="text-xs font-bold text-blue-400 mt-2 ml-1">Jornada asignada: {(editingStudent.jornada || '').toUpperCase()}</p>
              </div>
              <button type="submit" disabled={savingEdit} className="w-full bg-blue-600 text-white py-4 rounded-xl font-black flex justify-center items-center gap-2 hover:bg-blue-700 shadow-lg cursor-pointer mt-4">{savingEdit ? <Loader2 className="animate-spin"/> : <CheckCircle2 />} GUARDAR CAMBIOS</button>
            </form>
          </div>
        </div>
      )}

    </>
  );
};

export default SchoolEstudiantes;