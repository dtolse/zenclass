import React from 'react';
import { X, Printer, User, Building, FileText, CreditCard, Users } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

const CredencialModal = ({ isOpen, onClose, students, schoolData }) => {
  const [printMode, setPrintMode] = React.useState('pvc');

  if (!isOpen || !students || students.length === 0) return null;

  const handlePrint = (mode) => {
    setPrintMode(mode);
    // 👈 AUMENTAMOS EL DELAY A 500ms para asegurar que todos los QR se rendericen
    setTimeout(() => {
      window.print();
    }, 500); 
  };

  const previewStudent = students[0];
  const previewQrData = previewStudent.rut || "Sin RUT";

  const logo = schoolData?.logoUrl || null;
  const bgImage = schoolData?.bgUrl || "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=800&auto=format&fit=crop"; 
  const schoolName = schoolData?.schoolName || schoolData?.name || "Nombre de tu Colegio";
  const disclaimer = schoolData?.disclaimer || "Esta credencial es de uso personal e intransferible. Obligatoria para el ingreso y permanencia en el establecimiento.";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-sm overflow-y-auto modal-overlay">
      
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          
          @page { 
            ${printMode === 'pvc' 
              ? 'size: 86mm 54mm; margin: 0;' 
              : 'size: A4 portrait; margin: 10mm;'}
          }
          
          body * { visibility: hidden; }
          #zona-impresion, #zona-impresion * { visibility: visible; }
          
          .modal-overlay {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            background: transparent !important;
          }

          #zona-impresion {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            display: flex !important;
            flex-direction: row !important;
            flex-wrap: wrap !important;
            gap: ${printMode === 'pvc' ? '0' : '5mm'} !important;
            justify-content: flex-start !important;
          }

          .no-imprimir { display: none !important; }

          .salto-pagina {
            width: 86mm !important;
            height: 54mm !important;
            margin: 0 !important;
            box-sizing: border-box !important;
            border: ${printMode === 'a4' ? '1px dashed #ccc' : 'none'} !important;
            border-radius: ${printMode === 'pvc' ? '0' : '4mm'} !important;
            position: relative !important;
            overflow: hidden !important;
            ${printMode === 'pvc' 
              ? 'page-break-after: always !important; break-after: page !important;' 
              : 'page-break-inside: avoid !important; break-after: auto !important;'}
          }
        }
      `}} />

      {/* === PANTALLA: MODAL DE PREVISUALIZACIÓN (NO SE IMPRIME) === */}
      <div className="bg-white p-8 rounded-[32px] shadow-2xl max-w-4xl w-full my-auto no-imprimir animate-in zoom-in-95 duration-300">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-2xl font-black text-slate-800">Previsualización de Credencial</h3>
            {students.length > 1 && (
              <p className="text-purple-600 font-bold text-sm flex items-center gap-1 mt-1">
                <Users size={16} /> Mostrando 1 de {students.length} credenciales seleccionadas
              </p>
            )}
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"><X size={24} /></button>
        </div>

        <div className="flex flex-col md:flex-row gap-8 justify-center items-center p-6 bg-slate-50 rounded-3xl border border-slate-100">
          {/* FRENTE PANTALLA (PREVIEW) */}
          <div className="relative overflow-hidden flex flex-col bg-white rounded-xl shadow-xl border border-slate-200" style={{ width: '86mm', height: '54mm', boxSizing: 'border-box' }}>
            <div className="w-full py-[3mm] px-[4mm] flex items-center gap-[2mm] border-b border-slate-100">
              {logo ? <img src={logo} alt="Logo" className="h-[6mm] w-auto object-contain" /> : <Building size={16} className="text-slate-400" />}
              <span className="text-[8px] font-black uppercase tracking-widest text-slate-800 truncate">{schoolName}</span>
            </div>
            <div className="flex w-full h-[calc(100%-10mm)] items-center gap-[3mm] p-[4mm] relative">
              <div className="w-[20mm] h-[26mm] bg-slate-50 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 shadow-sm">
                {previewStudent.photoUrl ? <img src={previewStudent.photoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={32} className="text-slate-300" />}
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest mb-[1mm]">Estudiante</p>
                <h4 className="text-[12px] font-black text-slate-900 leading-tight mb-[3mm] uppercase break-words">{previewStudent.nombre}</h4>
                <div className="space-y-[1.5mm]">
                  <div>
                    <p className="text-[6px] font-bold text-slate-400 uppercase tracking-wider">RUT</p>
                    <p className="text-[10px] font-black text-slate-700">{previewStudent.rut}</p>
                  </div>
                  <div>
                    <p className="text-[6px] font-bold text-slate-400 uppercase tracking-wider">Curso</p>
                    <p className="text-[10px] font-black text-slate-700">{previewStudent.curso}</p>
                  </div>
                </div>
              </div>
              <div className="shrink-0 flex flex-col items-center justify-center">
                <QRCodeCanvas value={previewQrData} size={60} level="H" />
              </div>
            </div>
          </div>

          {/* REVERSO PANTALLA (PREVIEW) */}
          <div className="relative overflow-hidden flex flex-col bg-slate-900 rounded-xl shadow-xl border border-slate-200" style={{ width: '86mm', height: '54mm', boxSizing: 'border-box' }}>
            <div className="absolute inset-0 bg-cover bg-center z-0" style={{ backgroundImage: `url(${bgImage})` }}></div>
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] z-10"></div>
            <div className="relative z-20 flex flex-col h-full w-full p-[5mm] text-center justify-center items-center">
              {logo && <img src={logo} alt="Logo" className="h-[12mm] w-auto object-contain mb-[4mm] opacity-90 drop-shadow-md" />}
              <h3 className="text-white text-[10px] font-black tracking-widest uppercase mb-[2mm]">{schoolName}</h3>
              <p className="text-white/90 text-[7px] leading-relaxed font-medium max-w-[90%]">{disclaimer}</p>
              <div className="mt-[4mm] border-t border-white/20 pt-[2mm] w-[80%]">
                <p className="text-white/60 text-[6px] uppercase tracking-widest">En caso de extravío, devolver a inspectoría.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-end gap-4 border-t border-slate-100 pt-6">
          <button onClick={() => handlePrint('a4')} className="bg-slate-100 text-slate-700 px-6 py-4 rounded-xl font-black text-sm flex items-center gap-2 hover:bg-slate-200 transition-all cursor-pointer border border-slate-200">
            <FileText size={20} /> {students.length > 1 ? `IMPRIMIR ${students.length} EN A4` : 'IMPRIMIR (A4)'}
          </button>
          <button onClick={() => handlePrint('pvc')} className="bg-purple-600 text-white px-8 py-4 rounded-xl font-black text-sm flex items-center gap-2 hover:bg-purple-700 transition-all shadow-lg shadow-purple-200 cursor-pointer">
            <CreditCard size={20} /> ENVIAR A IMPRESORA PVC
          </button>
        </div>
      </div>

      {/* === PAPEL: ZONA EXCLUSIVA DE IMPRESIÓN (VISIBLE SOLO EN EL PAPEL) === */}
      <div id="zona-impresion" className="hidden print:flex">
        {students.map((studentToPrint, index) => {
          const qrDataLoop = studentToPrint.rut || "Sin RUT";
          
          return (
            <React.Fragment key={studentToPrint.id || index}>
              {/* FRENTE IMPRESION */}
              <div className="salto-pagina relative overflow-hidden flex flex-col bg-white">
                <div className="w-full py-[3mm] px-[4mm] flex items-center gap-[2mm] border-b border-slate-100 bg-white">
                  {logo ? <img src={logo} alt="Logo" className="h-[6mm] w-auto object-contain" /> : <Building size={16} className="text-slate-400" />}
                  <span className="text-[8px] font-black uppercase tracking-widest text-slate-800 truncate">{schoolName}</span>
                </div>
                <div className="flex w-full h-[calc(100%-10mm)] items-center gap-[3mm] p-[4mm] relative bg-white">
                  <div className="w-[20mm] h-[26mm] bg-slate-50 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {studentToPrint.photoUrl ? <img src={studentToPrint.photoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={32} className="text-slate-300" />}
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest mb-[1mm]">Estudiante</p>
                    <h4 className="text-[12px] font-black text-slate-900 leading-tight mb-[3mm] uppercase break-words">{studentToPrint.nombre}</h4>
                    <div className="space-y-[1.5mm]">
                      <div>
                        <p className="text-[6px] font-bold text-slate-400 uppercase tracking-wider">RUT</p>
                        <p className="text-[10px] font-black text-slate-700">{studentToPrint.rut}</p>
                      </div>
                      <div>
                        <p className="text-[6px] font-bold text-slate-400 uppercase tracking-wider">Curso</p>
                        <p className="text-[10px] font-black text-slate-700">{studentToPrint.curso}</p>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col items-center justify-center">
                    {/* 👇 Ojo aquí, quitamos el width/height fijos y dejamos que el Canvas se dibuje nativo */}
                    <QRCodeCanvas value={qrDataLoop} size={60} level="H" includeMargin={false} />
                  </div>
                </div>
              </div>

              {/* REVERSO IMPRESION */}
              <div className="salto-pagina relative overflow-hidden flex flex-col bg-slate-900">
                <div className="absolute inset-0 bg-cover bg-center z-0" style={{ backgroundImage: `url(${bgImage})` }}></div>
                <div className="absolute inset-0 bg-slate-900/60 z-10"></div>
                <div className="relative z-20 flex flex-col h-full w-full p-[5mm] text-center justify-center items-center">
                  {logo && <img src={logo} alt="Logo" className="h-[12mm] w-auto object-contain mb-[4mm] opacity-90" />}
                  <h3 className="text-white text-[10px] font-black tracking-widest uppercase mb-[2mm]">{schoolName}</h3>
                  <p className="text-white/90 text-[7px] leading-relaxed font-medium max-w-[90%]">{disclaimer}</p>
                  <div className="mt-[4mm] border-t border-white/20 pt-[2mm] w-[80%]">
                    <p className="text-white/60 text-[6px] uppercase tracking-widest">En caso de extravío, devolver a inspectoría.</p>
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default CredencialModal;