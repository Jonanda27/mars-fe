"use client";

import OfficialProfileSettings from '@/components/profile/OfficialProfileSettings';

export default function BapendaProfilePage() {
  return (
    <OfficialProfileSettings
      roleTitle="BAPENDA Kab. Mimika"
      roleDescription="Atur informasi profil petugas/pejabat Badan Pendapatan Daerah (BAPENDA) Kabupaten Mimika untuk monitoring penerimaan dan pelaporan PAD."
      defaultJabatan="Pejabat Monitoring BAPENDA"
      affectedDocuments={[
        'Laporan Realisasi PAD & Retribusi Daerah',
        'Rekapitulasi e-SKRD dan Piutang Daerah',
      ]}
    />
  );
}
