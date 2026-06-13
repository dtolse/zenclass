import React, { useState } from 'react';
import { X, Printer, User, Building, CreditCard, FileText } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

const CredencialModal = ({ isOpen, onClose, student, schoolData }) => {
  // Estado para saber qué formato vamos a imprimir
  const [printMode, setPrintMode] = useState('pvc');

  if (!isOpen || !student) return null;

  // Función inteligente que ajusta el CSS antes de imprimir
  const handlePrint = (mode) => {
    setPrintMode(mode);
    // Le damos a React 100 milisegundos para cambiar el CSS antes de abrir la ventana
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const qrData = student.rut;
  const logo = schoolData?.logoUrl || null;
  const bgImage = schoolData?.bgUrl || "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=800&auto=format&fit=crop";
  const schoolName = schoolData?.schoolName || "Nombre de tu Colegio";
  const disclaimer = schoolData?.disclaimer || "Esta credencial es de uso personal e intransferible. Obligatoria para el ingreso y permanencia en el establecimiento.";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-sm overflow-y-auto print-modal-wrapper">

      {/* AQUÍ ESTÁ LA MAGIA DEL CSS DINÁMICO */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          /* 1. OBLIGAR AL NAVEGADOR A IMPRIMIR FONDOS Y COLORES */
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* 2. TAMAÑO DE HOJA DINÁMICO SEGÚN EL BOTÓN QUE TOCASTE */
          @page {
            ${printMode === 'pvc' 
              ? 'size: 86mm 54mm; margin: 0;' 
              : 'size: A4 portrait; margin: 20mm;'}
          }

          body > * { display: none !important; }

          body > .print-modal-wrapper,
          .print-modal-wrapper {
            display: flex !important;
            position: absolute !important;
            top: 0 !important; left: 0 !important;
            width: 100% !important; height: auto !important;
            background: white !important;
            align-items: flex-start !important;
            justify-content: flex-start !important;
            padding: 0 !important;
          }

          .credencial-wrapper {
            display: flex !important;
            /* Si es A4, ponemos frente y reverso uno al lado del otro. Si es PVC, uno en cada hoja */
            flex-direction: ${printMode === 'pvc' ? 'column' : 'row'} !important;
            gap: ${printMode === 'pvc' ? '0' : '10mm'} !important;
            align-items: flex-start !important;
            background: transparent !important;
            box-shadow: none !important;
            border: none !important;
            width: 100% !important;
          }

          .salto-pagina {
            display: block !important;
            width: 86mm !important;
            height: 54mm !important;
            /* Si es PVC quitamos bordes, si es A4 ponemos líneas de recorte */
            border-radius: ${printMode === 'pvc' ? '0' : '4mm'} !important;
            border: ${printMode === 'pvc' ? 'none' : '1px dashed #ccc'} !important;
            margin: 0 !important;
            /* El salto de página solo se hace si estamos imprimiendo en PVC */
            ${printMode === 'pvc' ? 'page-break-after: always !important; break-after: page !important;' : 'page-break-after: avoid !important; break-after: avoid !important;'}
          }
        }
      `}} />

      {/* CABECERA (Solo visible en pantalla) */}
      <div className="bg-white p-8 rounded-[32px] shadow-2xl max-w-4xl w-full my-auto print:hidden">
        <div className="flex justify-between items-center mb-8">
          <h3 className="text-2xl font-black text-slate-800">Previsualización de Credencial</h3>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-red-500 transition-colors"><X size={24} /></button>
        </div>

        {/* PREVISUALIZACIÓN EN PANTALLA */}
        <div className="flex flex-col md:flex-row gap-8 justify-center items-center">
          
          {/* LADO A: FRENTE */}
          <div className="relative overflow-hidden flex flex-col bg-white rounded-xl shadow-xl border border-slate-200" style={{ width: '86mm', height: '54mm', boxSizing: 'border-box' }}>
            <div className="w-full py-[3mm] px-[4mm] flex items-center gap-[2mm] border-b border-slate-100">
              {logo ? <img src={logo} alt="Logo" className="h-[6mm] w-auto object-contain" /> : <Building size={16} className="text-slate-400" />}
              <span className="text-[8px] font-black uppercase tracking-widest text-slate-800 truncate">{schoolName}</span>
            </div>
            <div className="flex w-full h-[calc(100%-10mm)] items-center gap-[3mm] p-[4mm] relative">
              <div className="w-[20mm] h-[26mm] bg-slate-50 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 shadow-sm">
                {student.photoUrl ? <img src={student.photoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={32} className="text-slate-300" />}
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest mb-[1mm]">Estudiante</p>
                <h4 className="text-[12px] font-black text-slate-900 leading-tight mb-[3mm] uppercase break-words">{student.nombre}</h4>
                <div className="space-y-[1.5mm]">
                  <div>
                    <p className="text-[6px] font-bold text-slate-400 uppercase tracking-wider">RUT</p>
                    <p className="text-[10px] font-black text-slate-700">{student.rut}</p>
                  </div>
                  <div>
                    <p className="text-[6px] font-bold text-slate-400 uppercase tracking-wider">Curso</p>
                    <p className="text-[10px] font-black text-slate-700">{student.curso}</p>
                  </div>
                </div>
              </div>
              <div className="shrink-0 flex flex-col items-center justify-center">
                <QRCodeCanvas value={qrData} size={60} level="H" />
              </div>
            </div>
          </div>

          {/* LADO B: REVERSO */}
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

        {/* BOTONES DE IMPRESIÓN */}
        <div className="mt-10 flex flex-wrap justify-end gap-4">
          <button
            onClick={() => handlePrint('a4')}
            className="bg-slate-100 text-slate-700 px-6 py-4 rounded-xl font-black text-sm flex items-center gap-2 hover:bg-slate-200 transition-all cursor-pointer border border-slate-200"
          >
            <FileText size={18} /> IMPRIMIR EN HOJA NORMAL
          </button>
          
          <button
            onClick={() => handlePrint('pvc')}
            className="bg-purple-600 text-white px-8 py-4 rounded-xl font-black text-sm flex items-center gap-2 hover:bg-purple-700 transition-all shadow-lg shadow-purple-200 cursor-pointer"
          >
            <CreditCard size={20} /> IMPRIMIR EN TARJETA PVC
          </button>
        </div>

      </div>

      {/* ZONA EXCLUSIVA DE IMPRESIÓN (La que captura el navegador al tocar los botones) */}
      <div className="credencial-wrapper hidden print:flex">

        {/* LADO A: FRENTE */}
        <div className="salto-pagina relative overflow-hidden flex flex-col bg-white" style={{ width: '86mm', height: '54mm', boxSizing: 'border-box' }}>
          <div className="w-full py-[3mm] px-[4mm] flex items-center gap-[2mm] border-b border-slate-100">
            {logo ? <img src={logo} alt="Logo" className="h-[6mm] w-auto object-contain" /> : <Building size={16} className="text-slate-400" />}
            <span className="text-[8px] font-black uppercase tracking-widest text-slate-800 truncate">{schoolName}</span>
          </div>
          <div className="flex w-full h-[calc(100%-10mm)] items-center gap-[3mm] p-[4mm] relative">
            <div className="w-[20mm] h-[26mm] bg-slate-50 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
              {student.photoUrl ? <img src={student.photoUrl} alt="foto" className="w-full h-full object-cover" /> : <User size={32} className="text-slate-300" />}
            </div>
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest mb-[1mm]">Estudiante</p>
              <h4 className="text-[12px] font-black text-slate-900 leading-tight mb-[3mm] uppercase break-words">{student.nombre}</h4>
              <div className="space-y-[1.5mm]">
                <div>
                  <p className="text-[6px] font-bold text-slate-400 uppercase tracking-wider">RUT</p>
                  <p className="text-[10px] font-black text-slate-700">{student.rut}</p>
                </div>
                <div>
                  <p className="text-[6px] font-bold text-slate-400 uppercase tracking-wider">Curso</p>
                  <p className="text-[10px] font-black text-slate-700">{student.curso}</p>
                </div>
              </div>
            </div>
            <div className="shrink-0 flex flex-col items-center justify-center">
              <QRCodeCanvas value={qrData} size={60} level="H" />
            </div>
          </div>
        </div>

        {/* LADO B: REVERSO */}
        <div className="salto-pagina relative overflow-hidden flex flex-col bg-slate-900" style={{ width: '86mm', height: '54mm', boxSizing: 'border-box' }}>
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

      </div>

    </div>
  );
};

export default CredencialModal;