import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Edit2,
  FileSpreadsheet,
  FolderOpen,
  MapPin,
  Plus,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import {
  PROJECT_STATUSES,
  type Client,
  type Project,
  type ProjectDetail,
  type ProjectStatus,
} from '../types/models';
import { formatDateId, formatRupiah, todayIso } from '../utils/format';
import { EmptyState, Modal, StatusBadge } from '../components/UiPrimitives';

interface ProjectsPageProps {
  onNavigate: (route: string, params?: Record<string, unknown>) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

const emptyForm = {
  code: '',
  name: '',
  client_id: 0,
  location: '',
  status: 'Draft' as ProjectStatus,
  start_date: todayIso(),
  notes: '',
};

export default function ProjectsPage({ onNavigate, onToast }: ProjectsPageProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [selectedDetail, setSelectedDetail] = useState<ProjectDetail | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    const [projs, cls] = await Promise.all([window.api.listProjects(), window.api.listClients()]);
    setProjects(projs);
    setClients(cls);
  };

  useEffect(() => {
    load();
  }, []);

  const openDetail = async (id: number) => {
    const detail = await window.api.getProjectDetail(id);
    setSelectedDetail(detail);
  };

  const openCreate = () => {
    if (clients.length === 0) {
      onToast('Silakan tambahkan data Klien terlebih dahulu di menu Klien.', 'error');
      return;
    }
    setEditingId(null);
    setForm({ ...emptyForm, client_id: clients[0].id, start_date: todayIso() });
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditingId(p.id);
    setForm({
      code: p.code,
      name: p.name,
      client_id: p.client_id,
      location: p.location,
      status: p.status,
      start_date: p.start_date || todayIso(),
      notes: p.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.client_id) {
      onToast('Nama pekerjaan dan klien wajib diisi.', 'error');
      return;
    }
    try {
      if (editingId) {
        await window.api.updateProject(editingId, form);
        onToast('Data pekerjaan berhasil diperbarui.');
        if (selectedDetail && selectedDetail.id === editingId) {
          await openDetail(editingId);
        }
      } else {
        await window.api.createProject(form);
        onToast('Pekerjaan baru berhasil ditambahkan.');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan pekerjaan.', 'error');
    }
  };

  const handleDelete = async (p: Project) => {
    if (
      !window.confirm(
        `Hapus pekerjaan "${p.name}"? Semua RAB yang terhubung dengan pekerjaan ini juga akan dihapus.`
      )
    )
      return;
    await window.api.deleteProject(p.id);
    onToast('Pekerjaan berhasil dihapus.');
    if (selectedDetail?.id === p.id) setSelectedDetail(null);
    await load();
  };

  // Project Detail View
  if (selectedDetail) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedDetail(null)}
              className="p-2 rounded-lg bg-white border border-slate-300 text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                  {selectedDetail.code}
                </span>
                <StatusBadge status={selectedDetail.status} />
              </div>
              <h1 className="text-xl font-bold text-slate-900 mt-1">{selectedDetail.name}</h1>
              <p className="text-xs text-slate-500">
                Klien: <strong>{selectedDetail.client_name}</strong>
                {selectedDetail.location ? ` • Lokasi: ${selectedDetail.location}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                onNavigate('rab-editor', { id: null, projectId: selectedDetail.id })
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Buat RAB untuk Pekerjaan Ini
            </button>
            <button
              onClick={() => openEdit(selectedDetail)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium"
            >
              <Edit2 className="w-4 h-4" />
              Edit
            </button>
          </div>
        </div>

        {/* Linked RABs */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
              <FileSpreadsheet className="w-4 h-4 text-brand-600" />
              Dokumen RAB ({selectedDetail.rabs.length})
            </div>
          </div>
          {selectedDetail.rabs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Belum ada RAB untuk pekerjaan ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {selectedDetail.rabs.map((rab) => (
                <div
                  key={rab.id}
                  onClick={() => onNavigate('rab-editor', { id: rab.id })}
                  className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{rab.rab_number}</span>
                      <StatusBadge status={rab.status} />
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">{rab.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Tanggal: {formatDateId(rab.issue_date)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">
                      {formatRupiah(rab.grand_total)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tertagih: {formatRupiah(rab.invoiced_total)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Linked Invoices */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
              <Receipt className="w-4 h-4 text-emerald-600" />
              Riwayat Invoice ({selectedDetail.invoices.length})
            </div>
          </div>
          {selectedDetail.invoices.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Belum ada Invoice diterbitkan untuk pekerjaan ini. Buka RAB lalu klik &ldquo;Konversi ke
              Invoice&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {selectedDetail.invoices.map((inv) => (
                <div
                  key={inv.id}
                  onClick={() => onNavigate('invoice-detail', { id: inv.id })}
                  className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {inv.invoice_number}
                      </span>
                      <StatusBadge status={inv.status} />
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {inv.billing_type} ({inv.billing_percentage}%)
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">{inv.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Terbit: {formatDateId(inv.issue_date)} • Jatuh Tempo:{' '}
                      {formatDateId(inv.due_date)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">
                      {formatRupiah(inv.grand_total)}
                    </div>
                    <div className="text-[11px] text-emerald-600">
                      Terbayar: {formatRupiah(inv.paid_amount)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const filtered = projects.filter((p) => {
    const matchStatus = statusFilter === 'Semua' || p.status === statusFilter;
    const q = search.toLowerCase();
    const matchQ =
      p.name.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      (p.client_name || '').toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div>
          <h1 className="text-[34px] leading-none font-normal tracking-[-0.025em] text-[#141517]">
            Daftar Pekerjaan
          </h1>
          <p className="text-xs text-[#6E7480] mt-2">
            Kelola setiap pekerjaan TECH SOLUTION beserta seluruh RAB dan termin Invoice-nya.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-[#232528] hover:bg-[#141517] text-white text-xs font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4 text-[#DDF730]" />
          Tambah Pekerjaan
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, nama pekerjaan, klien, lokasi..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="Semua">Semua Status</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-6 h-6" />}
          title="Belum ada pekerjaan"
          description="Buat pekerjaan baru untuk mengelompokkan RAB dan Invoice berdasarkan proyek klien."
          action={
            <button
              onClick={openCreate}
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
            >
              + Tambah Pekerjaan
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="px-4 py-3">Kode &amp; Pekerjaan</th>
                <th className="px-4 py-3">Klien</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Nilai RAB</th>
                <th className="px-4 py-3 text-right">Tertagih / Lunas</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3">
                    <button
                      onClick={() => openDetail(p.id)}
                      className="text-left group"
                    >
                      <div className="text-[11px] font-mono text-slate-400">{p.code}</div>
                      <div className="font-semibold text-slate-900 group-hover:text-brand-600">
                        {p.name}
                      </div>
                      {p.location && (
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" /> {p.location}
                        </div>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{p.client_name}</div>
                    {p.client_pic && (
                      <div className="text-xs text-slate-500">PIC: {p.client_pic}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="font-semibold text-slate-900">
                      {formatRupiah(p.total_rab_value)}
                    </div>
                    <div className="text-[11px] text-slate-400">{p.rab_count || 0} RAB</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="font-semibold text-emerald-700">
                      {formatRupiah(p.total_paid)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tagihan: {formatRupiah(p.total_invoiced)} ({p.invoice_count || 0} Inv)
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openDetail(p.id)}
                        title="Lihat Detail"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50"
                      >
                        <FolderOpen className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEdit(p)}
                        title="Edit"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        title="Hapus"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Pekerjaan' : 'Tambah Pekerjaan Baru'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kode Proyek (opsional, otomatis)
              </label>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="PRJ-202612-001"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Pekerjaan / Proyek *
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Instalasi CCTV 8 Titik & Jaringan LAN Kantor Cabang"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Klien *</label>
            <select
              required
              value={form.client_id}
              onChange={(e) => setForm({ ...form, client_id: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value={0} disabled>
                -- Pilih Klien --
              </option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lokasi Pekerjaan
              </label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Contoh: Gedung A Lt. 3, Jakarta"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Mulai
              </label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Catatan ruang lingkup pekerjaan..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg"
            >
              Simpan Pekerjaan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
