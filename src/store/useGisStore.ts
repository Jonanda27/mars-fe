import { create } from 'zustand';
import { Asset } from '@/types/asset';

export type GisPanelType = 'katalog-aset' | 'detail-aset' | 'tentang';
export type GisBasemapMode = 'satellite' | 'osm';
export type AviationCategory = 'commercial' | 'perintis' | 'helicopter' | 'military';
export type GisMapAction =
  | 'reset'
  | 'zoomIn'
  | 'zoomOut'
  | 'panUp'
  | 'panDown'
  | 'panLeft'
  | 'panRight'
  | null;

interface PanelState {
  type: GisPanelType;
  title: string;
}

export interface WeatherSummary {
  temperature: number;
  windSpeed: number;
  windDirection: number;
  humidity: number;
  weatherCode: number;
  radarTimestamp?: string | null;
}

interface GisStore {
  activePanels: PanelState[];
  selectedAsset: Asset | null;

  // Map & Layer Controls
  basemap: GisBasemapMode;
  is3D: boolean;
  isGlobe: boolean;
  showFlightRoutes: boolean;
  showWeatherRadar: boolean;
  showAdsbAircraft: boolean;
  showGroundVehicles: boolean;
  showDayNight: boolean;
  showWindParticles: boolean;
  showMetar: boolean;
  aviationCategories: Record<AviationCategory, boolean>;
  isPickMode: boolean;
  isDrawMode: boolean;

  // Live Telemetry
  cursorCoord: { lat: number; lng: number } | null;
  currentZoom: number;
  weatherSummary: WeatherSummary | null;
  mapAction: { type: GisMapAction; nonce: number } | null;

  openPanel: (type: GisPanelType, title: string) => void;
  closePanel: (type: GisPanelType) => void;
  closePanelsToTheRight: (index: number) => void;
  clearPanels: () => void;
  setSelectedAsset: (asset: Asset | null) => void;
  resetMapContext: () => void;

  setBasemap: (mode: GisBasemapMode) => void;
  setIs3D: (val: boolean) => void;
  setIsGlobe: (val: boolean) => void;
  setShowFlightRoutes: (val: boolean) => void;
  setShowWeatherRadar: (val: boolean) => void;
  setShowAdsbAircraft: (val: boolean) => void;
  setShowGroundVehicles: (val: boolean) => void;
  setShowDayNight: (val: boolean) => void;
  setShowWindParticles: (val: boolean) => void;
  setShowMetar: (val: boolean) => void;
  toggleAviationCategory: (cat: AviationCategory) => void;
  setAllAviationCategories: (enabled: boolean) => void;
  setIsPickMode: (val: boolean) => void;
  setIsDrawMode: (val: boolean) => void;
  setCursorCoord: (coord: { lat: number; lng: number } | null) => void;
  setCurrentZoom: (zoom: number) => void;
  setWeatherSummary: (weather: WeatherSummary | null) => void;
  triggerMapAction: (type: GisMapAction) => void;
}

export const useGisStore = create<GisStore>((set) => ({
  activePanels: [],
  selectedAsset: null,

  basemap: 'satellite',
  is3D: true,
  isGlobe: false,
  showFlightRoutes: false,
  showWeatherRadar: false,
  showAdsbAircraft: true,
  showGroundVehicles: true,
  showDayNight: true,
  showWindParticles: true,
  showMetar: true,
  aviationCategories: {
    commercial: true,
    perintis: true,
    helicopter: true,
    military: true,
  },
  isPickMode: false,
  isDrawMode: false,

  cursorCoord: null,
  currentZoom: 16.3,
  weatherSummary: null,
  mapAction: null,

  openPanel: (type, title) => {
    set((state) => {
      if (state.activePanels.some((p) => p.type === type)) {
        return state;
      }
      return {
        activePanels: [...state.activePanels, { type, title }],
      };
    });
  },

  closePanel: (type) => {
    set((state) => ({
      activePanels: state.activePanels.filter((p) => p.type !== type),
      selectedAsset: type === 'detail-aset' ? null : state.selectedAsset,
    }));
  },

  closePanelsToTheRight: (index) => {
    set((state) => ({
      activePanels: state.activePanels.slice(0, index + 1),
    }));
  },

  clearPanels: () => {
    set({ activePanels: [], selectedAsset: null });
  },

  setSelectedAsset: (asset) => {
    set({ selectedAsset: asset });
  },

  resetMapContext: () => {
    set({ activePanels: [], selectedAsset: null });
  },

  setBasemap: (basemap) => set({ basemap }),
  setIs3D: (is3D) => set({ is3D }),
  setIsGlobe: (isGlobe) => set({ isGlobe }),
  setShowFlightRoutes: (showFlightRoutes) => set({ showFlightRoutes }),
  setShowWeatherRadar: (showWeatherRadar) => set({ showWeatherRadar }),
  setShowAdsbAircraft: (showAdsbAircraft) => set({ showAdsbAircraft }),
  setShowGroundVehicles: (showGroundVehicles) => set({ showGroundVehicles }),
  setShowDayNight: (showDayNight) => set({ showDayNight }),
  setShowWindParticles: (showWindParticles) => set({ showWindParticles }),
  setShowMetar: (showMetar) => set({ showMetar }),
  toggleAviationCategory: (cat) =>
    set((state) => ({
      aviationCategories: {
        ...state.aviationCategories,
        [cat]: !state.aviationCategories[cat],
      },
    })),
  setAllAviationCategories: (enabled) =>
    set({
      aviationCategories: {
        commercial: enabled,
        perintis: enabled,
        helicopter: enabled,
        military: enabled,
      },
    }),
  setIsPickMode: (isPickMode) => set({ isPickMode }),
  setIsDrawMode: (isDrawMode) => set({ isDrawMode }),
  setCursorCoord: (cursorCoord) => set({ cursorCoord }),
  setCurrentZoom: (currentZoom) => set({ currentZoom }),
  setWeatherSummary: (weatherSummary) => set({ weatherSummary }),
  triggerMapAction: (type) => set({ mapAction: { type, nonce: Date.now() } }),
}));
