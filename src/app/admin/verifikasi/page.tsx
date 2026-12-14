"use client";

import React from 'react';
import VerifikasiMitraView from '@/components/verification/VerifikasiMitraView';

export default function AdminVerifikasiPage() {
  return (
    <VerifikasiMitraView
      portalType="admin"
      portalSubtitle="Bandara Mozes Kilangin Mimika"
      breadcrumbTitle="Verifikasi Mitra"
    />
  );
}
