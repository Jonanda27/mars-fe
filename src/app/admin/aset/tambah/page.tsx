"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { assetService } from '@/services/assetService';
import toast from 'react-hot-toast';
import { 
  Building, Save, ArrowLeft, Loader2, ChevronRight, ChevronLeft, 
  MapPin, CheckCircle, Zap, Plane, ShieldCheck, Layers, DoorOpen
} from 'lucide-react';
import Link from 'next/link';
import { useAirportStore } from '@/store/useAirportStore';
import { useZoneStore } from '@/store/useZoneStore';
import { useTariffStore } from '@/store/useTariffStore';
import { JenisAsetOption } from '@/types/asset';

export default function TambahAsetPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(1);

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
    kapasitas_pesawat: '3 Pesawat Narrow Body (Boeing 737 / Airbus A320)',
    jenis_pesawat: 'Boeing 737, ATR 72, Twin Otter, Caravan, Helicopter',
    tinggi_bangunan: '20 Meter',
    pintu_hanggar: 'Motorized Sliding Door (Lebar 45m)',
    apron_connection: 'Akses Langsung ke Taxiway Alpha',
    fasilitas_listrik: '30.000 VA (3 Phase)',
    fasilitas_air: 'PAM & Sumur Bor',
    fire_safety: 'Hydrant, Fire Extinguisher, Smoke Detector, Foam Sprinkler',
    workshop: 'Tersedia 2 Ruang (200 m²)',
    office: 'Tersedia (1 Ruang Manager, 1 Staff)',
    storage: 'Gudang Suku Cadang (100 m²)',
    toilet: '4 Toilet Standar',
    fasilitas_lainnya: 'CCTV 24 Jam Terintegrasi'
  });

  // State Spesifikasi Apron (Aviation Airside - Pelataran Terbuka)
  const [spesifikasiApron, setSpesifikasiApron] = useState({
    kapasitas_parking_stand: '4 Parking Stand Pesawat (Stand 1 - Stand 4)',
    jenis_pesawat: 'Narrow Body (B737/A320), ATR 72, Twin Otter, Caravan, Helicopter',
    tipe_perkerasan: 'Rigid Pavement (PCN 70/R/C/W/T)',
    apron_connection: 'Akses Langsung ke Taxiway Alpha & Runway 12/30',
    penerangan: 'High-Mast Floodlight LED Apron & Edge Light',
    fasilitas_ground: 'Ground Power Unit (GPU) Area, Pushback Area, GSE Parking Staging',
    keamanan: 'Akses Terbatas Airside, CCTV 24 Jam, Pagar Perimeter Avsec',
    fire_safety: 'Akses Langsung PKP-PK Kategori 7, Hydrant Apron',
    fasilitas_listrik: '400 Hz Ground Power Supply & 220V Outlets',
    fasilitas_air: 'Hydrant Air Bersih Sisi Udara & Saluran Drainase Apron',
    fasilitas_lainnya: 'Marka Apron Standar ICAO Annex 14'
  });

  // State Spesifikasi Ruangan (Non-Aviation Landside / Terminal / Gedung)
  const [spesifikasiRuangan, setSpesifikasiRuangan] = useState({
    peruntukan_ruangan: 'Ruang Kantor / Administrasi',
    tipe_ruangan: 'Tertutup',
    lokasi_zona: 'Di Dalam Terminal',
    fasilitas_ac: 'Tersedia (AC Central)',
    fasilitas_listrik: '2.200 VA',
    fasilitas_air: 'Tersedia (PAM)',
    koneksi_internet: 'Tersedia (LAN & Wi-Fi)',
    furniture: 'Meja kerja, Kursi, Lemari arsip',
    toilet: 'Toilet Umum Terminal Terdekat',
    keamanan: 'CCTV Koridor, Kunci Elektronik / Smart Card, Smoke Detector',
    fasilitas_lainnya: 'Akses langsung parkir terminal & dekat gate keberangkatan'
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

  // Set default zona ketika bandara dipilih jika belum dipilih
  useEffect(() => {
    if (formData.airport_id && !formData.zone_id && zones && zones.length > 0) {
      const airportIdInt = parseInt(formData.airport_id);
      const matchingZones = zones.filter(z => z.airport_id === airportIdInt);
      if (matchingZones.length > 0) {
        setFormData(prev => ({ ...prev, zone_id: matchingZones[0].id.toString() }));
      }
    }
  }, [formData.airport_id, formData.zone_id, zones]);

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
    setSpesifikasiRuangan(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  // Helper untuk mengisi data simulasi sesuai jenis aset yang dipilih
  const handleFillDummy = () => {
    const mozes = (airports || []).find(a => a.kode_bandara === 'TIM' || (a.nama_bandara || '').toLowerCase().includes('mozes'));
    const airportId = mozes ? mozes.id.toString() : (airports[0]?.id?.toString() || '');

    const firstZone = (zones || []).find(z => z.airport_id === parseInt(airportId));
    const zoneId = firstZone ? firstZone.id.toString() : '';
    const randomNum = Math.floor(Math.random() * 900 + 100);

    if (formData.jenis_aset === 'Hanggar') {
      setFormData({
        kode_aset: `TIM-HGR-${randomNum}`,
        jenis_aset: 'Hanggar',
        nama_aset: `Hanggar Perawatan Armada Mozes ${randomNum}`,
        lokasi: 'Sisi Timur Apron, Bandara Mozes Kilangin',
        airport_id: airportId,
        zone_id: zoneId,
        koordinat_gis: '-4.529243, 136.885121',
        luas: '2700',
        satuan: 'm²',
        kapasitas: '3 Pesawat Narrow Body',
        kondisi: 'Baik',
        status: 'Available',
        master_tariff_id: '',
        dokumen_kepemilikan: 'SHM-UPBU-MZK-2023',
      });
      setSpesifikasiHanggar({
        kapasitas_pesawat: '3 Pesawat Narrow Body (Boeing 737 / Airbus A320)',
        jenis_pesawat: 'Boeing 737, ATR 72, Twin Otter, Caravan, Helicopter',
        tinggi_bangunan: '22 Meter',
        pintu_hanggar: 'Motorized Sliding Door (Lebar 45m)',
        apron_connection: 'Akses Langsung ke Taxiway Alpha',
        fasilitas_listrik: '30.000 VA (3 Phase)',
        fasilitas_air: 'PAM & Sumur Bor',
        fire_safety: 'Hydrant, Fire Extinguisher, Smoke Detector, Foam Sprinkler',
        workshop: 'Tersedia 2 Ruang (200 m²)',
        office: 'Tersedia (1 Ruang Manager, 1 Staff)',
        storage: 'Gudang Suku Cadang (100 m²)',
        toilet: '4 Toilet Standar',
        fasilitas_lainnya: 'CCTV 24 Jam Terintegrasi'
      });
    } else if (formData.jenis_aset === 'Apron') {
      setFormData({
        kode_aset: `TIM-APRN-${randomNum}`,
        jenis_aset: 'Apron',
        nama_aset: `Pelataran Parkir Apron Mozes ${randomNum}`,
        lokasi: 'Airside Sisi Selatan Runway, Bandara Mozes Kilangin',
        airport_id: airportId,
        zone_id: zoneId,
        koordinat_gis: '-4.528150, 136.887200',
        luas: '5000',
        satuan: 'm²',
        kapasitas: '4 Parking Stand Pesawat',
        kondisi: 'Baik',
        status: 'Available',
        master_tariff_id: '',
        dokumen_kepemilikan: 'HPL-KEMENHUB-UPBU-2022',
      });
      setSpesifikasiApron({
        kapasitas_parking_stand: '4 Parking Stand Pesawat (Stand 1 - Stand 4)',
        jenis_pesawat: 'Narrow Body (B737/A320), ATR 72, Twin Otter, Caravan, Helicopter',
        tipe_perkerasan: 'Rigid Pavement (PCN 70/R/C/W/T)',
        apron_connection: 'Akses Langsung ke Taxiway Alpha & Runway 12/30',
        penerangan: 'High-Mast Floodlight LED Apron & Edge Light',
        fasilitas_ground: 'Ground Power Unit (GPU) Area, Pushback Area, GSE Parking Staging',
        keamanan: 'Akses Terbatas Airside, CCTV 24 Jam, Pagar Perimeter Avsec',
        fire_safety: 'Akses Langsung PKP-PK Kategori 7, Hydrant Apron',
        fasilitas_listrik: '400 Hz Ground Power Supply & 220V Outlets',
        fasilitas_air: 'Hydrant Air Bersih Sisi Udara & Saluran Drainase Apron',
        fasilitas_lainnya: 'Marka Apron Standar ICAO Annex 14'
      });
    } else {
      setFormData({
        kode_aset: `TIM-RMG-${randomNum}`,
        jenis_aset: 'Ruangan',
        nama_aset: `Ruang Kantor Tenant Terminal ${randomNum}`,
        lokasi: 'Lantai 1, Terminal Keberangkatan Penumpang',
        airport_id: airportId,
        zone_id: zoneId,
        koordinat_gis: '-4.526800, 136.889100',
        luas: '48',
        satuan: 'm²',
        kapasitas: '10-12 Orang',
        kondisi: 'Baik',
        status: 'Available',
        master_tariff_id: '',
        dokumen_kepemilikan: 'SIP-GEDUNG-TERMINAL-2023',
      });
      setSpesifikasiRuangan({
        peruntukan_ruangan: 'Ruang Kantor / Administrasi',
        tipe_ruangan: 'Tertutup',
        lokasi_zona: 'Di Dalam Terminal',
        fasilitas_ac: 'Tersedia (AC Central)',
        fasilitas_listrik: '2.200 VA',
        fasilitas_air: 'Tersedia (PAM & Wastafel)',
        koneksi_internet: 'Tersedia (LAN & Wi-Fi)',
        furniture: 'Meja kerja, Kursi, Lemari arsip',
        toilet: 'Toilet Umum Terminal Terdekat',
        keamanan: 'CCTV Koridor, Kunci Elektronik / Smart Card, Smoke Detector',
        fasilitas_lainnya: 'Dekat Gate 1 Keberangkatan & Akses Parkir Terminal'
      });
    }

    toast.success(`Data dummy aset ${formData.jenis_aset} berhasil dimuat!`);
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
    { id: 1, title: 'Informasi Dasar', icon: Building },
    { id: 2, title: 'Dimensi & Pengelolaan', icon: MapPin },
    { id: 3, title: tab3Title, icon: CheckCircle }
  ];

  const handleNext = () => {
    if (activeTab < tabs.length) setActiveTab(activeTab + 1);
  };

  const handlePrev = () => {
    if (activeTab > 1) setActiveTab(activeTab - 1);
  };

  return (
    <div className="p-4 bg-[#ecf0f5] min-h-full font-sans">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 mb-4">
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-normal text-[#333] flex items-center gap-2">
            Tambah Aset Baru
            <span className="text-xs bg-[#3c8dbc] text-white px-2.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
              {formData.jenis_aset}
            </span>
          </h1>
          <p className="text-xs text-[#777] mt-0.5">
            Daftarkan fasilitas bandara ke dalam basis data aset daerah Kabupaten Mimika
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={handleFillDummy}
            type="button"
            className="bg-[#f39c12] hover:bg-[#e67e22] text-white px-3 py-1.5 text-[12px] font-bold transition-colors flex items-center shadow-2xs rounded-xs uppercase tracking-wider"
            title="Isi otomatis dengan data simulasi yang valid"
          >
            <Zap className="w-4 h-4 mr-1.5" /> Isi Data Simulasi {formData.jenis_aset}
          </button>
          <Link
            href="/admin/aset"
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-3 py-1.5 text-[12px] font-bold transition-colors flex items-center shadow-2xs rounded-xs"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Kembali
          </Link>
        </div>
      </header>

      <div className="bg-white shadow-sm border border-slate-200 rounded-xs overflow-hidden">
        
        {/* WIZARD HEADER STEPPER */}
        <div className="bg-[#f4f4f4] border-b border-[#d2d6de]">
          <div className="flex">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const isPast = activeTab > tab.id;
              return (
                <div 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 py-3.5 px-3 sm:px-6 flex flex-col items-center justify-center border-t-[3px] cursor-pointer transition-colors
                    ${isActive ? 'border-[#3c8dbc] bg-white text-[#3c8dbc]' : 'border-transparent text-gray-500 hover:bg-gray-100'}`}
                >
                  <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center mb-1.5 text-xs font-bold
                    ${isActive ? 'bg-[#3c8dbc] text-white' : isPast ? 'bg-[#00a65a] text-white' : 'bg-gray-300 text-gray-600'}`}>
                    {isPast ? <CheckCircle className="w-4 h-4" /> : tab.id}
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-center">{tab.title}</span>
                </div>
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
                <div className="bg-blue-50/50 p-3.5 border-l-4 border-[#3c8dbc] rounded-xs space-y-1">
                  <label className="block text-[13px] font-bold text-slate-900 mb-1">
                    Kategori / Jenis Fasilitas <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Hanggar', 'Apron', 'Ruangan'] as JenisAsetOption[]).map((cat) => {
                      const isSelected = formData.jenis_aset === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => handleChange({ target: { name: 'jenis_aset', value: cat } } as any)}
                          className={`py-2 px-3 text-xs font-bold rounded-xs border text-center transition-all flex items-center justify-center gap-1.5 ${
                            isSelected
                              ? 'bg-[#3c8dbc] text-white border-[#3c8dbc] shadow-xs'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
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
                  <p className="text-[11px] text-slate-500 mt-1">
                    Sistem MARS membagi pengelolaan fasilitas ke dalam 3 entitas utama: <strong>Hanggar</strong>, <strong>Apron</strong>, dan <strong>Ruangan</strong>.
                  </p>
                </div>

                {/* 2. Kode Aset */}
                <div>
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Asset ID / Kode Aset <span className="text-red-500">*</span>
                  </label>
                  <input 
                    required 
                    type="text" 
                    name="kode_aset" 
                    value={formData.kode_aset} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] font-mono outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                    placeholder={isHanggar ? "Contoh: TIM-HGR-01" : isApron ? "Contoh: TIM-APRN-01" : "Contoh: TIM-RMG-01"} 
                  />
                  <p className="text-[11px] text-[#777] mt-0.5">Identitas unik aset dalam inventaris bandara.</p>
                </div>

                {/* 3. Nama Aset */}
                <div>
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Nama Aset &amp; Fasilitas <span className="text-red-500">*</span>
                  </label>
                  <input 
                    required 
                    type="text" 
                    name="nama_aset" 
                    value={formData.nama_aset} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                    placeholder={isHanggar ? "Contoh: Hanggar Mozes Kilangin" : isApron ? "Contoh: Apron Mozes Kilangin" : "Contoh: Ruang Kantor Terminal Keberangkatan"} 
                  />
                </div>
              </div>
              
              <div className="space-y-4">
                {/* 4. Bandara */}
                <div>
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Bandara <span className="text-red-500">*</span>
                  </label>
                  <select 
                    required 
                    name="airport_id" 
                    value={formData.airport_id} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-white"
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
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Zona Bandara <span className="text-red-500">*</span>
                  </label>
                  <select 
                    required 
                    name="zone_id" 
                    value={formData.zone_id} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-white" 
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
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Lokasi / Deskripsi Area <span className="text-red-500">*</span>
                  </label>
                  <input 
                    required 
                    type="text" 
                    name="lokasi" 
                    value={formData.lokasi} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                    placeholder={isHanggar ? "Contoh: Sisi Timur Apron" : isApron ? "Contoh: Airside Mozes Kilangin" : "Contoh: Lantai 1, Terminal Penumpang"} 
                  />
                </div>

                {/* 7. Koordinat GIS */}
                <div>
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Koordinat GIS Spasial (Latitude, Longitude)
                  </label>
                  <input 
                    type="text" 
                    name="koordinat_gis" 
                    value={formData.koordinat_gis} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] font-mono outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                    placeholder="Contoh: -4.529243, 136.885121" 
                  />
                  <p className="text-[11px] text-[#777] mt-0.5">Digunakan untuk penempatan pin pada Peta Spasial GIS.</p>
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
                    placeholder="Contoh: SHM-UPBU-MZK-2023 atau Sertifikat Hak Pakai No. 12" 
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
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Kapasitas Armada Pesawat</label>
                      <input 
                        type="text" 
                        name="kapasitas_pesawat" 
                        value={spesifikasiHanggar.kapasitas_pesawat} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: 3 Pesawat Narrow Body (Boeing 737 / Airbus A320)" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jenis / Tipe Armada yang Diterima</label>
                      <input 
                        type="text" 
                        name="jenis_pesawat" 
                        value={spesifikasiHanggar.jenis_pesawat} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Boeing 737, ATR 72, Twin Otter, Caravan, Helicopter" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Tinggi Bangunan (Clear Height)</label>
                      <input 
                        type="text" 
                        name="tinggi_bangunan" 
                        value={spesifikasiHanggar.tinggi_bangunan} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: 20 Meter" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pintu Hanggar (Tipe &amp; Lebar)</label>
                      <input 
                        type="text" 
                        name="pintu_hanggar" 
                        value={spesifikasiHanggar.pintu_hanggar} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Motorized Sliding Door (Lebar 45m)" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Akses Apron / Koneksi Taxiway</label>
                      <input 
                        type="text" 
                        name="apron_connection" 
                        value={spesifikasiHanggar.apron_connection} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Akses Langsung ke Taxiway Alpha" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas Daya Listrik</label>
                      <input 
                        type="text" 
                        name="fasilitas_listrik" 
                        value={spesifikasiHanggar.fasilitas_listrik} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: 30.000 VA (3 Phase)" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Suplai Air Bersih</label>
                      <input 
                        type="text" 
                        name="fasilitas_air" 
                        value={spesifikasiHanggar.fasilitas_air} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: PAM & Sumur Bor" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fire Safety &amp; Pemadam Kebakaran</label>
                      <input 
                        type="text" 
                        name="fire_safety" 
                        value={spesifikasiHanggar.fire_safety} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Hydrant, Fire Extinguisher, Smoke Detector, Foam Sprinkler" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Bengkel / Workshop</label>
                      <input 
                        type="text" 
                        name="workshop" 
                        value={spesifikasiHanggar.workshop} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Tersedia 2 Ruang (200 m²)" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Ruang Office Internal</label>
                      <input 
                        type="text" 
                        name="office" 
                        value={spesifikasiHanggar.office} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Tersedia (1 Ruang Manager, 1 Staff)" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Gudang / Ruang Penyimpanan</label>
                      <input 
                        type="text" 
                        name="storage" 
                        value={spesifikasiHanggar.storage} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Gudang Suku Cadang (100 m²)" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas Toilet</label>
                      <input 
                        type="text" 
                        name="toilet" 
                        value={spesifikasiHanggar.toilet} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: 4 Toilet Standar" 
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas &amp; Catatan Pendukung Lainnya</label>
                      <input 
                        type="text" 
                        name="fasilitas_lainnya" 
                        value={spesifikasiHanggar.fasilitas_lainnya} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: CCTV 24 Jam Terintegrasi, Ground Power Supply Ready, Kompresor Angin" 
                      />
                    </div>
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

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Kapasitas Parking Stand Pesawat</label>
                      <input 
                        type="text" 
                        name="kapasitas_parking_stand" 
                        value={spesifikasiApron.kapasitas_parking_stand} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: 4 Parking Stand Pesawat (Stand 1 - Stand 4)" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jenis / Tipe Armada yang Diterima</label>
                      <input 
                        type="text" 
                        name="jenis_pesawat" 
                        value={spesifikasiApron.jenis_pesawat} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Narrow Body (B737/A320), ATR 72, Twin Otter, Caravan, Helicopter" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Tipe &amp; Kekuatan Perkerasan (PCN)</label>
                      <input 
                        type="text" 
                        name="tipe_perkerasan" 
                        value={spesifikasiApron.tipe_perkerasan} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Rigid Pavement (PCN 70/R/C/W/T)" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Akses Taxiway &amp; Runway Connection</label>
                      <input 
                        type="text" 
                        name="apron_connection" 
                        value={spesifikasiApron.apron_connection} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Akses Langsung ke Taxiway Alpha & Runway 12/30" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Penerangan Apron (Floodlight)</label>
                      <input 
                        type="text" 
                        name="penerangan" 
                        value={spesifikasiApron.penerangan} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: High-Mast Floodlight LED Apron & Edge Light" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas &amp; Area Ground Support (GSE)</label>
                      <input 
                        type="text" 
                        name="fasilitas_ground" 
                        value={spesifikasiApron.fasilitas_ground} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: GPU Area, Pushback Area, GSE Parking Staging" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pengamanan &amp; Pengawasan Sisi Udara</label>
                      <input 
                        type="text" 
                        name="keamanan" 
                        value={spesifikasiApron.keamanan} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Akses Terbatas Airside, CCTV 24 Jam, Pagar Avsec" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fire Safety (Akses PKP-PK)</label>
                      <input 
                        type="text" 
                        name="fire_safety" 
                        value={spesifikasiApron.fire_safety} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Akses Langsung PKP-PK Kategori 7, Hydrant Apron" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pasokan Listrik Operasional</label>
                      <input 
                        type="text" 
                        name="fasilitas_listrik" 
                        value={spesifikasiApron.fasilitas_listrik} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: 400 Hz Ground Power Supply & 220V Outlets" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Suplai Air &amp; Sistem Drainase</label>
                      <input 
                        type="text" 
                        name="fasilitas_air" 
                        value={spesifikasiApron.fasilitas_air} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Hydrant Air Bersih Sisi Udara & Saluran Drainase Apron" 
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">Marka &amp; Fasilitas Pendukung Lainnya</label>
                      <input 
                        type="text" 
                        name="fasilitas_lainnya" 
                        value={spesifikasiApron.fasilitas_lainnya} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Marka Apron Standar ICAO Annex 14, Wheel Chocks & Safety Cones Ready" 
                      />
                    </div>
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
                      <label className="block font-bold text-slate-700 mb-1">Peruntukan / Fungsi Ruangan</label>
                      <select 
                        name="peruntukan_ruangan" 
                        value={spesifikasiRuangan.peruntukan_ruangan} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="Ruang Kantor / Administrasi">Ruang Kantor / Administrasi</option>
                        <option value="Counter Check-in & Customer Service">Counter Check-in &amp; Layanan Tiket</option>
                        <option value="Lounge / Ruang Tunggu VIP">Lounge / Ruang Tunggu VIP</option>
                        <option value="Area Selasar Komersil / Booth">Area Komersil / Booth Stand Usaha</option>
                        <option value="Ruang Arsip & Logistik">Ruang Arsip &amp; Logistik</option>
                        <option value="Gudang Kargo Luar Terminal">Gudang Kargo Luar Terminal</option>
                        <option value="Kios Komersil Luar Terminal">Kios Komersil Luar Terminal</option>
                        <option value="Shelter Operasional Lapangan">Shelter Operasional Lapangan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Bentuk Fisik Ruangan</label>
                      <select 
                        name="tipe_ruangan" 
                        value={spesifikasiRuangan.tipe_ruangan} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="Tertutup">Tertutup (Full Partisi &amp; Pintu)</option>
                        <option value="Terbuka">Terbuka (Open Space / Selasar / Booth)</option>
                        <option value="Semi-Terbuka">Semi-Terbuka (Partisi Sebagian)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Letak / Zona Bangunan</label>
                      <select 
                        name="lokasi_zona" 
                        value={spesifikasiRuangan.lokasi_zona} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="Di Dalam Terminal">Di Dalam Gedung Terminal</option>
                        <option value="Di Luar Terminal">Di Luar Gedung Terminal</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pendingin Ruangan (AC)</label>
                      <select 
                        name="fasilitas_ac" 
                        value={spesifikasiRuangan.fasilitas_ac} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="Tersedia (AC Central)">Tersedia (AC Central Terminal)</option>
                        <option value="Tersedia (AC Split)">Tersedia (AC Split Mandiri)</option>
                        <option value="Tidak Ada / Kipas Angin">Tidak Ada / Ventilasi Exhaust Fan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Daya Listrik Ruangan</label>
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
                      <label className="block font-bold text-slate-700 mb-1">Koneksi Internet &amp; Jaringan</label>
                      <select 
                        name="koneksi_internet" 
                        value={spesifikasiRuangan.koneksi_internet} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="Tersedia (LAN & Wi-Fi)">Tersedia (Kabel LAN &amp; Wi-Fi)</option>
                        <option value="Tersedia (LAN)">Tersedia (Kabel LAN Saja)</option>
                        <option value="WiFi Terminal">Wi-Fi Publik Terminal</option>
                        <option value="-">Tidak Ada Jaringan Khusus</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Suplai Air &amp; Wastafel</label>
                      <input 
                        type="text" 
                        name="fasilitas_air" 
                        value={spesifikasiRuangan.fasilitas_air} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: PAM & Wastafel Dalam atau -" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas Toilet</label>
                      <select 
                        name="toilet" 
                        value={spesifikasiRuangan.toilet} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-white"
                      >
                        <option value="1 Toilet Pribadi">1 Toilet Pribadi di Dalam</option>
                        <option value="2 Toilet">2 Toilet di Dalam</option>
                        <option value="Toilet Umum Terminal">Toilet Umum Gedung Terminal</option>
                        <option value="Toilet Portabel Terdekat">Toilet Portabel Terdekat</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Kelengkapan Furnitur</label>
                      <input 
                        type="text" 
                        name="furniture" 
                        value={spesifikasiRuangan.furniture} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Meja kerja, Kursi, Lemari arsip atau Space Only" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Sistem Keamanan &amp; Akses</label>
                      <input 
                        type="text" 
                        name="keamanan" 
                        value={spesifikasiRuangan.keamanan} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: CCTV Koridor, Kunci Elektronik / Smart Card, Smoke Detector" 
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">Aksesibilitas &amp; Keunggulan Lokasi</label>
                      <input 
                        type="text" 
                        name="fasilitas_lainnya" 
                        value={spesifikasiRuangan.fasilitas_lainnya} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#3c8dbc] bg-slate-50/50 focus:bg-white" 
                        placeholder="Contoh: Dekat Gate 1 Keberangkatan, Lalu lintas penumpang ramai, Akses loading dock kargo" 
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
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold uppercase tracking-wider text-xs transition-colors flex items-center shadow-2xs rounded-xs"
              >
                <ChevronLeft className="w-4 h-4 mr-1.5" /> Sebelumnya
              </button>
            ) : (
              <Link 
                href="/admin/aset" 
                className="px-5 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-600 font-bold uppercase tracking-wider text-xs transition-colors flex items-center shadow-2xs rounded-xs"
              >
                Batal
              </Link>
            )}

            {activeTab < tabs.length ? (
              <button 
                type="button" 
                onClick={handleNext} 
                className="px-5 py-2 bg-[#3c8dbc] hover:bg-[#367fa9] text-white font-bold uppercase tracking-wider text-xs transition-colors flex items-center shadow-2xs rounded-xs"
              >
                Selanjutnya <ChevronRight className="w-4 h-4 ml-1.5" />
              </button>
            ) : (
              <button 
                type="submit" 
                disabled={loading} 
                className="px-6 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white font-bold uppercase tracking-wider text-xs transition-colors flex items-center shadow-sm rounded-xs disabled:opacity-70"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                {loading ? 'Menyimpan...' : `Simpan Aset ${formData.jenis_aset}`}
              </button>
            )}
          </div>

        </form>
      </div>
    </div>
  );
}
