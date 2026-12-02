"use client";

import OfficialProfileSettings from '@/components/profile/OfficialProfileSettings';

export default function EksekutifProfilePage() {
  return (
    <OfficialProfileSettings
      roleTitle="Kepala Dinas"
      roleDescription="Atur nama lengkap, NIP, pangkat, jabatan, dan tanda tangan digital yang otomatis tercantum pada dokumen resmi Dinas Perhubungan."
      defaultJabatan="Kepala Dinas Perhubungan Kabupaten Mimika"
      affectedDocuments={[
        'Kontrak Payung (Mini Airport)',
        'e-SKRD (Mini Airport & Perda)',
        'e-STRD',
        'Surat Pemberitahuan & Teguran'
      ]}
    />
  );
}
