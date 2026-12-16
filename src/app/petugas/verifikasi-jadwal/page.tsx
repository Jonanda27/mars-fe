"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, Search, Filter, RefreshCw, 
  CheckCircle2, XCircle, Clock, Calendar, 
  Plane, Building2, MapPin, Loader2, Eye,
  AlertCircle, FileText, MessageSquare
} from 'lucide-react';
import { flightScheduleService } from '@/services/flightScheduleService';
import { rentalService } from '@/services/rentalService';
import { FlightSchedule } from '@/types/flightSchedule';
import { RentalApplication } from '@/types/rental';
import { JadwalVerifikasiModal } from '../components/JadwalVerifikasiModal';
import { KirimWhatsAppModal } from '../components/KirimWhatsAppModal';
import { ReviewExtensionModal } from '@/app/admin/permohonan/components/ReviewExtensionModal';
import StatusBadge from '@/components/StatusBadge';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';

export default function PetugasVerifikasiJadwalPage() {
  const [schedules, setSchedules] = useState<FlightSchedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  
  // Modal state
  const [selectedSchedule, setSelectedSchedule] = useState<FlightSchedule | null>(null);
  const [selectedScheduleForWhatsApp, setSelectedScheduleForWhatsApp] = useState<FlightSchedule | null>(null);
  const [pendingExtensions, setPendingExtensions] = useState<RentalApplication[]>([]);
  const [selectedExtensionApp, setSelectedExtensionApp] = useState<RentalApplication | null>(null);

  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    try {
      setIsLoading(true);
      const [data, extData] = await Promise.all([
        flightScheduleService.getAllSchedules(),
        rentalService.getPendingExtensions().catch(() => [])
      ]);
      setSchedules(data || []);
      setPendingExtensions(extData || []);
    } catch (error) {
      console.error(error);
      toast.error('Gagal memuat daftar jadwal penerbangan');
    } finally {
      setIsLoading(false);
    }
  };

  // Pastikan hanya jadwal Bandara Mozes Kilangin (Hanggar / Apron) dan bukan Mini Airport
  const mozesSchedules = schedules.filter(s => {
    const loc = (s.parking_location || '').toLowerCase();
    const purpose = (s.purpose || '').toLowerCase();
    return !(
      loc.includes('stand') ||
      loc.includes('mini') ||
      loc.includes('airstrip') ||
      purpose.includes('mini airport') ||
      purpose.includes('perintis')
    );
  });

  const pendingCount = mozesSchedules.filter(s => s.status === 'Menunggu Verifikasi Petugas').length;
  const approvedCount = mozesSchedules.filter(s => s.status === 'Disetujui').length;
  const rejectedCount = mozesSchedules.filter(s => s.status === 'Ditolak').length;
  const checkedInCount = mozesSchedules.filter(s => s.status === 'Checked-In').length;

  const filteredSchedules = mozesSchedules.filter(s => {
    // Status Filter
    if (statusFilter !== 'ALL') {
      if (statusFilter === 'Checked-Out') {
        if (s.status !== 'Checked-Out' && s.status !== 'Selesai' && s.status !== 'Completed') {
          return false;
        }
      } else if (statusFilter === 'Cancelled') {
        if (s.status !== 'Cancelled') {
          return false;
        }
      } else if (s.status !== statusFilter) {
        return false;
      }
    }
    // Search filter
    if (searchTerm) {
      const query = searchTerm.toLowerCase();
      const matchReg = (s.registration_number || '').toLowerCase().includes(query);
      const matchTenant = (s.tenant?.nama_perusahaan || '').toLowerCase().includes(query);
      const matchNumber = (s.schedule_number || '').toLowerCase().includes(query);
      const matchPurpose = (s.purpose || '').toLowerCase().includes(query);
      if (!matchReg && !matchTenant && !matchNumber && !matchPurpose) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="p-4 bg-[#ecf0f5] min-h-full space-y-4 font-sans">
      
      {/* Header Halaman */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2">
        <div>
          <h1 className="text-[24px] font-normal text-[#333] flex items-baseline">
            Verifikasi Jadwal Masuk <span className="text-[15px] font-light text-[#777] ml-2">Bandara Mozes Kilangin</span>
          </h1>
        </div>
        <div className="text-[12px] text-[#777] flex items-center bg-[#ecf0f5] p-2">
          <Link href="/petugas" className="mr-1 hover:text-[#3c8dbc]">Petugas</Link> / <span className="ml-1 font-medium">Verifikasi Jadwal</span>
        </div>
      </header>

      {/* 4 KPI Filter Cards (AdminLTE Flat Style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div 
          onClick={() => setStatusFilter('ALL')}
          className={`bg-white border-t-[3px] border-[#3c8dbc] shadow-sm flex items-stretch cursor-pointer transition-all ${
            statusFilter === 'ALL' 
              ? 'ring-2 ring-[#3c8dbc] shadow-md' 
              : 'hover:bg-slate-50/60'
          }`}
        >
          <div className="w-[75px] bg-slate-50 border-r border-[#f4f4f4] flex items-center justify-center text-[#3c8dbc]">
            <Calendar className="w-8 h-8" />
          </div>
          <div className="p-3 flex flex-col justify-center flex-1">
            <span className="uppercase text-[11px] text-[#777] font-bold tracking-wider">Total Pengajuan</span>
            <span className="text-[18px] font-bold text-[#333] font-mono leading-tight mt-0.5">
              {mozesSchedules.length} <span className="text-xs font-sans text-slate-500 font-normal">Jadwal</span>
            </span>
            <span className="text-[11px] text-[#3c8dbc] font-bold mt-1">
              Semua Pengajuan
            </span>
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter('Menunggu Verifikasi Petugas')}
          className={`bg-white border-t-[3px] border-[#f39c12] shadow-sm flex items-stretch cursor-pointer transition-all ${
            statusFilter === 'Menunggu Verifikasi Petugas' 
              ? 'ring-2 ring-[#f39c12] shadow-md' 
              : 'hover:bg-slate-50/60'
          }`}
        >
          <div className="w-[75px] bg-slate-50 border-r border-[#f4f4f4] flex items-center justify-center text-[#f39c12]">
            <Clock className="w-8 h-8" />
          </div>
          <div className="p-3 flex flex-col justify-center flex-1">
            <span className="uppercase text-[11px] text-[#777] font-bold tracking-wider">Menunggu Verifikasi</span>
            <span className="text-[18px] font-bold text-[#f39c12] font-mono leading-tight mt-0.5">
              {pendingCount} <span className="text-xs font-sans text-slate-500 font-normal">Antrean</span>
            </span>
            <span className="text-[11px] text-[#f39c12] font-bold mt-1">
              Perlu Tinjauan Petugas
            </span>
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter('Disetujui')}
          className={`bg-white border-t-[3px] border-[#00a65a] shadow-sm flex items-stretch cursor-pointer transition-all ${
            statusFilter === 'Disetujui' 
              ? 'ring-2 ring-[#00a65a] shadow-md' 
              : 'hover:bg-slate-50/60'
          }`}
        >
          <div className="w-[75px] bg-slate-50 border-r border-[#f4f4f4] flex items-center justify-center text-[#00a65a]">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="p-3 flex flex-col justify-center flex-1">
            <span className="uppercase text-[11px] text-[#777] font-bold tracking-wider">Disetujui Dinas</span>
            <span className="text-[18px] font-bold text-[#00a65a] font-mono leading-tight mt-0.5">
              {approvedCount} <span className="text-xs font-sans text-slate-500 font-normal">Armada</span>
            </span>
            <span className="text-[11px] text-[#00a65a] font-bold mt-1">
              Siap Mendarat di Bandara
            </span>
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter('Checked-In')}
          className={`bg-white border-t-[3px] border-[#3c8dbc] shadow-sm flex items-stretch cursor-pointer transition-all ${
            statusFilter === 'Checked-In' 
              ? 'ring-2 ring-[#3c8dbc] shadow-md' 
              : 'hover:bg-slate-50/60'
          }`}
        >
          <div className="w-[75px] bg-slate-50 border-r border-[#f4f4f4] flex items-center justify-center text-[#3c8dbc]">
            <Plane className="w-8 h-8" />
          </div>
          <div className="p-3 flex flex-col justify-center flex-1">
            <span className="uppercase text-[11px] text-[#777] font-bold tracking-wider">Checked-In</span>
            <span className="text-[18px] font-bold text-[#333] font-mono leading-tight mt-0.5">
              {checkedInCount} <span className="text-xs font-sans text-slate-500 font-normal">Armada</span>
            </span>
            <span className="text-[11px] text-[#3c8dbc] font-bold mt-1">
              Fisik Berada di Apron
            </span>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white border-t-[3px] border-[#3c8dbc] shadow-xs">
        {/* Card Header & Controls */}
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#3c8dbc]" />
            <div>
              <h2 className="font-bold text-slate-800 text-sm">Daftar Pengajuan Jadwal Pemakaian Hanggar</h2>
              <p className="text-[11px] text-slate-500">Tinjau dan setujui izin masuk pesawat tenant sebelum fisik tiba di bandara.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <input
                type="text"
                placeholder="Cari Reg / Tenant / No..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-300 text-xs focus:border-[#3c8dbc] focus:ring-1 focus:ring-[#3c8dbc] outline-none"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            </div>

            {/* Status Dropdown */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 text-xs px-2.5 py-1.5 bg-white text-slate-700 font-medium focus:border-[#3c8dbc] outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="Menunggu Verifikasi Petugas">Menunggu Verifikasi</option>
              <option value="Disetujui">Disetujui</option>
              <option value="Checked-In">Checked-In</option>
              <option value="Checked-Out">Checked-Out</option>
              <option value="Ditolak">Ditolak</option>
              <option value="Cancelled">Dibatalkan</option>
            </select>

            {/* Refresh Button */}
            <button
              onClick={fetchSchedules}
              title="Segarkan Data"
              className="px-2.5 py-1.5 border border-slate-300 text-xs text-slate-600 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Schedule Table */}
        <div className="overflow-x-auto">
          {/* Mobile Card View */}
          {!isLoading && filteredSchedules.length > 0 && (
            <div className="md:hidden divide-y divide-slate-200">
              {filteredSchedules.map((schedule) => (
                <div key={schedule.id} className="p-3.5 space-y-2.5 bg-white">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[11px] text-[#3c8dbc] block">
                        {schedule.schedule_number}
                      </span>
                      <div className="font-black text-slate-800 font-mono text-sm flex items-center gap-1">
                        <Plane className="w-3.5 h-3.5 text-[#3c8dbc]" />
                        {schedule.registration_number}
                      </div>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">
                        {schedule.tenant?.nama_perusahaan || '-'}
                      </p>
                    </div>
                    <StatusBadge status={schedule.status} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 bg-slate-50 p-2 border border-slate-100">
                    <span>
                      {dayjs(schedule.estimated_arrival).format('DD MMM YYYY, HH:mm')} WIT
                    </span>
                    <span className="font-bold text-slate-700">
                      {schedule.parking_location || 'Hanggar'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedSchedule(schedule)}
                      className={`flex-1 py-2.5 px-3 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        schedule.status === 'Menunggu Verifikasi Petugas'
                          ? 'bg-[#3c8dbc] hover:bg-[#367fa9] text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                      }`}
                    >
                      {schedule.status === 'Menunggu Verifikasi Petugas' ? (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" /> Verifikasi Jadwal
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Detail
                        </>
                      )}
                    </button>
                    {['Disetujui', 'Checked-In', 'Checked-Out', 'Selesai', 'Completed'].includes(schedule.status) && (
                      <button
                        type="button"
                        onClick={() => setSelectedScheduleForWhatsApp(schedule)}
                        className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> WA
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <table className="hidden md:table w-full text-xs text-left">
            <thead className="bg-[#f8fafc] text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 w-12 text-center">No</th>
                <th className="px-4 py-3">No. Pengajuan</th>
                <th className="px-4 py-3">Tenant / Maskapai</th>
                <th className="px-4 py-3">Armada Pesawat</th>
                <th className="px-4 py-3">Rencana Masuk</th>
                <th className="px-4 py-3">Lokasi Alokasi</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-center w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#3c8dbc]" />
                    <span>Memuat daftar permohonan jadwal masuk...</span>
                  </td>
                </tr>
              ) : filteredSchedules.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    <AlertCircle className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                    <span>Tidak ada data jadwal penerbangan yang sesuai dengan filter.</span>
                  </td>
                </tr>
              ) : (
                filteredSchedules.map((schedule, idx) => (
                  <tr key={schedule.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="px-4 py-3.5 text-center text-slate-500 font-medium">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-800">
                      {schedule.schedule_number}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-800">
                        {schedule.tenant?.nama_perusahaan || '-'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        ID: {schedule.tenant?.tenant_id_str || (schedule.tenant_id ? `T-${new Date(schedule.created_at || Date.now()).getFullYear()}-${String(schedule.tenant_id).padStart(4, '0')}` : '-')}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-black text-slate-800 font-mono text-[13px] flex items-center gap-1">
                        <Plane className="w-3.5 h-3.5 text-[#3c8dbc]" />
                        {schedule.registration_number}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {schedule.aircraft_type || 'Pesawat Standar'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-700 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {dayjs(schedule.estimated_arrival).format('DD MMM YYYY')}
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {dayjs(schedule.estimated_arrival).format('HH:mm')} WIT
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 text-[11px]">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        {schedule.parking_location || 'Hanggar'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={schedule.status} />
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {schedule.status === 'Menunggu Verifikasi Petugas' ? (
                        <button
                          onClick={() => setSelectedSchedule(schedule)}
                          className="px-3 py-1.5 bg-[#3c8dbc] hover:bg-[#367fa9] text-white font-bold text-xs flex items-center justify-center gap-1 shadow-2xs cursor-pointer w-full transition-colors"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Verifikasi
                        </button>
                      ) : (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedSchedule(schedule)}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs flex items-center justify-center gap-1 border border-slate-300 cursor-pointer transition-colors"
                            title="Lihat Detail Verifikasi"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Detail
                          </button>
                          {['Disetujui', 'Checked-In', 'Checked-Out', 'Selesai', 'Completed'].includes(schedule.status) && (
                            <button
                              onClick={() => setSelectedScheduleForWhatsApp(schedule)}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1 shadow-2xs cursor-pointer transition-colors"
                              title="Kirim Tiket & Konfirmasi ke WhatsApp Tenant"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              WhatsApp
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 text-slate-500 text-[11px] flex justify-between items-center">
          <span>Menampilkan {filteredSchedules.length} dari {mozesSchedules.length} total pengajuan</span>
          <span>Sistem Informasi Hanggar Mozes Kilangin</span>
        </div>
      </div>

      {/* Panel Verifikasi Perpanjangan Hari Pelaksanaan (Petugas Lapangan) */}
      {pendingExtensions.length > 0 && (
        <div className="bg-white border-t-[3px] border-amber-500 shadow-sm mt-5 overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 bg-amber-50/70 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                Pengajuan Perpanjangan Masa Sewa Menunggu Verifikasi Lapangan ({pendingExtensions.length})
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Prioritas operasional diberikan kepada pesawat yang sudah masuk/dibongkar di Hanggar. Jika slot penuh, dapat dialihkan ke Apron.
              </p>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingExtensions.map((ext: any) => {
              const extSpec = typeof ext.specific_needs === 'string'
                ? (() => { try { return JSON.parse(ext.specific_needs); } catch { return {}; } })()
                : (ext.specific_needs || {});
              const extReq = extSpec?.extension_request;
              return (
                <div key={ext.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs text-slate-800">{ext.application_number}</span>
                      <span className="text-xs font-bold text-[#3c8dbc]">{ext.tenants?.nama_perusahaan || '-'}</span>
                      {ext.is_physically_in_hangar && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300">
                          Prioritas: Sudah Masuk Hanggar
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Lokasi Saat Ini: <strong>{ext.assets?.nama_aset || 'Hanggar'}</strong> &bull; Perpanjangan s.d.{' '}
                      <strong>{extReq?.requested_end_date ? dayjs(extReq.requested_end_date).format('DD MMM YYYY') : '-'}</strong>{' '}
                      (+{extReq?.additional_days || 0} hari)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedExtensionApp(ext)}
                    className="px-3.5 py-2 bg-[#3c8dbc] hover:bg-[#367fa9] text-white font-bold text-xs cursor-pointer shrink-0"
                  >
                    Verifikasi / Alihkan ke Apron
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Verifikasi */}
      {selectedSchedule && (
        <JadwalVerifikasiModal
          schedule={selectedSchedule}
          onClose={() => setSelectedSchedule(null)}
          onSuccess={() => {
            fetchSchedules();
            setSelectedSchedule(null);
          }}
        />
      )}

      {/* Modal Kirim WhatsApp */}
      {selectedScheduleForWhatsApp && (
        <KirimWhatsAppModal
          schedule={selectedScheduleForWhatsApp}
          onClose={() => setSelectedScheduleForWhatsApp(null)}
        />
      )}

      {/* Modal Verifikasi Perpanjangan Hari Pelaksanaan */}
      {selectedExtensionApp && (
        <ReviewExtensionModal
          isOpen={Boolean(selectedExtensionApp)}
          application={selectedExtensionApp}
          onClose={() => setSelectedExtensionApp(null)}
          onSuccess={() => {
            fetchSchedules();
            setSelectedExtensionApp(null);
          }}
        />
      )}
    </div>
  );
}
