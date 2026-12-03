"use client";

import React from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import BaseSidebar, { NavItem } from './BaseSidebar';
import { 
  FileText, 
  CreditCard, 
  Plane, 
  User, 
  Circle, 
  ShieldCheck,
  LayoutDashboard,
  FileSignature,
  Building2,
  Calendar,
  TowerControl,
  BellRing
} from 'lucide-react';
import RupiahIcon from './icons/RupiahIcon';

export default function TenantSidebar({ 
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
  const isVerified = user?.status_verifikasi === 'Verified';
  const isUmum = user?.jenis_tenant === 'Umum';

  const aviationOnlyHrefs = new Set([
    '/tenant/mini-airport',
    '/tenant/jadwal-hanggar',
    '/tenant/kontrak-payung',
    '/tenant/pesawat',
  ]);

  const navItems: NavItem[] = [
    { section: "Layanan & Sewa", href: "/tenant", label: "Dashboard", icon: <LayoutDashboard /> },
    { section: "Layanan & Sewa", href: "/tenant/permohonan", label: "Permohonan Sewa", icon: <Building2 /> },
    { section: "Layanan & Sewa", href: "/tenant/mini-airport", label: "Permohonan Mini Airport", icon: <TowerControl /> },
    { section: "Layanan & Sewa", href: "/tenant/jadwal-hanggar", label: "Jadwal Pemakaian", icon: <Calendar /> },
    { section: "Kontrak & Armada", href: "/tenant/kontrak-payung", label: "Kontrak Payung", icon: <FileSignature /> },
    { section: "Kontrak & Armada", href: "/tenant/kontrak-sewa", label: "Kontrak Sewa", icon: <Building2 /> },
    { section: "Kontrak & Armada", href: "/tenant/pesawat", label: "Data Pesawat", icon: <Plane /> },
    { section: "Tagihan & Profil", href: "/tenant/tagihan", label: "SKRD dan Tagihan", icon: <RupiahIcon /> },
    { section: "Tagihan & Profil", href: "/tenant/peringatan", label: "Surat Penagihan", icon: <BellRing /> },
    { section: "Tagihan & Profil", href: "/tenant/pembayaran", label: "Riwayat Pembayaran", icon: <CreditCard /> },
    { section: "Tagihan & Profil", href: "/tenant/profil", label: "Profil dan Legalitas", icon: <ShieldCheck /> },
  ];


  // Filter items based on verification & tenant category
  const visibleNavItems: NavItem[] = !isVerified
    ? navItems.filter(item => item.href === '/tenant/profil')
    : isUmum
      ? navItems.filter(item => !aviationOnlyHrefs.has(item.href))
      : navItems;

  return (
    <BaseSidebar
      isOpen={isOpen}
      onToggle={onToggle}
      isMobileOpen={isMobileOpen}
      onCloseMobile={onCloseMobile}
      userName={user?.nama_perusahaan || 'Tenant'}
      userAvatar={<User className="w-5 h-5" />}
      userStatus={
        !isVerified ? (
          <span className="inline-flex items-center gap-1.5 text-amber-400 font-medium leading-none">
            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0 animate-pulse" />
            <span>Unverified</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[#3c8dbc] font-medium leading-none">
            <span className="w-2 h-2 rounded-full bg-[#3c8dbc] shrink-0" />
            <span>Verified Tenant</span>
          </span>
        )
      }
      headerTitle="Tenant Portal"
      navItems={visibleNavItems}
    />
  );
}
