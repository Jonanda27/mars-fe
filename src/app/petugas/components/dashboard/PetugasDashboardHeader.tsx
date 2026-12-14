"use client";

import React, { useEffect, useState } from 'react';
import {
  Radio,
  ClipboardCheck,
  TowerControl,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { UserData } from '@/types/auth';

interface PetugasDashboardHeaderProps {
  readonly user: UserData | null;
  readonly airportName: string;
  readonly breadcrumbParent?: string;
  readonly variant?: 'mozes' | 'mini-airport';
  readonly isClosingSubmitted?: boolean;
  readonly isLoading: boolean;
  readonly onRefresh: () => void;
}

function getWitDateTimeInfo(date: Date) {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jayapura',
    hour: '2-digit',
    hour12: false,
  }).format(date);
  const hour = parseInt(hourStr, 10);

  let greeting = 'Selamat Malam';
  if (hour >= 4 && hour < 11) {
    greeting = 'Selamat Pagi';
  } else if (hour >= 11 && hour < 15) {
    greeting = 'Selamat Siang';
  } else if (hour >= 15 && hour < 18) {
    greeting = 'Selamat Sore';
  }

  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jayapura',
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);

  const formattedTime = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jayapura',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date).replace('.', ':');

  return { greeting, formattedDate, formattedTime };
}

export const PetugasDashboardHeader: React.FC<PetugasDashboardHeaderProps> = ({
  user,
  airportName,
  breadcrumbParent = 'Petugas',
  variant = 'mozes',
  isClosingSubmitted = false,
  isLoading,
  onRefresh,
}) => {
  const [witInfo, setWitInfo] = useState<{
    greeting: string;
    formattedDate: string;
    formattedTime: string;
  } | null>(null);

  useEffect(() => {
    const updateClock = () => setWitInfo(getWitDateTimeInfo(new Date()));
    updateClock();
    const interval = setInterval(updateClock, 30000);
    return () => clearInterval(interval);
  }, []);

  const isMiniAirport = variant === 'mini-airport';
  const roleLabel = isMiniAirport ? 'Petugas Lapangan Mini Airport' : 'Petugas Lapangan';
  const unitLabel = isMiniAirport ? 'Operasional Airstrip Perintis' : 'Ground Operations & Apron';

  return (
    <header className="relative w-full overflow-hidden bg-[#061325] border-b border-slate-300/60 select-none">
      {/* Background Photo: Ground Operations & Apron Marshaller */}
      <img
        src="/images/mozeskilangin/WhatsApp Image 2026-12-13 at 09.49.34 (1).jpeg"
        alt={airportName}
        className="absolute inset-0 w-full h-full object-cover object-[center_75%]"
      />

      {/* Smooth Left-to-Right Gradient: Kiri Gelap Bersih untuk Teks, Kanan Terbuka untuk Visual Apron */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#061325]/92 via-[#091e3a]/68 via-45% to-[#061325]/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#061325]/70 via-transparent to-[#061325]/30" />

      {/* Konten Header */}
      <div className="relative z-10 px-5 py-5 sm:px-7 sm:py-6 lg:px-8 flex flex-col gap-5">
        {/* Baris Atas: Breadcrumb Minimalis & Jam WIT Terpadu */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] sm:text-xs tracking-wide">
            <span className="text-sky-200/75 font-normal">{breadcrumbParent}</span>
            <span className="text-white/35">/</span>
            <span className="text-white font-semibold">Dashboard</span>
          </nav>

          {/* Satu Kapsul Terpadu: Jam WIT + Tombol Refresh Ikon Minimalis */}
          <div className="inline-flex items-center rounded-full bg-slate-950/45 backdrop-blur-md border border-white/12 text-[11px] sm:text-xs text-slate-200 overflow-hidden">
            {witInfo && (
              <div className="flex items-center gap-1.5 pl-3 pr-2.5 py-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                <span className="hidden sm:inline text-slate-300">{witInfo.formattedDate}</span>
                <span className="hidden sm:inline text-white/30">&bull;</span>
                <span className="font-mono font-semibold text-white">{witInfo.formattedTime} WIT</span>
              </div>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              title="Segarkan data operasional"
              aria-label="Segarkan data operasional"
              className="flex items-center justify-center px-2.5 py-1.5 border-l border-white/12 text-sky-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Baris Utama: Sapaan, Nama Bandara & Metadata Operasional Clean */}
        <div className="max-w-2xl">
          <p className="text-xs sm:text-[13px] font-medium text-sky-200/80 mb-0.5">
            {witInfo ? `${witInfo.greeting},` : 'Selamat Bertugas,'} {roleLabel}
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold text-white tracking-tight leading-tight truncate">
            {airportName}
          </h1>

          {/* Baris Metadata Clean: 1 Status Pill + Info Inline Tanpa Banyak Border */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
            {isClosingSubmitted ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-sky-500/20 text-sky-200 border border-sky-400/35">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                Tutup Hari Selesai
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                <Radio className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                Operasional Aktif
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 text-slate-200/90 font-medium">
              {isMiniAirport ? (
                <TowerControl className="w-3.5 h-3.5 text-sky-300/90 shrink-0" />
              ) : (
                <ClipboardCheck className="w-3.5 h-3.5 text-sky-300/90 shrink-0" />
              )}
              {unitLabel}
            </span>

            {user?.airport_code && (
              <>
                <span className="text-white/30">&bull;</span>
                <span className="font-mono text-[11.5px] text-slate-300/90">
                  {user.airport_code}
                </span>
              </>
            )}

            {user?.username && (
              <>
                <span className="text-white/30">&bull;</span>
                <span className="font-mono text-[11.5px] text-slate-300/80">
                  @{user.username}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
