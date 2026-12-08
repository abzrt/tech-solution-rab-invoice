import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ClipboardCheck,
  Edit2,
  FileDown,
  FileSpreadsheet,
  Plus,
  Save,
  Search,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  COMMON_UNITS,
  type Client,
  type CompanyProfile,
  type DeliveryDetail,
  type DeliveryDocType,
  type DeliveryDocument,
  type DeliveryItem,
  type Project,
  type RabDocument,
} from '../types/models';
import { formatDateId, todayIso } from '../utils/format';
import { buildBastHtml, buildSuratJalanHtml } from '../utils/pdfTemplates';
import { EmptyState, Modal, StatusBadge } from '../components/UiPrimitives';
import PrintPreviewModal from '../components/PrintPreviewModal';

interface DeliveriesPageProps {
  initialDeliveryId?: number | null;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

function emptyDeliveryItem(idx: number, docType: DeliveryDocType): DeliveryItem {
  return {
    name: '',
    description: '',
    qty: 1,
    unit: 'Unit',
    condition_note: docType === 'BAST' ? 'Terpasang & Berfungsi Baik' : 'Baik & Lengkap',
    sort_order: idx,
  };
}

export default function DeliveriesPage({ initialDeliveryId, onToast }: DeliveriesPageProps) {
  const [docs, setDocs] = useState<DeliveryDocument[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [rabs, setRabs] = useState<RabDocument[]>([]);
  const [company, setCompany] = useState<CompanyProfile | null>(null);

  const [typeFilter, setTypeFilter] = useState<'ALL' | DeliveryDocType>('ALL');
  const [search, setSearch] = useState('');

  // Editor state
  const [editing, setEditing] = useState(false);
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [docType, setDocType] = useState<DeliveryDocType>('SURAT_JALAN');
  const [docNumber, setDocNumber] = useState('');
  const [clientId, setClientId] = useState(0);
  const [projectId, setProjectId] = useState<number | null>(null);
  const [rabId, setRabId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [docDate, setDocDate] = useState(todayIso());
  const [location, setLocation] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientTitle, setRecipientTitle] = useState('');
  const [courierName, setCourierName] = useState('Tim Teknisi TECH SOLUTION');
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [workSummary, setWorkSummary] = useState('');
  const [warrantyNotes, setWarrantyNotes] = useState(
    'Garansi perangkat mengikuti ketentuan distributor resmi dan garansi instalasi/pekerjaan berlaku selama 30 hari kalender sejak tanggal BAST ditandatangani.'
  );
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'Draft' | 'Selesai'>('Draft');
  const [items, setItems] = useState<DeliveryItem[]>([]);

  const [saving, setSaving] = useState(false);
  const [fromRabModalOpen, setFromRabModalOpen] = useState(false);
  const [fromRabType, setFromRabType] = useState<DeliveryDocType>('SURAT_JALAN');
  const [selectedRabId, setSelectedRabId] = useState<number>(0);

  const [previewState, setPreviewState] = useState<{
    title: string;
    fileName: string;
    html: string;
  } | null>(null);

  const loadAll = async () => {
    const [dList, cls, projs, rabList, comp] = await Promise.all([
      window.api.listDeliveries(),
      window.api.listClients(),
      window.api.listProjects(),
      window.api.listRabs(),
      window.api.getCompanyProfile(),
    ]);
    setDocs(dList);
    setClients(cls);
    setProjects(projs);
    setRabs(rabList);
    setCompany(comp);
  };

  useEffect(() => {
    loadAll().then(async () => {
      if (initialDeliveryId) {
        const detail = await window.api.getDeliveryDetail(initialDeliveryId);
        if (detail) hydrateEditor(detail);
      }
    });
  }, [initialDeliveryId]);

  const hydrateEditor = (d: DeliveryDetail) => {
    setCurrentId(d.id);
    setDocType(d.doc_type);
    setDocNumber(d.doc_number);
    setClientId(d.client_id);
    setProjectId(d.project_id);
    setRabId(d.rab_id);
    setTitle(d.title);
    setDocDate(d.doc_date);
    setLocation(d.location);
    setRecipientName(d.recipient_name);
    setRecipientTitle(d.recipient_title);
    setCourierName(d.courier_name);
    setVehicleInfo(d.vehicle_info);
    setWorkSummary(d.work_summary);
    setWarrantyNotes(d.warranty_notes);
    setNotes(d.notes);
    setStatus(d.status);
    setItems(d.items.length > 0 ? d.items : [emptyDeliveryItem(0, d.doc_type)]);
    setEditing(true);
  };

  const openNew = async (type: DeliveryDocType) => {
    const nextNum = await window.api.getNextDeliveryNumber(type, todayIso());
    setCurrentId(null);
    setDocType(type);
    setDocNumber(nextNum);
    setClientId(clients[0]?.id || 0);
    setProjectId(null);
    setRabId(null);
    setTitle(type === 'BAST' ? 'BAST Pekerjaan Instalasi' : 'Pengiriman Perangkat & Material');
    setDocDate(todayIso());
    setLocation('');
    setRecipientName('');
    setRecipientTitle(type === 'BAST' ? 'Perwakilan Klien' : 'Penerima Barang');
    setCourierName('Tim Teknisi TECH SOLUTION');
    setVehicleInfo('');
    setWorkSummary('');
    setWarrantyNotes(
      'Garansi perangkat mengikuti ketentuan distributor resmi dan garansi instalasi/pekerjaan berlaku selama 30 hari kalender sejak tanggal BAST ditandatangani.'
    );
    setNotes('');
    setStatus('Draft');
    setItems([emptyDeliveryItem(0, type)]);
    setEditing(true);
  };

  const openEdit = async (id: number) => {
    const detail = await window.api.getDeliveryDetail(id);
    if (detail) hydrateEditor(detail);
  };

  const handleCreateFromRab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRabId) {
      onToast('Silakan pilih RAB terlebih dahulu.', 'error');
      return;
    }
    try {
      const created = await window.api.createDeliveryFromRab(selectedRabId, fromRabType);
      setFromRabModalOpen(false);
      await loadAll();
      hydrateEditor(created);
      onToast(
        `${fromRabType === 'BAST' ? 'BAST' : 'Surat Jalan'} ${created.doc_number} berhasil dibuat dari RAB!`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal membuat dokumen dari RAB.', 'error');
    }
  };

  const handleSave = async (): Promise<DeliveryDetail | null> => {
    if (!clientId) {
      onToast('Silakan pilih Klien terlebih dahulu.', 'error');
      return null;
    }
    if (!title.trim()) {
      onToast('Judul dokumen wajib diisi.', 'error');
      return null;
    }
    const validItems = items
      .filter((it) => it.name.trim() !== '')
      .map((it, idx) => ({ ...it, sort_order: idx }));
    if (validItems.length === 0) {
      onToast('Tambahkan minimal 1 item barang / pekerjaan.', 'error');
      return null;
    }

    setSaving(true);
    try {
      const saved = await window.api.saveDelivery({
        id: currentId || undefined,
        doc_type: docType,
        doc_number: docNumber,
        project_id: projectId,
        rab_id: rabId,
        client_id: clientId,
        title,
        doc_date: docDate,
        location,
        recipient_name: recipientName,
        recipient_title: recipientTitle,
        courier_name: courierName,
        vehicle_info: vehicleInfo,
        work_summary: workSummary,
        warranty_notes: warrantyNotes,
        notes,
        status,
        items: validItems,
      });
      hydrateEditor(saved);
      await loadAll();
      onToast(`Dokumen ${saved.doc_number} berhasil disimpan.`);
      return saved;
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan dokumen.', 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewPdf = async () => {
    const saved = await handleSave();
    if (!saved || !company) return;
    const html =
      saved.doc_type === 'BAST'
        ? buildBastHtml(saved, company)
        : buildSuratJalanHtml(saved, company);
    setPreviewState({
      title: `Preview ${saved.doc_type === 'BAST' ? 'BAST' : 'Surat Jalan'} — ${saved.doc_number}`,
      fileName: saved.doc_number,
      html,
    });
  };

  const handleDelete = async (doc: DeliveryDocument) => {
    if (!window.confirm(`Hapus dokumen "${doc.doc_number}"?`)) return;
    await window.api.deleteDelivery(doc.id);
    onToast('Dokumen berhasil dihapus.');
    await loadAll();
  };

  if (editing) {
    const isBast = docType === 'BAST';
    return (
      <div className="space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 bg-[#F8F9FB]/90 backdrop-blur-md py-3 -mx-2 px-2 border-b border-[#E6E9EF]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setEditing(false)}
              className="w-10 h-10 rounded-full bg-white border border-[#E5E7EB] text-[#141517] hover:bg-slate-50 flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-medium tracking-tight text-[#141517]">
                  {isBast ? 'Editor BAST (Berita Acara Serah Terima)' : 'Editor Surat Jalan'}
                </h1>
                <StatusBadge status={status} />
              </div>
              <p className="text-xs text-[#6E7480] font-mono">{docNumber}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#232528] hover:bg-[#141517] text-white text-xs font-semibold shadow-sm disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-[#DDF730]" />
              {saving ? 'Menyimpan...' : 'Simpan Dokumen'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Dokumen
              </label>
              <input
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                value={docDate}
                onChange={(e) => setDocDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Dokumen *
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'Draft' | 'Selesai')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Draft">Draft</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lokasi Pengiriman / Pekerjaan
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Alamat lokasi proyek / pengiriman"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Penerima (Pihak Klien)
              </label>
              <input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Nama PIC penerima"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isBast ? 'Jabatan Penerima (Klien)' : 'Pengirim / Teknisi TECH SOLUTION'}
              </label>
              {isBast ? (
                <input
                  value={recipientTitle}
                  onChange={(e) => setRecipientTitle(e.target.value)}
                  placeholder="IT Manager / Kepala Bagian"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              ) : (
                <input
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              )}
            </div>
          </div>

          {!isBast && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kendaraan / No. Polisi (Opsional)
                </label>
                <input
                  value={vehicleInfo}
                  onChange={(e) => setVehicleInfo(e.target.value)}
                  placeholder="Contoh: Mobil Operasional B 1234 XYZ"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Pengiriman
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {isBast && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ringkasan Hasil Pekerjaan
                </label>
                <textarea
                  rows={3}
                  value={workSummary}
                  onChange={(e) => setWorkSummary(e.target.value)}
                  placeholder="Ringkasan penyelesaian & pengujian sistem..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ketentuan Garansi
                </label>
                <textarea
                  rows={3}
                  value={warrantyNotes}
                  onChange={(e) => setWarrantyNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}
        </div>

        {/* Items */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">
              {isBast
                ? 'Daftar Pekerjaan / Perangkat yang Diserahterimakan'
                : 'Daftar Barang / Perangkat yang Dikirim'}
            </h2>
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [...prev, emptyDeliveryItem(prev.length, docType)])
              }
              className="text-xs font-semibold text-brand-600 hover:text-brand-800 inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Baris
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="px-3 py-2 w-10 text-center">#</th>
                  <th className="px-3 py-2">Nama Barang / Uraian Pekerjaan</th>
                  <th className="px-3 py-2 w-24 text-center">Qty</th>
                  <th className="px-3 py-2 w-28">Satuan</th>
                  <th className="px-3 py-2 w-56">
                    {isBast ? 'Status / Hasil Uji' : 'Kondisi / Keterangan'}
                  </th>
                  <th className="px-3 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it, idx) => (
                  <tr key={idx} className="align-top">
                    <td className="px-3 py-2.5 text-center text-xs text-slate-400">{idx + 1}</td>
                    <td className="px-3 py-2 space-y-1">
                      <input
                        value={it.name}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                          )
                        }
                        placeholder="Nama perangkat / pekerjaan..."
                        className="w-full px-2.5 py-1.5 text-sm font-medium border border-slate-200 rounded-md"
                      />
                      <input
                        value={it.description}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, description: e.target.value } : row
                            )
                          )
                        }
                        placeholder="Serial number / spesifikasi (opsional)"
                        className="w-full px-2.5 py-1 text-xs text-slate-600 border border-transparent hover:border-slate-200 rounded-md bg-slate-50/50"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={it.qty}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, qty: Number(e.target.value) } : row
                            )
                          )
                        }
                        className="w-full px-2 py-1.5 text-sm text-center border border-slate-200 rounded-md"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        list="del-units"
                        value={it.unit}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, unit: e.target.value } : row))
                          )
                        }
                        className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-md"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={it.condition_note}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, condition_note: e.target.value } : row
                            )
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md"
                      />
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) => {
                            const next = prev.filter((_, i) => i !== idx);
                            return next.length > 0 ? next : [emptyDeliveryItem(0, docType)];
                          })
                        }
                        className="p-1 text-slate-300 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <datalist id="del-units">
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>

        <PrintPreviewModal
          open={Boolean(previewState)}
          title={previewState?.title || ''}
          fileName={previewState?.fileName || 'DOKUMEN-TECH-SOLUTION'}
          html={previewState?.html || ''}
          onClose={() => setPreviewState(null)}
          onToast={onToast}
        />
      </div>
    );
  }

  // List View
  const filtered = docs.filter((d) => {
    const matchType = typeFilter === 'ALL' || d.doc_type === typeFilter;
    const q = search.toLowerCase();
    const matchQ =
      d.doc_number.toLowerCase().includes(q) ||
      d.title.toLowerCase().includes(q) ||
      (d.client_name || '').toLowerCase().includes(q) ||
      (d.rab_number || '').toLowerCase().includes(q);
    return matchType && matchQ;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div>
          <h1 className="text-[34px] leading-none font-normal tracking-[-0.025em] text-[#141517]">
            Surat Jalan &amp; BAST
          </h1>
          <p className="text-xs text-[#6E7480] mt-2">
            Buat Surat Jalan pengiriman perangkat dan Berita Acara Serah Terima (BAST) langsung dari
            RAB atau mandiri.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setSelectedRabId(rabs[0]?.id || 0);
              setFromRabType('SURAT_JALAN');
              setFromRabModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#DDF730] hover:brightness-95 text-[#141517] text-xs font-semibold shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Buat dari RAB
          </button>
          <button
            onClick={() => openNew('SURAT_JALAN')}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#232528] hover:bg-[#141517] text-white text-xs font-semibold shadow-sm"
          >
            <Truck className="w-4 h-4 text-[#DDF730]" />+ Surat Jalan
          </button>
          <button
            onClick={() => openNew('BAST')}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white border border-[#E5E7EB] hover:bg-slate-50 text-[#141517] text-xs font-medium shadow-sm"
          >
            <ClipboardCheck className="w-4 h-4" />+ BAST
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg bg-white border border-slate-300 p-0.5">
          {(
            [
              ['ALL', 'Semua'],
              ['SURAT_JALAN', 'Surat Jalan'],
              ['BAST', 'BAST'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTypeFilter(key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                typeFilter === key
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor dokumen, judul, klien, RAB..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Truck className="w-6 h-6" />}
          title="Belum ada Surat Jalan atau BAST"
          description="Anda dapat menyalin daftar barang & pekerjaan langsung dari RAB yang sudah ada untuk membuat Surat Jalan atau BAST."
          action={
            <button
              onClick={() => openNew('SURAT_JALAN')}
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium"
            >
              + Buat Surat Jalan Pertama
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="px-4 py-3">Jenis &amp; Nomor</th>
                <th className="px-4 py-3">Judul &amp; Ref. RAB</th>
                <th className="px-4 py-3">Klien</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                        doc.doc_type === 'BAST'
                          ? 'bg-purple-50 text-purple-700'
                          : 'bg-sky-50 text-sky-700'
                      }`}
                    >
                      {doc.doc_type === 'BAST' ? 'BAST' : 'SURAT JALAN'}
                    </span>
                    <div className="font-mono text-xs font-semibold text-slate-800 mt-1">
                      {doc.doc_number}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => openEdit(doc.id)}
                      className="text-left font-semibold text-slate-900 hover:text-brand-600"
                    >
                      {doc.title}
                    </button>
                    {doc.rab_number && (
                      <div className="text-xs font-mono text-slate-400">Ref: {doc.rab_number}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{doc.client_name}</div>
                    {doc.recipient_name && (
                      <div className="text-xs text-slate-500">PIC: {doc.recipient_name}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{formatDateId(doc.doc_date)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={doc.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openEdit(doc.id)}
                        title="Edit / Cetak PDF"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(doc)}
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

      {/* Modal Buat dari RAB */}
      <Modal
        open={fromRabModalOpen}
        title="Buat Surat Jalan / BAST dari RAB"
        subtitle="Semua item perangkat & pekerjaan dari RAB akan disalin otomatis."
        onClose={() => setFromRabModalOpen(false)}
      >
        <form onSubmit={handleCreateFromRab} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFromRabType('SURAT_JALAN')}
              className={`p-3 rounded-xl border text-left ${
                fromRabType === 'SURAT_JALAN'
                  ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                  : 'border-slate-200'
              }`}
            >
              <div className="font-semibold text-sm text-slate-900">Surat Jalan</div>
              <div className="text-xs text-slate-500">Bukti pengiriman perangkat &amp; material</div>
            </button>
            <button
              type="button"
              onClick={() => setFromRabType('BAST')}
              className={`p-3 rounded-xl border text-left ${
                fromRabType === 'BAST'
                  ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                  : 'border-slate-200'
              }`}
            >
              <div className="font-semibold text-sm text-slate-900">BAST</div>
              <div className="text-xs text-slate-500">Berita Acara Serah Terima Pekerjaan</div>
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pilih Dokumen RAB *
            </label>
            <select
              required
              value={selectedRabId}
              onChange={(e) => setSelectedRabId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value={0} disabled>
                -- Pilih RAB --
              </option>
              {rabs.map((r) => (
                <option key={r.id} value={r.id}>
                  [{r.rab_number}] {r.title} — {r.client_name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFromRabModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
            >
              Buat Dokumen
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
