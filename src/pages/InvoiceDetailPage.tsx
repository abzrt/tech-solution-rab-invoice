import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileDown,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  COMMON_UNITS,
  type Client,
  type CompanyProfile,
  type InvoiceBillingType,
  type InvoiceDetail,
  type InvoiceItem,
  type InvoicePayment,
  type Project,
} from '../types/models';
import {
  addDaysIso,
  formatDateId,
  formatRupiah,
  terbilangRupiah,
  todayIso,
} from '../utils/format';
import { buildInvoiceHtml, buildKwitansiHtml } from '../utils/pdfTemplates';
import { Modal, StatusBadge } from '../components/UiPrimitives';
import PrintPreviewModal from '../components/PrintPreviewModal';

interface InvoiceDetailPageProps {
  invoiceId: number | null;
  onNavigate: (route: string, params?: Record<string, unknown>) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

function emptyInvoiceItem(idx: number): InvoiceItem {
  return {
    section_title: '',
    name: '',
    description: '',
    qty: 1,
    unit: 'Unit',
    unit_price: 0,
    total_price: 0,
    sort_order: idx,
  };
}

export default function InvoiceDetailPage({
  invoiceId,
  onNavigate,
  onToast,
}: InvoiceDetailPageProps) {
  const [currentId, setCurrentId] = useState<number | null>(invoiceId);
  const [detail, setDetail] = useState<InvoiceDetail | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [company, setCompany] = useState<CompanyProfile | null>(null);

  // Form fields
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [clientId, setClientId] = useState<number>(0);
  const [projectId, setProjectId] = useState<number | null>(null);
  const [rabId, setRabId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [billingType, setBillingType] = useState<InvoiceBillingType>('Penuh');
  const [billingPercentage, setBillingPercentage] = useState(100);
  const [issueDate, setIssueDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState(addDaysIso(todayIso(), 14));
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>('amount');
  const [discountValue, setDiscountValue] = useState(0);
  const [taxEnabled, setTaxEnabled] = useState(false);
  const [taxRate, setTaxRate] = useState(11);
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([emptyInvoiceItem(0)]);

  const [saving, setSaving] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    fileName: string;
    html: string;
  } | null>(null);

  // Payment Modal
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payDate, setPayDate] = useState(todayIso());
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState('Transfer Bank');
  const [payReference, setPayReference] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const hydrateDetail = (d: InvoiceDetail) => {
    setDetail(d);
    setCurrentId(d.id);
    setInvoiceNumber(d.invoice_number);
    setClientId(d.client_id);
    setProjectId(d.project_id);
    setRabId(d.rab_id);
    setTitle(d.title);
    setBillingType(d.billing_type);
    setBillingPercentage(d.billing_percentage);
    setIssueDate(d.issue_date);
    setDueDate(d.due_date);
    setDiscountType(d.discount_type);
    setDiscountValue(d.discount_value);
    setTaxEnabled(d.tax_enabled);
    setTaxRate(d.tax_rate);
    setNotes(d.notes);
    setTerms(d.terms);
    setItems(d.items.length > 0 ? d.items : [emptyInvoiceItem(0)]);
  };

  useEffect(() => {
    (async () => {
      const [cls, projs, comp] = await Promise.all([
        window.api.listClients(),
        window.api.listProjects(),
        window.api.getCompanyProfile(),
      ]);
      setClients(cls);
      setProjects(projs);
      setCompany(comp);

      if (invoiceId) {
        const d = await window.api.getInvoiceDetail(invoiceId);
        if (d) hydrateDetail(d);
      } else {
        const nextNum = await window.api.getNextInvoiceNumber(todayIso());
        setInvoiceNumber(nextNum);
        setTaxRate(comp.default_tax_rate ?? 11);
        setTerms(comp.default_invoice_terms || '');
        if (cls.length > 0) setClientId(cls[0].id);
      }
    })();
  }, [invoiceId]);

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, it) => sum + (Number(it.qty) || 0) * (Number(it.unit_price) || 0),
      0
    );
    const discountAmount =
      discountType === 'percent'
        ? Math.round((subtotal * Math.min(100, Math.max(0, discountValue))) / 100)
        : Math.min(subtotal, Math.max(0, discountValue));
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const taxAmount = taxEnabled ? Math.round((afterDiscount * taxRate) / 100) : 0;
    const grandTotal = afterDiscount + taxAmount;
    return { subtotal, discountAmount, taxAmount, grandTotal };
  }, [items, discountType, discountValue, taxEnabled, taxRate]);

  const updateItem = (idx: number, field: keyof InvoiceItem, value: string | number) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const next = { ...it, [field]: value };
        next.total_price = (Number(next.qty) || 0) * (Number(next.unit_price) || 0);
        return next;
      })
    );
  };

  const removeItem = (idx: number) => {
    setItems((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      return next.length > 0 ? next : [emptyInvoiceItem(0)];
    });
  };

  const handleSave = async (): Promise<InvoiceDetail | null> => {
    if (!clientId) {
      onToast('Silakan pilih Klien terlebih dahulu.', 'error');
      return null;
    }
    if (!title.trim()) {
      onToast('Judul Invoice wajib diisi.', 'error');
      return null;
    }
    const validItems = items
      .filter((it) => it.name.trim() !== '')
      .map((it, idx) => ({
        ...it,
        qty: Number(it.qty) || 0,
        unit_price: Number(it.unit_price) || 0,
        total_price: (Number(it.qty) || 0) * (Number(it.unit_price) || 0),
        sort_order: idx,
      }));
    if (validItems.length === 0) {
      onToast('Tambahkan minimal 1 item tagihan.', 'error');
      return null;
    }

    setSaving(true);
    try {
      const saved = await window.api.saveInvoice({
        id: currentId || undefined,
        invoice_number: invoiceNumber,
        rab_id: rabId,
        project_id: projectId,
        client_id: clientId,
        title,
        billing_type: billingType,
        billing_percentage: billingPercentage,
        issue_date: issueDate,
        due_date: dueDate,
        status: detail?.status || 'Belum Bayar',
        discount_type: discountType,
        discount_value: discountValue,
        tax_enabled: taxEnabled,
        tax_rate: taxRate,
        notes,
        terms,
        items: validItems,
      });
      hydrateDetail(saved);
      onToast(`Invoice ${saved.invoice_number} berhasil disimpan.`);
      return saved;
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan Invoice.', 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewPdf = async () => {
    const saved = await handleSave();
    if (!saved || !company) return;
    setPreviewDoc({
      title: `Preview Invoice — ${saved.invoice_number}`,
      fileName: saved.invoice_number,
      html: buildInvoiceHtml(saved, company),
    });
  };

  const handlePreviewKwitansi = async (payment?: InvoicePayment) => {
    const saved = detail || (await handleSave());
    if (!saved || !company) return;
    const fileLabel = payment
      ? `KWITANSI-${saved.invoice_number}-P${payment.id}`
      : `KWITANSI-${saved.invoice_number}`;
    setPreviewDoc({
      title: `Preview Kwitansi Pembayaran — ${saved.invoice_number}`,
      fileName: fileLabel,
      html: buildKwitansiHtml(saved, company, payment),
    });
  };

  const openPaymentModal = async () => {
    const saved = currentId ? detail : await handleSave();
    if (!saved) return;
    setPayDate(todayIso());
    setPayAmount(saved.remaining_amount > 0 ? saved.remaining_amount : saved.grand_total);
    setPayMethod('Transfer Bank');
    setPayReference('');
    setPayNotes('');
    setPayModalOpen(true);
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentId) return;
    try {
      const updated = await window.api.addInvoicePayment(currentId, {
        payment_date: payDate,
        amount: payAmount,
        method: payMethod,
        reference: payReference,
        notes: payNotes,
      });
      hydrateDetail(updated);
      setPayModalOpen(false);
      onToast('Pembayaran berhasil dicatat!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mencatat pembayaran.', 'error');
    }
  };

  const handleDeletePayment = async (paymentId: number) => {
    if (!window.confirm('Hapus catatan pembayaran ini?')) return;
    const updated = await window.api.deleteInvoicePayment(paymentId);
    hydrateDetail(updated);
    onToast('Pembayaran dihapus.');
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 bg-[#F8F9FB]/90 backdrop-blur-md py-3 -mx-2 px-2 border-b border-[#E6E9EF]">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('invoices')}
            className="w-10 h-10 rounded-full bg-white border border-[#E5E7EB] text-[#141517] hover:bg-slate-50 flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium tracking-tight text-[#141517]">
                {currentId ? `Invoice — ${invoiceNumber}` : 'Buat Invoice Baru'}
              </h1>
              {detail && <StatusBadge status={detail.status} />}
            </div>
            <p className="text-xs text-[#6E7480]">
              {detail?.rab_number
                ? `Terkait dengan RAB ${detail.rab_number} • Jenis: ${billingType}`
                : 'Kelola rincian tagihan, cetak PDF, dan catat pembayaran masuk.'}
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
          {detail && detail.paid_amount > 0 && (
            <button
              type="button"
              onClick={() => handlePreviewKwitansi()}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#829CAE] hover:bg-[#708b9e] text-white text-xs font-medium shadow-sm"
            >
              <FileCheck2 className="w-4 h-4" />
              Cetak Kwitansi
            </button>
          )}
          {(!detail || detail.remaining_amount > 0) && (
            <button
              type="button"
              onClick={openPaymentModal}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#DDF730] hover:brightness-95 text-[#141517] text-xs font-semibold shadow-sm"
            >
              <CreditCard className="w-4 h-4" />
              Catat Pembayaran
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#232528] hover:bg-[#141517] text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-[#DDF730]" />
            {saving ? 'Menyimpan...' : 'Simpan Invoice'}
          </button>
        </div>
      </div>

      {/* Payment Status Banner (if saved) */}
      {detail && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="text-xs text-slate-500">Total Tagihan</div>
            <div className="text-lg font-bold text-slate-900 mt-0.5">
              {formatRupiah(detail.grand_total)}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-sm">
            <div className="text-xs text-emerald-700">Sudah Dibayar</div>
            <div className="text-lg font-bold text-emerald-700 mt-0.5">
              {formatRupiah(detail.paid_amount)}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-sm">
            <div className="text-xs text-amber-700">Sisa Tagihan</div>
            <div className="text-lg font-bold text-amber-700 mt-0.5">
              {formatRupiah(detail.remaining_amount)}
            </div>
          </div>
        </div>
      )}

      {/* Header Fields */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor Invoice
            </label>
            <input
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Klien *</label>
            <select
              value={clientId}
              onChange={(e) => setClientId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pekerjaan (Opsional)
            </label>
            <select
              value={projectId || 0}
              onChange={(e) => {
                const val = Number(e.target.value);
                setProjectId(val > 0 ? val : null);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value={0}>-- Tidak Terhubung Proyek --</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.code}] {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Tagihan
            </label>
            <select
              value={billingType}
              onChange={(e) => setBillingType(e.target.value as InvoiceBillingType)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="Penuh">Penuh (100%)</option>
              <option value="DP">DP (Uang Muka)</option>
              <option value="Termin">Termin</option>
              <option value="Pelunasan">Pelunasan</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Invoice *
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Tagihan DP 50% Pekerjaan Instalasi CCTV"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
              Jatuh Tempo
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">Rincian Item Invoice</h2>
          <button
            type="button"
            onClick={() => setItems((prev) => [...prev, emptyInvoiceItem(prev.length)])}
            className="text-xs font-semibold text-brand-600 hover:text-brand-800 inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Baris
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                <th className="px-3 py-2 w-10 text-center">#</th>
                <th className="px-3 py-2">Deskripsi Item / Tagihan</th>
                <th className="px-3 py-2 w-24 text-center">Qty</th>
                <th className="px-3 py-2 w-28">Satuan</th>
                <th className="px-3 py-2 w-40 text-right">Harga Satuan (Rp)</th>
                <th className="px-3 py-2 w-36 text-right">Total</th>
                <th className="px-3 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it, idx) => {
                const rowTotal = (Number(it.qty) || 0) * (Number(it.unit_price) || 0);
                return (
                  <tr key={idx} className="align-top">
                    <td className="px-3 py-2.5 text-center text-xs text-slate-400">{idx + 1}</td>
                    <td className="px-3 py-2 space-y-1">
                      <input
                        value={it.name}
                        onChange={(e) => updateItem(idx, 'name', e.target.value)}
                        placeholder="Deskripsi barang / jasa / termin..."
                        className="w-full px-2.5 py-1.5 text-sm font-medium border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
                      />
                      <input
                        value={it.description}
                        onChange={(e) => updateItem(idx, 'description', e.target.value)}
                        placeholder="Keterangan tambahan / referensi RAB (opsional)"
                        className="w-full px-2.5 py-1 text-xs text-slate-600 border border-transparent hover:border-slate-200 focus:border-brand-400 rounded-md bg-slate-50/50 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={it.qty}
                        onChange={(e) => updateItem(idx, 'qty', Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-sm text-center border border-slate-200 rounded-md"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        list="inv-units"
                        value={it.unit}
                        onChange={(e) => updateItem(idx, 'unit', e.target.value)}
                        className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-md"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        value={it.unit_price}
                        onChange={(e) => updateItem(idx, 'unit_price', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-sm text-right border border-slate-200 rounded-md"
                      />
                    </td>
                    <td className="px-3 py-3 text-right text-sm font-semibold text-slate-800 whitespace-nowrap">
                      {formatRupiah(rowTotal)}
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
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
        <datalist id="inv-units">
          {COMMON_UNITS.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </div>

      {/* Totals & Payment History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          {/* Payment History Card */}
          {detail && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Riwayat Pembayaran ({detail.payments.length})
                </div>
                {detail.remaining_amount > 0 && (
                  <button
                    type="button"
                    onClick={openPaymentModal}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    + Catat Pembayaran
                  </button>
                )}
              </div>
              {detail.payments.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Belum ada pembayaran tercatat untuk invoice ini.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {detail.payments.map((pay) => (
                    <div
                      key={pay.id}
                      className="px-5 py-3 flex items-center justify-between text-sm"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          {formatRupiah(pay.amount)}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            • {pay.method}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          {formatDateId(pay.payment_date)}
                          {pay.reference ? ` • Ref: ${pay.reference}` : ''}
                          {pay.notes ? ` • ${pay.notes}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handlePreviewKwitansi(pay)}
                          title="Cetak Kwitansi Pembayaran Ini"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          Kwitansi
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePayment(pay.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Notes & Terms */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ketentuan Pembayaran
              </label>
              <textarea
                rows={3}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Totals Box */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 h-fit">
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Subtotal</span>
            <span className="font-semibold text-slate-900">{formatRupiah(totals.subtotal)}</span>
          </div>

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

          <div className="pt-3 border-t-2 border-slate-200">
            <div className="flex justify-between items-center">
              <span className="text-base font-bold text-slate-900">TOTAL TAGIHAN</span>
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

      {/* Add Payment Modal */}
      <Modal
        open={payModalOpen}
        title="Catat Pembayaran Masuk"
        subtitle={`Invoice ${invoiceNumber}`}
        onClose={() => setPayModalOpen(false)}
      >
        <form onSubmit={handleAddPayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Bayar *
              </label>
              <input
                type="date"
                required
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nominal Pembayaran (Rp) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Metode Pembayaran
              </label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="Tunai / Cash">Tunai / Cash</option>
                <option value="QRIS">QRIS</option>
                <option value="Giro / Cek">Giro / Cek</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                No. Referensi / Bukti Transfer
              </label>
              <input
                value={payReference}
                onChange={(e) => setPayReference(e.target.value)}
                placeholder="Opsional"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              placeholder="Contoh: Transfer via BCA a/n ..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPayModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
            >
              Simpan Pembayaran
            </button>
          </div>
        </form>
      </Modal>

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
