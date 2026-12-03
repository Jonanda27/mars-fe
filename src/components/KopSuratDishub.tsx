import React from 'react';

/**
 * Single source of truth for Dinas Perhubungan Kabupaten Mimika official letterhead.
 * Matches KOP_DISHUB.doc (Pemkab Mimika - Dinas Perhubungan).
 */
export const DISHUB_INSTITUTION = {
  pemerintah: 'PEMERINTAH KABUPATEN MIMIKA',
  dinas: 'DINAS PERHUBUNGAN',
  alamat: 'Jalan C. Heatubun, Mimika Baru, Mimika, Papua Tengah 99962,',
  alamatRingkas: 'Jalan C. Heatubun, Mimika Baru, Mimika, Papua Tengah 99962',
  telepon: '(0901) 324014',
  email: 'dishubkabmimika@gmail.com',
  logoUrl: '/images/logo_mimika.png',
} as const;

interface KopSuratDishubProps {
  /** 'letter' = full-width official letterhead; 'compact' = boxed table header cell (SSRD/STRD) */
  readonly variant?: 'letter' | 'compact';
  readonly className?: string;
}

export const KopSuratDishub: React.FC<KopSuratDishubProps> = ({
  variant = 'letter',
  className = '',
}) => {
  if (variant === 'compact') {
    return (
      <div
        className={`flex items-center gap-2.5 ${className}`}
        style={{ fontFamily: 'Arial, Helvetica, sans-serif', color: '#000000' }}
      >
        <div className="w-12 flex-shrink-0 flex items-center justify-center">
          <img
            src={DISHUB_INSTITUTION.logoUrl}
            alt="Logo Kabupaten Mimika"
            className="w-11 h-auto object-contain"
          />
        </div>
        <div className="flex-1 text-center">
          <div className="text-[9.5pt] font-normal uppercase tracking-wide leading-tight">
            {DISHUB_INSTITUTION.pemerintah}
          </div>
          <div className="text-[12pt] font-extrabold uppercase tracking-wider leading-tight">
            {DISHUB_INSTITUTION.dinas}
          </div>
          <div className="mt-1 mb-0.5 border-t-[2px] border-black" />
          <div className="mb-1 border-t border-black" />
          <div className="text-[7pt] leading-tight text-black">
            {DISHUB_INSTITUTION.alamatRingkas}
            <br />
            Telepon {DISHUB_INSTITUTION.telepon}, Pos-el{' '}
            <span style={{ color: '#1155cc', textDecoration: 'underline' }}>
              {DISHUB_INSTITUTION.email}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full ${className}`}
      style={{ fontFamily: 'Arial, Helvetica, sans-serif', color: '#000000' }}
    >
      <div className="flex items-center gap-3 pb-1.5">
        {/* Logo Kabupaten Mimika (Kiri) */}
        <div className="w-[74px] flex-shrink-0 flex items-center justify-center">
          <img
            src={DISHUB_INSTITUTION.logoUrl}
            alt="Logo Kabupaten Mimika"
            className="w-[66px] h-auto object-contain"
          />
        </div>

        {/* Teks Kop Surat Resmi (Tengah) */}
        <div className="flex-1 text-center leading-tight">
          <div className="text-[13.5pt] font-normal uppercase tracking-[0.02em] leading-[1.15]">
            {DISHUB_INSTITUTION.pemerintah}
          </div>
          <div className="text-[20pt] font-extrabold uppercase tracking-[0.04em] leading-[1.1] mt-0.5">
            {DISHUB_INSTITUTION.dinas}
          </div>
          <div className="text-[9.5pt] font-normal leading-[1.3] mt-0.5">
            {DISHUB_INSTITUTION.alamat}
          </div>
          <div className="text-[9.5pt] font-normal leading-[1.3]">
            Telepon {DISHUB_INSTITUTION.telepon}, Pos-el{' '}
            <a
              href={`mailto:${DISHUB_INSTITUTION.email}`}
              style={{ color: '#1155cc', textDecoration: 'underline' }}
            >
              {DISHUB_INSTITUTION.email}
            </a>
          </div>
        </div>

        {/* Penyeimbang lebar logo agar teks tepat di tengah halaman */}
        <div className="w-[36px] flex-shrink-0" aria-hidden="true" />
      </div>

      {/* Garis Ganda Resmi Kop Surat (Tebal di atas, tipis di bawah) */}
      <div className="border-t-[2.5px] border-black" />
      <div className="mt-[2px] border-t border-black" />
    </div>
  );
};
