"use client";

import OfficialProfileSettings from '@/components/profile/OfficialProfileSettings';

export default function DinasProfilePage() {
  return (
    <OfficialProfileSettings
      roleTitle="Operator / Bendahara Dinas"
      roleDescription="Atur identitas dan tanda tangan resmi Petugas Tempat Pembayaran / Bendahara Penerimaan untuk verifikasi setoran retribusi."
      defaultJabatan="Bendahara Khusus Penerima (BKP)"
      affectedDocuments={[
        'e-SSRD (Kolom Petugas Penerima)',
        'Tanda Terima e-SKRD'
      ]}
    />
  );
}
