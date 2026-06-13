import React, { useState, useEffect, useRef } from 'react';
import SchoolLayout from './SchoolLayout';
import { Settings, Image as ImageIcon, UploadCloud, Loader2, CheckCircle2, Save, Palette, CreditCard, Clock, Building2, Sun, Sunset, Moon } from 'lucide-react';
import { db, storage, auth } from '../../firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth';

const SchoolConfiguracion = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [schoolId, setSchoolId] = useState(null); // 👈 NUEVO: ID dinámico

  // Estructura actualizada para soportar múltiples jornadas
  const [schoolData, setSchoolData] = useState({
    schoolName: '',
    disclaimer: 'Esta credencial es de uso personal e intransferible. Obligatoria para el ingreso y permanencia en el establecimiento.',
    logoUrl: '',
    bgUrl: '',
    jornadas: {
      manana: { activa: true, entrada: '08:00', salida: '13:00', nombre: 'Jornada Mañana' },
      tarde: { activa: false, entrada: '14:00', salida: '19:00', nombre: 'Jornada Tarde' },
      noche: { activa: false, entrada: '19:00', salida: '23:00', nombre: 'Jornada Noche (Vespertina)' }
    }
  });

  const logoInputRef = useRef(null);
  const bgInputRef = useRef(null);

  // 👇 NUEVO: Detectar el colegio del usuario autenticado, igual que en SchoolUsuarios
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const idEncontrado = userDoc.data().schoolId;
            setSchoolId(idEncontrado);
            fetchConfig(idEncontrado);
          } else {
            setLoading(false);
          }
        } catch (error) {
          console.error('Error al obtener perfil de usuario:', error);
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchConfig = async (id) => {
    setLoading(true);
    try {
      const docSnap = await getDoc(doc(db, 'schools', id));
      if (docSnap.exists()) {
        const data = docSnap.data();
        setSchoolData(prev => ({
          ...prev,
          ...data,
          jornadas: data.jornadas || prev.jornadas
        }));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e, type) => {
    if (!schoolId) return alert('Error: No se detectó el establecimiento.');
    const file = e.target.files[0];
    if (!file) return;

    setSaving(true);
    setSuccess(false);
    try {
      const storageRef = ref(storage, `schools/${schoolId}_${type}`); // 👈 Usa ID dinámico
      await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(storageRef);

      const newData = { ...schoolData, [type === 'logo' ? 'logoUrl' : 'bgUrl']: downloadUrl };
      setSchoolData(newData);

      await setDoc(doc(db, 'schools', schoolId), { // 👈 Usa ID dinámico
        [type === 'logo' ? 'logoUrl' : 'bgUrl']: downloadUrl,
        updatedAt: serverTimestamp()
      }, { merge: true });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error(error);
      alert('Error al subir la imagen');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveData = async () => {
    if (!schoolId) return alert('Error: No se detectó el establecimiento.');
    setSaving(true);
    setSuccess(false);
    try {
      await setDoc(doc(db, 'schools', schoolId), { // 👈 Usa ID dinámico
        schoolName: schoolData.schoolName,
        disclaimer: schoolData.disclaimer,
        jornadas: schoolData.jornadas,
        updatedAt: serverTimestamp()
      }, { merge: true });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error(error);
      alert('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const updateJornada = (jornadaKey, field, value) => {
    setSchoolData(prev => ({
      ...prev,
      jornadas: {
        ...prev.jornadas,
        [jornadaKey]: {
          ...prev.jornadas[jornadaKey],
          [field]: value
        }
      }
    }));
  };

  return (
    <SchoolLayout title="Configuración del Establecimiento">
      <div className="max-w-4xl mx-auto space-y-8 pb-12">

        {loading ? (
          <div className="p-12 text-center text-slate-400"><Loader2 className="animate-spin mx-auto" size={32}/></div>
        ) : (
          <div className="space-y-6">

            {/* BLOQUE 1: IDENTIDAD DEL COLEGIO */}
            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Building2 size={24}/></div>
                <div>
                  <h4 className="font-black text-slate-800 text-xl">Identidad Institucional</h4>
                  <p className="text-sm font-medium text-slate-500">Datos principales y logo oficial del colegio.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div className="flex flex-col items-center text-center">
                  <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-200 mb-4 flex items-center justify-center bg-slate-50 overflow-hidden relative group">
                    {schoolData.logoUrl ? <img src={schoolData.logoUrl} alt="Logo" className="w-full h-full object-contain p-2" /> : <ImageIcon size={40} className="text-slate-300" />}
                    <div onClick={() => logoInputRef.current.click()} className="absolute inset-0 bg-slate-900/50 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <UploadCloud size={24} className="mb-1"/><span className="text-xs font-bold">Cambiar</span>
                    </div>
                  </div>
                  <input type="file" accept="image/*" className="hidden" ref={logoInputRef} onChange={(e) => handleImageUpload(e, 'logo')} />
                  <button onClick={() => logoInputRef.current.click()} disabled={saving} className="bg-slate-100 text-slate-700 px-6 py-2 rounded-xl font-bold text-xs hover:bg-slate-200 transition-colors w-full cursor-pointer max-w-[200px]">Subir Logo Global</button>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Nombre Oficial del Colegio</label>
                  <input type="text" value={schoolData.schoolName} onChange={(e) => setSchoolData({...schoolData, schoolName: e.target.value})} placeholder="Ej: Centro Educacional Paulo Freire" className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800" />
                </div>
              </div>
            </div>

            {/* BLOQUE 2: DISEÑO DE CREDENCIAL */}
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
                  <div className="w-full h-32 rounded-2xl border-2 border-dashed border-slate-200 mb-4 flex items-center justify-center bg-slate-50 overflow-hidden relative group">
                    {schoolData.bgUrl ? <img src={schoolData.bgUrl} alt="Fondo" className="w-full h-full object-cover" /> : <ImageIcon size={40} className="text-slate-300" />}
                    <div onClick={() => bgInputRef.current.click()} className="absolute inset-0 bg-slate-900/50 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <UploadCloud size={24} className="mb-1"/><span className="text-xs font-bold">Cambiar</span>
                    </div>
                  </div>
                  <input type="file" accept="image/*" className="hidden" ref={bgInputRef} onChange={(e) => handleImageUpload(e, 'bg')} />
                  <button onClick={() => bgInputRef.current.click()} disabled={saving} className="bg-slate-100 text-slate-700 px-6 py-2 rounded-xl font-bold text-xs hover:bg-slate-200 transition-colors w-full cursor-pointer max-w-[200px]">Fondo del Reverso</button>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Texto Legal (Reverso de la Tarjeta)</label>
                  <textarea value={schoolData.disclaimer} onChange={(e) => setSchoolData({...schoolData, disclaimer: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 font-medium text-slate-600 text-sm h-[128px] resize-none"></textarea>
                </div>
              </div>
            </div>

            {/* BLOQUE 3: HORARIOS DE ACCESO */}
            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><Clock size={24}/></div>
                <div>
                  <h4 className="font-black text-slate-800 text-xl">Jornadas y Horarios de Acceso</h4>
                  <p className="text-sm font-medium text-slate-500">Activa las jornadas que usa el colegio y define sus horas para el control QR.</p>
                </div>
              </div>

              <div className="space-y-4">
                {/* JORNADA MAÑANA */}
                <div className={`p-5 rounded-2xl border-2 transition-all ${schoolData.jornadas.manana.activa ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-100 bg-slate-50 opacity-60'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${schoolData.jornadas.manana.activa ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-400'}`}><Sun size={20}/></div>
                      <h5 className="font-bold text-slate-800">Jornada Mañana</h5>
                    </div>
                    <div onClick={() => updateJornada('manana', 'activa', !schoolData.jornadas.manana.activa)} className={`w-12 h-6 rounded-full cursor-pointer transition-colors relative ${schoolData.jornadas.manana.activa ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                      <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${schoolData.jornadas.manana.activa ? 'left-7' : 'left-1'}`}></div>
                    </div>
                  </div>
                  {schoolData.jornadas.manana.activa && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Entrada</label>
                        <input type="time" value={schoolData.jornadas.manana.entrada} onChange={(e) => updateJornada('manana', 'entrada', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Salida</label>
                        <input type="time" value={schoolData.jornadas.manana.salida} onChange={(e) => updateJornada('manana', 'salida', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" />
                      </div>
                    </div>
                  )}
                </div>

                {/* JORNADA TARDE */}
                <div className={`p-5 rounded-2xl border-2 transition-all ${schoolData.jornadas.tarde.activa ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-100 bg-slate-50 opacity-60'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${schoolData.jornadas.tarde.activa ? 'bg-orange-100 text-orange-600' : 'bg-slate-200 text-slate-400'}`}><Sunset size={20}/></div>
                      <h5 className="font-bold text-slate-800">Jornada Tarde</h5>
                    </div>
                    <div onClick={() => updateJornada('tarde', 'activa', !schoolData.jornadas.tarde.activa)} className={`w-12 h-6 rounded-full cursor-pointer transition-colors relative ${schoolData.jornadas.tarde.activa ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                      <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${schoolData.jornadas.tarde.activa ? 'left-7' : 'left-1'}`}></div>
                    </div>
                  </div>
                  {schoolData.jornadas.tarde.activa && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Entrada</label>
                        <input type="time" value={schoolData.jornadas.tarde.entrada} onChange={(e) => updateJornada('tarde', 'entrada', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Salida</label>
                        <input type="time" value={schoolData.jornadas.tarde.salida} onChange={(e) => updateJornada('tarde', 'salida', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" />
                      </div>
                    </div>
                  )}
                </div>

                {/* JORNADA NOCHE */}
                <div className={`p-5 rounded-2xl border-2 transition-all ${schoolData.jornadas.noche.activa ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-100 bg-slate-50 opacity-60'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${schoolData.jornadas.noche.activa ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-400'}`}><Moon size={20}/></div>
                      <h5 className="font-bold text-slate-800">Jornada Noche (Vespertina)</h5>
                    </div>
                    <div onClick={() => updateJornada('noche', 'activa', !schoolData.jornadas.noche.activa)} className={`w-12 h-6 rounded-full cursor-pointer transition-colors relative ${schoolData.jornadas.noche.activa ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                      <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${schoolData.jornadas.noche.activa ? 'left-7' : 'left-1'}`}></div>
                    </div>
                  </div>
                  {schoolData.jornadas.noche.activa && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Entrada</label>
                        <input type="time" value={schoolData.jornadas.noche.entrada} onChange={(e) => updateJornada('noche', 'entrada', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hora Salida</label>
                        <input type="time" value={schoolData.jornadas.noche.salida} onChange={(e) => updateJornada('noche', 'salida', e.target.value)} className="w-full mt-1 px-4 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* BOTÓN MAESTRO DE GUARDADO */}
            <div className="flex justify-end pt-4">
              <button onClick={handleSaveData} disabled={saving || !schoolId} className="bg-slate-900 text-white px-8 py-4 rounded-xl font-black text-sm flex items-center gap-2 hover:bg-black transition-all cursor-pointer shadow-xl disabled:opacity-50">
                <Save size={20} /> GUARDAR CONFIGURACIÓN
              </button>
            </div>

          </div>
        )}

        {/* FEEDBACK FLOTANTE */}
        <div className="h-12 flex items-center justify-center mt-4">
          {saving && <p className="flex items-center gap-2 text-slate-500 font-bold text-sm"><Loader2 className="animate-spin" size={16}/> Guardando información...</p>}
          {success && <p className="flex items-center gap-2 text-emerald-600 font-black text-sm bg-emerald-50 px-4 py-2 rounded-lg"><CheckCircle2 size={16}/> ¡Configuración actualizada con éxito!</p>}
        </div>

      </div>
    </SchoolLayout>
  );
};

export default SchoolConfiguracion;
