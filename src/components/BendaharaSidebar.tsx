"use client";

import React from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import BaseSidebar, { NavItem } from './BaseSidebar';
import {
  BarChart3,
  AlertTriangle,
  FileSpreadsheet,
  Circle,
  User,
  Landmark
} from 'lucide-react';
import RupiahIcon from './icons/RupiahIcon';

export default function BendaharaSidebar({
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
    { section: "Utama", href: "/bendahara", label: "Dashboard Kas Daerah", icon: <BarChart3 /> },
    { section: "Penerimaan & Kasda", href: "/bendahara/pembayaran", label: "Verifikasi & e-SSRD", icon: <RupiahIcon /> },
    { section: "Penerimaan & Kasda", href: "/bendahara/peringatan", label: "Piutang & STRD", icon: <AlertTriangle /> },
    { section: "Pelaporan", href: "/bendahara/laporan", label: "Laporan Realisasi PAD", icon: <FileSpreadsheet /> },
    { section: "Pengaturan", href: "/bendahara/profil", label: "Pengaturan Akun", icon: <User /> },
  ];

  return (
    <BaseSidebar
      isOpen={isOpen}
      onToggle={onToggle}
      isMobileOpen={isMobileOpen}
      onCloseMobile={onCloseMobile}
      userName={user?.nama_lengkap || user?.username || 'Bendahara Penerima'}
      userAvatar={user?.username?.charAt(0) || <Landmark className="w-5 h-5" />}
      userStatus={
        <>
          <Circle className="w-[10px] h-[10px] mr-1 fill-[#00a65a] text-[#00a65a]" /> Bendahara Online
        </>
      }
      headerTitle=""
      navItems={navItems}
    />
  );
}
