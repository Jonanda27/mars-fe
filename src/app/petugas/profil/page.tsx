"use client";

import OfficialProfileSettings from '@/components/profile/OfficialProfileSettings';

export default function PetugasProfilePage() {
  return (
    <OfficialProfileSettings
      roleTitle="Pengawas / Petugas Lapangan"
      roleDescription="Atur identitas, jabatan resmi, tanda tangan digital, serta keamanan password akun Petugas Lapangan untuk verifikasi dan laporan operasional."
      defaultJabatan="Pengawas / Petugas Lapangan"
      affectedDocuments={[
        'Berita Acara Verifikasi Lapangan',
        'Laporan Tutup Hari Operasional'
      ]}
    />
  );
}
