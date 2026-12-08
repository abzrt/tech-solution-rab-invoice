import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FileDown,
  FolderPlus,
  Plus,
  Receipt,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CATALOG_CATEGORIES,
  COMMON_UNITS,
  RAB_STATUSES,
  type CatalogItem,
  type Client,
  type CompanyProfile,
  type Project,
  type RabDetail,
  type RabItem,
  type RabSection,
  type RabStatus,
} from '../types/models';
import { addDaysIso, formatRupiah, terbilangRupiah, todayIso } from '../utils/format';
import { buildRabHtml } from '../utils/pdfTemplates';
import { Modal, StatusBadge } from '../components/UiPrimitives';
import PrintPreviewModal from '../components/PrintPreviewModal';
import ConvertToInvoiceModal from '../components/ConvertToInvoiceModal';

interface RabEditorPageProps {
  rabId: number | null;
  initialProjectId?: number | null;
  onNavigate: (route: string, params?: Record<string, unknown>) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

function createEmptyItem(sortOrder: number): RabItem {
  return {
    name: '',
    description: '',
    qty: 1,
    unit: 'Unit',
    unit_price: 0,
    total_price: 0,
    sort_order: sortOrder,
  };
}

export default function RabEditorPage({
  rabId,
  initialProjectId,
  onNavigate,
  onToast,
}: RabEditorPageProps) {
  const [currentId, setCurrentId] = useState<number | null>(rabId);
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [savedDetail, setSavedDetail] = useState<RabDetail | null>(null);

  // Form state
  const [rabNumber, setRabNumber] = useState('');
  const [projectId, setProjectId] = useState<number>(initialProjectId || 0);
  const [title, setTitle] = useState('');
  const [issueDate, setIssueDate] = useState(todayIso());
  const [validUntil, setValidUntil] = useState(addDaysIso(todayIso(), 14));
  const [status, setStatus] = useState<RabStatus>('Draft');
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>('amount');
  const [discountValue, setDiscountValue] = useState(0);
  const [taxEnabled, setTaxEnabled] = useState(false);
  const [taxRate, setTaxRate] = useState(11);
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');
  const [sections, setSections] = useState<RabSection[]>([
    { title: 'Perangkat & Material', sort_order: 0, items: [createEmptyItem(0)] },
    { title: 'Jasa Instalasi & Konfigurasi', sort_order: 1, items: [createEmptyItem(0)] },
  ]);

  const [saving, setSaving] = useState(false);
  const [catalogModalSectionIdx, setCatalogModalSectionIdx] = useState<number | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [convertOpen, setConvertOpen] = useState(false);

  // Quick add project modal
  const [quickProjectOpen, setQuickProjectOpen] = useState(false);
  const [quickClientName, setQuickClientName] = useState('');
  const [quickClientId, setQuickClientId] = useState<number>(0);
  const [quickProjectName, setQuickProjectName] = useState('');
  const [quickProjectLocation, setQuickProjectLocation] = useState('');

  const loadReferenceData = async () => {
    const [projs, cls, cat, comp] = await Promise.all([
      window.api.listProjects(),
      window.api.listClients(),
      window.api.listCatalog(),
      window.api.getCompanyProfile(),
    ]);
    setProjects(projs);
    setClients(cls);
    setCatalog(cat);
    setCompany(comp);
    return { projs, cls, comp };
  };

  useEffect(() => {
    (async () => {
      const { projs, comp } = await loadReferenceData();
      if (rabId) {
        const detail = await window.api.getRabDetail(rabId);
        if (detail) {
          setSavedDetail(detail);
          setCurrentId(detail.id);
          setRabNumber(detail.rab_number);
          setProjectId(detail.project_id);
          setTitle(detail.title);
          setIssueDate(detail.issue_date);
          setValidUntil(detail.valid_until);
          setStatus(detail.status);
          setDiscountType(detail.discount_type);
          setDiscountValue(detail.discount_value);
          setTaxEnabled(detail.tax_enabled);
          setTaxRate(detail.tax_rate);
          setNotes(detail.notes);
          setTerms(detail.terms);
          setSections(
            detail.sections.length > 0
              ? detail.sections
              : [{ title: 'Perangkat & Material', sort_order: 0, items: [createEmptyItem(0)] }]
          );
        }
      } else {
        const nextNum = await window.api.getNextRabNumber(todayIso());
        setRabNumber(nextNum);
        setTaxRate(comp.default_tax_rate ?? 11);
        setTerms(comp.default_rab_terms || '');
        if (initialProjectId) {
          const found = projs.find((p) => p.id === initialProjectId);
          setProjectId(initialProjectId);
          if (found) setTitle(`RAB ${found.name}`);
        } else if (projs.length > 0) {
          setProjectId(projs[0].id);
          setTitle(`RAB ${projs[0].name}`);
        }
      }
    })();
  }, [rabId, initialProjectId]);

  const totals = useMemo(() => {
    let subtotal = 0;
    for (const sec of sections) {
      for (const it of sec.items) {
        subtotal += (Number(it.qty) || 0) * (Number(it.unit_price) || 0);
      }
    }
    const discountAmount =
      discountType === 'percent'
        ? Math.round((subtotal * Math.min(100, Math.max(0, discountValue))) / 100)
        : Math.min(subtotal, Math.max(0, discountValue));
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const taxAmount = taxEnabled ? Math.round((afterDiscount * taxRate) / 100) : 0;
    const grandTotal = afterDiscount + taxAmount;
    return { subtotal, discountAmount, taxAmount, grandTotal };
  }, [sections, discountType, discountValue, taxEnabled, taxRate]);

  const updateSectionTitle = (secIdx: number, newTitle: string) => {
    setSections((prev) =>
      prev.map((s, i) => (i === secIdx ? { ...s, title: newTitle } : s))
    );
  };

  const addSection = (presetTitle = 'Kategori Baru') => {
    setSections((prev) => [
      ...prev,
      { title: presetTitle, sort_order: prev.length, items: [createEmptyItem(0)] },
    ]);
  };

  const removeSection = (secIdx: number) => {
    if (sections.length <= 1) {
      onToast('Minimal harus ada 1 kategori dalam RAB.', 'error');
      return;
    }
    setSections((prev) => prev.filter((_, i) => i !== secIdx));
  };

  const addItemRow = (secIdx: number) => {
    setSections((prev) =>
      prev.map((sec, i) =>
        i === secIdx
          ? { ...sec, items: [...sec.items, createEmptyItem(sec.items.length)] }
          : sec
      )
    );
  };

  const updateItemField = (
    secIdx: number,
    itemIdx: number,
    field: keyof RabItem,
    value: string | number
  ) => {
    setSections((prev) =>
      prev.map((sec, sIdx) => {
        if (sIdx !== secIdx) return sec;
        const newItems = sec.items.map((it, iIdx) => {
          if (iIdx !== itemIdx) return it;
          const updated = { ...it, [field]: value };
          updated.total_price = (Number(updated.qty) || 0) * (Number(updated.unit_price) || 0);
          return updated;
        });
        return { ...sec, items: newItems };
      })
    );
  };

  const removeItemRow = (secIdx: number, itemIdx: number) => {
    setSections((prev) =>
      prev.map((sec, sIdx) => {
        if (sIdx !== secIdx) return sec;
        const filtered = sec.items.filter((_, idx) => idx !== itemIdx);
        return { ...sec, items: filtered.length > 0 ? filtered : [createEmptyItem(0)] };
      })
    );
  };

  const insertCatalogItem = (catItem: CatalogItem) => {
    if (catalogModalSectionIdx === null) return;
    setSections((prev) =>
      prev.map((sec, sIdx) => {
        if (sIdx !== catalogModalSectionIdx) return sec;
        const cleanedItems =
          sec.items.length === 1 && !sec.items[0].name.trim() ? [] : sec.items;
        const newItem: RabItem = {
          catalog_item_id: catItem.id,
          name: catItem.name,
          description: catItem.description,
          qty: 1,
          unit: catItem.unit,
          unit_price: catItem.unit_price,
          total_price: catItem.unit_price,
          sort_order: cleanedItems.length,
        };
        return { ...sec, items: [...cleanedItems, newItem] };
      })
    );
    setCatalogModalSectionIdx(null);
    setCatalogSearch('');
  };

  const handleSave = async (): Promise<RabDetail | null> => {
    if (!projectId) {
      onToast('Silakan pilih Pekerjaan / Proyek terlebih dahulu.', 'error');
      return null;
    }
    if (!title.trim()) {
      onToast('Judul RAB wajib diisi.', 'error');
      return null;
    }

    const cleanedSections = sections
      .map((sec, sIdx) => ({
        title: sec.title.trim() || `Kategori ${sIdx + 1}`,
        sort_order: sIdx,
        items: sec.items
          .filter((it) => it.name.trim() !== '')
          .map((it, iIdx) => ({
            ...it,
            qty: Number(it.qty) || 0,
            unit_price: Number(it.unit_price) || 0,
            total_price: (Number(it.qty) || 0) * (Number(it.unit_price) || 0),
            sort_order: iIdx,
          })),
      }))
      .filter((sec) => sec.items.length > 0);

    if (cleanedSections.length === 0) {
      onToast('Tambahkan minimal 1 item pekerjaan dengan nama yang terisi.', 'error');
      return null;
    }

    setSaving(true);
    try {
      const saved = await window.api.saveRab({
        id: currentId || undefined,
        rab_number: rabNumber,
        project_id: projectId,
        title,
        issue_date: issueDate,
        valid_until: validUntil,
        status,
        discount_type: discountType,
        discount_value: discountValue,
        tax_enabled: taxEnabled,
        tax_rate: taxRate,
        notes,
        terms,
        sections: cleanedSections,
      });
      setCurrentId(saved.id);
      setSavedDetail(saved);
      setRabNumber(saved.rab_number);
      setSections(saved.sections);
      onToast(`RAB ${saved.rab_number} berhasil disimpan.`);
      return saved;
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan RAB.', 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewPdf = async () => {
    const detail = await handleSave();
    if (!detail || !company) return;
    setPreviewHtml(buildRabHtml(detail, company));
  };

  const handleOpenConvert = async () => {
    const detail = await handleSave();
    if (!detail) return;
    setConvertOpen(true);
  };

  const handleQuickCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let targetClientId = quickClientId;
      if (!targetClientId && quickClientName.trim()) {
        const newClient = await window.api.createClient({ name: quickClientName.trim() });
        targetClientId = newClient.id;
      }
      if (!targetClientId || !quickProjectName.trim()) {
        onToast('Nama klien dan nama pekerjaan wajib diisi.', 'error');
        return;
      }
      const newProj = await window.api.createProject({
        name: quickProjectName.trim(),
        client_id: targetClientId,
        location: quickProjectLocation.trim(),
        status: 'Penawaran',
      });
      await loadReferenceData();
      setProjectId(newProj.id);
      if (!title.trim()) setTitle(`RAB ${newProj.name}`);
      setQuickProjectOpen(false);
      setQuickClientName('');
      setQuickProjectName('');
      setQuickProjectLocation('');
      onToast('Pekerjaan baru berhasil dibuat dan dipilih.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal membuat pekerjaan.', 'error');
    }
  };

