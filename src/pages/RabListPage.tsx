import React, { useEffect, useState } from 'react';
import {
  Copy,
  Edit2,
  FileSpreadsheet,
  Plus,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import { RAB_STATUSES, type RabDetail, type RabDocument } from '../types/models';
import { formatDateId, formatRupiah } from '../utils/format';
import { EmptyState, StatusBadge } from '../components/UiPrimitives';
import ConvertToInvoiceModal from '../components/ConvertToInvoiceModal';

interface RabListPageProps {
  onNavigate: (route: string, params?: Record<string, unknown>) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function RabListPage({ onNavigate, onToast }: RabListPageProps) {
  const [rabs, setRabs] = useState<RabDocument[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [convertRab, setConvertRab] = useState<RabDetail | null>(null);

  const load = async () => {
    const data = await window.api.listRabs();
    setRabs(data);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = rabs.filter((r) => {
    const matchStatus = statusFilter === 'Semua' || r.status === statusFilter;
    const q = search.toLowerCase();
    const matchQ =
      r.rab_number.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q) ||
      (r.client_name || '').toLowerCase().includes(q) ||
      (r.project_name || '').toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const handleDuplicate = async (rab: RabDocument) => {
    try {
      const copy = await window.api.duplicateRab(rab.id);
      onToast(`RAB berhasil diduplikasi menjadi ${copy.rab_number}`);
      await load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menduplikasi RAB.', 'error');
    }
  };

  const handleDelete = async (rab: RabDocument) => {
    if (!window.confirm(`Hapus dokumen RAB "${rab.rab_number}"?`)) return;
    await window.api.deleteRab(rab.id);
    onToast('RAB berhasil dihapus.');
    await load();
  };

  const openConvertModal = async (id: number) => {
    const detail = await window.api.getRabDetail(id);
    if (detail) setConvertRab(detail);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Daftar RAB (Rencana Anggaran Biaya)</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Buat penawaran harga terstruktur per kategori dan konversi langsung menjadi Invoice.
          </p>
        </div>
        <button
          onClick={() => onNavigate('rab-editor', { id: null })}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Buat RAB Baru
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor RAB, judul, klien, pekerjaan..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="Semua">Semua Status</option>
          {RAB_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="w-6 h-6" />}
          title="Belum ada dokumen RAB"
          description="Klik tombol Buat RAB Baru untuk menyusun rincian biaya barang dan jasa pekerjaan."
          action={
            <button
              onClick={() => onNavigate('rab-editor', { id: null })}
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
            >
              + Buat RAB Pertama
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="px-4 py-3">No. RAB &amp; Judul</th>
                <th className="px-4 py-3">Klien / Pekerjaan</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total RAB</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((rab) => (
                <tr key={rab.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3">
                    <button
                      onClick={() => onNavigate('rab-editor', { id: rab.id })}
                      className="text-left group"
                    >
                      <div className="font-mono text-xs font-semibold text-brand-700 group-hover:underline">
                        {rab.rab_number}
                      </div>
                      <div className="font-semibold text-slate-900 mt-0.5">{rab.title}</div>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{rab.client_name}</div>
                    <div className="text-xs text-slate-500">{rab.project_name}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{formatDateId(rab.issue_date)}</div>
                    <div className="text-slate-400">s/d {formatDateId(rab.valid_until)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={rab.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="font-bold text-slate-900">{formatRupiah(rab.grand_total)}</div>
                    {(rab.invoice_count || 0) > 0 && (
                      <div className="text-[11px] text-emerald-600 font-medium">
                        Tertagih: {formatRupiah(rab.invoiced_total)} ({rab.invoice_count} Inv)
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openConvertModal(rab.id)}
                        title="Konversi ke Invoice"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        Invoice
                      </button>
                      <button
                        onClick={() => onNavigate('rab-editor', { id: rab.id })}
                        title="Edit RAB"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDuplicate(rab)}
                        title="Duplikasi (Buat Revisi)"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(rab)}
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

      <ConvertToInvoiceModal
        open={Boolean(convertRab)}
        rab={convertRab}
        onClose={() => setConvertRab(null)}
        onConverted={(inv) => {
          setConvertRab(null);
          onNavigate('invoice-detail', { id: inv.id });
        }}
        onToast={onToast}
      />
    </div>
  );
}
