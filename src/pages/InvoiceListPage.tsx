import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  CreditCard,
  Edit2,
  FileCheck2,
  FileDown,
  FilePlus2,
  Plus,
  Receipt,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  INVOICE_STATUSES,
  type Client,
  type CompanyProfile,
  type InvoiceDetail,
  type InvoiceDocument,
} from '../types/models';
import { formatDateId, formatNumber, formatRupiah } from '../utils/format';
import { buildInvoiceHtml, buildKwitansiHtml } from '../utils/pdfTemplates';
import { AvatarCircle, EmptyState, StatusBadge } from '../components/UiPrimitives';
import PrintPreviewModal from '../components/PrintPreviewModal';

interface InvoiceListPageProps {
  onNavigate: (route: string, params?: Record<string, unknown>) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

function getRelativeDueLabel(dueDate: string, status: string): string {
  if (status === 'Lunas') return 'Lunas';
  if (!dueDate) return '-';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate + 'T00:00:00');
  if (isNaN(due.getTime())) return dueDate;
  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return `Lewat ${Math.abs(diffDays)} hari`;
  if (diffDays === 0) return 'Hari ini';
  return `Dalam ${diffDays} hari`;
}

export default function InvoiceListPage({ onNavigate, onToast }: InvoiceListPageProps) {
  const [invoices, setInvoices] = useState<InvoiceDocument[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [company, setCompany] = useState<CompanyProfile | null>(null);

  const [tab, setTab] = useState<'ALL' | 'UNPAID' | 'PAID'>('UNPAID');
  const [clientFilter, setClientFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<InvoiceDetail | null>(null);

  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    fileName: string;
    html: string;
  } | null>(null);

  const load = async () => {
    const [invList, cls, comp] = await Promise.all([
      window.api.listInvoices(),
      window.api.listClients(),
      window.api.getCompanyProfile(),
    ]);
    setInvoices(invList);
    setClients(cls);
    setCompany(comp);
  };

  useEffect(() => {
    load();
  }, []);

  // Computed KPIs
  const metrics = useMemo(() => {
    const active = invoices.filter((i) => i.status !== 'Dibatalkan');
    const overdueTotal = active
      .filter((i) => i.status === 'Jatuh Tempo')
      .reduce((s, i) => s + Number(i.remaining_amount || 0), 0);
    const unpaidTotal = active
      .filter((i) => i.status !== 'Lunas')
      .reduce((s, i) => s + Number(i.remaining_amount || 0), 0);
    const paidTotal = active.reduce((s, i) => s + Number(i.paid_amount || 0), 0);
    const unpaidCount = active.filter((i) => i.status !== 'Lunas').length;
    const paidCount = active.filter((i) => i.status === 'Lunas').length;
    const terminCount = active.filter((i) => i.billing_type !== 'Penuh').length;

    return {
      overdueTotal,
      unpaidTotal,
      paidTotal,
      totalCount: active.length,
      unpaidCount,
      paidCount,
      terminCount,
    };
  }, [invoices]);

  // Auto-switch default tab to ALL if there are no unpaid invoices
  useEffect(() => {
    if (invoices.length > 0 && metrics.unpaidCount === 0 && tab === 'UNPAID') {
      setTab('ALL');
    }
  }, [invoices.length, metrics.unpaidCount]);

  const filtered = useMemo(() => {
    return invoices.filter((inv) => {
      if (tab === 'UNPAID' && (inv.status === 'Lunas' || inv.status === 'Dibatalkan')) return false;
      if (tab === 'PAID' && inv.status !== 'Lunas') return false;
      if (clientFilter !== 'ALL' && String(inv.client_id) !== clientFilter) return false;
      if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          inv.invoice_number.toLowerCase().includes(q) ||
          inv.title.toLowerCase().includes(q) ||
          (inv.client_name || '').toLowerCase().includes(q) ||
          (inv.rab_number || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [invoices, tab, clientFilter, statusFilter, search]);

  // Keep selectedId synced to filtered list
  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedId(null);
      setSelectedDetail(null);
      return;
    }
    const stillExists = filtered.some((i) => i.id === selectedId);
    const nextId = stillExists ? selectedId! : filtered[0].id;
    setSelectedId(nextId);
  }, [filtered]);

  useEffect(() => {
    if (!selectedId) {
      setSelectedDetail(null);
      return;
    }
    window.api.getInvoiceDetail(selectedId).then((d) => setSelectedDetail(d));
  }, [selectedId]);

  const activeFiltersCount =
    (clientFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const resetFilters = () => {
    setClientFilter('ALL');
    setStatusFilter('ALL');
    setSearch('');
  };

  const handleDelete = async (inv: InvoiceDocument) => {
    if (!window.confirm(`Hapus Invoice "${inv.invoice_number}"?`)) return;
    await window.api.deleteInvoice(inv.id);
    onToast('Invoice berhasil dihapus.');
    await load();
  };

  const openPdf = () => {
    if (!selectedDetail || !company) return;
    setPreviewDoc({
      title: `Preview Invoice — ${selectedDetail.invoice_number}`,
      fileName: selectedDetail.invoice_number,
      html: buildInvoiceHtml(selectedDetail, company),
    });
  };

  const openKwitansi = () => {
    if (!selectedDetail || !company) return;
    setPreviewDoc({
      title: `Preview Kwitansi — ${selectedDetail.invoice_number}`,
      fileName: `KWITANSI-${selectedDetail.invoice_number}`,
      html: buildKwitansiHtml(selectedDetail, company),
    });
  };

  // Timeline visual months (last 4 months)
  const timelineMonths = ['Sep', 'Okt', 'Nov', 'Des'];
  const uniqueClients = useMemo(() => {
    const names = Array.from(new Set(invoices.map((i) => i.client_name).filter(Boolean))) as string[];
    return names.slice(0, 6);
  }, [invoices]);

  return (
    <div className="space-y-5">
      {/* Page Title Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3.5">
          <button
            onClick={() => onNavigate('dashboard')}
            title="Ke Dashboard"
            className="w-10 h-10 rounded-full bg-white/90 border border-[#E5E7EB] flex items-center justify-center text-[#141517] hover:bg-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-[36px] leading-none font-normal tracking-[-0.025em] text-[#141517]">
            Invoices
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          {activeFiltersCount > 0 && (
            <button
              onClick={resetFilters}
              title="Reset Filter"
              className="w-10 h-10 rounded-full bg-white/90 border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#141517]"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => onNavigate('invoice-detail', { id: null })}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white hover:bg-slate-50 border border-[#E5E7EB] text-[13px] font-medium text-[#141517] shadow-sm transition-all"
          >
            <FilePlus2 className="w-4 h-4 text-[#4B5563]" />
            Buat Invoice Baru
          </button>
        </div>
      </div>

      {/* Row 1: Bento KPI & Instant Summary Row (65% / 35%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Wide Card (65%) */}
        <div className="lg:col-span-8 bg-[#EEF2F7]/85 backdrop-blur-sm rounded-[26px] p-6 border border-white/80 flex flex-col justify-between gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <div className="text-xs font-medium text-[#6E7480]">Jatuh Tempo</div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-base font-normal text-[#8C939E]">Rp</span>
                <span className="text-[26px] font-normal tracking-tight text-[#141517]">
                  {formatNumber(metrics.overdueTotal)}
                </span>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#6E7480]">Piutang Belum Lunas</div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-base font-normal text-[#8C939E]">Rp</span>
                <span className="text-[26px] font-normal tracking-tight text-[#141517]">
                  {formatNumber(metrics.unpaidTotal)}
                </span>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#6E7480]">Total Invoice Aktif</div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-[26px] font-normal tracking-tight text-[#141517]">
                  {metrics.totalCount}
                </span>
                <span className="text-sm font-normal text-[#8C939E]">dokumen</span>
              </div>
            </div>
          </div>

          {/* Monthly Cashflow Timeline with Diagonal-Striped Lime Segments */}
          <div className="space-y-3">
            <div className="grid grid-cols-4 text-[11px] font-medium text-[#6E7480]">
              {timelineMonths.map((m) => (
                <div key={m}>{m}</div>
              ))}
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#DFE4EC] overflow-hidden flex gap-1.5 p-[1px]">
              <div className="h-full rounded-full hatch-lime" style={{ width: '34%' }} />
              <div className="h-full rounded-full bg-transparent" style={{ width: '10%' }} />
              <div className="h-full rounded-full hatch-lime" style={{ width: '26%' }} />
              <div className="h-full rounded-full bg-transparent" style={{ width: '8%' }} />
              <div className="h-full rounded-full hatch-lime" style={{ width: '18%' }} />
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <div className="flex -space-x-2">
                {(uniqueClients.length > 0 ? uniqueClients : ['TECH SOLUTION', 'Klien Aktif']).map(
                  (name, i) => (
                    <AvatarCircle key={i} name={name} size="sm" ring />
                  )
                )}
              </div>
              <span className="text-[11px] text-[#6E7480]">
                {metrics.unpaidCount} menunggu pelunasan • {metrics.paidCount} lunas
              </span>
            </div>
          </div>
        </div>

        {/* Right Card (35%) — Payment Received & Bank Accounts */}
        <div className="lg:col-span-4 bg-[#F2F5F9]/90 backdrop-blur-sm rounded-[26px] p-6 border border-white/80 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-medium text-[#6E7480]">Total Pembayaran Masuk</div>
              <div className="mt-1.5 flex items-center gap-2.5 flex-wrap">
                <div className="flex items-baseline gap-1">
                  <span className="text-base text-[#8C939E]">Rp</span>
                  <span className="text-[26px] font-normal tracking-tight text-[#141517]">
                    {formatNumber(metrics.paidTotal)}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium border border-[#D5DAE2] text-[#141517] bg-white/70">
                  {metrics.paidCount} Lunas
                </span>
              </div>
            </div>
            <button
              onClick={() => onNavigate('settings')}
              title="Pengaturan Rekening Bank"
              className="w-8 h-8 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#141517] hover:bg-slate-50"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          {/* 3 Stacked Account Mini-Cards (Center Elevated in Acid Lime) */}
          <div className="grid grid-cols-3 gap-2.5 items-end pt-3">
            <div className="bg-[#E6EAF0] rounded-2xl p-3 h-[74px] flex flex-col justify-between">
              <span className="text-[10px] font-semibold text-[#6E7480]">Termin/DP</span>
              <span className="text-xs font-bold text-[#141517]">{metrics.terminCount} Inv</span>
            </div>

            <div className="bg-[#DDF730] rounded-2xl p-3 h-[88px] -mt-3 flex flex-col justify-between shadow-sm">
              <span className="text-[10px] font-mono font-semibold text-[#141517]/70 truncate">
                *{company?.bank_account_number?.slice(-4) || '7890'}
              </span>
              <span className="text-xs font-bold text-[#141517] truncate">
                {company?.bank_name || 'Bank BCA'}
              </span>
            </div>

            <div className="bg-[#E6EAF0] rounded-2xl p-3 h-[74px] flex flex-col justify-between">
              <span className="text-[10px] font-semibold text-[#6E7480]">Klien</span>
              <span className="text-xs font-bold text-[#141517]">{clients.length} Aktif</span>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => onNavigate('rabs')}
              className="px-4 py-2 rounded-full bg-[#232528] hover:bg-[#141517] text-white text-xs font-medium transition-colors"
            >
              Konversi dari RAB →
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Active Filters & Search Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-[#141517]">Active filters</span>
          <span className="w-6 h-6 rounded-full bg-[#232528] text-white text-[11px] font-semibold flex items-center justify-center">
            {activeFiltersCount}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 flex-1 justify-end">
          {/* Customer Filter Pill */}
          <div className="relative flex items-center bg-white rounded-full border border-[#E5E7EB] pl-4 pr-2 h-10">
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="appearance-none bg-transparent text-xs font-medium text-[#141517] pr-6 focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Klien</option>
              {clients.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#6E7480] pointer-events-none -ml-4 mr-1" />
          </div>

          {/* Status Filter Pill */}
          <div className="relative flex items-center bg-white rounded-full border border-[#E5E7EB] pl-4 pr-2 h-10">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-transparent text-xs font-medium text-[#141517] pr-6 focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Status</option>
              {INVOICE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#6E7480] pointer-events-none -ml-4 mr-1" />
          </div>

          {/* Search Pill */}
          <div className="relative flex items-center bg-white rounded-full border border-[#E5E7EB] pl-4 pr-1.5 h-10 min-w-[230px]">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor invoice / klien..."
              className="w-full bg-transparent text-xs text-[#141517] placeholder:text-[#8C939E] focus:outline-none pr-2"
            />
            <div className="w-7 h-7 rounded-full bg-[#F3F5F8] flex items-center justify-center text-[#6E7480] shrink-0">
              <Search className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Dark Master-Detail Workspace Container with Signature Inverted White Notch */}
      <div className="relative pt-5">
        {/* Top-Center Inverted White Notch Cutout Tabs */}
        <div className="flex justify-center relative z-10 -mb-5">
          <div className="bg-[#F8F9FB] px-3 pt-1.5 pb-2.5 rounded-b-[24px] flex items-center gap-1.5 shadow-[0_2px_0_0_#F8F9FB]">
            <button
              onClick={() => setTab('ALL')}
              className={`h-9 px-4 rounded-full text-xs font-medium transition-all flex items-center gap-2 ${
                tab === 'ALL'
                  ? 'bg-[#DDF730] text-[#141517] font-semibold'
                  : 'bg-white text-[#4B5563] border border-[#E5E7EB] hover:text-[#141517]'
              }`}
            >
              <span>Semua Invoice</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white text-[#141517] text-[10px] font-bold">
                {metrics.totalCount}
              </span>
            </button>

            <button
              onClick={() => setTab('PAID')}
              className={`h-9 px-4 rounded-full text-xs font-medium transition-all flex items-center gap-2 ${
                tab === 'PAID'
                  ? 'bg-[#DDF730] text-[#141517] font-semibold'
                  : 'bg-white text-[#4B5563] border border-[#E5E7EB] hover:text-[#141517]'
              }`}
            >
              <span>Lunas</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white text-[#141517] text-[10px] font-bold">
                {metrics.paidCount}
              </span>
            </button>

            <button
              onClick={() => setTab('UNPAID')}
              className={`h-9 px-4 rounded-full text-xs font-medium transition-all flex items-center gap-2 ${
                tab === 'UNPAID'
                  ? 'bg-[#DDF730] text-[#141517] font-semibold'
                  : 'bg-white text-[#4B5563] border border-[#E5E7EB] hover:text-[#141517]'
              }`}
            >
              <span>Belum Bayar</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white text-[#141517] text-[10px] font-bold">
                {metrics.unpaidCount}
              </span>
            </button>
          </div>
        </div>

        {/* Dark Charcoal Container */}
        <div className="bg-[#232528] rounded-[28px] p-5 pt-9 text-white">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-white/10 text-[#DDF730] flex items-center justify-center mx-auto mb-3">
                <Receipt className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-white">Belum ada Invoice pada tab ini</p>
              <p className="text-xs text-[#8E95A0] mt-1">
                Buat Invoice baru secara mandiri atau konversi langsung dari dokumen RAB.
              </p>
              <button
                onClick={() => onNavigate('invoice-detail', { id: null })}
                className="mt-4 px-5 py-2.5 rounded-full bg-[#DDF730] text-[#141517] text-xs font-semibold hover:brightness-95"
              >
                + Buat Invoice Baru
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Master List (~42%) */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="flex items-center justify-between px-2 pb-1">
                  <span className="text-sm font-medium text-white">
                    {tab === 'UNPAID'
                      ? 'Unpaid Invoices'
                      : tab === 'PAID'
                        ? 'Paid Invoices'
                        : 'All Invoices'}
                  </span>
                  <span className="text-xs text-[#8E95A0]">{filtered.length} tagihan</span>
                </div>

                <div className="space-y-2 max-h-[470px] overflow-y-auto pr-1">
                  {filtered.map((inv) => {
                    const isSelected = inv.id === selectedId;
                    return (
                      <div
                        key={inv.id}
                        onClick={() => setSelectedId(inv.id)}
                        className={`w-full rounded-full px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[#829CAE] text-white shadow-md'
                            : 'bg-[#2D3034] hover:bg-[#35393F] text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarCircle name={inv.client_name} size="md" />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">
                              # {inv.invoice_number}
                            </div>
                            <div
                              className={`text-[11px] truncate ${
                                isSelected ? 'text-white/80' : 'text-[#8E95A0]'
                              }`}
                            >
                              {inv.client_name} • {getRelativeDueLabel(inv.due_date, inv.status)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <StatusBadge
                            status={inv.status}
                            variant={isSelected ? 'selected' : 'dark'}
                          />
                          <div className="text-xs font-semibold text-right min-w-[86px]">
                            {formatRupiah(inv.grand_total)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Elevated Slate-Blue Detail Panel (~58%) */}
              <div className="lg:col-span-7">
                {selectedDetail ? (
                  <div className="bg-[#829CAE] rounded-[24px] p-6 text-white space-y-5">
                    {/* Detail Card Top Header */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-white/15">
                      <div>
                        <div className="text-[11px] text-white/75">Detail Invoice</div>
                        <div className="mt-1 flex items-center gap-2 flex-wrap">
                          <span className="text-lg font-medium tracking-tight">
                            <span className="text-white/65 mr-0.5">#</span>
                            {selectedDetail.invoice_number}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <StatusBadge status={selectedDetail.status} variant="frosted" />
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/15 text-white/90">
                            {selectedDetail.billing_type}
                          </span>
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] text-white/75">Pekerjaan / Ref</div>
                        <div className="mt-1 text-base font-medium leading-snug line-clamp-2">
                          {selectedDetail.project_name || selectedDetail.title}
                        </div>
                        {selectedDetail.rab_number && (
                          <div className="text-[11px] text-white/75 font-mono mt-1">
                            RAB: {selectedDetail.rab_number}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="text-[11px] text-white/75">Klien</div>
                        <div className="mt-1.5 flex items-center gap-2.5">
                          <AvatarCircle name={selectedDetail.client_name} size="md" ring />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">
                              {selectedDetail.client_name}
                            </div>
                            <div className="text-[11px] text-white/75 truncate">
                              {selectedDetail.client_pic || formatDateId(selectedDetail.due_date)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Line-Item Breakdown Grid (3 Items + 1 Diagonal-Hatched '+' Edit Slot) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {selectedDetail.items.slice(0, 3).map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() =>
                            onNavigate('invoice-detail', { id: selectedDetail.id })
                          }
                          className="bg-white/20 hover:bg-white/25 transition-colors rounded-[18px] p-4 text-left flex flex-col justify-between min-h-[118px]"
                        >
                          <div className="flex items-start justify-between gap-1">
                            <div className="text-sm font-medium text-white leading-tight">
                              {formatRupiah(item.total_price)}
                            </div>
                            <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                              <ArrowUpRight className="w-3.5 h-3.5 text-white" />
                            </span>
                          </div>
                          <div className="mt-3">
                            <div className="text-xs font-medium text-white line-clamp-2">
                              {item.name}
                            </div>
                            <div className="text-[10px] text-white/70 mt-0.5">
                              {item.qty} {item.unit}
                            </div>
                          </div>
                        </button>
                      ))}

                      {/* 4th Card: Diagonal-Hatched Add/Edit Slot */}
                      <button
                        onClick={() => onNavigate('invoice-detail', { id: selectedDetail.id })}
                        title="Buka Editor / Tambah Item"
                        className="hatch-slate-card hover:bg-white/25 transition-colors rounded-[18px] p-4 flex flex-col items-center justify-center min-h-[118px] border border-white/20"
                      >
                        <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                          <Plus className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-[11px] font-medium text-white/85 mt-2">
                          {selectedDetail.items.length > 3
                            ? `+${selectedDetail.items.length - 3} Item / Edit`
                            : 'Edit Item'}
                        </span>
                      </button>
                    </div>

                    {/* Footer Totals & Actions Pill Bar */}
                    <div className="bg-white/15 backdrop-blur-sm rounded-[20px] px-5 py-4 flex flex-wrap items-center justify-between gap-4 border border-white/15">
                      <div className="flex flex-wrap items-center gap-6">
                        <div>
                          <div className="text-[11px] text-white/70">Subtotal</div>
                          <div className="text-base font-medium">
                            {formatRupiah(selectedDetail.subtotal)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-white/70">Total Tagihan</div>
                          <div className="text-base font-semibold">
                            {formatRupiah(selectedDetail.grand_total)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-white/70">Sisa Tagihan</div>
                          <div className="text-base font-bold text-[#DDF730]">
                            {formatRupiah(selectedDetail.remaining_amount)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={openPdf}
                          title="Preview & Export PDF Invoice"
                          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
                        >
                          <FileDown className="w-4 h-4" />
                        </button>
                        {selectedDetail.paid_amount > 0 && (
                          <button
                            onClick={openKwitansi}
                            title="Cetak Kwitansi Pembayaran"
                            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
                          >
                            <FileCheck2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(selectedDetail)}
                          title="Hapus Invoice"
                          className="w-10 h-10 rounded-full bg-white/15 hover:bg-rose-500/80 flex items-center justify-center text-white transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() =>
                            onNavigate('invoice-detail', { id: selectedDetail.id })
                          }
                          className="h-10 px-5 rounded-full bg-[#DDF730] hover:brightness-95 text-[#141517] text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all"
                        >
                          {selectedDetail.remaining_amount > 0 ? (
                            <>
                              <CreditCard className="w-3.5 h-3.5" />
                              Catat Pembayaran
                            </>
                          ) : (
                            <>
                              <Edit2 className="w-3.5 h-3.5" />
                              Buka Detail
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    icon={<Receipt className="w-6 h-6" />}
                    title="Pilih Invoice"
                    description="Klik salah satu invoice di sebelah kiri untuk melihat rincian dan mencetak PDF."
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Preview PDF Modal */}
      <PrintPreviewModal
        open={Boolean(previewDoc)}
        title={previewDoc?.title || ''}
        fileName={previewDoc?.fileName || 'INVOICE-TECH-SOLUTION'}
        html={previewDoc?.html || ''}
        onClose={() => setPreviewDoc(null)}
        onToast={onToast}
      />
    </div>
  );
}
