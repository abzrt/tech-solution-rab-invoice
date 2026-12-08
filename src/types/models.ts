export interface CompanyProfile {
  id: number;
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  npwp: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
  signer_name: string;
  signer_title: string;
  logo_data: string;
  avatar_data: string;
  signature_data: string;
  rab_prefix: string;
  invoice_prefix: string;
  sj_prefix: string;
  bast_prefix: string;
  kwitansi_prefix: string;
  pdf_theme_color: string;
  default_tax_rate: number;
  default_rab_terms: string;
  default_invoice_terms: string;
  updated_at: string;
}

export type DeliveryDocType = 'SURAT_JALAN' | 'BAST';

export interface DeliveryItem {
  id?: number;
  delivery_id?: number;
  name: string;
  description: string;
  qty: number;
  unit: string;
  condition_note: string;
  sort_order: number;
}

export interface DeliveryDocument {
  id: number;
  doc_type: DeliveryDocType;
  doc_number: string;
  project_id: number | null;
  project_name?: string;
  rab_id: number | null;
  rab_number?: string;
  client_id: number;
  client_name?: string;
  client_pic?: string;
  client_address?: string;
  client_phone?: string;
  title: string;
  doc_date: string;
  location: string;
  recipient_name: string;
  recipient_title: string;
  courier_name: string;
  vehicle_info: string;
  work_summary: string;
  warranty_notes: string;
  notes: string;
  status: 'Draft' | 'Selesai';
  created_at: string;
  updated_at: string;
}

export interface DeliveryDetail extends DeliveryDocument {
  items: DeliveryItem[];
}

export interface Client {
  id: number;
  name: string;
  pic_name: string;
  phone: string;
  email: string;
  address: string;
  npwp: string;
  notes: string;
  created_at: string;
}

export type CatalogCategory =
  | 'Perangkat & Material'
  | 'Jasa Instalasi & Konfigurasi'
  | 'Software & Lisensi'
  | 'Maintenance & Support'
  | 'Akomodasi & Lainnya';

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  'Perangkat & Material',
  'Jasa Instalasi & Konfigurasi',
  'Software & Lisensi',
  'Maintenance & Support',
  'Akomodasi & Lainnya',
];

export const COMMON_UNITS = [
  'Unit',
  'Pcs',
  'Set',
  'Titik',
  'Meter',
  'Roll',
  'Box',
  'Lot',
  'Paket',
  'Hari',
  'Bulan',
  'Orang',
];

export interface CatalogItem {
  id: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  unit_price: number;
  description: string;
  created_at: string;
}

export type ProjectStatus =
  | 'Draft'
  | 'Penawaran'
  | 'Disetujui'
  | 'Berjalan'
  | 'Selesai'
  | 'Dibatalkan';

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Draft',
  'Penawaran',
  'Disetujui',
  'Berjalan',
  'Selesai',
  'Dibatalkan',
];

export interface Project {
  id: number;
  code: string;
  name: string;
  client_id: number;
  client_name?: string;
  client_pic?: string;
  location: string;
  status: ProjectStatus;
  start_date: string;
  notes: string;
  rab_count?: number;
  invoice_count?: number;
  total_rab_value?: number;
  total_invoiced?: number;
  total_paid?: number;
  created_at: string;
}

export type RabStatus = 'Draft' | 'Terkirim' | 'Disetujui' | 'Revisi' | 'Ditolak';

export const RAB_STATUSES: RabStatus[] = [
  'Draft',
  'Terkirim',
  'Disetujui',
  'Revisi',
  'Ditolak',
];

export interface RabItem {
  id?: number;
  rab_id?: number;
  section_id?: number;
  catalog_item_id?: number | null;
  name: string;
  description: string;
  qty: number;
  unit: string;
  unit_price: number;
  total_price: number;
  sort_order: number;
}

export interface RabSection {
  id?: number;
  rab_id?: number;
  title: string;
  sort_order: number;
  items: RabItem[];
}

export interface RabDocument {
  id: number;
  rab_number: string;
  project_id: number;
  client_id: number;
  project_name?: string;
  project_location?: string;
  client_name?: string;
  client_pic?: string;
  client_address?: string;
  client_phone?: string;
  client_email?: string;
  title: string;
  issue_date: string;
  valid_until: string;
  status: RabStatus;
  discount_type: 'percent' | 'amount';
  discount_value: number;
  tax_enabled: boolean;
  tax_rate: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  grand_total: number;
  notes: string;
  terms: string;
  invoiced_total?: number;
  invoice_count?: number;
  created_at: string;
  updated_at: string;
}

export interface RabDetail extends RabDocument {
  sections: RabSection[];
  linked_invoices: InvoiceDocument[];
}

export type InvoiceBillingType = 'Penuh' | 'DP' | 'Termin' | 'Pelunasan' | 'Custom';
export type InvoiceStatus =
  | 'Belum Bayar'
  | 'Sebagian'
  | 'Lunas'
  | 'Jatuh Tempo'
  | 'Dibatalkan';

export const INVOICE_STATUSES: InvoiceStatus[] = [
  'Belum Bayar',
  'Sebagian',
  'Lunas',
  'Jatuh Tempo',
  'Dibatalkan',
];

export interface InvoiceItem {
  id?: number;
  invoice_id?: number;
  section_title?: string;
  name: string;
  description: string;
  qty: number;
  unit: string;
  unit_price: number;
  total_price: number;
  sort_order: number;
}

export interface InvoicePayment {
  id: number;
  invoice_id: number;
  payment_date: string;
  amount: number;
  method: string;
  reference: string;
  notes: string;
  created_at: string;
}

export interface InvoiceDocument {
  id: number;
  invoice_number: string;
  rab_id: number | null;
  rab_number?: string;
  project_id: number | null;
  project_name?: string;
  client_id: number;
  client_name?: string;
  client_pic?: string;
  client_address?: string;
  client_phone?: string;
  client_email?: string;
  title: string;
  billing_type: InvoiceBillingType;
  billing_percentage: number;
  issue_date: string;
  due_date: string;
  status: InvoiceStatus;
  discount_type: 'percent' | 'amount';
  discount_value: number;
  tax_enabled: boolean;
  tax_rate: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  grand_total: number;
  paid_amount: number;
  remaining_amount: number;
  notes: string;
  terms: string;
  created_at: string;
  updated_at: string;
}

export interface InvoiceDetail extends InvoiceDocument {
  items: InvoiceItem[];
  payments: InvoicePayment[];
}

export interface ProjectDetail extends Project {
  client?: Client;
  rabs: RabDocument[];
  invoices: InvoiceDocument[];
}

export interface DashboardStats {
  active_projects: number;
  total_clients: number;
  approved_rab_total: number;
  approved_rab_count: number;
  total_invoiced: number;
  total_paid: number;
  total_receivables: number;
  overdue_invoices: InvoiceDocument[];
  recent_rabs: RabDocument[];
  recent_invoices: InvoiceDocument[];
}

export interface ConvertRabPayload {
  rab_id: number;
  mode: 'full' | 'termin';
  billing_type: InvoiceBillingType;
  billing_percentage: number;
  custom_amount?: number;
  title: string;
  issue_date: string;
  due_date: string;
  include_tax: boolean;
  notes?: string;
}

export interface DbInfo {
  path: string;
  sizeBytes: number;
}
