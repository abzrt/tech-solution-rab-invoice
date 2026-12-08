import React, { useState } from 'react';
import { Download, Printer, X, ZoomIn, ZoomOut } from 'lucide-react';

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
  const [zoom, setZoom] = useState(0.85);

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
    <div className="fixed inset-0 z-50 flex flex-col bg-[#141517]/85 backdrop-blur-sm">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 bg-[#232528] text-white border-b border-white/10">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="text-[11px] text-[#9CA3AF]">
            Preview Dokumen A4 — Tampilan 100% identik dengan hasil Export PDF
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Zoom Controls */}
          <div className="flex items-center bg-white/10 rounded-full p-1 mr-1">
            <button
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
              title="Perkecil"
              className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center text-white"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-medium min-w-[46px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
              title="Perbesar"
              className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center text-white"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            disabled={exporting}
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Langsung
          </button>
          <button
            disabled={exporting}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 h-9 px-5 rounded-full bg-[#DDF730] hover:brightness-95 text-[#141517] text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Memproses...' : 'Export PDF (.pdf)'}
          </button>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* A4 Paper Preview Stage */}
      <div className="flex-1 overflow-auto p-8 flex justify-center items-start bg-[#1b1d20]">
        <div
          style={{
            width: `${794 * zoom}px`,
            height: `${1123 * zoom}px`,
          }}
          className="relative shrink-0"
        >
          <div
            style={{
              width: '794px',
              height: '1123px',
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
            }}
            className="bg-white shadow-[0_24px_60px_rgba(0,0,0,0.45)] rounded-md overflow-hidden ring-1 ring-white/10"
          >
            <iframe
              title="Preview Dokumen A4"
              srcDoc={html}
              className="w-full h-full border-0 bg-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
