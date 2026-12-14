"use client";

import React, { useEffect, useState } from "react";
import { assetService } from "@/services/assetService";
import { useGisStore } from "@/store/useGisStore";
import { Plus, Minus, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, CloudRain, Wind, Navigation } from "lucide-react";

function getWeatherLabel(code: number): string {
  if (code === 0) return "Cerah";
  if (code <= 3) return "Berawan";
  if (code === 45 || code === 48) return "Berkabut";
  if (code >= 51 && code <= 67) return "Hujan";
  if (code >= 80 && code <= 82) return "Hujan Lebat";
  if (code >= 95) return "Badai Petir";
  return "Berawan";
}

export default function MapHUD() {
  const {
    basemap,
    setBasemap,
    is3D,
    setIs3D,
    isGlobe,
    setIsGlobe,
    cursorCoord,
    currentZoom,
    weatherSummary,
    showWeatherRadar,
    triggerMapAction,
  } = useGisStore();

  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    occupied: 0,
    expiring: 0,
    maintenance: 0,
    aircrafts: 0,
    rate: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const assets = await assetService.getAssets();
        let available = 0;
        let occupied = 0;
        let expiring = 0;
        let maintenance = 0;
        let aircrafts = 0;

        assets.forEach((asset) => {
          aircrafts += asset.active_aircrafts?.length || 0;
          let isOccupied = false;
          if (asset.contracts && asset.contracts.length > 0) {
            const activeContract = asset.contracts.find(
              (c) =>
                c.status === "Active" ||
                c.status === "Approved" ||
                c.status === "Aktif" ||
                c.status === "Signed"
            );
            if (activeContract) isOccupied = true;
          }
          if (asset.active_aircrafts && asset.active_aircrafts.length > 0) {
            isOccupied = true;
          }

          if (isOccupied) {
            occupied++;
          } else if (
            asset.status?.toLowerCase() === "maintenance" ||
            asset.status?.toLowerCase() === "problem"
          ) {
            maintenance++;
          } else {
            available++;
          }
        });

        const total = assets.length;
        const rate = total > 0 ? Math.round((occupied / total) * 100) : 0;
        setStats({ total, available, occupied, expiring, maintenance, aircrafts, rate });
      } catch (err) {
        console.error(err);
      }
    };

    fetchStats();
  }, []);

  return (
    <>
      {/* ZONE 4: Bottom-Left View & Basemap Segmented Pill + Legend */}
      <div className="absolute left-16 bottom-12 z-30 flex flex-col items-start gap-2 pointer-events-none">
        <div className="bg-[#0b1628]/90 backdrop-blur-md p-1 rounded-xl border border-[#3c8dbc]/30 shadow-2xl flex items-center gap-1 pointer-events-auto font-mono text-[11px]">
          <button
            type="button"
            onClick={() => {
              setIsGlobe(false);
              setIs3D(true);
            }}
            className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer border ${
              is3D && !isGlobe
                ? "bg-[#3c8dbc]/25 text-sky-300 border-[#3c8dbc]/60"
                : "text-slate-400 border-transparent hover:text-white"
            }`}
          >
            3D
          </button>
          <button
            type="button"
            onClick={() => {
              setIsGlobe(false);
              setIs3D(false);
            }}
            className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer border ${
              !is3D && !isGlobe
                ? "bg-[#3c8dbc]/25 text-sky-300 border-[#3c8dbc]/60"
                : "text-slate-400 border-transparent hover:text-white"
            }`}
          >
            2D
          </button>
          <div className="w-px h-4 bg-[#3c8dbc]/25 mx-0.5" />
          <button
            type="button"
            onClick={() => setBasemap("satellite")}
            className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer border ${
              basemap === "satellite"
                ? "bg-[#3c8dbc]/25 text-sky-300 border-[#3c8dbc]/60"
                : "text-slate-400 border-transparent hover:text-white"
            }`}
          >
            SAT
          </button>
          <button
            type="button"
            onClick={() => setBasemap("osm")}
            className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer border ${
              basemap === "osm"
                ? "bg-[#3c8dbc]/25 text-sky-300 border-[#3c8dbc]/60"
                : "text-slate-400 border-transparent hover:text-white"
            }`}
          >
            OSM
          </button>
        </div>

        {/* Compact Status Legend Pill */}
        <div className="hidden sm:flex items-center gap-3 bg-[#0b1628]/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#3c8dbc]/25 text-[10px] font-mono text-slate-300 pointer-events-auto">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            AVAIL <strong className="text-white">{stats.available}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#3c8dbc]" />
            OCC <strong className="text-white">{stats.occupied}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400" />
            OCCUPANCY <strong className="text-sky-300">{stats.rate}%</strong>
          </span>
        </div>
      </div>

      {/* ZONE 5: Bottom-Right Zoom & Pan D-Pad Cluster */}
      <div className="absolute right-3.5 bottom-12 z-30 bg-[#0b1628]/90 backdrop-blur-md p-2 rounded-xl border border-[#3c8dbc]/30 shadow-2xl flex items-center gap-2 pointer-events-auto">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => triggerMapAction("zoomIn")}
            className="w-7 h-7 rounded-md bg-[#3c8dbc]/15 hover:bg-[#3c8dbc]/30 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
            title="Zoom In"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            onClick={() => triggerMapAction("zoomOut")}
            className="w-7 h-7 rounded-md bg-[#3c8dbc]/15 hover:bg-[#3c8dbc]/30 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
            title="Zoom Out"
          >
            <Minus size={14} />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-0.5 w-16">
          <div />
          <button
            type="button"
            onClick={() => triggerMapAction("panUp")}
            className="w-5 h-5 rounded bg-white/5 hover:bg-[#3c8dbc]/25 text-slate-300 flex items-center justify-center cursor-pointer"
            title="Geser Atas"
          >
            <ChevronUp size={12} />
          </button>
          <div />
          <button
            type="button"
            onClick={() => triggerMapAction("panLeft")}
            className="w-5 h-5 rounded bg-white/5 hover:bg-[#3c8dbc]/25 text-slate-300 flex items-center justify-center cursor-pointer"
            title="Geser Kiri"
          >
            <ChevronLeft size={12} />
          </button>
          <div className="w-5 h-5 flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3c8dbc]" />
          </div>
          <button
            type="button"
            onClick={() => triggerMapAction("panRight")}
            className="w-5 h-5 rounded bg-white/5 hover:bg-[#3c8dbc]/25 text-slate-300 flex items-center justify-center cursor-pointer"
            title="Geser Kanan"
          >
            <ChevronRight size={12} />
          </button>
          <div />
          <button
            type="button"
            onClick={() => triggerMapAction("panDown")}
            className="w-5 h-5 rounded bg-white/5 hover:bg-[#3c8dbc]/25 text-slate-300 flex items-center justify-center cursor-pointer"
            title="Geser Bawah"
          >
            <ChevronDown size={12} />
          </button>
          <div />
        </div>
      </div>

      {/* ZONE 6: Bottom Telemetry & Live Ticker Bar */}
      <div className="absolute left-12 right-0 bottom-7 h-5 px-4 flex items-center justify-between text-[10px] font-mono pointer-events-none z-30">
        <div className="flex items-center gap-3 truncate">
          <span>
            <span className="text-slate-400">CURSOR </span>
            <span className="text-slate-200">
              {cursorCoord
                ? `${cursorCoord.lat.toFixed(4)}, ${cursorCoord.lng.toFixed(4)}`
                : "-4.5263, 136.8775"}
            </span>
          </span>
          <span className="hidden sm:inline text-sky-400 truncate">
            BANDARA MOZES KILANGIN TIMIKA (WAYY/TIM)
          </span>
          <span>
            <span className="text-slate-400">ZOOM </span>
            <span className="text-sky-300 font-bold">{currentZoom.toFixed(1)}</span>
          </span>
        </div>

        {weatherSummary && (
          <div className="hidden md:flex items-center gap-2.5 text-slate-300">
            <span className="flex items-center gap-1">
              <CloudRain className="w-3 h-3 text-cyan-400" />
              <strong className="text-white">{weatherSummary.temperature.toFixed(1)}°C</strong>
              <span>{getWeatherLabel(weatherSummary.weatherCode)}</span>
            </span>
            <span className="flex items-center gap-1">
              <Wind className="w-3 h-3 text-sky-400" />
              {weatherSummary.windSpeed.toFixed(1)} km/h
              <Navigation
                className="w-2.5 h-2.5 text-sky-300"
                style={{ transform: `rotate(${weatherSummary.windDirection}deg)` }}
              />
            </span>
            <span>RH {weatherSummary.humidity}%</span>
            {showWeatherRadar && weatherSummary.radarTimestamp && (
              <span className="text-cyan-300 font-bold">RADAR {weatherSummary.radarTimestamp}</span>
            )}
          </div>
        )}
      </div>

      <footer className="absolute bottom-0 left-0 right-0 h-7 px-4 bg-[#091322]/95 border-t border-[#3c8dbc]/25 z-50 flex items-center justify-between text-[10px] font-mono pointer-events-auto">
        <div className="flex items-center gap-3">
          <span className="text-sky-400 font-bold tracking-wider">MARS GIS V2.0</span>
          <span className="text-slate-500 hidden sm:inline">|</span>
          <span className="text-slate-400 hidden sm:inline">PAPUA TENGAH</span>
        </div>

        <div className="flex items-center gap-4 text-slate-300 truncate px-2">
          <span>
            ASSETS <strong className="text-sky-300">{stats.total}</strong>
          </span>
          <span>
            OCCUPIED <strong className="text-emerald-400">{stats.occupied}</strong>
          </span>
          <span className="hidden sm:inline">
            ACTIVE AIRCRAFT <strong className="text-sky-400">{stats.aircrafts}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-emerald-400 font-bold shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          ONLINE
        </div>
      </footer>
    </>
  );
}
