"use client";

import React from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { normalizeRole } from '@/utils/routeGuard';
import BaseSidebar, { NavItem } from './BaseSidebar';
import { 
  Building2, 
  Users, 
  FileText, 
  Activity, 
  BarChart3,
  Circle, 
  User, 
  Database, 
  Map as MapIcon,
  ClipboardCheck,
  Receipt,
  FileSpreadsheet,
  Calendar,
  Newspaper
} from 'lucide-react';

export default function Sidebar({ 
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

  const userRole = normalizeRole(user?.role);

  const navItems: NavItem[] = [
    { section: "Utama", href: "/admin", label: "Dashboard Operasional", icon: <BarChart3 /> },
    { section: "Utama", href: "/admin/dashboard", label: "Peta Spasial GIS", icon: <MapIcon /> },
    { section: "Utama", href: "/admin/jadwal", label: "Kalender Jadwal Aset", icon: <Calendar /> },
    { section: "Layanan & Kontrak", href: "/admin/permohonan", label: "Permohonan Sewa Mozes", icon: <ClipboardCheck /> },
    { section: "Layanan & Kontrak", href: "/admin/kontrak", label: "Kontrak & Dokumen PKS", icon: <FileText /> },
    { section: "Layanan & Kontrak", href: "/admin/verifikasi", label: "Verifikasi Mitra", icon: <Users /> },
    { section: "Keuangan & Pelaporan", href: "/admin/tagihan", label: "Monitoring e-SKRD", icon: <Receipt /> },
    { section: "Keuangan & Pelaporan", href: "/admin/laporan", label: "Laporan Realisasi PAD", icon: <FileSpreadsheet /> },
    { section: "Operasional & Master", href: "/admin/pemakaian", label: "Log Operasional Lapangan", icon: <Activity /> },
    { section: "Operasional & Master", href: "/admin/aset", label: "Aset & Fasilitas (m²)", icon: <Building2 /> },
    { section: "Operasional & Master", href: "/admin/tarif", label: "Master Tarif Sewa", icon: <Database /> },
    { section: "Operasional & Master", href: "/admin/berita", label: "Berita & Informasi", icon: <Newspaper /> },
    { section: "Operasional & Master", href: "/admin/profil", label: "Pengaturan Akun", icon: <User /> },
  ];

  const getAdminTitle = () => {
    if (userRole === 'admin_hanggar_apron') return 'Admin Hanggar & Apron';
    if (userRole === 'admin_ruangan') return 'Admin Ruangan Mozes';
    return 'Admin Mozes Kilangin';
  };

  const getStatusText = () => {
    if (userRole === 'admin_hanggar_apron') return 'Admin Hanggar & Apron Online';
    if (userRole === 'admin_ruangan') return 'Admin Ruangan Online';
    return 'Admin Mozes Online';
  };

  return (
    <BaseSidebar
      isOpen={isOpen}
      onToggle={onToggle}
      isMobileOpen={isMobileOpen}
      onCloseMobile={onCloseMobile}
      userName={user?.username || getAdminTitle()}
      userAvatar={user?.username?.charAt(0) || <User className="w-5 h-5" />}
      userStatus={
        <>
          <Circle className="w-[10px] h-[10px] mr-1 fill-[#00a65a] text-[#00a65a]" /> {getStatusText()}
        </>
      }
      headerTitle=""
      navItems={navItems}
    />
  );
}
