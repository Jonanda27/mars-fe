"use client";

import React from "react";
import { Building2, Route, CloudRain, Plane, Truck, SunMoon, Wind, RadioTower, Info } from "lucide-react";
import { useGisStore, GisPanelType } from "@/store/useGisStore";
import { useShallow } from "zustand/react/shallow";

export default function GisSidebar() {
  const {
    openPanel,
    closePanel,
    activePanels,
    closePanelsToTheRight,
    showFlightRoutes,
    setShowFlightRoutes,
    showWeatherRadar,
    setShowWeatherRadar,
    showAdsbAircraft,
    setShowAdsbAircraft,
    showGroundVehicles,
    setShowGroundVehicles,
    showDayNight,
    setShowDayNight,
    showWindParticles,
    setShowWindParticles,
    showMetar,
    setShowMetar,
  } = useGisStore(
    useShallow((s) => ({
      openPanel: s.openPanel,
      closePanel: s.closePanel,
      activePanels: s.activePanels,
      closePanelsToTheRight: s.closePanelsToTheRight,
      showFlightRoutes: s.showFlightRoutes,
      setShowFlightRoutes: s.setShowFlightRoutes,
      showWeatherRadar: s.showWeatherRadar,
      setShowWeatherRadar: s.setShowWeatherRadar,
      showAdsbAircraft: s.showAdsbAircraft,
      setShowAdsbAircraft: s.setShowAdsbAircraft,
      showGroundVehicles: s.showGroundVehicles,
      setShowGroundVehicles: s.setShowGroundVehicles,
      showDayNight: s.showDayNight,
      setShowDayNight: s.setShowDayNight,
      showWindParticles: s.showWindParticles,
      setShowWindParticles: s.setShowWindParticles,
      showMetar: s.showMetar,
      setShowMetar: s.setShowMetar,
    }))
  );

  const isPanelActive = (type: GisPanelType) => activePanels.some((p) => p.type === type);

  const handleTogglePanel = (type: GisPanelType, title: string) => {
    if (isPanelActive(type)) {
      closePanel(type);
    } else {
      closePanelsToTheRight(-1);
      openPanel(type, title);
    }
  };

  return (
    <aside className="absolute top-14 bottom-7 left-0 w-12 flex flex-col items-center bg-[#0b1628]/90 backdrop-blur-md border-r border-[#3c8dbc]/20 z-40 pointer-events-auto py-2">
      <div className="flex-1 flex flex-col items-center w-full gap-1.5">
        {/* Katalog Aset */}
        <div className="relative group w-full flex justify-center">
          <button
            type="button"
            onClick={() => handleTogglePanel("katalog-aset", "Katalog & Status Aset")}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer border ${
              isPanelActive("katalog-aset")
                ? "bg-[#3c8dbc]/25 text-sky-300 border-[#3c8dbc]/60 shadow-[0_0_12px_rgba(60,141,188,0.25)]"
                : "bg-transparent text-slate-400 border-transparent hover:bg-[#3c8dbc]/10 hover:text-white"
            }`}
          >
            <Building2 size={18} />
          </button>
          <div className="absolute top-1/2 left-full -translate-y-1/2 ml-2 px-2.5 py-1 bg-[#0d192d]/95 border border-[#3c8dbc]/30 text-white font-mono text-[10px] uppercase tracking-wider rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Katalog Aset
          </div>
        </div>

        {/* Layer Rute Perintis */}
        <div className="relative group w-full flex justify-center">
          <button
            type="button"
            onClick={() => setShowFlightRoutes(!showFlightRoutes)}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer border relative ${
              showFlightRoutes
                ? "bg-[#3c8dbc]/25 text-sky-300 border-[#3c8dbc]/60"
                : "bg-transparent text-slate-400 border-transparent hover:bg-[#3c8dbc]/10 hover:text-white"
            }`}
          >
            <Route size={18} />
            {showFlightRoutes && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-sky-400 text-slate-950 font-mono font-bold text-[8px] flex items-center justify-center">
                3
              </span>
            )}
          </button>
          <div className="absolute top-1/2 left-full -translate-y-1/2 ml-2 px-2.5 py-1 bg-[#0d192d]/95 border border-[#3c8dbc]/30 text-white font-mono text-[10px] uppercase tracking-wider rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Rute Penerbangan Perintis
          </div>
        </div>

        {/* Layer Radar Cuaca */}
        <div className="relative group w-full flex justify-center">
          <button
            type="button"
            onClick={() => setShowWeatherRadar(!showWeatherRadar)}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer border relative ${
              showWeatherRadar
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/50"
                : "bg-transparent text-slate-400 border-transparent hover:bg-[#3c8dbc]/10 hover:text-white"
            }`}
          >
            <CloudRain size={18} />
            {showWeatherRadar && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-cyan-400 text-slate-950 font-mono font-bold text-[8px] flex items-center justify-center">
                1
              </span>
            )}
          </button>
          <div className="absolute top-1/2 left-full -translate-y-1/2 ml-2 px-2.5 py-1 bg-[#0d192d]/95 border border-[#3c8dbc]/30 text-white font-mono text-[10px] uppercase tracking-wider rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Radar Cuaca RainViewer
          </div>
        </div>

        {/* Layer Live ADS-B Pesawat */}
        <div className="relative group w-full flex justify-center">
          <button
            type="button"
            onClick={() => setShowAdsbAircraft(!showAdsbAircraft)}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer border relative ${
              showAdsbAircraft
                ? "bg-[#3c8dbc]/25 text-sky-300 border-[#3c8dbc]/60"
                : "bg-transparent text-slate-400 border-transparent hover:bg-[#3c8dbc]/10 hover:text-white"
            }`}
          >
            <Plane size={18} />
            {showAdsbAircraft && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-sky-400 text-slate-950 font-mono font-bold text-[8px] flex items-center justify-center">
                9
              </span>
            )}
          </button>
          <div className="absolute top-1/2 left-full -translate-y-1/2 ml-2 px-2.5 py-1 bg-[#0d192d]/95 border border-[#3c8dbc]/30 text-white font-mono text-[10px] uppercase tracking-wider rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Radar Pesawat ADS-B (Lokal &amp; Global)
          </div>
        </div>

        {/* Layer Kendaraan Darat (GSE / PKP-PK) */}
        <div className="relative group w-full flex justify-center">
          <button
            type="button"
            onClick={() => setShowGroundVehicles(!showGroundVehicles)}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer border relative ${
              showGroundVehicles
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50"
                : "bg-transparent text-slate-400 border-transparent hover:bg-[#3c8dbc]/10 hover:text-white"
            }`}
          >
            <Truck size={18} />
            {showGroundVehicles && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 text-slate-950 font-mono font-bold text-[8px] flex items-center justify-center">
                4
              </span>
            )}
          </button>
          <div className="absolute top-1/2 left-full -translate-y-1/2 ml-2 px-2.5 py-1 bg-[#0d192d]/95 border border-[#3c8dbc]/30 text-white font-mono text-[10px] uppercase tracking-wider rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Kendaraan Darat GSE &amp; PKP-PK
          </div>
        </div>

        {/* Layer Day/Night Terminator */}
        <div className="relative group w-full flex justify-center">
          <button
            type="button"
            onClick={() => setShowDayNight(!showDayNight)}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer border ${
              showDayNight
                ? "bg-indigo-500/25 text-indigo-300 border-indigo-400/60"
                : "bg-transparent text-slate-400 border-transparent hover:bg-[#3c8dbc]/10 hover:text-white"
            }`}
          >
            <SunMoon size={18} />
          </button>
          <div className="absolute top-1/2 left-full -translate-y-1/2 ml-2 px-2.5 py-1 bg-[#0d192d]/95 border border-[#3c8dbc]/30 text-white font-mono text-[10px] uppercase tracking-wider rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Siklus Siang / Malam (Terminator)
          </div>
        </div>

        {/* Layer Animasi Partikel Angin */}
        <div className="relative group w-full flex justify-center">
          <button
            type="button"
            onClick={() => setShowWindParticles(!showWindParticles)}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer border ${
              showWindParticles
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/50"
                : "bg-transparent text-slate-400 border-transparent hover:bg-[#3c8dbc]/10 hover:text-white"
            }`}
          >
            <Wind size={18} />
          </button>
          <div className="absolute top-1/2 left-full -translate-y-1/2 ml-2 px-2.5 py-1 bg-[#0d192d]/95 border border-[#3c8dbc]/30 text-white font-mono text-[10px] uppercase tracking-wider rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Animasi Partikel Angin
          </div>
        </div>

        {/* Layer METAR Cuaca Penerbangan Resmi */}
        <div className="relative group w-full flex justify-center">
          <button
            type="button"
            onClick={() => setShowMetar(!showMetar)}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer border ${
              showMetar
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50"
                : "bg-transparent text-slate-400 border-transparent hover:bg-[#3c8dbc]/10 hover:text-white"
            }`}
          >
            <RadioTower size={18} />
          </button>
          <div className="absolute top-1/2 left-full -translate-y-1/2 ml-2 px-2.5 py-1 bg-[#0d192d]/95 border border-[#3c8dbc]/30 text-white font-mono text-[10px] uppercase tracking-wider rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            METAR Penerbangan Resmi (VFR/IFR)
          </div>
        </div>
      </div>

      {/* Menu Bawah: Info Sistem */}
      <div className="flex flex-col items-center w-full mt-auto gap-1.5">
        <div className="w-6 h-px bg-white/10" />
        <div className="relative group w-full flex justify-center">
          <button
            type="button"
            onClick={() => handleTogglePanel("tentang", "Informasi Sistem GIS")}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer border ${
              isPanelActive("tentang")
                ? "bg-white/10 text-amber-400 border-amber-400/40"
                : "bg-transparent text-slate-400 border-transparent hover:bg-white/5 hover:text-white"
            }`}
          >
            <Info size={18} />
          </button>
          <div className="absolute top-1/2 left-full -translate-y-1/2 ml-2 px-2.5 py-1 bg-[#0c0f16]/95 border border-white/10 text-white font-mono text-[10px] uppercase tracking-wider rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Tentang MARS GIS
          </div>
        </div>
      </div>
    </aside>
  );
}
