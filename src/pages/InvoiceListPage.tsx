import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { INVOICE_STATUSES, type InvoiceDocument } from '../types/models';
import { formatDateId, formatRupiah } from '../utils/format';
import { EmptyState, StatusBadge } from '../components/UiPrimitives';

interface InvoiceListPageProps {
  onNavigate: (route: string, params?: Record<string, unknown>) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function InvoiceListPage({ onNavigate, onToast }: InvoiceListPageProps) {
  const [invoices, setInvoices] = useState<InvoiceDocument[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');

  const load = async () => {
    const data = await window.api.listInvoices();
    setInvoices(data);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = invoices.filter((inv) => {
    const matchStatus = statusFilter === 'Semua' || inv.status === statusFilter;
    const q = search.toLowerCase();
    const matchQ =
      inv.invoice_number.toLowerCase().includes(q) ||
      inv.title.toLowerCase().includes(q) ||
      (inv.client_name || '').toLowerCase().includes(q) ||
      (inv.rab_number || '').toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const handleDelete = async (inv: InvoiceDocument) => {
    if (!window.confirm(`Hapus Invoice "${inv.invoice_number}"?`)) return;
    await window.api.deleteInvoice(inv.id);
    onToast('Invoice berhasil dihapus.');
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Daftar Invoice</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola tagihan penuh, DP, termin, pelunasan, dan catat pembayaran klien TECH SOLUTION.
          </p>
        </div>
        <button
          onClick={() => onNavigate('invoice-detail', { id: null })}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Buat Invoice Baru
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor invoice, judul, klien, nomor RAB..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="Semua">Semua Status</option>
          {INVOICE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Receipt className="w-6 h-6" />}
          title="Belum ada Invoice"
          description="Terbitkan Invoice langsung dari dokumen RAB (termasuk DP/Termin) atau buat Invoice baru secara mandiri."
          action={
            <button
              onClick={() => onNavigate('invoice-detail', { id: null })}
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
            >
              + Buat Invoice Mandiri
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="px-4 py-3">No. Invoice &amp; Judul</th>
                <th className="px-4 py-3">Klien / Ref. RAB</th>
                <th className="px-4 py-3">Jatuh Tempo</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total / Sisa</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3">
                    <button
                      onClick={() => onNavigate('invoice-detail', { id: inv.id })}
                      className="text-left group"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-brand-700 group-hover:underline">
                          {inv.invoice_number}
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {inv.billing_type}
                        </span>
                      </div>
                      <div className="font-semibold text-slate-900 mt-0.5">{inv.title}</div>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{inv.client_name}</div>
                    {inv.rab_number && (
                      <div className="text-xs font-mono text-slate-400">Ref: {inv.rab_number}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{formatDateId(inv.due_date)}</div>
                    <div className="text-slate-400">Terbit: {formatDateId(inv.issue_date)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="font-bold text-slate-900">{formatRupiah(inv.grand_total)}</div>
                    {inv.remaining_amount > 0 ? (
                      <div className="text-[11px] text-amber-700 font-medium">
                        Sisa: {formatRupiah(inv.remaining_amount)}
                      </div>
                    ) : (
                      <div className="text-[11px] text-emerald-600 font-medium">Lunas</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => onNavigate('invoice-detail', { id: inv.id })}
                        title="Buka / Catat Pembayaran"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(inv)}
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
    </div>
  );
}
