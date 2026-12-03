"use client";

import React from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import BaseSidebar, { NavItem } from './BaseSidebar';
import { 
  BarChart3, 
  FileText, 
  AlertTriangle, 
  FileSpreadsheet, 
  Users, 
  ShieldCheck, 
  Circle, 
  User,
  Calendar
} from 'lucide-react';
import RupiahIcon from './icons/RupiahIcon';

export default function DinasSidebar({ 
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
    { section: "Utama", href: "/dinas", label: "Dashboard Kinerja", icon: <BarChart3 /> },
    { section: "Utama", href: "/dinas/jadwal", label: "Kalender Jadwal Aset", icon: <Calendar /> },
    { section: "Layanan & Kontrak", href: "/dinas/permohonan", label: "Permohonan Masuk", icon: <FileText /> },
    { section: "Layanan & Kontrak", href: "/dinas/verifikasi", label: "Verifikasi Mitra", icon: <Users /> },
    { section: "Layanan & Kontrak", href: "/dinas/kontrak", label: "Kontrak & PKS", icon: <ShieldCheck /> },
    { section: "Keuangan & Akun", href: "/dinas/tagihan", label: "SKRD & Penetapan", icon: <RupiahIcon /> },
    { section: "Keuangan & Akun", href: "/dinas/peringatan", label: "Penagihan Piutang", icon: <AlertTriangle /> },
    { section: "Keuangan & Akun", href: "/dinas/laporan", label: "Laporan Realisasi PAD", icon: <FileSpreadsheet /> },
    { section: "Keuangan & Akun", href: "/dinas/profil", label: "Pengaturan Akun", icon: <User /> },
  ];

  return (
    <BaseSidebar
      isOpen={isOpen}
      onToggle={onToggle}
      isMobileOpen={isMobileOpen}
      onCloseMobile={onCloseMobile}
      userName={user?.username || 'Dinas Perhubungan'}
      userAvatar={user?.username?.charAt(0) || <User className="w-5 h-5" />}
      userStatus={
        <>
          <Circle className="w-[10px] h-[10px] mr-1 fill-[#00a65a] text-[#00a65a]" /> Dinas Online
        </>
      }
      headerTitle="Dinas Portal"
      navItems={navItems}
    />
  );
}
