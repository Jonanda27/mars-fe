import { Asset } from '@/types/asset';
import { Aircraft } from '@/types/aircraft';

export const calculateAircraftArea = (
  aircraft: Aircraft,
  masterAircraftTypes: { id: number; jenis_pesawat: string; luas_efektif_m2: string }[]
): number => {
  if (aircraft.custom_type_area) {
    return Number.parseFloat(aircraft.custom_type_area.toString());
  }
  if (aircraft.aircraft_types?.luas_efektif_m2) {
    return Number.parseFloat(aircraft.aircraft_types.luas_efektif_m2.toString());
  }
  if (aircraft.aircraft_type_id) {
    const masterType = masterAircraftTypes.find(t => t.id === aircraft.aircraft_type_id);
    if (masterType?.luas_efektif_m2) {
      return Number.parseFloat(masterType.luas_efektif_m2.toString());
    }
  }
  return 0;
};

export const calculateCalendarMonths = (
  startDateStr?: string,
  endDateStr?: string,
  fallbackMalam = 0
): number => {
  if (startDateStr && endDateStr) {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    if (!Number.isNaN(startDate.getTime()) && !Number.isNaN(endDate.getTime()) && endDate > startDate) {
      let diffMonths =
        (endDate.getFullYear() - startDate.getFullYear()) * 12 +
        (endDate.getMonth() - startDate.getMonth());
      if (endDate.getDate() > startDate.getDate()) {
        diffMonths += 1;
      }
      return Math.max(1, diffMonths);
    }
  }
  return fallbackMalam > 0 ? Math.max(1, Math.ceil(fallbackMalam / 30)) : 1;
};

export const calculateTotalLeaseEstimate = (
  assetsOrAsset: Asset | Asset[] | undefined,
  malam: number,
  startDate?: string,
  endDate?: string
): string => {
  const assets = Array.isArray(assetsOrAsset)
    ? assetsOrAsset
    : assetsOrAsset
      ? [assetsOrAsset]
      : [];
  const validAssets = assets.filter((a) => Boolean(a?.master_tariffs?.tarif));
  if (validAssets.length === 0) return '-';
  const monthlyRate = validAssets.reduce(
    (sum, a) => sum + Number(a.master_tariffs?.tarif || 0) * Number(a.luas || 0),
    0
  );
  const months = calculateCalendarMonths(startDate, endDate, malam);
  return (monthlyRate * months).toLocaleString('id-ID');
};
