"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { assetService } from '@/services/assetService';
import { Asset } from '@/types/asset';
import { 
  MapPin, Plus, Edit, Trash2, Search, Loader2, 
  Building, Plane, DoorOpen, Layers 
} from 'lucide-react';
import toast from 'react-hot-toast';
import StatusBadge from '@/components/StatusBadge';
import { useConfirmDialog } from '@/components/ConfirmModal';

export default function MasterAsetPage() {
  const { askConfirm, confirmDialog } = useConfirmDialog();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'All' | 'Hanggar' | 'Apron' | 'Ruangan'>('All'); 
  const [searchTerm, setSearchTerm] = useState('');

  const fetchAssets = async () => {
    try {
      setLoading(true);
      const data = await assetService.getAssets();
      setAssets(data || []);
    } catch (error) {
      console.error('Error fetching assets:', error);
      toast.error('Gagal memuat daftar aset');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleDelete = async (id: number, kode: string) => {
    const confirmed = await askConfirm({
      title: 'Konfirmasi Hapus Aset',
      message: `Apakah Anda yakin ingin menghapus aset ${kode}?`,
      confirmText: 'Ya, Hapus',
      variant: 'danger',
    });
    if (confirmed) {
      try {
        await assetService.deleteAsset(id);
        toast.success(`Aset ${kode} berhasil dihapus`);
        fetchAssets();
      } catch (error) {
        console.error('Error deleting asset:', error);
        toast.error('Gagal menghapus aset');
      }
    }
  };

  const filteredAssets = useMemo(() => {
    return assets.filter(a => {
      // Normalisasi jenis aset untuk kategori legacy jika ada
      const rawCat = (a.jenis_aset || '').toLowerCase();
      let cat = 'Ruangan';
      if (rawCat.includes('apron')) cat = 'Apron';
      else if (rawCat.includes('hanggar')) cat = 'Hanggar';

      const matchType = filterType === 'All' ? true : cat === filterType;
      const term = searchTerm.toLowerCase().trim();
      const matchSearch = !term || 
        (a.kode_aset || '').toLowerCase().includes(term) ||
        (a.nama_aset || '').toLowerCase().includes(term) ||
        (a.lokasi || '').toLowerCase().includes(term) ||
        (a.kapasitas || '').toLowerCase().includes(term);

      return matchType && matchSearch;
    });
  }, [assets, filterType, searchTerm]);

  // Statistik Ringkas per Kategori
  const stats = useMemo(() => {
    let hanggar = 0;
    let apron = 0;
    let ruangan = 0;
    assets.forEach(a => {
      const j = (a.jenis_aset || '').toLowerCase();
      if (j.includes('hanggar')) hanggar++;
      else if (j.includes('apron')) apron++;
      else ruangan++;
    });
    return { hanggar, apron, ruangan, total: assets.length };
  }, [assets]);

  return (
    <div className="p-4 bg-[#ecf0f5] min-h-full font-sans">
      <header className="flex justify-between items-end mb-4">
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-normal text-[#333] flex items-center gap-2">
            Master Data Aset &amp; Fasilitas
            <small className="text-[14px] text-[#777] font-light">Kelola Fasilitas Bandara Mozes Kilangin</small>
          </h1>
        </div>
        <div className="text-[12px] text-[#777] hidden sm:flex items-center bg-[#ecf0f5] p-1 font-mono">
          <span className="mr-1">Admin</span> / <span className="ml-1 font-medium text-slate-800">Data Aset</span>
        </div>
      </header>

      {/* Ringkasan 3 Kategori Aset */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
        <button 
          type="button"
          onClick={() => setFilterType('All')}
          className={`p-3 text-left border rounded-xs transition-all flex items-center justify-between ${
            filterType === 'All' ? 'bg-white border-[#3c8dbc] shadow-xs' : 'bg-slate-50 border-slate-200 hover:bg-white'
          }`}
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Semua Aset</span>
            <span className="text-lg font-bold font-mono text-slate-800">{stats.total} Fasilitas</span>
          </div>
          <Layers className="w-5 h-5 text-slate-400" />
        </button>

        <button 
          type="button"
          onClick={() => setFilterType('Hanggar')}
          className={`p-3 text-left border rounded-xs transition-all flex items-center justify-between ${
            filterType === 'Hanggar' ? 'bg-white border-[#3c8dbc] shadow-xs' : 'bg-slate-50 border-slate-200 hover:bg-white'
          }`}
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block">Hanggar Pesawat</span>
            <span className="text-lg font-bold font-mono text-slate-800">{stats.hanggar} Unit</span>
          </div>
          <Building className="w-5 h-5 text-blue-500" />
        </button>

        <button 
          type="button"
          onClick={() => setFilterType('Apron')}
          className={`p-3 text-left border rounded-xs transition-all flex items-center justify-between ${
            filterType === 'Apron' ? 'bg-white border-indigo-500 shadow-xs' : 'bg-slate-50 border-slate-200 hover:bg-white'
          }`}
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 block">Pelataran Apron</span>
            <span className="text-lg font-bold font-mono text-slate-800">{stats.apron} Fasilitas</span>
          </div>
          <Plane className="w-5 h-5 text-indigo-500" />
        </button>

        <button 
          type="button"
          onClick={() => setFilterType('Ruangan')}
          className={`p-3 text-left border rounded-xs transition-all flex items-center justify-between ${
            filterType === 'Ruangan' ? 'bg-white border-emerald-500 shadow-xs' : 'bg-slate-50 border-slate-200 hover:bg-white'
          }`}
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 block">Ruangan &amp; Kantor</span>
            <span className="text-lg font-bold font-mono text-slate-800">{stats.ruangan} Ruangan</span>
          </div>
          <DoorOpen className="w-5 h-5 text-emerald-500" />
        </button>
      </div>

      <div className="bg-white border-t-[3px] border-[#3c8dbc] shadow-sm rounded-xs overflow-hidden">
        <div className="p-3 border-b border-[#f4f4f4] flex justify-between items-center bg-slate-50/50">
          <h3 className="text-[15px] text-[#444] font-bold flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#3c8dbc]" /> Daftar Aset &amp; Fasilitas
          </h3>
          <Link 
            href="/admin/aset/tambah" 
            className="bg-[#3c8dbc] hover:bg-[#367fa9] text-white px-3.5 py-1.5 text-xs font-bold transition-colors flex items-center shadow-2xs rounded-xs"
          >
            <Plus className="w-4 h-4 mr-1" /> + Tambah Aset
          </Link>
        </div>
        
        {/* Filter & Search Bar */}
        <div className="p-3.5 border-b border-[#f4f4f4] flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-[#333]">
            <span className="font-bold">Filter Kategori:</span>
            <select 
              className="border border-[#d2d6de] px-2.5 py-1.5 outline-none focus:border-[#3c8dbc] bg-white text-xs font-semibold"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
            >
              <option value="All">Semua Kategori ({stats.total})</option>
              <option value="Hanggar">Hanggar ({stats.hanggar})</option>
              <option value="Apron">Apron ({stats.apron})</option>
              <option value="Ruangan">Ruangan ({stats.ruangan})</option>
            </select>
          </div>

          <div className="relative w-full sm:w-72">
            <input 
              type="text" 
              placeholder="Cari kode, nama aset, lokasi..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border border-[#d2d6de] pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[#3c8dbc] w-full bg-slate-50/50 focus:bg-white" 
            />
            <Search className="w-4 h-4 text-[#777] absolute left-2.5 top-2" />
          </div>
        </div>

        {/* Tabel Data Aset */}
        <div className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-10 flex justify-center items-center text-[#777] text-xs">
              <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#3c8dbc]" /> Memuat data aset &amp; fasilitas...
            </div>
          ) : (
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#f4f4f4] text-slate-700 bg-slate-100/70 uppercase text-[11px] font-bold">
                  <th className="py-2.5 px-4 w-32">KODE ASET</th>
                  <th className="py-2.5 px-4 w-28 text-center">KATEGORI</th>
                  <th className="py-2.5 px-4">NAMA ASET &amp; LOKASI</th>
                  <th className="py-2.5 px-4">LUAS / KAPASITAS</th>
                  <th className="py-2.5 px-4 text-center">STATUS</th>
                  <th className="py-2.5 px-4 text-center w-24">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4f4f4]">
                {filteredAssets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      <Layers className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                      <p className="font-bold text-xs text-slate-600">Tidak ada aset yang sesuai kriteria</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Ubah kata kunci pencarian atau tambah aset baru.</p>
                    </td>
                  </tr>
                ) : (
                  filteredAssets.map((asset) => {
                    const jenisLower = (asset.jenis_aset || '').toLowerCase();
                    const isHgr = jenisLower.includes('hanggar');
                    const isApn = jenisLower.includes('apron');

                    return (
                      <tr key={asset.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold font-mono text-[#3c8dbc]">
                          {asset.kode_aset}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold border rounded-xs ${
                            isHgr 
                              ? 'bg-blue-50 text-blue-700 border-blue-200' 
                              : isApn 
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200' 
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            {isHgr && <Building className="w-3 h-3" />}
                            {isApn && <Plane className="w-3 h-3" />}
                            {!isHgr && !isApn && <DoorOpen className="w-3 h-3" />}
                            {asset.jenis_aset}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 text-[13px]">{asset.nama_aset}</div>
                          {asset.lokasi && (
                            <div className="text-[11px] text-slate-500 flex items-center mt-0.5">
                              <MapPin className="w-3 h-3 mr-1 text-slate-400 shrink-0" /> {asset.lokasi}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          <div className="font-mono font-bold">{asset.luas ? `${Number(asset.luas).toLocaleString('id-ID')} ${asset.satuan || 'm²'}` : '-'}</div>
                          {asset.kapasitas && (
                            <div className="text-[11px] text-slate-500 mt-0.5 font-sans">
                              {asset.kapasitas}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <StatusBadge status={asset.status || 'Available'} className="text-[10.5px]" />
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex justify-center gap-1.5">
                            <Link 
                              href={`/admin/aset/edit/${asset.id}`} 
                              className="bg-[#f39c12] text-white p-1.5 hover:bg-[#e08e0b] shadow-2xs rounded-xs transition-colors" 
                              title="Edit Aset"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </Link>
                            <button 
                              onClick={() => handleDelete(asset.id, asset.kode_aset)} 
                              className="bg-[#dd4b39] text-white p-1.5 hover:bg-[#d73925] shadow-2xs rounded-xs transition-colors" 
                              title="Hapus Aset"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {confirmDialog}
    </div>
  );
}
