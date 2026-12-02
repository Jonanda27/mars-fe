"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import dayjs from 'dayjs';
import 'dayjs/locale/id';
import toast from 'react-hot-toast';
import { safeJsonParse } from '@/utils/safeFormat';
import {
  CalendarClock,
  Clock,
  RefreshCw,
  Loader2,
  CheckCircle2,
  Warehouse,
  Plane,
  AlertTriangle,
} from 'lucide-react';
import { rentalService } from '@/services/rentalService';
import { RentalApplication } from '@/types/rental';
import { ReviewExtensionModal } from '@/app/admin/permohonan/components/ReviewExtensionModal';

dayjs.locale('id');

export default function PetugasVerifikasiPerpanjanganPage() {
  const [pendingExtensions, setPendingExtensions] = useState<RentalApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedExtensionApp, setSelectedExtensionApp] = useState<RentalApplication | null>(null);

  const fetchPendingExtensions = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await rentalService.getPendingExtensions();
      setPendingExtensions(data || []);
    } catch (error) {
      console.error(error);
      toast.error('Gagal memuat daftar pengajuan perpanjangan sewa');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingExtensions();
  }, [fetchPendingExtensions]);

  const inHangarCount = pendingExtensions.filter((e: any) => e.is_physically_in_hangar).length;

  return (
    <div className="p-4 bg-[#ecf0f5] min-h-full space-y-4 font-sans">
      {/* Header */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2">
        <div>
          <h1 className="text-[24px] font-normal text-[#333] flex items-baseline">
            Verifikasi Perpanjangan Sewa{' '}
            <span className="text-[15px] font-light text-[#777] ml-2">Bandara Mozes Kilangin</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verifikasi perpanjangan masa sewa di lapangan &amp; atur pengalihan ke Apron jika slot Hanggar sudah terpesan penyewa lain.
          </p>
        </div>
        <div className="text-[12px] text-[#777] flex items-center bg-[#ecf0f5] p-2">
          <Link href="/petugas" className="mr-1 hover:text-[#3c8dbc]">Petugas</Link> /{' '}
          <span className="ml-1 font-medium">Verifikasi Perpanjangan</span>
        </div>
      </header>

      {/* Banner SOP Lapangan */}
      <div className="bg-amber-50 border-l-4 border-amber-500 p-3.5 text-xs text-amber-900 flex items-start gap-2.5 shadow-2xs">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong className="font-bold block">SOP Benturan Slot Perpanjangan:</strong>
          Prioritas operasional diberikan kepada pesawat yang <strong>sudah masuk/dibongkar di Hanggar</strong>. Jika slot Hanggar pada tanggal perpanjangan sudah dipesan penyewa lain, gunakan tombol{' '}
          <strong>Verifikasi / Alihkan ke Apron</strong> untuk memindahkan alokasi ke Apron atau aset lain yang tersedia.
        </div>
      </div>

      {/* Ringkasan KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 border-t-[3px] border-t-amber-500 p-3.5 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Menunggu Verifikasi</div>
          <div className="text-xl font-bold font-mono text-slate-800 mt-1">
            {pendingExtensions.length} <span className="text-xs font-sans font-normal text-slate-500">Pengajuan</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 border-t-[3px] border-t-[#3c8dbc] p-3.5 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Prioritas (Sudah di Hanggar)</div>
          <div className="text-xl font-bold font-mono text-[#3c8dbc] mt-1">
            {inHangarCount} <span className="text-xs font-sans font-normal text-slate-500">Armada</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 border-t-[3px] border-t-[#00a65a] p-3.5 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-500">Sinkronisasi Data</div>
            <div className="text-xs text-slate-600 mt-1">Data real pengajuan aktif</div>
          </div>
          <button
            type="button"
            onClick={fetchPendingExtensions}
            className="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /> Segarkan
          </button>
        </div>
      </div>

      {/* Daftar Pengajuan Perpanjangan */}
      <div className="bg-white border-t-[3px] border-amber-500 shadow-sm overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-amber-600" />
            Daftar Pengajuan Perpanjangan Masa Sewa ({pendingExtensions.length})
          </h2>
          <Link href="/petugas/verifikasi-jadwal" className="text-xs font-bold text-[#3c8dbc] hover:underline">
            Lihat Jadwal Masuk &rarr;
          </Link>
        </div>

        {isLoading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#3c8dbc]" /> Memuat pengajuan perpanjangan...
          </div>
        ) : pendingExtensions.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <p className="font-bold text-sm text-slate-700">Tidak Ada Pengajuan Perpanjangan Menunggu</p>
            <p>Seluruh pengajuan perpanjangan masa sewa hanggar/apron sudah diverifikasi.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingExtensions.map((ext: any) => {
              const spec = safeJsonParse<Record<string, any>>(ext.specific_needs, {});
              const extReq = spec?.extension_request;
              const aircraftDetails = Array.isArray(spec?.aircraft_details)
                ? spec.aircraft_details
                : [];
              const regText = aircraftDetails.map((a: any) => a.registration_number).filter(Boolean).join(', ');

              return (
                <div
                  key={ext.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs px-2 py-0.5 bg-slate-100 text-slate-800">
                        {ext.application_number}
                      </span>
                      <span className="text-sm font-bold text-[#3c8dbc]">
                        {ext.tenants?.nama_perusahaan || '-'}
                      </span>
                      {ext.is_physically_in_hangar && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300">
                          Prioritas: Sudah Masuk Hanggar
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <Warehouse className="w-3.5 h-3.5 text-slate-400" />
                        Lokasi Saat Ini: <strong>{ext.assets?.nama_aset || 'Hanggar'}</strong>
                      </span>
                      {regText && (
                        <span className="flex items-center gap-1 font-mono">
                          <Plane className="w-3.5 h-3.5 text-[#3c8dbc]" />
                          {regText}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Perpanjangan s.d.{' '}
                        <strong>
                          {extReq?.requested_end_date ? dayjs(extReq.requested_end_date).format('DD MMM YYYY') : '-'}
                        </strong>{' '}
                        <span className="text-amber-700 font-bold">(+{extReq?.additional_days || 0} hari)</span>
                      </span>
                    </div>

                    {extReq?.reason && (
                      <p className="text-[11px] text-slate-500 italic">
                        Alasan: &ldquo;{extReq.reason}&rdquo;
                      </p>
                    )}

                    {/* Status Cek Pemesanan Armada Lain pada Periode Perpanjangan */}
                    {ext.extension_conflict?.has_booking ? (
                      <div
                        className={`mt-2 p-2.5 border text-xs ${
                          ext.extension_conflict.is_capacity_full
                            ? 'bg-red-50 border-red-200 text-red-900'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        <div className="font-bold flex items-center gap-1.5">
                          <AlertTriangle
                            className={`w-3.5 h-3.5 shrink-0 ${
                              ext.extension_conflict.is_capacity_full ? 'text-red-600' : 'text-amber-600'
                            }`}
                          />
                          {ext.extension_conflict.is_capacity_full
                            ? `Benturan Slot: Sudah ada ${ext.extension_conflict.overlapping_count} pemesanan lain (Kapasitas Penuh — Perlu Alihkan)`
                            : `Info: Ada ${ext.extension_conflict.overlapping_count} pemesanan lain di aset ini (Kapasitas masih mencukupi)`}
                        </div>
                        <ul className="mt-1 space-y-0.5 text-[11px] pl-5 list-disc">
                          {(ext.extension_conflict.conflicting_bookings || []).map((cb: any) => (
                            <li key={cb.id}>
                              <span className="font-mono font-bold">{cb.application_number}</span> &mdash;{' '}
                              <strong>{cb.tenant_name}</strong> (
                              {cb.start_date ? dayjs(cb.start_date).format('DD MMM') : '-'} s.d.{' '}
                              {cb.end_date ? dayjs(cb.end_date).format('DD MMM YYYY') : '-'})
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        Tidak Ada Pemesanan Armada Lain (Slot Aman untuk Diperpanjang)
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedExtensionApp(ext)}
                    className="px-4 py-2 bg-[#3c8dbc] hover:bg-[#367fa9] text-white font-bold text-xs cursor-pointer shrink-0 shadow-xs transition-colors"
                  >
                    Verifikasi / Alihkan ke Apron
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedExtensionApp && (
        <ReviewExtensionModal
          isOpen={Boolean(selectedExtensionApp)}
          application={selectedExtensionApp}
          onClose={() => setSelectedExtensionApp(null)}
          onSuccess={() => {
            fetchPendingExtensions();
            setSelectedExtensionApp(null);
          }}
        />
      )}
    </div>
  );
}
