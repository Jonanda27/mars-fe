"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Download,
  ExternalLink,
  Eye,
  Landmark,
  Plane,
  ShieldCheck,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import LandingNavbar from '@/components/landing/LandingNavbar';
import LandingFooter from '@/components/landing/LandingFooter';

interface ManualBookItem {
  id: string;
  role: string;
  title: string;
  subtitle: string;
  description: string;
  fileName: string;
  fileSize: string;
  badgeColor: string;
  iconBg: string;
  iconColor: string;
  highlights: string[];
  icon: React.ComponentType<{ className?: string }>;
}

const MANUAL_BOOKS: ManualBookItem[] = [
  {
    id: 'admin-bandara',
    role: 'Admin Bandara',
    title: 'Manual Book Admin Bandara',
    subtitle: 'Admin Hanggar/Apron, Ruangan & Mini Airport',
    description:
      'Panduan lengkap verifikasi berkas permohonan sewa, pengelolaan aset & master tarif, penerbitan kontrak PKS, serta monitoring operasional bandara.',
    fileName: 'Manual_Book_Admin_Bandara_MARS.pdf',
    fileSize: '7.3 MB',
    badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
    iconBg: 'bg-sky-100',
    iconColor: 'text-sky-700',
    highlights: ['Verifikasi Permohonan', 'Kontrak & PKS', 'Aset & GIS Spasial'],
    icon: ShieldCheck,
  },
  {
    id: 'dinas',
    role: 'Dinas Perhubungan',
    title: 'Manual Book Dinas Perhubungan',
    subtitle: 'Pengelola Retribusi, SKRD & Verifikasi Mitra',
    description:
      'Panduan pengelolaan penetapan e-SKRD, penagihan piutang, verifikasi mitra/tenant baru, penerbitan PKS Darurat, dan laporan realisasi PAD.',
    fileName: 'Manual_Book_Dinas_MARS.pdf',
    fileSize: '4.5 MB',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconBg: 'bg-indigo-100',
    iconColor: 'text-indigo-700',
    highlights: ['Penetapan e-SKRD', 'Verifikasi Mitra', 'Laporan PAD Kasda'],
    icon: Landmark,
  },
  {
    id: 'kepala-dinas',
    role: 'Kepala Dinas',
    title: 'Manual Book Kepala Dinas',
    subtitle: 'Dashboard Eksekutif & Pengesahan Pimpinan',
    description:
      'Panduan penggunaan dashboard eksekutif, pemantauan target APBD & okupansi fasilitas, disposisi surat permohonan, serta pengesahan kontrak PKS.',
    fileName: 'Manual_Book_Kepala_Dinas_MARS.pdf',
    fileSize: '4.1 MB',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-700',
    highlights: ['Dashboard Eksekutif', 'Persetujuan Surat', 'Pengesahan PKS'],
    icon: UserCheck,
  },
  {
    id: 'petugas-lapangan',
    role: 'Petugas Lapangan',
    title: 'Manual Book Petugas Lapangan',
    subtitle: 'Operasional Sisi Udara, Check-In/Out & RON',
    description:
      'Panduan verifikasi jadwal kedatangan & scan QR e-Tiket, pencatatan check-in/out armada, laporan tutup hari (RON), dan pendaratan darurat.',
    fileName: 'Manual_Book_Petugas_Lapangan_MARS.pdf',
    fileSize: '4.3 MB',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-700',
    highlights: ['Verifikasi & QR', 'Log Check-In/Out', 'Laporan Tutup Hari'],
    icon: Plane,
  },
  {
    id: 'bendahara',
    role: 'Bendahara Penerima',
    title: 'Manual Book Bendahara Penerima',
    subtitle: 'Verifikasi Pembayaran SSRD & Piutang',
    description:
      'Panduan verifikasi pembayaran Virtual Account & SSRD, penerbitan surat peringatan tunggakan, serta rekonsiliasi realisasi pendapatan daerah.',
    fileName: 'Manual_Book_Bendahara_MARS.pdf',
    fileSize: '4.1 MB',
    badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
    iconBg: 'bg-teal-100',
    iconColor: 'text-teal-700',
    highlights: ['Verifikasi SSRD', 'Surat Peringatan', 'Rekonsiliasi Kasda'],
    icon: Wallet,
  },
  {
    id: 'tenant',
    role: 'Tenant / Mitra Maskapai',
    title: 'Manual Book Tenant (Mitra)',
    subtitle: 'Permohonan Sewa, Jadwal & Pembayaran VA',
    description:
      'Panduan registrasi akun mitra, pengajuan sewa hanggar/apron/ruangan, persetujuan kontrak, pengajuan jadwal penerbangan, hingga pembayaran e-SKRD.',
    fileName: 'Manual_Book_Tenant_MARS.pdf',
    fileSize: '5.1 MB',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-700',
    highlights: ['Permohonan Sewa', 'Jadwal Pemakaian', 'Pembayaran e-SKRD'],
    icon: Building2,
  },
];

