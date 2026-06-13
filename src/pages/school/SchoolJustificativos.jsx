import React, { useState, useEffect, useRef } from 'react';
import { FileUp, Search, User, Calendar, Loader2, Save, X, Paperclip, FileText, CheckCircle2, AlertTriangle, Building, Filter, UploadCloud } from 'lucide-react';
import { db, storage, auth } from '../../firebase'; 
import { collection, query, where, getDocs, addDoc, getDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth';
import toast from 'react-hot-toast'; 

const SchoolJustificativos = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [schoolId, setSchoolId] = useState(null);
  
  const [students, setStudents] = useState([]);
  const [justificativos, setJustificativos] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCurso, setFilterCurso] = useState('Todos');
  const [filterPeriodo, setFilterPeriodo] = useState('Mes Actual');

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [formJustificativo, setFormJustificativo] = useState({
    fechaInasistencia: new Date().toISOString().split('T')[0],
    motivo: 'Médico',
    motivoManual: '',
    observacion: '',
    fileName: '',
    fileUrl: null
  });
  
  const fileInputRef = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const id = userDoc.data().schoolId;
            setSchoolId(id);
            fetchInitialData(id);
          }
        } catch (error) { console.error(error); }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchInitialData = async (id) => {
    try {
      const qStudents = query(collection(db, "students"), where("schoolId", "==", id));
      const snapStudents = await getDocs(qStudents);
      const listaAlumnos = snapStudents.docs.map(d => ({ id: d.id, ...d.data() }));
      listaAlumnos.sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')));
      setStudents(listaAlumnos);
      
      fetchRecentJustificativos(id);
    } catch (error) {
      toast.error("Error al cargar alumnos.");
      setLoading(false);
    }
  };

  const fetchRecentJustificativos = async (id) => {
    try {
      const qJust = query(collection(db, "justificativos"), where("schoolId", "==", id));
      const snapJust = await getDocs(qJust);
      const listaJust = snapJust.docs.map(d => ({ id: d.id, ...d.data() }));
      listaJust.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setJustificativos(listaJust.slice(0, 50)); 
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const handlePredictiveStudentClick = (student) => {
    setSelectedStudent(student);
    setSearchTerm(student.nombre); 
    setFormJustificativo({ ...formJustificativo, fechaInasistencia: new Date().toISOString().split('T')[0], observacion: '', fileName: '', fileUrl: null });
  };

  const handleSaveJustificativo = async (e) => {
    e.preventDefault();
    if (!selectedStudent || !schoolId) return;
    if (!formJustificativo.observacion.trim()) return toast.error("Por favor ingresa una observación o detalle.");
    if (formJustificativo.motivo === 'Otro (Manual)' && !formJustificativo.motivoManual.trim()) return toast.error("Ingresa el motivo específico.");
    
    setSaving(true);
    const file = fileInputRef.current?.files[0];
    let fileUrl = null;

    try {
      if (file) {
        const storageRef = ref(storage, `justificativos/${schoolId}/${selectedStudent.id}/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        fileUrl = await getDownloadURL(storageRef);
      }

      const justificativoData = {
        schoolId,
        studentId: selectedStudent.id,
        studentName: selectedStudent.nombre,
        rut: selectedStudent.rut,
        curso: selectedStudent.curso,
        fechaInasistencia: formJustificativo.fechaInasistencia,
        motivo: formJustificativo.motivo === 'Otro (Manual)' ? formJustificativo.motivoManual.trim() : formJustificativo.motivo,
        observacion: formJustificativo.observacion.trim(),
        fileName: file ? file.name : null,
        fileUrl: fileUrl,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, "justificativos"), justificativoData);
      
      setFormJustificativo({ fechaInasistencia: new Date().toISOString().split('T')[0], motivo: 'Médico', motivoManual: '', observacion: '', fileName: '', fileUrl: null });
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSelectedStudent(null);
      setSearchTerm('');
      
      fetchRecentJustificativos(schoolId);
      toast.success("Justificativo registrado reglamentariamente.");
    } catch (error) {
      console.error(error);
      toast.error("Hubo un error al guardar el registro.");
    } finally {
      setSaving(false);
    }
  };

  const filteredStudentsPredictive = students.filter(s => {
    if (!searchTerm.trim()) return false;
    return s.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || s.rut.includes(searchTerm);
  });

  const uniqueCursos = ['Todos', ...new Set(justificativos.map(j => j.curso))];

  const filteredJustificativosList = justificativos.filter(j => 
    (filterCurso === 'Todos' || j.curso === filterCurso)
  );

  return (
    <>
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 animate-in fade-in">
        
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white p-8 md:p-10 rounded-[32px] border border-slate-200 shadow-xl relative overflow-hidden h-fit">
            
            <div className="absolute top-0 right-0 p-3 bg-teal-50 text-teal-600 rounded-bl-3xl border-l border-b border-teal-100">
              <Building size={20} className="opacity-70"/>
            </div>

            <h3 className="text-3xl font-black text-slate-800 mb-10 flex items-center gap-3">
              <CheckCircle2 className="text-teal-500" size={32}/> Registrar Justificativo / Licencia
            </h3>
            
            <form onSubmit={handleSaveJustificativo} className="space-y-6">
              
              <div className="relative">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Alumno Ausente</label>
                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 focus-within:ring-2 focus-within:ring-teal-500">
                  <Search size={18} className="text-slate-400 mr-2"/>
                  <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Ingresa nombre o RUT..." className="w-full bg-transparent font-bold text-slate-800 outline-none" />
                  {selectedStudent && (
                    <button type="button" onClick={() => setSelectedStudent(null)} className="text-slate-400 hover:text-red-500"><X size={18}/></button>
                  )}
                </div>
                
                {!selectedStudent && filteredStudentsPredictive.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-2xl shadow-2xl max-h-48 overflow-y-auto z-50 divide-y divide-slate-50 shadow-teal-200">
                    {filteredStudentsPredictive.map(s => (
                      <button type="button" key={s.id} onClick={() => handlePredictiveStudentClick(s)} className="w-full text-left px-4 py-3 text-xs font-bold hover:bg-teal-50 flex justify-between items-center transition-colors">
                        <span>{s.nombre}</span><span className="text-[10px] text-slate-400 font-medium tracking-wide">{s.rut} • {s.curso}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selectedStudent && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-top-2">
                  
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Fecha de la inasistencia (Regisrada)</label>
                    <input required type="date" value={formJustificativo.fechaInasistencia} onChange={(e) => setFormJustificativo({...formJustificativo, fechaInasistencia: e.target.value})} className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-slate-700" />
                  </div>
                  
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Motivo Principal</label>
                    <select required value={formJustificativo.motivo} onChange={(e) => setFormJustificativo({...formJustificativo, motivo: e.target.value})} className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-black text-sm text-slate-700 cursor-pointer">
                      <option value="Médico">Licencia Médica / Certificado Salud</option>
                      <option value="Personal">Problemas Personales / Familiares</option>
                      <option value="Trámites">Trámites Legales</option>
                      <option value="Emergencia">Emergencia / Fuerza Mayor</option>
                      <option value="Otro (Manual)">Otro (especificar)</option>
                    </select>
                  </div>
                  
                  {formJustificativo.motivo === 'Otro (Manual)' && (
                    <div className="md:col-span-2">
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Especifica el motivo</label>
                      <input required type="text" value={formJustificativo.motivoManual} onChange={(e) => setFormJustificativo({...formJustificativo, motivoManual: e.target.value})} placeholder="Ej: Participación en evento deportivo..." className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm text-slate-700" />
                    </div>
                  )}
                  
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Observaciones / Detalles</label>
                    <textarea required value={formJustificativo.observacion} onChange={(e) => setFormJustificativo({...formJustificativo, observacion: e.target.value})} placeholder="Registra detalladamente la causa u observaciones del apoderado..." className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-medium text-sm text-slate-700 h-28 resize-none" />
                  </div>

                  <div className="md:col-span-2 space-y-3">
                    <label className="text-[10px] font-black uppercase text-teal-600 tracking-widest ml-1">Cargar Licencia / Certificado Evidencia (Foto o PDF)</label>
                    <div onClick={() => fileInputRef.current.click()} className="w-full h-24 border-4 border-dashed border-slate-100 bg-slate-50 rounded-[28px] flex flex-col items-center justify-center text-slate-400 cursor-pointer hover:border-teal-300 hover:text-teal-600 hover:bg-teal-50/50 transition-colors">
                      <UploadCloud size={32}/>
                      <span className="text-xs font-bold mt-1">Presiona para cargar o arrastra archivo</span>
                    </div>
                    <input type="file" accept="image/*,.pdf" ref={fileInputRef} onChange={(e) => setFormJustificativo({...formJustificativo, fileName: e.target.files[0]?.name})} className="hidden"/>
                    {formJustificativo.fileName && (
                      <p className="text-xs font-black text-teal-700 bg-teal-50 p-2 rounded-lg flex items-center gap-1 border border-teal-100"><Paperclip size={14}/> {formJustificativo.fileName}</p>
                    )}
                  </div>
                  
                  <div className="md:col-span-2 pt-6">
                    <button type="submit" disabled={saving} className="w-full bg-slate-900 text-white py-4 rounded-xl font-black flex justify-center items-center gap-2 hover:bg-black shadow-lg shadow-teal-200 disabled:opacity-50 transition-colors cursor-pointer">
                      {saving ? <Loader2 className="animate-spin" size={18}/> : <Save size={18}/>} REGISTRAR JUSTIFICATIVO REGLAMENTARIO
                    </button>
                  </div>

                </div>
              )}
            </form>
          </div>
        </div>

        <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[700px]">
          <div className="p-6 border-b border-slate-100 bg-slate-50 shrink-0">
            <h3 className="font-black text-slate-800 text-xl flex items-center gap-2"><FileText className="text-slate-400" size={18}/> Justificativos Registrados</h3>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Últimos registros válidos del establecimiento.</p>
            
            <div className="flex items-center gap-2 mt-4 bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-inner">
                <Filter size={14} className="text-slate-400 mr-1" />
                <select value={filterCurso} onChange={(e) => setFilterCurso(e.target.value)} className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer">
                  {uniqueCursos.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto divide-y divide-slate-50 custom-scrollbar pr-1">
            {loading ? (
              <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-teal-300" size={32}/></div>
            ) : filteredJustificativosList.length === 0 ? (
              <div className="p-12 text-center text-slate-300 font-bold uppercase text-[10px] tracking-widest">Sin registros recientes</div>
            ) : filteredJustificativosList.map(j => (
              <div key={j.id} className="p-5 flex flex-col gap-2.5 hover:bg-slate-50 transition-colors">
                <div className="flex justify-between items-start gap-3">
                    <div>
                        <p className="font-bold text-slate-800 leading-tight">{j.studentName}</p>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{j.rut} • {j.curso}</p>
                    </div>
                    {j.fileUrl && (
                        <a href={j.fileUrl} target="_blank" rel="noreferrer" className="shrink-0 p-2 bg-teal-50 text-teal-600 rounded-lg hover:bg-teal-100"><Paperclip size={14}/></a>
                    )}
                </div>
                <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-slate-100 shadow-sm text-xs">
                    <span className={`px-2.5 py-0.5 rounded font-black text-[9px] uppercase tracking-wider ${j.motivo === 'Médico' ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'}`}>{j.motivo}</span>
                    <span className="font-medium text-slate-500">{new Date(j.fechaInasistencia + 'T12:00:00').toLocaleDateString('es-CL')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </>
  );
};

export default SchoolJustificativos;