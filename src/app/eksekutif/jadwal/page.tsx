"use client";

import { AssetCalendarView } from '@/components/schedule/AssetCalendarView';

export default function EksekutifJadwalPage() {
  return (
    <AssetCalendarView
      portalPrefix="eksekutif"
      roleTitle="Kalender Monitoring Pemakaian Aset (Kepala Dinas)"
    />
  );
}