  const filteredCatalog = catalog.filter((c) => {
    const q = catalogSearch.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  return (
    <div className="space-y-6 pb-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 bg-[#F8F9FB]/90 backdrop-blur-md py-3 -mx-2 px-2 border-b border-[#E6E9EF]">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('rabs')}
            className="w-10 h-10 rounded-full bg-white border border-[#E5E7EB] text-[#141517] hover:bg-slate-50 flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium tracking-tight text-[#141517]">
                {currentId ? `Edit RAB — ${rabNumber}` : 'Buat RAB Baru'}
              </h1>
              <StatusBadge status={status} />
            </div>
            <p className="text-xs text-[#6E7480]">
              Susun rincian barang &amp; jasa per kategori, lalu export PDF atau konversi ke Invoice.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePreviewPdf}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white border border-[#E5E7EB] text-[#141517] hover:bg-slate-50 text-xs font-medium shadow-sm"
          >
            <FileDown className="w-4 h-4" />
            Preview &amp; PDF
          </button>
          <button
            type="button"
            onClick={handleOpenConvert}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#DDF730] hover:brightness-95 text-[#141517] text-xs font-semibold shadow-sm"
          >
            <Receipt className="w-4 h-4" />
            Konversi ke Invoice
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#232528] hover:bg-[#141517] text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-[#DDF730]" />
            {saving ? 'Menyimpan...' : 'Simpan RAB'}
          </button>
        </div>
      </div>

      {/* Metadata Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor RAB</label>
            <input
              value={rabNumber}
              onChange={(e) => setRabNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">
                Pekerjaan / Proyek *
              </label>
              <button
                type="button"
                onClick={() => {
                  setQuickClientId(clients[0]?.id || 0);
                  setQuickProjectOpen(true);
                }}
                className="text-xs font-medium text-brand-600 hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Buat Proyek Baru Cepat
              </button>
            </div>
            <select
              value={projectId}
              onChange={(e) => {
                const pid = Number(e.target.value);
                setProjectId(pid);
                const found = projects.find((p) => p.id === pid);
                if (found && !currentId) setTitle(`RAB ${found.name}`);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value={0} disabled>
                -- Pilih Pekerjaan / Proyek --
              </option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.code}] {p.name} — {p.client_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Dokumen RAB *
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: RAB Instalasi CCTV 8 Titik & Jaringan Kantor"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal Terbit
            </label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Berlaku Hingga
            </label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700">Status RAB:</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RabStatus)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50"
            >
              {RAB_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          {savedDetail && savedDetail.linked_invoices.length > 0 && (
            <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
              Sudah terbit <strong>{savedDetail.linked_invoices.length} Invoice</strong> dengan
              total tertagih <strong>{formatRupiah(savedDetail.invoiced_total)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Sections Builder */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Rincian Anggaran per Kategori
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {CATALOG_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => addSection(cat)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-brand-500 hover:text-brand-700 text-slate-600 font-medium inline-flex items-center gap-1"
              >
                <FolderPlus className="w-3.5 h-3.5" />+ {cat.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {sections.map((sec, secIdx) => {
          const secSubtotal = sec.items.reduce(
            (sum, it) => sum + (Number(it.qty) || 0) * (Number(it.unit_price) || 0),
            0
          );
          const prefix = letters[secIdx] || String(secIdx + 1);

          return (
            <div
              key={secIdx}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
            >
              {/* Section Header */}
              <div className="px-4 py-3 bg-brand-50/70 border-b border-brand-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                  <span className="w-7 h-7 rounded-md bg-brand-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {prefix}
                  </span>
                  <input
                    value={sec.title}
                    onChange={(e) => updateSectionTitle(secIdx, e.target.value)}
                    placeholder="Nama Kategori (misal: Perangkat & Material)"
                    className="flex-1 bg-transparent font-bold text-sm text-brand-950 focus:bg-white focus:px-2 py-1 rounded border border-transparent focus:border-brand-400 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-brand-900">
                    Subtotal: {formatRupiah(secSubtotal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCatalogModalSectionIdx(secIdx)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-brand-200 text-brand-700 hover:bg-brand-100 text-xs font-medium"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Pilih Katalog
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSection(secIdx)}
                    title="Hapus Kategori"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                      <th className="px-3 py-2 w-10 text-center">#</th>
                      <th className="px-3 py-2">Uraian Barang / Jasa &amp; Spesifikasi</th>
                      <th className="px-3 py-2 w-24 text-center">Qty</th>
                      <th className="px-3 py-2 w-28">Satuan</th>
                      <th className="px-3 py-2 w-40 text-right">Harga Satuan (Rp)</th>
                      <th className="px-3 py-2 w-36 text-right">Jumlah</th>
                      <th className="px-3 py-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sec.items.map((item, itemIdx) => {
                      const rowTotal = (Number(item.qty) || 0) * (Number(item.unit_price) || 0);
                      return (
                        <tr key={itemIdx} className="align-top hover:bg-slate-50/60">
                          <td className="px-3 py-2.5 text-center text-xs text-slate-400">
                            {itemIdx + 1}
                          </td>
                          <td className="px-3 py-2 space-y-1">
                            <input
                              value={item.name}
                              onChange={(e) =>
                                updateItemField(secIdx, itemIdx, 'name', e.target.value)
                              }
                              placeholder="Nama barang / jasa..."
                              className="w-full px-2.5 py-1.5 text-sm font-medium border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
                            />
                            <input
                              value={item.description}
                              onChange={(e) =>
                                updateItemField(secIdx, itemIdx, 'description', e.target.value)
                              }
                              placeholder="Spesifikasi / keterangan tambahan (opsional)"
                              className="w-full px-2.5 py-1 text-xs text-slate-600 border border-transparent hover:border-slate-200 focus:border-brand-400 rounded-md focus:outline-none bg-slate-50/50 focus:bg-white"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={item.qty}
                              onChange={(e) =>
                                updateItemField(secIdx, itemIdx, 'qty', Number(e.target.value))
                              }
                              className="w-full px-2 py-1.5 text-sm text-center border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              list="rab-units"
                              value={item.unit}
                              onChange={(e) =>
                                updateItemField(secIdx, itemIdx, 'unit', e.target.value)
                              }
                              className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={0}
                              value={item.unit_price}
                              onChange={(e) =>
                                updateItemField(
                                  secIdx,
                                  itemIdx,
                                  'unit_price',
                                  Number(e.target.value)
                                )
                              }
                              className="w-full px-2.5 py-1.5 text-sm text-right border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-3 text-right text-sm font-semibold text-slate-800 whitespace-nowrap">
                            {formatRupiah(rowTotal)}
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => removeItemRow(secIdx, itemIdx)}
                              className="p-1 text-slate-300 hover:text-rose-600 rounded"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => addItemRow(secIdx)}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-800 inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Baris Item
                </button>
              </div>
            </div>
          );
        })}

        <datalist id="rab-units">
          {COMMON_UNITS.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </div>

      {/* Summary & Terms */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Pekerjaan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Estimasi waktu pengerjaan 3 hari kerja..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Syarat &amp; Ketentuan RAB
            </label>
            <textarea
              rows={4}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full px-3 py-2 text-xs leading-relaxed border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Subtotal</span>
            <span className="font-semibold text-slate-900">{formatRupiah(totals.subtotal)}</span>
          </div>

          {/* Discount */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <span className="text-sm text-slate-600">Diskon</span>
            <div className="flex items-center gap-1.5">
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'amount')}
                className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-slate-50"
              >
                <option value="amount">Rp</option>
                <option value="percent">%</option>
              </select>
              <input
                type="number"
                min={0}
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-28 px-2 py-1 text-sm text-right border border-slate-300 rounded-md"
              />
            </div>
          </div>
          {totals.discountAmount > 0 && (
            <div className="flex justify-between text-xs text-rose-600">
              <span>Potongan Diskon</span>
              <span>- {formatRupiah(totals.discountAmount)}</span>
            </div>
          )}

          {/* PPN */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={taxEnabled}
                onChange={(e) => setTaxEnabled(e.target.checked)}
                className="rounded border-slate-300 text-brand-600"
              />
              <span>PPN (%)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={100}
                disabled={!taxEnabled}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className="w-16 px-2 py-1 text-sm text-right border border-slate-300 rounded-md disabled:bg-slate-100"
              />
              <span className="text-sm font-medium text-slate-700 min-w-[90px] text-right">
                {formatRupiah(totals.taxAmount)}
              </span>
            </div>
          </div>

          {/* Grand Total */}
          <div className="pt-3 border-t-2 border-slate-200">
            <div className="flex justify-between items-center">
              <span className="text-base font-bold text-slate-900">GRAND TOTAL</span>
              <span className="text-xl font-extrabold text-brand-700">
                {formatRupiah(totals.grandTotal)}
              </span>
            </div>
            <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs italic text-slate-600">
              <strong>Terbilang:</strong> {terbilangRupiah(totals.grandTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* Catalog Picker Modal */}
      <Modal
        open={catalogModalSectionIdx !== null}
        title="Pilih Item dari Katalog Barang & Jasa"
        onClose={() => setCatalogModalSectionIdx(null)}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Cari nama perangkat, kabel, jasa..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {filteredCatalog.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => insertCatalogItem(item)}
                className="w-full px-4 py-3 text-left hover:bg-brand-50 flex items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                  <div className="text-xs text-slate-500">
                    {item.category} • {item.description || 'Tanpa keterangan'}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-bold text-brand-700">
                    {formatRupiah(item.unit_price)}
                  </div>
                  <div className="text-[11px] text-slate-400">/ {item.unit}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Quick Create Project Modal */}
      <Modal
        open={quickProjectOpen}
        title="Buat Pekerjaan / Proyek Cepat"
        onClose={() => setQuickProjectOpen(false)}
      >
        <form onSubmit={handleQuickCreateProject} className="space-y-4">
          {clients.length > 0 ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pilih Klien yang Ada
              </label>
              <select
                value={quickClientId}
                onChange={(e) => setQuickClientId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value={0}>-- Atau ketik klien baru di bawah --</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {quickClientId === 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Klien Baru *
              </label>
              <input
                required={quickClientId === 0}
                value={quickClientName}
                onChange={(e) => setQuickClientName(e.target.value)}
                placeholder="Contoh: PT Sejahtera Bersama"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Pekerjaan / Proyek *
            </label>
            <input
              required
              value={quickProjectName}
              onChange={(e) => setQuickProjectName(e.target.value)}
              placeholder="Contoh: Instalasi CCTV & Jaringan WiFi Gudang"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi</label>
            <input
              value={quickProjectLocation}
              onChange={(e) => setQuickProjectLocation(e.target.value)}
              placeholder="Opsional"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setQuickProjectOpen(false)}
              className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-brand-600 rounded-lg"
            >
              Buat &amp; Pilih Proyek
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview PDF Modal */}
      <PrintPreviewModal
        open={Boolean(previewHtml)}
        title={`Preview RAB — ${rabNumber}`}
        fileName={rabNumber || 'RAB-TECH-SOLUTION'}
        html={previewHtml || ''}
        onClose={() => setPreviewHtml(null)}
        onToast={onToast}
      />

      {/* Convert to Invoice Modal */}
      <ConvertToInvoiceModal
        open={convertOpen}
        rab={savedDetail}
        onClose={() => setConvertOpen(false)}
        onConverted={(inv) => {
          setConvertOpen(false);
          onNavigate('invoice-detail', { id: inv.id });
        }}
        onToast={onToast}
      />
    </div>
  );
}
