"use client";

import { AssetCalendarView } from '@/components/schedule/AssetCalendarView';

export default function AdminJadwalPage() {
  return (
    <AssetCalendarView
      portalPrefix="admin"
      roleTitle="Kalender Jadwal Pemakaian Aset (Admin)"
    />
  );
}
