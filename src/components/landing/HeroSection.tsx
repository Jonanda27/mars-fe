"use client";

import React from 'react';

export default function HeroSection() {
  return (
    <section
      id="beranda"
      className="relative min-h-screen flex flex-col justify-end overflow-hidden bg-slate-950 text-white select-none"
    >
      {/* Single Looping Video Background */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="w-full h-full object-cover object-top"
        >
          <source src="/videos/video_lengkap.mp4" type="video/mp4" />
        </video>
      </div>

      {/* Lapisan Gradient Sangat Tipis hanya di tepi atas/bawah agar video tetap terang & teks terbaca */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/20 z-[1] pointer-events-none" />

      {/* Efek Gradasi Kabut Putih di Bagian Bawah */}
      <div className="absolute bottom-0 inset-x-0 h-28 sm:h-44 bg-gradient-to-t from-white via-white/40 to-transparent pointer-events-none z-10" />

      {/* Konten Utama Hero: Penempatan & Tipografi Responsif */}
      <div className="relative z-10 w-full px-4 sm:px-12 pb-20 sm:pb-28 lg:pb-32 flex justify-center items-center select-none">
        <div className="flex flex-col items-center sm:items-start text-center sm:text-left w-fit max-w-full">
          <span
            className="text-base sm:text-2xl md:text-[28px] lg:text-[32px] font-normal text-white tracking-normal mb-1 leading-tight"
            style={{
              fontFamily: 'var(--font-oswald), "Oswald", "Arial Narrow", sans-serif',
              textShadow: '0 2px 4px rgba(0, 0, 0, 0.9), 0 0 2px rgba(0, 0, 0, 0.8)',
            }}
          >
            Selamat Datang,
          </span>
          <h1
            className="text-xl sm:text-3xl md:text-[40px] lg:text-[46px] xl:text-[50px] font-bold text-white uppercase tracking-[0.02em] leading-tight sm:leading-none sm:whitespace-nowrap"
            style={{
              fontFamily: 'var(--font-oswald), "Oswald", "Arial Narrow", sans-serif',
              textShadow: '0 3px 6px rgba(0, 0, 0, 0.95), 0 0 3px rgba(0, 0, 0, 0.85)',
            }}
          >
            MIMIKA AIRPORT REVENUE SYSTEM
          </h1>
        </div>
      </div>
    </section>
  );
}
