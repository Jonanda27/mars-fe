"use client";

import React from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import BaseSidebar, { NavItem } from './BaseSidebar';
import { FileText, Briefcase, User, Circle, ShieldCheck, FileSpreadsheet, Calendar } from 'lucide-react';

export default function EksekutifSidebar({ 
  isOpen, 
  onToggle,
  isMobileOpen,
  onCloseMobile
}: { 
  readonly isOpen: boolean; 
  readonly onToggle?: () => void;
  readonly isMobileOpen?: boolean;
  readonly onCloseMobile?: () => void;
}) {
  const { user } = useAuthStore();

  const navItems: NavItem[] = [
    { section: "Utama", href: "/eksekutif", label: "Dashboard Eksekutif", icon: <Briefcase /> },
    { section: "Utama", href: "/eksekutif/jadwal", label: "Kalender Jadwal Aset", icon: <Calendar /> },
    { section: "Persetujuan", href: "/eksekutif/permohonan", label: "Persetujuan Surat", icon: <FileText /> },
    { section: "Persetujuan", href: "/eksekutif/kontrak", label: "Persetujuan Kontrak", icon: <ShieldCheck /> },
    { section: "Laporan & Akun", href: "/eksekutif/laporan", label: "Laporan Realisasi PAD", icon: <FileSpreadsheet /> },
    { section: "Laporan & Akun", href: "/eksekutif/profil", label: "Pengaturan Akun", icon: <User /> },
  ];

  return (
    <BaseSidebar
      isOpen={isOpen}
      onToggle={onToggle}
      isMobileOpen={isMobileOpen}
      onCloseMobile={onCloseMobile}
      userName={user?.username || 'Kepala Dinas'}
      userAvatar={<User className="w-5 h-5" />}
      userStatus={
        <>
          <Circle className="w-[10px] h-[10px] mr-1 fill-[#00a65a] text-[#00a65a]" /> Online
        </>
      }
      headerTitle="Eksekutif Portal"
      navItems={navItems}
    />
  );
}
