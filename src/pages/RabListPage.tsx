import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  Copy,
  Edit2,
  FileDown,
  FilePlus2,
  FileSpreadsheet,
  Plus,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import {
  RAB_STATUSES,
  type Client,
  type CompanyProfile,
  type RabDetail,
  type RabDocument,
} from '../types/models';
import { formatDateId, formatNumber, formatRupiah } from '../utils/format';
import { buildRabHtml } from '../utils/pdfTemplates';
import { AvatarCircle, StatusBadge } from '../components/UiPrimitives';
import ConvertToInvoiceModal from '../components/ConvertToInvoiceModal';
import PrintPreviewModal from '../components/PrintPreviewModal';

interface RabListPageProps {
  onNavigate: (route: string, params?: Record<string, unknown>) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function RabListPage({ onNavigate, onToast }: RabListPageProps) {
  const [rabs, setRabs] = useState<RabDocument[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [company, setCompany] = useState<CompanyProfile | null>(null);

  const [tab, setTab] = useState<'ALL' | 'DRAFT' | 'APPROVED'>('ALL');
  const [clientFilter, setClientFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<RabDetail | null>(null);
  const [convertRab, setConvertRab] = useState<RabDetail | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);

  const load = async () => {
    const [rabList, cls, comp] = await Promise.all([
      window.api.listRabs(),
      window.api.listClients(),
      window.api.getCompanyProfile(),
    ]);
    setRabs(rabList);
    setClients(cls);
    setCompany(comp);
  };

  useEffect(() => {
    load();
  }, []);

  const metrics = useMemo(() => {
    const totalVal = rabs.reduce((s, r) => s + Number(r.grand_total || 0), 0);
    const approvedVal = rabs
      .filter((r) => r.status === 'Disetujui')
      .reduce((s, r) => s + Number(r.grand_total || 0), 0);
    const invoicedVal = rabs.reduce((s, r) => s + Number(r.invoiced_total || 0), 0);
    const draftCount = rabs.filter((r) => r.status === 'Draft' || r.status === 'Revisi').length;
    const approvedCount = rabs.filter((r) => r.status === 'Disetujui').length;
    return { totalVal, approvedVal, invoicedVal, draftCount, approvedCount };
  }, [rabs]);

  const filtered = useMemo(() => {
    return rabs.filter((r) => {
      if (tab === 'DRAFT' && r.status !== 'Draft' && r.status !== 'Revisi') return false;
      if (tab === 'APPROVED' && r.status !== 'Disetujui') return false;
      if (clientFilter !== 'ALL' && String(r.client_id) !== clientFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const m =
          r.rab_number.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          (r.client_name || '').toLowerCase().includes(q) ||
          (r.project_name || '').toLowerCase().includes(q);
        if (!m) return false;
      }
      return true;
    });
  }, [rabs, tab, clientFilter, statusFilter, search]);

  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedId(null);
      setSelectedDetail(null);
      return;
    }
    const stillExists = filtered.some((r) => r.id === selectedId);
    setSelectedId(stillExists ? selectedId! : filtered[0].id);
  }, [filtered]);

  useEffect(() => {
    if (!selectedId) {
      setSelectedDetail(null);
      return;
    }
    window.api.getRabDetail(selectedId).then((d) => setSelectedDetail(d));
  }, [selectedId]);

  const handleDuplicate = async (rab: RabDocument) => {
    try {
      const copy = await window.api.duplicateRab(rab.id);
      onToast(`RAB berhasil diduplikasi menjadi ${copy.rab_number}`);
      await load();
      setSelectedId(copy.id);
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

  const activeFiltersCount =
    (clientFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (search.trim() ? 1 : 0);

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3.5">
          <button
            onClick={() => onNavigate('dashboard')}
            className="w-10 h-10 rounded-full bg-white/90 border border-[#E5E7EB] flex items-center justify-center text-[#141517] hover:bg-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-[36px] leading-none font-normal tracking-[-0.025em] text-[#141517]">
            Dokumen RAB
          </h1>
        </div>

        <button
          onClick={() => onNavigate('rab-editor', { id: null })}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white hover:bg-slate-50 border border-[#E5E7EB] text-[13px] font-medium text-[#141517] shadow-sm"
        >
          <FilePlus2 className="w-4 h-4 text-[#4B5563]" />
          Buat RAB Baru
        </button>
      </div>

      {/* Bento KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#EEF2F7]/85 rounded-[24px] p-5 border border-white/80">
          <div className="text-xs font-medium text-[#6E7480]">Total Nilai Penawaran RAB</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-base text-[#8C939E]">Rp</span>
            <span className="text-[26px] font-normal text-[#141517]">
              {formatNumber(metrics.totalVal)}
            </span>
          </div>
        </div>
        <div className="bg-[#EEF2F7]/85 rounded-[24px] p-5 border border-white/80">
          <div className="text-xs font-medium text-[#6E7480]">RAB Disetujui</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-base text-[#8C939E]">Rp</span>
            <span className="text-[26px] font-normal text-[#141517]">
              {formatNumber(metrics.approvedVal)}
            </span>
          </div>
        </div>
        <div className="bg-[#F2F5F9]/90 rounded-[24px] p-5 border border-white/80 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-[#6E7480]">Sudah Dikonversi ke Invoice</div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-base text-[#8C939E]">Rp</span>
              <span className="text-[26px] font-normal text-[#141517]">
                {formatNumber(metrics.invoicedVal)}
              </span>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#DDF730] text-[#141517] text-xs font-semibold">
            {metrics.approvedCount} ACC
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-[#141517]">Active filters</span>
          <span className="w-6 h-6 rounded-full bg-[#232528] text-white text-[11px] font-semibold flex items-center justify-center">
            {activeFiltersCount}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 flex-1 justify-end">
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

          <div className="relative flex items-center bg-white rounded-full border border-[#E5E7EB] pl-4 pr-2 h-10">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-transparent text-xs font-medium text-[#141517] pr-6 focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Status</option>
              {RAB_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#6E7480] pointer-events-none -ml-4 mr-1" />
          </div>

          <div className="relative flex items-center bg-white rounded-full border border-[#E5E7EB] pl-4 pr-1.5 h-10 min-w-[230px]">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor RAB / pekerjaan..."
              className="w-full bg-transparent text-xs text-[#141517] placeholder:text-[#8C939E] focus:outline-none pr-2"
            />
            <div className="w-7 h-7 rounded-full bg-[#F3F5F8] flex items-center justify-center text-[#6E7480] shrink-0">
              <Search className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Dark Master-Detail RAB Workspace with Top-Center Notch */}
      <div className="relative pt-5">
        <div className="flex justify-center relative z-10 -mb-5">
          <div className="bg-[#F8F9FB] px-3 pt-1.5 pb-2.5 rounded-b-[24px] flex items-center gap-1.5">
            <button
              onClick={() => setTab('ALL')}
              className={`h-9 px-4 rounded-full text-xs font-medium transition-all flex items-center gap-2 ${
                tab === 'ALL'
                  ? 'bg-[#DDF730] text-[#141517] font-semibold'
                  : 'bg-white text-[#4B5563] border border-[#E5E7EB]'
              }`}
            >
              <span>Semua RAB</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white text-[#141517] text-[10px] font-bold">
                {rabs.length}
              </span>
            </button>
            <button
              onClick={() => setTab('DRAFT')}
              className={`h-9 px-4 rounded-full text-xs font-medium transition-all flex items-center gap-2 ${
                tab === 'DRAFT'
                  ? 'bg-[#DDF730] text-[#141517] font-semibold'
                  : 'bg-white text-[#4B5563] border border-[#E5E7EB]'
              }`}
            >
              <span>Draft &amp; Revisi</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white text-[#141517] text-[10px] font-bold">
                {metrics.draftCount}
              </span>
            </button>
            <button
              onClick={() => setTab('APPROVED')}
              className={`h-9 px-4 rounded-full text-xs font-medium transition-all flex items-center gap-2 ${
                tab === 'APPROVED'
                  ? 'bg-[#DDF730] text-[#141517] font-semibold'
                  : 'bg-white text-[#4B5563] border border-[#E5E7EB]'
              }`}
            >
              <span>Disetujui</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white text-[#141517] text-[10px] font-bold">
                {metrics.approvedCount}
              </span>
            </button>
          </div>
        </div>

        <div className="bg-[#232528] rounded-[28px] p-5 pt-9 text-white">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-white/10 text-[#DDF730] flex items-center justify-center mx-auto mb-3">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-white">Belum ada dokumen RAB</p>
              <button
                onClick={() => onNavigate('rab-editor', { id: null })}
                className="mt-4 px-5 py-2.5 rounded-full bg-[#DDF730] text-[#141517] text-xs font-semibold"
              >
                + Buat RAB Pertama
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Master List */}
              <div className="lg:col-span-5 space-y-2 max-h-[470px] overflow-y-auto pr-1">
                {filtered.map((rab) => {
                  const isSelected = rab.id === selectedId;
                  return (
                    <div
                      key={rab.id}
                      onClick={() => setSelectedId(rab.id)}
                      className={`w-full rounded-full px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#829CAE] text-white shadow-md'
                          : 'bg-[#2D3034] hover:bg-[#35393F] text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarCircle name={rab.client_name} size="md" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate"># {rab.rab_number}</div>
                          <div
                            className={`text-[11px] truncate ${
                              isSelected ? 'text-white/80' : 'text-[#8E95A0]'
                            }`}
                          >
                            {rab.client_name} • {formatDateId(rab.issue_date)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge
                          status={rab.status}
                          variant={isSelected ? 'selected' : 'dark'}
                        />
                        <div className="text-xs font-semibold text-right min-w-[86px]">
                          {formatRupiah(rab.grand_total)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Slate-Blue Detail Panel */}
              <div className="lg:col-span-7">
                {selectedDetail && (
                  <div className="bg-[#829CAE] rounded-[24px] p-6 text-white space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-white/15">
                      <div>
                        <div className="text-[11px] text-white/75">Dokumen RAB</div>
                        <div className="mt-1 text-lg font-medium tracking-tight">
                          <span className="text-white/65 mr-0.5">#</span>
                          {selectedDetail.rab_number}
                        </div>
                        <div className="mt-1.5">
                          <StatusBadge status={selectedDetail.status} variant="frosted" />
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] text-white/75">Pekerjaan</div>
                        <div className="mt-1 text-base font-medium leading-snug line-clamp-2">
                          {selectedDetail.title}
                        </div>
                        <div className="text-[11px] text-white/75 mt-1">
                          Berlaku s/d {formatDateId(selectedDetail.valid_until)}
                        </div>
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
                              {selectedDetail.client_pic || selectedDetail.project_name}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Section Breakdown Cards (3 Sections + 1 Hatched Edit Slot) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {selectedDetail.sections.slice(0, 3).map((sec, idx) => {
                        const secSub = sec.items.reduce(
                          (s, it) => s + Number(it.total_price || 0),
                          0
                        );
                        return (
                          <button
                            key={idx}
                            onClick={() => onNavigate('rab-editor', { id: selectedDetail.id })}
                            className="bg-white/20 hover:bg-white/25 transition-colors rounded-[18px] p-4 text-left flex flex-col justify-between min-h-[118px]"
                          >
                            <div className="flex items-start justify-between gap-1">
                              <div className="text-sm font-medium text-white leading-tight">
                                {formatRupiah(secSub)}
                              </div>
                              <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                                <ArrowUpRight className="w-3.5 h-3.5 text-white" />
                              </span>
                            </div>
                            <div className="mt-3">
                              <div className="text-xs font-medium text-white line-clamp-2">
                                {sec.title}
                              </div>
                              <div className="text-[10px] text-white/70 mt-0.5">
                                {sec.items.length} item
                              </div>
                            </div>
                          </button>
                        );
                      })}

                      <button
                        onClick={() => onNavigate('rab-editor', { id: selectedDetail.id })}
                        className="hatch-slate-card hover:bg-white/25 transition-colors rounded-[18px] p-4 flex flex-col items-center justify-center min-h-[118px] border border-white/20"
                      >
                        <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                          <Plus className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-[11px] font-medium text-white/85 mt-2">
                          Edit Rincian RAB
                        </span>
                      </button>
                    </div>

                    {/* Footer Totals & Actions */}
                    <div className="bg-white/15 backdrop-blur-sm rounded-[20px] px-5 py-4 flex flex-wrap items-center justify-between gap-4 border border-white/15">
                      <div className="flex flex-wrap items-center gap-6">
                        <div>
                          <div className="text-[11px] text-white/70">Grand Total</div>
                          <div className="text-base font-bold">
                            {formatRupiah(selectedDetail.grand_total)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-white/70">Sudah Tertagih</div>
                          <div className="text-base font-medium text-[#DDF730]">
                            {formatRupiah(selectedDetail.invoiced_total)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            if (company) setPreviewHtml(buildRabHtml(selectedDetail, company));
                          }}
                          title="Preview & Export PDF RAB"
                          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
                        >
                          <FileDown className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDuplicate(selectedDetail)}
                          title="Duplikasi (Buat Revisi)"
                          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onNavigate('rab-editor', { id: selectedDetail.id })}
                          title="Edit RAB"
                          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(selectedDetail)}
                          title="Hapus RAB"
                          className="w-10 h-10 rounded-full bg-white/15 hover:bg-rose-500/80 flex items-center justify-center text-white"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setConvertRab(selectedDetail)}
                          className="h-10 px-5 rounded-full bg-[#DDF730] hover:brightness-95 text-[#141517] text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Konversi ke Invoice
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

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

      <PrintPreviewModal
        open={Boolean(previewHtml)}
        title={`Preview RAB — ${selectedDetail?.rab_number || ''}`}
        fileName={selectedDetail?.rab_number || 'RAB-TECH-SOLUTION'}
        html={previewHtml || ''}
        onClose={() => setPreviewHtml(null)}
        onToast={onToast}
      />
    </div>
  );
}
