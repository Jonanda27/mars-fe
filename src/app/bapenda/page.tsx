"use client";

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Loader2,
  Building2,
  RefreshCw,
  Search,
  FileSpreadsheet,
  ArrowRight,
  Eye,
} from 'lucide-react';
import { dashboardService, DinasDashboardData } from '@/services/dashboardService';
import { invoiceService } from '@/services/invoiceService';
import { Invoice } from '@/types/invoice';
import { DinasKPICards } from '@/app/dinas/components/dashboard/DinasKPICards';
import { DinasOverdueInvoicesTable } from '@/app/dinas/components/dashboard/DinasOverdueInvoicesTable';
import { DinasRevenueBreakdownCard } from '@/app/dinas/components/dashboard/DinasRevenueBreakdownCard';
import StatusBadge from '@/components/StatusBadge';
import { formatRupiah } from '@/utils/formatCurrency';
import dayjs from 'dayjs';
import 'dayjs/locale/id';

dayjs.locale('id');

export default function BapendaDashboardPage() {
  const [data, setData] = useState<DinasDashboardData | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [stats, allInvoices] = await Promise.all([
        dashboardService.getDinasDashboardStats(),
        invoiceService.getAllInvoices().catch(() => []),
      ]);
      setData(stats);
      setInvoices(allInvoices || []);
    } catch (error) {
      console.error('Failed to fetch BAPENDA dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const st = (inv.status || '').toLowerCase();
      if (statusFilter !== 'ALL' && st !== statusFilter.toLowerCase()) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const no = (inv.invoice_number || '').toLowerCase();
        const tenant = (inv.tenants?.nama_perusahaan || '').toLowerCase();
        const type = (inv.invoice_type || '').toLowerCase();
        if (!no.includes(q) && !tenant.includes(q) && !type.includes(q)) return false;
      }
      return true;
    });
  }, [invoices, statusFilter, searchTerm]);

  if (isLoading && !data) {
    return (
      <div className="p-12 bg-[#ecf0f5] min-h-[calc(100vh-60px)] flex flex-col justify-center items-center text-[#777]">
        <Loader2 className="w-10 h-10 animate-spin text-[#3c8dbc] mb-3" />
        <p className="font-bold text-sm">Memuat Portal Monitoring BAPENDA...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 bg-[#ecf0f5] min-h-[calc(100vh-60px)] flex flex-col justify-center items-center text-center">
        <div className="bg-white border-t-[3px] border-red-500 shadow-sm p-6 max-w-md w-full space-y-3">
          <p className="font-bold text-slate-800 text-sm">Gagal Memuat Data Portal Monitoring BAPENDA</p>
          <p className="text-xs text-slate-500">Terjadi gangguan koneksi atau layanan backend belum merespons.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-[#3c8dbc] hover:bg-[#367fa9] text-white px-4 py-2 text-xs font-bold cursor-pointer"
          >
            Muat Ulang Halaman
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 bg-[#ecf0f5] min-h-full space-y-4">
      {/* Header */}
      <div className="bg-white border-t-[3px] border-[#3c8dbc] shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 text-[#3c8dbc] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-800">
                Portal Monitoring BAPENDA Kab. Mimika
              </h1>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-blue-50 text-[#3c8dbc] border border-blue-200">
                Read-Only
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Pemantauan real-time pemasukan retribusi bandara, status e-SKRD, dan piutang daerah.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/bapenda/laporan"
            className="px-3 py-1.5 bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Laporan PAD
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={fetchData}
            disabled={isLoading}
            className="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <DinasKPICards kpi={data.kpi} />

      {/* Breakdown & Tunggakan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <DinasOverdueInvoicesTable
            overdueInvoices={data.top_overdue_invoices}
            peringatanHref="/bapenda/laporan"
          />
        </div>
        <DinasRevenueBreakdownCard
          revenueBreakdown={data.revenue_breakdown}
          laporanHref="/bapenda/laporan"
        />
      </div>

      {/* Tabel Monitoring Pemasukan & e-SKRD */}
      <div className="bg-white border-t-[3px] border-[#00a65a] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#00a65a]" />
              Daftar Pemasukan &amp; Status e-SKRD ({filteredInvoices.length})
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Pantau seluruh e-SKRD yang terbit beserta status pelunasannya untuk rekonsiliasi BAPENDA.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-[#3c8dbc]"
            >
              <option value="ALL">Semua Status</option>
              <option value="Paid">Lunas (Paid)</option>
              <option value="Partially Paid">Kurang Bayar (Partially Paid)</option>
              <option value="Unpaid">Belum Lunas (Unpaid)</option>
              <option value="Overdue">Menunggak (Overdue)</option>
              <option value="Pending Verification">Menunggu Verifikasi</option>
            </select>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari No. SKRD / Tenant..."
                className="pl-7 pr-3 py-1.5 border border-slate-300 text-xs w-52 focus:outline-none focus:border-[#3c8dbc]"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                <th className="py-2.5 px-3">No. e-SKRD</th>
                <th className="py-2.5 px-3">Wajib Retribusi</th>
                <th className="py-2.5 px-3">Jenis Layanan</th>
                <th className="py-2.5 px-3 text-right">Pokok</th>
                <th className="py-2.5 px-3 text-right">Denda</th>
                <th className="py-2.5 px-3">Jatuh Tempo</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                    Tidak ada data e-SKRD yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredInvoices.slice(0, 50).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono font-bold text-[#3c8dbc]">
                      {inv.invoice_number}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {inv.tenants?.nama_perusahaan || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{inv.invoice_type || '-'}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                      {formatRupiah(Number(inv.amount || 0))}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-red-600">
                      {Number(inv.penalty_amount || 0) > 0 ? formatRupiah(Number(inv.penalty_amount)) : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {inv.due_date ? dayjs(inv.due_date).format('DD/MM/YYYY') : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <StatusBadge status={inv.status || 'Unpaid'} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
