"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Loader2,
  Warehouse,
  Plane,
  Building2,
  ExternalLink,
  AlertTriangle,
  Radio,
} from 'lucide-react';
import dayjs from 'dayjs';
import 'dayjs/locale/id';
import { assetService } from '@/services/assetService';
import { rentalService } from '@/services/rentalService';
import { logService } from '@/services/logService';
import { Asset } from '@/types/asset';
import { RentalApplication } from '@/types/rental';
import StatusBadge from '@/components/StatusBadge';

dayjs.locale('id');

interface CalendarBooking {
  id: string;
  applicationId: number;
  applicationNumber: string;
  tenantName: string;
  assetId: number;
  assetName: string;
  category: 'Hanggar' | 'Apron' | 'Ruangan';
  startDate: string;
  endDate: string;
  status: string;
  isHybrid: boolean;
  requiredArea: number;
}

interface PhysicalLogEvent {
  id: number;
  registrationNumber: string;
  tenantName: string;
  category: 'Hanggar' | 'Apron';
  parkingLocation: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  isOverstay: boolean;
}

interface AssetCalendarViewProps {
  readonly portalPrefix: 'admin' | 'dinas' | 'eksekutif';
  readonly roleTitle?: string;
}

const ACTIVE_STATUSES = new Set([
  'aktif',
  'active',
  'approved',
  'disetujui',
  'signed',
  'draft kontrak',
  'menunggu validasi admin',
  'menunggu verifikasi kadis',
  'menunggu pengesahan kadis',
  'menunggu ttd kontrak payung',
  'telah mendarat',
  'checked-out',
  'selesai',
  'expired',
]);

const classifyCategory = (raw?: string | null): 'Hanggar' | 'Apron' | 'Ruangan' => {
  const s = (raw || '').toLowerCase();
  if (s.includes('apron')) return 'Apron';
  if (s.includes('hanggar')) return 'Hanggar';
  return 'Ruangan';
};

const extractRequiredArea = (spec: any): number => {
  if (Array.isArray(spec?.aircraft_details) && spec.aircraft_details.length > 0) {
    const sum = spec.aircraft_details.reduce(
      (acc: number, d: any) => acc + Number(d?.luas_efektif_m2 || d?.aircraft_types?.luas_efektif_m2 || 0),
      0
    );
    if (sum > 0) return sum;
  }
  if (Array.isArray(spec?.aircraft_ids) && spec.aircraft_ids.length > 0) {
    return spec.aircraft_ids.length * 150;
  }
  return 0;
};

const analyzeDayConflicts = (
  dayBookings: CalendarBooking[],
  assetMap: Map<number, Asset>
): string[] => {
  const warnings: string[] = [];
  const byAsset = new Map<number, CalendarBooking[]>();

  for (const b of dayBookings) {
    if (!b.assetId) continue;
    if (['selesai', 'checked-out', 'expired'].includes((b.status || '').toLowerCase())) continue;
    const arr = byAsset.get(b.assetId) || [];
    arr.push(b);
    byAsset.set(b.assetId, arr);
  }

  byAsset.forEach((items, assetId) => {
    const asset = assetMap.get(assetId);
    const assetName = asset?.nama_aset || items[0].assetName;
    const cat = items[0].category;

    if (cat === 'Ruangan' && items.length > 1) {
      warnings.push(`Benturan Ruangan: ${assetName} (${items.length} penyewa pada tanggal yang sama)`);
    } else if (cat === 'Hanggar' && asset?.luas) {
      const totalArea = Number(asset.luas);
      const usedArea = items.reduce((s, it) => s + it.requiredArea, 0);
      if (totalArea > 0 && usedArea > totalArea) {
        warnings.push(`Kapasitas Hanggar Penuh: ${assetName} (${usedArea}/${totalArea} m²)`);
      }
    }
  });

  return warnings;
};

const CATEGORY_BADGE: Record<'Hanggar' | 'Apron' | 'Ruangan', string> = {
  Hanggar: 'bg-blue-100 text-[#235d80] border-blue-200',
  Apron: 'bg-amber-100 text-amber-900 border-amber-300',
  Ruangan: 'bg-emerald-100 text-emerald-900 border-emerald-200',
};

