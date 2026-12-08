import React, { useEffect, useState } from 'react';
import {
  Building2,
  Database,
  Download,
  Image as ImageIcon,
  Palette,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CompanyProfile, DbInfo } from '../types/models';
import { formatBytes } from '../utils/format';
import { buildDefaultTechSolutionLogo, PDF_THEME_PRESETS } from '../utils/defaultLogo';

interface SettingsPageProps {
  onToast: (msg: string, type?: 'success' | 'error') => void;
  onCompanyUpdated: (company: CompanyProfile) => void;
}

export default function SettingsPage({ onToast, onCompanyUpdated }: SettingsPageProps) {
  const [form, setForm] = useState<CompanyProfile | null>(null);
  const [dbInfo, setDbInfo] = useState<DbInfo | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [comp, info] = await Promise.all([
      window.api.getCompanyProfile(),
      window.api.getDbInfo(),
    ]);
    setForm(comp);
    setDbInfo(info);
  };

  useEffect(() => {
    load();
  }, []);

  if (!form) {
    return <div className="p-8 text-sm text-slate-500">Memuat pengaturan...</div>;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await window.api.updateCompanyProfile(form);
      setForm(updated);
      onCompanyUpdated(updated);
      onToast('Pengaturan perusahaan TECH SOLUTION berhasil disimpan.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePickImage = async (field: 'logo_data' | 'avatar_data' | 'signature_data') => {
    const res = await window.api.pickImage();
    if (!res.canceled && res.dataUrl) {
      setForm({ ...form, [field]: res.dataUrl });
    }
  };

  const handleBackup = async () => {
    try {
      const res = await window.api.backupDatabase();
      if (!res.canceled) {
        onToast(`Database berhasil dibackup ke: ${res.filePath}`);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal backup database.', 'error');
    }
  };

  const handleRestore = async () => {
    if (
      !window.confirm(
        'Restore database akan menggantikan seluruh data saat ini dengan file backup yang dipilih. Lanjutkan?'
      )
    )
      return;
    try {
      const res = await window.api.restoreDatabase();
      if (!res.canceled) {
        await load();
        onToast('Database berhasil di-restore! Seluruh data telah diperbarui.');
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal restore database.', 'error');
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-5xl">
      <div className="pt-1">
        <h1 className="text-[34px] leading-none font-normal tracking-[-0.025em] text-[#141517]">
          Pengaturan TECH SOLUTION
        </h1>
        <p className="text-xs text-[#6E7480] mt-2">
          Atur identitas kop dokumen RAB &amp; Invoice, logo, tanda tangan, rekening bank, serta
          backup database lokal.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identity */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800 pb-2 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-brand-600" />
            Identitas Perusahaan (Kop Surat PDF)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Perusahaan *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tagline / Bidang Usaha
              </label>
              <input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap
            </label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Telepon / WhatsApp
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Website</label>
              <input
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NPWP (Opsional)
              </label>
              <input
                value={form.npwp}
                onChange={(e) => setForm({ ...form, npwp: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Logo, Profile Avatar & Signature */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800 pb-2 border-b border-slate-100">
            <ImageIcon className="w-4 h-4 text-brand-600" />
            Logo Perusahaan, Foto Profil &amp; Tanda Tangan / Stempel
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Logo TECH SOLUTION (Kiri Atas &amp; Kop PDF)
              </label>
              <div className="flex items-center gap-3">
                <div className="w-20 h-20 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {form.logo_data ? (
                    <img
                      src={form.logo_data}
                      alt="Logo"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <span className="text-[11px] text-slate-400">Belum ada</span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePickImage('logo_data')}
                    className="px-3 py-1.5 text-xs font-medium bg-brand-50 text-brand-700 hover:bg-brand-100 rounded-lg border border-brand-200"
                  >
                    Upload Logo
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        logo_data: buildDefaultTechSolutionLogo(form.pdf_theme_color || '#1e3a8a'),
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg"
                  >
                    <Sparkles className="w-3 h-3" />
                    Logo Default
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Foto Profil (Avatar Pojok Kanan Atas)
              </label>
              <div className="flex items-center gap-3">
                <div className="w-20 h-20 rounded-full border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {form.avatar_data ? (
                    <img
                      src={form.avatar_data}
                      alt="Foto Profil"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] text-slate-400 text-center px-2">Default Inisial</span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePickImage('avatar_data')}
                    className="px-3 py-1.5 text-xs font-medium bg-[#232528] text-white hover:bg-[#141517] rounded-lg"
                  >
                    Ganti Foto Profil
                  </button>
                  {form.avatar_data && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, avatar_data: '' })}
                      className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus Foto
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Tanda Tangan &amp; Stempel (PNG)
              </label>
              <div className="flex items-center gap-3">
                <div className="w-24 h-20 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {form.signature_data ? (
                    <img
                      src={form.signature_data}
                      alt="TTD"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <span className="text-[11px] text-slate-400">Belum ada</span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePickImage('signature_data')}
                    className="px-3 py-1.5 text-xs font-medium bg-brand-50 text-brand-700 hover:bg-brand-100 rounded-lg border border-brand-200"
                  >
                    Upload TTD
                  </button>
                  {form.signature_data && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, signature_data: '' })}
                      className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus TTD
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Penandatangan
              </label>
              <input
                value={form.signer_name}
                onChange={(e) => setForm({ ...form, signer_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jabatan</label>
              <input
                value={form.signer_title}
                onChange={(e) => setForm({ ...form, signer_title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* PDF Theme Color */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800 pb-2 border-b border-slate-100">
            <Palette className="w-4 h-4 text-brand-600" />
            Warna Tema Kop PDF (RAB, Invoice, Kwitansi, Surat Jalan &amp; BAST)
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {PDF_THEME_PRESETS.map((preset) => {
              const selected = (form.pdf_theme_color || '#1e3a8a').toLowerCase() === preset.color.toLowerCase();
              return (
                <button
                  key={preset.color}
                  type="button"
                  onClick={() => setForm({ ...form, pdf_theme_color: preset.color })}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
                    selected
                      ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/10 shrink-0"
                    style={{ backgroundColor: preset.color }}
                  />
                  <span>{preset.name}</span>
                </button>
              );
            })}

            <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium cursor-pointer">
              <input
                type="color"
                value={form.pdf_theme_color || '#1e3a8a'}
                onChange={(e) => setForm({ ...form, pdf_theme_color: e.target.value })}
                className="w-6 h-6 p-0 border-0 rounded cursor-pointer"
              />
              <span>Warna Custom ({form.pdf_theme_color || '#1e3a8a'})</span>
            </label>
          </div>
        </div>

        {/* Bank & Document Numbering */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="text-sm font-bold text-slate-800 pb-2 border-b border-slate-100">
            Rekening Bank &amp; Format Penomoran
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Bank</label>
              <input
                value={form.bank_name}
                onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                placeholder="Bank BCA / Mandiri / BRI"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Rekening
              </label>
              <input
                value={form.bank_account_number}
                onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Atas Nama</label>
              <input
                value={form.bank_account_holder}
                onChange={(e) => setForm({ ...form, bank_account_holder: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prefix Nomor RAB
              </label>
              <input
                value={form.rab_prefix}
                onChange={(e) => setForm({ ...form, rab_prefix: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Hasil: {form.rab_prefix}/2026/12/0001
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prefix Nomor Invoice
              </label>
              <input
                value={form.invoice_prefix}
                onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Hasil: {form.invoice_prefix}/2026/12/0001
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tarif PPN Default (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.default_tax_rate}
                onChange={(e) => setForm({ ...form, default_tax_rate: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prefix Surat Jalan
              </label>
              <input
                value={form.sj_prefix || 'SJ/TS'}
                onChange={(e) => setForm({ ...form, sj_prefix: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prefix BAST
              </label>
              <input
                value={form.bast_prefix || 'BAST/TS'}
                onChange={(e) => setForm({ ...form, bast_prefix: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prefix Kwitansi
              </label>
              <input
                value={form.kwitansi_prefix || 'KWT/TS'}
                onChange={(e) => setForm({ ...form, kwitansi_prefix: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Syarat &amp; Ketentuan RAB
              </label>
              <textarea
                rows={4}
                value={form.default_rab_terms}
                onChange={(e) => setForm({ ...form, default_rab_terms: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Ketentuan Pembayaran Invoice
              </label>
              <textarea
                rows={4}
                value={form.default_invoice_terms}
                onChange={(e) => setForm({ ...form, default_invoice_terms: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </div>
      </form>

      {/* Database Backup & Restore */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 pb-2 border-b border-slate-100">
          <Database className="w-4 h-4 text-brand-600" />
          Database Lokal (SQLite) — Backup &amp; Restore
        </div>

        {dbInfo && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-600 space-y-1">
            <div>
              <strong>Lokasi File:</strong>{' '}
              <span className="font-mono text-slate-800">{dbInfo.path}</span>
            </div>
            <div>
              <strong>Ukuran Database:</strong> {formatBytes(dbInfo.sizeBytes)}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Backup Database (.db)
          </button>
          <button
            type="button"
            onClick={handleRestore}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium"
          >
            <Upload className="w-4 h-4" />
            Restore Database (.db)
          </button>
        </div>
      </div>
    </div>
  );
}
