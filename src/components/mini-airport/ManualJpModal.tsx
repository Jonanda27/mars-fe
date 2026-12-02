"use client";

import React, { useState } from 'react';
import {
  X,
  FileText,
  Upload,
  Download,
  Loader2,
  Plane,
  Users,
  Camera,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { miniAirportLogService } from '@/services/miniAirportLogService';
import { useAuthStore } from '@/store/useAuthStore';

interface ManualJpModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSuccess: () => void;
}

const CSV_HEADERS = [
  'jp_type',
  'jp3_number',
  'jp4_number',
  'airport_name',
  'operator_name',
  'registration_number',
  'aircraft_type',
  'mtow_kg',
  'flight_number',
  'flight_type',
  'origin',
  'destination',
  'entry_time',
  'exit_time',
  'parking_location',
  'is_overnight',
  'overnight_nights',
  'passengers_count',
  'manual_total_amount',
  'remarks',
];

const parseCsvRows = (text: string) => {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(',').map((c) => c.trim());
    const row: Record<string, any> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? '';
    });
    return row;
  });
};

export function ManualJpModal({ isOpen, onClose, onSuccess }: ManualJpModalProps) {
  const { user } = useAuthStore();
  const [tab, setTab] = useState<'SINGLE' | 'BULK'>('SINGLE');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    jp_type: 'JP3 & JP4',
    jp3_number: '',
    jp4_number: '',
    airport_name: user?.airport_name || 'Lapangan Terbang Perintis',
    operator_name: '',
    registration_number: '',
    aircraft_type: 'DHC-6 Twin Otter',
    mtow_kg: '',
    flight_number: '',
    flight_type: 'Non-Niaga / Perintis',
    origin: '',
    destination: '',
    entry_time: '',
    exit_time: '',
    parking_location: 'STAND 01',
    is_overnight: false,
    overnight_nights: '1',
    passengers_count: '0',
    manual_total_amount: '',
    remarks: '',
  });
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [bulkRows, setBulkRows] = useState<Record<string, any>[]>([]);
  const [bulkFileName, setBulkFileName] = useState('');

  if (!isOpen) return null;

  const updateField = (key: keyof typeof form, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleDownloadCsvTemplate = () => {
    const sampleRow = [
      'JP3 & JP4',
      'JP3-2026-001',
      'JP4-2026-001',
      form.airport_name,
      'PT Asian One Air',
      'PK-LTV',
      'Cessna Caravan C208',
      '3969',
      'AOA-102',
      'Non-Niaga / Perintis',
      'TIM',
      'ILA',
      '2026-12-01T08:30',
      '2026-12-01T10:15',
      'STAND 01',
      'false',
      '0',
      '8',
      '',
      'Catatan manual lapangan',
    ];
    const csv = `${CSV_HEADERS.join(',')}\n${sampleRow.join(',')}\n`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Template_Manual_JP3_JP4.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.registration_number.trim() || !form.entry_time) {
      toast.error('Registrasi pesawat dan Waktu Pendaratan (ATA) wajib diisi.');
      return;
    }

    try {
      setSubmitting(true);
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (user?.mini_airport_id) fd.append('airport_id', String(user.mini_airport_id));
      if (evidenceFile) fd.append('evidence_photo', evidenceFile);

      await miniAirportLogService.createManualJpLog(fd);
      toast.success('Laporan manual JP3/JP4 berhasil disimpan ke sistem.');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Gagal menyimpan laporan JP3/JP4');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkSubmit = async () => {
    if (bulkRows.length === 0) {
      toast.error('Silakan unggah file CSV yang berisi minimal 1 baris data.');
      return;
    }
    try {
      setSubmitting(true);
      await miniAirportLogService.bulkImportManualJpLogs(bulkRows);
      toast.success(`${bulkRows.length} data laporan manual JP3/JP4 berhasil diimport.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Gagal mengimport data CSV JP3/JP4');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans">
      <div className="bg-white shadow-2xl max-w-3xl w-full border border-slate-300 overflow-hidden">
        <div className="bg-[#3c8dbc] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            <div>
              <h3 className="font-bold text-sm sm:text-base">
                Input &amp; Import Laporan Manual JP3 &amp; JP4 (SOP Kebandarudaraan)
              </h3>
              <p className="text-[11px] text-white/90">
                Pencatatan Jasa Pendaratan, Penempatan, Penyimpanan (JP3) &amp; PJP2U Penumpang (JP4)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-5 pt-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('SINGLE')}
            className={`px-4 py-2 text-xs font-bold border-b-2 cursor-pointer ${
              tab === 'SINGLE' ? 'border-[#3c8dbc] text-[#3c8dbc] bg-white' : 'border-transparent text-slate-600'
            }`}
          >
            Input Formulir Satuan (JP3 &amp; JP4)
          </button>
          <button
            type="button"
            onClick={() => setTab('BULK')}
            className={`px-4 py-2 text-xs font-bold border-b-2 cursor-pointer ${
              tab === 'BULK' ? 'border-[#3c8dbc] text-[#3c8dbc] bg-white' : 'border-transparent text-slate-600'
            }`}
          >
            Import Massal (CSV / Excel)
          </button>
        </div>

        <div className="p-5 max-h-[78vh] overflow-y-auto text-xs">
          {tab === 'SINGLE' ? (
            <form onSubmit={handleSingleSubmit} className="space-y-4">
              {/* 1. Identitas Formulir JP3 / JP4 */}
              <div className="bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3c8dbc]">
                  1. Identitas Formulir &amp; Bandara
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jenis Laporan</label>
                    <select
                      value={form.jp_type}
                      onChange={(e) => updateField('jp_type', e.target.value)}
                      className="w-full border border-slate-300 px-2.5 py-1.5 bg-white"
                    >
                      <option value="JP3 & JP4">JP3 &amp; JP4 (Lengkap)</option>
                      <option value="JP3">JP3 (Pesawat Saja)</option>
                      <option value="JP4">JP4 (Penumpang Saja)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">No. Seri JP3</label>
                    <input
                      type="text"
                      value={form.jp3_number}
                      onChange={(e) => updateField('jp3_number', e.target.value)}
                      placeholder="Cth: JP3-2026-001"
                      className="w-full border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">No. Seri JP4</label>
                    <input
                      type="text"
                      value={form.jp4_number}
                      onChange={(e) => updateField('jp4_number', e.target.value)}
                      placeholder="Cth: JP4-2026-001"
                      className="w-full border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Lapangan Terbang</label>
                    <input
                      type="text"
                      value={form.airport_name}
                      onChange={(e) => updateField('airport_name', e.target.value)}
                      className="w-full border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Data Pesawat & Penerbangan (JP3) */}
              <div className="bg-white border border-slate-200 p-3.5 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3c8dbc] flex items-center gap-1.5">
                  <Plane className="w-3.5 h-3.5" /> 2. Data Pesawat &amp; Pergerakan (JP3)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Maskapai / Operator <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.operator_name}
                      onChange={(e) => updateField('operator_name', e.target.value)}
                      placeholder="Cth: PT Asian One Air"
                      className="w-full border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      No. Registrasi (Tail) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.registration_number}
                      onChange={(e) => updateField('registration_number', e.target.value.toUpperCase())}
                      placeholder="PK-..."
                      className="w-full border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tipe Pesawat</label>
                    <input
                      type="text"
                      value={form.aircraft_type}
                      onChange={(e) => updateField('aircraft_type', e.target.value)}
                      placeholder="DHC-6 / C208 / AS350"
                      className="w-full border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">MTOW (Kg)</label>
                    <input
                      type="number"
                      value={form.mtow_kg}
                      onChange={(e) => updateField('mtow_kg', e.target.value)}
                      placeholder="5670"
                      className="w-full border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">No. Penerbangan</label>
                    <input
                      type="text"
                      value={form.flight_number}
                      onChange={(e) => updateField('flight_number', e.target.value.toUpperCase())}
                      placeholder="Cth: AOA-102"
                      className="w-full border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jenis Penerbangan</label>
                    <select
                      value={form.flight_type}
                      onChange={(e) => updateField('flight_type', e.target.value)}
                      className="w-full border border-slate-300 px-2.5 py-1.5 bg-white"
                    >
                      <option value="Non-Niaga / Perintis">Non-Niaga / Perintis</option>
                      <option value="Niaga Berjadwal">Niaga Berjadwal</option>
                      <option value="Niaga Tidak Berjadwal / Charter">Niaga Tidak Berjadwal / Charter</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Asal (Origin)</label>
                    <input
                      type="text"
                      value={form.origin}
                      onChange={(e) => updateField('origin', e.target.value.toUpperCase())}
                      placeholder="TIM"
                      className="w-full border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tujuan (Destination)</label>
                    <input
                      type="text"
                      value={form.destination}
                      onChange={(e) => updateField('destination', e.target.value.toUpperCase())}
                      placeholder="ILA"
                      className="w-full border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Lokasi Parkir / Stand</label>
                    <input
                      type="text"
                      value={form.parking_location}
                      onChange={(e) => updateField('parking_location', e.target.value)}
                      className="w-full border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Waktu Mendarat (ATA) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={form.entry_time}
                      onChange={(e) => updateField('entry_time', e.target.value)}
                      className="w-full border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Waktu Lepas Landas (ATD)</label>
                    <input
                      type="datetime-local"
                      value={form.exit_time}
                      onChange={(e) => updateField('exit_time', e.target.value)}
                      className="w-full border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div className="flex items-end gap-2 pb-1">
                    <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.is_overnight}
                        onChange={(e) => updateField('is_overnight', e.target.checked)}
                      />
                      Menginap (RON)
                    </label>
                    {form.is_overnight && (
                      <input
                        type="number"
                        min={1}
                        value={form.overnight_nights}
                        onChange={(e) => updateField('overnight_nights', e.target.value)}
                        className="w-16 border border-slate-300 px-2 py-1 text-center"
                        title="Jumlah Malam"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Data Penumpang (JP4) & Nominal / Bukti */}
              <div className="bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3c8dbc] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> 3. Data Penumpang (JP4 / PJP2U) &amp; Bukti Fisik
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jumlah Penumpang (Pax)</label>
                    <input
                      type="number"
                      min={0}
                      value={form.passengers_count}
                      onChange={(e) => updateField('passengers_count', e.target.value)}
                      className="w-full border border-slate-300 px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nominal Aktual Buku JP3/JP4 (Opsional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.manual_total_amount}
                      onChange={(e) => updateField('manual_total_amount', e.target.value)}
                      placeholder="Kosong = Hitung Otomatis"
                      className="w-full border border-slate-300 px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Foto/Scan Lembar JP3/JP4 (Opsional)
                    </label>
                    <label className="flex items-center justify-center gap-1.5 border border-dashed border-slate-300 bg-white px-2.5 py-1.5 cursor-pointer hover:border-[#3c8dbc]">
                      <Camera className="w-3.5 h-3.5 text-[#3c8dbc]" />
                      <span className="truncate max-w-[160px] text-[11px]">
                        {evidenceFile ? evidenceFile.name : 'Ambil Foto / Pilih File'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Catatan Lapangan</label>
                  <input
                    type="text"
                    value={form.remarks}
                    onChange={(e) => updateField('remarks', e.target.value)}
                    placeholder="Keterangan tambahan dari buku log manual..."
                    className="w-full border border-slate-300 px-2.5 py-1.5 bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Simpan Laporan JP3/JP4
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-800">1. Unduh Template CSV Standar SOP JP3 &amp; JP4</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Isi data penerbangan manual dari buku log bandara/airstrip sesuai kolom template, lalu unggah di bawah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadCsvTemplate}
                  className="px-3.5 py-2 bg-white border border-[#3c8dbc] text-[#3c8dbc] hover:bg-blue-100/50 font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-4 h-4" /> Unduh Template CSV
                </button>
              </div>

              <label className="block border-2 border-dashed border-slate-300 hover:border-[#3c8dbc] bg-slate-50 p-6 text-center cursor-pointer">
                <Upload className="w-8 h-8 text-[#3c8dbc] mx-auto mb-2" />
                <p className="font-bold text-slate-700">
                  {bulkFileName ? `File dipilih: ${bulkFileName}` : '2. Pilih File CSV Laporan Manual JP3 & JP4'}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Format: .csv (dipisahkan koma)</p>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const text = await file.text();
                    const parsed = parseCsvRows(text);
                    setBulkRows(parsed);
                    setBulkFileName(file.name);
                  }}
                />
              </label>

              {bulkRows.length > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2 text-emerald-900 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{bulkRows.length} baris data JP3/JP4 siap diimport ke sistem MARS.</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={submitting || bulkRows.length === 0}
                  onClick={handleBulkSubmit}
                  className="px-5 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Import {bulkRows.length > 0 ? `(${bulkRows.length} Data)` : ''}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
