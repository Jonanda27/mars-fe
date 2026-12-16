"use client";

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowLeft, Home } from 'lucide-react';

export default function NotFoundPage() {
  const router = useRouter();

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6 bg-[#ecf0f5]">
      <div className="max-w-md w-full bg-white border-t-[4px] border-[#dd4b39] shadow-md p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto bg-red-50 border border-red-200 rounded-full flex items-center justify-center text-[#dd4b39]">
          <AlertTriangle className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[#dd4b39]">
            Error 404
          </p>
          <h1 className="text-2xl font-bold text-slate-900">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Alamat URL yang Anda tuju tidak tersedia atau telah dipindahkan di sistem MARS.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-xs font-bold transition-colors shadow-xs"
          >
            <Home className="w-4 h-4" />
            Ke Halaman Utama
          </Link>
        </div>
      </div>
    </div>
  );
}
