import React, { useState, useEffect } from 'react';
import SchoolLayout from './SchoolLayout';
import { Scan, LogIn, LogOut, User, Clock, AlertCircle, Camera, Keyboard, Loader2 } from 'lucide-react'; 
import { db, auth } from '../../firebase'; // 👈 Importamos auth
import { collection, addDoc, query, where, getDocs, orderBy, limit, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth'; // 👈 Para detectar al usuario
import { Scanner } from '@yudiel/react-qr-scanner'; 

const SchoolAsistencia = () => {
  const [rutInput, setRutInput] = useState('');
  const [lastScan, setLastScan] = useState(null);
  const [todayLogs, setTodayLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCameraMode, setIsCameraMode] = useState(false); 
  
  // 1. Estado para el ID dinámico
  const [schoolId, setSchoolId] = useState(null);

  // 2. Lógica para detectar el colegio del usuario logueado
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const id = userDoc.data().schoolId;
            setSchoolId(id);
            fetchLogs(id); // Cargamos los logs iniciales con el ID real
          }
        } catch (error) {
          console.error("Error identificando establecimiento:", error);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchLogs = async (id) => {
    const targetId = id || schoolId;
    if (!targetId) return;

    try {
      const q = query(
        collection(db, "access_logs"),
        where("schoolId", "==", targetId),
        orderBy("timestamp", "desc"),
        limit(10)
      );
      const snap = await getDocs(q);
      setTodayLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Error cargando historial:", error);
    }
  };

  const processAttendance = async (rutToProcess) => {
    if (!rutToProcess || loading || !schoolId) return; 
    setLoading(true);
    setLastScan(null);

    try {
      // Buscamos al alumno SOLO en el colegio actual
      const qStudent = query(
        collection(db, "students"), 
        where("rut", "==", rutToProcess), 
        where("schoolId", "==", schoolId)
      );
      const studentSnap = await getDocs(qStudent);

      if (studentSnap.empty) {
        setLastScan({ error: "RUT no registrado en este colegio." });
        setLoading(false);
        return;
      }

      const student = studentSnap.docs[0].data();
      const studentId = studentSnap.docs[0].id;

      // Buscamos el último movimiento para alternar entre ENTRADA/SALIDA
      const qLastLog = query(
        collection(db, "access_logs"), 
        where("studentId", "==", studentId), 
        orderBy("timestamp", "desc"), 
        limit(1)
      );
      const lastLogSnap = await getDocs(qLastLog);
      
      let type = "ENTRADA";
      if (!lastLogSnap.empty && lastLogSnap.docs[0].data().type === "ENTRADA") {
        type = "SALIDA";
      }

      const newLog = {
        studentId,
        studentName: student.nombre,
        curso: student.curso,
        studentPhotoUrl: student.photoUrl || "",
        type,
        schoolId: schoolId, // 👈 Se guarda con el ID dinámico
        timestamp: new Date(),
        hora: new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
      };

      await addDoc(collection(db, "access_logs"), newLog);
      setLastScan(newLog);
      fetchLogs(schoolId); 
    } catch (error) {
      console.error(error);
      setLastScan({ error: "Error de conexión con el servidor." });
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const rut = rutInput.trim();
    setRutInput('');
    await processAttendance(rut);
  };

  return (
    <SchoolLayout title="Control de Acceso (Portería)">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* LADO IZQUIERDO: Escáner */}
        <div className="space-y-8">
          <div className="bg-white p-12 rounded-[40px] border border-slate-200 shadow-xl text-center relative overflow-hidden">
            
            <button 
              onClick={() => setIsCameraMode(!isCameraMode)}
              className="absolute top-6 right-6 p-3 bg-slate-100 text-slate-500 rounded-2xl hover:bg-purple-100 hover:text-purple-600 transition-colors cursor-pointer"
              title={isCameraMode ? "Cambiar a Pistola/Teclado" : "Usar Cámara Web"}
            >
              {isCameraMode ? <Keyboard size={24} /> : <Camera size={24} />}
            </button>

            <div className="w-24 h-24 bg-purple-50 text-purple-600 rounded-[28px] flex items-center justify-center mx-auto mb-8">
              {isCameraMode ? <Camera size={48} className={loading ? "animate-pulse" : ""} /> : <Scan size={48} className={loading ? "animate-pulse" : ""} />}
            </div>
            
            <h3 className="text-3xl font-black text-slate-800 mb-2">
              {isCameraMode ? 'Escáner por Cámara' : 'Escanear QR'}
            </h3>
            <p className="text-slate-500 font-medium mb-10 text-sm">
              {isCameraMode ? 'Muestra la credencial frente a la cámara' : 'Pase el código por el lector o ingrese el RUT'}
            </p>

            {!schoolId ? (
              <div className="flex justify-center py-10"><Loader2 className="animate-spin text-purple-200" size={40}/></div>
            ) : isCameraMode ? (
              <div className="max-w-sm mx-auto overflow-hidden rounded-[30px] border-4 border-slate-100">
                <Scanner 
                  onScan={(result) => {
                    if (result && result.length > 0) {
                      processAttendance(result[0].rawValue);
                    }
                  }} 
                  options={{ delayBetweenScanAttempts: 2000 }} 
                />
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="relative max-w-sm mx-auto">
                <input 
                  autoFocus
                  type="text"
                  value={rutInput}
                  onChange={(e) => setRutInput(e.target.value)}
                  placeholder="RUT del alumno"
                  className="w-full pl-6 pr-6 py-6 bg-slate-50 border-4 border-slate-100 rounded-[30px] outline-none focus:border-purple-500 font-black text-xl text-center tracking-widest text-slate-800 transition-all uppercase"
                  disabled={loading}
                />
                <button type="submit" className="hidden">Escanear</button>
              </form>
            )}

          </div>

          {lastScan && (
            <div className={`p-8 rounded-[40px] border-4 animate-in zoom-in duration-300 ${lastScan.error ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100'}`}>
              {lastScan.error ? (
                <div className="flex items-center gap-4 text-red-600">
                  <AlertCircle size={40} />
                  <h4 className="font-black text-xl uppercase tracking-tight">{lastScan.error}</h4>
                </div>
              ) : (
                <div className="flex items-center gap-6">
                  <div className="w-24 h-24 bg-white rounded-2xl flex items-center justify-center text-slate-300 overflow-hidden shadow-sm shrink-0 border border-slate-200">
                    {lastScan.studentPhotoUrl ? <img src={lastScan.studentPhotoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={40} />}
                  </div>
                  <div className="flex-1">
                    <span className={`px-4 py-1 rounded-lg font-black text-[10px] uppercase tracking-widest mb-2 inline-block ${lastScan.type === 'ENTRADA' ? 'bg-emerald-200 text-emerald-900' : 'bg-orange-200 text-orange-900'}`}>
                      {lastScan.type} REGISTRADA
                    </span>
                    <h4 className="font-black text-2xl text-slate-900 leading-tight">{lastScan.studentName}</h4>
                    <p className="font-bold text-slate-500">{lastScan.curso}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-3xl text-emerald-600">{lastScan.hora}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* LADO DERECHO: Historial */}
        <div className="bg-white rounded-[40px] border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[600px]">
          <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h3 className="font-black text-slate-800 text-xl">Registros Recientes</h3>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {todayLogs.length === 0 ? (
              <div className="p-20 text-center text-slate-300 font-bold uppercase text-xs tracking-widest">Sin registros hoy</div>
            ) : todayLogs.map(log => (
              <div key={log.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${log.type === 'ENTRADA' ? 'bg-emerald-100 text-emerald-600' : 'bg-orange-100 text-orange-600'}`}>
                    {log.type === 'ENTRADA' ? <LogIn size={20} /> : <LogOut size={20} />}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">{log.studentName}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{log.curso}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-slate-800 flex items-center gap-1 justify-end"><Clock size={14} className="text-slate-400"/> {log.hora}</p>
                  <p className={`text-[10px] font-black uppercase tracking-widest ${log.type === 'ENTRADA' ? 'text-emerald-500' : 'text-orange-500'}`}>{log.type}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </SchoolLayout>
  );
};

export default SchoolAsistencia;