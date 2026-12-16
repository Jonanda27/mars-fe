"use client";

import React, { useEffect, useState, useCallback } from 'react';
import {
  Newspaper, Plus, Pencil, Trash2, Search, Loader2, X, Eye, EyeOff, Image as ImageIcon
} from 'lucide-react';
import { newsService, NewsRecord, NewsPayload } from '@/services/newsService';
import { useConfirmDialog } from '@/components/ConfirmModal';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import 'dayjs/locale/id';

dayjs.locale('id');

const CATEGORY_OPTIONS = [
  'Transformasi Digital',
  'Prestasi & Layanan',
  'Penerbangan Pedalaman',
  'Infrastruktur & MRO',
  'Tenant & Komersial',
  'Regulasi & Sinergi',
  'Pengumuman Resmi',
];

const INITIAL_FORM: NewsPayload = {
  title: '',
  category: 'Transformasi Digital',
  published_date: dayjs().format('DD MMMM YYYY'),
  summary: '',
  content: '',
  image_url: '/images/news/news-1.jpg',
  read_time: '3 min read',
  author: 'Tim Humas Dishub Mimika',
  is_published: true,
  news_image: null,
};

export default function AdminBeritaPage() {
  const { askConfirm, confirmDialog } = useConfirmDialog();
  const [newsList, setNewsList] = useState<NewsRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NewsRecord | null>(null);
  const [form, setForm] = useState<NewsPayload>(INITIAL_FORM);

  const fetchNews = useCallback(async () => {
    try {
      setLoading(true);
      const rows = await newsService.getAllNewsAdmin();
      setNewsList(rows);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal memuat daftar berita');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      ...INITIAL_FORM,
      published_date: dayjs().format('DD MMMM YYYY'),
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: NewsRecord) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      category: item.category,
      published_date: item.published_date,
      summary: item.summary,
      content: item.content,
      image_url: item.image_url,
      read_time: item.read_time,
      author: item.author,
      is_published: item.is_published,
      news_image: null,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editingItem) {
        await newsService.updateNews(editingItem.id, form);
        toast.success('Berita berhasil diperbarui');
      } else {
        await newsService.createNews(form);
        toast.success('Berita baru berhasil ditambahkan');
      }
      setIsModalOpen(false);
      await fetchNews();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menyimpan berita');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: NewsRecord) => {
    try {
      await newsService.updateNews(item.id, {
        title: item.title,
        category: item.category,
        published_date: item.published_date,
        summary: item.summary,
        content: item.content,
        image_url: item.image_url,
        read_time: item.read_time,
        author: item.author,
        is_published: !item.is_published,
      });
      toast.success(!item.is_published ? 'Berita dipublikasikan' : 'Berita disembunyikan (Draft)');
      await fetchNews();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal mengubah status publikasi');
    }
  };

  const handleDelete = async (item: NewsRecord) => {
    const confirmed = await askConfirm({
      title: 'Hapus Berita',
      message: `Apakah Anda yakin ingin menghapus berita "${item.title}"?`,
      confirmText: 'Ya, Hapus',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await newsService.deleteNews(item.id);
      toast.success('Berita berhasil dihapus');
      await fetchNews();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menghapus berita');
    }
  };

  const filteredNews = newsList.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.author.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-4 sm:p-6 bg-[#ecf0f5] min-h-full space-y-4 font-sans">
      {/* Header */}
      <div className="bg-white border-t-[3px] border-[#3c8dbc] shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sky-50 text-[#3c8dbc] flex items-center justify-center shrink-0">
            <Newspaper className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800">Manajemen Berita &amp; Informasi Resmi</h1>
            <p className="text-xs text-slate-500">
              Kelola artikel &amp; pengumuman yang tampil pada bagian News &amp; Promotion di halaman utama MARS.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="px-3.5 py-2 bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tambah Berita
        </button>
      </div>

      {/* Filter & Tabel */}
      <div className="bg-white shadow-sm border border-slate-200">
        <div className="p-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari judul, kategori, atau penulis..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 bg-white focus:outline-none focus:border-[#3c8dbc]"
            />
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Total: <strong className="text-slate-800">{filteredNews.length}</strong> berita
          </span>
        </div>

        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-[#3c8dbc] mb-2" />
            <span className="text-xs font-semibold">Memuat data berita...</span>
          </div>
        ) : filteredNews.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-xs">
            Belum ada berita yang sesuai pencarian.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                  <th className="p-3 w-16">Gambar</th>
                  <th className="p-3">Judul &amp; Ringkasan</th>
                  <th className="p-3 w-36">Kategori</th>
                  <th className="p-3 w-32">Tanggal</th>
                  <th className="p-3 w-28">Status</th>
                  <th className="p-3 w-36 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredNews.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                    <td className="p-3">
                      <img
                        src={item.image_url || '/images/news/news-1.jpg'}
                        alt={item.title}
                        className="w-14 h-10 object-cover border border-slate-200 bg-slate-100"
                      />
                    </td>
                    <td className="p-3">
                      <p className="font-bold text-slate-800 line-clamp-1">{item.title}</p>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{item.summary}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {item.author} &bull; {item.read_time}
                      </p>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 bg-sky-50 text-[#3c8dbc] border border-sky-200 text-[10px] font-bold">
                        {item.category}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600">{item.published_date}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(item)}
                        className={`px-2 py-0.5 text-[10px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
                          item.is_published
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-300'
                        }`}
                      >
                        {item.is_published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {item.is_published ? 'Publik' : 'Draft'}
                      </button>
                    </td>
                    <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Berita */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl shadow-xl border-t-[3px] border-[#3c8dbc] max-h-[92vh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                {editingItem ? 'Edit Berita & Informasi' : 'Tambah Berita Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Judul Berita *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 focus:outline-none focus:border-[#3c8dbc]"
                  placeholder="Contoh: Implementasi Penuh e-SKRD & Setoran Bank Papua..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategori *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 bg-white focus:outline-none focus:border-[#3c8dbc]"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tanggal Terbit *</label>
                  <input
                    type="text"
                    required
                    value={form.published_date}
                    onChange={(e) => setForm((p) => ({ ...p, published_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 focus:outline-none focus:border-[#3c8dbc]"
                    placeholder="30 September 2026"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estimasi Baca</label>
                  <input
                    type="text"
                    value={form.read_time}
                    onChange={(e) => setForm((p) => ({ ...p, read_time: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 focus:outline-none focus:border-[#3c8dbc]"
                    placeholder="3 min read"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Penulis / Sumber</label>
                  <input
                    type="text"
                    value={form.author}
                    onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 focus:outline-none focus:border-[#3c8dbc]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">URL / Path Gambar</label>
                  <input
                    type="text"
                    value={form.image_url}
                    onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 focus:outline-none focus:border-[#3c8dbc]"
                    placeholder="/images/news/news-1.jpg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#3c8dbc]" />
                  Upload Gambar Baru (Opsional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setForm((p) => ({ ...p, news_image: e.target.files?.[0] || null }))}
                  className="w-full text-xs text-slate-600 border border-slate-300 p-1.5 bg-slate-50"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ringkasan Singkat *</label>
                <textarea
                  rows={2}
                  required
                  value={form.summary}
                  onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Isi Lengkap Berita *</label>
                <textarea
                  rows={4}
                  required
                  value={form.content}
                  onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>

              <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.is_published)}
                  onChange={(e) => setForm((p) => ({ ...p, is_published: e.target.checked }))}
                />
                Publikasikan ke halaman utama (Landing Page)
              </label>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-[#3c8dbc] hover:bg-[#367fa9] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingItem ? 'Simpan Perubahan' : 'Terbitkan Berita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {confirmDialog}
    </div>
  );
}
