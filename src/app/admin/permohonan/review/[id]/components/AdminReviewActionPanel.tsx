/*  */import React, { useState, useEffect } from 'react';
import { RentalApplication } from '@/types/rental';
import { Asset } from '@/types/asset';
import StatusBadge from '@/components/StatusBadge';
import { formatRupiah } from '@/utils/formatCurrency';
import { calculateHangarRentalTotal, calculateHybridRentalTotal } from '@/utils/aircraftTariff';
import { CheckCircle2, Loader2, Info, X, ArrowDown, Warehouse, Plane, AlertTriangle } from 'lucide-react';
import dayjs from 'dayjs';
import Link from 'next/link';

import { useAuthStore } from '@/store/useAuthStore';
import { rentalService, StandAvailability } from '@/services/rentalService';
import { assetService } from '@/services/assetService';
import { normalizeRole, isAdminRole } from '@/utils/routeGuard';

interface AdminReviewActionPanelProps {
  app: RentalApplication;
  currentStep: number;
  isKadisStep: boolean;
  isAdminStep: boolean;
  userRole?: string;
  saving: boolean;
  selectedAssetId: string;
  handleAssetSelect: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  availableAssets: Asset[];
  assetCapacity: { isHangar: boolean; totalArea: number; usedArea: number; remainingArea: number } | null;
  fetchingCapacity: boolean;
  isOverCapacity?: boolean | null;
  requiredArea: number;
  handleVerifyLetter: (status: string) => Promise<void>;
  handleAction: (status: string, extraData?: any) => Promise<void>;
}

