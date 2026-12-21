import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      html2canvas: 'html2canvas-pro',
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/manualbook/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Disposition', value: 'inline' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: '/penyewa', destination: '/admin/verifikasi', permanent: false },
      { source: '/aset', destination: '/admin/aset', permanent: false },
      { source: '/kontrak', destination: '/admin/kontrak', permanent: false },
      { source: '/tagihan', destination: '/admin/tagihan', permanent: false },
      { source: '/pembayaran', destination: '/admin/pembayaran', permanent: false },
      { source: '/pemakaian', destination: '/admin', permanent: false },
      { source: '/hitung-tarif', destination: '/admin/tarif', permanent: false },
    ];
  },
};

export default nextConfig;
