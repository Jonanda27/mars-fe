"use client";

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Loader2, Landmark, CheckCircle2, ArrowRight, RefreshCw, Clock } from 'lucide-react';
import { dashboardService, DinasDashboardData } from '@/services/dashboardService';
import { invoiceService } from '@/services/invoiceService';
import { Invoice } from '@/types/invoice';
import { DinasKPICards } from '@/app/dinas/components/dashboard/DinasKPICards';
import { DinasOverdueInvoicesTable } from '@/app/dinas/components/dashboard/DinasOverdueInvoicesTable';
import { DinasRevenueBreakdownCard } from '@/app/dinas/components/dashboard/DinasRevenueBreakdownCard';
import { formatRupiah } from '@/utils/formatCurrency';
import dayjs from 'dayjs';
import 'dayjs/locale/id';

dayjs.locale('id');

export default function BendaharaDashboardPage() {
  const [data, setData] = useState<DinasDashboardData | null>(null);
  const [pendingInvoices, setPendingInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [stats, invoices] = await Promise.all([
        dashboardService.getDinasDashboardStats(),
        invoiceService.getAllInvoices().catch(() => [])
      ]);
      setData(stats);
      setPendingInvoices(
        (invoices || []).filter((inv) => (inv.status || '').toLowerCase() === 'pending verification')
      );
    } catch (error) {
      console.error('Failed to fetch bendahara dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (isLoading && !data) {
    return (
      <div className="p-12 bg-[#ecf0f5] min-h-[calc(100vh-60px)] flex flex-col justify-center items-center text-[#777]">
        <Loader2 className="w-10 h-10 animate-spin text-[#3c8dbc] mb-3" />
        <p className="font-bold text-sm">Memuat Dashboard Bendahara Penerima...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-12 bg-[#ecf0f5] min-h-[calc(100vh-60px)] flex flex-col justify-center items-center text-slate-600 gap-3">
        <p className="font-bold text-sm">Gagal memuat data Dashboard Bendahara Penerima.</p>
        <button
          type="button"
          onClick={() => fetchData()}
          className="px-4 py-2 bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-xs font-bold cursor-pointer"
        >
          Muat Ulang
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 bg-[#ecf0f5] min-h-full space-y-4">
      {/* Header */}
      <div className="bg-white border-t-[3px] border-[#00a65a] shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-50 text-[#00a65a] flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800">
              Dashboard Bendahara Penerima (Kas Daerah)
            </h1>
            <p className="text-xs text-slate-500">
              Kontrol pemasukan retribusi Bank Papua, verifikasi bukti setor (STS), dan penerbitan e-SSRD.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchData}
          disabled={isLoading}
          className="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      {/* KPI Cards */}
      <DinasKPICards kpi={data.kpi} />

      {/* Antrean Verifikasi Bukti Bayar */}
      <div className="bg-white border-t-[3px] border-[#f39c12] shadow-sm">
        <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#f39c12]" />
            Antrean Verifikasi Pembayaran / STS ({pendingInvoices.length})
          </h3>
          <Link
            href="/bendahara/pembayaran"
            className="text-xs font-bold text-[#3c8dbc] hover:underline flex items-center gap-1"
          >
            Buka Verifikasi &amp; e-SSRD <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {pendingInvoices.length === 0 ? (
          <div className="p-6 text-center text-slate-400">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-1.5 opacity-80" />
            <p className="text-xs font-bold text-slate-600">Tidak Ada Bukti Bayar Menunggu Verifikasi</p>
            <p className="text-[11px]">Seluruh setoran masuk sudah diverifikasi ke Kas Daerah.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                  <th className="p-3">No. e-SKRD</th>
                  <th className="p-3">Wajib Retribusi</th>
                  <th className="p-3">Nominal</th>
                  <th className="p-3">Jatuh Tempo</th>
                  <th className="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {pendingInvoices.slice(0, 6).map((inv) => (
                  <tr key={inv.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-[#3c8dbc]">{inv.invoice_number}</td>
                    <td className="p-3 font-semibold text-slate-800">
                      {inv.tenants?.nama_perusahaan || inv.contracts?.tenants?.nama_perusahaan || '-'}
                    </td>
                    <td className="p-3 font-mono font-bold text-slate-900">
                      {formatRupiah(Number(inv.amount || 0) + Number(inv.penalty_amount || 0))}
                    </td>
                    <td className="p-3 text-slate-600">
                      {inv.due_date ? dayjs(inv.due_date).format('DD MMM YYYY') : '-'}
                    </td>
                    <td className="p-3 text-right">
                      <Link
                        href="/bendahara/pembayaran"
                        className="px-2.5 py-1 bg-[#00a65a] hover:bg-[#008d4c] text-white font-bold inline-flex items-center gap-1"
                      >
                        Verifikasi
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Monitoring Piutang & Rincian Akun PAD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <DinasOverdueInvoicesTable
            overdueInvoices={data.top_overdue_invoices}
            peringatanHref="/bendahara/peringatan"
          />
        </div>
        <DinasRevenueBreakdownCard
          revenueBreakdown={data.revenue_breakdown}
          laporanHref="/bendahara/laporan"
        />
      </div>
    </div>
  );
}