export const AdminReviewActionPanel: React.FC<AdminReviewActionPanelProps> = ({
  app,
  currentStep,
  isKadisStep,
  isAdminStep,
  userRole,
  saving,
  selectedAssetId,
  handleAssetSelect,
  availableAssets,
  assetCapacity,
  fetchingCapacity,
  isOverCapacity,
  requiredArea,
  handleVerifyLetter,
  handleAction,
}) => {
  const { user: currentUser } = useAuthStore();
  const effectiveRole = normalizeRole(userRole || currentUser?.role);
  const isKadis = effectiveRole === 'kadis' || effectiveRole === 'kepala dinas' || effectiveRole === 'sekretaris' || effectiveRole === 'dinas';
  const isMiniAdmin = effectiveRole === 'admin_mini_airport' || Boolean(currentUser?.mini_airport_id);
  const isAdmin = isAdminRole(effectiveRole);

  const spec = typeof app.specific_needs === 'string'
    ? (() => { try { return JSON.parse(app.specific_needs); } catch (e) { return {}; } })()
    : (app.specific_needs || {});

  const [selectedStand, setSelectedStand] = useState<string>(
    spec?.allocated_stand || 'STAND 01'
  );

  const [standsAvailability, setStandsAvailability] = useState<StandAvailability[]>([]);
  const [fetchingStands, setFetchingStands] = useState<boolean>(false);

  const isMini = Boolean(
    app.application_type?.toLowerCase().includes('mini') ||
    spec?.service_type === 'Mini Airport' ||
    Boolean(spec?.airport_id || spec?.mini_airport_id || spec?.airport_name)
  );

  const targetMiniId = spec?.airport_id || spec?.mini_airport_id;
  const targetMiniName = spec?.airport_name || 'Lapangan Terbang Perintis';
  const targetMiniCode = spec?.airport_code || '';

  // Fetch real-time stand availability for Mini Airport
  useEffect(() => {
    if (isMini && targetMiniId) {
      const fetchStands = async () => {
        setFetchingStands(true);
        try {
          const standsData = await rentalService.getMiniAirportStandAvailability(
            Number(targetMiniId),
            spec?.landing_date,
            app.id
          );
          setStandsAvailability(standsData);

          // Cek apakah stand yang tersimpan sebelumnya masih kosong
          const currentlyAllocated = spec?.allocated_stand;
          const matchAllocated = standsData.find(s => s.stand === currentlyAllocated);

          if (matchAllocated && !matchAllocated.is_occupied) {
            setSelectedStand(currentlyAllocated);
          } else {
            // Pilih stand kosong pertama yang tersedia
            const firstAvailable = standsData.find(s => !s.is_occupied);
            if (firstAvailable) {
              setSelectedStand(firstAvailable.stand);
            } else {
              setSelectedStand('');
            }
          }
        } catch (err) {
          console.error('Error fetching stand availability:', err);
        } finally {
          setFetchingStands(false);
        }
      };
      fetchStands();
    }
  }, [isMini, targetMiniId, spec?.landing_date, app.id]);

  const selectedStandInfo = standsAvailability.find(s => s.stand === selectedStand);
  const isSelectedStandOccupied = selectedStandInfo?.is_occupied || false;
  const areAllStandsOccupied = isMini && standsAvailability.length > 0 && standsAvailability.every(s => s.is_occupied);

  let specStr = '';
  if (app.specific_needs) {
    specStr = typeof app.specific_needs === 'string'
      ? app.specific_needs.toLowerCase()
      : JSON.stringify(app.specific_needs).toLowerCase();
  }

  const appType = (app.application_type || '').toLowerCase();
  const assetJenis = (app.assets?.jenis_aset || '').toLowerCase();
  const assetKategori = (app.assets?.kategori || '').toLowerCase();
  const assetNama = (app.assets?.nama_aset || '').toLowerCase();

  const isHangar = Boolean(
    appType.includes('hanggar') ||
    assetJenis.includes('hanggar') ||
    assetKategori.includes('hanggar') ||
    assetNama.includes('hanggar') ||
    specStr.includes('"hanggar"') ||
    specStr.includes('trf-hgr') ||
    app.contracts?.contract_type === 'Payung'
  );

  const isApron = Boolean(
    appType.includes('apron') ||
    assetJenis.includes('apron') ||
    assetKategori.includes('apron') ||
    assetNama.includes('apron') ||
    specStr.includes('"apron"') ||
    specStr.includes('trf-apron')
  );

  const isRuangan = !isHangar && !isApron && !isMini;

  const isGlobalRole = ['superadmin', 'kepala dinas', 'sekretaris', 'kepala_bidang', 'kasi_hanggar', 'dinas'].includes(effectiveRole);
  
  // Check if admin is authorized for this airport / asset category
  let isAuthorizedForAirport = true;
  let unauthorizedReason = '';

  if (!isGlobalRole) {
    if (isMini) {
      if (currentUser?.mini_airport_id && targetMiniId && Number(currentUser.mini_airport_id) !== Number(targetMiniId)) {
        isAuthorizedForAirport = false;
        unauthorizedReason = `Permohonan ini ditujukan khusus ke ${targetMiniName}${targetMiniCode ? ` (${targetMiniCode})` : ''}. Validasi hanya dapat dilakukan oleh Administrator ${targetMiniName}.`;
      }
    } else {
      if (currentUser?.mini_airport_id) {
        isAuthorizedForAirport = false;
        unauthorizedReason = `Permohonan sewa ini berada di bawah pengelolaan Bandara Mozes Kilangin Timika dan tidak dapat divalidasi oleh Administrator Mini Airport.`;
      } else if (effectiveRole === 'admin_hanggar' && !isHangar) {
        isAuthorizedForAirport = false;
        unauthorizedReason = 'Akun Anda adalah Administrator Hanggar Mozes Kilangin. Permohonan ini berada di luar lingkup pengelolaan Hanggar.';
      } else if (effectiveRole === 'admin_apron' && !isApron) {
        isAuthorizedForAirport = false;
        unauthorizedReason = 'Akun Anda adalah Administrator Apron Mozes Kilangin. Permohonan ini berada di luar lingkup pengelolaan Apron.';
      } else if (effectiveRole === 'admin_ruangan' && !isRuangan) {
        isAuthorizedForAirport = false;
        unauthorizedReason = 'Akun Anda adalah Administrator Ruangan/Lahan Mozes Kilangin. Permohonan ini berada di luar lingkup pengelolaan Ruangan/Lahan.';
      }
    }
  }

  const canValidate = (isAdmin || isKadis) && isAuthorizedForAirport;

  const durasiMalam = (() => {
    if (!app.end_date || !app.start_date) return 1;
    const diff = dayjs(app.end_date).diff(dayjs(app.start_date), 'day');
    return diff === 0 ? 1 : diff;
  })();

  const aircraftDetails = app.specific_needs?.aircraft_details || [];
  const hangarCalc = calculateHangarRentalTotal(aircraftDetails, durasiMalam);

  // Hybrid (Hanggar + Apron) state & capacity tracking
  const initialSegments: any[] = Array.isArray(spec?.location_segments) ? spec.location_segments : [];
  const isHybrid = !isMini && initialSegments.length > 0;
  const [hybridSegments, setHybridSegments] = useState<any[]>(initialSegments);
  const [hybridCapacities, setHybridCapacities] = useState<
    Record<string, { totalArea: number; usedArea: number; remainingArea: number }>
  >({});

  useEffect(() => {
    setHybridSegments(Array.isArray(spec?.location_segments) ? spec.location_segments : []);
  }, [app.id]);

  useEffect(() => {
    if (!isHybrid) return;
    hybridSegments.forEach((seg) => {
      const aId = seg.asset_id ? String(seg.asset_id) : '';
      if (!aId || hybridCapacities[aId]) return;
      assetService
        .getAssetCapacity(Number(aId))
        .then((cap) => {
          setHybridCapacities((prev) => ({
            ...prev,
            [aId]: {
              totalArea: Number(cap?.totalArea ?? 0),
              usedArea: Number(cap?.usedArea ?? 0),
              remainingArea: Number(cap?.remainingArea ?? 0)
            }
          }));
        })
        .catch(() => {
          const fallbackAsset = availableAssets.find((a) => String(a.id) === aId);
          const total = Number(fallbackAsset?.luas || 0);
          setHybridCapacities((prev) => ({
            ...prev,
            [aId]: { totalArea: total, usedArea: 0, remainingArea: total }
          }));
        });
    });
  }, [isHybrid, hybridSegments, hybridCapacities, availableAssets]);

  const handleHybridAssetChange = (segIndex: number, assetIdValue: string) => {
    const matched = availableAssets.find((a) => String(a.id) === assetIdValue);
    setHybridSegments((prev) =>
      prev.map((seg, idx) =>
        idx === segIndex
          ? { ...seg, asset_id: assetIdValue, asset_name: matched?.nama_aset || seg.asset_name }
          : seg
      )
    );
    if (segIndex === 0) {
      handleAssetSelect({ target: { value: assetIdValue } } as React.ChangeEvent<HTMLSelectElement>);
    }
  };

  const hasMissingHybridAsset = isHybrid && hybridSegments.some((seg) => !seg.asset_id);
  const isAnyHybridOverCapacity =
    isHybrid &&
    hybridSegments.some((seg) => {
      const cap = hybridCapacities[String(seg.asset_id)];
      return cap ? cap.usedArea + requiredArea > cap.totalArea : false;
    });

  const renderCapacitySimulation = (
    locationLabel: string,
    cap: { totalArea: number; usedArea: number; remainingArea: number }
  ) => {
    const newUsedArea = cap.usedArea + requiredArea;
    const newRemainingArea = cap.totalArea - newUsedArea;
    const isProjectedOver = newUsedArea > cap.totalArea;
    const usedPercent = cap.totalArea > 0 ? Math.min(100, (cap.usedArea / cap.totalArea) * 100) : 0;
    const addPercent = cap.totalArea > 0 ? Math.min(Math.max(0, 100 - usedPercent), (requiredArea / cap.totalArea) * 100) : 0;

    return (
      <div className="space-y-2 mt-2">
        <div className="p-3.5 border border-slate-200 bg-white rounded-none shadow-xs">
          <div className="flex justify-between items-center mb-2.5">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Warehouse className="w-3.5 h-3.5 text-slate-500" />
              Kapasitas Saat Ini ({locationLabel})
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200">
              Sisa: {cap.remainingArea} m²
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-none h-2.5 mb-2 overflow-hidden border border-slate-200/80">
            <div className="bg-slate-400 h-2.5 transition-all duration-300" style={{ width: `${usedPercent}%` }} />
          </div>
          <div className="text-[11px] text-slate-500 flex justify-between mb-2.5 font-medium">
            <span>Terpakai: <strong className="text-slate-700">{cap.usedArea} m²</strong></span>
            <span>Total: <strong className="text-slate-700">{cap.totalArea} m²</strong></span>
          </div>
          <div className="text-[11px] font-bold py-1.5 px-3 rounded-none text-center bg-[#f4f8fb] text-[#3c8dbc] border border-[#d2e3ee] flex items-center justify-center gap-1.5">
            <Plane className="w-3.5 h-3.5" />
            <span>Kebutuhan Pemohon: <strong>{requiredArea} m²</strong></span>
          </div>
        </div>

        <div className="flex items-center justify-center relative py-1 my-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative bg-white px-2.5 py-0.5 border border-slate-300 text-slate-600 flex items-center gap-1 shadow-2xs">
            <ArrowDown className="w-3.5 h-3.5 text-[#3c8dbc]" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Jika Disetujui</span>
          </div>
        </div>

        <div className={`p-3.5 border rounded-none shadow-xs ${isProjectedOver ? 'bg-red-50/70 border-red-300' : 'bg-[#f4f8fb] border-[#d2e3ee]'}`}>
          <div className="flex justify-between items-center mb-2.5">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3c8dbc]" />
              Kapasitas Setelah Disetujui
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 border ${
              isProjectedOver ? 'bg-red-100 text-red-700 border-red-200' : 'bg-emerald-100 text-emerald-800 border-emerald-200'
            }`}>
              {isProjectedOver ? `Kurang: ${Math.abs(newRemainingArea)} m²` : `Sisa: ${newRemainingArea} m²`}
            </span>
          </div>
          <div className="w-full bg-slate-200 rounded-none h-2.5 mb-2 overflow-hidden flex border border-slate-300/80">
            <div className="bg-slate-400 h-2.5 transition-all duration-300" style={{ width: `${usedPercent}%` }} />
            <div className={`${isProjectedOver ? 'bg-red-500' : 'bg-[#3c8dbc]'} h-2.5 transition-all duration-300`} style={{ width: `${addPercent}%` }} />
          </div>
          <div className="text-[11px] text-slate-500 flex justify-between mb-2.5 font-medium">
            <span>Total Terpakai: <strong className={isProjectedOver ? 'text-red-600' : 'text-[#3c8dbc]'}>{newUsedArea} m²</strong></span>
            <span>Total: <strong className="text-slate-700">{cap.totalArea} m²</strong></span>
          </div>
          <div className={`text-[11px] font-bold py-1.5 px-3 rounded-none text-center flex items-center justify-center gap-1.5 border ${
            isProjectedOver ? 'bg-red-100 text-red-700 border-red-300' : 'bg-emerald-50 text-emerald-800 border-emerald-300'
          }`}>
            {isProjectedOver ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                <span>Melebihi Kapasitas {locationLabel}: Kurang <strong>{Math.abs(newRemainingArea)} m²</strong></span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Kapasitas {locationLabel}: Sisa <strong>{newRemainingArea} m²</strong></span>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-none shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-[#3c8dbc] px-5 py-4">
        <h2 className="text-white font-bold tracking-wide flex items-center">
          <CheckCircle2 className="w-5 h-5 mr-2 text-white/90" /> Tindak Lanjut & Validasi
        </h2>
      </div>
      
      <div className="p-5">
        
        {isKadisStep && canValidate && (
          <div className="mb-6">
            <span className="block text-sm font-bold text-slate-800 mb-1">Persetujuan Surat Permohonan</span>
            <p className="text-[11px] text-slate-500 mb-4 leading-relaxed">
              Mohon periksa dokumen lampiran Surat Permohonan Resmi. Jika sesuai, silakan berikan persetujuan agar Tenant dapat melanjutkan ke tahap pengisian detail layanan.
            </p>
            
            <div className="space-y-3">
              <button 
                onClick={() => handleVerifyLetter('Surat Disetujui')} 
                disabled={saving} 
                className="w-full text-white py-3 px-4 rounded-none font-bold transition-all flex justify-center items-center shadow-sm disabled:opacity-70 disabled:cursor-not-allowed hover:shadow-md bg-green-600 hover:bg-green-700 cursor-pointer"
              >
                {saving && <Loader2 className="w-5 h-5 animate-spin mr-2" />}
                Setujui Surat
              </button>
              
              <button 
                onClick={() => handleVerifyLetter('Ditolak')} 
                disabled={saving} 
                className="w-full bg-white hover:bg-red-50 text-red-600 border-2 border-red-100 hover:border-red-200 py-2.5 px-4 rounded-none font-bold transition-all flex justify-center items-center disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Tolak Permohonan
              </button>
            </div>
          </div>
        )}

        {isKadisStep && !canValidate && (
          <div className="text-center p-4">
            <p className="text-sm text-slate-500 font-medium">Menunggu Verifikasi Kepala Dinas (Kadis)</p>
          </div>
        )}

        {/* Khusus Mini Airport: Verifikasi Rencana Pendaratan & Stand Apron */}
        {isMini && (isAdminStep || currentStep > 3) && (
          <div className="mb-6 space-y-3">
            <label className="block text-sm font-bold text-slate-800">
              Verifikasi Operasional Mini Airport
            </label>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Sebagai Pengelola Lapangan Terbang Perintis yang dituju, verifikasi rencana pendaratan dan konfirmasi kesiapan stand apron.
            </p>
            <div className="bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Mini Airport Tujuan:</span>
                <span className="font-bold text-[#3c8dbc]">
                  {spec?.airport_name || 'Lapangan Terbang Perintis'} ({spec?.airport_code || '-'})
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Armada Pesawat:</span>
                <span className="font-mono font-bold text-slate-800">
                  {spec?.registration_number || '-'} ({spec?.aircraft_type || 'Perintis'})
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Waktu Pendaratan:</span>
                <span className="font-bold text-slate-700">
                  {spec?.landing_date ? dayjs(spec.landing_date).format('DD MMMM YYYY') : '-'} Pukul {spec?.landing_time || '-'} WIT
                </span>
              </div>
              {/* Alokasi Stand Apron oleh Admin */}
              {isAdminStep && canValidate ? (
                <div className="pt-2.5 border-t border-slate-200 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-700 font-bold text-xs flex items-center gap-1.5">
                      Tetapkan Stand Apron <span className="text-red-500">*</span>:
                    </span>
                    {selectedStand && !isSelectedStandOccupied ? (
                      <StatusBadge status="Aktif" label={`Pilihan: ${selectedStand}`} />
                    ) : selectedStand && isSelectedStandOccupied ? (
                      <StatusBadge status="Ditolak" label={`${selectedStand} (TERISI)`} />
                    ) : (
                      <StatusBadge status="Menunggu" label="Belum Dipilih" />
                    )}
                  </div>

                  {fetchingStands ? (
                    <div className="p-3 text-center text-xs text-slate-500 bg-white border border-slate-200 flex items-center justify-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3c8dbc]" />
                      <span>Memeriksa ketersediaan stand apron real-time...</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        {(standsAvailability.length > 0 ? standsAvailability : [
                          { stand: 'STAND 01', name: 'Apron Utama', is_occupied: false, occupied_by: null, aircraft_type: null, status: 'Tersedia', source: null, notes: '' },
                          { stand: 'STAND 02', name: 'Apron Cadangan', is_occupied: false, occupied_by: null, aircraft_type: null, status: 'Tersedia', source: null, notes: '' }
                        ]).map((st) => {
                          const isOccupied = st.is_occupied;
                          const isSelected = selectedStand === st.stand;

                          return (
                            <button
                              key={st.stand}
                              type="button"
                              onClick={() => {
                                if (!isOccupied) setSelectedStand(st.stand);
                              }}
                              disabled={saving || isOccupied}
                              className={`p-2.5 text-left border transition-all relative flex flex-col justify-between min-h-[82px] ${
                                isOccupied
                                  ? 'bg-rose-50/80 border-rose-300 cursor-not-allowed opacity-95'
                                  : isSelected
                                  ? 'bg-[#3c8dbc] text-white border-[#3c8dbc] shadow-xs cursor-pointer'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 cursor-pointer hover:border-[#3c8dbc]'
                              }`}
                            >
                              <div className="flex justify-between items-center w-full mb-1">
                                <span className={`font-mono font-bold text-xs ${
                                  isOccupied ? 'text-rose-900 line-through' : isSelected ? 'text-white' : 'text-slate-800'
                                }`}>
                                  {st.stand}
                                </span>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 border ${
                                  isOccupied
                                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                                    : isSelected
                                    ? 'bg-white/20 text-white border-white/40'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}>
                                  {isOccupied ? 'TERISI' : 'KOSONG'}
                                </span>
                              </div>

                              <div>
                                <span className={`block text-[11px] font-bold leading-tight ${
                                  isOccupied
                                    ? 'text-rose-700'
                                    : isSelected
                                    ? 'text-white'
                                    : 'text-slate-700'
                                }`}>
                                  {isOccupied ? (st.occupied_by ? `${st.occupied_by}` : 'Terisi') : st.name}
                                </span>
                                {isOccupied ? (
                                  <span className="block text-[9px] text-rose-600 truncate mt-0.5 font-medium">
                                    {st.aircraft_type ? `${st.aircraft_type}` : st.status}
                                  </span>
                                ) : (
                                  <span className={`block text-[9px] mt-0.5 ${isSelected ? 'text-blue-100' : 'text-emerald-600'}`}>
                                    Siap digunakan
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Notifikasi Peringatan jika semua stand penuh */}
                      {areAllStandsOccupied && (
                        <div className="bg-rose-50 border border-rose-300 p-2.5 text-xs text-rose-900 mt-2">
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                            <div>
                              <strong className="block font-semibold">Semua Stand Apron Penuh</strong>
                              <p className="text-[11px] leading-relaxed text-rose-800">
                                Seluruh stand apron di {targetMiniName} sedang terisi pada tanggal ini. Permohonan tidak dapat disetujui sampai ada stand yang kosong atau jadwal pendaratan disesuaikan.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                  <span className="text-slate-500">Alokasi Stand Apron:</span>
                  <span className="font-bold text-[#00a65a] bg-emerald-50 px-2.5 py-0.5 border border-emerald-200 font-mono text-xs">
                    {(app.specific_needs as any)?.allocated_stand || selectedStand || 'STAND 01'}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Khusus Non-Mini Airport: Penetapan Alokasi Aset (Hybrid 2 Segmen vs 1 Lokasi) */}
        {!isMini && (isAdminStep || currentStep > 3) && isHybrid && (
          <div className="mb-6 space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">
                Alokasi Aset Hybrid (Hanggar &amp; Apron) <span className="text-red-500">*</span>
              </label>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Admin wajib memverifikasi alokasi aset dan kapasitas untuk kedua segmen lokasi.
              </p>
            </div>

            {hybridSegments.map((seg, idx) => {
              const isApronSeg = (seg.location_type || '').toLowerCase().includes('apron');
              const segAssets = availableAssets.filter((a) =>
                (a.jenis_aset || '').toLowerCase().includes((seg.location_type || '').toLowerCase())
              );
              const segCap = seg.asset_id ? hybridCapacities[String(seg.asset_id)] : undefined;
              const segNights = Number(seg.nights || 1);
              const segCalc = calculateHybridRentalTotal([{ ...seg, nights: segNights }], aircraftDetails, availableAssets);
              const segBreakdown = segCalc.breakdown[0];

              return (
                <div
                  key={seg.id || idx}
                  className={`border border-slate-200 border-l-4 p-3.5 bg-slate-50/50 space-y-3 ${
                    isApronSeg ? 'border-l-amber-500' : 'border-l-[#3c8dbc]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase px-2 py-0.5 border ${
                        isApronSeg
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-blue-50 text-[#3c8dbc] border-blue-200'
                      }`}
                    >
                      {isApronSeg ? <Plane className="w-3.5 h-3.5" /> : <Warehouse className="w-3.5 h-3.5" />}
                      Segmen {idx + 1} &bull; {seg.location_type}
                    </span>
                    <span className="text-[11px] font-bold text-slate-600">{segNights} Malam</span>
                  </div>

                  <select
                    value={seg.asset_id || ''}
                    onChange={(e) => handleHybridAssetChange(idx, e.target.value)}
                    disabled={!isAdminStep || saving || !canValidate}
                    className="w-full border border-slate-300 px-3 py-2 rounded-none text-xs outline-none focus:border-[#3c8dbc] bg-white disabled:bg-slate-100 disabled:text-slate-500 font-medium"
                  >
                    <option value="">-- Pilih Aset {seg.location_type} --</option>
                    {segAssets.map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.kode_aset} - {asset.nama_aset}
                      </option>
                    ))}
                  </select>

                  {segBreakdown && segBreakdown.ratePerMalam > 0 && (
                    <div className="bg-white border border-slate-200 px-3 py-2 text-[11px] flex justify-between items-center">
                      <span className="text-slate-500">
                        Estimasi {seg.location_type} ({segNights} mlm &times; {formatRupiah(segBreakdown.ratePerMalam)}):
                      </span>
                      <strong className={isApronSeg ? 'text-amber-700' : 'text-[#3c8dbc]'}>
                        {formatRupiah(segBreakdown.subtotal)}
                      </strong>
                    </div>
                  )}

                  {segCap && renderCapacitySimulation(seg.location_type, segCap)}
                </div>
              );
            })}

            {hangarCalc.totalPerMalam > 0 && (() => {
              const hybridSummary = calculateHybridRentalTotal(hybridSegments, aircraftDetails, availableAssets);
              return (
                <div className="bg-[#f4f8fb] border border-[#d2e3ee] p-3 text-xs flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#3c8dbc] flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-[11px] text-slate-600">
                      Total Estimasi Gabungan (1 e-SKRD &bull; {hybridSummary.totalNights} malam):
                    </p>
                    <p className="text-xs font-bold text-[#3c8dbc]">{formatRupiah(hybridSummary.totalEstimasi)}</p>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {!isMini && (isAdminStep || currentStep > 3) && !isHybrid && (
          <div className="mb-6">
            <label htmlFor="alokasi-aset-select" className="block text-sm font-bold text-slate-800 mb-1">
              Alokasikan Aset <span className="text-red-500">*</span>
            </label>
            <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
              Admin harus menetapkan alokasi aset definitif kepada tenant.
            </p>
            <div className="relative">
              <select 
                id="alokasi-aset-select"
                value={selectedAssetId} 
                onChange={handleAssetSelect} 
                disabled={!isAdminStep || saving || !canValidate}
                className="w-full border-2 border-slate-200 px-3 py-2.5 rounded-none text-sm outline-none focus:border-[#3c8dbc] focus:ring-4 focus:ring-blue-50 bg-white disabled:bg-slate-100 disabled:text-slate-500 transition-all font-medium appearance-none"
              >
                <option value="">-- Silakan Pilih Aset --</option>
                {availableAssets.map(asset => (
                  <option key={asset.id} value={asset.id}>
                    {asset.kode_aset} - {asset.nama_aset}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/>
                </svg>
              </div>
            </div>
            {selectedAssetId && (() => {
              const asset = availableAssets.find(a => a.id.toString() === selectedAssetId);
              const isHanggar = asset?.jenis_aset?.toLowerCase().includes('hanggar');
              
              return (
                <div className="mt-3">
                  <div className="bg-[#f4f8fb] border border-[#d2e3ee] p-2.5 rounded-none text-xs text-slate-700 flex items-start gap-2 mb-3">
                    <Info className="w-4 h-4 text-[#3c8dbc] flex-shrink-0 mt-0.5" />
                    {isHanggar ? (
                      <div className="space-y-1">
                        <p className="text-[11px] leading-relaxed text-slate-600">
                          Tarif sewa hanggar dihitung <strong>per unit pesawat per malam</strong> sesuai Master Tarif resmi.
                        </p>
                        {hangarCalc.totalPerMalam > 0 && (
                          <p className="text-[11px] font-bold text-[#3c8dbc]">
                            Total: {formatRupiah(hangarCalc.totalPerMalam)} / malam ({hangarCalc.breakdown.length} armada) &bull; Estimasi: {formatRupiah(hangarCalc.totalEstimasi)} ({durasiMalam} malam)
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        Tarif Dasar Aset: <strong>{formatRupiah((asset as any)?.tarif_dasar || (asset as any)?.master_tariffs?.tarif)}{(asset as any)?.satuan ? ` / ${(asset as any).satuan}` : ''}</strong>
                      </p>
                    )}
                  </div>
                  
                  {isHanggar && fetchingCapacity && (
                    <div className="text-xs text-slate-500 flex items-center"><Loader2 className="w-3 h-3 mr-1 animate-spin"/> Mengecek kapasitas...</div>
                  )}
                  
                  {isHanggar && assetCapacity && !fetchingCapacity && renderCapacitySimulation('Hanggar', assetCapacity)}
                </div>
              );
            })()}
          </div>
        )}

        {isAdminStep && canValidate && (
          <div className="space-y-3 pt-4 border-t border-slate-100">
            {isMini && (
              <div className="bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-900 mb-2 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Terverifikasi sebagai <strong>Administrator {targetMiniName}</strong>.</span>
              </div>
            )}
            <button 
              onClick={() =>
                handleAction(
                  isMini ? 'Aktif' : ((isHangar || isApron) ? 'Aktif' : 'Draft Kontrak'),
                  isMini
                    ? selectedStand
                    : isHybrid
                      ? { location_segments: hybridSegments, hasSegmentOverCapacity: isAnyHybridOverCapacity }
                      : undefined
                )
              } 
              disabled={
                saving || 
                (isHybrid && (hasMissingHybridAsset || isAnyHybridOverCapacity)) ||
                (!isMini && !isHybrid && !!isOverCapacity) || 
                (isMini && (areAllStandsOccupied || !selectedStand || isSelectedStandOccupied))
              } 
              className={`w-full text-white py-3 px-4 rounded-none font-bold transition-all flex justify-center items-center shadow-sm disabled:opacity-70 disabled:cursor-not-allowed hover:shadow-md cursor-pointer ${
                (isHybrid && (hasMissingHybridAsset || isAnyHybridOverCapacity)) || (!isMini && !isHybrid && isOverCapacity) || (isMini && (areAllStandsOccupied || !selectedStand || isSelectedStandOccupied))
                  ? 'bg-slate-400' 
                  : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              {saving && <Loader2 className="w-5 h-5 animate-spin mr-2" />}
              {isMini 
                ? (areAllStandsOccupied 
                    ? 'Stand Apron Penuh' 
                    : isSelectedStandOccupied 
                    ? 'Stand Terisi - Pilih Stand Kosong' 
                    : !selectedStand 
                    ? 'Pilih Stand Apron Terlebih Dahulu' 
                    : 'Validasi & Terbitkan Izin Pendaratan Aktif') 
                : isHybrid
                    ? 'Validasi & Setujui Sewa Hybrid (Hanggar & Apron)'
                : (isHangar 
                    ? 'Validasi & Setujui Sewa Hanggar' 
                    : (isApron 
                        ? 'Validasi & Setujui Sewa Apron' 
                        : 'Validasi & Terbitkan Kontrak Sewa (Surat PKS)'))}
            </button>
            
            <button 
              onClick={() => handleAction('Ditolak')} 
              disabled={saving} 
              className="w-full bg-white hover:bg-red-50 text-red-600 border-2 border-red-100 hover:border-red-200 py-2.5 px-4 rounded-none font-bold transition-all flex justify-center items-center disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Tolak Permohonan
            </button>
          </div>
        )}

        {isAdminStep && !canValidate && (
          <div className="p-4 border-t border-slate-100">
            {!isAuthorizedForAirport ? (
              <div className="bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 text-left">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-semibold mb-1 text-amber-950">Wewenang Validasi Terbatas</strong>
                    <p className="leading-relaxed text-[11px]">{unauthorizedReason}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm text-slate-500 font-medium">Menunggu Validasi oleh Admin / Kadis</p>
              </div>
            )}
          </div>
        )}

        {(currentStep > 3 || ['Selesai', 'Expired', 'Ditolak', 'Rejected', 'Batal', 'Dibatalkan', 'Cancelled'].includes(app.status)) && (
          <div className="pt-4 border-t border-slate-100">
            <div className={`p-4 rounded-none flex flex-col gap-2 items-center text-center
              ${['Signed', 'Draft Kontrak', 'Approved', 'Aktif'].includes(app.status)
                ? 'bg-blue-50 border border-blue-100'
                : app.status === 'Selesai'
                  ? 'bg-emerald-50 border border-emerald-200'
                  : 'bg-red-50 border border-red-100'}
            `}>
              {['Signed', 'Draft Kontrak', 'Approved', 'Aktif', 'Selesai'].includes(app.status) ? (
                <CheckCircle2 className={`w-10 h-10 mb-1 ${app.status === 'Selesai' ? 'text-emerald-600' : 'text-blue-500'}`} />
              ) : (
                <X className="w-10 h-10 text-red-500 mb-1" />
              )}
              
              <div className="flex flex-col items-center">
                <p className="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1.5">Status Saat Ini</p>
                <StatusBadge status={app.status} className="text-xs px-4 py-1.5" />
              </div>

              {app.status === 'Draft Kontrak' && !isHangar && (
                <div className="w-full mt-3 flex flex-col gap-2">
                  <Link href={isKadis ? "/dinas/kontrak" : "/admin/kontrak"} className="w-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 py-2 px-3 rounded-none text-[13px] font-semibold text-center transition-colors shadow-xs flex items-center justify-center">
                    Lihat Dokumen PKS di Menu Kontrak
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
        
      </div>
    </div>
  );
};

export default AdminReviewActionPanel;
