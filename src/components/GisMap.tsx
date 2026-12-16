"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Asset } from '@/types/asset';
import { assetService } from '@/services/assetService';
import { useGisStore, AviationCategory } from '@/store/useGisStore';
import { useShallow } from 'zustand/react/shallow';
import toast from 'react-hot-toast';
import { RotateCcw, Crosshair, Copy, Check, X, Globe, PenTool, Undo2, Save, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  SIMULATED_ADSB_UNITS,
  SIMULATED_GROUND_VEHICLES,
  AVIATION_CATEGORY_META,
  sampleWaypoints,
  sampleTrailWaypoints,
} from '@/utils/gisTrackingSim';
import { buildNightTerminatorGeoJson } from '@/utils/solarTerminator';
import {
  Aircraft3DLayer,
  Aircraft3DInstance,
  AircraftModelKind,
} from '@/utils/aircraft3dLayer';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inferAircraftModelKind(aircraftType: string): AircraftModelKind {
  const t = (aircraftType || '').toLowerCase();
  if (t.includes('bell') || t.includes('as350') || t.includes('heli') || t.includes('ec135') || t.includes('h125')) {
    return 'helicopter';
  }
  if (t.includes('cessna') || t.includes('caravan') || t.includes('atr') || t.includes('twin otter') || t.includes('dhc')) {
    return 'turboprop';
  }
  return 'jet';
}

function parseAssetCoords(asset: Asset): [number, number] | null {
  const customPoly = asset.spesifikasi_detail?.gis_polygon;
  if (Array.isArray(customPoly) && customPoly.length >= 4) {
    const ring = customPoly.slice(0, -1);
    const lng = ring.reduce((acc: number, pt: [number, number]) => acc + pt[0], 0) / ring.length;
    const lat = ring.reduce((acc: number, pt: [number, number]) => acc + pt[1], 0) / ring.length;
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) return [lat, lng];
  }
  if (asset.koordinat_gis) {
    const parts = asset.koordinat_gis.split(',');
    if (parts.length === 2) {
      const lat = Number.parseFloat(parts[0].trim());
      const lng = Number.parseFloat(parts[1].trim());
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) return [lat, lng];
    }
  }
  return null;
}

interface GisMapProps {
  readonly assets: Asset[];
  readonly onAssetsUpdated?: () => void;
}

interface AirportWeatherData {
  temperature: number;
  windSpeed: number;
  windDirection: number;
  humidity: number;
  weatherCode: number;
}

interface LiveAdsbAircraft {
  id: string;
  icao24: string;
  callsign: string;
  aircraftType: string;
  category: AviationCategory;
  colorHex: string;
  lat: number;
  lng: number;
  altitudeFt: number;
  speedKts: number;
  headingDeg: number;
  source: string;
  region: string;
}

interface MetarStation {
  icaoId: string;
  name: string;
  lat: number;
  lon: number;
  temp: number | null;
  dewp: number | null;
  wspd: number;
  wdir: number | string;
  visib: number | string;
  altim: number | null;
  fltCat: string;
  clouds: { cover: string; base: number | null }[];
  rawOb: string;
  obsTime: string | null;
}

const DEFAULT_CENTER: [number, number] = [136.8775, -4.5263];
const DEFAULT_ZOOM = 16.3;
const DEFAULT_PITCH = 55;
const DEFAULT_BEARING = -25;

const TIMIKA_HUB: { code: string; name: string; coords: [number, number] } = {
  code: 'TIM',
  name: 'Mozes Kilangin (Timika)',
  coords: [136.8850, -4.5284],
};

const MINI_AIRPORT_DESTINATIONS: { code: string; name: string; coords: [number, number] }[] = [
  { code: 'ILA', name: 'Ilaga (Aminggaru)', coords: [137.6256, -3.9756] },
  { code: 'EWI', name: 'Enarotali (Paniai)', coords: [136.3767, -3.9278] },
  { code: 'UGU', name: 'Bilogai (Sugapa)', coords: [137.0322, -3.7400] },
];

/**
 * Membuat kurva lengkung halus antara dua titik koordinat (untuk jalur penerbangan perintis)
 */
function buildCurvedFlightArc(
  start: [number, number],
  end: [number, number],
  steps = 64,
  curveOffset = 0.14
): [number, number][] {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const midLng = (start[0] + end[0]) / 2 - dy * curveOffset;
  const midLat = (start[1] + end[1]) / 2 + dx * curveOffset;

  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lng = inv * inv * start[0] + 2 * inv * t * midLng + t * t * end[0];
    const lat = inv * inv * start[1] + 2 * inv * t * midLat + t * t * end[1];
    coords.push([lng, lat]);
  }
  return coords;
}

function getAssetColor(asset: Asset): string {
  let status = asset.status || 'Available';

  if (asset.contracts && asset.contracts.length > 0) {
    const activeContract = asset.contracts.find(
      (c) => c.status === 'Active' || c.status === 'Approved' || c.status === 'Aktif' || c.status === 'Signed'
    );
    if (activeContract) status = 'Occupied';
  }
  if (asset.active_aircrafts && asset.active_aircrafts.length > 0) {
    status = 'Occupied';
  }

  switch (status.toLowerCase()) {
    case 'available':
    case 'tersedia':
      return '#22c55e'; // Green 500
    case 'occupied':
    case 'disewa':
    case 'rented':
      return '#2563eb'; // Blue 600
    case 'expiring':
      return '#facc15'; // Yellow 400
    case 'maintenance':
    case 'problem':
      return '#dc2626'; // Red 600
    default:
      return '#94a3b8'; // Slate 400
  }
}

function getAssetStatusLabel(asset: Asset): string {
  if (asset.active_aircrafts && asset.active_aircrafts.length > 0) {
    return `Terisi (${asset.active_aircrafts.length} Pesawat)`;
  }
  if (asset.contracts && asset.contracts.length > 0) {
    const activeContract = asset.contracts.find(
      (c) => c.status === 'Active' || c.status === 'Approved' || c.status === 'Aktif' || c.status === 'Signed'
    );
    if (activeContract) return 'Disewa (Occupied)';
  }
  return asset.status || 'Available';
}

/**
 * Membuat poligon GeoJSON persegi panjang berorientasi (mengikuti sudut runway ~ -32°)
 * untuk dirender sebagai objek 3D Extrusion di MapLibre GL JS.
 */
function createRotatedRectPolygon(
  lng: number,
  lat: number,
  widthMeters: number,
  depthMeters: number,
  angleDeg = -32
): [number, number][] {
  const rad = (angleDeg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);

  // Konversi meter ke derajat di sekitar garis lintang Timika (-4.5°)
  const metersPerDegLat = 110574;
  const metersPerDegLng = 111320 * Math.cos((lat * Math.PI) / 180);

  const hw = widthMeters / 2;
  const hd = depthMeters / 2;

  const corners: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
    [-hw, -hd],
  ];

  return corners.map(([x, y]) => {
    const rx = x * cosA - y * sinA;
    const ry = x * sinA + y * cosA;
    return [lng + rx / metersPerDegLng, lat + ry / metersPerDegLat];
  });
}

function buildAssetsGeoJson(assets: Asset[]) {
  const polygonFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const labelFeatures: GeoJSON.Feature<GeoJSON.Point>[] = [];

  for (const asset of assets) {
    const customPoly = asset.spesifikasi_detail?.gis_polygon;
    const hasCustomPolygon = Array.isArray(customPoly) && customPoly.length >= 4;

    let lat = Number.NaN;
    let lng = Number.NaN;

    if (asset.koordinat_gis) {
      const parts = asset.koordinat_gis.split(',');
      if (parts.length === 2) {
        lat = Number.parseFloat(parts[0].trim());
        lng = Number.parseFloat(parts[1].trim());
      }
    }

    if ((Number.isNaN(lat) || Number.isNaN(lng)) && hasCustomPolygon) {
      const ring = customPoly.slice(0, -1);
      if (ring.length > 0) {
        lng = ring.reduce((acc: number, pt: [number, number]) => acc + pt[0], 0) / ring.length;
        lat = ring.reduce((acc: number, pt: [number, number]) => acc + pt[1], 0) / ring.length;
      }
    }

    if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

    const jenis = (asset.jenis_aset || '').toLowerCase();
    let width = 26;
    let depth = 18;
    let height = 9;

    if (jenis.includes('hanggar')) {
      width = 56;
      depth = 48;
      height = 22;
    } else if (jenis.includes('apron')) {
      width = 148;
      depth = 96;
      height = 2.5;
    } else {
      const luas = Number(asset.luas || 30);
      width = Math.max(20, Math.min(42, Math.sqrt(luas) * 3.2));
      depth = Math.max(16, Math.min(30, Math.sqrt(luas) * 2.2));
      height = luas >= 60 ? 12 : 8;
    }

    const color = getAssetColor(asset);
    const statusLabel = getAssetStatusLabel(asset);
    const polygonRing: [number, number][] = hasCustomPolygon
      ? customPoly
      : createRotatedRectPolygon(lng, lat, width, depth, -35);

    polygonFeatures.push({
      type: 'Feature',
      id: asset.id,
      properties: {
        id: asset.id,
        kode_aset: asset.kode_aset,
        nama_aset: asset.nama_aset,
        jenis_aset: asset.jenis_aset,
        status_label: statusLabel,
        luas: asset.luas || 0,
        active_aircraft_count: asset.active_aircrafts?.length || 0,
        color,
        height,
        base_height: 0,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [polygonRing],
      },
    });

    labelFeatures.push({
      type: 'Feature',
      id: asset.id,
      properties: {
        id: asset.id,
        kode_aset: asset.kode_aset,
        nama_aset: asset.nama_aset,
        color,
      },
      geometry: {
        type: 'Point',
        coordinates: [lng, lat],
      },
    });
  }

  return {
    polygons: {
      type: 'FeatureCollection' as const,
      features: polygonFeatures,
    },
    labels: {
      type: 'FeatureCollection' as const,
      features: labelFeatures,
    },
  };
}

