import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Receipt,
  Wallet,
} from 'lucide-react';
import type { DashboardStats } from '../types/models';
import { formatDateId, formatRupiah } from '../utils/format';
import { StatusBadge } from '../components/UiPrimitives';

interface DashboardPageProps {
  onNavigate: (route: string, params?: Record<string, unknown>) => void;
}

export default function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await window.api.getDashboardStats();
      setStats(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading || !stats) {
    return (
      <div className="p-8 text-sm text-slate-500">Memuat ringkasan TECH SOLUTION...</div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ringkasan pekerjaan, penawaran RAB, dan status penagihan Invoice TECH SOLUTION.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('rab-editor', { id: null })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Buat RAB Baru
          </button>
          <button
            onClick={() => onNavigate('invoice-detail', { id: null })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium shadow-sm transition-colors"
          >
            <Receipt className="w-4 h-4" />
            Buat Invoice Mandiri
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pekerjaan Aktif
            </span>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">{stats.active_projects}</div>
          <p className="text-xs text-slate-500 mt-1">{stats.total_clients} klien terdaftar</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              RAB Disetujui
            </span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {formatRupiah(stats.approved_rab_total)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {stats.approved_rab_count} dokumen RAB disetujui
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Pembayaran Masuk
            </span>
            <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-emerald-700">
            {formatRupiah(stats.total_paid)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Dari total tagihan {formatRupiah(stats.total_invoiced)}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sisa Piutang (Belum Lunas)
            </span>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-amber-700">
            {formatRupiah(stats.total_receivables)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {stats.overdue_invoices.length} invoice menunggu pelunasan
          </p>
        </div>
      </div>

      {/* Overdue / Pending Invoices Alert */}
      {stats.overdue_invoices.length > 0 && (
        <div className="bg-white rounded-xl border border-amber-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-amber-50/70 border-b border-amber-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              Tagihan Menunggu Pembayaran / Jatuh Tempo
            </div>
            <button
              onClick={() => onNavigate('invoices')}
              className="text-xs font-medium text-amber-800 hover:underline inline-flex items-center gap-1"
            >
              Lihat Semua Invoice <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {stats.overdue_invoices.map((inv) => (
              <div
                key={inv.id}
                onClick={() => onNavigate('invoice-detail', { id: inv.id })}
                className="px-5 py-3 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {inv.invoice_number}
                    </span>
                    <StatusBadge status={inv.status} />
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {inv.billing_type}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {inv.client_name} • {inv.title} • Jatuh tempo: {formatDateId(inv.due_date)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-slate-900">
                    {formatRupiah(inv.remaining_amount)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    dari {formatRupiah(inv.grand_total)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent RAB & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">RAB Terbaru</h2>
            <button
              onClick={() => onNavigate('rabs')}
              className="text-xs font-medium text-brand-600 hover:underline inline-flex items-center gap-1"
            >
              Semua RAB <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {stats.recent_rabs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Belum ada RAB. Klik <strong>Buat RAB Baru</strong> untuk memulai.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.recent_rabs.map((rab) => (
                <div
                  key={rab.id}
                  onClick={() => onNavigate('rab-editor', { id: rab.id })}
                  className="px-5 py-3.5 hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors"
                >
                  <div className="min-w-0 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {rab.rab_number}
                      </span>
                      <StatusBadge status={rab.status} />
                    </div>
                    <div className="text-xs text-slate-600 truncate mt-0.5">{rab.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {rab.client_name} • {formatDateId(rab.issue_date)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-slate-900">
                      {formatRupiah(rab.grand_total)}
                    </div>
                    {(rab.invoice_count || 0) > 0 && (
                      <div className="text-[11px] text-emerald-600 font-medium">
                        {rab.invoice_count} Invoice terbit
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Invoice Terbaru</h2>
            <button
              onClick={() => onNavigate('invoices')}
              className="text-xs font-medium text-brand-600 hover:underline inline-flex items-center gap-1"
            >
              Semua Invoice <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {stats.recent_invoices.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Belum ada Invoice. Konversi dari RAB atau buat Invoice baru.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.recent_invoices.map((inv) => (
                <div
                  key={inv.id}
                  onClick={() => onNavigate('invoice-detail', { id: inv.id })}
                  className="px-5 py-3.5 hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors"
                >
                  <div className="min-w-0 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {inv.invoice_number}
                      </span>
                      <StatusBadge status={inv.status} />
                    </div>
                    <div className="text-xs text-slate-600 truncate mt-0.5">{inv.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {inv.client_name} • {formatDateId(inv.issue_date)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-slate-900">
                      {formatRupiah(inv.grand_total)}
                    </div>
                    <div className="text-[11px] text-slate-500">{inv.billing_type}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
