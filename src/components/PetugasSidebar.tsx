"use client";

import React from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import BaseSidebar, { NavItem } from './BaseSidebar';
import { Plane, User, Circle, ShieldCheck, Clock, History, AlertTriangle, TowerControl, MapPin, LayoutDashboard, CalendarClock } from 'lucide-react';

export default function PetugasSidebar({ 
  isOpen, 
  onToggle,
  isMobileOpen,
  onCloseMobile
}: Readonly<{ 
  isOpen: boolean; 
  onToggle?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}>) {
  const { user } = useAuthStore();

  const navItems: NavItem[] = [
    { section: "Utama & Operasional", href: "/petugas", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { section: "Utama & Operasional", href: "/petugas/log-operasional", label: "Log Operasional", icon: <Plane className="w-4 h-4" /> },
    { section: "Verifikasi & Jadwal", href: "/petugas/verifikasi-jadwal", label: "Verifikasi Jadwal Masuk", icon: <ShieldCheck className="w-4 h-4" /> },
    { section: "Verifikasi & Jadwal", href: "/petugas/verifikasi-perpanjangan", label: "Verifikasi Perpanjangan", icon: <CalendarClock className="w-4 h-4" /> },
    { section: "Pelaporan & Darurat", href: "/petugas/tutup-hari", label: "Laporan Tutup Hari", icon: <Clock className="w-4 h-4" /> },
    { section: "Pelaporan & Darurat", href: "/petugas/riwayat", label: "Riwayat Tutup Hari", icon: <History className="w-4 h-4" /> },
    { section: "Pelaporan & Darurat", href: "/petugas/pendaratan-darurat", label: "Pendaratan Darurat", icon: <AlertTriangle className="w-4 h-4 text-red-400" /> },
    { section: "Akun", href: "/petugas/profil", label: "Pengaturan Akun", icon: <User className="w-4 h-4" /> },
  ];

  const userStatusElement = (
    <div className="flex flex-col text-[11px] leading-tight">
      <span className="text-[#00a65a] flex items-center font-medium">
        <Circle className="w-1.5 h-1.5 mr-1.5 fill-current flex-shrink-0" /> Petugas Lapangan
      </span>
      <span className="text-slate-400 text-[10px] truncate max-w-[130px] flex items-center gap-1 mt-0.5">
        <MapPin className="w-2.5 h-2.5 text-slate-400 flex-shrink-0" />
        <span>Mozes Kilangin</span>
      </span>
    </div>
  );

  return (
    <BaseSidebar
      isOpen={isOpen}
      onToggle={onToggle}
      isMobileOpen={isMobileOpen}
      onCloseMobile={onCloseMobile}
      userName={user?.username || 'Petugas'}
      userAvatar={user?.username?.charAt(0).toUpperCase() || <User className="w-5 h-5" />}
      userStatus={userStatusElement}
      headerTitle="MENU PETUGAS MOZES"
      navItems={navItems}
    />
  );
}
