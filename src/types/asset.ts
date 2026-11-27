export type JenisAsetOption = 'Hanggar' | 'Apron' | 'Ruangan';

export interface ActiveAircraftInfo {
  registration_number: string;
  jenis_pesawat: string;
  luas_efektif_m2?: number;
  tenant_name: string;
  entry_time?: string | null;
  parking_location?: string;
  status: string;
}

export interface CapacitySummary {
  totalArea: number;
  usedArea: number;
  remainingArea: number;
}

export interface Asset {
  id: number;
  airport_id?: number | null;
  zone_id?: number | null;
  kode_aset: string;
  jenis_aset: string;
  nama_aset: string;
  lokasi?: string;
  zona?: string;
  koordinat_gis?: string;
  luas?: number;
  satuan?: string;
  kapasitas?: string;
  kondisi?: string;
  status?: string;
  master_tariff_id?: number | null;
  foto?: string;
  dokumen_kepemilikan?: string;
  spesifikasi_detail?: any;
  created_at?: string;
  updated_at?: string;
  airports?: any;
  zones?: any;
  master_tariffs?: any;
  contracts?: any[];
  active_aircrafts?: ActiveAircraftInfo[];
  capacity_summary?: CapacitySummary;
}

