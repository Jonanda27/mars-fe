import { useState, useEffect, useCallback } from 'react';
import { rentalService } from '@/services/rentalService';
import { assetService } from '@/services/assetService';
import { aircraftService } from '@/services/aircraftService';
import { contractService } from '@/services/contractService';
import { Asset } from '@/types/asset';
import { Aircraft } from '@/types/aircraft';
import { RentalApplication } from '@/types/rental';
import { LocationSegment } from '../step2/types';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { safeJsonParse } from '@/utils/safeFormat';
import { getErrorMessage } from '@/services/api';

const filterAssetsByType = (assets: any[], appType: string, currentAssetId?: number | null) => {
  const typeStr = (appType || '').toLowerCase();
  return assets.filter((a: any) => {
    const isAvailable = a.status === 'Available' || a.status === 'Tersedia' || (currentAssetId && a.id === currentAssetId);
    if (!isAvailable) return false;

    const ja = (a.jenis_aset || '').toLowerCase();
    if (typeStr.includes('hybrid') || (typeStr.includes('hanggar') && typeStr.includes('apron'))) {
      return ja.includes('hanggar') || ja.includes('apron');
    }
    if (typeStr.includes('hanggar')) return ja.includes('hanggar');
    if (typeStr.includes('apron')) return ja.includes('apron');
    if (typeStr.includes('ruangan') || typeStr.includes('ruang')) {
      return !ja.includes('hanggar') && !ja.includes('apron') && (
        ja.includes('kantor') || ja.includes('office') || ja.includes('ruang') ||
        ja.includes('gudang') || ja.includes('konter') || ja.includes('kargo') ||
        ja.includes('lahan') || ja.includes('terminal') || ja.includes('komersial')
      );
    }
    return true;
  });
};

const getUsedAircraftInfo = (apps: any[], currentAppId: number, oldAppId: number | null) => {
  const usedIds = new Set<string>();
  const usedRegs = new Set<string>();

  (apps || []).forEach((a: any) => {
    const isCurrent = a.id === currentAppId || (oldAppId && a.id === oldAppId);
    const status = (a.status || '').trim().toLowerCase();
    const isTerminated = 
      status === 'rejected' || 
      status === 'terminated' || 
      status === 'expired' || 
      status === 'ditolak' || 
      status === 'dibatalkan' ||
      status === 'batal' ||
      status === 'cancelled' ||
      status === 'selesai' ||
      status === 'completed' ||
      status === 'checked-out';

    if (!isCurrent && !isTerminated) {
      let spec = a.specific_needs;
      if (typeof spec === 'string') {
        try { spec = JSON.parse(spec); } catch (e) { spec = {}; }
      }
      spec = spec || {};

      // 1. Single aircraft_id (biasa di Mini Airport)
      if (spec.aircraft_id !== undefined && spec.aircraft_id !== null && spec.aircraft_id !== '') {
        usedIds.add(spec.aircraft_id.toString());
      }

      // 2. Registration number (Mini Airport)
      if (spec.registration_number) {
        usedRegs.add(String(spec.registration_number).trim().toUpperCase());
      }

      // 3. Array of aircraft_ids (biasa di Sewa Hanggar)
      if (Array.isArray(spec.aircraft_ids)) {
        spec.aircraft_ids.forEach((id: any) => {
          if (id !== undefined && id !== null && id !== '') {
            usedIds.add(id.toString());
          }
        });
      }

      // 4. Array of aircraft_details
      if (Array.isArray(spec.aircraft_details)) {
        spec.aircraft_details.forEach((d: any) => {
          const detailId = d.aircraft_id || d.id;
          if (detailId !== undefined && detailId !== null) {
            usedIds.add(detailId.toString());
          }
          if (d.registration_number) {
            usedRegs.add(String(d.registration_number).trim().toUpperCase());
          }
        });
      }
    }
  });

  return { usedIds, usedRegs };
};

const applyRoomSpecs = (
  assets: any[],
  assetId: number | null | undefined,
  setZone: (val: string) => void,
  setType: (val: string) => void,
  setAC: (val: string) => void
) => {
  if (!assetId) return;
  const found = assets.find((a: any) => a.id === assetId);
  const spec = found?.spesifikasi_detail as any;
  if (!spec) return;

  if (spec.lokasi_zona === 'Di Dalam Terminal') setZone('dalam');
  else if (spec.lokasi_zona === 'Di Luar Terminal') setZone('luar');
  if (spec.tipe_ruangan) setType(spec.tipe_ruangan);
  if (spec.fasilitas_ac !== undefined) setAC(spec.fasilitas_ac ? 'dengan' : 'tanpa');
};

