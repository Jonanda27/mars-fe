"use client";

import OfficialProfileSettings from '@/components/profile/OfficialProfileSettings';

export default function AdminProfilePage() {
  return (
    <OfficialProfileSettings
      roleTitle="Admin Bandara Mozes Kilangin"
      roleDescription="Atur nama lengkap, NIP, jabatan, dan tanda tangan digital Pihak Pertama / Pejabat Penetapan Bandara Mozes Kilangin."
      defaultJabatan="Kepala Bandara Mozes Kilangin"
      affectedDocuments={[
        'Kontrak Payung (Mozes Kilangin)',
        'Kontrak Sewa (PKS & PKS Darurat)',
        'e-SKRD (Mozes Kilangin)'
      ]}
    />
  );
}