const WEEK_DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function AssetCalendarView({ portalPrefix, roleTitle = 'Monitoring Kalender Jadwal' }: AssetCalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(() => dayjs().startOf('month'));
  const [selectedDate, setSelectedDate] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'Hanggar' | 'Apron' | 'Ruangan'>('ALL');
  const [assetFilter, setAssetFilter] = useState<string>('ALL');
  const [layerFilter, setLayerFilter] = useState<'ALL' | 'BOOKING' | 'PHYSICAL'>('ALL');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [applications, setApplications] = useState<RentalApplication[]>([]);
  const [operationalLogs, setOperationalLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [allAssets, allApps, allLogs] = await Promise.all([
        assetService.getAssets().catch(() => []),
        rentalService.getAllApplications().catch(() => []),
        logService.getAllLogs().catch(() => []),
      ]);
      setAssets(allAssets || []);
      setApplications(allApps || []);
      setOperationalLogs(allLogs || []);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const assetMap = useMemo(() => {
    const map = new Map<number, Asset>();
    assets.forEach((a) => map.set(a.id, a));
    return map;
  }, [assets]);

  // Layer 1: Jadwal Booking / Kontrak (termasuk pecahan segmen Hybrid Hanggar + Apron)
  const bookings = useMemo<CalendarBooking[]>(() => {
    const list: CalendarBooking[] = [];
    for (const app of applications) {
      if (!ACTIVE_STATUSES.has((app.status || '').toLowerCase())) continue;

      const spec =
        typeof app.specific_needs === 'string'
          ? (() => { try { return JSON.parse(app.specific_needs); } catch { return {}; } })()
          : (app.specific_needs || {});

      const tenantName = app.tenants?.nama_perusahaan || 'Mitra Penyewa';
      const requiredArea = extractRequiredArea(spec);
      const segments = Array.isArray(spec?.location_segments) ? spec.location_segments : [];

      if (segments.length > 0) {
        segments.forEach((seg: any, idx: number) => {
          if (!seg.start_date || !seg.end_date) return;
          const cat = classifyCategory(seg.location_type);
          list.push({
            id: `${app.id}-seg-${idx}`,
            applicationId: app.id,
            applicationNumber: app.application_number || `#${app.id}`,
            tenantName,
            assetId: Number(seg.asset_id || app.asset_id || 0),
            assetName: seg.asset_name || app.assets?.nama_aset || cat,
            category: cat,
            startDate: dayjs(seg.start_date).format('YYYY-MM-DD'),
            endDate: dayjs(seg.end_date).format('YYYY-MM-DD'),
            status: app.status,
            isHybrid: true,
            requiredArea,
          });
        });
      } else if (app.start_date && app.end_date) {
        const cat = classifyCategory(app.assets?.jenis_aset || app.application_type);
        list.push({
          id: `${app.id}`,
          applicationId: app.id,
          applicationNumber: app.application_number || `#${app.id}`,
          tenantName,
          assetId: Number(app.asset_id || 0),
          assetName: app.assets?.nama_aset || cat,
          category: cat,
          startDate: dayjs(app.start_date).format('YYYY-MM-DD'),
          endDate: dayjs(app.end_date).format('YYYY-MM-DD'),
          status: app.status,
          isHybrid: false,
          requiredArea,
        });
      }
    }
    return list;
  }, [applications]);

  // Layer 2: Log Fisik Lapangan (Check-In / Overstay / Check-Out dari operational_logs)
  const physicalEvents = useMemo<PhysicalLogEvent[]>(() => {
    const todayStr = dayjs().format('YYYY-MM-DD');
    return (operationalLogs || [])
      .filter((log) => Boolean(log.entry_time))
      .map((log) => {
        const loc = (log.parking_location || 'Hanggar').toLowerCase();
        const cat: 'Hanggar' | 'Apron' = loc.includes('apron') ? 'Apron' : 'Hanggar';
        const isActive = !log.exit_time;
        return {
          id: log.id,
          registrationNumber: log.registration_number,
          tenantName: log.tenants?.nama_perusahaan || 'Operator Tamu',
          category: cat,
          parkingLocation: log.parking_location || 'Hanggar',
          startDate: dayjs(log.entry_time).format('YYYY-MM-DD'),
          endDate: log.exit_time ? dayjs(log.exit_time).format('YYYY-MM-DD') : todayStr,
          isActive,
          isOverstay: Boolean(log.is_overstay),
        };
      });
  }, [operationalLogs]);

  const filteredBookings = useMemo(() => {
    if (layerFilter === 'PHYSICAL') return [];
    return bookings.filter((b) => {
      if (categoryFilter !== 'ALL' && b.category !== categoryFilter) return false;
      if (assetFilter !== 'ALL' && String(b.assetId) !== assetFilter) return false;
      return true;
    });
  }, [bookings, categoryFilter, assetFilter, layerFilter]);

  const filteredPhysical = useMemo(() => {
    if (layerFilter === 'BOOKING') return [];
    return physicalEvents.filter((ev) => {
      if (categoryFilter !== 'ALL' && ev.category !== categoryFilter) return false;
      return true;
    });
  }, [physicalEvents, categoryFilter, layerFilter]);

  const filteredAssets = useMemo(() => {
    if (categoryFilter === 'ALL') return assets;
    return assets.filter((a) => classifyCategory(a.jenis_aset) === categoryFilter);
  }, [assets, categoryFilter]);

  // Bangun grid kalender (Senin - Minggu) dengan deteksi benturan slot & log fisik
  const calendarDays = useMemo(() => {
    const startOfMonth = currentMonth.startOf('month');
    const endOfMonth = currentMonth.endOf('month');
    const offset = (startOfMonth.day() + 6) % 7;
    const gridStart = startOfMonth.subtract(offset, 'day');
    const totalCells = Math.ceil((offset + endOfMonth.date()) / 7) * 7;

    return Array.from({ length: totalCells }, (_, i) => {
      const dateObj = gridStart.add(i, 'day');
      const dateStr = dateObj.format('YYYY-MM-DD');
      const dayBookings = filteredBookings.filter(
        (b) => dateStr >= b.startDate && dateStr <= b.endDate
      );
      const dayPhysical = filteredPhysical.filter(
        (p) => dateStr >= p.startDate && dateStr <= p.endDate
      );
      const conflicts = analyzeDayConflicts(dayBookings, assetMap);

      return {
        dateStr,
        dayNum: dateObj.date(),
        isCurrentMonth: dateObj.month() === currentMonth.month(),
        isToday: dateStr === dayjs().format('YYYY-MM-DD'),
        bookings: dayBookings,
        physical: dayPhysical,
        conflicts,
      };
    });
  }, [currentMonth, filteredBookings, filteredPhysical, assetMap]);

  const selectedDayData = useMemo(() => {
    const dayBookings = filteredBookings.filter(
      (b) => selectedDate >= b.startDate && selectedDate <= b.endDate
    );
    const dayPhysical = filteredPhysical.filter(
      (p) => selectedDate >= p.startDate && selectedDate <= p.endDate
    );
    return {
      bookings: dayBookings,
      physical: dayPhysical,
      conflicts: analyzeDayConflicts(dayBookings, assetMap),
    };
  }, [filteredBookings, filteredPhysical, selectedDate, assetMap]);

  const detailPathPrefix =
    portalPrefix === 'eksekutif' ? '/eksekutif/permohonan' : `/${portalPrefix}/permohonan/review`;

  return (
    <div className="p-4 bg-[#ecf0f5] min-h-full space-y-4">
      {/* Header */}
      <div className="bg-white border-t-[3px] border-[#3c8dbc] shadow-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 text-[#3c8dbc] flex items-center justify-center shrink-0">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800">{roleTitle}</h1>
            <p className="text-xs text-slate-500">
              Visualisasi jadwal booking, deteksi benturan slot/kapasitas, dan log fisik Check-In / Overstay di lapangan.
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={layerFilter}
            onChange={(e) => setLayerFilter(e.target.value as any)}
            className="border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold focus:outline-none focus:border-[#3c8dbc]"
          >
            <option value="ALL">Layer: Booking + Log Fisik</option>
            <option value="BOOKING">Hanya Rencana Booking</option>
            <option value="PHYSICAL">Hanya Log Fisik Lapangan</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as any);
              setAssetFilter('ALL');
            }}
            className="border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-[#3c8dbc]"
          >
            <option value="ALL">Semua Kategori Aset</option>
            <option value="Hanggar">Hanggar</option>
            <option value="Apron">Apron</option>
            <option value="Ruangan">Ruangan</option>
          </select>

          <select
            value={assetFilter}
            onChange={(e) => setAssetFilter(e.target.value)}
            className="border border-slate-300 px-2.5 py-1.5 text-xs bg-white max-w-[200px] focus:outline-none focus:border-[#3c8dbc]"
          >
            <option value="ALL">Semua Unit Aset</option>
            {filteredAssets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.kode_aset} - {a.nama_aset}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadData}
            disabled={isLoading}
            className="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#3c8dbc] ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Legend & Month Navigation */}
      <div className="bg-white shadow-sm border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentMonth((m) => m.subtract(1, 'month'))}
            className="p-1.5 border border-slate-300 hover:bg-slate-100 cursor-pointer"
            title="Bulan Sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold text-slate-800 min-w-[150px] text-center capitalize">
            {currentMonth.format('MMMM YYYY')}
          </span>
          <button
            type="button"
            onClick={() => setCurrentMonth((m) => m.add(1, 'month'))}
            className="p-1.5 border border-slate-300 hover:bg-slate-100 cursor-pointer"
            title="Bulan Berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCurrentMonth(dayjs().startOf('month'));
              setSelectedDate(dayjs().format('YYYY-MM-DD'));
            }}
            className="px-2.5 py-1 text-xs font-bold border border-[#3c8dbc] text-[#3c8dbc] hover:bg-blue-50 cursor-pointer ml-1"
          >
            Hari Ini
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-blue-100 border border-blue-300 inline-block" /> Hanggar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-amber-100 border border-amber-300 inline-block" /> Apron
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-emerald-100 border border-emerald-300 inline-block" /> Ruangan
          </span>
          <span className="inline-flex items-center gap-1 text-cyan-800">
            <Radio className="w-3 h-3" /> Log Fisik Aktif
          </span>
          <span className="inline-flex items-center gap-1 text-red-700">
            <AlertTriangle className="w-3 h-3" /> Benturan / Penuh
          </span>
        </div>
      </div>

      {/* Main Grid: Calendar (Left) + Day Detail (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 shadow-sm overflow-x-auto">
          {isLoading ? (
            <div className="p-16 text-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-[#3c8dbc]" />
              <p className="text-xs font-semibold">Memuat jadwal &amp; log fisik pemakaian aset...</p>
            </div>
          ) : (
            <div className="min-w-[640px]">
              <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
                {WEEK_DAYS.map((d) => (
                  <div key={d} className="py-2 text-center text-[11px] font-bold uppercase text-slate-600">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
                {calendarDays.map((cell) => {
                  const isSelected = cell.dateStr === selectedDate;
                  const hasConflict = cell.conflicts.length > 0;
                  const hasOverstay = cell.physical.some((p) => p.isOverstay);

                  return (
                    <div
                      key={cell.dateStr}
                      onClick={() => setSelectedDate(cell.dateStr)}
                      className={`min-h-[104px] p-1.5 cursor-pointer transition-colors ${
                        !cell.isCurrentMonth ? 'bg-slate-50/70 text-slate-400' : 'bg-white'
                      } ${hasConflict ? 'bg-red-50/30' : ''} ${
                        isSelected ? 'ring-2 ring-inset ring-[#3c8dbc] bg-blue-50/20' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-[11px] font-bold px-1.5 py-0.5 ${
                            cell.isToday
                              ? 'bg-[#3c8dbc] text-white'
                              : isSelected
                              ? 'text-[#3c8dbc]'
                              : ''
                          }`}
                        >
                          {cell.dayNum}
                        </span>
                        <div className="flex items-center gap-1">
                          {hasConflict && (
                            <span title={cell.conflicts.join(' | ')}>
                              <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                            </span>
                          )}
                          {hasOverstay && (
                            <span className="text-[9px] font-bold px-1 bg-red-600 text-white">OVS</span>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        {cell.bookings.slice(0, 2).map((b) => (
                          <div
                            key={b.id}
                            className={`px-1.5 py-0.5 text-[10px] font-semibold border truncate ${CATEGORY_BADGE[b.category]}`}
                            title={`${b.assetName} — ${b.tenantName}`}
                          >
                            {b.tenantName}
                          </div>
                        ))}
                        {cell.physical.slice(0, 2).map((p) => (
                          <div
                            key={`phys-${p.id}`}
                            className={`px-1.5 py-0.5 text-[9.5px] font-mono font-bold border truncate ${
                              p.isOverstay
                                ? 'bg-red-100 text-red-900 border-red-300'
                                : p.isActive
                                ? 'bg-cyan-100 text-cyan-900 border-cyan-300'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                            title={`Log Fisik: ${p.registrationNumber} (${p.parkingLocation})`}
                          >
                            {p.isActive ? '● ' : ''}
                            {p.registrationNumber}
                          </div>
                        ))}
                        {cell.bookings.length + cell.physical.length > 4 && (
                          <div className="text-[9.5px] font-bold text-[#3c8dbc] pl-1">
                            +{cell.bookings.length + cell.physical.length - 4} lainnya
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Detail Panel Tanggal Terpilih */}
        <div className="lg:col-span-4 bg-white border-t-[3px] border-[#3c8dbc] shadow-sm overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-bold text-slate-800">
              Jadwal Tanggal {dayjs(selectedDate).format('DD MMMM YYYY')}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {selectedDayData.bookings.length} jadwal booking &bull; {selectedDayData.physical.length} log fisik lapangan
            </p>
          </div>

          {/* Peringatan Benturan Slot / Kapasitas Penuh */}
          {selectedDayData.conflicts.length > 0 && (
            <div className="p-3 bg-red-50 border-b border-red-200 space-y-1">
              <p className="text-[11px] font-bold text-red-800 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                Deteksi Benturan Slot / Kapasitas:
              </p>
              {selectedDayData.conflicts.map((msg, i) => (
                <p key={i} className="text-[11px] text-red-700 pl-5">
                  &bull; {msg}
                </p>
              ))}
            </div>
          )}

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {selectedDayData.physical.length > 0 && (
              <div className="p-3 bg-cyan-50/40 space-y-2">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-cyan-800 flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5" /> Realisasi Fisik Lapangan ({selectedDayData.physical.length})
                </p>
                {selectedDayData.physical.map((p) => (
                  <div key={`det-p-${p.id}`} className="bg-white border border-slate-200 p-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">{p.registrationNumber}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 border ${
                          p.isOverstay
                            ? 'bg-red-100 text-red-800 border-red-300'
                            : p.isActive
                            ? 'bg-cyan-100 text-cyan-800 border-cyan-300'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {p.isOverstay ? 'Overstay' : p.isActive ? 'Checked-In (Aktif)' : 'Checked-Out'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {p.tenantName} &bull; <strong>{p.parkingLocation}</strong>
                    </p>
                  </div>
                ))}
              </div>
            )}

            {selectedDayData.bookings.length === 0 && selectedDayData.physical.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                Tidak ada jadwal booking maupun log fisik pada tanggal ini.
              </div>
            ) : (
              selectedDayData.bookings.map((b) => (
                <div key={b.id} className="p-3.5 space-y-2 hover:bg-slate-50/70">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 border ${CATEGORY_BADGE[b.category]}`}>
                      {b.category === 'Apron' ? (
                        <Plane className="w-3 h-3" />
                      ) : b.category === 'Hanggar' ? (
                        <Warehouse className="w-3 h-3" />
                      ) : (
                        <Building2 className="w-3 h-3" />
                      )}
                      {b.category} {b.isHybrid ? '• Hybrid' : ''}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">{b.assetName}</p>
                    <p className="text-[11px] font-semibold text-[#3c8dbc]">{b.tenantName}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Periode: {dayjs(b.startDate).format('DD MMM')} &rarr; {dayjs(b.endDate).format('DD MMM YYYY')}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-[10.5px] text-slate-500">{b.applicationNumber}</span>
                    <Link
                      href={`${detailPathPrefix}/${b.applicationId}`}
                      className="text-[11px] font-bold text-[#3c8dbc] hover:underline inline-flex items-center gap-1"
                    >
                      Lihat Detail <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
