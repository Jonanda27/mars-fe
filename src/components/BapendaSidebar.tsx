"use client";

import React from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import BaseSidebar, { NavItem } from './BaseSidebar';
import { BarChart3, FileSpreadsheet, Circle, User, Building2 } from 'lucide-react';

export default function BapendaSidebar({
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
  const roleLower = (user?.role || '').toLowerCase();
  const isApip = roleLower === 'apip';
  const isBpk = roleLower === 'bpk';
  const portalTitle = isApip ? 'Portal APIP / Inspektorat' : isBpk ? 'Portal Pemeriksa BPK' : 'Portal BAPENDA';
  const statusLabel = isApip ? 'APIP Auditor Online' : isBpk ? 'BPK Auditor Online' : 'BAPENDA Online';
  const defaultName = isApip ? 'APIP Inspektorat' : isBpk ? 'Tim Pemeriksa BPK' : 'BAPENDA Mimika';

  const navItems: NavItem[] = [
    { href: "/bapenda", label: "Pemasukan & Piutang", icon: <BarChart3 /> },
    { href: "/bapenda/laporan", label: "Laporan Realisasi PAD", icon: <FileSpreadsheet /> },
    { href: "/bapenda/profil", label: "Pengaturan Akun", icon: <User /> },
  ];

  return (
    <BaseSidebar
      isOpen={isOpen}
      onToggle={onToggle}
      isMobileOpen={isMobileOpen}
      onCloseMobile={onCloseMobile}
      userName={user?.nama_lengkap || user?.username || defaultName}
      userAvatar={user?.username?.charAt(0).toUpperCase() || <Building2 className="w-5 h-5" />}
      userStatus={
        <>
          <Circle className="w-[10px] h-[10px] mr-1 fill-[#00a65a] text-[#00a65a]" /> {statusLabel}
        </>
      }
      headerTitle={portalTitle}
      navItems={navItems}
    />
  );
}
