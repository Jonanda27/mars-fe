"use client";

import OfficialProfileSettings from '@/components/profile/OfficialProfileSettings';

export default function BendaharaProfilePage() {
  return (
    <OfficialProfileSettings
      roleTitle="Bendahara Penerima"
      roleDescription="Atur nama lengkap, NIP, pangkat, jabatan, dan tanda tangan digital Bendahara Khusus Penerima (BKP) untuk dokumen setoran dan laporan kas daerah."
      defaultJabatan="Bendahara Khusus Penerima (BKP)"
      affectedDocuments={[
        'e-SSRD (Kolom Petugas Tempat Pembayaran)',
        'Tanda Terima e-SKRD Mini Airport',
        'Laporan Realisasi PAD (Kolom Bendahara Penerimaan)'
      ]}
    />
  );
}
