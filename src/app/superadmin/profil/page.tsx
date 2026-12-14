"use client";

import OfficialProfileSettings from '@/components/profile/OfficialProfileSettings';

export default function SuperAdminProfilePage() {
  return (
    <OfficialProfileSettings
      roleTitle="Super Administrator Sistem"
      roleDescription="Atur identitas resmi dan keamanan password akun Super Administrator MARS."
      defaultJabatan="Super Administrator Sistem"
      affectedDocuments={[
        'Log Aktivitas & Audit Sistem'
      ]}
    />
  );
}
