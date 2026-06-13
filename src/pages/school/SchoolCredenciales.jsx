import React, { useState, useEffect, useRef } from 'react';
import CredencialModal from '../../components/CredencialModal'; 
import { CreditCard, Image as ImageIcon, UploadCloud, Loader2, Save, Printer, Search, User, Filter, CheckSquare } from 'lucide-react';
import { db, storage, auth } from '../../firebase';
import { doc, getDoc, setDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore'; 
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth';
import toast from 'react-hot-toast'; // 👈 Importamos toast

const SchoolCredenciales = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [schoolId, setSchoolId] = useState(null); 
  const [schoolData, setSchoolData] = useState({ disclaimer: '', bgUrl: '' });
  
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCurso, setFilterCurso] = useState('Todos');
  
  // 👈 NUEVO: Estados para la selección múltiple
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [studentsToPrint, setStudentsToPrint] = useState([]); 

  const bgInputRef = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists() && userDoc.data().schoolId) {
          const id = userDoc.data().schoolId;
          setSchoolId(id);
          fetchConfig(id);
          fetchStudents(id);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchConfig = async (id) => {
    setLoading(true);
    const docSnap = await getDoc(doc(db, "schools", id));
    if (docSnap.exists()) setSchoolData(docSnap.data());
    setLoading(false);
  };

  const fetchStudents = async (id) => {
    const q = query(collection(db, "students"), where("schoolId", "==", id));
    const snap = await getDocs(q);
    setStudents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !schoolId) return;
    setSaving(true);
    try {
      const storageRef = ref(storage, `schools/${schoolId}_bg`);
      await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(storageRef);
      setSchoolData(prev => ({ ...prev, bgUrl: downloadUrl }));
      await setDoc(doc(db, "schools", schoolId), { bgUrl: downloadUrl, updatedAt: serverTimestamp() }, { merge: true });
      toast.success("Fondo actualizado correctamente.");
    } catch (error) { toast.error("Error al subir imagen"); } finally { setSaving(false); }
  };

  const handleSaveData = async () => {
    if (!schoolId) return;
    setSaving(true);
    try {
      await setDoc(doc(db, "schools", schoolId), { disclaimer: schoolData.disclaimer || '', updatedAt: serverTimestamp() }, { merge: true });
      toast.success("Configuración de credenciales guardada.");
    } catch (error) { toast.error("Error al guardar la configuración"); } finally { setSaving(false); }
  };

  const cursosUnicos = ['Todos', ...new Set(students.map(s => s.curso).filter(Boolean))].sort();

  const filteredStudents = students.filter(s => 
    (filterCurso === 'Todos' || s.curso === filterCurso) &&
    (String(s.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) || String(s.rut || '').includes(searchTerm))
  );

  // 👈 NUEVO: Funciones para manejar la selección de alumnos
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      // Selecciona a todos los que están visibles en la tabla actualmente
      const visibleIds = filteredStudents.map(s => s.id);
      setSelectedStudentIds(visibleIds);
    } else {
      setSelectedStudentIds([]);
    }
  };

  const handleSelectStudent = (id) => {
    setSelectedStudentIds(prev => 
      prev.includes(id) ? prev.filter(studentId => studentId !== id) : [...prev, id]
    );
  };

  const handlePrintSelected = () => {
    if (selectedStudentIds.length === 0) {
      toast.error("Debes seleccionar al menos un alumno para imprimir.");
      return;
    }
    // Buscamos los objetos completos de los alumnos seleccionados
    const selected = students.filter(s => selectedStudentIds.includes(s.id));
    setStudentsToPrint(selected);
  };

  const isAllSelected = filteredStudents.length > 0 && selectedStudentIds.length === filteredStudents.length;

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-8 pb-12 animate-in fade-in">
        
        {/* CONFIGURACIÓN PVC */}
        <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl"><CreditCard size={24}/></div>
            <div>
              <h4 className="font-black text-slate-800 text-xl">Diseño de Credencial (PVC)</h4>
              <p className="text-sm font-medium text-slate-500">Configura la imagen de fondo y el texto legal para la impresión física.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div className="flex flex-col items-center text-center">
              <div className="w-full h-40 rounded-2xl border-2 border-dashed border-slate-200 mb-4 flex items-center justify-center bg-slate-50 overflow-hidden relative group">
                {schoolData.bgUrl ? <img src={schoolData.bgUrl} alt="Fondo" className="w-full h-full object-cover" /> : <ImageIcon size={40} className="text-slate-300" />}
                <div onClick={() => bgInputRef.current.click()} className="absolute inset-0 bg-slate-900/50 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <UploadCloud size={24} className="mb-1"/><span className="text-xs font-bold">Cambiar</span>
                </div>
              </div>
              <input type="file" accept="image/*" className="hidden" ref={bgInputRef} onChange={handleImageUpload} />
              <button onClick={() => bgInputRef.current.click()} disabled={saving} className="bg-slate-100 text-slate-700 px-6 py-2 rounded-xl font-bold text-xs hover:bg-slate-200 transition-colors w-full cursor-pointer max-w-[200px]">Subir Fondo del Reverso</button>
            </div>
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Texto Legal (Reverso de la Tarjeta)</label>
              <textarea value={schoolData.disclaimer || ''} onChange={(e) => setSchoolData({...schoolData, disclaimer: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 font-medium text-slate-600 text-sm h-[128px] resize-none"></textarea>
              <button onClick={handleSaveData} disabled={saving} className="w-full bg-slate-900 text-white py-3 rounded-xl font-black text-sm hover:bg-black transition-all cursor-pointer shadow-lg disabled:opacity-50 flex items-center justify-center gap-2">
                {saving ? <Loader2 size={18} className="animate-spin"/> : <Save size={18}/>} GUARDAR CONFIGURACIÓN
              </button>
            </div>
          </div>
        </div>

        {/* IMPRESIÓN DE ALUMNOS */}
        <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm flex flex-col">
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4 border-b border-slate-100 pb-4">
            <div>
              <h4 className="font-black text-slate-800 text-xl">Impresión de Alumnos</h4>
              <p className="text-sm text-slate-500 font-medium">Selecciona uno o varios alumnos para generar sus credenciales.</p>
            </div>
            
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                <Filter size={16} className="text-slate-400" />
                <select value={filterCurso} onChange={(e) => {
                  setFilterCurso(e.target.value);
                  setSelectedStudentIds([]); // Limpiamos selección al cambiar de curso
                }} className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer">
                  {cursosUnicos.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input type="text" placeholder="Buscar alumno..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-purple-500" />
              </div>
            </div>
          </div>

          {/* 👈 NUEVO: Botonera de impresión masiva */}
          {selectedStudentIds.length > 0 && (
            <div className="mb-4 p-4 bg-purple-50 border border-purple-200 rounded-2xl flex justify-between items-center animate-in slide-in-from-top-2">
              <div className="flex items-center gap-2 text-purple-700 font-black">
                <CheckSquare size={20} />
                <span>{selectedStudentIds.length} Alumnos seleccionados</span>
              </div>
              <button 
                onClick={handlePrintSelected}
                className="bg-purple-600 text-white px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-wide hover:bg-purple-700 transition-colors shadow-md flex items-center gap-2"
              >
                <Printer size={16} /> Imprimir Selección
              </button>
            </div>
          )}
          
          <div className="border border-slate-200 rounded-2xl shadow-sm max-h-[500px] overflow-y-auto custom-scrollbar">
            <table className="w-full text-left text-sm relative">
              <thead className="bg-slate-50 sticky top-0 border-b border-slate-100 z-10">
                <tr className="text-slate-400 font-black text-[10px] uppercase tracking-widest">
                  <th className="px-6 py-4 w-12 text-center">
                    {/* 👈 NUEVO: Checkbox Maestro */}
                    <input 
                      type="checkbox" 
                      checked={isAllSelected}
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                    />
                  </th>
                  <th className="px-2 py-4 w-16 text-center">Foto</th>
                  <th className="px-6 py-4">Nombre Completo</th>
                  <th className="px-6 py-4">RUT</th>
                  <th className="px-6 py-4">Curso</th>
                  <th className="px-6 py-4 text-center">Credencial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredStudents.map(alumno => (
                  <tr key={alumno.id} className={`hover:bg-slate-50/50 transition-colors ${selectedStudentIds.includes(alumno.id) ? 'bg-purple-50/30' : ''}`}>
                    <td className="px-6 py-3 text-center">
                      {/* 👈 NUEVO: Checkbox Individual */}
                      <input 
                        type="checkbox" 
                        checked={selectedStudentIds.includes(alumno.id)}
                        onChange={() => handleSelectStudent(alumno.id)}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                      />
                    </td>
                    <td className="px-2 py-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center mx-auto">
                        {alumno.photoUrl ? <img src={alumno.photoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={16} className="text-slate-300" />}
                      </div>
                    </td>
                    <td className="px-6 py-3 font-black text-slate-800 cursor-pointer" onClick={() => handleSelectStudent(alumno.id)}>{alumno.nombre}</td>
                    <td className="px-6 py-3 font-bold text-slate-600">{alumno.rut}</td>
                    <td className="px-6 py-3 font-bold text-slate-500">{alumno.curso}</td>
                    <td className="px-6 py-3 text-center">
                      <button 
                        onClick={() => setStudentsToPrint([alumno])} // 👈 Ahora mandamos un array de 1
                        className="bg-purple-100 text-purple-600 px-4 py-2 rounded-lg font-black text-xs hover:bg-purple-200 transition-colors cursor-pointer inline-flex items-center gap-2"
                      >
                        <Printer size={14}/> Imprimir
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredStudents.length === 0 && (
                  <tr><td colSpan="6" className="text-center p-8 text-slate-400 font-bold">No hay alumnos que coincidan con la búsqueda.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* 👈 CÓDIGO NUEVO: El modal ahora recibe un ARRAY de students */}
      <CredencialModal 
        isOpen={studentsToPrint.length > 0} 
        onClose={() => setStudentsToPrint([])} 
        students={studentsToPrint} 
        schoolData={schoolData} 
      />
    </>
  );
};

export default SchoolCredenciales;