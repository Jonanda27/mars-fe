"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { X, Download, FileCheck, Printer, Loader2, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { Invoice } from '@/types/invoice';
import { SuratSSRD } from '@/components/SuratSSRD';
import toast from 'react-hot-toast';

interface SSRDPreviewModalProps {
  readonly isOpen: boolean;
  readonly invoice: Invoice | null;
  readonly onClose: () => void;
}

export const SSRDPreviewModal: React.FC<SSRDPreviewModalProps> = ({
  isOpen,
  invoice,
  onClose,
}) => {
  const ssrdRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [isAutoFit, setIsAutoFit] = useState<boolean>(true);

  // Hitung auto-fit scale sesuai lebar layar (Mobile & iPad)
  const calculateFitScale = useCallback(() => {
    if (!containerRef.current) return 1;
    const containerWidth = containerRef.current.clientWidth;
    const a4WidthPx = 800;
    const padding = 24;
    const availableWidth = Math.max(280, containerWidth - padding);
    
    if (availableWidth < a4WidthPx) {
      return Number(Math.max(0.35, Math.min(1, availableWidth / a4WidthPx)).toFixed(2));
    }
    return 1;
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleResize = () => {
      if (isAutoFit) {
        setZoomScale(calculateFitScale());
      }
    };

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
      setZoomScale(1);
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
    if (!ssrdRef.current || !invoice || isDownloading) return;
    
    try {
      setIsDownloading(true);
      const html2canvas = (await import('html2canvas-pro')).default;
      const { jsPDF } = await import('jspdf');
      
      const element = ssrdRef.current;
      const cleanInvNum = (invoice.invoice_number || 'INV').replace(/[^a-zA-Z0-9_-]/g, '_');

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        scrollY: 0,
        scrollX: 0
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      pdf.save(`SSRD_${cleanInvNum}.pdf`);

      toast.success('Dokumen PDF SSRD berhasil diunduh (Tepat 1 Halaman A4)');
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      toast.error('Gagal mengunduh dokumen PDF SSRD');
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    if (!ssrdRef.current) return;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Cetak SSRD - ${invoice.invoice_number || 'A4'}</title>
          ${styles}
          <style>
            @page {
              size: A4 portrait;
              margin: 0 !important;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              width: 210mm !important;
              height: 297mm !important;
              background: #ffffff !important;
              overflow: hidden !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .a4-print-sheet {
              width: 210mm !important;
              height: 296mm !important;
              max-height: 296mm !important;
              margin: 0 auto !important;
              box-sizing: border-box !important;
              overflow: hidden !important;
              page-break-after: avoid !important;
              page-break-before: avoid !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
          </style>
        </head>
        <body>
          <div class="a4-print-sheet">
            ${ssrdRef.current.outerHTML}
          </div>
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }, 250);
  };

  return (
    <div 
      className="fixed inset-0 bg-black/70 backdrop-blur-2xs flex flex-col justify-center items-center z-50 p-1.5 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white shadow-2xl w-full max-w-5xl max-h-[96vh] flex flex-col overflow-hidden border border-slate-300 animate-in fade-in zoom-in-95 duration-150">
        
        {/* MODAL HEADER - RESPONSIVE MOBILE & IPAD */}
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center px-4 py-3 border-b border-gray-200 bg-slate-50 flex-shrink-0 gap-2.5">
          {/* Baris 1: Judul & Close Mobile */}
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-emerald-600 text-white shadow-xs">
                <FileCheck className="w-4 h-4" />
              </span>
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="text-xs sm:text-base font-bold text-gray-800 leading-tight">
                    Bukti Setoran Resmi (e-SSRD)
                  </h2>
                  <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 border border-emerald-300 px-1.5 py-0.5 font-bold">
                    {invoice.invoice_number}
                  </span>
                </div>
                <span className="text-[10.5px] text-gray-500 block leading-tight mt-0.5 hidden sm:block">
                  Lampiran III Perbup Mimika No. 25/2024 &bull; Pas 1 Halaman A4
                </span>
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

          {/* Baris 2: Zoom Controls & Action Buttons */}
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
            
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
                className="px-1.5 py-0.5 hover:bg-slate-100 rounded text-[10px] sm:text-[11px] font-mono font-semibold flex items-center gap-1 text-emerald-700"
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

            <div className="flex items-center gap-1.5">
              <button 
                type="button"
                onClick={handlePrint}
                className="bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 px-3 py-1.5 text-xs font-bold flex items-center cursor-pointer transition-colors shadow-2xs"
                title="Cetak langsung dokumen SSRD resmi"
              >
                <Printer className="w-3.5 h-3.5 mr-1 text-slate-600" /> 
                <span>Cetak</span>
              </button>
              
              <button 
                type="button"
                disabled={isDownloading}
                onClick={handleDownloadPdf}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-3 py-1.5 text-xs font-bold flex items-center cursor-pointer transition-colors shadow-xs"
                title="Unduh berkas PDF resmi e-SSRD"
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
          className="p-2 sm:p-4 md:p-6 overflow-y-auto overflow-x-auto flex justify-center bg-slate-300/90 flex-1 min-h-[300px]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <div 
            style={{ 
              transform: `scale(${zoomScale})`,
              transformOrigin: 'top center',
              transition: 'transform 0.15s ease-out',
              marginBottom: zoomScale < 1 ? `-${Math.round((1 - zoomScale) * 1150)}px` : '20px',
            }}
            className="flex-shrink-0"
          >
            <div 
              className="bg-white shadow-2xl ring-1 ring-black/10 origin-top flex-shrink-0"
              style={{ 
                width: '210mm', 
                height: '296mm',
                maxHeight: '296mm',
                overflow: 'hidden',
                boxSizing: 'border-box'
              }}
            >
              <SuratSSRD invoice={invoice} ref={ssrdRef} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SSRDPreviewModal;
