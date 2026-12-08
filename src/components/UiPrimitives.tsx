import React from 'react';
import { X } from 'lucide-react';

export function StatusBadge({
  status,
  variant = 'light',
}: {
  status: string;
  variant?: 'light' | 'dark' | 'selected' | 'frosted';
}) {
  if (variant === 'dark') {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-medium text-slate-300 hatch-dark border border-white/10">
        {status}
      </span>
    );
  }
  if (variant === 'selected') {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-white text-[#141517] shadow-sm">
        {status}
      </span>
    );
  }
  if (variant === 'frosted') {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-medium bg-white/20 text-white backdrop-blur-sm border border-white/20">
        {status}
      </span>
    );
  }

  const styles: Record<string, string> = {
    Draft: 'bg-slate-100 text-slate-700 border-slate-200',
    Penawaran: 'bg-sky-50 text-sky-700 border-sky-200',
    Terkirim: 'bg-sky-50 text-sky-700 border-sky-200',
    Disetujui: 'bg-[#DDF730]/40 text-[#141517] border-[#c8e31d]',
    Berjalan: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Selesai: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Revisi: 'bg-amber-50 text-amber-700 border-amber-200',
    Ditolak: 'bg-rose-50 text-rose-700 border-rose-200',
    'Belum Bayar': 'bg-amber-50 text-amber-800 border-amber-200',
    Sebagian: 'bg-blue-50 text-blue-700 border-blue-200',
    Lunas: 'bg-[#DDF730]/45 text-[#141517] border-[#c8e31d]',
    'Jatuh Tempo': 'bg-rose-50 text-rose-700 border-rose-200',
    Dibatalkan: 'bg-slate-100 text-slate-500 border-slate-200 line-through',
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-medium border ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}

export function AvatarCircle({
  name,
  size = 'md',
  ring = false,
}: {
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  ring?: boolean;
}) {
  const clean = (name || 'TS').trim();
  const parts = clean.split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : clean.slice(0, 2).toUpperCase();

  const palettes = [
    'from-sky-500 to-indigo-600',
    'from-emerald-500 to-teal-600',
    'from-violet-500 to-purple-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-cyan-500 to-blue-600',
  ];
  let hash = 0;
  for (let i = 0; i < clean.length; i++) hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  const grad = palettes[Math.abs(hash) % palettes.length];

  const sizeClass =
    size === 'sm'
      ? 'w-7 h-7 text-[10px]'
      : size === 'lg'
        ? 'w-10 h-10 text-xs'
        : 'w-9 h-9 text-xs';

  return (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br ${grad} text-white font-semibold flex items-center justify-center shrink-0 select-none ${
        ring ? 'ring-2 ring-white' : ''
      }`}
    >
      {initials}
    </div>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141517]/50 backdrop-blur-[2px] p-4">
      <div
        className={`w-full ${maxWidth} bg-white rounded-[24px] shadow-2xl border border-[#E6E9EF] flex flex-col max-h-[90vh]`}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#E6E9EF]">
          <div>
            <h3 className="text-lg font-semibold text-[#141517]">{title}</h3>
            {subtitle && <p className="text-xs text-[#6E7480] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#6E7480] hover:text-[#141517] hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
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
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-white/80 rounded-[24px] border border-dashed border-[#D5DAE2]">
      <div className="w-12 h-12 rounded-full bg-[#EEF2F7] text-[#141517] flex items-center justify-center mb-3">
        {icon}
      </div>
      <h4 className="text-sm font-semibold text-[#141517]">{title}</h4>
      <p className="text-xs text-[#6E7480] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
