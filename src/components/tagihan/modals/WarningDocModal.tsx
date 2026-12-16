"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { X, Download, Printer, FileText, ZoomIn, ZoomOut, Maximize2, Loader2 } from 'lucide-react';
import { Invoice, InvoiceWarning } from '@/types/invoice';
import { SuratSTRD, StrdData, StrdPaymentRecord } from '@/components/SuratSTRD';
import { SuratTeguran, SuratTeguranData } from '@/components/SuratTeguran';
import { SuratPemberitahuan, SuratPemberitahuanData } from '@/components/SuratPemberitahuan';
import { OFFICIAL_BANK_ACCOUNT } from '@/config/bankAccount';
import { OFFICIAL_DISHUB_SIGNATORIES } from '@/config/officials';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';

interface WarningDocModalProps {
  readonly isOpen: boolean;
  readonly warning: InvoiceWarning | null;
  readonly invoice: Invoice | null;
  readonly onClose: () => void;
}

export const WarningDocModal: React.FC<WarningDocModalProps> = ({
  isOpen,
  warning,
  invoice,
  onClose,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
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

  if (!isOpen || !warning) return null;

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

  const typeUpper = (warning.type || '').toUpperCase();
  const isStrd = typeUpper.includes('STRD');
  const isTeguran = typeUpper.includes('TEGURAN') || typeUpper.includes('SP 2') || typeUpper.includes('SP2') || typeUpper.includes('SP 3') || typeUpper.includes('SP3');
  const isPemberitahuan = typeUpper.includes('PEMBERITAHUAN') || typeUpper.includes('SP 1') || typeUpper.includes('SP1');

  const getDocTitle = () => {
    if (isStrd) return 'Surat Tagihan Retribusi Daerah (STRD)';
    if (isTeguran) return 'Surat Teguran (H+7)';
    if (isPemberitahuan) return 'Surat Pemberitahuan (H-7)';
    return 'Naskah Dinas Penagihan';
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!printRef.current || !warning) return;
    try {
      setIsDownloading(true);
      const html2canvas = (await import('html2canvas-pro')).default;
      const { jsPDF } = await import('jspdf');

      const element = printRef.current;
      const docType = (warning.type || 'Dokumen').replace(/\s+/g, '_');
      const filename = `${docType}_${(warning.warning_number || 'dokumen').replace(/[\/\\:]/g, '_')}.pdf`;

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

      const imgHeight = (canvas.height * 210) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, 210, imgHeight, undefined, 'FAST');
      heightLeft -= 297;
      while (heightLeft > 1) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, 210, imgHeight, undefined, 'FAST');
        heightLeft -= 297;
      }
      pdf.save(filename);
      toast.success('Dokumen PDF berhasil diunduh!');
    } catch (err) {
      console.error(err);
      toast.error('Gagal mengunduh dokumen PDF');
    } finally {
      setIsDownloading(false);
    }
  };

  const getStrdData = (): StrdData => {
    const tenant = invoice?.contracts?.tenants || invoice?.tenants || warning.tenants;
    const baseAmount = Number(invoice?.amount || 0);
    const paidAmount = Number(invoice?.paid_amount || 0);
    const penalty = Number(invoice?.penalty_amount || 0) || Math.round(Math.max(0, baseAmount - paidAmount) * 0.01);
    const totalObligation = baseAmount + penalty;
    const remainingBalance = Math.max(0, totalObligation - paidAmount);
    const currentYear = new Date().getFullYear().toString();

    const verifiedPayments = invoice?.invoice_payments?.filter(p => p.status === 'Verified' || (Number(p.amount) > 0 && p.status !== 'Rejected')) || [];
    const payments: StrdPaymentRecord[] = verifiedPayments.length > 0 
      ? verifiedPayments.map((p, idx) => ({
          payment_date: dayjs(p.payment_date || p.created_at || Date.now()).format('YYYY-MM-DD'),
          reference_no: p.ocr_data?.reference_number ? `NTPN-${p.ocr_data.reference_number}` : (p.payment_receipt ? `BUKTI-${p.id}` : `SSRD-MMK-${idx + 1}`),
          amount: Number(p.amount || 0),
          description: `Setoran Sebagian ${idx === 0 ? 'Ke-1' : `Ke-${idx + 1}`}`
        }))
      : (paidAmount > 0 ? [{
          payment_date: dayjs(invoice?.payment_date || Date.now()).format('YYYY-MM-DD'),
          reference_no: `SSRD-MMK-${invoice?.id || '01'}`,
          amount: paidAmount,
          description: 'Setoran Sebagian Kas Daerah'
        }] : []);

    return {
      strd_number: warning.warning_number || 'STRD/2026/10/001',
      retribution_type: invoice?.invoice_type || 'Pemanfaatan Barang Milik Daerah (Sewa Hanggar & Apron)',
      tenant_name: tenant?.nama_perusahaan || 'PT SMART CAKRAWALA AVIATION',
      phone_fax_email: `${tenant?.nomor_telepon || tenant?.no_telepon || '(0901) 321778'} / ${tenant?.email || 'operator@bandara.com'}`,
      address: tenant?.alamat || 'Hanggar Sisi Timur, Bandara Mozes Kilangin, Timika',
      npwdr: tenant?.npwdr || tenant?.npwp || '91.823.412.5-953.000',
      items: [
        {
          year: currentYear,
          retribusi_terhutang: baseAmount,
          sanksi_denda: penalty,
          jumlah_terhutang: totalObligation
        },
        { year: (new Date().getFullYear() - 1).toString(), retribusi_terhutang: 0, sanksi_denda: 0, jumlah_terhutang: 0 },
        { year: (new Date().getFullYear() - 2).toString(), retribusi_terhutang: 0, sanksi_denda: 0, jumlah_terhutang: 0 },
        { year: (new Date().getFullYear() - 3).toString(), retribusi_terhutang: 0, sanksi_denda: 0, jumlah_terhutang: 0 },
        { year: (new Date().getFullYear() - 4).toString(), retribusi_terhutang: 0, sanksi_denda: 0, jumlah_terhutang: 0 }
      ],
      payments,
      total_paid: paidAmount,
      remaining_balance: remainingBalance,
      city: 'Timika',
      issue_date: dayjs(warning.created_at || Date.now()).format('YYYY-MM-DD'),
      official_title: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.jabatan,
      official_name: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.nama,
      official_nip: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.nip,
      bank_name: OFFICIAL_BANK_ACCOUNT.bankName
    };
  };

  const getTeguranData = (): SuratTeguranData => {
    const tenant = invoice?.contracts?.tenants || invoice?.tenants || warning.tenants;
    const dueDate = invoice?.due_date || dayjs().subtract(7, 'day').format('YYYY-MM-DD');
    const overdueDays = Math.max(7, dayjs().diff(dayjs(dueDate), 'day'));
    const amount = Number(invoice?.amount || 0);

    return {
      nomor_surat: warning.warning_number || '550/ST-H7/041/DISHUB/X/2026',
      sifat: 'Segera / Peringatan Keras',
      lampiran: '1 (satu) Berkas Salinan SKRD & Surat Pemberitahuan',
      perihal: 'SURAT TEGURAN ATAS TUNGGAKAN PEMBAYARAN RETRIBUSI DAERAH (H+7)',
      kota_terbit: 'Timika',
      tanggal_surat: dayjs(warning.created_at || Date.now()).format('YYYY-MM-DD'),
      tenant_name: tenant?.nama_perusahaan || 'Operator Armada / Wajib Retribusi',
      pic_name: tenant?.pic || 'Pimpinan / Direktur Operasional',
      phone_email: `${tenant?.nomor_telepon || tenant?.no_telepon || '(0901) 321778'} / ${tenant?.email || 'operator@bandara.com'}`,
      address: tenant?.alamat || 'Kawasan Bandara Mozes Kilangin, Timika',
      npwdr: tenant?.npwdr || tenant?.npwp || '91.823.412.5-953.000',
      skrd_number: invoice?.invoice_number || 'SKRD/2026/09/019',
      skrd_date: dayjs(invoice?.created_at || Date.now()).format('YYYY-MM-DD'),
      pemberitahuan_ref_number: `PB-${dayjs().format('YYYYMM')}-${invoice?.id || '01'}`,
      pemberitahuan_date: dayjs(dueDate).subtract(7, 'day').format('YYYY-MM-DD'),
      due_date: dueDate,
      overdue_days: overdueDays,
      teguran_deadline_days: 7,
      teguran_deadline_date: dayjs(warning.created_at || Date.now()).add(7, 'day').format('YYYY-MM-DD'),
      retribution_type: invoice?.invoice_type || 'Pemanfaatan Barang Milik Daerah',
      uraian_retribusi: `Kewajiban Pembayaran Retribusi Daerah SKRD No. ${invoice?.invoice_number || ''}`,
      amount: amount,
      bank_name: OFFICIAL_BANK_ACCOUNT.bankName,
      bank_account_number: OFFICIAL_BANK_ACCOUNT.accountNumber,
      bank_account_holder: OFFICIAL_BANK_ACCOUNT.accountName,
      pejabat_jabatan: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.jabatan,
      pejabat_nama: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.nama,
      pejabat_pangkat: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.pangkat,
      pejabat_nip: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.nip
    };
  };

  const getPemberitahuanData = (): SuratPemberitahuanData => {
    const tenant = invoice?.contracts?.tenants || invoice?.tenants || warning.tenants;
    const dueDate = invoice?.due_date || dayjs().add(7, 'day').format('YYYY-MM-DD');
    const daysLeft = Math.max(0, dayjs(dueDate).diff(dayjs(warning.created_at || Date.now()), 'day')) || 7;
    const amount = Number(invoice?.amount || 0);

    return {
      nomor_surat: warning.warning_number || '550/PB-H7/082/DISHUB/X/2026',
      sifat: 'Penting / Segera',
      lampiran: '1 (satu) Berkas Salinan SKRD',
      perihal: 'Pemberitahuan Jatuh Tempo Pembayaran Retribusi Daerah (H-7)',
      kota_terbit: 'Timika',
      tanggal_surat: dayjs(warning.created_at || Date.now()).format('YYYY-MM-DD'),
      tenant_name: tenant?.nama_perusahaan || 'Operator Armada / Wajib Retribusi',
      pic_name: tenant?.pic || 'Pimpinan / Direktur Operasional',
      phone_email: `${tenant?.nomor_telepon || tenant?.no_telepon || '(0901) 321778'} / ${tenant?.email || 'operator@bandara.com'}`,
      address: tenant?.alamat || 'Kawasan Bandara Mozes Kilangin, Timika',
      npwdr: tenant?.npwdr || tenant?.npwp || '91.823.412.5-953.000',
      skrd_number: invoice?.invoice_number || 'SKRD/2026/09/019',
      skrd_date: dayjs(invoice?.created_at || Date.now()).format('YYYY-MM-DD'),
      due_date: dueDate,
      days_remaining: daysLeft,
      retribution_type: invoice?.invoice_type || 'Pemanfaatan Barang Milik Daerah',
      uraian_retribusi: `Kewajiban Pembayaran Retribusi Daerah SKRD No. ${invoice?.invoice_number || ''}`,
      amount: amount,
      bank_name: OFFICIAL_BANK_ACCOUNT.bankName,
      bank_account_number: OFFICIAL_BANK_ACCOUNT.accountNumber,
      bank_account_holder: OFFICIAL_BANK_ACCOUNT.accountName,
      pejabat_jabatan: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.jabatan,
      pejabat_nama: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.nama,
      pejabat_pangkat: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.pangkat,
      pejabat_nip: OFFICIAL_DISHUB_SIGNATORIES.kepalaDinas.nip
    };
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-1.5 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-[#ecf0f5] border border-slate-300 shadow-2xl max-w-5xl w-full max-h-[96vh] flex flex-col rounded-none print:max-w-none print:max-h-none print:shadow-none print:border-none overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header - Responsive Mobile & iPad */}
        <div className="bg-slate-900 text-white p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 print:hidden">
          
          {/* Top Row: Title & Close Mobile */}
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-red-600 text-white shadow-xs">
                <FileText className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-bold text-xs sm:text-sm leading-tight">
                  {getDocTitle()}: <span className="font-mono text-amber-300">{warning.warning_number}</span>
                </h3>
                <p className="text-[10.5px] text-slate-300 mt-0.5">
                  Ref SKRD: <span className="font-mono font-semibold text-white">{invoice?.invoice_number || '-'}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="sm:hidden p-1.5 bg-slate-700 hover:bg-red-700 text-white rounded cursor-pointer transition-colors"
              title="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Action Row: Zoom Controls, Print, Download, Close */}
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
            
            {/* Zoom / Auto-Fit Controls for Mobile & iPad */}
            <div className="flex items-center bg-slate-800 border border-slate-700 rounded px-1 py-0.5 text-xs text-slate-200 gap-1 shadow-2xs">
              <button
                type="button"
                onClick={handleZoomOut}
                className="w-5 h-5 flex items-center justify-center hover:bg-slate-700 rounded font-bold"
                title="Perkecil Tampilan"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleToggleFit}
                className="px-1.5 py-0.5 hover:bg-slate-700 rounded text-[10px] sm:text-[11px] font-mono font-semibold flex items-center gap-1 text-amber-300"
                title="Beralih Pas Layar / 100%"
              >
                <Maximize2 className="w-3 h-3" />
                <span>{Math.round(zoomScale * 100)}%</span>
                <span className="text-[9px] text-slate-400">({isAutoFit ? 'Fit' : 'Asli'})</span>
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                className="w-5 h-5 flex items-center justify-center hover:bg-slate-700 rounded font-bold"
                title="Perbesar Tampilan"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 shadow-xs cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cetak</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isDownloading}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 shadow-xs cursor-pointer disabled:opacity-60 transition-colors"
              >
                {isDownloading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Unduh PDF</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="hidden sm:flex p-1.5 bg-slate-700 hover:bg-red-700 text-white rounded-none cursor-pointer transition-colors"
                title="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Modal Document Viewer Body with Responsive Viewport */}
        <div 
          ref={containerRef}
          className="p-2 sm:p-4 md:p-6 overflow-y-auto overflow-x-auto flex justify-center bg-slate-300/80 print:p-0 print:bg-white flex-1 min-h-[300px]"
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
            <div className="bg-white shadow-xl print:shadow-none">
              {isStrd ? (
                <SuratSTRD ref={printRef} data={getStrdData()} />
              ) : isTeguran ? (
                <SuratTeguran ref={printRef} data={getTeguranData()} />
              ) : (
                <SuratPemberitahuan ref={printRef} data={getPemberitahuanData()} />
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
