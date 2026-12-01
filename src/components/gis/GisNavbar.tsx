"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Radar } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useGisStore } from "@/store/useGisStore";
import { useShallow } from "zustand/react/shallow";
import { assetService } from "@/services/assetService";

export default function GisNavbar() {
  const { user } = useAuthStore();
  const {
    clearPanels,
    resetMapContext,
    showFlightRoutes,
    showWeatherRadar,
    showAdsbAircraft,
    showGroundVehicles,
    showDayNight,
    showWindParticles,
    showMetar,
    is3D,
    isGlobe,
  } = useGisStore(
    useShallow((s) => ({
      clearPanels: s.clearPanels,
      resetMapContext: s.resetMapContext,
      showFlightRoutes: s.showFlightRoutes,
      showWeatherRadar: s.showWeatherRadar,
      showAdsbAircraft: s.showAdsbAircraft,
      showGroundVehicles: s.showGroundVehicles,
      showDayNight: s.showDayNight,
      showWindParticles: s.showWindParticles,
      showMetar: s.showMetar,
      is3D: s.is3D,
      isGlobe: s.isGlobe,
    }))
  );

  const [witTime, setWitTime] = useState<string>("--:--:--");
  const [zuluTime, setZuluTime] = useState<string>("--:--:--Z");
  const [counts, setCounts] = useState({ assets: 0, aircrafts: 0 });

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const wit = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jayapura",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now);
      const zulu = new Intl.DateTimeFormat("en-GB", {
        timeZone: "UTC",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now);
      setWitTime(wit);
      setZuluTime(`${zulu}Z`);
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    assetService
      .getAssets()
      .then((list) => {
        const aircraftCount = list.reduce(
          (sum, a) => sum + (a.active_aircrafts?.length || 0),
          0
        );
        setCounts({ assets: list.length, aircrafts: aircraftCount });
      })
      .catch(() => {});
  }, []);

  const handleLogoClick = () => {
    clearPanels();
    resetMapContext();
  };

  const activeLayersCount =
    1 +
    (is3D ? 1 : 0) +
    (isGlobe ? 1 : 0) +
    (showFlightRoutes ? 1 : 0) +
    (showWeatherRadar ? 1 : 0) +
    (showAdsbAircraft ? 1 : 0) +
    (showGroundVehicles ? 1 : 0) +
    (showDayNight ? 1 : 0) +
    (showWindParticles ? 1 : 0) +
    (showMetar ? 1 : 0);

  const initials = user?.username?.substring(0, 2).toUpperCase() || "AD";
  const roleLabel = user?.role || "Admin";
  const roleLower = (user?.role || '').toLowerCase();
  const backHref = roleLower.includes('eksekutif')
    ? '/eksekutif'
    : roleLower.includes('bendahara')
      ? '/bendahara'
      : (roleLower.includes('dinas') || roleLower === 'kadis' || roleLower === 'bapenda')
        ? '/dinas'
        : roleLower.includes('petugas')
          ? '/petugas'
          : roleLower === 'tenant'
            ? '/tenant'
            : '/admin';

  return (
    <nav className="absolute top-0 left-0 right-0 h-14 px-4 sm:px-5 flex items-center justify-between bg-gradient-to-b from-[#091322]/95 via-[#0b1628]/80 to-transparent z-50 pointer-events-auto">
      {/* KIRI: Back & MARS Aviation Brand */}
      <div className="flex items-center gap-3.5 min-w-0">
        <Link
          href={backHref}
          onClick={handleLogoClick}
          className="group flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#3c8dbc]/15 hover:bg-[#3c8dbc]/25 border border-[#3c8dbc]/35 text-slate-200 hover:text-sky-300 transition-all text-[11px] font-mono uppercase tracking-wider shrink-0"
          title="Kembali ke Dashboard"
        >
          <ChevronLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
          <span className="hidden sm:inline">Back</span>
        </Link>

        <div className="flex items-center gap-2.5 cursor-pointer min-w-0" onClick={handleLogoClick}>
          <div className="w-8 h-8 rounded-lg bg-[#3c8dbc]/25 border border-[#3c8dbc]/55 flex items-center justify-center text-sky-300 shadow-[0_0_14px_rgba(60,141,188,0.3)] shrink-0">
            <Radar className="w-4 h-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-white tracking-[0.18em] uppercase leading-none">
                MARS
              </span>
              <span className="text-[9px] font-mono font-bold text-sky-400 uppercase tracking-[0.15em] hidden sm:inline">
                SPATIAL INTELLIGENCE
              </span>
            </div>
            <span className="text-[9px] font-mono text-slate-400 tracking-[0.12em] uppercase truncate hidden md:block mt-0.5">
              MOZES KILANGIN &bull; HANGGAR &bull; APRON &bull; RUANGAN &bull; PERINTIS &bull; WEATHER
            </span>
          </div>
        </div>
      </div>

      {/* TENGAH-KANAN: Live Telemetry Strip */}
      <div className="hidden lg:flex items-center gap-4 font-mono text-[11px] tracking-wider">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">ZULU</span>
          <span className="text-amber-300 font-bold">{zuluTime}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">WIT</span>
          <span className="text-sky-300 font-bold">{witTime}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">STATUS:</span>
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            LIVE
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-sky-400 font-bold">{activeLayersCount}</span>
          <span className="text-slate-400">LAYERS</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-sky-400 font-bold">{counts.assets}</span>
          <span className="text-slate-400">ASSETS</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-emerald-400 font-bold">{counts.aircrafts}</span>
          <span className="text-slate-400">AIRCRAFT</span>
        </div>
      </div>

      {/* KANAN: User Pill */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#0d192d]/90 backdrop-blur-md border border-[#3c8dbc]/30">
          <div className="flex flex-col items-end hidden sm:flex leading-none">
            <span className="text-[10px] font-mono font-bold text-slate-100 uppercase">
              {user?.username || "Admin"}
            </span>
            <span className="text-[8.5px] font-mono uppercase tracking-widest text-sky-400 mt-0.5">
              {roleLabel}
            </span>
          </div>
          <div className="w-7 h-7 rounded-full bg-[#3c8dbc]/30 border border-[#3c8dbc]/60 flex items-center justify-center text-sky-200 font-mono font-bold text-[10px]">
            {initials}
          </div>
        </div>
      </div>
    </nav>
  );
}
