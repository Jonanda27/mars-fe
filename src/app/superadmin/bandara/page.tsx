"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { airportService } from '@/services/airportService';
import { zoneService } from '@/services/zoneService';
import { Airport } from '@/types/airport';
import { Zone } from '@/types/zone';
import toast from 'react-hot-toast';
import {
  Building2,
  MapPin,
  Layers,
  Plus,
  Edit2,
  Trash2,
  Search,
  Loader2,
  X,
  PlaneLanding,
  RefreshCw
} from 'lucide-react';
import { useConfirmDialog } from '@/components/ConfirmModal';

interface MiniAirportItem {
  id: number;
  kode_bandara: string;
  nama_bandara: string;
  lokasi?: string | null;
}

type ActiveTab = 'airports' | 'zones' | 'mini';

const TIPE_ZONA_OPTIONS = [
  'Airside',
  'Landside',
  'Terminal',
  'Hanggar',
  'Apron',
  'Kargo',
  'Lainnya'
];

export default function SuperAdminBandaraPage() {
  const { askConfirm, confirmDialog } = useConfirmDialog();
  const [activeTab, setActiveTab] = useState<ActiveTab>('airports');
  const [airports, setAirports] = useState<Airport[]>([]);
  const [miniAirports, setMiniAirports] = useState<MiniAirportItem[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAirportId, setFilterAirportId] = useState<string>('');

  // Modal Bandara Induk
  const [showAirportModal, setShowAirportModal] = useState(false);
  const [editingAirport, setEditingAirport] = useState<Airport | null>(null);
  const [airportForm, setAirportForm] = useState({
    kode_bandara: '',
    nama_bandara: '',
    lokasi: '',
    deskripsi: ''
  });
  const [isSavingAirport, setIsSavingAirport] = useState(false);

  // Modal Zona
  const [showZoneModal, setShowZoneModal] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [zoneForm, setZoneForm] = useState({
    airport_id: '',
    kode_zona: '',
    nama_zona: '',
    tipe_zona: 'Airside',
    deskripsi: ''
  });
  const [isSavingZone, setIsSavingZone] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [airportsRes, miniRes, zonesRes] = await Promise.all([
        airportService.getAll(),
        airportService.getMiniAirports(),
        zoneService.getAll()
      ]);
      setAirports(airportsRes?.data || airportsRes || []);
      setMiniAirports(Array.isArray(miniRes) ? miniRes : []);
      setZones(zonesRes?.data || zonesRes || []);
    } catch (error) {
      console.error('Failed to load airports/zones:', error);
      toast.error('Gagal memuat data bandara & zona.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredAirports = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return airports;
    return airports.filter(
      (a) =>
        a.kode_bandara.toLowerCase().includes(q) ||
        a.nama_bandara.toLowerCase().includes(q) ||
        (a.lokasi || '').toLowerCase().includes(q)
    );
  }, [airports, searchQuery]);

  const filteredMiniAirports = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return miniAirports;
    return miniAirports.filter(
      (m) =>
        m.kode_bandara.toLowerCase().includes(q) ||
        m.nama_bandara.toLowerCase().includes(q) ||
        (m.lokasi || '').toLowerCase().includes(q)
    );
  }, [miniAirports, searchQuery]);

  const filteredZones = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return zones.filter((z) => {
      const matchAirport = !filterAirportId || String(z.airport_id) === filterAirportId;
      const matchQuery =
        !q ||
        z.kode_zona.toLowerCase().includes(q) ||
        z.nama_zona.toLowerCase().includes(q) ||
        (z.tipe_zona || '').toLowerCase().includes(q) ||
        (z.airports?.nama_bandara || '').toLowerCase().includes(q);
      return matchAirport && matchQuery;
    });
  }, [zones, searchQuery, filterAirportId]);

  const openCreateAirport = () => {
    setEditingAirport(null);
    setAirportForm({ kode_bandara: '', nama_bandara: '', lokasi: '', deskripsi: '' });
    setShowAirportModal(true);
  };

  const openEditAirport = (airport: Airport) => {
    setEditingAirport(airport);
    setAirportForm({
      kode_bandara: airport.kode_bandara || '',
      nama_bandara: airport.nama_bandara || '',
      lokasi: airport.lokasi || '',
      deskripsi: airport.deskripsi || ''
    });
    setShowAirportModal(true);
  };

  const handleSaveAirport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!airportForm.kode_bandara.trim() || !airportForm.nama_bandara.trim()) {
      toast.error('Kode dan Nama Bandara wajib diisi.');
      return;
    }

    setIsSavingAirport(true);
    try {
      const payload = {
        kode_bandara: airportForm.kode_bandara.trim().toUpperCase(),
        nama_bandara: airportForm.nama_bandara.trim(),
        lokasi: airportForm.lokasi.trim() || undefined,
        deskripsi: airportForm.deskripsi.trim() || undefined
      };
      if (editingAirport) {
        await airportService.update(editingAirport.id, payload);
        toast.success('Data bandara berhasil diperbarui.');
      } else {
        await airportService.create(payload);
        toast.success('Bandara baru berhasil ditambahkan.');
      }
      setShowAirportModal(false);
      loadData();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(axiosErr.response?.data?.message || axiosErr.message || 'Gagal menyimpan data bandara.');
    } finally {
      setIsSavingAirport(false);
    }
  };

  const handleDeleteAirport = async (airport: Airport) => {
    const confirmed = await askConfirm({
      title: 'Konfirmasi Hapus Bandara',
      message: `Hapus bandara "${airport.nama_bandara}" (${airport.kode_bandara})?`,
      confirmText: 'Ya, Hapus',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await airportService.delete(airport.id);
      toast.success('Bandara berhasil dihapus.');
      loadData();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(axiosErr.response?.data?.message || 'Gagal menghapus bandara (pastikan tidak ada zona/aset terkait).');
    }
  };

  const openCreateZone = () => {
    setEditingZone(null);
    setZoneForm({
      airport_id: airports[0]?.id ? String(airports[0].id) : '',
      kode_zona: '',
      nama_zona: '',
      tipe_zona: 'Airside',
      deskripsi: ''
    });
    setShowZoneModal(true);
  };

  const openEditZone = (zone: Zone) => {
    setEditingZone(zone);
    setZoneForm({
      airport_id: String(zone.airport_id || ''),
      kode_zona: zone.kode_zona || '',
      nama_zona: zone.nama_zona || '',
      tipe_zona: zone.tipe_zona || 'Airside',
      deskripsi: zone.deskripsi || ''
    });
    setShowZoneModal(true);
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneForm.airport_id || !zoneForm.kode_zona.trim() || !zoneForm.nama_zona.trim()) {
      toast.error('Bandara, Kode Zona, dan Nama Zona wajib diisi.');
      return;
    }

    setIsSavingZone(true);
    try {
      const payload = {
        airport_id: Number.parseInt(zoneForm.airport_id, 10),
        kode_zona: zoneForm.kode_zona.trim().toUpperCase(),
        nama_zona: zoneForm.nama_zona.trim(),
        tipe_zona: zoneForm.tipe_zona,
        deskripsi: zoneForm.deskripsi.trim() || undefined
      };
      if (editingZone) {
        await zoneService.update(editingZone.id, payload);
        toast.success('Data zona berhasil diperbarui.');
      } else {
        await zoneService.create(payload);
        toast.success('Zona baru berhasil ditambahkan.');
      }
      setShowZoneModal(false);
      loadData();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(axiosErr.response?.data?.message || axiosErr.message || 'Gagal menyimpan data zona.');
    } finally {
      setIsSavingZone(false);
    }
  };

  const handleDeleteZone = async (zone: Zone) => {
    const confirmed = await askConfirm({
      title: 'Konfirmasi Hapus Zona',
      message: `Hapus zona "${zone.nama_zona}" (${zone.kode_zona})?`,
      confirmText: 'Ya, Hapus',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await zoneService.delete(zone.id);
      toast.success('Zona berhasil dihapus.');
      loadData();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(axiosErr.response?.data?.message || 'Gagal menghapus zona.');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="bg-white border-t-[3px] border-[#3c8dbc] shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-800 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#3c8dbc]" />
            Master Data Bandara &amp; Zona
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Kelola daftar Bandara Induk, direktori Mini Airport Perintis, dan pembagian Zona fasilitas bandara.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={isLoading}
            className="px-3 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {activeTab === 'airports' && (
            <button
              type="button"
              onClick={openCreateAirport}
              className="px-4 py-2 bg-[#3c8dbc] hover:bg-[#357ca5] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Bandara Induk
            </button>
          )}
          {activeTab === 'zones' && (
            <button
              type="button"
              onClick={openCreateZone}
              className="px-4 py-2 bg-[#3c8dbc] hover:bg-[#357ca5] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Zona
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 shadow-sm p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase">Bandara Induk</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">{airports.length}</p>
          </div>
          <div className="w-10 h-10 bg-sky-50 text-[#3c8dbc] flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200 shadow-sm p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase">Mini Airport Perintis</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">{miniAirports.length}</p>
          </div>
          <div className="w-10 h-10 bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <PlaneLanding className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200 shadow-sm p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase">Zona Fasilitas</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">{zones.length}</p>
          </div>
          <div className="w-10 h-10 bg-amber-50 text-amber-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Tabs & Toolbar */}
      <div className="bg-white border border-slate-200 shadow-sm">
        <div className="border-b border-slate-200 px-4 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('airports')}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'airports'
                  ? 'border-[#3c8dbc] text-[#3c8dbc]'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Bandara Induk ({airports.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('zones')}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'zones'
                  ? 'border-[#3c8dbc] text-[#3c8dbc]'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Zona Bandara ({zones.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mini')}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'mini'
                  ? 'border-[#3c8dbc] text-[#3c8dbc]'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Mini Airport ({miniAirports.length})
            </button>
          </div>

          <div className="flex items-center gap-2 pb-2 sm:pb-0">
            {activeTab === 'zones' && (
              <select
                value={filterAirportId}
                onChange={(e) => setFilterAirportId(e.target.value)}
                className="border border-slate-300 px-2.5 py-1.5 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#3c8dbc]"
              >
                <option value="">Semua Bandara</option>
                {airports.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.kode_bandara} - {a.nama_bandara}
                  </option>
                ))}
              </select>
            )}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode atau nama..."
                className="border border-slate-300 pl-8 pr-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-[#3c8dbc] w-56"
              />
            </div>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-[#3c8dbc] mb-2" />
            <span className="text-xs">Memuat data bandara &amp; zona...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {activeTab === 'airports' && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                    <th className="p-3">Kode</th>
                    <th className="p-3">Nama Bandara</th>
                    <th className="p-3">Lokasi</th>
                    <th className="p-3">Jumlah Zona</th>
                    <th className="p-3">Deskripsi</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAirports.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        Tidak ada data bandara induk.
                      </td>
                    </tr>
                  ) : (
                    filteredAirports.map((a) => (
                      <tr key={a.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-[#3c8dbc]">{a.kode_bandara}</td>
                        <td className="p-3 font-bold text-slate-800">{a.nama_bandara}</td>
                        <td className="p-3 text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {a.lokasi || '-'}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 font-bold text-[11px]">
                            {a.zones?.length ?? zones.filter((z) => z.airport_id === a.id).length} Zona
                          </span>
                        </td>
                        <td className="p-3 text-slate-500 max-w-xs truncate">{a.deskripsi || '-'}</td>
                        <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditAirport(a)}
                            className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAirport(a)}
                            className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Hapus
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {activeTab === 'zones' && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                    <th className="p-3">Kode Zona</th>
                    <th className="p-3">Nama Zona</th>
                    <th className="p-3">Bandara Induk</th>
                    <th className="p-3">Tipe Zona</th>
                    <th className="p-3">Deskripsi</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredZones.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        Tidak ada data zona.
                      </td>
                    </tr>
                  ) : (
                    filteredZones.map((z) => (
                      <tr key={z.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-[#3c8dbc]">{z.kode_zona}</td>
                        <td className="p-3 font-bold text-slate-800">{z.nama_zona}</td>
                        <td className="p-3 text-slate-700">
                          {z.airports
                            ? `${z.airports.kode_bandara} — ${z.airports.nama_bandara}`
                            : `Airport #${z.airport_id}`}
                        </td>
                        <td className="p-3">
                          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 font-semibold text-[11px]">
                            {z.tipe_zona || '-'}
                          </span>
                        </td>
                        <td className="p-3 text-slate-500 max-w-xs truncate">{z.deskripsi || '-'}</td>
                        <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditZone(z)}
                            className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteZone(z)}
                            className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Hapus
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {activeTab === 'mini' && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                    <th className="p-3">ID</th>
                    <th className="p-3">Kode ICAO / Bandara</th>
                    <th className="p-3">Nama Mini Airport</th>
                    <th className="p-3">Lokasi / Wilayah</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMiniAirports.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-slate-400">
                        Tidak ada data Mini Airport.
                      </td>
                    </tr>
                  ) : (
                    filteredMiniAirports.map((m) => (
                      <tr key={m.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-mono text-slate-500">#{m.id}</td>
                        <td className="p-3 font-mono font-bold text-emerald-700">{m.kode_bandara}</td>
                        <td className="p-3 font-bold text-slate-800">{m.nama_bandara}</td>
                        <td className="p-3 text-slate-600">{m.lokasi || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Modal Bandara Induk */}
      {showAirportModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4">
          <div className="bg-white shadow-2xl w-full max-w-md border border-slate-200">
            <div className="bg-[#3c8dbc] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingAirport ? 'Edit Bandara Induk' : 'Tambah Bandara Induk'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAirportModal(false)}
                className="text-white hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAirport} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kode Bandara <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={airportForm.kode_bandara}
                  onChange={(e) => setAirportForm({ ...airportForm, kode_bandara: e.target.value })}
                  placeholder="Contoh: TIM / WAYY"
                  className="w-full border border-slate-300 px-3 py-2 font-mono uppercase focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Bandara <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={airportForm.nama_bandara}
                  onChange={(e) => setAirportForm({ ...airportForm, nama_bandara: e.target.value })}
                  placeholder="Contoh: Bandara Mozes Kilangin"
                  className="w-full border border-slate-300 px-3 py-2 focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Lokasi</label>
                <input
                  type="text"
                  value={airportForm.lokasi}
                  onChange={(e) => setAirportForm({ ...airportForm, lokasi: e.target.value })}
                  placeholder="Contoh: Timika, Papua Tengah"
                  className="w-full border border-slate-300 px-3 py-2 focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  value={airportForm.deskripsi}
                  onChange={(e) => setAirportForm({ ...airportForm, deskripsi: e.target.value })}
                  placeholder="Keterangan singkat bandara..."
                  className="w-full border border-slate-300 px-3 py-2 focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAirportModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-600 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingAirport}
                  className="px-4 py-2 bg-[#3c8dbc] hover:bg-[#357ca5] text-white font-bold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {isSavingAirport && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Zona */}
      {showZoneModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4">
          <div className="bg-white shadow-2xl w-full max-w-md border border-slate-200">
            <div className="bg-[#3c8dbc] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingZone ? 'Edit Zona Bandara' : 'Tambah Zona Bandara'}
              </h3>
              <button
                type="button"
                onClick={() => setShowZoneModal(false)}
                className="text-white hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveZone} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Bandara Induk <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={zoneForm.airport_id}
                  onChange={(e) => setZoneForm({ ...zoneForm, airport_id: e.target.value })}
                  className="w-full border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:border-[#3c8dbc]"
                >
                  <option value="">-- Pilih Bandara --</option>
                  {airports.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.kode_bandara} - {a.nama_bandara}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kode Zona <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={zoneForm.kode_zona}
                    onChange={(e) => setZoneForm({ ...zoneForm, kode_zona: e.target.value })}
                    placeholder="Contoh: ZN-AS-01"
                    className="w-full border border-slate-300 px-3 py-2 font-mono uppercase focus:outline-none focus:border-[#3c8dbc]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipe Zona</label>
                  <select
                    value={zoneForm.tipe_zona}
                    onChange={(e) => setZoneForm({ ...zoneForm, tipe_zona: e.target.value })}
                    className="w-full border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:border-[#3c8dbc]"
                  >
                    {TIPE_ZONA_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Zona <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={zoneForm.nama_zona}
                  onChange={(e) => setZoneForm({ ...zoneForm, nama_zona: e.target.value })}
                  placeholder="Contoh: Sisi Udara Timur (Hanggar & Apron)"
                  className="w-full border border-slate-300 px-3 py-2 focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  value={zoneForm.deskripsi}
                  onChange={(e) => setZoneForm({ ...zoneForm, deskripsi: e.target.value })}
                  placeholder="Keterangan singkat zona..."
                  className="w-full border border-slate-300 px-3 py-2 focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowZoneModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-600 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingZone}
                  className="px-4 py-2 bg-[#3c8dbc] hover:bg-[#357ca5] text-white font-bold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {isSavingZone && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {confirmDialog}
    </div>
  );
}