export default function GisMap({ assets, onAssetsUpdated }: GisMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const assetsRef = useRef<Asset[]>(assets);

  const [weatherData, setWeatherData] = useState<AirportWeatherData | null>(null);
  const [radarTimestamp, setRadarTimestamp] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState<boolean>(false);
  const [pickedCoord, setPickedCoord] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [drawPoints, setDrawPoints] = useState<[number, number][]>([]);
  const [targetAssetId, setTargetAssetId] = useState<string>('');
  const [isSavingPolygon, setIsSavingPolygon] = useState<boolean>(false);
  const [liveAdsbAircraft, setLiveAdsbAircraft] = useState<LiveAdsbAircraft[]>([]);
  const [isAviationFilterOpen, setIsAviationFilterOpen] = useState<boolean>(true);
  const [metarStations, setMetarStations] = useState<MetarStation[]>([]);
  const [isMetarOpen, setIsMetarOpen] = useState<boolean>(false);

  const isPickModeRef = useRef<boolean>(false);
  const isDrawModeRef = useRef<boolean>(false);
  const prevShowRoutesRef = useRef<boolean>(false);
  const showAdsbAircraftRef = useRef<boolean>(true);
  const showGroundVehiclesRef = useRef<boolean>(true);
  const isGlobeRef = useRef<boolean>(false);
  const is3DRef = useRef<boolean>(true);
  const aviationCategoriesRef = useRef<Record<AviationCategory, boolean>>({
    commercial: true,
    perintis: true,
    helicopter: true,
    military: true,
  });
  const windCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pickMarkerRef = useRef<maplibregl.Marker | null>(null);
  const aircraftMarkersRef = useRef<maplibregl.Marker[]>([]);
  const routeAirportMarkersRef = useRef<maplibregl.Marker[]>([]);
  const flightAnimFrameRef = useRef<number | null>(null);

  const {
    selectedAsset, setSelectedAsset, openPanel, closePanelsToTheRight,
    basemap,
    is3D, setIs3D,
    isGlobe, setIsGlobe,
    showFlightRoutes,
    showWeatherRadar,
    showAdsbAircraft,
    showGroundVehicles,
    showDayNight,
    showWindParticles,
    showMetar,
    aviationCategories, toggleAviationCategory, setAllAviationCategories,
    isPickMode, setIsPickMode,
    isDrawMode, setIsDrawMode,
    setCursorCoord, setCurrentZoom, setWeatherSummary,
    mapAction,
  } = useGisStore(
    useShallow((s) => ({
      selectedAsset: s.selectedAsset,
      setSelectedAsset: s.setSelectedAsset,
      openPanel: s.openPanel,
      closePanelsToTheRight: s.closePanelsToTheRight,
      basemap: s.basemap,
      is3D: s.is3D,
      setIs3D: s.setIs3D,
      isGlobe: s.isGlobe,
      setIsGlobe: s.setIsGlobe,
      showFlightRoutes: s.showFlightRoutes,
      showWeatherRadar: s.showWeatherRadar,
      showAdsbAircraft: s.showAdsbAircraft,
      showGroundVehicles: s.showGroundVehicles,
      showDayNight: s.showDayNight,
      showWindParticles: s.showWindParticles,
      showMetar: s.showMetar,
      aviationCategories: s.aviationCategories,
      toggleAviationCategory: s.toggleAviationCategory,
      setAllAviationCategories: s.setAllAviationCategories,
      isPickMode: s.isPickMode,
      setIsPickMode: s.setIsPickMode,
      isDrawMode: s.isDrawMode,
      setIsDrawMode: s.setIsDrawMode,
      setCursorCoord: s.setCursorCoord,
      setCurrentZoom: s.setCurrentZoom,
      setWeatherSummary: s.setWeatherSummary,
      mapAction: s.mapAction,
    }))
  );

  useEffect(() => {
    isPickModeRef.current = isPickMode;
    isDrawModeRef.current = isDrawMode;
    const map = mapRef.current;
    if (map) {
      map.getCanvas().style.cursor = isPickMode || isDrawMode ? 'crosshair' : '';
    }
  }, [isPickMode, isDrawMode]);

  useEffect(() => {
    if (selectedAsset?.id) {
      setTargetAssetId(String(selectedAsset.id));
    } else if (!targetAssetId && assets.length > 0) {
      setTargetAssetId(String(assets[0].id));
    }
  }, [selectedAsset, assets, targetAssetId]);

  useEffect(() => {
    assetsRef.current = assets;
  }, [assets]);

  useEffect(() => {
    showAdsbAircraftRef.current = showAdsbAircraft;
  }, [showAdsbAircraft]);

  useEffect(() => {
    showGroundVehiclesRef.current = showGroundVehicles;
  }, [showGroundVehicles]);

  useEffect(() => {
    isGlobeRef.current = isGlobe;
  }, [isGlobe]);

  useEffect(() => {
    is3DRef.current = is3D;
  }, [is3D]);

  useEffect(() => {
    aviationCategoriesRef.current = aviationCategories;
  }, [aviationCategories]);

  const syncGeoJsonData = useCallback((map: maplibregl.Map, assetList: Asset[]) => {
    const { polygons, labels } = buildAssetsGeoJson(assetList);
    const polySource = map.getSource('assets-3d-source') as maplibregl.GeoJSONSource | undefined;
    const labelSource = map.getSource('assets-label-source') as maplibregl.GeoJSONSource | undefined;
    if (polySource) polySource.setData(polygons);
    if (labelSource) labelSource.setData(labels);
  }, []);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');

    const initialGeo = buildAssetsGeoJson(assetsRef.current);

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      pitch: DEFAULT_PITCH,
      bearing: DEFAULT_BEARING,
      maxPitch: 75,
      attributionControl: false,
      style: {
        version: 8,
        glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        sky: {
          'sky-color': '#0b192c',
          'sky-horizon-blend': 0.5,
          'horizon-color': '#38bdf8',
          'horizon-fog-blend': 0.5,
          'fog-color': '#0f172a',
          'fog-ground-blend': 0.5,
        },
        sources: {
          'osm-tiles': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '&copy; OpenStreetMap contributors',
          },
          'satellite-tiles': {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            attribution: '&copy; Esri World Imagery',
          },
          'openfreemap': {
            type: 'vector',
            url: 'https://tiles.openfreemap.org/planet',
          },
          'assets-3d-source': {
            type: 'geojson',
            data: initialGeo.polygons,
          },
          'assets-label-source': {
            type: 'geojson',
            data: initialGeo.labels,
          },
          'draw-polygon-source': {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          },
          'draw-points-source': {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          },
          'flight-arcs-source': {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: MINI_AIRPORT_DESTINATIONS.map((dest) => ({
                type: 'Feature' as const,
                properties: { code: dest.code, name: dest.name },
                geometry: {
                  type: 'LineString' as const,
                  coordinates: buildCurvedFlightArc(TIMIKA_HUB.coords, dest.coords),
                },
              })),
            },
          },
          'flight-planes-source': {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          },
          'day-night-source': {
            type: 'geojson',
            data: buildNightTerminatorGeoJson(),
          },
          'adsb-trails-source': {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          },
        },
        layers: [
          {
            id: 'osm-layer',
            type: 'raster',
            source: 'osm-tiles',
            layout: {
              visibility: 'none',
            },
          },
          {
            id: 'satellite-layer',
            type: 'raster',
            source: 'satellite-tiles',
            layout: {
              visibility: 'visible',
            },
          },
          {
            id: 'osm-3d-buildings',
            type: 'fill-extrusion',
            source: 'openfreemap',
            'source-layer': 'building',
            minzoom: 14,
            filter: ['!=', ['get', 'hide_3d'], true],
            paint: {
              'fill-extrusion-color': [
                'interpolate',
                ['linear'],
                ['coalesce', ['get', 'render_height'], 6],
                0, '#cbd5e1',
                15, '#94a3b8',
                40, '#64748b',
              ],
              'fill-extrusion-height': [
                'interpolate',
                ['linear'],
                ['zoom'],
                14, 0,
                14.5, ['coalesce', ['get', 'render_height'], 6],
              ],
              'fill-extrusion-base': [
                'interpolate',
                ['linear'],
                ['zoom'],
                14, 0,
                14.5, ['coalesce', ['get', 'render_min_height'], 0],
              ],
              'fill-extrusion-opacity': 0.72,
              'fill-extrusion-vertical-gradient': true,
            },
          },
          {
            id: 'assets-3d-extrusion',
            type: 'fill-extrusion',
            source: 'assets-3d-source',
            paint: {
              'fill-extrusion-color': ['get', 'color'],
              'fill-extrusion-height': ['get', 'height'],
              'fill-extrusion-base': ['get', 'base_height'],
              'fill-extrusion-opacity': 0.88,
              'fill-extrusion-vertical-gradient': true,
            },
          },
          {
            id: 'assets-outline',
            type: 'line',
            source: 'assets-3d-source',
            paint: {
              'line-color': '#ffffff',
              'line-width': 1.5,
              'line-opacity': 0.9,
            },
          },
          {
            id: 'assets-label-dots',
            type: 'circle',
            source: 'assets-label-source',
            paint: {
              'circle-radius': 5,
              'circle-color': '#ffffff',
              'circle-stroke-width': 2,
              'circle-stroke-color': ['get', 'color'],
            },
          },
          {
            id: 'draw-polygon-fill',
            type: 'fill',
            source: 'draw-polygon-source',
            paint: {
              'fill-color': '#f59e0b',
              'fill-opacity': 0.35,
            },
          },
          {
            id: 'draw-polygon-line',
            type: 'line',
            source: 'draw-polygon-source',
            paint: {
              'line-color': '#fbbf24',
              'line-width': 2.5,
            },
          },
          {
            id: 'draw-points-layer',
            type: 'circle',
            source: 'draw-points-source',
            paint: {
              'circle-radius': 6,
              'circle-color': '#f59e0b',
              'circle-stroke-width': 2,
              'circle-stroke-color': '#ffffff',
            },
          },
          {
            id: 'flight-arcs-glow',
            type: 'line',
            source: 'flight-arcs-source',
            layout: {
              visibility: 'none',
              'line-cap': 'round',
              'line-join': 'round',
            },
            paint: {
              'line-color': '#38bdf8',
              'line-width': 6,
              'line-opacity': 0.28,
            },
          },
          {
            id: 'flight-arcs-line',
            type: 'line',
            source: 'flight-arcs-source',
            layout: {
              visibility: 'none',
              'line-cap': 'round',
              'line-join': 'round',
            },
            paint: {
              'line-color': '#7dd3fc',
              'line-width': 2.2,
              'line-dasharray': [2, 2],
              'line-opacity': 0.95,
            },
          },
          {
            id: 'flight-planes-layer',
            type: 'circle',
            source: 'flight-planes-source',
            layout: {
              visibility: 'none',
            },
            paint: {
              'circle-radius': 7,
              'circle-color': '#facc15',
              'circle-stroke-width': 2.5,
              'circle-stroke-color': '#ffffff',
            },
          },
          {
            id: 'day-night-layer',
            type: 'fill',
            source: 'day-night-source',
            paint: {
              'fill-color': '#020617',
              'fill-opacity': 0.4,
            },
          },
          {
            id: 'adsb-trails-layer',
            type: 'line',
            source: 'adsb-trails-source',
            layout: {
              'line-cap': 'round',
              'line-join': 'round',
            },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 2,
              'line-opacity': 0.72,
              'line-dasharray': [2, 1.5],
            },
          },
        ],
      },
    });

    const popup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 14,
      className: 'mars-gis-popup',
    });
    popupRef.current = popup;

    map.on('load', () => {
      setMapReady(true);
      setCurrentZoom(map.getZoom());
      syncGeoJsonData(map, assetsRef.current);

      if (!map.getLayer('mars-3d-aircraft-layer')) {
        const aircraft3DLayer = new Aircraft3DLayer('mars-3d-aircraft-layer', () => {
          if (isGlobeRef.current) return [];
          const instances: Aircraft3DInstance[] = [];
          const now = performance.now();

          if (showAdsbAircraftRef.current) {
            for (const unit of SIMULATED_ADSB_UNITS) {
              if (!aviationCategoriesRef.current[unit.category]) continue;
              const { lng, lat, heading } = sampleWaypoints(
                unit.waypoints,
                now,
                unit.periodMs,
                unit.phaseOffset
              );
              const kind = inferAircraftModelKind(unit.aircraftType);
              const altMeters =
                kind === 'helicopter' ? 90 : kind === 'turboprop' ? 165 : 140;
              instances.push({
                id: unit.id,
                kind,
                lng,
                lat,
                altitudeMeters: altMeters,
                headingDeg: heading,
                pitchDeg: kind === 'helicopter' ? -4 : 3,
                bankDeg: unit.id === 'adsb-pk-smg' ? 10 : 0,
                liveryColor: unit.colorHex,
              });
            }
          }

          if (showGroundVehiclesRef.current) {
            for (const veh of SIMULATED_GROUND_VEHICLES) {
              const { lng, lat, heading } = sampleWaypoints(
                veh.waypoints,
                now,
                veh.periodMs,
                veh.phaseOffset
              );
              const kind: AircraftModelKind =
                veh.category === 'Follow-Me'
                  ? 'vehicle-follow-me'
                  : veh.category === 'PKP-PK'
                    ? 'vehicle-fire'
                    : veh.category === 'Tangki Avtur'
                      ? 'vehicle-fuel'
                      : 'vehicle-patrol';
              instances.push({
                id: veh.id,
                kind,
                lng,
                lat,
                altitudeMeters: is3DRef.current ? 2.7 : 0.4,
                headingDeg: heading,
                isParked: true,
                scaleMultiplier: 1.75,
              });
            }
          }

          for (const asset of assetsRef.current) {
            const list = asset.active_aircrafts || [];
            if (list.length === 0) continue;
            const coords = parseAssetCoords(asset);
            if (!coords) continue;
            const [baseLat, baseLng] = coords;
            const jenis = (asset.jenis_aset || '').toLowerCase();
            const surfaceHeight = !is3DRef.current
              ? 0.5
              : jenis.includes('hanggar')
                ? 24.5
                : jenis.includes('apron')
                  ? 4.2
                  : 13.5;

            list.forEach((ac, idx) => {
              const offsetAngle = (idx * 2 * Math.PI) / Math.max(list.length, 1);
              const radiusDeg = list.length > 1 ? 0.00022 : 0;
              const lng = baseLng + Math.cos(offsetAngle) * radiusDeg;
              const lat = baseLat + Math.sin(offsetAngle) * radiusDeg;
              const kind = inferAircraftModelKind(ac.jenis_pesawat);

              instances.push({
                id: `parked-${asset.id}-${ac.registration_number}-${idx}`,
                kind,
                lng,
                lat,
                altitudeMeters: surfaceHeight,
                headingDeg: 145 + idx * 35,
                liveryColor: (ac.status || '').includes('Terparkir') ? '#10b981' : '#3c8dbc',
                isParked: true,
                scaleMultiplier: kind === 'helicopter' ? 1.55 : 1.25,
              });
            });
          }

          return instances;
        });
        map.addLayer(aircraft3DLayer);
      }
    });

    map.on('mousemove', (e: maplibregl.MapMouseEvent) => {
      setCursorCoord({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });

    map.on('zoom', () => {
      setCurrentZoom(map.getZoom());
    });

    map.on('mouseenter', 'assets-3d-extrusion', (e: maplibregl.MapLayerMouseEvent) => {
      map.getCanvas().style.cursor = 'pointer';
      const feat = e.features?.[0];
      if (!feat || !feat.properties) return;
      const p = feat.properties;
      const aircraftLine = Number(p.active_aircraft_count) > 0
        ? `<div style="font-size: 10px; color: #0369a1; font-weight: 700; margin-top: 3px;">✈ ${p.active_aircraft_count} Pesawat di Lokasi</div>`
        : '';
      popup
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="font-family: system-ui, sans-serif; padding: 2px 4px;">
            <div style="font-weight: 800; font-size: 12px; color: #0f172a;">${p.kode_aset}</div>
            <div style="font-size: 11px; color: #334155; margin-top: 1px;">${p.nama_aset}</div>
            <div style="font-size: 10px; color: #64748b; margin-top: 3px;">${p.jenis_aset} • ${p.luas} m² • <strong>${p.status_label}</strong></div>
            ${aircraftLine}
          </div>`
        )
        .addTo(map);
    });

    map.on('mousemove', 'assets-3d-extrusion', (e: maplibregl.MapLayerMouseEvent) => {
      if (popupRef.current?.isOpen()) {
        popupRef.current.setLngLat(e.lngLat);
      }
    });

    map.on('mouseleave', 'assets-3d-extrusion', () => {
      map.getCanvas().style.cursor = isPickModeRef.current || isDrawModeRef.current ? 'crosshair' : '';
      popup.remove();
    });

    map.on('click', (e: maplibregl.MapMouseEvent) => {
      if (isDrawModeRef.current) {
        const pt: [number, number] = [
          Number(e.lngLat.lng.toFixed(6)),
          Number(e.lngLat.lat.toFixed(6)),
        ];
        setDrawPoints((prev) => [...prev, pt]);
        return;
      }

      if (!isPickModeRef.current) return;
      const coordText = `${e.lngLat.lat.toFixed(6)}, ${e.lngLat.lng.toFixed(6)}`;
      setPickedCoord(coordText);
      setCopied(false);

      if (pickMarkerRef.current) {
        pickMarkerRef.current.setLngLat([e.lngLat.lng, e.lngLat.lat]);
      } else {
        pickMarkerRef.current = new maplibregl.Marker({ color: '#f59e0b' })
          .setLngLat([e.lngLat.lng, e.lngLat.lat])
          .addTo(map);
      }
    });

    map.on('click', 'assets-3d-extrusion', (e: maplibregl.MapLayerMouseEvent) => {
      if (isPickModeRef.current || isDrawModeRef.current) return;
      const feat = e.features?.[0];
      const clickedId = feat?.properties?.id;
      if (!clickedId) return;

      const matchedAsset = assetsRef.current.find((a) => Number(a.id) === Number(clickedId));
      if (!matchedAsset) return;

      closePanelsToTheRight(-1);
      setSelectedAsset(matchedAsset);
      openPanel('detail-aset', `Detail Aset: ${matchedAsset.kode_aset}`);

      if (matchedAsset.koordinat_gis) {
        const [latStr, lngStr] = matchedAsset.koordinat_gis.split(',');
        const lat = Number.parseFloat(latStr?.trim() || '');
        const lng = Number.parseFloat(lngStr?.trim() || '');
        if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
          map.flyTo({
            center: [lng, lat],
            zoom: Math.max(map.getZoom(), 17),
            pitch: map.getPitch() < 20 ? DEFAULT_PITCH : map.getPitch(),
            duration: 650,
          });
        }
      }
    });

    mapRef.current = map;

    return () => {
      if (flightAnimFrameRef.current !== null) {
        cancelAnimationFrame(flightAnimFrameRef.current);
        flightAnimFrameRef.current = null;
      }
      routeAirportMarkersRef.current.forEach((m) => m.remove());
      routeAirportMarkersRef.current = [];
      aircraftMarkersRef.current.forEach((m) => m.remove());
      aircraftMarkersRef.current = [];
      pickMarkerRef.current?.remove();
      pickMarkerRef.current = null;
      popup.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [closePanelsToTheRight, openPanel, setSelectedAsset, syncGeoJsonData]);

  // Sinkronkan ulang data aset saat API selesai dimuat
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncGeoJsonData(map, assets);
  }, [assets, mapReady, syncGeoJsonData]);

  // Render marker pesawat beranimasi (pulse + ikon pesawat + label registrasi) pada Hanggar & Apron
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    aircraftMarkersRef.current.forEach((m) => m.remove());
    aircraftMarkersRef.current = [];

    for (const asset of assets) {
      const list = asset.active_aircrafts || [];
      if (list.length === 0) continue;

      const coords = parseAssetCoords(asset);
      if (!coords) continue;
      const [baseLat, baseLng] = coords;

      list.forEach((ac, idx) => {
        // Sebar posisi jika ada > 1 pesawat pada aset yang sama agar tidak bertumpuk
        const offsetAngle = (idx * 2 * Math.PI) / Math.max(list.length, 1);
        const radiusDeg = list.length > 1 ? 0.00018 : 0;
        const lng = baseLng + Math.cos(offsetAngle) * radiusDeg;
        const lat = baseLat + Math.sin(offsetAngle) * radiusDeg;

        const isCheckedIn = (ac.status || '').includes('Terparkir');
        const pulseBg = isCheckedIn ? 'bg-emerald-400' : 'bg-sky-400';
        const badgeBorder = isCheckedIn ? 'border-emerald-400' : 'border-sky-400';

        const el = document.createElement('div');
        el.className = 'group relative flex flex-col items-center select-none';
        el.style.cursor = isPickMode || isDrawMode ? 'crosshair' : 'pointer';
        el.style.pointerEvents = isPickMode || isDrawMode ? 'none' : 'auto';
        el.title = `${ac.registration_number} • ${ac.jenis_pesawat} • ${ac.tenant_name} (${ac.status})`;

        el.innerHTML = `
          <div class="-mt-8 px-2 py-0.5 rounded-full bg-[#0b1628]/90 text-white font-mono font-bold text-[10px] border ${badgeBorder} shadow-lg whitespace-nowrap leading-none flex items-center gap-1.5 group-hover:scale-105 transition-transform">
            <span class="w-1.5 h-1.5 rounded-full ${pulseBg}"></span>
            ${escapeHtml(ac.registration_number)}
          </div>
        `;

        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (isPickModeRef.current || isDrawModeRef.current) return;
          closePanelsToTheRight(-1);
          setSelectedAsset(asset);
          openPanel('detail-aset', `Detail Aset: ${asset.kode_aset}`);
          map.flyTo({
            center: [lng, lat],
            zoom: Math.max(map.getZoom(), 17),
            pitch: map.getPitch() < 20 ? DEFAULT_PITCH : map.getPitch(),
            duration: 650,
          });
        });

        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([lng, lat])
          .addTo(map);
        aircraftMarkersRef.current.push(marker);
      });
    }

    return () => {
      aircraftMarkersRef.current.forEach((m) => m.remove());
      aircraftMarkersRef.current = [];
    };
  }, [assets, mapReady, isPickMode, isDrawMode, closePanelsToTheRight, setSelectedAsset, openPanel]);

  // Ambil data cuaca & arah angin real-time Bandara Mozes Kilangin (Open-Meteo - gratis)
  useEffect(() => {
    let active = true;
    const fetchWeather = async () => {
      try {
        const res = await fetch(
          'https://api.open-meteo.com/v1/forecast?latitude=-4.5284&longitude=136.8850&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code'
        );
        if (!res.ok) return;
        const json = await res.json();
        const cur = json?.current;
        if (active && cur) {
          setWeatherData({
            temperature: Number(cur.temperature_2m ?? 0),
            windSpeed: Number(cur.wind_speed_10m ?? 0),
            windDirection: Number(cur.wind_direction_10m ?? 0),
            humidity: Number(cur.relative_humidity_2m ?? 0),
            weatherCode: Number(cur.weather_code ?? 0),
          });
        }
      } catch (err) {
        console.error('Failed to fetch Open-Meteo weather:', err);
      }
    };
    fetchWeather();
    const timer = setInterval(fetchWeather, 300000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // Toggle Layer Radar Hujan RainViewer (gratis tanpa API key)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (!showWeatherRadar) {
      if (map.getLayer('rain-radar-layer')) {
        map.setLayoutProperty('rain-radar-layer', 'visibility', 'none');
      }
      return;
    }

    let cancelled = false;
    const attachRadar = async () => {
      try {
        const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
        if (!res.ok) return;
        const data = await res.json();
        const pastFrames = data?.radar?.past || [];
        const latest = pastFrames[pastFrames.length - 1];
        if (!latest?.path || cancelled) return;

        setRadarTimestamp(
          new Date(latest.time * 1000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        );
        const tileUrl = `https://tilecache.rainviewer.com${latest.path}/256/{z}/{x}/{y}/2/1_1.png`;

        if (!map.getSource('rain-radar-source')) {
          map.addSource('rain-radar-source', {
            type: 'raster',
            tiles: [tileUrl],
            tileSize: 256,
            maxzoom: 7,
            attribution: '&copy; RainViewer',
          });
          map.addLayer(
            {
              id: 'rain-radar-layer',
              type: 'raster',
              source: 'rain-radar-source',
              paint: { 'raster-opacity': 0.65 },
            },
            'assets-3d-extrusion'
          );
        } else {
          map.setLayoutProperty('rain-radar-layer', 'visibility', 'visible');
        }

        if (map.getZoom() > 11 && !isGlobe) {
          map.flyTo({
            center: [136.885, -4.5284],
            zoom: 8.5,
            pitch: 35,
            duration: 900,
          });
        }
      } catch (err) {
        console.error('Failed to load RainViewer radar:', err);
      }
    };

    attachRadar();
    return () => {
      cancelled = true;
    };
  }, [showWeatherRadar, mapReady]);

  // Animasi jalur penerbangan perintis (Timika <-> Ilaga, Enarotali, Bilogai)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const effectiveShowRoutes = false;
    const vis = 'none';
    ['flight-arcs-glow', 'flight-arcs-line', 'flight-planes-layer'].forEach((layerId) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, 'visibility', vis);
      }
    });

    routeAirportMarkersRef.current.forEach((m) => m.remove());
    routeAirportMarkersRef.current = [];
    if (flightAnimFrameRef.current !== null) {
      cancelAnimationFrame(flightAnimFrameRef.current);
      flightAnimFrameRef.current = null;
    }

    if (!effectiveShowRoutes) return;

    const allAirports = [
      { ...TIMIKA_HUB, isHub: true },
      ...MINI_AIRPORT_DESTINATIONS.map((d) => ({ ...d, isHub: false })),
    ];

    allAirports.forEach((apt) => {
      const el = document.createElement('div');
      el.className = 'flex flex-col items-center cursor-pointer select-none';
      const showFullLabel = !isGlobe;
      el.innerHTML = `
        <div class="w-3.5 h-3.5 rounded-full ${apt.isHub ? 'bg-amber-400' : 'bg-sky-400'} border-2 border-white shadow-lg"></div>
        ${showFullLabel ? `
          <div class="mt-1 px-2 py-0.5 rounded-md bg-slate-950/90 text-white text-[10px] font-bold border ${apt.isHub ? 'border-amber-400/70' : 'border-sky-400/60'} shadow-md whitespace-nowrap">
            <span class="font-mono ${apt.isHub ? 'text-amber-300' : 'text-sky-300'}">${escapeHtml(apt.code)}</span> &bull; ${escapeHtml(apt.name)}
          </div>
        ` : apt.isHub ? `
          <div class="mt-1 px-2 py-0.5 rounded-md bg-slate-950/90 text-white text-[10px] font-bold border border-amber-400/70 shadow-md whitespace-nowrap">
            <span class="font-mono text-amber-300">TIM</span> &bull; Papua Tengah Hub
          </div>
        ` : ''}
      `;
      el.title = `${apt.code} — ${apt.name}`;
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        setIsGlobe(false);
        map.setProjection({ type: 'mercator' });
        map.flyTo({ center: apt.coords, zoom: apt.isHub ? 15.5 : 13.5, pitch: 50, duration: 900 });
      });
      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat(apt.coords)
        .addTo(map);
      routeAirportMarkersRef.current.push(marker);
    });

    const arcs = MINI_AIRPORT_DESTINATIONS.map((dest, idx) => ({
      code: dest.code,
      points: buildCurvedFlightArc(TIMIKA_HUB.coords, dest.coords, 120),
      phaseOffset: idx * 0.33,
    }));

    const startTime = performance.now();
    const animate = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const planeFeatures: GeoJSON.Feature<GeoJSON.Point>[] = arcs.map((arc) => {
        const cycle = (elapsedSec * 0.14 + arc.phaseOffset) % 2;
        const progress = cycle <= 1 ? cycle : 2 - cycle;
        const ptIdx = Math.min(arc.points.length - 1, Math.floor(progress * (arc.points.length - 1)));
        return {
          type: 'Feature',
          properties: { code: arc.code },
          geometry: {
            type: 'Point',
            coordinates: arc.points[ptIdx],
          },
        };
      });

      const src = map.getSource('flight-planes-source') as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData({ type: 'FeatureCollection', features: planeFeatures });
      }
      flightAnimFrameRef.current = requestAnimationFrame(animate);
    };
    flightAnimFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (flightAnimFrameRef.current !== null) {
        cancelAnimationFrame(flightAnimFrameRef.current);
        flightAnimFrameRef.current = null;
      }
      routeAirportMarkersRef.current.forEach((m) => m.remove());
      routeAirportMarkersRef.current = [];
    };
  }, [isGlobe, mapReady]);

  // Simulasi Real-Time Radar Pesawat ADS-B (Lokal + Global Koridor + Flight Trails)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const trailSrc = map.getSource('adsb-trails-source') as maplibregl.GeoJSONSource | undefined;
    if (!showAdsbAircraft) {
      if (trailSrc) {
        trailSrc.setData({ type: 'FeatureCollection', features: [] });
      }
      return;
    }

    const activeUnits = SIMULATED_ADSB_UNITS.filter(
      (u) => aviationCategories[u.category]
    );

    const unitMarkers = activeUnits.map((unit) => {
      const el = document.createElement('div');
      el.className = 'flex flex-col items-center cursor-pointer select-none';
      if (isGlobe) {
        el.innerHTML = `
          <div data-rotator style="transform: rotate(0deg);" class="w-5 h-5 rounded-full bg-[#0b1628]/90 border flex items-center justify-center shadow-md" style="border-color:${unit.colorHex};">
            <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="${unit.colorHex}" stroke="#ffffff" stroke-width="1.2">
              <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>
            </svg>
          </div>
          <div class="mt-0.5 px-1.5 py-0.5 rounded bg-[#0b1628]/90 text-white font-mono font-bold text-[8.5px] border shadow whitespace-nowrap leading-none" style="border-color:${unit.colorHex};">
            ${escapeHtml(unit.callsign)}
          </div>
        `;
      } else {
        el.innerHTML = `
          <div class="-mt-7 px-2 py-0.5 rounded-full bg-[#0b1628]/90 text-white font-mono font-bold text-[9.5px] border shadow-lg whitespace-nowrap leading-none flex items-center gap-1.5 hover:border-white transition-colors" style="border-color:${unit.colorHex};">
            <span class="w-1.5 h-1.5 rounded-full" style="background-color:${unit.colorHex};"></span>
            ${escapeHtml(unit.callsign)} &bull; ${escapeHtml(unit.baseAltFt)}ft
          </div>
        `;
      }

      const initial = sampleWaypoints(unit.waypoints, performance.now(), unit.periodMs, unit.phaseOffset);
      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([initial.lng, initial.lat])
        .addTo(map);

      const infoPopup = new maplibregl.Popup({
        closeButton: true,
        offset: 18,
        className: 'mars-gis-popup',
      });

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const cur = sampleWaypoints(unit.waypoints, performance.now(), unit.periodMs, unit.phaseOffset);
        const catMeta = AVIATION_CATEGORY_META[unit.category];
        infoPopup
          .setLngLat([cur.lng, cur.lat])
          .setHTML(`
            <div style="font-family: ui-monospace, monospace; padding: 4px 6px; min-width: 205px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <strong style="color:${unit.colorHex}; font-size:12px;">✈ ${unit.callsign}</strong>
                <span style="font-size:9px; background:#0b1628; color:${unit.colorHex}; border:1px solid ${unit.colorHex}; padding:1px 5px; border-radius:4px; font-weight:700;">${catMeta.label.toUpperCase()}</span>
              </div>
              <div style="font-size:11px; color:#0f172a; font-weight:700; margin-top:3px;">${unit.aircraftType}</div>
              <div style="font-size:10px; color:#475569; margin-top:2px;">${unit.routeLabel}</div>
              <div style="font-size:10px; color:#334155; margin-top:5px; border-top:1px solid #e2e8f0; padding-top:4px;">
                ALT: <strong>${unit.baseAltFt.toLocaleString('id-ID')} ft</strong> &bull; SPD: <strong>${unit.speedKts} kts</strong><br/>
                HDG: <strong>${Math.round(cur.heading)}°</strong> &bull; ICAO: <strong>${unit.icao24}</strong>
              </div>
            </div>
          `)
          .addTo(map);
      });

      return { unit, el, marker, rotator: el.querySelector('[data-rotator]') as HTMLElement | null };
    });

    let rafId = 0;
    let lastTrailUpdate = 0;
    const tick = () => {
      const now = performance.now();
      unitMarkers.forEach(({ unit, marker, rotator }) => {
        const { lng, lat, heading } = sampleWaypoints(unit.waypoints, now, unit.periodMs, unit.phaseOffset);
        marker.setLngLat([lng, lat]);
        if (rotator) {
          rotator.style.transform = `rotate(${heading - 45}deg)`;
        }
      });

      if (trailSrc && now - lastTrailUpdate > 500) {
        lastTrailUpdate = now;
        trailSrc.setData({
          type: 'FeatureCollection',
          features: activeUnits.map((unit) => ({
            type: 'Feature' as const,
            properties: { id: unit.id, color: unit.colorHex },
            geometry: {
              type: 'LineString' as const,
              coordinates: sampleTrailWaypoints(unit.waypoints, now, unit.periodMs, unit.phaseOffset),
            },
          })),
        });
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      unitMarkers.forEach(({ marker }) => marker.remove());
    };
  }, [showAdsbAircraft, aviationCategories, isGlobe, mapReady]);

  // Polling Real-Time Live ADS-B (adsb.lol + OpenSky Indonesia) setiap 15 detik
  useEffect(() => {
    if (!showAdsbAircraft || !mapReady) {
      setLiveAdsbAircraft([]);
      return;
    }

    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const fetchLiveAdsb = async () => {
      try {
        const res = await fetch(`${apiBase}/adsb/live`);
        if (!res.ok) return;
        const json = await res.json();
        if (active && Array.isArray(json.aircraft)) {
          setLiveAdsbAircraft(json.aircraft);
        }
      } catch (err) {
        console.error('Failed to fetch live ADS-B feed:', err);
      }
    };

    fetchLiveAdsb();
    const timer = setInterval(fetchLiveAdsb, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [showAdsbAircraft, mapReady]);

  // Render marker pesawat LIVE ADS-B real-time di peta & Globe 3D
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !showAdsbAircraft) return;

    const filtered = liveAdsbAircraft.filter((ac) => aviationCategories[ac.category]);
    const markers = filtered.map((ac) => {
      const el = document.createElement('div');
      el.className = 'flex flex-col items-center cursor-pointer select-none group';
      el.innerHTML = `
        <div style="transform: rotate(${ac.headingDeg - 45}deg); border-color: ${ac.colorHex};" class="w-5 h-5 rounded-full bg-[#0b1628]/90 border flex items-center justify-center shadow-md group-hover:scale-125 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="${ac.colorHex}" stroke="#ffffff" stroke-width="1.2">
            <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>
          </svg>
        </div>
        <div class="mt-0.5 px-1 py-0.5 rounded bg-[#0b1628]/85 text-white font-mono font-bold text-[8px] border whitespace-nowrap leading-none" style="border-color: ${ac.colorHex};">
          ${escapeHtml(ac.callsign)}
        </div>
      `;

      const popup = new maplibregl.Popup({
        closeButton: true,
        offset: 14,
        className: 'mars-gis-popup',
      });

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        popup
          .setLngLat([ac.lng, ac.lat])
          .setHTML(`
            <div style="font-family: ui-monospace, monospace; padding: 4px 6px; min-width: 205px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <strong style="color:${ac.colorHex}; font-size:12px;">✈ ${ac.callsign}</strong>
                <span style="font-size:9px; background:#ecfdf5; color:#047857; border:1px solid #10b981; padding:1px 5px; border-radius:4px; font-weight:700;">LIVE ${ac.source.toUpperCase()}</span>
              </div>
              <div style="font-size:11px; color:#0f172a; font-weight:700; margin-top:3px;">${ac.aircraftType}</div>
              <div style="font-size:10px; color:#334155; margin-top:5px; border-top:1px solid #e2e8f0; padding-top:4px;">
                ALT: <strong>${ac.altitudeFt.toLocaleString('id-ID')} ft</strong> &bull; SPD: <strong>${ac.speedKts} kts</strong><br/>
                HDG: <strong>${ac.headingDeg}°</strong> &bull; ICAO: <strong>${ac.icao24}</strong>
              </div>
            </div>
          `)
          .addTo(map);
      });

      return new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([ac.lng, ac.lat])
        .addTo(map);
    });

    return () => {
      markers.forEach((m) => m.remove());
    };
  }, [liveAdsbAircraft, showAdsbAircraft, aviationCategories, mapReady]);

  // Polling Data Cuaca Penerbangan Resmi METAR (AviationWeather.gov)
  useEffect(() => {
    if (!showMetar || !mapReady) {
      setMetarStations([]);
      return;
    }

    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const fetchMetar = async () => {
      try {
        const res = await fetch(`${apiBase}/weather/metar`);
        if (!res.ok) return;
        const json = await res.json();
        if (active && Array.isArray(json.stations)) {
          setMetarStations(json.stations);
        }
      } catch (err) {
        console.error('Failed to fetch METAR data:', err);
      }
    };

    fetchMetar();
    const timer = setInterval(fetchMetar, 300000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [showMetar, mapReady]);

  // Render marker stasiun METAR resmi pada peta
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !showMetar || metarStations.length === 0) return;

    const fltColor = (cat: string) => {
      if (cat === 'MVFR') return '#38bdf8';
      if (cat === 'IFR') return '#ef4444';
      if (cat === 'LIFR') return '#a855f7';
      return '#10b981'; // VFR
    };

    const markers = metarStations.map((st) => {
      const color = fltColor(st.fltCat);
      const el = document.createElement('div');
      el.className = 'flex flex-col items-center cursor-pointer select-none';
      el.innerHTML = `
        <div class="px-2 py-0.5 rounded-md bg-[#0b1628]/92 text-white font-mono font-bold text-[9.5px] border shadow-lg whitespace-nowrap flex items-center gap-1.5" style="border-color: ${color};">
          <span class="w-2 h-2 rounded-full" style="background-color: ${color};"></span>
          <span>METAR ${escapeHtml(st.icaoId)}</span>
          <span style="color: ${color};">${escapeHtml(st.fltCat)}</span>
        </div>
      `;

      const popup = new maplibregl.Popup({
        closeButton: true,
        offset: 14,
        className: 'mars-gis-popup',
      });

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const cloudStr =
          st.clouds.length > 0
            ? st.clouds.map((c) => `${c.cover}${c.base ? `@${c.base}ft` : ''}`).join(', ')
            : 'Clear / CAVOK';
        popup
          .setLngLat([st.lon, st.lat])
          .setHTML(`
            <div style="font-family: ui-monospace, monospace; padding: 4px 6px; max-width: 280px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <strong style="color:#0284c7; font-size:12px;">METAR ${st.icaoId}</strong>
                <span style="font-size:9px; background:${color}22; color:${color}; border:1px solid ${color}; padding:1px 6px; border-radius:4px; font-weight:700;">${st.fltCat}</span>
              </div>
              <div style="font-size:10.5px; color:#0f172a; font-weight:700; margin-top:2px;">${st.name}</div>
              <div style="font-size:10px; color:#334155; margin-top:5px; border-top:1px solid #e2e8f0; padding-top:4px; line-height:1.5;">
                TEMP/DEW: <strong>${st.temp ?? '-'}°C / ${st.dewp ?? '-'}°C</strong> &bull; QNH: <strong>${st.altim ?? '-'} hPa</strong><br/>
                WIND: <strong>${st.wdir}° / ${st.wspd} KT</strong> &bull; VIS: <strong>${st.visib} SM</strong><br/>
                CLOUDS: <strong>${cloudStr}</strong>
              </div>
              <div style="margin-top:5px; padding:4px 6px; background:#0f172a; color:#7dd3fc; border-radius:4px; font-size:9px; word-break:break-all;">
                ${st.rawOb}
              </div>
            </div>
          `)
          .addTo(map);
      });

      return new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([st.lon, st.lat])
        .addTo(map);
    });

    return () => {
      markers.forEach((m) => m.remove());
    };
  }, [metarStations, showMetar, mapReady]);

  // Toggle Day / Night Solar Terminator & update setiap 60 detik
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer('day-night-layer')) {
      map.setLayoutProperty('day-night-layer', 'visibility', showDayNight ? 'visible' : 'none');
    }
    if (!showDayNight) return;

    const refresh = () => {
      const src = map.getSource('day-night-source') as maplibregl.GeoJSONSource | undefined;
      if (src) src.setData(buildNightTerminatorGeoJson(new Date()));
    };
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => clearInterval(timer);
  }, [showDayNight, mapReady]);

  // Animasi Partikel Angin Overlay (mengikuti arah & kecepatan angin Open-Meteo)
  useEffect(() => {
    const canvas = windCanvasRef.current;
    if (!canvas || !showWindParticles) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const deg = ((weatherData?.windDirection ?? 115) + 180) * (Math.PI / 180);
    const speedFactor = Math.max(0.7, Math.min(2.6, (weatherData?.windSpeed ?? 12) / 10));
    const vx = Math.sin(deg) * speedFactor;
    const vy = -Math.cos(deg) * speedFactor;

    const particles = Array.from({ length: 85 }, () => ({
      x: Math.random() * (canvas.width || 1280),
      y: Math.random() * (canvas.height || 720),
      len: 16 + Math.random() * 24,
      alpha: 0.14 + Math.random() * 0.25,
    }));

    let rafId = 0;
    const renderWind = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += vx * 1.4;
        p.y += vy * 1.4;
        if (p.x < -40) p.x = w + 30;
        if (p.x > w + 40) p.x = -30;
        if (p.y < -40) p.y = h + 30;
        if (p.y > h + 40) p.y = -30;

        const grad = ctx.createLinearGradient(p.x - vx * p.len, p.y - vy * p.len, p.x, p.y);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        grad.addColorStop(1, `rgba(125, 211, 252, ${p.alpha})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(p.x - vx * p.len, p.y - vy * p.len);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      rafId = requestAnimationFrame(renderWind);
    };
    rafId = requestAnimationFrame(renderWind);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [showWindParticles, weatherData?.windDirection, weatherData?.windSpeed]);

  // Simulasi Real-Time Kendaraan Darat Operasional (Follow-Me, PKP-PK, Tangki Avtur, Patroli)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !showGroundVehicles) return;

    const vehicleMarkers = SIMULATED_GROUND_VEHICLES.map((unit) => {
      const el = document.createElement('div');
      el.className = 'flex flex-col items-center cursor-pointer select-none';
      el.innerHTML = `
        <div class="-mt-6 px-1.5 py-0.5 rounded-full bg-[#0b1628]/90 text-white font-mono font-bold text-[8.5px] border shadow-lg whitespace-nowrap leading-none flex items-center gap-1" style="border-color: ${unit.colorHex};">
          <span class="w-1.5 h-1.5 rounded-full" style="background-color: ${unit.colorHex};"></span>
          ${escapeHtml(unit.code)}
        </div>
      `;

      const initial = sampleWaypoints(unit.waypoints, performance.now(), unit.periodMs, unit.phaseOffset);
      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([initial.lng, initial.lat])
        .addTo(map);

      const infoPopup = new maplibregl.Popup({
        closeButton: true,
        offset: 16,
        className: 'mars-gis-popup',
      });

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const cur = sampleWaypoints(unit.waypoints, performance.now(), unit.periodMs, unit.phaseOffset);
        infoPopup
          .setLngLat([cur.lng, cur.lat])
          .setHTML(`
            <div style="font-family: ui-monospace, monospace; padding: 4px 6px; min-width: 185px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <strong style="color:${unit.colorHex}; font-size:12px;">${unit.code}</strong>
                <span style="font-size:9px; background:#ecfdf5; color:#047857; padding:1px 5px; border-radius:4px; font-weight:700;">SIMULASI GPS</span>
              </div>
              <div style="font-size:11px; color:#0f172a; font-weight:700; margin-top:3px;">${unit.name}</div>
              <div style="font-size:10px; color:#475569; margin-top:2px;">Kategori: ${unit.category}</div>
              <div style="font-size:10px; color:#334155; margin-top:5px; border-top:1px solid #e2e8f0; padding-top:4px;">
                SPD: <strong>${unit.speedKmh} km/h</strong> &bull; HDG: <strong>${Math.round(cur.heading)}°</strong>
              </div>
            </div>
          `)
          .addTo(map);
      });

      return { unit, marker };
    });

    let rafId = 0;
    const tick = () => {
      const now = performance.now();
      vehicleMarkers.forEach(({ unit, marker }) => {
        const { lng, lat } = sampleWaypoints(unit.waypoints, now, unit.periodMs, unit.phaseOffset);
        marker.setLngLat([lng, lat]);
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      vehicleMarkers.forEach(({ marker }) => marker.remove());
    };
  }, [showGroundVehicles, mapReady]);

  // Sinkronkan preview gambar poligon saat admin menggambar titik
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const polySrc = map.getSource('draw-polygon-source') as maplibregl.GeoJSONSource | undefined;
    const ptsSrc = map.getSource('draw-points-source') as maplibregl.GeoJSONSource | undefined;

    if (ptsSrc) {
      ptsSrc.setData({
        type: 'FeatureCollection',
        features: drawPoints.map((coord, idx) => ({
          type: 'Feature',
          properties: { idx },
          geometry: { type: 'Point', coordinates: coord },
        })),
      });
    }

    if (polySrc) {
      if (drawPoints.length >= 3) {
        polySrc.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: { type: 'Polygon', coordinates: [[...drawPoints, drawPoints[0]]] },
            },
          ],
        });
      } else if (drawPoints.length === 2) {
        polySrc.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: drawPoints },
            },
          ],
        });
      } else {
        polySrc.setData({ type: 'FeatureCollection', features: [] });
      }
    }
  }, [drawPoints, mapReady]);

  // Sinkronkan ringkasan cuaca & radar ke store untuk MapHUD bawah
  useEffect(() => {
    if (!weatherData) {
      setWeatherSummary(null);
      return;
    }
    setWeatherSummary({
      temperature: weatherData.temperature,
      windSpeed: weatherData.windSpeed,
      windDirection: weatherData.windDirection,
      humidity: weatherData.humidity,
      weatherCode: weatherData.weatherCode,
      radarTimestamp: showWeatherRadar && radarTimestamp ? radarTimestamp : null,
    });
  }, [weatherData, radarTimestamp, showWeatherRadar, setWeatherSummary]);

  // Sinkronkan Basemap (Satelit <-> OSM) dari store
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer('satellite-layer')) {
      map.setLayoutProperty('satellite-layer', 'visibility', basemap === 'satellite' ? 'visible' : 'none');
    }
    if (map.getLayer('osm-layer')) {
      map.setLayoutProperty('osm-layer', 'visibility', basemap === 'osm' ? 'visible' : 'none');
    }
  }, [basemap, mapReady]);

  // Sinkronkan Mode 3D / 2D dari store (saat tidak dalam mode Globe)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || isGlobe) return;
    map.setProjection({ type: 'mercator' });
    map.easeTo({
      pitch: is3D ? DEFAULT_PITCH : 0,
      bearing: is3D ? DEFAULT_BEARING : 0,
      duration: 600,
    });
    if (map.getLayer('assets-3d-extrusion')) {
      map.setPaintProperty(
        'assets-3d-extrusion',
        'fill-extrusion-height',
        is3D ? ['get', 'height'] : 0.2
      );
    }
    if (map.getLayer('osm-3d-buildings')) {
      map.setLayoutProperty('osm-3d-buildings', 'visibility', is3D ? 'visible' : 'none');
    }
  }, [is3D, isGlobe, mapReady]);

  // Sinkronkan kamera saat Rute Perintis di-toggle dari store
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (prevShowRoutesRef.current === showFlightRoutes) return;
    prevShowRoutesRef.current = showFlightRoutes;

    if (showFlightRoutes && !isGlobe) {
      map.flyTo({
        center: [136.98, -4.12],
        zoom: 8.3,
        pitch: 42,
        bearing: 0,
        duration: 1100,
      });
    } else if (!showFlightRoutes && !isGlobe) {
      map.flyTo({
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        pitch: is3D ? DEFAULT_PITCH : 0,
        bearing: is3D ? DEFAULT_BEARING : 0,
        duration: 1000,
      });
    }
  }, [showFlightRoutes, isGlobe, is3D, mapReady]);

  // Toggle Globe 3D <-> Fokus Bandara
  const handleToggleGlobe = () => {
    const map = mapRef.current;
    if (!map) return;

    const nextGlobe = !isGlobe;
    setIsGlobe(nextGlobe);

    if (nextGlobe) {
      setIs3D(true);
      map.setProjection({ type: 'globe' });
      map.flyTo({
        center: DEFAULT_CENTER,
        zoom: 2.3,
        pitch: 20,
        bearing: 0,
        duration: 1200,
      });
    } else {
      map.setProjection({ type: 'mercator' });
      map.flyTo({
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        pitch: is3D ? DEFAULT_PITCH : 0,
        bearing: is3D ? DEFAULT_BEARING : 0,
        duration: 1200,
      });
    }
  };

  const handleResetView = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    setIs3D(true);
    setIsGlobe(false);
    map.setProjection({ type: 'mercator' });
    map.flyTo({
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      pitch: DEFAULT_PITCH,
      bearing: DEFAULT_BEARING,
      duration: 750,
    });
    if (map.getLayer('assets-3d-extrusion')) {
      map.setPaintProperty('assets-3d-extrusion', 'fill-extrusion-height', ['get', 'height']);
    }
    if (map.getLayer('osm-3d-buildings')) {
      map.setLayoutProperty('osm-3d-buildings', 'visibility', 'visible');
    }
  }, [setIs3D, setIsGlobe]);

  // Tangani aksi Zoom / Pan D-Pad dari MapHUD
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapAction) return;
    switch (mapAction.type) {
      case 'zoomIn':
        map.zoomIn({ duration: 250 });
        break;
      case 'zoomOut':
        map.zoomOut({ duration: 250 });
        break;
      case 'panUp':
        map.panBy([0, -140], { duration: 250 });
        break;
      case 'panDown':
        map.panBy([0, 140], { duration: 250 });
        break;
      case 'panLeft':
        map.panBy([-140, 0], { duration: 250 });
        break;
      case 'panRight':
        map.panBy([140, 0], { duration: 250 });
        break;
      case 'reset':
        handleResetView();
        break;
    }
  }, [mapAction, handleResetView]);

  const handleCopyCoord = async () => {
    if (!pickedCoord) return;
    try {
      await navigator.clipboard.writeText(pickedCoord);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy coordinate:', err);
    }
  };

  const handleClearPicked = () => {
    setPickedCoord(null);
    setCopied(false);
    pickMarkerRef.current?.remove();
    pickMarkerRef.current = null;
  };

  const handleToggleDrawMode = () => {
    const next = !isDrawMode;
    setIsDrawMode(next);
    if (next) {
      setIsPickMode(false);
      handleClearPicked();
    } else {
      setDrawPoints([]);
    }
  };

  const handleSavePolygon = async () => {
    if (drawPoints.length < 3) {
      toast.error('Minimal 3 titik sudut untuk membentuk poligon.');
      return;
    }
    const target = assets.find((a) => String(a.id) === targetAssetId);
    if (!target) {
      toast.error('Pilih aset target terlebih dahulu.');
      return;
    }

    const closedRing = [...drawPoints, drawPoints[0]];
    const avgLng = drawPoints.reduce((s, p) => s + p[0], 0) / drawPoints.length;
    const avgLat = drawPoints.reduce((s, p) => s + p[1], 0) / drawPoints.length;
    const centroidStr = `${avgLat.toFixed(6)}, ${avgLng.toFixed(6)}`;

    try {
      setIsSavingPolygon(true);
      await assetService.updateAsset(target.id, {
        koordinat_gis: centroidStr,
        spesifikasi_detail: {
          ...(target.spesifikasi_detail || {}),
          gis_polygon: closedRing,
        },
      });
      toast.success(`Poligon 3D untuk ${target.kode_aset} berhasil disimpan!`);
      setDrawPoints([]);
      setIsDrawMode(false);
      onAssetsUpdated?.();
    } catch (err) {
      console.error('Failed to save polygon:', err);
      toast.error('Gagal menyimpan poligon aset.');
    } finally {
      setIsSavingPolygon(false);
    }
  };

  return (
    <div className="relative w-full h-full bg-[#091322]">
      <div ref={containerRef} className="w-full h-full" />

      {/* Animasi Partikel Angin Overlay */}
      {showWindParticles && (
        <canvas
          ref={windCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />
      )}

      {/* Kanan Atas: Filter Kategori Penerbangan & METAR Resmi (Bisa dibuka/tutup) */}
      {(showAdsbAircraft || showMetar) && (
        <div className="absolute top-16 right-4 z-30 hidden md:flex flex-col items-end gap-2 pointer-events-none font-mono text-[10px]">
          {showAdsbAircraft && (
            <div className="flex items-center gap-1 bg-[#0b1628]/88 backdrop-blur-md px-2 py-1 rounded-xl border border-[#3c8dbc]/30 shadow-xl pointer-events-auto">
              <button
                type="button"
                onClick={() => setIsAviationFilterOpen((prev) => !prev)}
                className="px-2 py-0.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/40 font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                title={isAviationFilterOpen ? 'Tutup filter kategori pesawat' : 'Buka filter kategori pesawat'}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>LIVE {liveAdsbAircraft.length}</span>
                {isAviationFilterOpen ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
              </button>

              {isAviationFilterOpen && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const allOn = Object.values(aviationCategories).every(Boolean);
                      setAllAviationCategories(!allOn);
                    }}
                    className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                      Object.values(aviationCategories).every(Boolean)
                        ? 'bg-[#3c8dbc] text-white'
                        : 'text-slate-400 hover:text-white hover:bg-white/10'
                    }`}
                    title="Toggle semua kategori pesawat"
                  >
                    ALL
                  </button>
                  <div className="w-px h-3.5 bg-[#3c8dbc]/25 mx-0.5" />
                  {(Object.keys(AVIATION_CATEGORY_META) as AviationCategory[]).map((cat) => {
                    const meta = AVIATION_CATEGORY_META[cat];
                    const active = aviationCategories[cat];
                    const count = SIMULATED_ADSB_UNITS.filter((u) => u.category === cat).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleAviationCategory(cat)}
                        className={`px-2 py-0.5 rounded-md font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                          active
                            ? 'bg-white/10 text-white border-white/20'
                            : 'text-slate-500 border-transparent hover:text-slate-300'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: active ? meta.colorHex : '#475569',
                          }}
                        />
                        <span>{meta.label}</span>
                        <span className="text-[9px] text-slate-400">{count}</span>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          )}

          {showMetar && metarStations.length > 0 && (
            <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={() => setIsMetarOpen((prev) => !prev)}
                className="bg-[#0b1628]/88 backdrop-blur-md px-2.5 py-1 rounded-xl border border-emerald-400/35 shadow-xl text-emerald-300 font-bold flex items-center gap-1.5 cursor-pointer hover:bg-[#0f1f38] transition-colors"
                title={isMetarOpen ? 'Tutup daftar METAR resmi' : 'Buka daftar METAR resmi (WAYY/WAJJ/WABB)'}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>METAR RESMI ({metarStations.length})</span>
                {isMetarOpen ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
              </button>

              {isMetarOpen && (
                <div className="w-80 bg-[#0b1628]/95 backdrop-blur-md border border-[#3c8dbc]/35 rounded-xl p-2.5 shadow-2xl space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
                  {metarStations.map((st) => (
                    <button
                      key={st.icaoId}
                      type="button"
                      onClick={() => {
                        mapRef.current?.flyTo({
                          center: [st.lon, st.lat],
                          zoom: isGlobe ? 4.5 : 11,
                          duration: 900,
                        });
                      }}
                      className="w-full text-left p-2 rounded-lg bg-white/[0.04] hover:bg-[#3c8dbc]/15 border border-white/10 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-[11px]">{st.icaoId} &bull; {st.name.split(',')[0]}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          st.fltCat === 'MVFR'
                            ? 'bg-sky-500/20 text-sky-300'
                            : st.fltCat === 'IFR'
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                        }`}>
                          {st.fltCat}
                        </span>
                      </div>
                      <div className="text-[9.5px] text-slate-300">
                        {st.temp ?? '-'}°C &bull; QNH {st.altim ?? '-'} hPa &bull; {st.wdir}°/{st.wspd}KT &bull; Vis {st.visib}SM
                      </div>
                      <div className="text-[8.5px] text-sky-300/90 bg-slate-950/60 px-1.5 py-1 rounded break-all">
                        {st.rawOb}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ZONA 3: Right Tool Dock Capsule (Kamera & Alat Spasial — tanpa duplikasi layer rail kiri) */}
      <div className="absolute right-3.5 top-1/2 -translate-y-1/2 z-30 w-11 bg-[#0b1628]/90 backdrop-blur-md border border-[#3c8dbc]/30 rounded-[28px] py-2 flex flex-col items-center gap-1.5 shadow-2xl pointer-events-auto">
        {/* Highlighted Center Orb: Globe 3D / Fokus Bandara */}
        <button
          type="button"
          onClick={handleToggleGlobe}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
            isGlobe
              ? 'bg-[#3c8dbc] text-white shadow-[0_0_16px_rgba(60,141,188,0.6)]'
              : 'bg-[#3c8dbc]/25 text-sky-300 border border-[#3c8dbc]/60 hover:bg-[#3c8dbc]/40 shadow-[0_0_12px_rgba(60,141,188,0.25)]'
          }`}
          title={isGlobe ? 'Fokus Bandara Mozes Kilangin' : 'Tampilkan Globe 3D'}
        >
          <Globe className="w-4 h-4" />
        </button>

        <div className="w-5 h-px bg-[#3c8dbc]/25 my-0.5" />

        <button
          type="button"
          onClick={() => {
            const next = !isPickMode;
            setIsPickMode(next);
            if (next) {
              setIsDrawMode(false);
              setDrawPoints([]);
            }
          }}
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
            isPickMode
              ? 'bg-[#3c8dbc] text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-[#3c8dbc]/15'
          }`}
          title="Ambil Koordinat (Lat, Lng)"
        >
          <Crosshair className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleToggleDrawMode}
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
            isDrawMode
              ? 'bg-[#3c8dbc] text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-[#3c8dbc]/15'
          }`}
          title="Gambar Poligon Batas Aset"
        >
          <PenTool className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleResetView}
          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-[#3c8dbc]/15 transition-all cursor-pointer"
          title="Reset Kamera Bandara"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Sub-panel Menggambar Poligon & Ambil Koordinat (melayang rapi di sebelah kanan dock) */}
      {(isDrawMode || isPickMode || pickedCoord) && (
        <div className="absolute right-16 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-2.5 items-end pointer-events-none">
          {isDrawMode && (
            <div className="bg-[#0b1628]/95 backdrop-blur-md p-3.5 rounded-xl border border-[#3c8dbc]/50 shadow-2xl pointer-events-auto flex flex-col gap-2.5 text-white w-80">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5" />
                  Gambar Poligon Aset
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#3c8dbc]/20 text-sky-200 border border-[#3c8dbc]/40">
                  {drawPoints.length} Titik
                </span>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase font-bold mb-1">
                  Pilih Aset Target
                </label>
                <select
                  value={targetAssetId}
                  onChange={(e) => setTargetAssetId(e.target.value)}
                  className="w-full bg-[#091322] border border-[#3c8dbc]/35 text-white text-xs rounded-lg px-2.5 py-1.5 outline-none focus:border-sky-400"
                >
                  {assets.map((a) => (
                    <option key={a.id} value={String(a.id)}>
                      {a.kode_aset} — {a.nama_aset}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] text-slate-300 leading-snug">
                Klik titik-titik sudut batas bangunan/apron di peta (minimal 3 titik), lalu klik <strong>Simpan</strong>.
              </p>

              <div className="flex items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => setDrawPoints((prev) => prev.slice(0, -1))}
                  disabled={drawPoints.length === 0 || isSavingPolygon}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title="Hapus titik terakhir"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => setDrawPoints([])}
                  disabled={drawPoints.length === 0 || isSavingPolygon}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title="Ulangi dari awal"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleSavePolygon}
                  disabled={drawPoints.length < 3 || isSavingPolygon}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#3c8dbc] hover:bg-[#357ca5] disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingPolygon ? 'Menyimpan...' : 'Simpan'}
                </button>
                <button
                  type="button"
                  onClick={handleToggleDrawMode}
                  disabled={isSavingPolygon}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  title="Batal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {(isPickMode || pickedCoord) && (
            <div className="bg-[#0b1628]/95 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-[#3c8dbc]/50 shadow-2xl pointer-events-auto flex items-center gap-3 text-white max-w-xs">
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-300">
                  {pickedCoord ? 'Koordinat Terpilih (Lat, Lng)' : 'Mode Ambil Koordinat Aktif'}
                </span>
                <span className="font-mono text-xs font-bold text-white select-all truncate">
                  {pickedCoord || 'Klik titik mana saja di peta...'}
                </span>
              </div>
              {pickedCoord && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyCoord}
                    className="px-2.5 py-1 rounded-lg bg-[#3c8dbc] hover:bg-[#357ca5] text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    title="Salin koordinat"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Tersalin' : 'Salin'}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearPicked}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                    title="Hapus pin koordinat"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
