"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { assetService } from '@/services/assetService';
import { 
  Building, Save, ArrowLeft, Loader2, ChevronRight, ChevronLeft, 
  MapPin, CheckCircle, Plane, DoorOpen 
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useAirportStore } from '@/store/useAirportStore';
import { useZoneStore } from '@/store/useZoneStore';
import { useTariffStore } from '@/store/useTariffStore';
import { JenisAsetOption } from '@/types/asset';

export default function EditAsetPage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params as { id: string };

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(1);

  const { airports, fetchAirports } = useAirportStore();
  const { zones, fetchZones } = useZoneStore();
  const { tariffs, fetchTariffs } = useTariffStore();

  useEffect(() => {
    fetchAirports();
    fetchZones();
    fetchTariffs();
  }, [fetchAirports, fetchZones, fetchTariffs]);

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

  // State Spesifikasi Hanggar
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

  // State Spesifikasi Apron
  const [spesifikasiApron, setSpesifikasiApron] = useState({
    kapasitas_parking_stand: '',
    jenis_pesawat: '',
    tipe_perkerasan: '',
    apron_connection: '',
    penerangan: '',
    fasilitas_ground: '',
    keamanan: '',
    fire_safety: '',
    fasilitas_listrik: '',
    fasilitas_air: '',
    fasilitas_lainnya: ''
  });

  // State Spesifikasi Ruangan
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
    fasilitas_lainnya: ''
  });

  useEffect(() => {
    if (id) {
      setLoading(true);
      assetService.getAssetById(parseInt(id)).then(data => {
        // Normalisasi jenis_aset ke salah satu dari 3 kategori resmi
        let ja: JenisAsetOption = 'Hanggar';
        const rawJa = (data.jenis_aset || '').toLowerCase();
        if (rawJa.includes('apron')) {
          ja = 'Apron';
        } else if (rawJa.includes('ruang') || rawJa.includes('kios') || rawJa.includes('gudang') || rawJa.includes('lahan') || rawJa.includes('konter')) {
          ja = 'Ruangan';
        } else {
          ja = 'Hanggar';
        }

        setFormData({
          kode_aset: data.kode_aset || '',
          jenis_aset: ja,
          nama_aset: data.nama_aset || '',
          lokasi: data.lokasi || '',
          airport_id: data.airport_id ? data.airport_id.toString() : '',
          zone_id: data.zone_id ? data.zone_id.toString() : '',
          koordinat_gis: data.koordinat_gis || '',
          luas: data.luas ? data.luas.toString() : '',
          satuan: data.satuan || 'm²',
          kapasitas: data.kapasitas || '',
          kondisi: data.kondisi || 'Baik',
          status: data.status || 'Available',
          master_tariff_id: data.master_tariff_id ? data.master_tariff_id.toString() : '',
          dokumen_kepemilikan: data.dokumen_kepemilikan || '',
        });
        
        if (data.spesifikasi_detail) {
          const detail = typeof data.spesifikasi_detail === 'string' 
            ? JSON.parse(data.spesifikasi_detail) 
            : data.spesifikasi_detail;

          if (ja === 'Hanggar') {
            setSpesifikasiHanggar(prev => ({ ...prev, ...detail }));
          } else if (ja === 'Apron') {
            setSpesifikasiApron(prev => ({ ...prev, ...detail }));
          } else {
            setSpesifikasiRuangan(prev => ({ ...prev, ...detail }));
          }
        }
        setLoading(false);
      }).catch(err => {
        console.error(err);
        toast.error('Gagal memuat data aset');
        setLoading(false);
      });
    }
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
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
    setSaving(true);
    try {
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

      await assetService.updateAsset(parseInt(id), payload);
      toast.success('Data aset berhasil diperbarui!');
      router.push('/admin/aset');
    } catch (error: any) {
      toast.error('Gagal mengupdate aset: ' + (error.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const isHanggar = formData.jenis_aset === 'Hanggar';
  const isApron = formData.jenis_aset === 'Apron';
  const isRuangan = formData.jenis_aset === 'Ruangan';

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

  const activeTariffs = (tariffs || []).filter(t => t.status === 'Active');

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

  if (loading) {
    return (
      <div className="p-12 bg-[#ecf0f5] min-h-[calc(100vh-60px)] flex flex-col justify-center items-center text-[#777]">
        <Loader2 className="w-10 h-10 animate-spin text-[#3c8dbc] mb-3" />
        <p className="font-bold text-sm">Memuat Formulir Edit Aset...</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-[#ecf0f5] min-h-full font-sans">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 mb-4">
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-normal text-[#333] flex items-center gap-2">
            Edit Data Aset
            <span className="text-xs bg-[#f39c12] text-white px-2.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
              {formData.kode_aset} ({formData.jenis_aset})
            </span>
          </h1>
          <p className="text-xs text-[#777] mt-0.5">
            Perbarui parameter aset &amp; spesifikasi teknis fasilitas daerah
          </p>
        </div>

        <Link
          href="/admin/aset"
          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-3 py-1.5 text-[12px] font-bold transition-colors flex items-center shadow-2xs rounded-xs"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Kembali
        </Link>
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
                    ${isActive ? 'border-[#f39c12] bg-white text-[#f39c12]' : 'border-transparent text-gray-500 hover:bg-gray-100'}`}
                >
                  <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center mb-1.5 text-xs font-bold
                    ${isActive ? 'bg-[#f39c12] text-white' : isPast ? 'bg-[#00a65a] text-white' : 'bg-gray-300 text-gray-600'}`}>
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
                <div className="bg-amber-50/50 p-3.5 border-l-4 border-[#f39c12] rounded-xs space-y-1">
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
                              ? 'bg-[#f39c12] text-white border-[#f39c12] shadow-xs'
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] font-mono outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                  />
                  <p className="text-[11px] text-[#777] mt-0.5">Kode unik aset di sistem bandara.</p>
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-white"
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-white" 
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

                {/* 6. Lokasi */}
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                  />
                </div>

                {/* 7. Koordinat GIS */}
                <div>
                  <label className="block text-[13px] font-bold text-[#333] mb-1">
                    Koordinat GIS Spasial
                  </label>
                  <input 
                    type="text" 
                    name="koordinat_gis" 
                    value={formData.koordinat_gis} 
                    onChange={handleChange} 
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] font-mono outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                  />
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
                      className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] font-mono outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-[#333] mb-1">Satuan</label>
                    <input 
                      type="text" 
                      name="satuan" 
                      value={formData.satuan} 
                      onChange={handleChange} 
                      className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                  />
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-white"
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-white"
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
                    className="w-full border border-[#d2d6de] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#f39c12] bg-white"
                  >
                    <option value="">-- Tidak Terhubung / Custom --</option>
                    {(activeTariffs || []).map(tariff => (
                      <option key={tariff.id} value={tariff.id}>
                        {tariff.kode_tarif} - {tariff.jenis_layanan} ({tariff.objek}) [Rp {parseInt(tariff.tarif as string).toLocaleString('id-ID')} / {tariff.satuan}]
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Spesifikasi Teknis Fasilitas */}
          {activeTab === 3 && (
            <div className="animate-in fade-in slide-in-from-right-2 duration-200">
              
              {/* VARIANT A: SPESIFIKASI HANGGAR */}
              {isHanggar && (
                <div>
                  <div className="bg-[#fcf8e3] p-4 sm:p-5 border-l-4 border-[#f39c12] mb-5">
                    <h4 className="font-bold text-[#c09853] text-[15px] mb-1 flex items-center gap-2">
                      <Building className="w-4 h-4" /> Spesifikasi Fasilitas Hanggar Pesawat
                    </h4>
                    <p className="text-xs text-slate-600">
                      Perbarui parameter teknis hanggar seperti dimensi pintu, suplai daya, kapasitas muat armada, dan kelengkapan bengkel/workshop.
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
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jenis / Tipe Armada yang Diterima</label>
                      <input 
                        type="text" 
                        name="jenis_pesawat" 
                        value={spesifikasiHanggar.jenis_pesawat} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Tinggi Bangunan (Clear Height)</label>
                      <input 
                        type="text" 
                        name="tinggi_bangunan" 
                        value={spesifikasiHanggar.tinggi_bangunan} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pintu Hanggar (Tipe &amp; Lebar)</label>
                      <input 
                        type="text" 
                        name="pintu_hanggar" 
                        value={spesifikasiHanggar.pintu_hanggar} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Akses Apron / Koneksi Taxiway</label>
                      <input 
                        type="text" 
                        name="apron_connection" 
                        value={spesifikasiHanggar.apron_connection} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas Daya Listrik</label>
                      <input 
                        type="text" 
                        name="fasilitas_listrik" 
                        value={spesifikasiHanggar.fasilitas_listrik} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Suplai Air Bersih</label>
                      <input 
                        type="text" 
                        name="fasilitas_air" 
                        value={spesifikasiHanggar.fasilitas_air} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fire Safety &amp; Pemadam Kebakaran</label>
                      <input 
                        type="text" 
                        name="fire_safety" 
                        value={spesifikasiHanggar.fire_safety} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Bengkel / Workshop</label>
                      <input 
                        type="text" 
                        name="workshop" 
                        value={spesifikasiHanggar.workshop} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Ruang Office Internal</label>
                      <input 
                        type="text" 
                        name="office" 
                        value={spesifikasiHanggar.office} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Gudang / Ruang Penyimpanan</label>
                      <input 
                        type="text" 
                        name="storage" 
                        value={spesifikasiHanggar.storage} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas Toilet</label>
                      <input 
                        type="text" 
                        name="toilet" 
                        value={spesifikasiHanggar.toilet} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas &amp; Catatan Pendukung Lainnya</label>
                      <input 
                        type="text" 
                        name="fasilitas_lainnya" 
                        value={spesifikasiHanggar.fasilitas_lainnya} 
                        onChange={handleSpesifikasiHanggarChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* VARIANT B: SPESIFIKASI APRON */}
              {isApron && (
                <div>
                  <div className="bg-[#fcf8e3] p-4 sm:p-5 border-l-4 border-[#f39c12] mb-5">
                    <h4 className="font-bold text-[#c09853] text-[15px] mb-1 flex items-center gap-2">
                      <Plane className="w-4 h-4" /> Spesifikasi Fasilitas Apron (Pelataran Pesawat)
                    </h4>
                    <p className="text-xs text-slate-600">
                      Perbarui data fisik pelataran terbuka pesawat seperti struktur perkerasan, jumlah parking stand, penerangan floodlight, dan aksesibilitas airside.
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
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jenis / Tipe Armada yang Diterima</label>
                      <input 
                        type="text" 
                        name="jenis_pesawat" 
                        value={spesifikasiApron.jenis_pesawat} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Tipe &amp; Kekuatan Perkerasan (PCN)</label>
                      <input 
                        type="text" 
                        name="tipe_perkerasan" 
                        value={spesifikasiApron.tipe_perkerasan} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Akses Taxiway &amp; Runway Connection</label>
                      <input 
                        type="text" 
                        name="apron_connection" 
                        value={spesifikasiApron.apron_connection} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Penerangan Apron (Floodlight)</label>
                      <input 
                        type="text" 
                        name="penerangan" 
                        value={spesifikasiApron.penerangan} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas &amp; Area Ground Support (GSE)</label>
                      <input 
                        type="text" 
                        name="fasilitas_ground" 
                        value={spesifikasiApron.fasilitas_ground} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pengamanan &amp; Pengawasan Sisi Udara</label>
                      <input 
                        type="text" 
                        name="keamanan" 
                        value={spesifikasiApron.keamanan} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fire Safety (Akses PKP-PK)</label>
                      <input 
                        type="text" 
                        name="fire_safety" 
                        value={spesifikasiApron.fire_safety} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pasokan Listrik Operasional</label>
                      <input 
                        type="text" 
                        name="fasilitas_listrik" 
                        value={spesifikasiApron.fasilitas_listrik} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Suplai Air &amp; Sistem Drainase</label>
                      <input 
                        type="text" 
                        name="fasilitas_air" 
                        value={spesifikasiApron.fasilitas_air} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">Marka &amp; Fasilitas Pendukung Lainnya</label>
                      <input 
                        type="text" 
                        name="fasilitas_lainnya" 
                        value={spesifikasiApron.fasilitas_lainnya} 
                        onChange={handleSpesifikasiApronChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* VARIANT C: SPESIFIKASI RUANGAN */}
              {isRuangan && (
                <div>
                  <div className="bg-[#fcf8e3] p-4 sm:p-5 border-l-4 border-[#f39c12] mb-5">
                    <h4 className="font-bold text-[#c09853] text-[15px] mb-1 flex items-center gap-2">
                      <DoorOpen className="w-4 h-4" /> Spesifikasi Fasilitas Ruangan Terminal &amp; Gedung
                    </h4>
                    <p className="text-xs text-slate-600">
                      Perbarui data fasilitas gedung non-aviasi seperti fungsi ruangan, tipe fisik ruangan, ketersediaan AC, furnitur, dan akses jaringan internet.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Peruntukan / Fungsi Ruangan</label>
                      <select 
                        name="peruntukan_ruangan" 
                        value={spesifikasiRuangan.peruntukan_ruangan} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-white"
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
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-white"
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
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-white"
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
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-white"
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
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Koneksi Internet &amp; Jaringan</label>
                      <select 
                        name="koneksi_internet" 
                        value={spesifikasiRuangan.koneksi_internet} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-white"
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
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fasilitas Toilet</label>
                      <select 
                        name="toilet" 
                        value={spesifikasiRuangan.toilet} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-white"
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
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Sistem Keamanan &amp; Akses</label>
                      <input 
                        type="text" 
                        name="keamanan" 
                        value={spesifikasiRuangan.keamanan} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">Aksesibilitas &amp; Keunggulan Lokasi</label>
                      <input 
                        type="text" 
                        name="fasilitas_lainnya" 
                        value={spesifikasiRuangan.fasilitas_lainnya} 
                        onChange={handleSpesifikasiRuanganChange} 
                        className="w-full border border-[#d2d6de] px-3 py-2 text-xs outline-none focus:border-[#f39c12] bg-slate-50/50 focus:bg-white" 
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
                onClick={() => setActiveTab(activeTab - 1)} 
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
                onClick={() => setActiveTab(activeTab + 1)} 
                className="px-5 py-2 bg-[#f39c12] hover:bg-[#e08e0b] text-white font-bold uppercase tracking-wider text-xs transition-colors flex items-center shadow-2xs rounded-xs"
              >
                Selanjutnya <ChevronRight className="w-4 h-4 ml-1.5" />
              </button>
            ) : (
              <button 
                type="submit" 
                disabled={saving} 
                className="px-6 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white font-bold uppercase tracking-wider text-xs transition-colors flex items-center shadow-sm rounded-xs disabled:opacity-70"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                {saving ? 'Menyimpan Perubahan...' : `Simpan Perubahan Aset`}
              </button>
            )}
          </div>

        </form>
      </div>
    </div>
  );
}
