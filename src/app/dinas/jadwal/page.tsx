"use client";

import { AssetCalendarView } from '@/components/schedule/AssetCalendarView';

export default function DinasJadwalPage() {
  return (
    <AssetCalendarView
      portalPrefix="dinas"
      roleTitle="Kalender Monitoring Pemakaian Aset (Dinas)"
    />
  );
}
