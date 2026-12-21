"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { assetService } from '@/services/assetService';
import toast from 'react-hot-toast';
import { 
  Building, Save, ArrowLeft, Loader2, ChevronRight, ChevronLeft, 
  MapPin, CheckCircle, Plane, DoorOpen
} from 'lucide-react';
import Link from 'next/link';
import { useAirportStore } from '@/store/useAirportStore';
import { useZoneStore } from '@/store/useZoneStore';
import { useTariffStore } from '@/store/useTariffStore';
import { JenisAsetOption } from '@/types/asset';
import GisCoordinatePickerModal from '@/components/gis/GisCoordinatePickerModal';

const HANGGAR_SPEC_FIELDS = [
  { name: 'kapasitas_pesawat', label: 'Kapasitas Armada Pesawat', placeholder: 'Contoh: 3 Pesawat Narrow Body (Boeing 737 / Airbus A320)' },
  { name: 'jenis_pesawat', label: 'Jenis / Tipe Armada yang Diterima', placeholder: 'Contoh: Boeing 737, ATR 72, Twin Otter, Caravan, Helicopter' },
  { name: 'tinggi_bangunan', label: 'Tinggi Bangunan (Clear Height)', placeholder: 'Contoh: 20 Meter' },
  { name: 'pintu_hanggar', label: 'Pintu Hanggar (Tipe & Lebar)', placeholder: 'Contoh: Motorized Sliding Door (Lebar 45m)' },
  { name: 'apron_connection', label: 'Akses Apron / Koneksi Taxiway', placeholder: 'Contoh: Akses Langsung ke Taxiway Alpha' },
  { name: 'fasilitas_listrik', label: 'Fasilitas Daya Listrik', placeholder: 'Contoh: 30.000 VA (3 Phase)' },
  { name: 'fasilitas_air', label: 'Suplai Air Bersih', placeholder: 'Contoh: PAM & Sumur Bor' },
  { name: 'fire_safety', label: 'Fire Safety & Pemadam Kebakaran', placeholder: 'Contoh: Hydrant, Fire Extinguisher, Smoke Detector, Foam Sprinkler' },
  { name: 'workshop', label: 'Bengkel / Workshop', placeholder: 'Contoh: Tersedia 2 Ruang (200 m²)' },
  { name: 'office', label: 'Ruang Office Internal', placeholder: 'Contoh: Tersedia (1 Ruang Manager, 1 Staff)' },
  { name: 'storage', label: 'Gudang / Ruang Penyimpanan', placeholder: 'Contoh: Gudang Suku Cadang (100 m²)' },
  { name: 'toilet', label: 'Fasilitas Toilet', placeholder: 'Contoh: 4 Toilet Standar' },
  { name: 'fasilitas_lainnya', label: 'Fasilitas & Catatan Pendukung Lainnya', placeholder: 'Contoh: CCTV 24 Jam Terintegrasi, Ground Power Supply Ready, Kompresor Angin', fullSpan: true },
] as const;

const APRON_SPEC_FIELDS = [
  { name: 'kapasitas_parking_stand', label: 'Kapasitas Parking Stand', placeholder: 'Contoh: 4 Stand Pesawat' },
  { name: 'tipe_perkerasan', label: 'Tipe Perkerasan (PCN)', placeholder: 'Contoh: Rigid Pavement (PCN 70/R/C/W/T)' },
  { name: 'penerangan', label: 'Penerangan Apron', placeholder: 'Contoh: Floodlight Apron LED' },
  { name: 'fasilitas_ground', label: 'Fasilitas Ground', placeholder: 'Contoh: Ground Power Unit (GPU) Area, Pushback Area' },
  { name: 'keamanan', label: 'Keamanan', placeholder: 'Contoh: Akses Terbatas Airside, CCTV 24 Jam' },
  { name: 'fire_safety', label: 'Fire Safety', placeholder: 'Contoh: Akses Langsung PKP-PK' },
] as const;

