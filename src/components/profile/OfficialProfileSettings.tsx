"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { authService } from '@/services/authService';
import { invalidateOfficialsCache } from '@/hooks/useOfficials';
import toast from 'react-hot-toast';
import {
  UserCheck,
  Save,
  Upload,
  Eraser,
  PenTool,
  Trash2,
  ShieldCheck,
  FileSignature,
  Loader2
} from 'lucide-react';
import ChangePasswordCard from './ChangePasswordCard';

interface OfficialProfileSettingsProps {
  readonly roleTitle: string;
  readonly roleDescription: string;
  readonly affectedDocuments: string[];
  readonly defaultJabatan: string;
}

export default function OfficialProfileSettings({
  roleTitle,
  roleDescription,
  affectedDocuments,
  defaultJabatan
}: OfficialProfileSettingsProps) {
  const { user, setUser } = useAuthStore();

  const [namaLengkap, setNamaLengkap] = useState(user?.nama_lengkap || '');
  const [nip, setNip] = useState(user?.nip || '');
  const [jabatan, setJabatan] = useState(user?.jabatan || defaultJabatan);
  const [pangkat, setPangkat] = useState(user?.pangkat || '');
  const [signatureUrl, setSignatureUrl] = useState<string | null>(user?.signature_url || null);
  const [isSaving, setIsSaving] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    if (user) {
      setNamaLengkap(user.nama_lengkap || '');
      setNip(user.nip || '');
      setJabatan(user.jabatan || defaultJabatan);
      setPangkat(user.pangkat || '');
      setSignatureUrl(user.signature_url || null);
    }
  }, [user, defaultJabatan]);

  const getPointerPos = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ('touches' in e && e.touches.length > 0) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY
      };
    }
    const mouseEvent = e as React.MouseEvent<HTMLCanvasElement>;
    return {
      x: (mouseEvent.clientX - rect.left) * scaleX,
      y: (mouseEvent.clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { x, y } = getPointerPos(e);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawn(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getPointerPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas && hasDrawn) {
      setSignatureUrl(canvas.toDataURL('image/png'));
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Format file harus PNG, JPG, atau WebP.');
      return;
    }
    if (file.size > 500 * 1024) {
      toast.error('Ukuran gambar tanda tangan maksimal 500 KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSignatureUrl(reader.result);
        clearCanvas();
        toast.success('Gambar tanda tangan berhasil dimuat.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLengkap.trim()) {
      toast.error('Nama lengkap dan gelar wajib diisi.');
      return;
    }

    setIsSaving(true);
    try {
      const updatedUser = await authService.updateProfile({
        nama_lengkap: namaLengkap.trim(),
        nip: nip.trim() || null,
        jabatan: jabatan.trim() || null,
        pangkat: pangkat.trim() || null,
        signature_url: signatureUrl
      });
      setUser(updatedUser);
      invalidateOfficialsCache();
      toast.success('Pengaturan profil pejabat berhasil disimpan.');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(axiosErr.response?.data?.message || axiosErr.message || 'Gagal menyimpan pengaturan profil.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="bg-white border-t-[3px] border-[#3c8dbc] shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 bg-[#3c8dbc]/10 text-[#3c8dbc] flex items-center justify-center shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-800">
              Pengaturan Akun &amp; Profil Penandatangan ({roleTitle})
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{roleDescription}</p>
          </div>
        </div>
        <div className="text-xs bg-slate-50 border border-slate-200 px-3 py-2 shrink-0">
          <span className="text-slate-400 block">Username Login</span>
          <span className="font-mono font-bold text-slate-700">{user?.username || '-'}</span>
        </div>
      </div>

      {/* Info Dokumen Terhubung */}
      <div className="bg-sky-50 border border-sky-200 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
        <div className="text-xs text-sky-900">
          <p className="font-bold mb-1">Dokumen Resmi yang Otomatis Menggunakan Profil Ini:</p>
          <div className="flex flex-wrap gap-1.5">
            {affectedDocuments.map((docName) => (
              <span
                key={docName}
                className="bg-white border border-sky-200 text-sky-800 px-2 py-0.5 font-semibold"
              >
                {docName}
              </span>
            ))}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form Identitas Pejabat */}
        <div className="lg:col-span-7 bg-white border border-slate-200 shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2.5">
            Identitas Resmi Pejabat
          </h2>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nama Lengkap &amp; Gelar <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={namaLengkap}
              onChange={(e) => setNamaLengkap(e.target.value)}
              placeholder="Contoh: Alfasiah, S.STP., M.Si."
              className="w-full border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#3c8dbc]"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">NIP</label>
              <input
                type="text"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="Contoh: 19780101 200501 2 001"
                className="w-full border border-slate-300 px-3 py-2 text-sm font-mono text-slate-800 focus:outline-none focus:border-[#3c8dbc]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pangkat / Golongan</label>
              <input
                type="text"
                value={pangkat}
                onChange={(e) => setPangkat(e.target.value)}
                placeholder="Contoh: Pembina Utama Muda (IV/c)"
                className="w-full border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#3c8dbc]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Jabatan Resmi pada Surat</label>
            <input
              type="text"
              value={jabatan}
              onChange={(e) => setJabatan(e.target.value)}
              placeholder={defaultJabatan}
              className="w-full border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#3c8dbc]"
            />
          </div>

          {/* Preview Blok TTD */}
          <div className="pt-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Pratinjau Tampilan di Dokumen
            </p>
            <div className="border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
              <p className="text-xs font-bold text-slate-800">{jabatan || defaultJabatan}</p>
              <div className="h-20 flex items-center justify-center my-2">
                {signatureUrl ? (
                  <img
                    src={signatureUrl}
                    alt="Pratinjau TTD"
                    className="max-h-20 object-contain mix-blend-multiply"
                  />
                ) : (
                  <span className="text-[11px] italic text-slate-400">
                    (Belum ada tanda tangan digital)
                  </span>
                )}
              </div>
              <p className="text-xs font-bold underline text-slate-900">
                {namaLengkap || '(Nama Pejabat Belum Diisi)'}
              </p>
              {pangkat && <p className="text-[11px] text-slate-600">{pangkat}</p>}
              <p className="text-[11px] text-slate-700">
                NIP. {nip || '................................'}
              </p>
            </div>
          </div>
        </div>

        {/* Panel Tanda Tangan Digital */}
        <div className="lg:col-span-5 bg-white border border-slate-200 shadow-sm p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <FileSignature className="w-4 h-4 text-[#3c8dbc]" />
                Tanda Tangan Digital (Opsional)
              </h2>
              {signatureUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setSignatureUrl(null);
                    clearCanvas();
                  }}
                  className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus TTD
                </button>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                  <PenTool className="w-3.5 h-3.5" /> Gambar Langsung di Sini
                </span>
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="text-[11px] text-slate-500 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
                >
                  <Eraser className="w-3 h-3" /> Bersihkan Kanvas
                </button>
              </div>
              <canvas
                ref={canvasRef}
                width={380}
                height={150}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className="w-full h-[150px] border border-slate-300 bg-white cursor-crosshair touch-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Gunakan mouse atau layar sentuh untuk menggambar tanda tangan.
              </p>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Atau Unggah Gambar TTD (PNG Transparan disarankan, maks. 500 KB)
              </label>
              <label className="flex items-center justify-center gap-2 border border-dashed border-slate-300 hover:border-[#3c8dbc] bg-slate-50 hover:bg-sky-50/40 px-3 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-[#3c8dbc]" />
                <span>Pilih File Gambar Tanda Tangan</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full bg-[#3c8dbc] hover:bg-[#357ca5] disabled:opacity-60 text-white font-bold text-sm py-2.5 px-4 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isSaving ? 'Menyimpan...' : 'Simpan Pengaturan Akun'}</span>
          </button>
        </div>
      </form>

      <ChangePasswordCard />
    </div>
  );
}
