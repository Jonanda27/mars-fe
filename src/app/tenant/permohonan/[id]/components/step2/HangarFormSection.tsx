import React, { useEffect, useState } from 'react';
import { formatRupiah } from '@/utils/formatCurrency';
import { getAircraftTariff, getApronTariff, calculateHybridRentalTotal } from '@/utils/aircraftTariff';
import { assetService } from '@/services/assetService';
import { Asset } from '@/types/asset';
import { 
  Warehouse, SlidersHorizontal, Building2, Calendar, 
  Plus, CheckCircle2, Layers, Plane
} from 'lucide-react';
import dayjs from 'dayjs';
import { HangarFormSectionProps, LocationSegment } from './types';
import { calculateAircraftArea } from './utils';

export const HangarFormSection: React.FC<HangarFormSectionProps> = ({
  formData,
  handleChange,
  availableAssets,
  selectedAsset,
  assetCapacity,
  isOverCapacity,
  requiredArea,
  isExtension,
  totalMalam,
  specificNeeds,
  setSpecificNeeds,
  handleNeedsChange,
  tenantAircrafts,
  masterAircraftTypes,
  setShowAircraftModal,
}) => {
  const displayedAircrafts = isExtension 
    ? tenantAircrafts.filter(a => specificNeeds.aircraft_ids.includes(a.id.toString())) 
    : tenantAircrafts;

  const selectedAircraftObjects = displayedAircrafts.filter(a => specificNeeds.aircraft_ids.includes(a.id.toString()));
  const isSingleApron = !formData.application_type.toLowerCase().includes('hybrid') &&
    (formData.application_type.toLowerCase().includes('apron') || (selectedAsset?.jenis_aset || '').toLowerCase().includes('apron'));
  const totalTarifPerMalam = isSingleApron
    ? selectedAircraftObjects.length * getApronTariff(selectedAsset)
    : selectedAircraftObjects.reduce((sum, a) => sum + getAircraftTariff(a), 0);
  const totalEstimasiHanggar = totalTarifPerMalam * totalMalam;

  const isHybridApp = formData.application_type.toLowerCase().includes('hybrid');
  const segments = specificNeeds.location_segments || [];
  const isHybridActive = isHybridApp || segments.length > 0;
  const hybridCalc = isHybridActive
    ? calculateHybridRentalTotal(segments, selectedAircraftObjects, availableAssets)
    : null;
  const [hybridCapacities, setHybridCapacities] = useState<Record<number, { totalArea: number; usedArea: number; remainingArea: number }>>({});

  const hybridAssets = availableAssets.filter(a =>
    segments.some(s => String(s.asset_id) === String(a.id))
  );

  useEffect(() => {
    if (!isHybridActive || hybridAssets.length === 0) return;
    hybridAssets.forEach((ha) => {
      if (hybridCapacities[ha.id]) return;
      assetService
        .getAssetCapacity(ha.id)
        .then((cap) => {
          setHybridCapacities((prev) => ({
            ...prev,
            [ha.id]: {
              totalArea: Number(cap?.totalArea ?? ha.luas ?? 0),
              usedArea: Number(cap?.usedArea ?? 0),
              remainingArea: Number(cap?.remainingArea ?? ha.luas ?? 0)
            }
          }));
        })
        .catch(() => {
          const total = Number(ha.luas || 0);
          setHybridCapacities((prev) => ({
            ...prev,
            [ha.id]: { totalArea: total, usedArea: 0, remainingArea: total }
          }));
        });
    });
  }, [isHybridActive, hybridAssets, hybridCapacities]);

  useEffect(() => {
    if (isHybridApp && segments.length === 0 && availableAssets.length > 0 && !isExtension) {
      const defaultHanggar = availableAssets.find(a => (a.jenis_aset || '').toLowerCase().includes('hanggar'));
      const defaultApron = availableAssets.find(a => (a.jenis_aset || '').toLowerCase().includes('apron'));
      setSpecificNeeds(prev => ({
        ...prev,
        location_segments: [
          {
            id: `seg-${Date.now()}-1`,
            location_type: 'Hanggar',
            asset_id: defaultHanggar?.id ? String(defaultHanggar.id) : '',
            start_date: formData.start_date || '',
            end_date: '',
            nights: 0
          },
          {
            id: `seg-${Date.now()}-2`,
            location_type: 'Apron',
            asset_id: defaultApron?.id ? String(defaultApron.id) : '',
            start_date: '',
            end_date: formData.end_date || '',
            nights: 0
          }
        ]
      }));
    }
  }, [isHybridApp, segments.length, availableAssets, isExtension, formData.start_date, formData.end_date, setSpecificNeeds]);

  const handleEnableHybrid = () => {
    const defaultHanggar = availableAssets.find(a => (a.jenis_aset || '').toLowerCase().includes('hanggar'));
    const defaultApron = availableAssets.find(a => (a.jenis_aset || '').toLowerCase().includes('apron'));
    const seg1: LocationSegment = {
      id: `seg-${Date.now()}-1`,
      location_type: 'Hanggar',
      asset_id: formData.asset_id || (defaultHanggar?.id ? String(defaultHanggar.id) : ''),
      start_date: formData.start_date || '',
      end_date: formData.end_date || '',
      nights: totalMalam || 0
    };
    const seg2: LocationSegment = {
      id: `seg-${Date.now()}-2`,
      location_type: 'Apron',
      asset_id: defaultApron?.id ? String(defaultApron.id) : '',
      start_date: formData.end_date || '',
      end_date: '',
      nights: 0
    };
    setSpecificNeeds(prev => ({ ...prev, location_segments: [seg1, seg2] }));
  };

  const handleDisableHybrid = () => {
    setSpecificNeeds(prev => ({ ...prev, location_segments: [] }));
  };

  const calcNights = (start: string, end: string) =>
    start && end ? Math.max(0, dayjs(end).diff(dayjs(start), 'day')) : 0;

  const todayStr = dayjs().format('YYYY-MM-DD');

  const handleUpdateSegment = (segId: string, field: keyof LocationSegment, value: string) => {
    setSpecificNeeds(prev => {
      const currentList = prev.location_segments || [];
      const targetIdx = currentList.findIndex(s => s.id === segId);
      if (targetIdx === -1) return prev;

      const oldTargetEnd = currentList[targetIdx].end_date;
      const oppositeType: 'Hanggar' | 'Apron' = value === 'Hanggar' ? 'Apron' : 'Hanggar';

      const updated = currentList.map((seg, idx) => {
        if (idx !== targetIdx) {
          // Pada paket 2 segmen Hybrid, pastikan selalu 1 Hanggar & 1 Apron (otomatis tukar pasangannya)
          if (field === 'location_type' && currentList.length === 2) {
            const matchedOpposite = availableAssets.find(a =>
              (a.jenis_aset || '').toLowerCase().includes(oppositeType.toLowerCase())
            );
            return {
              ...seg,
              location_type: oppositeType,
              asset_id: matchedOpposite?.id ? String(matchedOpposite.id) : ''
            };
          }
          return { ...seg };
        }

        const nextSeg = { ...seg, [field]: value };
        if (field === 'location_type') {
          const matchedAsset = availableAssets.find(a =>
            (a.jenis_aset || '').toLowerCase().includes(value.toLowerCase())
          );
          nextSeg.asset_id = matchedAsset?.id ? String(matchedAsset.id) : '';
        }
        if (field === 'start_date' && nextSeg.end_date && !dayjs(nextSeg.end_date).isAfter(dayjs(value))) {
          nextSeg.end_date = '';
        }
        nextSeg.nights = calcNights(nextSeg.start_date, nextSeg.end_date);
        return nextSeg;
      });

      // Auto-chain & cegah overlap untuk segmen-segmen setelah segmen yang diubah
      if (field === 'end_date' || field === 'start_date') {
        for (let i = targetIdx + 1; i < updated.length; i++) {
          const prevSeg = updated[i - 1];
          const curSeg = { ...updated[i] };

          if (i === targetIdx + 1 && field === 'end_date' && value) {
            const shouldAutoChain =
              !curSeg.start_date ||
              curSeg.start_date === oldTargetEnd ||
              dayjs(curSeg.start_date).isBefore(dayjs(value));
            if (shouldAutoChain) {
              curSeg.start_date = value;
            }
          } else if (prevSeg.end_date && curSeg.start_date && dayjs(curSeg.start_date).isBefore(dayjs(prevSeg.end_date))) {
            curSeg.start_date = prevSeg.end_date;
          }

          if (curSeg.start_date && curSeg.end_date && !dayjs(curSeg.end_date).isAfter(dayjs(curSeg.start_date))) {
            curSeg.end_date = '';
          }
          curSeg.nights = calcNights(curSeg.start_date, curSeg.end_date);
          updated[i] = curSeg;
        }
      }

      return { ...prev, location_segments: updated };
    });
  };

  const renderAssetCapacityAndSpecs = (
    assetObj: Asset,
    cap: { totalArea: number; usedArea: number; remainingArea: number } | null
  ) => {
    const isApron = (assetObj.jenis_aset || '').toLowerCase().includes('apron');
    const jenisLabel = isApron ? 'Apron' : 'Hanggar';
    const total = Number(cap?.totalArea ?? assetObj.luas ?? 0);
    const used = Number(cap?.usedArea ?? 0);
    const remaining = Number(cap?.remainingArea ?? Math.max(0, total - used));
    const overCap = !isApron && total > 0 && requiredArea > remaining;
    const usedPct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
    const reqPct = total > 0 ? Math.min(100 - usedPct, (requiredArea / total) * 100) : 0;

    return (
      <div key={assetObj.id} className="space-y-4">
        {isHybridActive && (
          <div className={`flex items-center justify-between px-3.5 py-2 border-l-4 ${
            isApron
              ? 'bg-amber-50 border-amber-500 text-amber-900'
              : 'bg-[#eaf3fa] border-[#3c8dbc] text-[#235d80]'
          }`}>
            <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              {isApron ? <Plane className="w-4 h-4 text-amber-600" /> : <Warehouse className="w-4 h-4 text-[#3c8dbc]" />}
              Lokasi {jenisLabel}
            </span>
            <span className="text-[11px] font-semibold truncate max-w-[60%]">
              {assetObj.kode_aset} &bull; {assetObj.nama_aset}
            </span>
          </div>
        )}

        <div className="bg-[#f4f8fb] border border-[#d2e3ee] rounded-none p-4 space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#3c8dbc]" /> Kapasitas {jenisLabel}
            </span>
            <span className={`font-bold px-2 py-0.5 text-[11px] ${overCap ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-blue-100 text-[#3c8dbc] border border-blue-200'}`}>
              {overCap ? 'Melebihi Kapasitas' : `Sisa: ${remaining.toLocaleString('id-ID')} m²`}
            </span>
          </div>
          <div className="w-full bg-slate-200 rounded-none h-2.5 overflow-hidden flex">
            <div className="bg-slate-400 h-2.5 transition-all duration-300" style={{ width: `${usedPct}%` }}></div>
            <div className={`h-2.5 transition-all duration-300 ${overCap ? 'bg-red-500' : 'bg-[#3c8dbc]'}`} style={{ width: `${reqPct}%` }}></div>
          </div>
          <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium">
            <span>Terpakai: {(used + requiredArea).toLocaleString('id-ID')} m²</span>
            <span>Total Luas: {total.toLocaleString('id-ID')} m²</span>
          </div>
        </div>

        <div className="border border-slate-200 rounded-none overflow-hidden bg-white shadow-xs">
          <div className="bg-[#f4f8fb] border-b border-[#d2e3ee] text-[#3c8dbc] px-4 py-2.5 text-[12px] font-bold uppercase flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Building2 className="w-4 h-4" />
              Rincian Objek &amp; Spesifikasi Teknis
            </span>
            <div className="flex items-center gap-1.5">
              <span className={`text-[10px] font-bold px-2 py-0.5 border ${
                isApron
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-blue-50 text-[#3c8dbc] border-blue-200'
              }`}>
                {jenisLabel}
              </span>
              <span className="font-mono text-[11px] text-slate-600 bg-white px-2 py-0.5 border border-slate-200">
                {assetObj.kode_aset}
              </span>
            </div>
          </div>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4">
              <div>
                <h5 className="text-[12px] font-bold text-slate-700 uppercase tracking-wider mb-2">Data Bandara</h5>
                <div className="text-[12px] text-slate-600 space-y-1">
                  <p><span className="text-slate-400">Bandara:</span> <strong className="text-slate-700">Mozes Kilangin</strong></p>
                  <p><span className="text-slate-400">Kode IATA:</span> <strong className="text-slate-700">TIM</strong></p>
                  <p><span className="text-slate-400">Wilayah:</span> Timika, Papua Tengah</p>
                </div>
              </div>
              <div>
                <h5 className="text-[12px] font-bold text-slate-700 uppercase tracking-wider mb-2">Data Aset Utama</h5>
                <div className="text-[12px] text-slate-600 space-y-1">
                  <p><span className="text-slate-400">Nama:</span> <strong className="text-slate-700">{assetObj.nama_aset}</strong></p>
                  <p><span className="text-slate-400">Luas:</span> <strong className="text-[#3c8dbc]">{Number(assetObj.luas || 0).toLocaleString('id-ID')} m²</strong></p>
                  <p><span className="text-slate-400">Kapasitas:</span> {assetObj.kapasitas || '-'}</p>
                </div>
              </div>
            </div>
            <div>
              <h5 className="text-[12px] font-bold text-slate-700 uppercase tracking-wider mb-2.5">Spesifikasi Fasilitas {assetObj.jenis_aset || 'Hanggar'}</h5>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12px] text-slate-700">
                <div>
                  <span className="text-slate-400 text-[11px] block">Tinggi Bangunan:</span>
                  <span className="font-semibold text-slate-800">{assetObj.spesifikasi_detail?.tinggi_bangunan || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Pintu Hanggar:</span>
                  <span className="font-semibold text-slate-800">{assetObj.spesifikasi_detail?.pintu_hanggar || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Fasilitas Listrik:</span>
                  <span className="font-semibold text-slate-800">{assetObj.spesifikasi_detail?.fasilitas_listrik || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Fire Safety:</span>
                  <span className="font-semibold text-slate-800">{assetObj.spesifikasi_detail?.fire_safety || '-'}</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-50">
                  <span className="text-slate-400 text-[11px] block">Koneksi Apron:</span>
                  <span className="font-semibold text-slate-800">{assetObj.spesifikasi_detail?.apron_connection || '-'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      {/* Kolom Kiri: Pilihan Objek Hanggar & Spesifikasi Teknis */}
      <div className="space-y-6">
        <div className="flex items-center gap-2 pb-2.5 border-b border-slate-200">
          <div className="w-6 h-6 bg-blue-100 text-[#3c8dbc] rounded-none flex items-center justify-center font-bold text-xs">
            1
          </div>
          <h4 className="text-[15px] font-bold text-slate-800 flex items-center gap-2">
            <Warehouse className="w-4 h-4 text-[#3c8dbc]" />
            Objek Hanggar & Kapasitas {isExtension && <span className="text-[#3c8dbc] font-normal text-xs ml-1">(Perpanjangan)</span>}
          </h4>
        </div>

        {/* Dropdown Aset Utama (Hanya tampil pada mode 1 lokasi; pada mode Hybrid dipilih per segmen di kolom kanan) */}
        {!isHybridActive ? (
          <div className="space-y-1.5" data-tour="tour-step4-pilih-aset">
            <label className="block text-[13px] font-bold text-slate-800" htmlFor="asset_id_select">
              {isExtension ? 'Objek Aset (Perpanjangan)' : 'Objek Aset Utama yang Diminati'} <span className="text-red-500">*</span>
            </label>
            <select 
              id="asset_id_select"
              name="asset_id" 
              value={formData.asset_id} 
              onChange={handleChange} 
              required
              disabled={isExtension}
              className="w-full border border-slate-300 px-3.5 py-2.5 rounded-none text-[13px] outline-none focus:border-[#3c8dbc] transition-all bg-white disabled:bg-slate-100 disabled:text-slate-500 font-medium"
            >
              <option value="">-- Pilih Unit Hanggar / Apron --</option>
              {availableAssets.map(asset => (
                <option key={asset.id} value={asset.id}>
                  {asset.kode_aset} - {asset.nama_aset} ({asset.luas || 0} m²)
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 leading-tight">
              {isExtension 
                ? 'Aset yang akan diperpanjang telah dikunci otomatis sesuai kontrak aktif Anda.' 
                : 'Pilih aset yang tersedia. Verifikasi kapasitas akhir akan disesuaikan dengan armada.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {hybridAssets.length === 0 ? (
              <div className="border border-dashed border-slate-300 p-8 text-center bg-slate-50/60 rounded-none">
                <Warehouse className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600">Pilih Aset pada Segmen Jadwal</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Spesifikasi teknis, dimensi, dan status kapasitas aset yang dipilih di kolom kanan akan tampil di sini.
                </p>
              </div>
            ) : (
              <div data-tour="tour-step4-kapasitas" className="space-y-6">
                {hybridAssets.map(ha => renderAssetCapacityAndSpecs(ha, hybridCapacities[ha.id] ?? null))}
              </div>
            )}
          </div>
        )}

        {/* Status Kapasitas Hanggar & Spesifikasi (Mode 1 lokasi) */}
        {!isHybridActive && (
          <div data-tour="tour-step4-kapasitas" className="space-y-4">
            {selectedAsset ? (
              renderAssetCapacityAndSpecs(selectedAsset, assetCapacity)
            ) : (
              <div className="border border-dashed border-slate-300 p-8 text-center bg-slate-50/60 rounded-none">
                <Warehouse className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600">Pilih Aset Hanggar</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Spesifikasi teknis, dimensi, dan status kapasitas akan tampil di sini.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Kolom Kanan: Jadwal Sewa, Armada & Kebutuhan Spesifik */}
      <div className="space-y-6">
        <div className="flex items-center gap-2 pb-2.5 border-b border-slate-200">
          <div className="w-6 h-6 bg-blue-100 text-[#3c8dbc] rounded-none flex items-center justify-center font-bold text-xs">
            2
          </div>
          <h4 className="text-[15px] font-bold text-slate-800 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#3c8dbc]" />
            Jadwal Sewa & Armada Pesawat
          </h4>
        </div>

        {/* Periode Rencana Sewa */}
        <div className="bg-[#f8fafc] border border-slate-200 p-4 rounded-none space-y-3" data-tour="tour-step4-jadwal">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-[13px] font-bold text-slate-800">
              Periode Rencana Sewa {isExtension && <span className="text-[#3c8dbc] font-normal text-xs">(Perpanjangan)</span>} <span className="text-red-500">*</span>
            </label>
            {!isExtension && (
              isHybridActive ? (
                !isHybridApp && (
                  <button
                    type="button"
                    onClick={handleDisableHybrid}
                    className="text-[11px] font-semibold text-slate-500 hover:text-red-600 underline cursor-pointer"
                  >
                    Kembali ke 1 Lokasi
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={handleEnableHybrid}
                  className="text-[11px] font-bold text-[#3c8dbc] hover:text-[#357ca5] flex items-center gap-1 bg-white border border-[#3c8dbc]/40 px-2.5 py-1 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" /> Gunakan Jadwal Hybrid (Hanggar &amp; Apron)
                </button>
              )
            )}
          </div>

          {!isHybridActive ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="hangar_start_date" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tanggal Mulai {isExtension && <span className="text-[#3c8dbc] text-[10px]">(Otomatis)</span>}
                </label>
                <input 
                  id="hangar_start_date"
                  type="date" 
                  name="start_date" 
                  value={formData.start_date} 
                  onChange={handleChange} 
                  min={!isExtension ? todayStr : undefined}
                  required
                  disabled={isExtension}
                  className="w-full border border-slate-300 px-3 py-2 rounded-none text-[13px] outline-none focus:border-[#3c8dbc] bg-white disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>
              <div>
                <label htmlFor="hangar_end_date" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tanggal Selesai
                </label>
                <input 
                  id="hangar_end_date"
                  type="date" 
                  name="end_date" 
                  value={formData.end_date} 
                  onChange={handleChange} 
                  min={formData.start_date ? dayjs(formData.start_date).add(1, 'day').format('YYYY-MM-DD') : todayStr}
                  required
                  className="w-full border border-slate-300 px-3 py-2 rounded-none text-[13px] outline-none focus:border-[#3c8dbc] bg-white"
                />
              </div>
              <div>
                <span className="block text-[11px] font-semibold text-slate-600 mb-1">Durasi Sewa</span>
                <div className="w-full border border-slate-300 bg-white px-3 py-2 rounded-none text-[13px] font-bold text-slate-800 flex items-center justify-center h-[38px]">
                  {totalMalam} Malam
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {segments.length === 0 && (
                <div className="p-3 bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-center justify-between">
                  <span>Tambahkan segmen jadwal pemakaian Hanggar &amp; Apron secara bergantian.</span>
                  <button
                    type="button"
                    onClick={handleEnableHybrid}
                    className="px-2.5 py-1 bg-[#3c8dbc] text-white font-bold cursor-pointer"
                  >
                    + Buat Segmen
                  </button>
                </div>
              )}

              {segments.map((seg, idx) => {
                const segAssets = availableAssets.filter(a =>
                  (a.jenis_aset || '').toLowerCase().includes(seg.location_type.toLowerCase())
                );
                const prevSeg = idx > 0 ? segments[idx - 1] : null;
                const minStartDate = idx === 0
                  ? (isExtension ? undefined : todayStr)
                  : (prevSeg?.end_date || todayStr);
                const minEndDate = seg.start_date
                  ? dayjs(seg.start_date).add(1, 'day').format('YYYY-MM-DD')
                  : minStartDate;
                const isAutoChained = Boolean(idx > 0 && prevSeg?.end_date && seg.start_date === prevSeg.end_date);
                const hasOverlap = Boolean(prevSeg?.end_date && seg.start_date && dayjs(seg.start_date).isBefore(dayjs(prevSeg.end_date)));
                const hasInvalidRange = Boolean(seg.start_date && seg.end_date && !dayjs(seg.end_date).isAfter(dayjs(seg.start_date)));

                return (
                  <div key={seg.id} className="bg-white border border-slate-300 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#3c8dbc] uppercase tracking-wider">
                        Segmen {idx + 1} — {seg.location_type} ({seg.nights} Malam)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Jenis Lokasi</label>
                        <select
                          value={seg.location_type}
                          onChange={(e) => handleUpdateSegment(seg.id, 'location_type', e.target.value)}
                          className="w-full border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-[#3c8dbc]"
                        >
                          <option value="Hanggar">Hanggar</option>
                          <option value="Apron">Apron</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Pilih Aset</label>
                        <select
                          required
                          value={seg.asset_id}
                          onChange={(e) => handleUpdateSegment(seg.id, 'asset_id', e.target.value)}
                          className="w-full border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-[#3c8dbc]"
                        >
                          <option value="">-- Pilih {seg.location_type} --</option>
                          {segAssets.map(a => (
                            <option key={a.id} value={a.id}>
                              {a.kode_aset} - {a.nama_aset}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
                          Tanggal Mulai{' '}
                          {isAutoChained && (
                            <span className="text-[#3c8dbc] font-normal">(Lanjut Segmen {idx})</span>
                          )}
                        </label>
                        <input
                          type="date"
                          required
                          min={minStartDate}
                          value={seg.start_date}
                          onChange={(e) => handleUpdateSegment(seg.id, 'start_date', e.target.value)}
                          className={`w-full border px-2.5 py-1.5 text-xs bg-white focus:outline-none ${
                            hasOverlap ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-[#3c8dbc]'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Tanggal Selesai</label>
                        <input
                          type="date"
                          required
                          min={minEndDate}
                          value={seg.end_date}
                          onChange={(e) => handleUpdateSegment(seg.id, 'end_date', e.target.value)}
                          className={`w-full border px-2.5 py-1.5 text-xs bg-white focus:outline-none ${
                            hasInvalidRange ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-[#3c8dbc]'
                          }`}
                        />
                      </div>
                    </div>
                    {(hasOverlap || hasInvalidRange) && (
                      <p className="text-[11px] text-red-600 font-medium">
                        {hasOverlap
                          ? `Tanggal mulai tidak boleh sebelum tanggal selesai Segmen ${idx}.`
                          : 'Tanggal selesai harus minimal 1 malam setelah tanggal mulai.'}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="flex items-center justify-end pt-1">
                <span className="text-xs font-bold text-slate-700">
                  Total Durasi Gabungan: <strong className="text-[#3c8dbc]">{totalMalam} Malam</strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Armada Pesawat */}
        <div className="space-y-2" data-tour="tour-step4-armada">
          <div className="flex justify-between items-center">
            <div>
              <span className="block text-[13px] font-bold text-slate-800">
                {isExtension ? 'Armada Pesawat (Perpanjangan)' : 'Pilih Armada Pesawat'} <span className="text-red-500">*</span>
              </span>
              <span className="text-[11px] text-slate-500">Centang minimal satu armada yang akan disewa di hanggar</span>
            </div>
            {!isExtension && (
              <button 
                type="button" 
                onClick={() => setShowAircraftModal(true)}
                className="text-xs bg-[#3c8dbc] hover:bg-[#367fa9] text-white px-3 py-1.5 rounded-none font-bold transition-colors flex items-center shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Tambah Armada
              </button>
            )}
          </div>
          <div className="border border-slate-300 rounded-none bg-white max-h-[220px] overflow-y-auto divide-y divide-slate-100">
            {displayedAircrafts.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                {isExtension ? "Tidak ada armada pesawat yang diperpanjang." : "Belum ada armada terdaftar. Silakan klik 'Tambah Armada' di atas."}
              </div>
            ) : (
              displayedAircrafts.map(aircraft => {
                const isSelected = specificNeeds.aircraft_ids.includes(aircraft.id.toString());
                const aircraftArea = calculateAircraftArea(aircraft, masterAircraftTypes);
                const typeName = aircraft.custom_type_name || aircraft.aircraft_types?.jenis_pesawat || masterAircraftTypes.find(t => t.id === aircraft.aircraft_type_id)?.jenis_pesawat || 'Tipe Tidak Diketahui';

                return (
                  <label key={aircraft.id} className={`flex items-start p-3 ${isExtension ? 'cursor-default bg-slate-50/50' : 'cursor-pointer hover:bg-slate-50'} transition-colors ${!isExtension && isSelected ? 'bg-blue-50/40' : ''}`}>
                    {!isExtension && (
                      <div className="pt-0.5 flex-shrink-0 mr-3">
                        <input 
                          type="checkbox" 
                          checked={isSelected}
                          onChange={(e) => {
                            const ids = [...specificNeeds.aircraft_ids];
                            if (e.target.checked) {
                              ids.push(aircraft.id.toString());
                            } else {
                              const index = ids.indexOf(aircraft.id.toString());
                              if (index > -1) ids.splice(index, 1);
                            }
                            setSpecificNeeds(prev => ({ ...prev, aircraft_ids: ids }));
                          }}
                          className="w-4 h-4 text-[#3c8dbc] border-slate-300 rounded-none focus:ring-[#3c8dbc]"
                        />
                      </div>
                    )}
                    {isExtension && (
                      <div className="pt-0.5 flex-shrink-0 mr-3 text-emerald-600">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-0.5">
                        <span className="text-[13px] font-bold text-slate-800">{aircraft.registration_number}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-[#3c8dbc] bg-blue-50 px-2 py-0.5 border border-blue-100">{aircraftArea} m²</span>
                          <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 border border-slate-200">
                            {formatRupiah(getAircraftTariff(aircraft))} / malam
                          </span>
                        </div>
                      </div>
                      <span className="block text-[11px] text-slate-500">
                        {typeName} &bull; MTOW: {aircraft.mtow ? Number(aircraft.mtow).toLocaleString('id-ID') : 0} Kg
                      </span>
                    </div>
                  </label>
                );
              })
            )}
          </div>
          {specificNeeds.aircraft_ids.length > 0 && (
            <div className="space-y-1.5 p-2.5 bg-blue-50/60 border border-blue-100 text-[11px] font-semibold text-slate-700">
              <div className="flex justify-between items-center">
                <span>Total Armada Terpilih: {specificNeeds.aircraft_ids.length} unit</span>
                <span className="font-bold text-[#3c8dbc]">Total Luas: {requiredArea} m²</span>
              </div>
              <div className="flex justify-between items-start pt-1.5 border-t border-blue-200/60 gap-3">
                <span>Total Tarif Master:</span>
                {isHybridActive && hybridCalc ? (
                  <div className="text-right space-y-0.5">
                    {hybridCalc.breakdown.map((item, bIdx) => (
                      <span key={item.id || bIdx} className="block text-[10.5px] text-slate-600 font-medium">
                        {item.location_type} ({item.nights} mlm &times; {formatRupiah(item.ratePerMalam)}):{' '}
                        <strong className="text-slate-800">{formatRupiah(item.subtotal)}</strong>
                      </span>
                    ))}
                    <span className="block text-[11px] font-bold text-[#3c8dbc] pt-0.5">
                      Total Estimasi ({hybridCalc.totalNights} malam): {formatRupiah(hybridCalc.totalEstimasi)}
                    </span>
                  </div>
                ) : (
                  <div className="text-right">
                    <span className="font-bold text-slate-800">{formatRupiah(totalTarifPerMalam)} / malam</span>
                    {totalMalam > 0 && (
                      <span className="block text-[10px] text-slate-500 font-normal">
                        Estimasi: <strong className="text-[#3c8dbc]">{formatRupiah(totalEstimasiHanggar)}</strong> ({totalMalam} malam)
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Kebutuhan Ruang Pendukung Khusus */}
        <div className="space-y-1.5">
          <label htmlFor="kebutuhan_ruang_pendukung" className="block text-[13px] font-bold text-slate-800">
            Kebutuhan Ruang Pendukung Khusus (Opsional)
          </label>
          <textarea 
            id="kebutuhan_ruang_pendukung"
            name="kebutuhan_ruang_pendukung"
            value={specificNeeds.kebutuhan_ruang_pendukung}
            onChange={handleNeedsChange}
            placeholder="Contoh: Kebutuhan koneksi apron luas, daya listrik tambahan (ground power), penempatan peralatan GSE, atau ruang kantor..."
            className="w-full border border-slate-300 p-3 rounded-none text-[13px] outline-none focus:border-[#3c8dbc] transition-all bg-white min-h-[90px] resize-y"
          />
        </div>
      </div>
    </div>
  );
};
