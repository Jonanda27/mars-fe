"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Plane,
  ShieldCheck,
  Clock,
  AlertTriangle,
  TowerControl,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';

interface MobileNavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  accentClass?: string;
}

const MOZES_ITEMS: MobileNavItem[] = [
  { href: '/petugas', label: 'Beranda', icon: <LayoutDashboard className="w-4 h-4" /> },
  { href: '/petugas/log-operasional', label: 'Log', icon: <Plane className="w-4 h-4" /> },
  { href: '/petugas/verifikasi-jadwal', label: 'Verifikasi', icon: <ShieldCheck className="w-4 h-4" /> },
  { href: '/petugas/tutup-hari', label: 'Tutup Hari', icon: <Clock className="w-4 h-4" /> },
  {
    href: '/petugas/pendaratan-darurat',
    label: 'Darurat',
    icon: <AlertTriangle className="w-4 h-4" />,
    accentClass: 'text-red-600',
  },
];

const MINI_ITEMS: MobileNavItem[] = [
  { href: '/petugas/mini-airport', label: 'Beranda', icon: <TowerControl className="w-4 h-4" /> },
  { href: '/petugas/mini-airport/rencana-masuk', label: 'Kedatangan', icon: <ShieldCheck className="w-4 h-4" /> },
  { href: '/petugas/mini-airport/rekap-harian', label: 'Tutup Hari', icon: <Clock className="w-4 h-4" /> },
];

/**
 * Navigasi bawah mobile-first untuk Petugas Lapangan agar perpindahan menu cepat dengan satu sentuhan.
 */
export default function PetugasMobileNav() {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const role = (user?.role || '').toLowerCase();
  const isMiniPetugas =
    role === 'petugas_mini_airport' ||
    role === 'petugas lapangan mini airport' ||
    Boolean(user?.mini_airport_id);

  const items = isMiniPetugas ? MINI_ITEMS : MOZES_ITEMS;

  return (
    <nav
      aria-label="Navigasi Mobile Petugas"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]"
    >
      <div className="flex items-stretch justify-around">
        {items.map((item) => {
          const isActive =
            item.href === '/petugas' || item.href === '/petugas/mini-airport'
              ? pathname === item.href
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center py-2 px-1 text-[10px] font-bold transition-colors ${
                isActive
                  ? 'text-[#3c8dbc] bg-blue-50/70 border-t-2 border-[#3c8dbc]'
                  : `${item.accentClass || 'text-slate-500'} hover:text-slate-800`
              }`}
            >
              {item.icon}
              <span className="mt-1 truncate max-w-[64px]">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
