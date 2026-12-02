"use client";

import React, { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapPin, X, Check, Layers, Compass, RotateCcw } from "lucide-react";
import { assetService } from "@/services/assetService";

interface GisCoordinatePickerModalProps {
  readonly isOpen: boolean;
  readonly initialCoord?: string;
  readonly assetType?: string;
  readonly onClose: () => void;
  readonly onSelect: (coordString: string) => void;
}

const DEFAULT_CENTER: [number, number] = [136.8775, -4.5263];

function parseCoordString(raw?: string): [number, number] | null {
  if (!raw) return null;
  const parts = raw.split(",");
  if (parts.length !== 2) return null;
  const lat = Number.parseFloat(parts[0].trim());
  const lng = Number.parseFloat(parts[1].trim());
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return [lng, lat];
}

export default function GisCoordinatePickerModal({
  isOpen,
  initialCoord,
  assetType,
  onClose,
  onSelect,
}: GisCoordinatePickerModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  const [basemap, setBasemap] = useState<"satellite" | "osm">("satellite");
  const [pickedLngLat, setPickedLngLat] = useState<[number, number] | null>(
    () => parseCoordString(initialCoord)
  );

  useEffect(() => {
    if (isOpen) {
      setPickedLngLat(parseCoordString(initialCoord));
    }
  }, [isOpen, initialCoord]);

  useEffect(() => {
    if (!isOpen || !containerRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

    const parsed = parseCoordString(initialCoord);
    const startCenter: [number, number] = parsed || DEFAULT_CENTER;

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: startCenter,
      zoom: 16.5,
      pitch: 30,
      bearing: -20,
      attributionControl: false,
      style: {
        version: 8,
        sources: {
          "satellite-tiles": {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
          },
          "osm-tiles": {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
          },
          "ref-assets": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          },
        },
        layers: [
          {
            id: "osm-layer",
            type: "raster",
            source: "osm-tiles",
            layout: { visibility: "none" },
          },
          {
            id: "satellite-layer",
            type: "raster",
            source: "satellite-tiles",
            layout: { visibility: "visible" },
          },
          {
            id: "ref-assets-dots",
            type: "circle",
            source: "ref-assets",
            paint: {
              "circle-radius": 6,
              "circle-color": "#38bdf8",
              "circle-stroke-width": 2,
              "circle-stroke-color": "#ffffff",
            },
          },
        ],
      },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");
    mapRef.current = map;

    const placeMarker = (lng: number, lat: number) => {
      const fixedLng = Number(lng.toFixed(6));
      const fixedLat = Number(lat.toFixed(6));
      setPickedLngLat([fixedLng, fixedLat]);

      if (markerRef.current) {
        markerRef.current.setLngLat([fixedLng, fixedLat]);
      } else {
        const m = new maplibregl.Marker({ color: "#f59e0b", draggable: true })
          .setLngLat([fixedLng, fixedLat])
          .addTo(map);
        m.on("dragend", () => {
          const ll = m.getLngLat();
          setPickedLngLat([Number(ll.lng.toFixed(6)), Number(ll.lat.toFixed(6))]);
        });
        markerRef.current = m;
      }
    };

    if (parsed) {
      placeMarker(parsed[0], parsed[1]);
    }

    map.on("load", () => {
      assetService
        .getAssets()
        .then((list) => {
          const features: GeoJSON.Feature<GeoJSON.Point>[] = [];
          for (const a of list) {
            const c = parseCoordString(a.koordinat_gis || undefined);
            if (!c) continue;
            features.push({
              type: "Feature",
              properties: { kode: a.kode_aset, nama: a.nama_aset },
              geometry: { type: "Point", coordinates: c },
            });
          }
          const src = map.getSource("ref-assets") as maplibregl.GeoJSONSource | undefined;
          src?.setData({ type: "FeatureCollection", features });
        })
        .catch(() => {});
    });

    map.on("click", (e) => {
      placeMarker(e.lngLat.lng, e.lngLat.lat);
    });

    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [isOpen, initialCoord]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getLayer("satellite-layer")) {
      map.setLayoutProperty(
        "satellite-layer",
        "visibility",
        basemap === "satellite" ? "visible" : "none"
      );
    }
    if (map.getLayer("osm-layer")) {
      map.setLayoutProperty(
        "osm-layer",
        "visibility",
        basemap === "osm" ? "visible" : "none"
      );
    }
  }, [basemap]);

  if (!isOpen) return null;

  const formattedCoord = pickedLngLat
    ? `${pickedLngLat[1].toFixed(6)}, ${pickedLngLat[0].toFixed(6)}`
    : "";

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0b1628] border border-[#3c8dbc]/40 rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col text-white">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#3c8dbc]/25 bg-[#091322] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#3c8dbc]/25 border border-[#3c8dbc]/50 flex items-center justify-center text-sky-300">
              <MapPin size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-wide flex items-center gap-2">
                Pilih Titik Koordinat dari Peta GIS
                {assetType && (
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#3c8dbc]/25 text-sky-300 border border-[#3c8dbc]/40">
                    {assetType}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400">
                Klik lokasi pada peta (atau geser pin oranye) untuk menentukan koordinat aset. Titik biru adalah aset yang sudah terdaftar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Map Canvas */}
        <div className="relative w-full h-[440px] bg-slate-950">
          <div ref={containerRef} className="w-full h-full cursor-crosshair" />

          {/* Basemap Toggle & Reset */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 bg-[#0b1628]/90 backdrop-blur-md p-1 rounded-lg border border-[#3c8dbc]/30 shadow-lg text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setBasemap("satellite")}
              className={`px-2.5 py-1 rounded flex items-center gap-1 font-bold cursor-pointer ${
                basemap === "satellite"
                  ? "bg-[#3c8dbc] text-white"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Layers size={12} /> Satelit
            </button>
            <button
              type="button"
              onClick={() => setBasemap("osm")}
              className={`px-2.5 py-1 rounded flex items-center gap-1 font-bold cursor-pointer ${
                basemap === "osm"
                  ? "bg-[#3c8dbc] text-white"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Compass size={12} /> OSM
            </button>
            <div className="w-px h-4 bg-white/15" />
            <button
              type="button"
              onClick={() =>
                mapRef.current?.flyTo({
                  center: DEFAULT_CENTER,
                  zoom: 16.5,
                  pitch: 30,
                  bearing: -20,
                  duration: 700,
                })
              }
              className="px-2 py-1 rounded text-slate-300 hover:text-white hover:bg-white/10 flex items-center gap-1 cursor-pointer"
              title="Kembali ke Bandara Mozes Kilangin"
            >
              <RotateCcw size={12} /> Bandara
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#3c8dbc]/25 bg-[#091322] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-slate-400">KOORDINAT:</span>
            <span className="px-2.5 py-1 rounded bg-[#0b1628] border border-[#3c8dbc]/40 text-amber-300 font-bold">
              {formattedCoord || "Belum dipilih — klik titik di peta"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-white/15 text-slate-300 hover:text-white hover:bg-white/5 text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!formattedCoord}
              onClick={() => {
                if (formattedCoord) {
                  onSelect(formattedCoord);
                  onClose();
                }
              }}
              className="px-4 py-2 rounded-lg bg-[#3c8dbc] hover:bg-[#357ca5] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg shadow-[#3c8dbc]/25"
            >
              <Check size={14} />
              Gunakan Koordinat Ini
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
