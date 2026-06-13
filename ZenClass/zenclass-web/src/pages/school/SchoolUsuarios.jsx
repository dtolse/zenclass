import React, { useState, useRef, useEffect } from 'react';
import SchoolLayout from './SchoolLayout';
import CredencialModal from '../../components/CredencialModal'; 
import { Users, GraduationCap, Briefcase, UploadCloud, FileText, CheckCircle2, AlertCircle, Loader2, Filter, Camera, Printer, User, Clock, UserPlus, X } from 'lucide-react';
import Papa from 'papaparse';
import { db, storage, auth } from '../../firebase'; // 👈 Importamos 'auth'
import { collection, writeBatch, doc, serverTimestamp, getDocs, query, where, updateDoc, getDoc, addDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth'; // 👈 Necesario para detectar al usuario

const SchoolUsuarios = () => {
  const [activeTab, setActiveTab] = useState('estudiantes');
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [schoolId, setSchoolId] = useState(null); // 👈 Ahora el ID es un estado
  const [schoolData, setSchoolData] = useState(null);

  // Filtros
  const [filterCurso, setFilterCurso] = useState('Todos');
  const [filterJornada, setFilterJornada] = useState('Todas'); 

  const [file, setFile] = useState(null);
  const [dataPreview, setDataPreview] = useState([]);
  const [loadingUpload, setLoadingUpload] = useState(false);
  const fileInputRef = useRef(null);

  const [uploadingPhotoId, setUploadingPhotoId] = useState(null);
  const [selectedStudentForId, setSelectedStudentForId] = useState(null);

  // ESTADOS PARA CREAR ALUMNO MANUAL
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [savingNewStudent, setSavingNewStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({
    nombre: '', rut: '', curso: '', jornada: 'manana'
  });

  // 1. LÓGICA DE DETECCIÓN DE COLEGIO (SAAS DINÁMICO)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const idEncontrado = userDoc.data().schoolId;
            setSchoolId(idEncontrado);
            // Una vez tenemos el ID, traemos los datos del colegio y alumnos
            fetchSchoolData(idEncontrado);
            fetchStudents(idEncontrado);
          }
        } catch (error) {
          console.error("Error al obtener perfil de usuario:", error);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchSchoolData = async (id) => {
    try {
      const docSnap = await getDoc(doc(db, "schools", id));
      if (docSnap.exists()) setSchoolData(docSnap.data());
    } catch (error) {
      console.error("Error al traer datos del colegio:", error);
    }
  };

  const fetchStudents = async (id) => {
    if (!id) return;
    setLoadingStudents(true);
    try {
      const q = query(collection(db, "students"), where("schoolId", "==", id));
      const querySnapshot = await getDocs(q);
      setStudents(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingStudents(false);
    }
  };

  const parseJornadaFromCSV = (textoCSV) => {
    if (!textoCSV) return 'manana';
    const texto = textoCSV.toLowerCase();
    if (texto.includes('noche') || texto.includes('vespertina')) return 'noche';
    if (texto.includes('tarde')) return 'tarde';
    return 'manana'; 
  };

  const handleFileUpload = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      Papa.parse(selectedFile, { header: true, skipEmptyLines: true, complete: res => setDataPreview(res.data.slice(0, 5)) });
      setFile(selectedFile);
    }
  };

  // 2. IMPORTACIÓN CSV DINÁMICA
  const handleProcessBatch = async () => {
    if (!schoolId) return alert("Error: No se detectó el establecimiento.");
    setLoadingUpload(true);
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: async res => {
      if (res.data.length === 0) return setLoadingUpload(false);
      try {
        const batch = writeBatch(db);
        const alumnosRef = collection(db, "students");
        
        res.data.forEach(alumno => {
          const jornadaMapeada = parseJornadaFromCSV(alumno.jornada);
          batch.set(doc(alumnosRef), { 
            ...alumno, 
            jornada: jornadaMapeada,
            schoolId: schoolId, // 👈 Se asigna el ID real
            createdAt: serverTimestamp(), 
            isActive: true, 
            photoUrl: "" 
          });
        });

        await batch.commit();
        setFile(null); 
        setDataPreview([]); 
        if (fileInputRef.current) fileInputRef.current.value = '';
        fetchStudents(schoolId);
      } catch (error) { console.error(error); } finally { setLoadingUpload(false); }
    }});
  };

  // 3. AGREGAR ALUMNO MANUAL DINÁMICO
  const handleAddSingleStudent = async (e) => {
    e.preventDefault();
    if (!newStudent.nombre || !newStudent.rut || !newStudent.curso || !schoolId) return;
    
    setSavingNewStudent(true);
    try {
      await addDoc(collection(db, "students"), {
        nombre: newStudent.nombre,
        rut: newStudent.rut,
        curso: newStudent.curso,
        jornada: newStudent.jornada,
        schoolId: schoolId, // 👈 Se vincula al colegio actual
        createdAt: serverTimestamp(),
        isActive: true,
        photoUrl: ""
      });
      setIsAddModalOpen(false);
      setNewStudent({ nombre: '', rut: '', curso: '', jornada: 'manana' });
      fetchStudents(schoolId);
    } catch (error) {
      console.error("Error al crear alumno:", error);
    } finally {
      setSavingNewStudent(false);
    }
  };

  const handlePhotoUpload = async (e, studentId) => {
    const photoFile = e.target.files[0];
    if (!photoFile) return;
    setUploadingPhotoId(studentId);
    try {
      const storageRef = ref(storage, `alumnos/${studentId}_foto`);
      await uploadBytes(storageRef, photoFile);
      const photoUrl = await getDownloadURL(storageRef);
      await updateDoc(doc(db, "students", studentId), { photoUrl });
      fetchStudents(schoolId);
    } catch (error) {
      console.error("Error al subir foto:", error);
    } finally {
      setUploadingPhotoId(null);
    }
  };

  const handleJornadaChange = async (studentId, newJornada) => {
    try {
      await updateDoc(doc(db, "students", studentId), { jornada: newJornada });
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, jornada: newJornada } : s));
    } catch (error) {
      console.error("Error actualizando la jornada:", error);
    }
  };

  const cursosUnicos = ['Todos', ...new Set(students.map(s => s.curso).filter(Boolean))].sort();
  
  const estudiantesFiltrados = students.filter(s => {
    const cumpleCurso = filterCurso === 'Todos' || s.curso === filterCurso;
    const cumpleJornada = filterJornada === 'Todas' || s.jornada === filterJornada;
    return cumpleCurso && cumpleJornada;
  });

  return (
    <SchoolLayout title="Usuarios y Roles">
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        
        <div className="flex bg-white p-2 rounded-2xl border border-slate-200 shadow-sm w-fit">
          <button onClick={() => setActiveTab('trabajadores')} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${ activeTab === 'trabajadores' ? 'bg-purple-50 text-purple-600' : 'text-slate-500 hover:bg-slate-50' }`}><Briefcase size={18} /> Trabajadores</button>
          <button onClick={() => setActiveTab('estudiantes')} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${ activeTab === 'estudiantes' ? 'bg-purple-50 text-purple-600' : 'text-slate-500 hover:bg-slate-50' }`}><GraduationCap size={18} /> Estudiantes</button>
        </div>

        {activeTab === 'estudiantes' && (
          <div className="space-y-6">
            
            <div className="flex justify-between items-center bg-white p-6 rounded-[24px] border border-slate-200 shadow-sm flex-wrap gap-4">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2 bg-slate-50 px-4 py-3 rounded-xl border border-slate-100">
                  <Filter size={18} className="text-slate-400" />
                  <select className="bg-transparent font-bold text-sm text-slate-700 outline-none cursor-pointer" value={filterCurso} onChange={(e) => setFilterCurso(e.target.value)}>
                    {cursosUnicos.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-2 bg-slate-50 px-4 py-3 rounded-xl border border-slate-100">
                  <Clock size={18} className="text-slate-400" />
                  <select className="bg-transparent font-bold text-sm text-slate-700 outline-none cursor-pointer" value={filterJornada} onChange={(e) => setFilterJornada(e.target.value)}>
                    <option value="Todas">Todas las Jornadas</option>
                    <option value="manana">Solo Mañana</option>
                    <option value="tarde">Solo Tarde</option>
                    <option value="noche">Solo Noche</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setIsAddModalOpen(true)} className="bg-white border-2 border-purple-100 text-purple-600 px-6 py-3 rounded-xl font-black text-sm hover:bg-purple-50 flex items-center gap-2 transition-all shadow-sm cursor-pointer">
                  <UserPlus size={18}/> NUEVO ALUMNO
                </button>
                <input type="file" accept=".csv" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                <button onClick={() => fileInputRef.current.click()} className="bg-purple-600 text-white px-6 py-3 rounded-xl font-black text-sm hover:bg-purple-700 flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-200 transition-all">
                  <UploadCloud size={18}/> IMPORTAR CSV
                </button>
              </div>
            </div>

            {file && dataPreview.length > 0 && (
              <div className="bg-purple-50 p-6 rounded-[24px] flex justify-between items-center border border-purple-100">
                <div>
                  <h4 className="font-black text-purple-900 text-lg">Confirmar Importación</h4>
                  <p className="text-sm text-purple-700 font-medium">Se procesará el archivo: {file.name}</p>
                </div>
                <button onClick={handleProcessBatch} className="bg-slate-900 text-white px-8 py-3 rounded-xl font-black text-sm flex items-center gap-2 cursor-pointer hover:bg-black transition-all shadow-xl">{loadingUpload ? <Loader2 className="animate-spin"/> : <CheckCircle2/>} SUBIR ALUMNOS</button>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-[32px] overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 font-black text-[10px] uppercase tracking-widest border-b border-slate-100">
                    <th className="px-6 py-5 w-16 text-center">Foto</th>
                    <th className="px-6 py-5">Nombre Completo</th>
                    <th className="px-6 py-5">RUT</th>
                    <th className="px-6 py-5">Curso</th>
                    <th className="px-6 py-5">Jornada</th>
                    <th className="px-6 py-5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loadingStudents ? <tr><td colSpan="6" className="text-center p-12"><Loader2 className="animate-spin mx-auto text-purple-500" size={32}/></td></tr> : 
                    estudiantesFiltrados.length === 0 ? <tr><td colSpan="6" className="text-center p-12 text-slate-400 font-bold">No hay alumnos registrados en este colegio.</td></tr> :
                    estudiantesFiltrados.map((alumno) => (
                    <tr key={alumno.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center shrink-0">
                          {uploadingPhotoId === alumno.id ? <Loader2 size={16} className="animate-spin text-purple-600" /> : 
                           alumno.photoUrl ? <img src={alumno.photoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={20} className="text-slate-300" />}
                        </div>
                      </td>
                      <td className="px-6 py-4"><p className="font-black text-slate-800">{alumno.nombre}</p></td>
                      <td className="px-6 py-4 font-bold text-slate-600">{alumno.rut}</td>
                      <td className="px-6 py-4"><span className="bg-slate-100 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600">{alumno.curso}</span></td>
                      <td className="px-6 py-4">
                        <select value={alumno.jornada || 'manana'} onChange={(e) => handleJornadaChange(alumno.id, e.target.value)} className={`text-xs font-bold rounded-lg px-3 py-1.5 outline-none cursor-pointer border transition-colors ${alumno.jornada === 'manana' ? 'bg-amber-50 text-amber-700 border-amber-200' : alumno.jornada === 'tarde' ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200'}`}>
                          <option value="manana">☀️ Mañana</option>
                          <option value="tarde">🌇 Tarde</option>
                          <option value="noche">🌙 Noche</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right flex items-center justify-end gap-2">
                        <input type="file" accept="image/*" id={`photo-${alumno.id}`} className="hidden" onChange={(e) => handlePhotoUpload(e, alumno.id)} />
                        <label htmlFor={`photo-${alumno.id}`} className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-all cursor-pointer"><Camera size={18} /></label>
                        <button onClick={() => setSelectedStudentForId(alumno)} className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all cursor-pointer"><Printer size={18} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black text-2xl text-slate-800">Nuevo Alumno</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-red-500 transition-colors"><X size={24}/></button>
            </div>
            <form onSubmit={handleAddSingleStudent} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nombre Completo</label>
                <input required type="text" value={newStudent.nombre} onChange={(e) => setNewStudent({...newStudent, nombre: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-purple-500 font-bold mt-1" placeholder="Ej: Juan Pérez" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">RUT</label>
                <input required type="text" value={newStudent.rut} onChange={(e) => setNewStudent({...newStudent, rut: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-purple-500 font-bold mt-1" placeholder="Ej: 21.123.456-7" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Curso</label>
                  <input required type="text" value={newStudent.curso} onChange={(e) => setNewStudent({...newStudent, curso: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-purple-500 font-bold mt-1" placeholder="Ej: 1ro Medio A" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Jornada</label>
                  <select value={newStudent.jornada} onChange={(e) => setNewStudent({...newStudent, jornada: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-purple-500 font-bold mt-1 cursor-pointer">
                    <option value="manana">Mañana</option>
                    <option value="tarde">Tarde</option>
                    <option value="noche">Noche</option>
                  </select>
                </div>
              </div>
              <div className="pt-4">
                <button type="submit" disabled={savingNewStudent} className="w-full bg-purple-600 text-white py-4 rounded-xl font-black flex justify-center items-center gap-2 hover:bg-purple-700 shadow-lg shadow-purple-200 transition-all cursor-pointer disabled:opacity-50">
                  {savingNewStudent ? <Loader2 className="animate-spin"/> : <CheckCircle2 />} GUARDAR ALUMNO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <CredencialModal isOpen={!!selectedStudentForId} onClose={() => setSelectedStudentForId(null)} student={selectedStudentForId} schoolData={schoolData} />
    </SchoolLayout>
  );
};

export default SchoolUsuarios;