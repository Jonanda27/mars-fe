"use client";

import OfficialProfileSettings from '@/components/profile/OfficialProfileSettings';

export default function AdminProfilePage() {
  return (
    <OfficialProfileSettings
      roleTitle="Kepala UPBU / Admin Bandara"
      roleDescription="Atur nama lengkap, NIP, jabatan, dan tanda tangan digital Pihak Pertama / Pejabat Penetapan Bandara Mozes Kilangin."
      defaultJabatan="Kepala UPBU Mozes Kilangin"
      affectedDocuments={[
        'Kontrak Payung (Mozes Kilangin)',
        'Kontrak Sewa (PKS & PKS Darurat)',
        'e-SKRD (Mozes Kilangin)'
      ]}
    />
  );
}