export default function TambahAsetPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(1);
  const [showGisPicker, setShowGisPicker] = useState(false);

  const { airports, fetchAirports } = useAirportStore();
  const { zones, fetchZones } = useZoneStore();
  const { tariffs, fetchTariffs } = useTariffStore();

  useEffect(() => {
    fetchAirports();
    fetchZones();
    fetchTariffs();
  }, [fetchAirports, fetchZones, fetchTariffs]);

  // Form Data Utama (Sesuai Schema Database Prisma)
  const [formData, setFormData] = useState({
    kode_aset: '',
    jenis_aset: 'Hanggar' as JenisAsetOption,
    nama_aset: '',
    lokasi: '',
    airport_id: '',
    zone_id: '',
    koordinat_gis: '',
    luas: '',
    satuan: 'm²',
    kapasitas: '',
    kondisi: 'Baik',
    status: 'Available',
    master_tariff_id: '',
    dokumen_kepemilikan: '',
  });

  // State Spesifikasi Hanggar (Aviation Airside - Fasilitas Tertutup)
  const [spesifikasiHanggar, setSpesifikasiHanggar] = useState({
    kapasitas_pesawat: '',
    jenis_pesawat: '',
    tinggi_bangunan: '',
    pintu_hanggar: '',
    apron_connection: '',
    fasilitas_listrik: '',
    fasilitas_air: '',
    fire_safety: '',
    workshop: '',
    office: '',
    storage: '',
    toilet: '',
    fasilitas_lainnya: ''
  });

  // State Spesifikasi Apron (Sesuai 6 Field Schema DB)
  const [spesifikasiApron, setSpesifikasiApron] = useState({
    kapasitas_parking_stand: '',
    tipe_perkerasan: '',
    penerangan: '',
    fasilitas_ground: '',
    keamanan: '',
    fire_safety: ''
  });

  // State Spesifikasi Ruangan (Sesuai 10 Field Schema DB & RoomListSection)
  const [spesifikasiRuangan, setSpesifikasiRuangan] = useState({
    lokasi_zona: 'Di Dalam Terminal',
    tipe_ruangan: 'Tertutup',
    fasilitas_ac: true,
    fasilitas_listrik: '',
    fasilitas_air: '',
    koneksi_internet: 'Tersedia (LAN & WiFi)',
    furniture: '',
    toilet: '',
    keamanan: '',
    fasilitas_lainnya: ''
  });

  // Set default bandara Mozes Kilangin ketika airports berhasil dimuat jika belum dipilih
  useEffect(() => {
    if (!formData.airport_id && airports && airports.length > 0) {
      const mozes = airports.find(a => a.kode_bandara === 'TIM' || (a.nama_bandara || '').toLowerCase().includes('mozes'));
      if (mozes) {
        setFormData(prev => ({ ...prev, airport_id: mozes.id.toString() }));
      }
    }
  }, [airports, formData.airport_id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };
      
      // Jika ganti jenis aset, otomatis sesuaikan placeholder/default kapasitas & satuan jika kosong
      if (name === 'jenis_aset') {
        if (value === 'Hanggar') {
          updated.satuan = 'm²';
          if (!prev.kapasitas || prev.kapasitas.includes('Orang') || prev.kapasitas.includes('Stand')) {
            updated.kapasitas = '3 Pesawat Narrow Body';
          }
        } else if (value === 'Apron') {
          updated.satuan = 'm²';
          if (!prev.kapasitas || prev.kapasitas.includes('Orang') || prev.kapasitas.includes('Narrow Body')) {
            updated.kapasitas = '4 Parking Stand Pesawat';
          }
        } else if (value === 'Ruangan') {
          updated.satuan = 'm²';
          if (!prev.kapasitas || prev.kapasitas.includes('Pesawat') || prev.kapasitas.includes('Stand')) {
            updated.kapasitas = '10-12 Orang';
          }
        }
      }

      // Jika ganti bandara, reset zona ke zona pertama yang sesuai
      if (name === 'airport_id') {
        const matching = (zones || []).filter(z => z.airport_id === parseInt(value));
        updated.zone_id = matching.length > 0 ? matching[0].id.toString() : '';
      }

      return updated;
    });
  };

  const handleSpesifikasiHanggarChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSpesifikasiHanggar(prev => ({ ...prev, [name]: value }));
  };

  const handleSpesifikasiApronChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSpesifikasiApron(prev => ({ ...prev, [name]: value }));
  };

  const handleSpesifikasiRuanganChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSpesifikasiRuangan(prev => ({
      ...prev,
      [name]: name === 'fasilitas_ac' ? value === 'true' : value
    }));
  };

  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!formData.kode_aset.trim()) {
        toast.error('Kode Aset wajib diisi.');
        setActiveTab(1);
        return false;
      }
      if (!formData.nama_aset.trim()) {
        toast.error('Nama Aset wajib diisi.');
        setActiveTab(1);
        return false;
      }
      if (!formData.airport_id) {
        toast.error('Bandara Induk wajib dipilih.');
        setActiveTab(1);
        return false;
      }
      if (!formData.lokasi.trim()) {
        toast.error('Lokasi Fisik wajib diisi.');
        setActiveTab(1);
        return false;
      }
    }
    if (step === 2) {
      const parsedLuas = Number.parseFloat(formData.luas);
      if (!formData.luas || !Number.isFinite(parsedLuas) || parsedLuas <= 0) {
        toast.error('Luas Area (m²) wajib diisi dan lebih besar dari 0.');
        setActiveTab(2);
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2)) return;
    setLoading(true);
    try {
      // Dapatkan spesifikasi_detail sesuai jenis aset yang dipilih
      let spesifikasiPayload: any = null;
      if (formData.jenis_aset === 'Hanggar') {
        spesifikasiPayload = spesifikasiHanggar;
      } else if (formData.jenis_aset === 'Apron') {
        spesifikasiPayload = spesifikasiApron;
      } else if (formData.jenis_aset === 'Ruangan') {
        spesifikasiPayload = spesifikasiRuangan;
      }

      const payload = {
        kode_aset: formData.kode_aset.trim(),
        jenis_aset: formData.jenis_aset,
        nama_aset: formData.nama_aset.trim(),
        lokasi: formData.lokasi.trim() || null,
        airport_id: formData.airport_id ? parseInt(formData.airport_id) : null,
        zone_id: formData.zone_id ? parseInt(formData.zone_id) : null,
        koordinat_gis: formData.koordinat_gis.trim() || null,
        luas: formData.luas ? parseFloat(formData.luas) : null,
        satuan: formData.satuan || 'm²',
        kapasitas: formData.kapasitas.trim() || null,
        kondisi: formData.kondisi || 'Baik',
        status: formData.status || 'Available',
        master_tariff_id: formData.master_tariff_id ? parseInt(formData.master_tariff_id) : null,
        dokumen_kepemilikan: formData.dokumen_kepemilikan.trim() || null,
        spesifikasi_detail: spesifikasiPayload
      };

      await assetService.createAsset(payload);
      toast.success(`Aset ${formData.jenis_aset} "${formData.nama_aset}" berhasil ditambahkan!`);
      router.push('/admin/aset');
    } catch (error: any) {
      toast.error('Gagal menyimpan aset: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const isHanggar = formData.jenis_aset === 'Hanggar';
  const isApron = formData.jenis_aset === 'Apron';
  const isRuangan = formData.jenis_aset === 'Ruangan';

  // Pilihan Status berdasarkan Kategori
  const statusOptions = (isHanggar || isApron)
    ? ['Available', 'Reserved', 'Leased', 'Maintenance', 'Restricted', 'Closed']
    : ['Available', 'Reserved', 'Contracted', 'Active', 'Maintenance', 'Vacant'];

  const filteredZones = useMemo(() => {
    return (zones || []).filter(z => {
      if (formData.airport_id && z.airport_id !== parseInt(formData.airport_id)) {
        return false;
      }
      const code = (z.kode_zona || '').toUpperCase();
      const type = (z.tipe_zona || '').toLowerCase();
      const name = (z.nama_zona || '').toLowerCase();

      // Hapus & kecualikan Parking Area
      if (code.includes('PARK') || type.includes('park') || name.includes('parking') || name.includes('parkir')) {
        return false;
      }

      // Filter sesuai kategori yang dipilih
      if (formData.jenis_aset === 'Hanggar') {
        return code.includes('HNGR') || code.includes('HGR') || type.includes('hanggar') || name.includes('hanggar');
      }
      if (formData.jenis_aset === 'Apron') {
        return code.includes('APRN') || code.includes('APN') || type.includes('apron') || name.includes('apron');
      }
      if (formData.jenis_aset === 'Ruangan') {
        const isAviation = code.includes('HNGR') || code.includes('HGR') || code.includes('APRN') || code.includes('APN') || type.includes('hanggar') || type.includes('apron') || name.includes('hanggar') || name.includes('apron');
        return !isAviation;
      }

      return true;
    });
  }, [zones, formData.airport_id, formData.jenis_aset]);

  // Otomatis pilih zona pertama yang valid jika zona saat ini tidak ada di daftar filter
  useEffect(() => {
    if (filteredZones.length > 0) {
      const currentStillValid = filteredZones.some(z => z.id.toString() === formData.zone_id);
      if (!currentStillValid) {
        setFormData(prev => ({ ...prev, zone_id: filteredZones[0].id.toString() }));
      }
    }
  }, [filteredZones, formData.zone_id]);

  const activeTariffs = (tariffs || []).filter(t => t.status === 'Active');

  // Judul Tab 3 menyesuaikan Kategori
  const tab3Title = isHanggar 
    ? 'Spesifikasi Hanggar' 
    : isApron 
      ? 'Spesifikasi Apron' 
      : 'Spesifikasi Ruangan';

  const tabs = [
    { id: 1, title: 'Informasi Dasar' },
    { id: 2, title: 'Dimensi & Pengelolaan' },
    { id: 3, title: tab3Title }
  ];

  const handleNext = () => {
    if (!validateStep(activeTab)) return;
    if (activeTab < tabs.length) setActiveTab(activeTab + 1);
  };

  const handlePrev = () => {
    if (activeTab > 1) setActiveTab(activeTab - 1);
  };

  return (
    <div className="p-4 bg-[#ecf0f5] min-h-full font-sans">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 mb-4">
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-normal text-[#333] flex items-center gap-2.5">
            Tambah Aset Baru
            <span className="text-[11px] bg-[#3c8dbc] text-white px-2.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
              {formData.jenis_aset}
            </span>
            <small className="text-[13px] text-[#777] font-light hidden md:inline">
              Registrasi Fasilitas Bandara Mozes Kilangin
            </small>
          </h1>
          <p className="text-xs text-[#777] mt-0.5 md:hidden">
            Daftarkan fasilitas bandara ke dalam basis data aset daerah Kabupaten Mimika
          </p>
        </div>

        <Link
          href="/admin/aset"
          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-3.5 py-1.5 text-[12px] font-bold transition-colors flex items-center gap-1.5 shadow-2xs rounded-md"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Link>
      </header>

      <div className="bg-white shadow-sm border border-slate-200 rounded-lg overflow-hidden">
        
        {/* WIZARD HEADER STEPPER */}
        <div className="bg-[#f7f9fc] border-b border-[#d2d6de]">
          <div className="flex">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const isPast = activeTab > tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id > activeTab && !validateStep(activeTab)) return;
                    if (tab.id === 3 && !validateStep(1)) return;
                    setActiveTab(tab.id);
                  }}
                  className={`flex-1 py-3.5 px-3 sm:px-6 flex items-center justify-center gap-2.5 border-t-[3px] cursor-pointer transition-all
                    ${isActive
                      ? 'border-[#3c8dbc] bg-white text-[#3c8dbc]'
                      : isPast
                        ? 'border-[#00a65a] bg-emerald-50/40 text-[#00a65a]'
                        : 'border-transparent text-slate-500 hover:bg-slate-100/70'}`}
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition-colors
                    ${isActive ? 'bg-[#3c8dbc] text-white shadow-xs' : isPast ? 'bg-[#00a65a] text-white' : 'bg-slate-200 text-slate-600'}`}>
                    {isPast ? <CheckCircle className="w-4 h-4" /> : tab.id}
                  </div>
                  <div className="hidden sm:block text-left">
                    <div className="text-[10px] font-mono uppercase tracking-wider opacity-70">Langkah {tab.id}</div>
                    <div className="text-xs font-bold uppercase tracking-wider">{tab.title}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-7">
            
            {/* TAB 1: Informasi Dasar */}
            {activeTab === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-right-2 duration-200">
                <div className="space-y-4">
                  {/* 1. Kategori Jenis Aset (HANYA 3 PILIHAN) */}
                  <div className="bg-sky-50/60 p-4 border border-sky-200/80 rounded-xl space-y-2">
                    <label className="block text-[13px] font-bold text-slate-900">
                      Kategori / Jenis Fasilitas <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(['Hanggar', 'Apron', 'Ruangan'] as JenisAsetOption[]).map((cat) => {
                        const isSelected = formData.jenis_aset === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleChange({ target: { name: 'jenis_aset', value: cat } } as any)}
                            className={`py-2.5 px-3 text-xs font-bold rounded-lg border text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                              isSelected
                                ? 'bg-[#3c8dbc] text-white border-[#3c8dbc] shadow-sm'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-[#3c8dbc]/50 hover:bg-sky-50/40'
                            }`}
                          >
                            {cat === 'Hanggar' && <Building className="w-3.5 h-3.5" />}
                            {cat === 'Apron' && <Plane className="w-3.5 h-3.5" />}
                            {cat === 'Ruangan' && <DoorOpen className="w-3.5 h-3.5" />}
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Sistem MARS membagi pengelolaan fasilitas ke dalam 3 entitas utama: <strong>Hanggar</strong>, <strong>Apron</strong>, dan <strong>Ruangan</strong>.
                    </p>
                  </div>

                  {/* 2. Kode Aset */}
                  <div>
                    <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                      Asset ID / Kode Aset <span className="text-red-500">*</span>
                    </label>
                    <input 
                      required 
                      type="text" 
                      name="kode_aset" 
                      value={formData.kode_aset} 
                      onChange={handleChange} 
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-[#3c8dbc]/15 bg-white transition-all" 
                      placeholder={isHanggar ? "Contoh: TIM-HGR-01" : isApron ? "Contoh: TIM-APRN-01" : "Contoh: TIM-RMG-01"} 
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Identitas unik aset dalam inventaris bandara.</p>
                  </div>

                  {/* 3. Nama Aset */}
                  <div>
                    <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                      Nama Aset &amp; Fasilitas <span className="text-red-500">*</span>
                    </label>
                    <input 
                      required 
                      type="text" 
                      name="nama_aset" 
                      value={formData.nama_aset} 
                      onChange={handleChange} 
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-[#3c8dbc]/15 bg-white transition-all" 
                      placeholder={isHanggar ? "Contoh: Hanggar Mozes Kilangin" : isApron ? "Contoh: Apron Mozes Kilangin" : "Contoh: Ruang Kantor Terminal Keberangkatan"} 
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  {/* 4. Bandara */}
                  <div>
                    <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                      Bandara <span className="text-red-500">*</span>
                    </label>
                    <select 
                      required 
                      name="airport_id" 
                      value={formData.airport_id} 
                      onChange={handleChange} 
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-[#3c8dbc]/15 bg-white transition-all"
                    >
                      <option value="">-- Pilih Bandara --</option>
                      {(airports || []).map(airport => (
                        <option key={airport.id} value={airport.id}>
                          {airport.kode_bandara} - {airport.nama_bandara}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 5. Zona Bandara */}
                  <div>
                    <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                      Zona Bandara <span className="text-red-500">*</span>
                    </label>
                    <select 
                      required 
                      name="zone_id" 
                      value={formData.zone_id} 
                      onChange={handleChange} 
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-[#3c8dbc]/15 bg-white transition-all disabled:bg-slate-50" 
                      disabled={!formData.airport_id}
                    >
                      <option value="">-- Pilih Zona --</option>
                      {(filteredZones || []).map(zone => (
                        <option key={zone.id} value={zone.id}>
                          {zone.nama_zona} ({zone.kode_zona})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 6. Deskripsi Lokasi */}
                  <div>
                    <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                      Lokasi / Deskripsi Area <span className="text-red-500">*</span>
                    </label>
                    <input 
                      required 
                      type="text" 
                      name="lokasi" 
                      value={formData.lokasi} 
                      onChange={handleChange} 
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-[#3c8dbc]/15 bg-white transition-all" 
                      placeholder={isHanggar ? "Contoh: Sisi Timur Apron" : isApron ? "Contoh: Airside Mozes Kilangin" : "Contoh: Lantai 1, Terminal Penumpang"} 
                    />
                  </div>

                  {/* 7. Koordinat GIS */}
                  <div>
                    <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                      Koordinat GIS Spasial (Latitude, Longitude)
                    </label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        name="koordinat_gis" 
                        value={formData.koordinat_gis} 
                        onChange={handleChange} 
                        className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-[#3c8dbc]/15 bg-white transition-all" 
                        placeholder="Klik 'Pilih dari GIS' atau isi manual..." 
                      />
                      <button
                        type="button"
                        onClick={() => setShowGisPicker(true)}
                        className="px-4 py-2.5 rounded-lg bg-[#3c8dbc] hover:bg-[#357ca5] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-xs"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Pilih dari GIS
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Klik tombol Pilih dari GIS untuk menandai posisi {formData.jenis_aset} langsung di peta satelit.</p>
                  </div>
                </div>
              </div>
            )}

          {/* TAB 2: Dimensi & Pengelolaan */}
          {activeTab === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-right-2 duration-200">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[13px] font-bold text-[#333] mb-1">
                      Luas Area <span className="text-red-500">*</span>
                    </label>
                    <input 
                      required
                      type="number" 
                      step="0.01" 
                      name="luas" 
                      value={formData.luas} 
                      onChange={handleChange} 
                      className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] font-mono outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                      placeholder={isHanggar ? "2700" : isApron ? "5000" : "48"} 
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-[#333] mb-1">Satuan</label>
                    <input 
                      type="text" 
                      name="satuan" 
                      value={formData.satuan} 
                      onChange={handleChange} 
                      className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                      placeholder="m²" 
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Kapasitas Utama <span className="text-red-500">*</span>
                  </label>
                  <input 
                    required
                    type="text" 
                    name="kapasitas" 
                    value={formData.kapasitas} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                    placeholder={isHanggar ? "Contoh: 3 Pesawat Narrow Body" : isApron ? "Contoh: 4 Parking Stand Pesawat" : "Contoh: 10-12 Orang"} 
                  />
                  <p className="text-[11px] text-[#777] mt-0.5">Ringkasan kapasitas yang ditampilkan di kartu dashboard.</p>
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Dokumen Kepemilikan / Hak Pengelolaan
                  </label>
                  <input 
                    type="text" 
                    name="dokumen_kepemilikan" 
                    value={formData.dokumen_kepemilikan} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                    placeholder="Contoh: SHM-MZK-2023 atau Sertifikat Hak Pakai No. 12" 
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Kondisi Fisik Fasilitas <span className="text-red-500">*</span>
                  </label>
                  <select 
                    name="kondisi" 
                    value={formData.kondisi} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-white"
                  >
                    <option value="Baik">Baik (Siap Pakai)</option>
                    <option value="Rusak Ringan">Rusak Ringan (Dalam Pemeliharaan Rutin)</option>
                    <option value="Rusak Berat">Rusak Berat (Butuh Renovasi Besar)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Status Ketersediaan <span className="text-red-500">*</span>
                  </label>
                  <select 
                    name="status" 
                    value={formData.status} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-white"
                  >
                    {statusOptions.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#444] text-[13px] font-bold mb-1">
                    Pilih Master Tarif / Retribusi Perda (Opsional)
                  </label>
                  <select 
                    name="master_tariff_id" 
                    value={formData.master_tariff_id} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-white"
                  >
                    <option value="">-- Tidak Terhubung / Custom --</option>
                    {(activeTariffs || []).map(tariff => (
                      <option key={tariff.id} value={tariff.id}>
                        {tariff.kode_tarif} - {tariff.jenis_layanan} ({tariff.objek}) [Rp {parseInt(tariff.tarif as string).toLocaleString('id-ID')} / {tariff.satuan}]
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-[#777] mt-0.5">
                    Tarif retribusi standar yang digunakan saat tenant mengajukan permohonan sewa aset ini.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Spesifikasi Teknis Fasilitas (Berganti Dinamis) */}
          {activeTab === 3 && (
            <div className="animate-in fade-in slide-in-from-right-2 duration-200">
              
              {/* VARIANT A: SPESIFIKASI HANGGAR (Aviation Airside - Tertutup) */}
              {isHanggar && (
                <div>
                  <div className="bg-[#f0f7fb] p-4 sm:p-5 border-l-4 border-[#3c8dbc] mb-5">
                    <h4 className="font-bold text-[#3c8dbc] text-[15px] mb-1 flex items-center gap-2">
                      <Building className="w-4 h-4" /> Spesifikasi Fasilitas Hanggar Pesawat
                    </h4>
                    <p className="text-xs text-slate-600">
                      Lengkapi parameter teknis hanggar seperti dimensi pintu, suplai daya, kapasitas muat armada, dan kelengkapan bengkel/workshop.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 text-xs">
                    {HANGGAR_SPEC_FIELDS.map((field) => (
                      <div key={field.name} className={'fullSpan' in field && field.fullSpan ? 'md:col-span-3' : ''}>
                        <label className="block font-bold text-slate-700 mb-1">{field.label}</label>
                        <input
                          type="text"
                          name={field.name}
                          value={spesifikasiHanggar[field.name]}
                          onChange={handleSpesifikasiHanggarChange}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-[#3c8dbc]/15 bg-white transition-all"
                          placeholder={field.placeholder}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* VARIANT B: SPESIFIKASI APRON (Aviation Airside - Pelataran Terbuka) */}
              {isApron && (
                <div>
                  <div className="bg-[#f0f7fb] p-4 sm:p-5 border-l-4 border-[#3c8dbc] mb-5">
                    <h4 className="font-bold text-[#3c8dbc] text-[15px] mb-1 flex items-center gap-2">
                      <Plane className="w-4 h-4" /> Spesifikasi Fasilitas Apron (Pelataran Pesawat)
                    </h4>
                    <p className="text-xs text-slate-600">
                      Lengkapi data fisik pelataran terbuka pesawat seperti struktur perkerasan, jumlah parking stand, penerangan floodlight, dan aksesibilitas airside.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 text-xs">
                    {APRON_SPEC_FIELDS.map((field) => (
                      <div key={field.name}>
                        <label className="block font-bold text-slate-700 mb-1">{field.label}</label>
                        <input
                          type="text"
                          name={field.name}
                          value={spesifikasiApron[field.name]}
                          onChange={handleSpesifikasiApronChange}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-[#3c8dbc]/15 bg-white transition-all"
                          placeholder={field.placeholder}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* VARIANT C: SPESIFIKASI RUANGAN (Non-Aviation Landside / Terminal) */}
              {isRuangan && (
                <div>
                  <div className="bg-[#f0f7fb] p-4 sm:p-5 border-l-4 border-[#3c8dbc] mb-5">
                    <h4 className="font-bold text-[#3c8dbc] text-[15px] mb-1 flex items-center gap-2">
                      <DoorOpen className="w-4 h-4" /> Spesifikasi Fasilitas Ruangan Terminal &amp; Gedung
                    </h4>
                    <p className="text-xs text-slate-600">
                      Lengkapi data fasilitas gedung non-aviasi seperti fungsi ruangan, tipe fisik ruangan, ketersediaan AC, furnitur, dan akses jaringan internet.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Lokasi Zona Terminal</label>
                      <select 
                        name="lokasi_zona" 
                        value={spesifikasiRuangan.lokasi_zona} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="Di Dalam Terminal">Di Dalam Terminal</option>
                        <option value="Di Luar Terminal">Di Luar Terminal</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Tipe Ruangan</label>
                      <select 
                        name="tipe_ruangan" 
                        value={spesifikasiRuangan.tipe_ruangan} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="Tertutup">Tertutup (Full Partisi &amp; Pintu)</option>
                        <option value="Terbuka">Terbuka (Open Space / Selasar / Booth)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas AC</label>
                      <select 
                        name="fasilitas_ac" 
                        value={spesifikasiRuangan.fasilitas_ac ? 'true' : 'false'} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="true">Dengan AC (Tersedia)</option>
                        <option value="false">Tanpa AC</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas Listrik</label>
                      <input 
                        type="text" 
                        name="fasilitas_listrik" 
                        value={spesifikasiRuangan.fasilitas_listrik} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: 2.200 VA" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas Air</label>
                      <input 
                        type="text" 
                        name="fasilitas_air" 
                        value={spesifikasiRuangan.fasilitas_air} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: PAM atau -" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Koneksi Internet</label>
                      <select 
                        name="koneksi_internet" 
                        value={spesifikasiRuangan.koneksi_internet} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="Tersedia (LAN & WiFi)">Tersedia (LAN &amp; WiFi)</option>
                        <option value="Tersedia (LAN)">Tersedia (LAN)</option>
                        <option value="WiFi Terminal">WiFi Terminal</option>
                        <option value="WiFi Airside">WiFi Airside</option>
                        <option value="-">-</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Furniture</label>
                      <input 
                        type="text" 
                        name="furniture" 
                        value={spesifikasiRuangan.furniture} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Meja kerja, Kursi, Lemari arsip atau Space only" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Toilet</label>
                      <input 
                        type="text" 
                        name="toilet" 
                        value={spesifikasiRuangan.toilet} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: 1 Toilet atau Toilet Umum Terminal" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Keamanan</label>
                      <input 
                        type="text" 
                        name="keamanan" 
                        value={spesifikasiRuangan.keamanan} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: CCTV Koridor, Kunci Elektronik" 
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas Lainnya</label>
                      <input 
                        type="text" 
                        name="fasilitas_lainnya" 
                        value={spesifikasiRuangan.fasilitas_lainnya} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Akses Parkir Terminal, Dekat Gate Keberangkatan" 
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* WIZARD NAVIGATION FOOTER */}
          <div className="mt-8 flex justify-between pt-5 border-t border-slate-200">
            {activeTab > 1 ? (
              <button 
                type="button" 
                onClick={handlePrev} 
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold uppercase tracking-wider text-xs transition-colors flex items-center rounded-lg cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 mr-1.5" /> Sebelumnya
              </button>
            ) : (
              <Link 
                href="/admin/aset" 
                className="px-5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-xs transition-colors flex items-center rounded-lg"
              >
                Batal
              </Link>
            )}

            {activeTab < tabs.length ? (
              <button 
                type="button" 
                onClick={handleNext} 
                className="px-5 py-2.5 bg-[#3c8dbc] hover:bg-[#357ca5] text-white font-bold uppercase tracking-wider text-xs transition-colors flex items-center shadow-sm rounded-lg cursor-pointer"
              >
                Selanjutnya <ChevronRight className="w-4 h-4 ml-1.5" />
              </button>
            ) : (
              <button 
                type="submit" 
                disabled={loading} 
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase tracking-wider text-xs transition-colors flex items-center shadow-sm rounded-lg disabled:opacity-70 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                {loading ? 'Menyimpan...' : `Simpan Aset ${formData.jenis_aset}`}
              </button>
            )}
          </div>

        </form>
      </div>

      <GisCoordinatePickerModal
        isOpen={showGisPicker}
        initialCoord={formData.koordinat_gis}
        assetType={formData.jenis_aset}
        onClose={() => setShowGisPicker(false)}
        onSelect={(coord) => {
          setFormData((prev) => ({ ...prev, koordinat_gis: coord }));
          toast.success("Koordinat GIS berhasil dipilih!");
        }}
      />
    </div>
  );
}
