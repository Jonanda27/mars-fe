"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { 
  CreditCard, Search, Calendar, FileText, 
  Loader2, ArrowRightLeft, RefreshCw 
} from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';
import { Invoice } from '@/types/invoice';
import { formatRupiah } from '@/utils/formatCurrency';
import StatusBadge from '@/components/StatusBadge';
import { SSRDPreviewModal } from '@/components/tagihan/modals/SSRDPreviewModal';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';

export default function RiwayatPembayaranPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedSkrd, setSelectedSkrd] = useState<Invoice | null>(null);

  const fetchInvoices = async () => {
    try {
      setIsLoading(true);
      const data = await invoiceService.getTenantInvoices();
      setInvoices(data || []);
    } catch (error) {
      console.error(error);
      toast.error('Gagal memuat riwayat pembayaran');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  // Filter paid & verified transactions
  const paidTransactions = useMemo(() => {
    return invoices.filter((inv) => {
      const isPaidStatus =
        inv.status === 'Paid' ||
        inv.status === 'Lunas' ||
        inv.status === 'Partially Paid';

      if (!isPaidStatus) return false;

      // Filter by search query
      if (searchTerm) {
        const s = searchTerm.toLowerCase();
        const matchNumber = (inv.invoice_number || '').toLowerCase().includes(s);
        const matchMethod = (inv.payment_method || 'STS Bank Papua').toLowerCase().includes(s);
        const matchContract = (inv.contracts?.contract_number || '').toLowerCase().includes(s);
        const matchType = (inv.invoice_type || '').toLowerCase().includes(s);
        if (!matchNumber && !matchMethod && !matchContract && !matchType) return false;
      }

      // Filter by month
      if (selectedMonth) {
        const targetDate = inv.payment_date || inv.created_at;
        if (!targetDate) return false;
        const invMonth = dayjs(targetDate).format('YYYY-MM');
        if (invMonth !== selectedMonth) return false;
      }

      return true;
    });
  }, [invoices, searchTerm, selectedMonth]);

  return (
    <div className="p-3 sm:p-4 md:p-6 bg-[#ecf0f5] min-h-full flex flex-col gap-3 sm:gap-4 font-sans">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-normal text-[#333] flex flex-wrap items-baseline gap-1.5 sm:gap-2">
            Riwayat Pembayaran 
            <span className="text-xs sm:text-[14px] font-light text-[#777]">Daftar Transaksi e-SKRD Lunas</span>
          </h1>
        </div>
        <div className="text-[11px] sm:text-[12px] text-[#777] flex items-center bg-[#ecf0f5] p-1.5 sm:p-2 self-start sm:self-auto">
          <span className="mr-1">Tenant</span> / <span className="ml-1 font-medium">Riwayat Pembayaran</span>
        </div>
      </header>

      {/* Tabel & Kartu Data Pembayaran */}
      <div className="bg-white border-t-[3px] border-[#3c8dbc] shadow-sm flex-1 flex flex-col">
        {/* Header bar filter */}
        <div className="p-3 sm:p-4 border-b border-[#f4f4f4] flex flex-col md:flex-row justify-between items-start md:items-center gap-3 bg-slate-50">
          <h3 className="text-sm sm:text-[16px] text-[#444] font-bold flex items-center">
            <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-[#3c8dbc]" /> Daftar Transaksi Pembayaran
          </h3>
          
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full md:w-auto">
            {/* Filter Tanggal Bulan */}
            <div className="flex items-center border border-[#d2d6de] bg-white px-2 py-0.5 flex-1 sm:flex-none">
              <Calendar className="w-4 h-4 text-[#777] mr-2 shrink-0" />
              <input 
                type="month" 
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="py-1 text-[12px] sm:text-[13px] focus:outline-none text-[#555] bg-transparent w-full" 
              />
              {selectedMonth && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth('')}
                  className="text-xs text-slate-400 hover:text-slate-600 ml-1 font-bold cursor-pointer"
                  title="Hapus Filter Bulan"
                >
                  &times;
                </button>
              )}
            </div>
            
            {/* Search Box */}
            <div className="flex flex-1 sm:flex-none w-full sm:w-auto">
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari No. e-SKRD atau Metode..." 
                className="border border-[#d2d6de] border-r-0 px-3 py-1.5 text-[12px] sm:text-[13px] focus:outline-none focus:border-[#3c8dbc] w-full sm:min-w-[200px] md:min-w-[220px]" 
              />
              <button 
                type="button"
                onClick={fetchInvoices}
                title="Cari / Segarkan"
                className="bg-[#f4f4f4] border border-[#d2d6de] px-3 py-1.5 hover:bg-[#e0e0e0] transition-colors shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4 text-[#777]" />
              </button>
            </div>

            <button
              type="button"
              onClick={fetchInvoices}
              title="Segarkan Data"
              className="p-2 border border-[#d2d6de] bg-white hover:bg-slate-50 text-slate-600 transition-colors shadow-2xs flex items-center justify-center cursor-pointer shrink-0"
            >
              <RefreshCw className="w-4 h-4 text-[#3c8dbc]" />
            </button>
          </div>
        </div>
        
        {/* State: Loading & Empty */}
        {isLoading ? (
          <div className="py-16 text-center text-slate-400 flex flex-col items-center justify-center">
            <Loader2 className="w-7 h-7 animate-spin mb-2 text-[#3c8dbc]" />
            <span className="text-xs sm:text-sm font-medium">Memuat riwayat transaksi pembayaran...</span>
          </div>
        ) : paidTransactions.length === 0 ? (
          <div className="py-16 px-4 text-center text-slate-400 flex flex-col items-center justify-center">
            <ArrowRightLeft className="w-10 h-10 text-slate-300 mb-2" />
            <p className="font-bold text-sm text-slate-600">Belum Ada Riwayat Pembayaran</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              {searchTerm || selectedMonth 
                ? 'Tidak ada transaksi yang cocok dengan filter pencarian.' 
                : 'Seluruh transaksi pembayaran e-SKRD yang telah lunas akan tercatat di sini.'}
            </p>
          </div>
        ) : (
          <>
            {/* VIEW 1: Mobile Card View (tampil pada screen < md / HP) */}
            <div className="block md:hidden divide-y divide-slate-200">
              {paidTransactions.map((inv) => {
                const total = Number(inv.paid_amount ?? 0) > 0
                  ? Number(inv.paid_amount)
                  : (['Paid', 'Lunas'].includes(inv.status) ? Number(inv.amount) + Number(inv.penalty_amount || 0) : 0);
                const payDate = inv.payment_date || inv.created_at;

                return (
                  <div key={inv.id} className="p-3.5 space-y-2.5 hover:bg-blue-50/20 transition-colors">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="font-bold font-mono text-[13px] text-[#3c8dbc] block">
                          {inv.invoice_number}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {payDate ? `${dayjs(payDate).format('DD MMM YYYY, HH:mm')} WIT` : '-'}
                        </div>
                      </div>
                      <StatusBadge status={inv.status} />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[12px] bg-slate-50 p-2.5 rounded border border-slate-100">
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400">Objek Retribusi</div>
                        <div className="font-semibold text-slate-800 line-clamp-1">
                          {inv.invoice_type || inv.contracts?.assets?.nama_aset || 'Sewa Fasilitas'}
                        </div>
                        {inv.contracts?.contract_number && (
                          <div className="text-[10px] text-slate-400">PKS: {inv.contracts.contract_number}</div>
                        )}
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400">Metode & Kas</div>
                        <div className="font-semibold text-slate-800">
                          {inv.payment_method || 'STS Bank Papua'}
                        </div>
                        <div className="text-[10px] text-slate-400">Kasda Kab. Mimika</div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-1">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">Total Dibayar</span>
                        <span className="font-mono font-bold text-emerald-700 text-[14px]">
                          {formatRupiah(total)}
                        </span>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setSelectedSkrd(inv)}
                        className="bg-white border border-[#3c8dbc] text-[#3c8dbc] hover:bg-blue-50 px-3 py-1.5 text-[11px] font-bold flex items-center shadow-2xs transition-colors rounded cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 mr-1 text-[#3c8dbc]" /> Kwitansi / SKRD
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* VIEW 2: Desktop Table View (tampil pada tablet & laptop md+) */}
            <div className="hidden md:block overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse text-[13px] lg:text-[14px]">
                <thead>
                  <tr className="border-b-2 border-[#f4f4f4] text-[#444] uppercase text-[11px] lg:text-[12px] bg-slate-100">
                    <th className="py-3 px-4 lg:px-5 font-bold">Tanggal Bayar</th>
                    <th className="py-3 px-4 lg:px-5 font-bold">No. e-SKRD</th>
                    <th className="py-3 px-4 lg:px-5 font-bold">Objek Retribusi</th>
                    <th className="py-3 px-4 lg:px-5 font-bold">Metode Pembayaran</th>
                    <th className="py-3 px-4 lg:px-5 font-bold text-right">Nominal (Rp)</th>
                    <th className="py-3 px-4 lg:px-5 font-bold text-center">Status</th>
                    <th className="py-3 px-4 lg:px-5 font-bold text-center w-28">Kwitansi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paidTransactions.map((inv) => {
                    const total = Number(inv.paid_amount ?? 0) > 0
                      ? Number(inv.paid_amount)
                      : (['Paid', 'Lunas'].includes(inv.status) ? Number(inv.amount) + Number(inv.penalty_amount || 0) : 0);
                    const payDate = inv.payment_date || inv.created_at;

                    return (
                      <tr key={inv.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-3.5 px-4 lg:px-5 whitespace-nowrap">
                          <div className="font-bold text-[#333]">
                            {payDate ? dayjs(payDate).format('DD MMM YYYY') : '-'}
                          </div>
                          <div className="text-[11px] text-[#777]">
                            {payDate ? `${dayjs(payDate).format('HH:mm')} WIT` : '-'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 lg:px-5">
                          <div className="font-bold font-mono text-[#3c8dbc]">
                            {inv.invoice_number}
                          </div>
                          {inv.contracts?.contract_number && (
                            <div className="text-[11px] text-slate-400">
                              PKS: {inv.contracts.contract_number}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 lg:px-5 text-slate-700">
                          <span className="font-semibold text-xs">
                            {inv.invoice_type || inv.contracts?.assets?.nama_aset || 'Sewa Fasilitas'}
                          </span>
                          <div className="text-[11px] text-slate-400">
                            {inv.contracts?.assets?.lokasi || 'Bandara Mozes Kilangin'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 lg:px-5 text-[#555]">
                          <span className="font-bold text-[#333] text-xs">
                            {inv.payment_method || 'STS Bank Papua'}
                          </span>
                          <div className="text-[11px] text-slate-400">Kasda Kab. Mimika</div>
                        </td>
                        <td className="py-3.5 px-4 lg:px-5 text-right font-mono font-bold text-[#333] whitespace-nowrap">
                          {formatRupiah(total)}
                        </td>
                        <td className="py-3.5 px-4 lg:px-5 text-center whitespace-nowrap">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className="py-3.5 px-4 lg:px-5 text-center">
                          <button 
                            type="button"
                            onClick={() => setSelectedSkrd(inv)}
                            className="bg-white border border-[#d2d6de] text-[#3c8dbc] hover:bg-blue-50 px-2.5 py-1.5 text-[11px] lg:text-[12px] flex items-center justify-center mx-auto shadow-xs transition-colors font-bold cursor-pointer whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5 mr-1 text-[#3c8dbc]" /> PDF
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
        
        {/* Footer info */}
        <div className="p-3 sm:p-4 bg-[#f4f4f4] border-t border-[#d2d6de] flex flex-col sm:flex-row justify-between items-center gap-2 text-[12px] sm:text-[13px] text-[#777]">
          <span>
            Menampilkan {paidTransactions.length} transaksi pembayaran
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Data tersinkronisasi otomatis
          </span>
        </div>
      </div>

      {/* Modal Cetak Kwitansi / e-SSRD Preview */}
      {selectedSkrd && (
        <SSRDPreviewModal
          isOpen={Boolean(selectedSkrd)}
          invoice={selectedSkrd}
          onClose={() => setSelectedSkrd(null)}
        />
      )}
    </div>
  );
}
