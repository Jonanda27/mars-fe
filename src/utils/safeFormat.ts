/**
 * Shared safe parsing, terbilang, and date formatting helpers for MARS frontend.
 */

export function safeJsonParse<T = Record<string, unknown>>(val: unknown, fallback: T): T {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val !== 'string') return val as T;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

export function terbilang(nilai: number): string {
  const angka = Math.round(Number(nilai) || 0);
  if (angka < 0) return `Minus ${terbilang(Math.abs(angka))}`;
  const bilne = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  if (angka < 12) return bilne[angka] || '';
  if (angka < 20) return `${terbilang(angka - 10)} Belas`.trim();
  if (angka < 100) return `${terbilang(Math.floor(angka / 10))} Puluh ${terbilang(angka % 10)}`.trim();
  if (angka < 200) return `Seratus ${terbilang(angka - 100)}`.trim();
  if (angka < 1000) return `${terbilang(Math.floor(angka / 100))} Ratus ${terbilang(angka % 100)}`.trim();
  if (angka < 2000) return `Seribu ${terbilang(angka - 1000)}`.trim();
  if (angka < 1000000) return `${terbilang(Math.floor(angka / 1000))} Ribu ${terbilang(angka % 1000)}`.trim();
  if (angka < 1000000000) return `${terbilang(Math.floor(angka / 1000000))} Juta ${terbilang(angka % 1000000)}`.trim();
  if (angka < 1000000000000) return `${terbilang(Math.floor(angka / 1000000000))} Miliar ${terbilang(angka % 1000000000)}`.trim();
  return '';
}

export function formatSafeDate(
  dateVal: string | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' },
  fallback = '-'
): string {
  if (!dateVal) return fallback;
  const parsed = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleDateString('id-ID', options);
}

export function isImageSignature(sig: string | null | undefined): sig is string {
  if (!sig) return false;
  return sig.startsWith('data:image') || sig.startsWith('http://') || sig.startsWith('https://') || sig.startsWith('/');
}