export function useApplicationDetailState(id: string) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isExtension, setIsExtension] = useState(false);
  const [app, setApp] = useState<RentalApplication | null>(null);

  // States for filling details
  const [availableAssets, setAvailableAssets] = useState<Asset[]>([]);
  const [tenantAircrafts, setTenantAircrafts] = useState<Aircraft[]>([]);
  const [allTenantAircrafts, setAllTenantAircrafts] = useState<Aircraft[]>([]);
  const [assetCapacity, setAssetCapacity] = useState<{ isHangar: boolean; totalArea: number; usedArea: number; remainingArea: number } | null>(null);
  
  const [formData, setFormData] = useState<{
    application_type: string;
    asset_id: string;
    asset_ids?: string[];
    start_date: string;
    end_date: string;
  }>({
    application_type: 'Sewa Hanggar',
    asset_id: '',
    asset_ids: [],
    start_date: '',
    end_date: '',
  });

  const [specificNeeds, setSpecificNeeds] = useState<{
    aircraft_ids: string[];
    kebutuhan_ruang_pendukung: string;
    location_segments?: LocationSegment[];
  }>({
    aircraft_ids: [],
    kebutuhan_ruang_pendukung: '',
    location_segments: []
  });

  // Room preference states (for Sewa Ruangan)
  const [roomZone, setRoomZone] = useState<string>('');
  const [roomType, setRoomType] = useState<string>('');
  const [roomAC, setRoomAC] = useState<string>('');

  // Modal & Form state for new aircraft
  const [showAircraftModal, setShowAircraftModal] = useState(false);
  const [savingAircraft, setSavingAircraft] = useState(false);
  const [masterAircraftTypes, setMasterAircraftTypes] = useState<{id: number; jenis_pesawat: string; luas_efektif_m2: string}[]>([]);
  const [newAircraftData, setNewAircraftData] = useState({
    registrasi: '',
    tipe: '',
    customTipe: '',
    customLuas: '',
    mtow: '',
    kapasitasPenumpang: '10',
    fotoPreview: ''
  });

  const fetchAssetsAndAircrafts = useCallback(async (appType: string, currentAssetId?: number | null, oldContractParam?: any) => {
    try {
      const [assetsData, aircraftsData, appsData, typesData] = await Promise.all([
        assetService.getAssets(),
        aircraftService.getTenantAircrafts(),
        rentalService.getTenantApplications(),
        aircraftService.getMasterTypes()
      ]);

      setMasterAircraftTypes(typesData);
      setAvailableAssets(filterAssetsByType(assetsData, appType, currentAssetId));

      const typeStr = (appType || '').toLowerCase();
      if (typeStr.includes('ruangan')) {
        applyRoomSpecs(assetsData, currentAssetId, setRoomZone, setRoomType, setRoomAC);
      }
      
      const oldAppId = oldContractParam?.rental_applications?.[0]?.id || null;
      const { usedIds, usedRegs } = getUsedAircraftInfo(appsData, Number.parseInt(id, 10), oldAppId);

      setAllTenantAircrafts(aircraftsData);
      setTenantAircrafts(
        (aircraftsData || []).filter((a: any) => {
          const idStr = a.id?.toString();
          const regUpper = (a.registration_number || '').trim().toUpperCase();
          const isUsed = (idStr && usedIds.has(idStr)) || (regUpper && usedRegs.has(regUpper));
          return !isUsed;
        })
      );
    } catch (err) {
      console.error("Error fetching reference data", err);
    }
  }, [id]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const appData = await rentalService.getApplicationById(Number.parseInt(id, 10));
      setApp(appData);

      const extendContractId = appData.specific_needs?.extend_from_contract_id;
      let oldContract: any = null;
      if (extendContractId) {
        setIsExtension(true);
        try {
          oldContract = await contractService.getTenantContractById(extendContractId);
        } catch (e) {
          console.error("Failed to fetch old contract", e);
        }
      }

      if (appData.status === 'Surat Disetujui' || appData.status === 'Menunggu Validasi Admin') {
        fetchAssetsAndAircrafts(appData.application_type || 'Sewa Hanggar', appData.asset_id || (oldContract?.asset_id), oldContract);
      }
      
      let initAssetId = appData.asset_id?.toString() || '';
      let initStartDate = appData.start_date ? dayjs(appData.start_date).format('YYYY-MM-DD') : '';
      let initEndDate = appData.end_date ? dayjs(appData.end_date).format('YYYY-MM-DD') : '';
      let parsedSpec = appData.specific_needs;
      if (typeof parsedSpec === 'string') {
        try { parsedSpec = JSON.parse(parsedSpec); } catch (e) { parsedSpec = {}; }
      }
      parsedSpec = parsedSpec || {};

      let initAircrafts = Array.isArray(parsedSpec.aircraft_ids) ? parsedSpec.aircraft_ids : [];

      if (oldContract && appData.status === 'Surat Disetujui' && !appData.asset_id) {
        initAssetId = oldContract.asset_id?.toString() || '';
        initStartDate = oldContract.end_date ? dayjs(oldContract.end_date).add(1, 'day').format('YYYY-MM-DD') : '';
        const oldSpec = safeJsonParse<Record<string, any>>(oldContract.rental_applications?.[0]?.specific_needs, {});
        if (initAircrafts.length === 0 && oldSpec?.aircraft_ids) {
          initAircrafts = oldSpec.aircraft_ids;
        }
      }

      const initAssetIds = Array.isArray((appData as any).rental_application_assets) && (appData as any).rental_application_assets.length > 0
        ? (appData as any).rental_application_assets.map((r: any) => String(r.asset_id)).filter(Boolean)
        : (initAssetId ? [initAssetId] : []);

      setFormData(prev => ({
        ...prev,
        application_type: appData.application_type || 'Sewa Hanggar',
        asset_id: initAssetId,
        asset_ids: initAssetIds,
        start_date: initStartDate,
        end_date: initEndDate,
      }));
        
      setSpecificNeeds({
        aircraft_ids: initAircrafts,
        kebutuhan_ruang_pendukung: parsedSpec.facilities || parsedSpec.kebutuhan_ruang_pendukung || '',
        location_segments: Array.isArray(parsedSpec.location_segments) ? parsedSpec.location_segments : []
      });

      if (initAssetId) {
        try {
          const capacity = await assetService.getAssetCapacity(Number.parseInt(initAssetId, 10), Number.parseInt(id, 10));
          setAssetCapacity(capacity);
        } catch (capErr) {
          console.error("Gagal memuat kapasitas aset awal:", capErr);
        }
      }

    } catch (error) {
      console.error(error);
      toast.error("Gagal memuat data permohonan");
    } finally {
      setLoading(false);
    }
  }, [id, fetchAssetsAndAircrafts]);

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id, fetchData]);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    // Validasi input tanggal
    if (name === 'end_date' && formData.start_date) {
      if (dayjs(value).isBefore(dayjs(formData.start_date))) {
        toast.error("Tanggal Selesai tidak boleh lebih awal dari Tanggal Mulai.");
        return;
      }
    }

    if (name === 'start_date' && formData.end_date) {
      if (dayjs(value).isAfter(dayjs(formData.end_date))) {
        setFormData(prev => ({ ...prev, [name]: value, end_date: '' }));
        return;
      }
    }

    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'asset_id' && value) {
      try {
        const capacity = await assetService.getAssetCapacity(Number.parseInt(value, 10), Number.parseInt(id, 10));
        setAssetCapacity(capacity);
      } catch (err) {
        console.error(err);
        setAssetCapacity(null);
      }
    }
  };

  const handleNeedsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setSpecificNeeds(prev => ({ ...prev, [name]: value }));
  };

  const handleNewAircraftChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'registrasi') {
      setNewAircraftData(prev => ({ ...prev, [name]: value.toUpperCase() }));
    } else {
      setNewAircraftData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewAircraftData({ ...newAircraftData, fotoPreview: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateAircraft = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    const isCustom = newAircraftData.tipe === 'Lainnya';
    const finalTipe = isCustom ? newAircraftData.customTipe : newAircraftData.tipe;

    if (!newAircraftData.registrasi || !finalTipe || !newAircraftData.mtow || (isCustom && !newAircraftData.customLuas)) {
      toast.error("Mohon lengkapi Nomor Registrasi, Tipe Pesawat, Luas, dan Berat MTOW!");
      return;
    }

    try {
      setSavingAircraft(true);
      const newPesawat = await aircraftService.createTenantAircraft({
        registration_number: newAircraftData.registrasi.toUpperCase(),
        aircraft_type_id: isCustom ? undefined : Number(newAircraftData.tipe),
        custom_type_name: isCustom ? newAircraftData.customTipe : undefined,
        custom_type_area: isCustom ? newAircraftData.customLuas : undefined,
        mtow: Number(newAircraftData.mtow),
        capacity: Number(newAircraftData.kapasitasPenumpang),
        status: 'aktif',
        foto: newAircraftData.fotoPreview || "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80"
      });
      
      setTenantAircrafts(prev => [newPesawat, ...prev]);
      setSpecificNeeds(prev => ({
        ...prev,
        aircraft_ids: [...prev.aircraft_ids, newPesawat.id!.toString()]
      }));
      
      toast.success(`Pesawat ${newPesawat.registration_number} berhasil didaftarkan!`);
      setShowAircraftModal(false);
      setNewAircraftData({ registrasi: '', tipe: '', customTipe: '', customLuas: '', mtow: '', kapasitasPenumpang: '10', fotoPreview: '' });
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menyimpan pesawat');
    } finally {
      setSavingAircraft(false);
    }
  };

  const handleSubmitDetails = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const appTypeLower = formData.application_type.toLowerCase();
      const isHangarApp = appTypeLower.includes('hanggar') || appTypeLower.includes('apron');
      
      if (isHangarApp && specificNeeds.aircraft_ids.length === 0) {
        throw new Error('Pilih minimal satu armada pesawat untuk disewa di Hanggar / Apron');
      }

      const rawSegments = Array.isArray(specificNeeds.location_segments) ? specificNeeds.location_segments : [];
      let finalAssetId = formData.asset_id;
      let finalStartDate = formData.start_date;
      let finalEndDate = formData.end_date;
      let normalizedSegments: LocationSegment[] | undefined = undefined;

      if (isHangarApp && rawSegments.length > 0) {
        for (let i = 0; i < rawSegments.length; i++) {
          const seg = rawSegments[i];
          if (!seg.asset_id || !seg.start_date || !seg.end_date) {
            throw new Error(`Lengkapi aset dan tanggal pada Segmen ${i + 1}`);
          }
          if (dayjs(seg.end_date).isBefore(dayjs(seg.start_date))) {
            throw new Error(`Tanggal Selesai Segmen ${i + 1} tidak boleh lebih awal dari Tanggal Mulai`);
          }
        }

        normalizedSegments = rawSegments.map((seg) => {
          const matchedAsset = availableAssets.find((a) => a.id.toString() === String(seg.asset_id));
          const nights = Math.max(1, dayjs(seg.end_date).diff(dayjs(seg.start_date), 'day'));
          return {
            ...seg,
            asset_name: matchedAsset?.nama_aset || seg.asset_name || seg.location_type,
            nights
          };
        });

        finalAssetId = String(normalizedSegments[0].asset_id);
        finalStartDate = normalizedSegments.reduce(
          (min, s) => (dayjs(s.start_date).isBefore(dayjs(min)) ? s.start_date : min),
          normalizedSegments[0].start_date
        );
        finalEndDate = normalizedSegments.reduce(
          (max, s) => (dayjs(s.end_date).isAfter(dayjs(max)) ? s.end_date : max),
          normalizedSegments[0].end_date
        );
      }

      const selectedRoomIds = !isHangarApp
        ? (formData.asset_ids && formData.asset_ids.length > 0
            ? formData.asset_ids
            : (finalAssetId ? [finalAssetId] : []))
        : undefined;

      await rentalService.completeDetails(Number.parseInt(id, 10), {
        application_type: formData.application_type,
        asset_id: finalAssetId,
        ...(selectedRoomIds ? { asset_ids: selectedRoomIds } : {}),
        start_date: finalStartDate,
        end_date: finalEndDate,
        purpose: app?.purpose,
        specific_needs: {
          ...app?.specific_needs,
          aircraft_ids: isHangarApp ? specificNeeds.aircraft_ids : [],
          facilities: specificNeeds.kebutuhan_ruang_pendukung,
          ...(normalizedSegments ? { location_segments: normalizedSegments } : { location_segments: [] })
        }
      });

      toast.success('Detail sewa berhasil disimpan! Menunggu validasi admin.');
      fetchData();
    } catch (err: any) {
      toast.error(getErrorMessage(err) || 'Gagal menyimpan detail sewa');
    } finally {
      setSaving(false);
    }
  };

  return {
    loading,
    saving,
    isExtension,
    app,
    availableAssets,
    tenantAircrafts,
    allTenantAircrafts,
    assetCapacity,
    formData,
    setFormData,
    specificNeeds,
    setSpecificNeeds,
    roomZone,
    setRoomZone,
    roomType,
    setRoomType,
    roomAC,
    setRoomAC,
    showAircraftModal,
    setShowAircraftModal,
    savingAircraft,
    masterAircraftTypes,
    newAircraftData,
    fetchData,
    handleChange,
    handleNeedsChange,
    handleNewAircraftChange,
    handleFileChange,
    handleCreateAircraft,
    handleSubmitDetails,
  };
}
