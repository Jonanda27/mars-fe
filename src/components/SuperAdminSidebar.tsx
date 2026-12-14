"use client";

import React from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import BaseSidebar, { NavItem } from './BaseSidebar';
import { 
  UserCog, 
  Circle, 
  ShieldCheck,
  Building2,
  Users,
  Database,
  Layers,
  User
} from 'lucide-react';

export default function SuperAdminSidebar({ 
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
    { href: "/superadmin/users", label: "Manajemen Akun", icon: <UserCog /> },
    { href: "/superadmin/bandara", label: "Master Bandara & Zona", icon: <Building2 /> },
    { href: "/admin/aset", label: "Master Aset & Fasilitas", icon: <Layers /> },
    { href: "/admin/tarif", label: "Master Tarif & Tax", icon: <Database /> },
    { href: "/admin/penyewa", label: "Manajemen Mitra", icon: <Users /> },
    { href: "/superadmin/profil", label: "Pengaturan Akun", icon: <User /> },
  ];

  return (
    <BaseSidebar
      isOpen={isOpen}
      onToggle={onToggle}
      isMobileOpen={isMobileOpen}
      onCloseMobile={onCloseMobile}
      userName={user?.username || 'Super Admin'}
      userAvatar={user?.username?.charAt(0) || <ShieldCheck className="w-5 h-5 text-amber-500" />}
      userStatus={
        <>
          <Circle className="w-[10px] h-[10px] mr-1 fill-[#00a65a] text-[#00a65a]" /> Super Admin Online
        </>
      }
      headerTitle="Super Admin Portal"
      navItems={navItems}
    />
  );
}
