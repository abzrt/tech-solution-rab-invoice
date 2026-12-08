import React, { useEffect, useState } from 'react';
import { Receipt } from 'lucide-react';
import type { InvoiceBillingType, InvoiceDetail, RabDetail } from '../types/models';
import { addDaysIso, formatRupiah, todayIso } from '../utils/format';
import { Modal } from './UiPrimitives';

interface ConvertToInvoiceModalProps {
  open: boolean;
  rab: RabDetail | null;
  onClose: () => void;
  onConverted: (invoice: InvoiceDetail) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function ConvertToInvoiceModal({
  open,
  rab,
  onClose,
  onConverted,
  onToast,
}: ConvertToInvoiceModalProps) {
  const [mode, setMode] = useState<'full' | 'termin'>('termin');
  const [billingType, setBillingType] = useState<InvoiceBillingType>('DP');
  const [percentage, setPercentage] = useState(50);
  const [title, setTitle] = useState('');
  const [issueDate, setIssueDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState(addDaysIso(todayIso(), 14));
  const [includeTax, setIncludeTax] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!rab || !open) return;
    const invoiced = Number(rab.invoiced_total || 0);
    const hasPrevious = invoiced > 0;
    const remainingRatio =
      rab.grand_total > 0
        ? Math.max(0, Math.round(((rab.grand_total - invoiced) / rab.grand_total) * 100))
        : 100;

    if (hasPrevious && remainingRatio > 0 && remainingRatio < 100) {
      setMode('termin');
      setBillingType('Pelunasan');
      setPercentage(remainingRatio);
      setTitle(`Pelunasan (${remainingRatio}%) — ${rab.title}`);
    } else {
      setMode('termin');
      setBillingType('DP');
      setPercentage(50);
      setTitle(`Tagihan DP 50% — ${rab.title}`);
    }
    setIssueDate(todayIso());
    setDueDate(addDaysIso(todayIso(), 14));
    setIncludeTax(Boolean(rab.tax_enabled));
    setNotes(`Referensi RAB: ${rab.rab_number}`);
  }, [rab, open]);

  if (!rab) return null;

  const alreadyInvoiced = Number(rab.invoiced_total || 0);
  const remainingRab = Math.max(0, Number(rab.grand_total) - alreadyInvoiced);
  const netBeforeTax = Math.max(0, Number(rab.subtotal) - Number(rab.discount_amount));

  const previewBase =
    mode === 'full' ? netBeforeTax : Math.round((netBeforeTax * percentage) / 100);
  const previewTax = includeTax ? Math.round((previewBase * Number(rab.tax_rate || 11)) / 100) : 0;
  const previewTotal = previewBase + previewTax;

  const applyPreset = (type: InvoiceBillingType, pct: number) => {
    setMode('termin');
    setBillingType(type);
    setPercentage(pct);
    setTitle(`Tagihan ${type} ${pct}% — ${rab.title}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const invoice = await window.api.convertRabToInvoice({
        rab_id: rab.id,
        mode,
        billing_type: mode === 'full' ? 'Penuh' : billingType,
        billing_percentage: mode === 'full' ? 100 : percentage,
        title,
        issue_date: issueDate,
        due_date: dueDate,
        include_tax: includeTax,
        notes,
      });
      onToast(`Invoice ${invoice.invoice_number} berhasil dibuat dari RAB!`);
      onConverted(invoice);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mengonversi RAB.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Konversi RAB ke Invoice"
      subtitle={`Sumber: ${rab.rab_number} — ${rab.title}`}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* RAB Billing Progress Info */}
        <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
          <div>
            <div className="text-slate-500">Total Nilai RAB</div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">
              {formatRupiah(rab.grand_total)}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Sudah Ditagihkan</div>
            <div className="text-sm font-bold text-brand-700 mt-0.5">
              {formatRupiah(alreadyInvoiced)}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Sisa Belum Ditagih</div>
            <div className="text-sm font-bold text-emerald-700 mt-0.5">
              {formatRupiah(remainingRab)}
            </div>
          </div>
        </div>

        {/* Mode Selection */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setMode('full');
              setBillingType('Penuh');
              setPercentage(100);
              setTitle(`Tagihan Penuh — ${rab.title}`);
            }}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              mode === 'full'
                ? 'border-brand-600 bg-brand-50/70 ring-1 ring-brand-600'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="text-sm font-semibold text-slate-900">Tagihan Penuh (100%)</div>
            <div className="text-xs text-slate-500 mt-0.5">
              Salin semua rincian item &amp; kategori RAB langsung ke Invoice.
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('termin');
              if (billingType === 'Penuh') {
                setBillingType('DP');
                setPercentage(50);
                setTitle(`Tagihan DP 50% — ${rab.title}`);
              }
            }}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              mode === 'termin'
                ? 'border-brand-600 bg-brand-50/70 ring-1 ring-brand-600'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="text-sm font-semibold text-slate-900">Tagihan Termin / DP</div>
            <div className="text-xs text-slate-500 mt-0.5">
              Tagih sebagian nilai RAB (misal DP 50%, Termin 30%, Pelunasan).
            </div>
          </button>
        </div>

        {mode === 'termin' && (
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 mr-1">Preset Cepat:</span>
              <button
                type="button"
                onClick={() => applyPreset('DP', 50)}
                className="px-2.5 py-1 text-xs rounded-md bg-white border border-slate-300 hover:border-brand-500 font-medium"
              >
                DP 50%
              </button>
              <button
                type="button"
                onClick={() => applyPreset('DP', 30)}
                className="px-2.5 py-1 text-xs rounded-md bg-white border border-slate-300 hover:border-brand-500 font-medium"
              >
                DP 30%
              </button>
              <button
                type="button"
                onClick={() => applyPreset('Termin', 30)}
                className="px-2.5 py-1 text-xs rounded-md bg-white border border-slate-300 hover:border-brand-500 font-medium"
              >
                Termin 30%
              </button>
              <button
                type="button"
                onClick={() => applyPreset('Pelunasan', 50)}
                className="px-2.5 py-1 text-xs rounded-md bg-white border border-slate-300 hover:border-brand-500 font-medium"
              >
                Pelunasan 50%
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jenis Tagihan
                </label>
                <select
                  value={billingType}
                  onChange={(e) => setBillingType(e.target.value as InvoiceBillingType)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="DP">DP (Uang Muka)</option>
                  <option value="Termin">Termin</option>
                  <option value="Pelunasan">Pelunasan</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Persentase Tagihan (%)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={percentage}
                  onChange={(e) => {
                    const val = Math.min(100, Math.max(1, Number(e.target.value)));
                    setPercentage(val);
                    setTitle(`Tagihan ${billingType} ${val}% — ${rab.title}`);
                  }}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Invoice *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal Terbit
            </label>
            <input
              type="date"
              required
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal Jatuh Tempo
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={includeTax}
            onChange={(e) => setIncludeTax(e.target.checked)}
            className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>Kenakan PPN ({rab.tax_rate}%) pada Invoice ini</span>
        </label>

        {/* Estimated Invoice Total */}
        <div className="flex items-center justify-between bg-brand-900 text-white rounded-xl px-4 py-3.5">
          <div>
            <div className="text-xs text-brand-200">Estimasi Total Invoice Baru</div>
            {includeTax && (
              <div className="text-[11px] text-brand-300">
                DPP: {formatRupiah(previewBase)} + PPN: {formatRupiah(previewTax)}
              </div>
            )}
          </div>
          <div className="text-xl font-bold">{formatRupiah(previewTotal)}</div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm disabled:opacity-50"
          >
            <Receipt className="w-4 h-4" />
            {submitting ? 'Membuat Invoice...' : 'Terbitkan Invoice'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
