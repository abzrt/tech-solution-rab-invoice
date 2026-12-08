export function formatRupiah(value: number | null | undefined): string {
  const num = Number(value || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(num));
}

export function formatNumber(value: number | null | undefined): string {
  const num = Number(value || 0);
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(num);
}

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatDateId(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(monthIdx) || isNaN(day) || monthIdx < 0 || monthIdx > 11) return dateStr;
  return `${day} ${MONTHS_ID[monthIdx]} ${year}`;
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(dateStr: string, days: number): string {
  const d = new Date(dateStr || todayIso());
  if (isNaN(d.getTime())) return todayIso();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function terbilangCore(n: number): string {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${terbilangCore(n - 10)} Belas`;
  if (n < 100) return `${terbilangCore(Math.floor(n / 10))} Puluh ${terbilangCore(n % 10)}`.trim();
  if (n < 200) return `Seratus ${terbilangCore(n - 100)}`.trim();
  if (n < 1000)
    return `${terbilangCore(Math.floor(n / 100))} Ratus ${terbilangCore(n % 100)}`.trim();
  if (n < 2000) return `Seribu ${terbilangCore(n - 1000)}`.trim();
  if (n < 1_000_000)
    return `${terbilangCore(Math.floor(n / 1000))} Ribu ${terbilangCore(n % 1000)}`.trim();
  if (n < 1_000_000_000)
    return `${terbilangCore(Math.floor(n / 1_000_000))} Juta ${terbilangCore(n % 1_000_000)}`.trim();
  if (n < 1_000_000_000_000)
    return `${terbilangCore(Math.floor(n / 1_000_000_000))} Miliar ${terbilangCore(
      n % 1_000_000_000
    )}`.trim();
  return `${terbilangCore(Math.floor(n / 1_000_000_000_000))} Triliun ${terbilangCore(
    n % 1_000_000_000_000
  )}`.trim();
}

export function terbilangRupiah(amount: number): string {
  const rounded = Math.round(Math.abs(Number(amount) || 0));
  if (rounded === 0) return 'Nol Rupiah';
  const words = terbilangCore(rounded).replace(/\s+/g, ' ').trim();
  return `${words} Rupiah`;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
