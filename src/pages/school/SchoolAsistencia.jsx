import React, { useState, useEffect } from 'react';
import { Scan, LogIn, LogOut, User, Clock, AlertCircle, Camera, Keyboard, Loader2, AlertTriangle, FileText, Download, X, Filter, CalendarDays } from 'lucide-react'; 
import { db, auth } from '../../firebase'; 
import { collection, addDoc, query, where, getDocs, orderBy, limit, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth'; 
import { Scanner } from '@yudiel/react-qr-scanner'; 
import toast from 'react-hot-toast'; // 👈 Importamos toast

const SchoolAsistencia = () => {
  const [rutInput, setRutInput] = useState('');
  const [lastScan, setLastScan] = useState(null);
  const [todayLogs, setTodayLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCameraMode, setIsCameraMode] = useState(false); 
  
  const [schoolId, setSchoolId] = useState(null);
  const [schoolConfig, setSchoolConfig] = useState(null); 

  const [scanMode, setScanMode] = useState('ENTRADA'); 
  const [motivoSalida, setMotivoSalida] = useState('');

  // 👈 NUEVOS ESTADOS PARA EL REPORTE AVANZADO
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [reportFilters, setReportFilters] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    curso: 'Todos',
    tipo: 'Todos'
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().schoolId) {
            const id = userDoc.data().schoolId;
            setSchoolId(id);
            fetchLogs(id); 
            
            const schoolDoc = await getDoc(doc(db, "schools", id));
            if (schoolDoc.exists()) {
              setSchoolConfig(schoolDoc.data());
            }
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
        limit(15)
      );
      const snap = await getDocs(q);
      setTodayLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Error cargando historial:", error);
    }
  };

  const processAttendance = async (rutToProcess) => {
    if (!rutToProcess || loading || !schoolId) return; 
    
    if (scanMode === 'SALIDA_ESPECIAL' && !motivoSalida.trim()) {
      setLastScan({ error: "Falta el motivo de la salida anticipada." });
      return;
    }

    setLoading(true);
    setLastScan(null);

    try {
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

      const currentHoraStr = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false });
      let estadoAsistencia = "A TIEMPO";

      if (scanMode === 'ENTRADA') {
        const jornadaStudent = student.jornada || 'manana';
        const horaTope = schoolConfig?.jornadas?.[jornadaStudent]?.entrada;
        
        if (horaTope && currentHoraStr > horaTope) {
          estadoAsistencia = "ATRASO";
        }
      }

      const newLog = {
        studentId,
        rut: student.rut || rutToProcess, // 👈 Ahora guardamos el RUT para el Excel
        studentName: student.nombre,
        curso: student.curso,
        studentPhotoUrl: student.photoUrl || "",
        type: scanMode,
        estadoAsistencia: scanMode === 'ENTRADA' ? estadoAsistencia : (scanMode === 'SALIDA_ESPECIAL' ? 'ANTICIPADA' : 'NORMAL'),
        motivo: scanMode === 'SALIDA_ESPECIAL' ? motivoSalida.trim() : "",
        schoolId: schoolId, 
        timestamp: new Date(),
        hora: currentHoraStr
      };

      await addDoc(collection(db, "access_logs"), newLog);
      setLastScan(newLog);
      
      if (scanMode === 'SALIDA_ESPECIAL') setMotivoSalida(''); 
      
      fetchLogs(schoolId); 
      toast.success("Registro guardado exitosamente"); // 👈 Toasts en vez de alertas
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

  // 👈 NUEVA LÓGICA DE DESCARGA AVANZADA
  const handleGenerateAdvancedReport = async (e) => {
    e.preventDefault();
    if (!schoolId) return;
    setGeneratingReport(true);

    try {
      const start = new Date(reportFilters.startDate + 'T00:00:00');
      const end = new Date(reportFilters.endDate + 'T23:59:59');

      const q = query(
        collection(db, "access_logs"),
        where("schoolId", "==", schoolId),
        where("timestamp", ">=", start),
        where("timestamp", "<=", end),
        orderBy("timestamp", "desc")
      );
      
      const snap = await getDocs(q);
      let logs = snap.docs.map(doc => doc.data());

      // Filtros en memoria para Curso y Tipo
      if (reportFilters.curso !== 'Todos') {
        logs = logs.filter(log => log.curso === reportFilters.curso);
      }

      if (reportFilters.tipo !== 'Todos') {
        if (reportFilters.tipo === 'Atrasos') {
          logs = logs.filter(log => log.estadoAsistencia === 'ATRASO');
        } else if (reportFilters.tipo === 'Salidas Especiales') {
          logs = logs.filter(log => log.type === 'SALIDA_ESPECIAL');
        } else {
          logs = logs.filter(log => log.type === reportFilters.tipo); // ENTRADA o SALIDA normal
        }
      }

      if (logs.length === 0) {
        toast.error("No hay registros que coincidan con estos filtros.");
        setGeneratingReport(false);
        return;
      }

      let csvContent = "Fecha;Hora;RUT;Estudiante;Curso;Tipo Registro;Estado;Motivo/Observacion\n";

      logs.forEach(log => {
        let dateObj = log.timestamp?.toDate ? log.timestamp.toDate() : new Date();
        const fecha = dateObj.toLocaleDateString('es-CL');
        const hora = log.hora || dateObj.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
        const rut = log.rut || 'N/A';
        const motivo = log.motivo ? log.motivo.replace(/;/g, ',') : 'N/A'; 
        const tipoRegistro = log.type === 'SALIDA_ESPECIAL' ? 'Salida Anticipada' : log.type;

        csvContent += `${fecha};${hora};${rut};${log.studentName};${log.curso};${tipoRegistro};${log.estadoAsistencia};${motivo}\n`;
      });

      const blob = new Blob(["\ufeff", csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Reporte_Accesos_${reportFilters.startDate}_al_${reportFilters.endDate}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Reporte generado con éxito.");
      setIsReportModalOpen(false);
    } catch (error) {
      console.error("Error generando reporte:", error);
      toast.error("Hubo un error al generar el documento.");
    } finally {
      setGeneratingReport(false);
    }
  };

  const cursosDisponibles = schoolConfig?.cursosList || [];

  return (
    <>
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm">
            <h4 className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest ml-1">Selector de Acción</h4>
            <div className="grid grid-cols-3 gap-3">
              <button 
                onClick={() => setScanMode('ENTRADA')} 
                className={`flex flex-col items-center justify-center py-4 rounded-2xl border-2 transition-all cursor-pointer outline-none ${scanMode === 'ENTRADA' ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm' : 'border-slate-100 bg-white text-slate-400 hover:bg-slate-50'}`}
              >
                <LogIn size={24} className="mb-1" />
                <span className="font-black text-xs">ENTRADA</span>
              </button>
              <button 
                onClick={() => setScanMode('SALIDA')} 
                className={`flex flex-col items-center justify-center py-4 rounded-2xl border-2 transition-all cursor-pointer outline-none ${scanMode === 'SALIDA' ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-sm' : 'border-slate-100 bg-white text-slate-400 hover:bg-slate-50'}`}
              >
                <LogOut size={24} className="mb-1" />
                <span className="font-black text-xs">SALIDA</span>
              </button>
              <button 
                onClick={() => setScanMode('SALIDA_ESPECIAL')} 
                className={`flex flex-col items-center justify-center py-4 rounded-2xl border-2 transition-all cursor-pointer outline-none ${scanMode === 'SALIDA_ESPECIAL' ? 'border-purple-500 bg-purple-50 text-purple-700 shadow-sm' : 'border-slate-100 bg-white text-slate-400 hover:bg-slate-50'}`}
              >
                <AlertTriangle size={24} className="mb-1" />
                <span className="font-black text-[10px] text-center px-1">SALIDA ESPECIAL</span>
              </button>
            </div>

            {scanMode === 'SALIDA_ESPECIAL' && (
              <div className="mt-4 p-4 bg-purple-50 rounded-2xl border border-purple-100 animate-in slide-in-from-top-2">
                <label className="text-[10px] font-black uppercase text-purple-600 ml-1">Motivo / Autorización</label>
                <input 
                  type="text" 
                  autoFocus
                  list="motivos-salida"
                  value={motivoSalida} 
                  onChange={(e) => setMotivoSalida(e.target.value)} 
                  placeholder="Ej: Retirado por apoderado (Mamá)..." 
                  className="w-full mt-1 px-4 py-3 bg-white border border-purple-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 font-bold text-sm text-purple-900" 
                />
                <datalist id="motivos-salida">
                  <option value="Retirado por apoderado" />
                  <option value="Cita médica" />
                  <option value="Malestar de salud" />
                  <option value="Autorización de dirección" />
                </datalist>
              </div>
            )}
          </div>

          <div className="bg-white p-8 md:p-12 rounded-[40px] border border-slate-200 shadow-xl text-center relative overflow-hidden">
            <button 
              onClick={() => setIsCameraMode(!isCameraMode)}
              className="absolute top-6 right-6 p-3 bg-slate-100 text-slate-500 rounded-2xl hover:bg-purple-100 hover:text-purple-600 transition-colors cursor-pointer"
              title={isCameraMode ? "Cambiar a Pistola/Teclado" : "Usar Cámara Web"}
            >
              {isCameraMode ? <Keyboard size={24} /> : <Camera size={24} />}
            </button>

            <div className={`w-24 h-24 rounded-[28px] flex items-center justify-center mx-auto mb-8 transition-colors ${
              scanMode === 'ENTRADA' ? 'bg-emerald-50 text-emerald-600' : 
              scanMode === 'SALIDA' ? 'bg-orange-50 text-orange-600' : 'bg-purple-50 text-purple-600'
            }`}>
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
            <div className={`p-8 rounded-[40px] border-4 animate-in zoom-in duration-300 ${
              lastScan.error ? 'bg-red-50 border-red-100' : 
              lastScan.estadoAsistencia === 'ATRASO' ? 'bg-rose-50 border-rose-200' :
              lastScan.type === 'SALIDA_ESPECIAL' ? 'bg-purple-50 border-purple-200' :
              lastScan.type === 'ENTRADA' ? 'bg-emerald-50 border-emerald-100' : 'bg-orange-50 border-orange-100'
            }`}>
              {lastScan.error ? (
                <div className="flex items-center gap-4 text-red-600">
                  <AlertCircle size={40} />
                  <h4 className="font-black text-xl uppercase tracking-tight">{lastScan.error}</h4>
                </div>
              ) : (
                <div className="flex items-center gap-6 flex-wrap md:flex-nowrap">
                  <div className="w-24 h-24 bg-white rounded-2xl flex items-center justify-center text-slate-300 overflow-hidden shadow-sm shrink-0 border border-slate-200">
                    {lastScan.studentPhotoUrl ? <img src={lastScan.studentPhotoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={40} />}
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={`px-3 py-1 rounded-lg font-black text-[10px] uppercase tracking-widest ${
                        lastScan.type === 'ENTRADA' ? 'bg-emerald-200 text-emerald-900' : 
                        lastScan.type === 'SALIDA_ESPECIAL' ? 'bg-purple-200 text-purple-900' : 'bg-orange-200 text-orange-900'
                      }`}>
                        {lastScan.type.replace('_', ' ')}
                      </span>
                      
                      {lastScan.estadoAsistencia === 'ATRASO' && (
                        <span className="px-3 py-1 rounded-lg font-black text-[10px] uppercase tracking-widest bg-rose-600 text-white animate-pulse shadow-sm">
                          ⚠️ ATRASO
                        </span>
                      )}
                    </div>
                    
                    <h4 className="font-black text-2xl text-slate-900 leading-tight truncate">{lastScan.studentName}</h4>
                    <p className="font-bold text-slate-500">{lastScan.curso}</p>
                    
                    {lastScan.motivo && (
                      <p className="text-xs font-bold text-purple-700 bg-white p-2 rounded-lg border border-purple-100 mt-2 flex items-center gap-1">
                        <FileText size={12}/> {lastScan.motivo}
                      </p>
                    )}
                  </div>
                  <div className="text-right w-full md:w-auto">
                    <p className={`font-black text-4xl ${lastScan.estadoAsistencia === 'ATRASO' ? 'text-rose-600' : lastScan.type === 'ENTRADA' ? 'text-emerald-600' : lastScan.type === 'SALIDA_ESPECIAL' ? 'text-purple-600' : 'text-orange-600'}`}>
                      {lastScan.hora}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-[40px] border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[700px]">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0 flex-wrap gap-4">
            <h3 className="font-black text-slate-800 text-xl pl-2">Registros Recientes</h3>
            
            {/* 👈 NUEVO: El botón ahora abre el modal en vez de descargar de inmediato */}
            <button 
              onClick={() => setIsReportModalOpen(true)} 
              className="bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 hover:bg-black transition-colors cursor-pointer shadow-md"
            >
              <Filter size={16} /> FILTROS Y REPORTES
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {todayLogs.length === 0 ? (
              <div className="p-20 text-center text-slate-300 font-bold uppercase text-xs tracking-widest">Sin registros recientes</div>
            ) : todayLogs.map(log => (
              <div key={log.id} className={`p-6 flex items-center justify-between hover:bg-slate-50 transition-colors ${log.estadoAsistencia === 'ATRASO' ? 'bg-rose-50/30' : ''}`}>
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${
                    log.type === 'ENTRADA' ? 'bg-emerald-100 text-emerald-600' : 
                    log.type === 'SALIDA_ESPECIAL' ? 'bg-purple-100 text-purple-600' : 'bg-orange-100 text-orange-600'
                  }`}>
                    {log.type === 'ENTRADA' ? <LogIn size={20} /> : log.type === 'SALIDA_ESPECIAL' ? <AlertTriangle size={20} /> : <LogOut size={20} />}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 flex items-center gap-2">
                      {log.studentName}
                      {log.estadoAsistencia === 'ATRASO' && <span className="bg-rose-100 text-rose-700 text-[9px] px-1.5 py-0.5 rounded font-black uppercase">Atraso</span>}
                    </p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      {log.curso} {log.motivo && <span className="text-purple-500 lowercase normal-case truncate max-w-[150px] inline-block">• {log.motivo}</span>}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={`font-black flex items-center gap-1 justify-end ${log.estadoAsistencia === 'ATRASO' ? 'text-rose-600' : 'text-slate-800'}`}>
                    <Clock size={14} className={log.estadoAsistencia === 'ATRASO' ? 'text-rose-400' : 'text-slate-400'}/> {log.hora}
                  </p>
                  <p className={`text-[9px] font-black uppercase tracking-widest ${
                    log.type === 'ENTRADA' ? 'text-emerald-500' : 
                    log.type === 'SALIDA_ESPECIAL' ? 'text-purple-500' : 'text-orange-500'
                  }`}>{log.type.replace('_', ' ')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 👈 NUEVO: Modal de Filtros para Reportes */}
      {isReportModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-black text-2xl text-slate-800">Generar Reporte</h3>
                <p className="text-sm font-medium text-slate-500">Descarga los accesos en Excel (CSV).</p>
              </div>
              <button onClick={() => setIsReportModalOpen(false)} className="text-slate-400 hover:text-red-500"><X size={24}/></button>
            </div>

            <form onSubmit={handleGenerateAdvancedReport} className="space-y-4">
              <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Fecha Desde</label>
                  <input type="date" required value={reportFilters.startDate} onChange={(e) => setReportFilters({...reportFilters, startDate: e.target.value})} className="w-full px-4 py-2 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500 text-slate-700" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Fecha Hasta</label>
                  <input type="date" required value={reportFilters.endDate} onChange={(e) => setReportFilters({...reportFilters, endDate: e.target.value})} className="w-full px-4 py-2 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500 text-slate-700" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Filtrar por Curso</label>
                <select value={reportFilters.curso} onChange={(e) => setReportFilters({...reportFilters, curso: e.target.value})} className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer text-slate-700">
                  <option value="Todos">Todos los Cursos</option>
                  {cursosDisponibles.map(c => {
                    const cName = typeof c === 'string' ? c : c?.nombre;
                    return cName ? <option key={cName} value={cName}>{cName}</option> : null;
                  })}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Tipo de Evento</label>
                <select value={reportFilters.tipo} onChange={(e) => setReportFilters({...reportFilters, tipo: e.target.value})} className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer text-slate-700">
                  <option value="Todos">Todos los Registros</option>
                  <option value="ENTRADA">Solo Entradas Normales</option>
                  <option value="Atrasos">Solo Atrasos (Llegadas Tarde)</option>
                  <option value="SALIDA">Solo Salidas Regulares</option>
                  <option value="Salidas Especiales">Solo Salidas Anticipadas</option>
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-slate-100 mt-6">
                <button type="button" onClick={() => setIsReportModalOpen(false)} className="px-6 py-3 text-sm font-bold text-slate-400 hover:bg-slate-100 rounded-xl">Cancelar</button>
                <button type="submit" disabled={generatingReport} className="bg-slate-900 text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-wide flex items-center gap-2 shadow-lg hover:bg-black transition-colors disabled:opacity-50">
                  {generatingReport ? <Loader2 size={16} className="animate-spin"/> : <Download size={16}/>} DESCARGAR EXCEL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </>
  );
};

export default SchoolAsistencia;