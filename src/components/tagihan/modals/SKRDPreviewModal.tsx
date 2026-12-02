"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { X, Download, FileText, ZoomIn, ZoomOut, Maximize2, Loader2 } from 'lucide-react';
import { Invoice } from '@/types/invoice';
import SuratSKRD from '@/components/SuratSKRD';
import SuratSKRDPerda from '@/components/SuratSKRDPerda';
import toast from 'react-hot-toast';

interface SKRDPreviewModalProps {
  readonly isOpen: boolean;
  readonly invoice: Invoice | null;
  readonly onClose: () => void;
}

export const SKRDPreviewModal: React.FC<SKRDPreviewModalProps> = ({
  isOpen,
  invoice,
  onClose,
}) => {
  const skrdRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [formatType, setFormatType] = useState<'perda' | 'standar'>('perda');
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [isAutoFit, setIsAutoFit] = useState<boolean>(true);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // Hitung auto-fit scale sesuai lebar layar (Mobile & iPad)
  const calculateFitScale = useCallback(() => {
    if (!containerRef.current) return 1;
    const containerWidth = containerRef.current.clientWidth;
    // 210mm di browser standar adalah ~794px
    const a4WidthPx = 800;
    const padding = 24;
    const availableWidth = Math.max(280, containerWidth - padding);
    
    if (availableWidth < a4WidthPx) {
      return Number(Math.max(0.35, Math.min(1, availableWidth / a4WidthPx)).toFixed(2));
    }
    return 1;
  }, []);

  // Update scale saat modal terbuka atau ukuran layar berubah
  useEffect(() => {
    if (!isOpen) return;

    const handleResize = () => {
      if (isAutoFit) {
        setZoomScale(calculateFitScale());
      }
    };

    // Initial scale calculation with small delay to allow container mount
    const timer = setTimeout(handleResize, 60);
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen, isAutoFit, calculateFitScale]);

  if (!isOpen || !invoice) return null;

  const handleToggleFit = () => {
    if (isAutoFit) {
      setIsAutoFit(false);
      setZoomScale(1); // switch ke ukuran asli 100%
    } else {
      setIsAutoFit(true);
      setZoomScale(calculateFitScale());
    }
  };

  const handleZoomIn = () => {
    setIsAutoFit(false);
    setZoomScale(prev => Math.min(1.5, Number((prev + 0.1).toFixed(2))));
  };

  const handleZoomOut = () => {
    setIsAutoFit(false);
    setZoomScale(prev => Math.max(0.35, Number((prev - 0.1).toFixed(2))));
  };

  const handleDownloadPdf = async () => {
    if (!skrdRef.current || !invoice || isDownloading) return;
    
    try {
      setIsDownloading(true);
      // dynamically import html2pdf to avoid SSR issues
      const html2pdf = (await import('html2pdf.js')).default;
      
      const element = skrdRef.current;
      const cleanNumber = (invoice.invoice_number || 'INV').replace(/[\/\\:]/g, '_');
      const opt = {
        margin: 0,
        filename: `SKRD_${cleanNumber}_${formatType}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
      };

      await html2pdf().set(opt).from(element).save();
      toast.success('Dokumen PDF e-SKRD berhasil diunduh');
    } catch (err) {
      console.error('Error downloading SKRD PDF:', err);
      toast.error('Gagal mengunduh dokumen PDF e-SKRD');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black/60 backdrop-blur-2xs flex flex-col justify-center items-center z-50 p-1.5 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white shadow-2xl w-full max-w-5xl max-h-[96vh] flex flex-col overflow-hidden border border-slate-300 animate-in fade-in zoom-in-95 duration-150">
        
        {/* HEADER MODAL - RESPONSIVE MOBILE & IPAD */}
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center p-3 border-b border-gray-200 bg-gray-50 flex-shrink-0 gap-2.5">
          {/* Baris 1: Judul & Tombol Tutup (Mobile) */}
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-[#3c8dbc] text-white shadow-xs">
                <FileText className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-gray-800 leading-tight">
                  Preview Dokumen e-SKRD
                </h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] font-mono text-[#3c8dbc] font-bold">
                    {invoice.invoice_number}
                  </span>
                  <span className="text-[10px] text-gray-500 hidden sm:inline">&bull; Ukuran Asli A4 (210×297 mm)</span>
                </div>
              </div>
            </div>

            <button 
              type="button"
              onClick={onClose}
              className="sm:hidden p-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold rounded cursor-pointer"
              title="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Baris 2: Format Selector, Zoom Controls & Download Buttons */}
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
            
            {/* Format Selector Pills */}
            <div className="flex items-center bg-gray-200 p-0.5 rounded text-[11px] sm:text-xs">
              <button
                type="button"
                onClick={() => setFormatType('perda')}
                className={`px-2.5 py-1 font-semibold rounded transition-colors cursor-pointer ${
                  formatType === 'perda'
                    ? 'bg-[#3c8dbc] text-white shadow-xs'
                    : 'text-gray-700 hover:text-gray-900'
                }`}
              >
                Format Perda
              </button>
              <button
                type="button"
                onClick={() => setFormatType('standar')}
                className={`px-2.5 py-1 font-semibold rounded transition-colors cursor-pointer ${
                  formatType === 'standar'
                    ? 'bg-[#3c8dbc] text-white shadow-xs'
                    : 'text-gray-700 hover:text-gray-900'
                }`}
              >
                Format Standar
              </button>
            </div>

            {/* Zoom / Auto-Fit Controls for Mobile & iPad */}
            <div className="flex items-center bg-white border border-slate-300 rounded px-1 py-0.5 text-xs text-slate-700 gap-1 shadow-2xs">
              <button
                type="button"
                onClick={handleZoomOut}
                className="w-5 h-5 flex items-center justify-center hover:bg-slate-100 rounded text-slate-600 font-bold"
                title="Perkecil Tampilan"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleToggleFit}
                className="px-1.5 py-0.5 hover:bg-slate-100 rounded text-[10px] sm:text-[11px] font-mono font-semibold flex items-center gap-1 text-[#3c8dbc]"
                title="Beralih Pas Layar / 100%"
              >
                <Maximize2 className="w-3 h-3" />
                <span>{Math.round(zoomScale * 100)}%</span>
                <span className="text-[9px] text-slate-400">({isAutoFit ? 'Fit' : 'Asli'})</span>
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                className="w-5 h-5 flex items-center justify-center hover:bg-slate-100 rounded text-slate-600 font-bold"
                title="Perbesar Tampilan"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Action Buttons: Unduh PDF & Tutup Desktop */}
            <div className="flex items-center gap-1.5">
              <button 
                type="button"
                disabled={isDownloading}
                onClick={handleDownloadPdf}
                className="bg-[#3c8dbc] hover:bg-[#367fa9] disabled:opacity-60 text-white px-3 py-1.5 text-xs font-bold flex items-center cursor-pointer transition-colors shadow-xs"
              >
                {isDownloading ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                )}
                <span>Unduh PDF</span>
              </button>
              <button 
                type="button"
                onClick={onClose}
                className="hidden sm:flex bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1.5 text-xs font-bold items-center cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5 mr-1" /> Tutup
              </button>
            </div>
          </div>
        </div>

        {/* MODAL DOCUMENT BODY WITH RESPONSIVE VIEWPORT */}
        <div 
          ref={containerRef}
          className="p-2 sm:p-4 md:p-6 overflow-y-auto overflow-x-auto flex justify-center bg-slate-200 flex-1 min-h-[300px]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <div 
            style={{
              transform: `scale(${zoomScale})`,
              transformOrigin: 'top center',
              transition: 'transform 0.15s ease-out',
              // Kompensasi tinggi container saat skala mengecil agar tidak menyisakan ruang kosong besar di bawah
              marginBottom: zoomScale < 1 ? `-${Math.round((1 - zoomScale) * 1150)}px` : '20px',
            }}
            className="flex-shrink-0"
          >
            {formatType === 'perda' ? (
              <SuratSKRDPerda invoice={invoice} ref={skrdRef} />
            ) : (
              <SuratSKRD invoice={invoice} ref={skrdRef} />
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
