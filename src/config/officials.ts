/**
 * Official Dinas Perhubungan Kabupaten Mimika signatories (POIN 6).
 * Centralized fallback when API /auth/officials profile fields are not yet populated.
 */
export const OFFICIAL_DISHUB_SIGNATORIES = {
  kepalaDinas: {
    nama: 'ALFASIAH, S.STP.,M.Si.',
    jabatan: 'Kepala Dinas Perhubungan Kabupaten Mimika',
    pangkat: 'Pembina Tk.I (IV/b)',
    nip: '19770818 199511 2 001',
  },
  sekretaris: {
    nama: 'DJOKO IRAWAN, E.E., M.M',
    jabatan: 'Sekretaris Dinas Perhubungan Kabupaten Mimika',
    pangkat: 'Pembina Tk. I (III/d)',
    nip: '19780720 200212 1 001',
  },
  kepalaBidang: {
    nama: 'Y. JEFRI PAWARA, S.T., M.Si',
    jabatan: 'Kepala Bidang Dinas Perhubungan Kabupaten Mimika',
    pangkat: 'Pembina (IV/a)',
    nip: '19771006 200904 1 003',
  },
  kepalaSeksi: {
    nama: 'YASRIANI, S.E',
    jabatan: 'Kepala Seksi / PIC Hanggar',
    pangkat: 'Penata Tk. I (III/d)',
    nip: '19761231 200605 2 001',
  },
} as const;
