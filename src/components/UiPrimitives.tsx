import React from 'react';
import { X } from 'lucide-react';

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Draft: 'bg-slate-100 text-slate-700 border-slate-200',
    Penawaran: 'bg-sky-50 text-sky-700 border-sky-200',
    Terkirim: 'bg-sky-50 text-sky-700 border-sky-200',
    Disetujui: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Berjalan: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Selesai: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Revisi: 'bg-amber-50 text-amber-700 border-amber-200',
    Ditolak: 'bg-rose-50 text-rose-700 border-rose-200',
    'Belum Bayar': 'bg-amber-50 text-amber-700 border-amber-200',
    Sebagian: 'bg-blue-50 text-blue-700 border-blue-200',
    Lunas: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Jatuh Tempo': 'bg-rose-50 text-rose-700 border-rose-200',
    Dibatalkan: 'bg-slate-100 text-slate-500 border-slate-200 line-through',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-xl',
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4">
      <div
        className={`w-full ${maxWidth} bg-white rounded-xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh]`}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-white rounded-xl border border-dashed border-slate-300">
      <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
        {icon}
      </div>
      <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
      <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