export default function ManualBookPage() {
  const [previewBook, setPreviewBook] = useState<ManualBookItem | null>(null);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-800">
      <LandingNavbar />

      {/* Hero Header */}
      <section className="relative bg-slate-950 pt-24 pb-12 sm:pt-24 sm:pb-14 overflow-hidden">
        <img
          src="/images/mozeskilangin/WhatsApp%20Image%202026-12-13%20at%2009.49.34.jpeg"
          alt="Bandara Mozes Kilangin Timika"
          className="absolute inset-0 w-full h-full object-cover object-[center_78%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/35 to-transparent pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-3.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-[11px] sm:text-xs font-semibold text-white transition-all shadow-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Beranda
            </Link>
          </div>

          <div className="max-w-3xl">
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight drop-shadow-md">
              Buku Panduan Pengguna (Manual Book)
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-100 leading-relaxed drop-shadow">
              Kumpulan panduan resmi penggunaan sistem{' '}
              <span className="text-white font-semibold">Mimika Airport Revenue System (MARS)</span>{' '}
              untuk setiap peran pengguna di lingkungan Dinas Perhubungan Kabupaten Mimika dan Mitra
              Bandara Mozes Kilangin.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content: Cards Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-8">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Daftar Panduan Per Peran ({MANUAL_BOOKS.length})
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Pilih panduan untuk membaca langsung di browser atau mengunduh berkas PDF resmi.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MANUAL_BOOKS.map((book) => {
              const IconComp = book.icon;
              const pdfUrl = `/manualbook/${book.fileName}`;
              return (
                <article
                  key={book.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-lg hover:border-sky-200 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div
                        className={`w-12 h-12 rounded-xl ${book.iconBg} flex items-center justify-center shrink-0`}
                      >
                        <IconComp className={`w-6 h-6 ${book.iconColor}`} />
                      </div>
                      <span
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-full border ${book.badgeColor}`}
                      >
                        PDF • {book.fileSize}
                      </span>
                    </div>

                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-600 mb-1">
                      {book.role}
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                      {book.title}
                    </h3>
                    <p className="text-xs font-semibold text-slate-500 mt-1">{book.subtitle}</p>

                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-3">
                      {book.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {book.highlights.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[11px] font-semibold rounded-lg"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPreviewBook(book)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-sky-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Baca Online
                    </button>
                    <a
                      href={pdfUrl}
                      download={book.fileName}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 text-slate-700 hover:text-sky-700 text-xs font-bold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Unduh
                    </a>
                  </div>
                </article>
              );
            })}
        </div>
      </main>

      <LandingFooter />

      {/* Modal Preview PDF */}
      {previewBook && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setPreviewBook(null)}
        >
          <div
            className="bg-white w-full max-w-5xl h-[88vh] rounded-2xl overflow-hidden shadow-2xl flex flex-col border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-3.5 bg-[#0B2545] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-sky-300 uppercase tracking-wider">
                  {previewBook.role}
                </div>
                <h3 className="text-sm sm:text-base font-extrabold truncate">
                  {previewBook.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/manualbook/${previewBook.fileName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Tab Baru
                </a>
                <a
                  href={`/manualbook/${previewBook.fileName}`}
                  download={previewBook.fileName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh PDF
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewBook(null)}
                  className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                  aria-label="Tutup"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <iframe
              key={previewBook.id}
              src={`/manualbook/${previewBook.fileName}?inline=1`}
              title={previewBook.title}
              className="w-full flex-1 bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
