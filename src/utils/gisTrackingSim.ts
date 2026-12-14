import { AviationCategory } from '@/store/useGisStore';

export interface AdsbTrackUnit {
  id: string;
  callsign: string;
  icao24: string;
  aircraftType: string;
  category: AviationCategory;
  scope: 'local' | 'global';
  colorHex: string;
  routeLabel: string;
  speedKts: number;
  baseAltFt: number;
  periodMs: number;
  phaseOffset: number;
  waypoints: [number, number][];
}

export type GroundVehicleCategory = 'Follow-Me' | 'PKP-PK' | 'Tangki Avtur' | 'Patroli Avsec';

export interface GroundVehicleUnit {
  id: string;
  code: string;
  name: string;
  category: GroundVehicleCategory;
  colorHex: string;
  speedKmh: number;
  periodMs: number;
  phaseOffset: number;
  waypoints: [number, number][];
}

export const AVIATION_CATEGORY_META: Record<
  AviationCategory,
  { label: string; colorHex: string }
> = {
  commercial: { label: 'Commercial', colorHex: '#38bdf8' },
  perintis: { label: 'Perintis / Private', colorHex: '#facc15' },
  helicopter: { label: 'Heli / Offshore', colorHex: '#f59e0b' },
  military: { label: 'Military / VIP', colorHex: '#ef4444' },
};

export const SIMULATED_ADSB_UNITS: AdsbTrackUnit[] = [
  // === LOCAL TIMIKA (Bandara MOZES KILANGIN) ===
  {
    id: 'adsb-pk-mks',
    callsign: 'GIA654',
    icao24: '8A0412',
    aircraftType: 'Boeing 737-800',
    category: 'commercial',
    scope: 'local',
    colorHex: '#38bdf8',
    routeLabel: 'UPG -> TIM (Final RWY 12)',
    speedKts: 158,
    baseAltFt: 1850,
    periodMs: 42000,
    phaseOffset: 0.1,
    waypoints: [
      [136.835, -4.503],
      [136.858, -4.516],
      [136.878, -4.526],
      [136.898, -4.536],
      [136.918, -4.546],
    ],
  },
  {
    id: 'adsb-pk-tjb',
    callsign: 'PK-TJB',
    icao24: '8A19C4',
    aircraftType: 'Cessna 208B Caravan',
    category: 'perintis',
    scope: 'local',
    colorHex: '#facc15',
    routeLabel: 'TIM -> ILA (Perintis Departure)',
    speedKts: 132,
    baseAltFt: 3200,
    periodMs: 36000,
    phaseOffset: 0.4,
    waypoints: [
      [136.881, -4.527],
      [136.896, -4.516],
      [136.914, -4.502],
      [136.935, -4.486],
    ],
  },
  {
    id: 'adsb-pk-smg',
    callsign: 'WNI218',
    icao24: '8A08D1',
    aircraftType: 'ATR 72-600',
    category: 'commercial',
    scope: 'local',
    colorHex: '#38bdf8',
    routeLabel: 'TIM Orbit / Approach Pattern',
    speedKts: 185,
    baseAltFt: 4500,
    periodMs: 48000,
    phaseOffset: 0.65,
    waypoints: [
      [136.862, -4.512],
      [136.898, -4.512],
      [136.906, -4.538],
      [136.866, -4.541],
      [136.862, -4.512],
    ],
  },
  {
    id: 'adsb-pk-avi',
    callsign: 'PK-AVI',
    icao24: '8A2F09',
    aircraftType: 'Bell 412EP Heli',
    category: 'helicopter',
    scope: 'local',
    colorHex: '#f59e0b',
    routeLabel: 'TIM Helipad -> Portsite Sector',
    speedKts: 112,
    baseAltFt: 1150,
    periodMs: 30000,
    phaseOffset: 0.25,
    waypoints: [
      [136.8775, -4.5258],
      [136.871, -4.534],
      [136.862, -4.544],
      [136.871, -4.534],
      [136.8775, -4.5258],
    ],
  },

  // === GLOBAL / REGIONAL CORRIDORS (Tampil megah saat Globe 3D / Zoom-out) ===
  {
    id: 'adsb-global-gia652',
    callsign: 'GIA652',
    icao24: '8A0110',
    aircraftType: 'Boeing 737-800',
    category: 'commercial',
    scope: 'global',
    colorHex: '#38bdf8',
    routeLabel: 'CGK -> UPG -> TIM (Koridor Timur)',
    speedKts: 448,
    baseAltFt: 35000,
    periodMs: 65000,
    phaseOffset: 0.15,
    waypoints: [
      [106.655, -6.125],
      [119.554, -5.061],
      [128.089, -3.71],
      [136.885, -4.528],
    ],
  },
  {
    id: 'adsb-global-btk710',
    callsign: 'BTK710',
    icao24: '8A03B2',
    aircraftType: 'Airbus A320neo',
    category: 'commercial',
    scope: 'global',
    colorHex: '#38bdf8',
    routeLabel: 'SUB -> UPG -> DJJ (Sentani)',
    speedKts: 455,
    baseAltFt: 37000,
    periodMs: 70000,
    phaseOffset: 0.5,
    waypoints: [
      [112.787, -7.379],
      [119.554, -5.061],
      [131.287, -0.892],
      [140.516, -2.576],
    ],
  },
  {
    id: 'adsb-global-sia223',
    callsign: 'SIA223',
    icao24: '76CE23',
    aircraftType: 'Airbus A350-900',
    category: 'commercial',
    scope: 'global',
    colorHex: '#38bdf8',
    routeLabel: 'SIN -> DPS -> DRW -> SYD',
    speedKts: 492,
    baseAltFt: 39000,
    periodMs: 85000,
    phaseOffset: 0.3,
    waypoints: [
      [103.991, 1.364],
      [115.167, -8.748],
      [130.876, -12.414],
      [151.177, -33.946],
    ],
  },
  {
    id: 'adsb-global-tni04',
    callsign: 'TNI-04',
    icao24: '8A9904',
    aircraftType: 'C-130J Super Hercules',
    category: 'military',
    scope: 'global',
    colorHex: '#ef4444',
    routeLabel: 'UPG -> TIM -> BIK (Patroli Udara)',
    speedKts: 335,
    baseAltFt: 24000,
    periodMs: 58000,
    phaseOffset: 0.7,
    waypoints: [
      [119.554, -5.061],
      [129.0, -4.1],
      [136.885, -4.528],
      [136.108, -1.19],
    ],
  },
  {
    id: 'adsb-global-pkbrv',
    callsign: 'PK-BRV',
    icao24: '8A15E2',
    aircraftType: 'DHC-6 Twin Otter',
    category: 'perintis',
    scope: 'global',
    colorHex: '#facc15',
    routeLabel: 'TIM -> WMX -> DJJ (Papua Tengah)',
    speedKts: 155,
    baseAltFt: 11500,
    periodMs: 50000,
    phaseOffset: 0.45,
    waypoints: [
      [136.885, -4.528],
      [138.95, -4.1],
      [140.516, -2.576],
    ],
  },
];

