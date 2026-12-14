"use client";

import React from 'react';
import Link from 'next/link';
import {
  Landmark,
  FileCheck2,
  Receipt,
  ShieldCheck,
  UserPlus,
  LogIn,
} from 'lucide-react';

const PAYMENT_STEPS = [
  {
    step: '01',
    title: 'Penetapan Tagihan e-SKRD',
    desc: 'Tagihan retribusi diterbitkan secara elektronik oleh Dinas Perhubungan sesuai Perda Kab. Mimika No. 4 Tahun 2023.',
    icon: Receipt,
  },
  {
    step: '02',
    title: 'Setoran Non-Tunai Bank Papua',
    desc: 'Pembayaran dilakukan melalui Teller, ATM, atau Mobile Banking langsung ke rekening penampungan resmi Kas Daerah (nomor rekening tampil di e-SKRD & portal mitra).',
    icon: Landmark,
  },
  {
    step: '03',
    title: 'Unggah STS & Penerbitan e-SSRD',
    desc: 'Unggah bukti setor (STS) pada portal mitra atau tautan darurat untuk diverifikasi Bendahara Penerima hingga terbit e-SSRD sah.',
    icon: FileCheck2,
  },
] as const;

export default function PaymentChannelSection() {
  return (
    <section id="pembayaran" className="py-16 sm:py-20 bg-gradient-to-b from-[#f0f7fb] to-white border-b border-gray-200 scroll-mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">

          {/* Kolom Kiri: Alur Pembayaran Non-Tunai 3 Langkah */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0c3948] bg-sky-100/80 px-3.5 py-1.5 rounded-full border border-sky-200 mb-3">
                <ShieldCheck className="w-3.5 h-3.5 text-[#3c8dbc]" />
                Zero Cash Policy
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
                Pembayaran 100% Non-Tunai &amp; Langsung ke Kasda
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6 max-w-2xl">
                Untuk menjamin transparansi, akuntabilitas, dan mencegah pungutan liar, seluruh pembayaran retribusi Bandara Mozes Kilangin wajib dilakukan secara perbankan elektronik. Petugas dilarang keras menerima uang tunai fisik.
              </p>
            </div>

            <div className="space-y-3">
              {PAYMENT_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs hover:border-sky-300 hover:shadow-sm transition-all flex items-start gap-4"
                  >
                    <div className="flex flex-col items-center shrink-0">
                      <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 text-[#3c8dbc] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          Tahap {item.step}
                        </span>
                        <h4 className="font-bold text-sm text-slate-900">{item.title}</h4>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Kolom Kanan: Kartu Akses Portal Mitra (Background Bandara + Dark Overlay) */}
          <div className="lg:col-span-5 flex">
            <div className="relative overflow-hidden bg-[#061826] text-white p-7 sm:p-8 rounded-2xl shadow-lg border border-sky-900/40 flex flex-col justify-between w-full">
              <img
                src="/images/mozeskilangin/WhatsApp Image 2026-12-13 at 09.43.36.jpeg"
                alt="Operasional Bandara Mozes Kilangin Timika"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-[#061826]/60 via-[#0a2c3d]/45 to-[#0c3948]/30 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#061826]/75 via-[#061826]/20 to-transparent pointer-events-none" />

              <div className="relative z-10">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 mb-4">
                  Portal Layanan Terpadu
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-2.5">
                  Daftar Akun Mitra Baru
                </h3>
                <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed mb-6">
                  Bagi maskapai, operator penerbangan charter, atau pelaku usaha bandara yang belum terdaftar, silakan buat akun untuk mengajukan sewa ruangan, memantau e-SKRD, dan mengunggah bukti setor resmi.
                </p>

                <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 mb-6 text-xs text-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    <span>Nomor rekening resmi tersedia di e-SKRD &amp; Portal Mitra</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                    <span>Verifikasi STS langsung oleh Bendahara Penerima</span>
                  </div>
                </div>
              </div>

              <div className="relative z-10 space-y-3">
                <Link
                  href="/register"
                  className="w-full py-3.5 px-4 bg-[#3c8dbc] hover:bg-[#327aa3] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Pendaftaran Akun Mitra</span>
                </Link>
                <Link
                  href="/login"
                  className="w-full py-3.5 px-4 bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider rounded-xl border border-white/20 backdrop-blur-xs transition-all flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sudah Punya Akun? Login</span>
                </Link>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
