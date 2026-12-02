"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home, ArrowLeft } from "lucide-react";

interface GlobalErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("MARS Application Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#ecf0f5] flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-lg bg-white border-t-[3px] border-[#dd4b39] shadow-sm">
        {/* Header Branding */}
        <div className="px-6 py-4 border-b border-[#f4f4f4] flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#3c8dbc] text-white flex items-center justify-center font-bold text-sm tracking-wide">
              M
            </div>
            <div>
              <div className="text-sm font-bold text-[#333] leading-tight">
                MARS Aviation System
              </div>
              <div className="text-[11px] text-[#777]">
                UPBU Kelas I Mozes Kilangin Timika
              </div>
            </div>
          </div>
          <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-red-50 text-[#dd4b39] border border-red-200">
            Gangguan Halaman
          </span>
        </div>

        {/* Body */}
        <div className="p-6 text-center space-y-4">
          <div className="w-14 h-14 mx-auto bg-red-50 border border-red-200 text-[#dd4b39] flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-lg sm:text-xl font-bold text-[#333]">
              Terjadi Kesalahan Saat Memuat Halaman
            </h1>
            <p className="text-xs sm:text-sm text-[#555] leading-relaxed">
              Sistem mengalami kendala sementara saat menampilkan data pada halaman ini.
              Anda dapat mencoba memuat ulang halaman atau kembali ke halaman utama.
            </p>
          </div>

          {error?.digest && (
            <div className="inline-block px-3 py-1 bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-600">
              Kode Referensi: {error.digest}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => reset()}
              className="w-full sm:w-auto px-4 py-2 bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Coba Lagi
            </button>

            <button
              type="button"
              onClick={() => window.history.back()}
              className="w-full sm:w-auto px-4 py-2 bg-white hover:bg-slate-50 text-[#444] border border-[#d2d6de] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Halaman Sebelumnya
            </button>

            <Link
              href="/"
              className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              Beranda
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#f9fafb] border-t border-[#f4f4f4] text-[11px] text-[#777] text-center">
          Dinas Perhubungan Kabupaten Mimika &bull; Sistem Informasi Manajemen Aset &amp; Retribusi Daerah
        </div>
      </div>
    </div>
  );
}