export const SIMULATED_GROUND_VEHICLES: GroundVehicleUnit[] = [
  {
    id: 'gse-fm-01',
    code: 'FM-01',
    name: 'Follow-Me Ops 01',
    category: 'Follow-Me',
    colorHex: '#f59e0b',
    speedKmh: 28,
    periodMs: 26000,
    phaseOffset: 0.0,
    waypoints: [
      [136.8762, -4.5259],
      [136.8788, -4.5266],
      [136.8812, -4.5276],
      [136.8788, -4.5266],
      [136.8762, -4.5259],
    ],
  },
  {
    id: 'gse-pkp-01',
    code: 'PKP-01',
    name: 'Damkar Crash Tender 01',
    category: 'PKP-PK',
    colorHex: '#ef4444',
    speedKmh: 44,
    periodMs: 22000,
    phaseOffset: 0.35,
    waypoints: [
      [136.8794, -4.5254],
      [136.8832, -4.5271],
      [136.8862, -4.5285],
      [136.8832, -4.5271],
      [136.8794, -4.5254],
    ],
  },
  {
    id: 'gse-avt-02',
    code: 'AVT-02',
    name: 'Tangki Avtur 02',
    category: 'Tangki Avtur',
    colorHex: '#0ea5e9',
    speedKmh: 18,
    periodMs: 32000,
    phaseOffset: 0.55,
    waypoints: [
      [136.8756, -4.5271],
      [136.8773, -4.5265],
      [136.8791, -4.5263],
      [136.8773, -4.5265],
      [136.8756, -4.5271],
    ],
  },
  {
    id: 'gse-avs-03',
    code: 'AVS-03',
    name: 'Patroli Avsec 03',
    category: 'Patroli Avsec',
    colorHex: '#10b981',
    speedKmh: 34,
    periodMs: 38000,
    phaseOffset: 0.75,
    waypoints: [
      [136.8748, -4.5252],
      [136.8818, -4.5258],
      [136.8812, -4.5290],
      [136.8750, -4.5284],
      [136.8748, -4.5252],
    ],
  },
];

function computeBearingDeg(from: [number, number], to: [number, number]): number {
  const [lng1, lat1] = from;
  const [lng2, lat2] = to;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const rLat1 = (lat1 * Math.PI) / 180;
  const rLat2 = (lat2 * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(rLat2);
  const x =
    Math.cos(rLat1) * Math.sin(rLat2) -
    Math.sin(rLat1) * Math.cos(rLat2) * Math.cos(dLng);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

export function sampleWaypoints(
  waypoints: [number, number][],
  nowMs: number,
  periodMs: number,
  phaseOffset: number
): { lng: number; lat: number; heading: number } {
  if (waypoints.length < 2) {
    const [lng = 136.8775, lat = -4.5263] = waypoints[0] || [];
    return { lng, lat, heading: 0 };
  }

  const segCount = waypoints.length - 1;
  const tNorm = ((nowMs / periodMs + phaseOffset) % 1 + 1) % 1;
  const scaled = tNorm * segCount;
  const segIdx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - segIdx;

  const p0 = waypoints[segIdx];
  const p1 = waypoints[segIdx + 1];

  const lng = p0[0] + (p1[0] - p0[0]) * localT;
  const lat = p0[1] + (p1[1] - p0[1]) * localT;
  const heading = computeBearingDeg(p0, p1);

  return { lng, lat, heading };
}

export function sampleTrailWaypoints(
  waypoints: [number, number][],
  nowMs: number,
  periodMs: number,
  phaseOffset: number,
  steps = 8
): [number, number][] {
  const pts: [number, number][] = [];
  const trailSpanMs = periodMs * 0.22;
  for (let i = steps; i >= 0; i--) {
    const t = nowMs - (i / steps) * trailSpanMs;
    const { lng, lat } = sampleWaypoints(waypoints, t, periodMs, phaseOffset);
    pts.push([lng, lat]);
  }
  return pts;
}
