"use client";

import React, { useEffect, useState } from 'react';
import {
  Building2,
  Plane,
  ShieldCheck,
  TowerControl,
  RefreshCw,
} from 'lucide-react';
import { UserData } from '@/types/auth';
import { normalizeRole } from '@/utils/routeGuard';

interface AdminDashboardHeaderProps {
  readonly user: UserData | null;
  readonly isLoading: boolean;
  readonly onRefresh: () => void;
}

interface AdminRoleHeaderConfig {
  breadcrumbParent: string;
  greetingRole: string;
  title: string;
  badgeLabel: string;
  unitLabel: string;
  imageSrc: string;
  imagePosition: string;
  imageFilter?: string;
}

function getAdminRoleConfig(
  role?: string | null,
  airportName?: string | null,
  isMiniAssigned?: boolean
): AdminRoleHeaderConfig {
  const normalized = normalizeRole(role);
  const airport = airportName || 'Bandara Mozes Kilangin';

  if (normalized === 'admin_mini_airport' || isMiniAssigned) {
    return {
      breadcrumbParent: 'Admin Mini Airport',
      greetingRole: 'Admin Mini Airport',
      title: airportName || 'Mini Airport Papua Tengah',
      badgeLabel: 'Pengelola Bandara Perintis',
      unitLabel: 'Slot Pendaratan, Stand Apron & Retribusi',
      imageSrc: '/images/bandara/admin-mini-airport-hero-banner.jpg',
      imagePosition: 'object-[center_72%]',
    };
  }

  switch (normalized) {
    case 'admin_hanggar':
      return {
        breadcrumbParent: 'Admin Hanggar',
        greetingRole: 'Admin Sewa Hanggar',
        title: 'Divisi Hanggar Mozes Kilangin',
        badgeLabel: 'Pengelola Hanggar',
        unitLabel: 'Kapasitas Hanggar, Kontrak & e-SKRD',
        imageSrc: '/images/bandara/admin-hanggar-hero-banner.jpg',
        imagePosition: 'object-[center_60%]',
      };
    case 'admin_apron':
      return {
        breadcrumbParent: 'Admin Apron',
        greetingRole: 'Admin Sewa Apron',
        title: 'Divisi Apron Mozes Kilangin',
        badgeLabel: 'Pengelola Apron',
        unitLabel: 'Stand Parkir, Pergerakan Armada & e-SKRD',
        imageSrc: '/images/bandara/admin-apron-hero-banner.jpg',
        imagePosition: 'object-[center_60%]',
      };
    case 'admin_ruangan':
      return {
        breadcrumbParent: 'Admin Ruangan',
        greetingRole: 'Admin Sewa Ruangan',
        title: 'Divisi Ruangan & Komersial',
        badgeLabel: 'Pengelola Ruangan',
        unitLabel: 'Ruang Terminal, Konter, Gudang & e-SKRD',
        imageSrc: '/images/bandara/admin-ruangan-hero-banner.jpg',
        imagePosition: 'object-[center_55%]',
      };
    default:
      return {
        breadcrumbParent: 'Admin',
        greetingRole: 'Administrator Bandara',
        title: airport,
        badgeLabel: 'Admin Operasional',
        unitLabel: 'Seluruh Divisi • Hanggar, Apron & Ruangan',
        imageSrc: '/images/bandara/mozes-kilangin-terminal.jpg',
        imagePosition: 'object-[center_35%]',
        imageFilter: 'brightness-[0.82] contrast-[1.08] saturate-[0.9]',
      };
  }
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

export const AdminDashboardHeader: React.FC<AdminDashboardHeaderProps> = ({
  user,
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

  const normalizedRole = normalizeRole(user?.role);
  const isMiniAirport = normalizedRole === 'admin_mini_airport' || Boolean(user?.mini_airport_id);
  const config = getAdminRoleConfig(user?.role, user?.airport_name, isMiniAirport);
  const isHanggarOrApron = ['admin_hanggar', 'admin_apron'].includes(normalizedRole);

  return (
    <header className="relative w-full overflow-hidden bg-[#061325] border-b border-slate-300/60 select-none">
      {/* Background Photo */}
      <img
        src={config.imageSrc}
        alt={config.title}
        className={`absolute inset-0 w-full h-full object-cover ${config.imagePosition} ${config.imageFilter || ''}`}
      />

      {/* Smooth Left-to-Right Gradient: Kiri Gelap Bersih untuk Teks, Kanan Terbuka untuk Visual Hanggar */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#061325]/92 via-[#091e3a]/68 via-45% to-[#061325]/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#061325]/70 via-transparent to-[#061325]/30" />

      {/* Konten Header */}
      <div className="relative z-10 px-5 py-5 sm:px-7 sm:py-6 lg:px-8 flex flex-col gap-5">
        {/* Baris Atas: Breadcrumb Minimalis & Jam WIT Terpadu */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] sm:text-xs tracking-wide">
            <span className="text-sky-200/75 font-normal">{config.breadcrumbParent}</span>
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
              title="Segarkan data dashboard"
              aria-label="Segarkan data dashboard"
              className="flex items-center justify-center px-2.5 py-1.5 border-l border-white/12 text-sky-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Baris Utama: Sapaan, Divisi & Metadata Bersih */}
        <div className="max-w-2xl">
          <p className="text-xs sm:text-[13px] font-medium text-sky-200/80 mb-0.5">
            {witInfo ? `${witInfo.greeting},` : 'Selamat Bertugas,'} {config.greetingRole}
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold text-white tracking-tight leading-tight truncate">
            {config.title}
          </h1>

          {/* Baris Metadata Clean: 1 Status Pill + Info Inline Tanpa Banyak Border */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-sky-500/20 text-sky-200 border border-sky-400/35">
              {isMiniAirport ? (
                <TowerControl className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              ) : isHanggarOrApron ? (
                <Plane className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              )}
              {config.badgeLabel}
            </span>

            <span className="inline-flex items-center gap-1.5 text-slate-200/90 font-medium">
              <Building2 className="w-3.5 h-3.5 text-sky-300/90 shrink-0" />
              {config.unitLabel}
            </span>

            {isMiniAirport && user?.airport_code && (
              <>
                <span className="text-white/30">&bull;</span>
                <span className="font-mono text-[11.5px] text-slate-200">
                  {user.airport_code.toUpperCase()}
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
