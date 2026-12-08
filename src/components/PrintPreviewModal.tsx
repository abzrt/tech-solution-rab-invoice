import React, { useState } from 'react';
import { Download, Printer, X } from 'lucide-react';

interface PrintPreviewModalProps {
  open: boolean;
  title: string;
  fileName: string;
  html: string;
  onClose: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function PrintPreviewModal({
  open,
  title,
  fileName,
  html,
  onClose,
  onToast,
}: PrintPreviewModalProps) {
  const [exporting, setExporting] = useState(false);

  if (!open) return null;

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const res = await window.api.exportPdf(html, fileName);
      if (!res.canceled) {
        onToast(`PDF berhasil disimpan: ${res.filePath}`);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal export PDF.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = async () => {
    setExporting(true);
    try {
      await window.api.printHtml(html);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mencetak dokumen.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/75 backdrop-blur-sm">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white border-b border-slate-700">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="text-xs text-slate-400">Preview Dokumen A4 — Siap Export PDF / Cetak</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            disabled={exporting}
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            Cetak Langsung
          </button>
          <button
            disabled={exporting}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Memproses...' : 'Export PDF (.pdf)'}
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* A4 Paper Preview Area */}
      <div className="flex-1 overflow-auto p-6 flex justify-center">
        <div className="w-[794px] min-h-[1123px] bg-white shadow-2xl rounded-sm overflow-hidden">
          <iframe
            title="Preview Dokumen"
            srcDoc={html}
            className="w-full h-[1123px] border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
}
