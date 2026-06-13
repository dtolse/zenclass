import React, { useState, useEffect, useRef } from 'react';
import { User, MapPin, GraduationCap, Save, Loader2, CheckCircle2, UploadCloud } from 'lucide-react';
import { db, auth } from '../../firebase';
import { doc, getDoc, collection, addDoc, serverTimestamp, writeBatch, query, where, getDocs } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import toast from 'react-hot-toast'; // 👈 Importamos toast

const SchoolMatricula = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [schoolId, setSchoolId] = useState(null);
  const [cursosDisponibles, setCursosDisponibles] = useState([]);

  const [file, setFile] = useState(null);
  const [dataPreview, setDataPreview] = useState([]);
  const [loadingUpload, setLoadingUpload] = useState(false);
  const fileInputRef = useRef(null);

  const initialFormState = {
    run: '', digitoVer: '', genero: '', nombres: '', apellidoPaterno: '', apellidoMaterno: '', fechaNacimiento: '', codigoEtnia: '',
    direccion: '', comunaResidencia: '', codigoComunaResidencia: '', email: '', telefono: '', celular: '',
    ano: new Date().getFullYear().toString(), rbd: '', codTipoEnsenanza: '', codGrado: '', cursoSeleccionado: '', 
    fechaIncorporacionCurso: new Date().toISOString().split('T')[0], fechaRetiro: '', asistencia: '', promedioFinal: ''
  };

  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const idEncontrado = userDoc.data().schoolId;
            setSchoolId(idEncontrado);
            const schoolDoc = await getDoc(doc(db, "schools", idEncontrado));
            if (schoolDoc.exists() && schoolDoc.data().cursosList) {
              setCursosDisponibles(schoolDoc.data().cursosList);
            }
          }
        } catch (error) { console.error("Error al cargar configuración:", error); }
      }
    });
    return () => unsubscribe();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubirMatricula = async (e) => {
    e.preventDefault();
    if (!schoolId) return toast.error("Error: No se detectó el ID del colegio."); // 👈 Usamos toast
    if (!formData.cursoSeleccionado) return toast.error("Por favor, selecciona un curso del menú desplegable."); // 👈 Usamos toast
    
    setSaving(true);
    setSuccess(false);

    try {
      const nombreCompleto = `${formData.nombres} ${formData.apellidoPaterno} ${formData.apellidoMaterno}`.replace(/\s+/g, ' ').trim();
      const rutCompleto = formData.digitoVer ? `${formData.run}-${formData.digitoVer}` : formData.run;
      const cursoNombre = formData.cursoSeleccionado;

      const cursoMatch = cursosDisponibles.find(c => (typeof c === 'string' ? c : c?.nombre || '').toLowerCase() === cursoNombre.toLowerCase());
      const jornadaDefinitiva = typeof cursoMatch === 'object' ? cursoMatch?.jornada || 'manana' : 'manana';

      const alumnoDocData = {
        nombre: String(nombreCompleto), rut: String(rutCompleto), curso: String(cursoNombre), jornada: String(jornadaDefinitiva),
        fechaMatricula: String(formData.fechaIncorporacionCurso), schoolId: String(schoolId), createdAt: serverTimestamp(), isActive: true, photoUrl: "",
        sigeData: {
          ano: String(formData.ano), rbd: String(formData.rbd), codtipoensenanza: String(formData.codTipoEnsenanza),
          codgrado: String(formData.codGrado), genero: String(formData.genero), direccion: String(formData.direccion),
          comunaresidencia: String(formData.comunaResidencia), códigocomunaresidencia: String(formData.codigoComunaResidencia),
          email: String(formData.email), telefono: String(formData.telefono), celular: String(formData.celular),
          fechanacimiento: String(formData.fechaNacimiento), códigoetnia: String(formData.codigoEtnia),
          fecharetiro: String(formData.fechaRetiro), asistenca: String(formData.asistencia), promediofinal: String(formData.promedioFinal)
        }
      };

      await addDoc(collection(db, "students"), alumnoDocData);
      await addDoc(collection(db, "matriculas"), { ...alumnoDocData, tipoRegistro: "Manual", fechaRegistro: new Date().toISOString() });

      setSuccess(true);
      toast.success("Estudiante matriculado con éxito."); // 👈 Feedback visual adicional
      setFormData(initialFormState); 
      setTimeout(() => setSuccess(false), 4000);
    } catch (error) {
      toast.error(`Error crítico en Firebase: ${error.message}`); // 👈 Usamos toast
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = function(event) {
        const text = event.target.result;
        const lines = text.split(/\r\n|\n/).filter(line => line.trim() !== '');
        if (lines.length > 1) {
          const headers = lines[0].split(';');
          const preview = [];
          for (let i = 1; i < Math.min(6, lines.length); i++) {
            const values = lines[i].split(';');
            let obj = {};
            headers.forEach((h, idx) => { obj[h || `col${idx}`] = values[idx] || ''; });
            preview.push(obj);
          }
          setDataPreview(preview);
        }
      };
      reader.readAsText(selectedFile, 'ISO-8859-1');
      setFile(selectedFile);
    }
  };

  const handleProcessBatch = async () => {
    if (!schoolId || !file) return;
    setLoadingUpload(true);
    
    const reader = new FileReader();
    reader.onload = async function(event) {
      try {
        const text = event.target.result;
        const lines = text.split(/\r\n|\n/).filter(l => l.trim() !== '');
        
        if (lines.length < 2) {
           setLoadingUpload(false);
           return toast.error("El archivo está vacío o no es válido."); // 👈 Usamos toast
        }

        const headers = lines[0].split(';').map(h => h.toLowerCase().trim());

        const idxNombres = headers.findIndex(h => h === 'nombres' || h === 'nombre');
        const idxPaterno = headers.findIndex(h => h.includes('paterno'));
        const idxMaterno = headers.findIndex(h => h.includes('materno'));
        const idxRun = headers.findIndex(h => h === 'run' || h === 'rut');
        const idxDv = headers.findIndex(h => h.includes('gito ver') || h.includes('dv'));
        const idxGrado = headers.findIndex(h => h.includes('desc grado') || h === 'grado');
        const idxLetra = headers.findIndex(h => h.includes('letra'));
        const idxCurso = headers.findIndex(h => h === 'curso');
        const idxJornada = headers.findIndex(h => h.includes('jornada'));
        const idxFechaMatricula = headers.findIndex(h => h.includes('incorporaci') || h.includes('matri'));
        const idxDireccion = headers.findIndex(h => h.includes('direcci'));
        const idxTelefono = headers.findIndex(h => h === 'telefono' || h === 'teléfono');
        const idxCelular = headers.findIndex(h => h === 'celular');
        const idxEmail = headers.findIndex(h => h === 'email' || h === 'correo');
        const idxApoderado = headers.findIndex(h => h.includes('apoderado'));

        const alumnosAProcesar = [];
        const cursosNuevosSet = new Set();

        for (let i = 1; i < lines.length; i++) {
          const row = lines[i].split(';');
          const safeGet = (idx) => (idx >= 0 && row[idx]) ? String(row[idx]).trim() : "";

          let nombre = safeGet(idxNombres);
          if (idxPaterno >= 0) nombre += " " + safeGet(idxPaterno);
          if (idxMaterno >= 0) nombre += " " + safeGet(idxMaterno);
          nombre = nombre.replace(/\s+/g, ' ').trim();

          let rut = safeGet(idxRun);
          const dv = safeGet(idxDv);
          if (dv && !rut.includes('-')) rut += "-" + dv;

          let curso = safeGet(idxCurso);
          if (!curso && idxGrado >= 0) {
            curso = safeGet(idxGrado);
            if (idxLetra >= 0) curso += " " + safeGet(idxLetra);
          }
          curso = curso.replace(/\s+/g, ' ').trim();

          let jornada = 'manana';
          if (idxJornada >= 0) {
            const jStr = safeGet(idxJornada).toLowerCase();
            if (jStr.includes('tarde')) jornada = 'tarde';
            if (jStr.includes('noche') || jStr.includes('vesp')) jornada = 'noche';
          }

          const fechaMatricula = safeGet(idxFechaMatricula);
          const direccion = safeGet(idxDireccion);
          const celular = safeGet(idxCelular);
          const telefono = safeGet(idxTelefono) || celular; 
          const email = safeGet(idxEmail);
          const nombreApoderado = safeGet(idxApoderado);

          if (!nombre || !rut) continue; 

          if (curso) {
            const cursoYaExiste = cursosDisponibles.find(c => String(c?.nombre || c).toLowerCase() === curso.toLowerCase());
            if (!cursoYaExiste) cursosNuevosSet.add(curso);
          }

          alumnosAProcesar.push({ nombre, rut, curso, jornada, fechaMatricula, direccion, telefono, celular, email, nombreApoderado });
        }

        let cursosActualizados = [...cursosDisponibles];
        if (cursosNuevosSet.size > 0) {
          const arrNuevos = Array.from(cursosNuevosSet).map(c => ({ nombre: String(c), jornada: 'manana' }));
          cursosActualizados = [...cursosDisponibles, ...arrNuevos];
          await updateDoc(doc(db, "schools", schoolId), { cursosList: cursosActualizados });
          setCursosDisponibles(cursosActualizados);
        }

        const alumnosRef = collection(db, "students");
        const BATCH_SIZE = 400;
        const batches = [];
        let currentBatch = writeBatch(db);
        let currentCount = 0;

        alumnosAProcesar.forEach(alumno => {
          const cursoMatched = cursosActualizados.find(c => String(c?.nombre || c).toLowerCase() === alumno.curso.toLowerCase());
          const jornadaDefinitiva = cursoMatched ? cursoMatched.jornada : alumno.jornada;
          
          currentBatch.set(doc(alumnosRef), { 
            nombre: String(alumno.nombre), rut: String(alumno.rut), curso: String(alumno.curso), jornada: String(jornadaDefinitiva), 
            fechaMatricula: String(alumno.fechaMatricula || ""), direccion: String(alumno.direccion || ""),          
            telefono: String(alumno.telefono || ""), celular: String(alumno.celular || ""),            
            email: String(alumno.email || ""), nombreApoderado: String(alumno.nombreApoderado || ""), 
            schoolId: String(schoolId), createdAt: serverTimestamp(), isActive: true, photoUrl: "" 
          });
          
          currentCount++;
          if (currentCount >= BATCH_SIZE) {
            batches.push(currentBatch.commit());
            currentBatch = writeBatch(db);
            currentCount = 0;
          }
        });

        if (currentCount > 0) batches.push(currentBatch.commit());
        await Promise.all(batches);

        setFile(null); setDataPreview([]); 
        if (fileInputRef.current) fileInputRef.current.value = '';

        if (cursosNuevosSet.size > 0) {
          toast.success(`¡Importación exitosa! Se subieron ${alumnosAProcesar.length} alumnos y se crearon ${cursosNuevosSet.size} cursos automáticamente.`); // 👈 Usamos toast
        } else {
          toast.success(`¡Importación exitosa! Se registraron ${alumnosAProcesar.length} alumnos.`); // 👈 Usamos toast
        }

      } catch (error) {
         toast.error("Hubo un error de lectura: " + error.message); // 👈 Usamos toast
      } finally {
         setLoadingUpload(false);
      }
    };
    reader.readAsText(file, 'ISO-8859-1');
  };

  return (
    <>
      <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-in fade-in">
        
        <div className="flex justify-between items-center bg-white p-6 rounded-[24px] border border-slate-200 shadow-sm flex-wrap gap-4">
          <div>
            <h3 className="text-xl font-black text-slate-800">Carga Individual o Masiva</h3>
            <p className="text-sm font-medium text-slate-500">Registra un alumno a la vez o importa la matrícula oficial.</p>
          </div>
          <div>
            <input type="file" accept=".csv" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
            <button onClick={() => fileInputRef.current.click()} className="bg-purple-600 text-white px-6 py-3 rounded-xl font-black text-sm hover:bg-purple-700 flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-200 transition-all">
              <UploadCloud size={18}/> IMPORTAR CSV (SIGE)
            </button>
          </div>
        </div>

        {file && dataPreview.length > 0 && (
          <div className="bg-purple-50 p-6 rounded-[24px] flex justify-between items-center border border-purple-100">
            <div>
              <h4 className="font-black text-purple-900 text-lg">Confirmar Importación</h4>
              <p className="text-sm text-purple-700 font-medium">Se procesará el archivo: {file.name}</p>
            </div>
            <button onClick={handleProcessBatch} className="bg-slate-900 text-white px-8 py-3 rounded-xl font-black text-sm flex items-center gap-2 cursor-pointer hover:bg-black transition-all shadow-xl">
              {loadingUpload ? <Loader2 className="animate-spin"/> : <CheckCircle2/>} SUBIR ALUMNOS
            </button>
          </div>
        )}

        <form onSubmit={handleSubirMatricula} className="space-y-6">
          <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-xl"><User size={20}/></div>
              <div>
                <h4 className="font-black text-slate-800 text-lg">1. Identificación del Estudiante</h4>
                <p className="text-xs font-medium text-slate-500">Nombres, RUN y datos de nacimiento oficiales.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1"><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nombres</label><input required type="text" name="nombres" value={formData.nombres} onChange={handleChange} placeholder="Ej: Agustín Alejandro" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Apellido Paterno</label><input required type="text" name="apellidoPaterno" value={formData.apellidoPaterno} onChange={handleChange} placeholder="Ej: Duarte" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Apellido Materno</label><input required type="text" name="apellidoMaterno" value={formData.apellidoMaterno} onChange={handleChange} placeholder="Ej: Zagal" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500" /></div>

              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">RUN (Sin puntos ni guión)</label><input required type="text" name="run" value={formData.run} onChange={handleChange} placeholder="Ej: 22704890" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500" /></div>
              <div className="w-24"><label className="text-[10px] font-black uppercase text-slate-400 ml-1">DV</label><input required type="text" name="digitoVer" value={formData.digitoVer} onChange={handleChange} placeholder="K" maxLength="1" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-black text-center text-sm outline-none focus:ring-2 focus:ring-purple-500" /></div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Género</label>
                <select required name="genero" value={formData.genero} onChange={handleChange} className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none cursor-pointer">
                  <option value="">Selecciona...</option><option value="M">Masculino</option><option value="F">Femenino</option>
                </select>
              </div>

              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Fecha Nacimiento</label><input required type="text" name="fechaNacimiento" value={formData.fechaNacimiento} onChange={handleChange} placeholder="DD-MM-AAAA" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Código Etnia</label><input type="text" name="codigoEtnia" value={formData.codigoEtnia} placeholder="0" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500" /></div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><MapPin size={20}/></div>
              <div><h4 className="font-black text-slate-800 text-lg">2. Residencia y Contacto</h4></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2"><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Dirección Domiciliaria</label><input required type="text" name="direccion" value={formData.direccion} onChange={handleChange} placeholder="Ej: Av. Manso de Velasco 123" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Comuna Residencia</label><input required type="text" name="comunaResidencia" value={formData.comunaResidencia} onChange={handleChange} placeholder="Ej: San Fernando" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Código Comuna</label><input type="text" name="codigoComunaResidencia" value={formData.codigoComunaResidencia} onChange={handleChange} placeholder="6301" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Email de Contacto</label><input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="ejemplo@correo.cl" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Celular</label><input type="text" name="celular" value={formData.celular} onChange={handleChange} placeholder="912345678" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><GraduationCap size={20}/></div>
              <div><h4 className="font-black text-slate-800 text-lg">3. Estructura Escolar y Parámetros SIGE</h4></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Año Proceso</label><input disabled type="text" name="ano" value={formData.ano} className="w-full px-4 py-3 mt-1 bg-slate-100 border border-slate-200 rounded-xl font-black text-sm outline-none text-slate-500 cursor-not-allowed" /></div>
              <div className="md:col-span-2">
                <label className="text-[10px] font-black uppercase text-emerald-600 ml-1">Curso / Nivel Asignado</label>
                <select required name="cursoSeleccionado" value={formData.cursoSeleccionado} onChange={handleChange} className="w-full px-4 py-3 mt-1 bg-slate-50 border border-emerald-200 rounded-xl font-black text-sm outline-none cursor-pointer focus:ring-2 focus:ring-emerald-500 text-emerald-900">
                  <option value="">-- Selecciona un Curso Activo --</option>
                  {(cursosDisponibles || []).map((c, idx) => { const name = typeof c === 'string' ? c : c?.nombre || ''; return name ? <option key={idx} value={name}>{name}</option> : null; })}
                </select>
              </div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Fecha Incorporación</label><input required type="text" name="fechaIncorporacionCurso" value={formData.fechaIncorporacionCurso} onChange={handleChange} placeholder="DD-MM-AAAA" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-emerald-500" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">RBD Colegio</label><input type="text" name="rbd" value={formData.rbd} onChange={handleChange} placeholder="40115" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Cód. Enseñanza</label><input type="text" name="codTipoEnsenanza" value={formData.codTipoEnsenanza} onChange={handleChange} placeholder="363" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Cód. Grado</label><input type="text" name="codGrado" value={formData.codGrado} onChange={handleChange} placeholder="1" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none" /></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Asistencia Base (%)</label><input type="text" name="asistencia" value={formData.asistencia} onChange={handleChange} placeholder="100" className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none" /></div>
            </div>
          </div>

          <div className="flex justify-end gap-4 items-center">
            {success && <p className="flex items-center gap-2 text-emerald-600 font-black text-sm bg-emerald-50 px-4 py-3 rounded-xl border border-emerald-100 animate-in fade-in"><CheckCircle2 size={16}/> Matriculado con éxito.</p>}
            <button type="submit" disabled={saving} className="bg-slate-900 text-white px-8 py-4 rounded-xl font-black text-sm flex items-center gap-2 hover:bg-black transition-all cursor-pointer shadow-xl disabled:opacity-50 shrink-0">
              {saving ? <Loader2 className="animate-spin" size={18}/> : <Save size={18} />} GUARDAR MATRÍCULA Y ALUMNO
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default SchoolMatricula;