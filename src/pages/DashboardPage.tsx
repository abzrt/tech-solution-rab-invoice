import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  FilePlus2,
  FileSpreadsheet,
  Receipt,
  Truck,
} from 'lucide-react';
import type { DashboardStats } from '../types/models';
import { formatDateId, formatNumber, formatRupiah } from '../utils/format';
import { AvatarCircle, StatusBadge } from '../components/UiPrimitives';

interface DashboardPageProps {
  onNavigate: (route: string, params?: Record<string, unknown>) => void;
}

export default function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.api
      .getDashboardStats()
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return <div className="p-8 text-sm text-[#6E7480]">Memuat ringkasan TECH SOLUTION...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div>
          <h1 className="text-[36px] leading-none font-normal tracking-[-0.025em] text-[#141517]">
            Dashboard
          </h1>
          <p className="text-xs text-[#6E7480] mt-2">
            Ringkasan pekerjaan, penawaran RAB, dan status penagihan TECH SOLUTION.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('rab-editor', { id: null })}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-[#232528] hover:bg-[#141517] text-white text-xs font-semibold shadow-sm transition-all"
          >
            <FilePlus2 className="w-4 h-4 text-[#DDF730]" />
            Buat RAB Baru
          </button>
          <button
            onClick={() => onNavigate('invoice-detail', { id: null })}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white hover:bg-slate-50 border border-[#E5E7EB] text-xs font-medium text-[#141517] shadow-sm"
          >
            <Receipt className="w-4 h-4 text-[#4B5563]" />
            Buat Invoice Baru
          </button>
        </div>
      </div>

      {/* Bento KPI Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-[#EEF2F7]/85 rounded-[26px] p-6 border border-white/80 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <div className="text-xs font-medium text-[#6E7480]">RAB Disetujui</div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-base text-[#8C939E]">Rp</span>
              <span className="text-[26px] font-normal text-[#141517]">
                {formatNumber(stats.approved_rab_total)}
              </span>
            </div>
            <div className="text-[11px] text-[#6E7480] mt-1">
              {stats.approved_rab_count} dokumen ACC
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#6E7480]">Pembayaran Masuk</div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-base text-[#8C939E]">Rp</span>
              <span className="text-[26px] font-normal text-[#141517]">
                {formatNumber(stats.total_paid)}
              </span>
            </div>
            <div className="text-[11px] text-[#6E7480] mt-1">
              dari {formatRupiah(stats.total_invoiced)}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#6E7480]">Sisa Piutang</div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-base text-[#8C939E]">Rp</span>
              <span className="text-[26px] font-normal text-[#141517]">
                {formatNumber(stats.total_receivables)}
              </span>
            </div>
            <div className="text-[11px] text-[#6E7480] mt-1">
              {stats.overdue_invoices.length} invoice menunggu
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#232528] rounded-[26px] p-6 text-white flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs text-[#9CA3AF]">Pekerjaan Aktif</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-normal text-white">{stats.active_projects}</span>
                <span className="text-xs text-[#9CA3AF]">proyek • {stats.total_clients} klien</span>
              </div>
            </div>
            <button
              onClick={() => onNavigate('projects')}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#DDF730]"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-4">
            <button
              onClick={() => onNavigate('deliveries')}
              className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Truck className="w-3.5 h-3.5 text-[#DDF730]" /> Surat Jalan &amp; BAST
            </button>
            <button
              onClick={() => onNavigate('invoices')}
              className="px-3.5 py-2 rounded-full bg-[#DDF730] text-[#141517] text-xs font-semibold inline-flex items-center gap-1"
            >
              Kelola Invoice <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Lists in Dark & Slate-Blue Bento Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#232528] rounded-[26px] p-5 text-white space-y-3">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <FileSpreadsheet className="w-4 h-4 text-[#DDF730]" />
              RAB Terbaru
            </div>
            <button
              onClick={() => onNavigate('rabs')}
              className="text-xs text-[#DDF730] hover:underline inline-flex items-center gap-1"
            >
              Semua RAB <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.recent_rabs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#8E95A0]">
              Belum ada RAB dibuat.
            </div>
          ) : (
            <div className="space-y-2">
              {stats.recent_rabs.map((rab) => (
                <div
                  key={rab.id}
                  onClick={() => onNavigate('rab-editor', { id: rab.id })}
                  className="rounded-full bg-[#2D3034] hover:bg-[#363A40] px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarCircle name={rab.client_name} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{rab.rab_number}</div>
                      <div className="text-[11px] text-[#8E95A0] truncate">
                        {rab.client_name} • {rab.title}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={rab.status} variant="dark" />
                    <span className="text-xs font-semibold">{formatRupiah(rab.grand_total)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#829CAE] rounded-[26px] p-5 text-white space-y-3">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Briefcase className="w-4 h-4 text-[#DDF730]" />
              Invoice Terbaru
            </div>
            <button
              onClick={() => onNavigate('invoices')}
              className="text-xs text-[#DDF730] hover:underline inline-flex items-center gap-1"
            >
              Semua Invoice <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.recent_invoices.length === 0 ? (
            <div className="py-10 text-center text-xs text-white/75">
              Belum ada Invoice diterbitkan.
            </div>
          ) : (
            <div className="space-y-2">
              {stats.recent_invoices.map((inv) => (
                <div
                  key={inv.id}
                  onClick={() => onNavigate('invoice-detail', { id: inv.id })}
                  className="rounded-full bg-white/15 hover:bg-white/25 px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarCircle name={inv.client_name} size="sm" ring />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{inv.invoice_number}</div>
                      <div className="text-[11px] text-white/75 truncate">
                        {inv.client_name} • {formatDateId(inv.due_date)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={inv.status} variant="selected" />
                    <span className="text-xs font-semibold">{formatRupiah(inv.grand_total)}</span>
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
