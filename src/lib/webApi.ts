import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { db as firestoreDb, firebaseProjectId } from './firebase';
import { OFFICIAL_TECH_SOLUTION_LOGO } from '../assets/officialLogo';
import type { WindowApi } from '../types/electron';
import type {
  CatalogItem,
  Client,
  CompanyProfile,
  ConvertRabPayload,
  DashboardStats,
  DbInfo,
  DeliveryDetail,
  DeliveryDocType,
  DeliveryDocument,
  DeliveryItem,
  InvoiceBillingType,
  InvoiceDetail,
  InvoiceDocument,
  InvoiceItem,
  InvoicePayment,
  InvoiceStatus,
  Project,
  ProjectDetail,
  ProjectStatus,
  RabDetail,
  RabDocument,
  RabSection,
  RabStatus,
} from '../types/models';

const DEFAULT_RAB_TERMS =
  '1. Penawaran harga berlaku selama 14 hari kalender sejak tanggal diterbitkan.\n' +
  '2. Harga belum termasuk pekerjaan di luar rincian RAB di atas.\n' +
  '3. Pembayaran DP sebesar 50% dilakukan sebelum pekerjaan dimulai, pelunasan 50% setelah serah terima pekerjaan (BAST).\n' +
  '4. Garansi perangkat mengikuti ketentuan distributor resmi & garansi instalasi selama 30 hari.';

const DEFAULT_INVOICE_TERMS =
  '1. Pembayaran harap ditransfer ke rekening resmi TECH SOLUTION yang tertera di atas.\n' +
  '2. Mohon mencantumkan Nomor Invoice pada berita transfer dan mengirimkan bukti transfer.\n' +
  '3. Pembayaran dianggap sah setelah dana efektif masuk ke rekening kami.';

const STARTER_CATALOG: Array<Omit<CatalogItem, 'id' | 'created_at'>> = [
  {
    code: 'MAT-001',
    name: 'Kamera IP CCTV 4MP Indoor/Outdoor PoE',
    category: 'Perangkat & Material',
    unit: 'Unit',
    unit_price: 650000,
    description: 'Resolusi 4MP, IR Night Vision 30m, PoE',
  },
  {
    code: 'MAT-002',
    name: 'NVR 8 Channel 4K + HDD 2TB Surveillance',
    category: 'Perangkat & Material',
    unit: 'Set',
    unit_price: 2450000,
    description: 'Network Video Recorder 8 Ch lengkap HDD 2TB',
  },
  {
    code: 'MAT-003',
    name: 'Switch PoE 8 Port Gigabit Unmanaged',
    category: 'Perangkat & Material',
    unit: 'Unit',
    unit_price: 850000,
    description: '8 Port PoE+ 2 Port Uplink Gigabit',
  },
  {
    code: 'MAT-004',
    name: 'Kabel UTP Cat6 Belden / Commscope',
    category: 'Perangkat & Material',
    unit: 'Meter',
    unit_price: 8500,
    description: 'Kabel LAN Cat6 original per meter',
  },
  {
    code: 'MAT-005',
    name: 'Access Point WiFi 6 Dual Band Ceiling',
    category: 'Perangkat & Material',
    unit: 'Unit',
    unit_price: 1450000,
    description: 'WiFi 6 AX1800, support PoE',
  },
  {
    code: 'JAS-001',
    name: 'Jasa Instalasi & Tarik Kabel Titik CCTV/LAN',
    category: 'Jasa Instalasi & Konfigurasi',
    unit: 'Titik',
    unit_price: 250000,
    description: 'Termasuk crimping, pelabelan, dan testing',
  },
  {
    code: 'JAS-002',
    name: 'Jasa Konfigurasi Mikrotik / Router & Jaringan',
    category: 'Jasa Instalasi & Konfigurasi',
    unit: 'Paket',
    unit_price: 1500000,
    description: 'Setup VLAN, firewall, failover & dokumentasi',
  },
  {
    code: 'JAS-003',
    name: 'Jasa Pengembangan Aplikasi / Website Custom',
    category: 'Software & Lisensi',
    unit: 'Paket',
    unit_price: 8500000,
    description: 'Analisa, UI/UX, pengembangan, testing & deploy',
  },
  {
    code: 'MNT-001',
    name: 'Maintenance & Support IT Bulanan',
    category: 'Maintenance & Support',
    unit: 'Bulan',
    unit_price: 1750000,
    description: 'Preventive maintenance, monitoring & remote support',
  },
  {
    code: 'AKO-001',
    name: 'Mobilisasi & Akomodasi Tim Teknisi',
    category: 'Akomodasi & Lainnya',
    unit: 'Lot',
    unit_price: 350000,
    description: 'Transportasi dan perlengkapan kerja di lokasi',
  },
];

function padNumber(n: number, len = 4): string {
  return String(n).padStart(len, '0');
}

function getYearMonth(dateStr?: string): { year: string; month: string } {
  const d = dateStr ? new Date(dateStr) : new Date();
  const valid = !isNaN(d.getTime()) ? d : new Date();
  return {
    year: String(valid.getFullYear()),
    month: String(valid.getMonth() + 1).padStart(2, '0'),
  };
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function nowTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function calcTotals(
  subtotal: number,
  discountType: string,
  discountValue: number,
  taxEnabled: boolean,
  taxRate: number
) {
  const cleanSubtotal = Math.max(0, Number(subtotal) || 0);
  const cleanDiscVal = Math.max(0, Number(discountValue) || 0);
  const discountAmount =
    discountType === 'percent'
      ? Math.round((cleanSubtotal * Math.min(100, cleanDiscVal)) / 100)
      : Math.min(cleanSubtotal, cleanDiscVal);
  const afterDiscount = Math.max(0, cleanSubtotal - discountAmount);
  const taxAmount = taxEnabled ? Math.round((afterDiscount * (Number(taxRate) || 0)) / 100) : 0;
  const grandTotal = afterDiscount + taxAmount;
  return { subtotal: cleanSubtotal, discountAmount, taxAmount, grandTotal };
}

function normalizeInvoiceStatus(inv: InvoiceDetail): InvoiceDetail {
  let computedStatus: InvoiceStatus = inv.status || 'Belum Bayar';
  if (
    computedStatus !== 'Lunas' &&
    computedStatus !== 'Dibatalkan' &&
    Number(inv.remaining_amount || 0) > 0 &&
    inv.due_date &&
    inv.due_date < todayIso()
  ) {
    computedStatus = 'Jatuh Tempo';
  }
  return {
    ...inv,
    tax_enabled: Boolean(inv.tax_enabled),
    status: computedStatus,
  };
}

function buildDefaultCompanyProfile(): CompanyProfile {
  return {
    id: 1,
    name: 'TECH SOLUTION',
    tagline: 'IT Infrastructure, Networking, CCTV & Software Solution',
    address: 'Jl. Teknologi Raya No. 88, Indonesia',
    phone: '0812-0000-0000',
    email: 'info@techsolution.co.id',
    website: 'www.techsolution.co.id',
    npwp: '',
    bank_name: 'Bank BCA',
    bank_account_number: '1234567890',
    bank_account_holder: 'TECH SOLUTION',
    signer_name: 'Direktur TECH SOLUTION',
    signer_title: 'Pimpinan / Direktur',
    logo_data: OFFICIAL_TECH_SOLUTION_LOGO,
    avatar_data: '',
    signature_data: '',
    rab_prefix: 'RAB/TS',
    invoice_prefix: 'INV/TS',
    sj_prefix: 'SJ/TS',
    bast_prefix: 'BAST/TS',
    kwitansi_prefix: 'KWT/TS',
    pdf_theme_color: '#1e3a8a',
    default_tax_rate: 11,
    default_rab_terms: DEFAULT_RAB_TERMS,
    default_invoice_terms: DEFAULT_INVOICE_TERMS,
    updated_at: nowTimestamp(),
  };
}

function printDocumentViaIframe(html: string, title?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    document.body.appendChild(iframe);

    const prevTitle = document.title;
    if (title) {
      document.title = title.replace(/\.pdf$/i, '');
    }

    const cleanup = () => {
      document.title = prevTitle;
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    };

    try {
      const docWin = iframe.contentWindow;
      const docEl = iframe.contentDocument || docWin?.document;
      if (!docWin || !docEl) {
        cleanup();
        reject(new Error('Browser tidak mengizinkan iframe cetak.'));
        return;
      }
      docEl.open();
      docEl.write(html);
      docEl.close();

      setTimeout(() => {
        try {
          docWin.focus();
          docWin.print();
          cleanup();
          resolve();
        } catch (err) {
          cleanup();
          reject(err);
        }
      }, 350);
    } catch (err) {
      cleanup();
      reject(err);
    }
  });
}

function pickImageFileBrowser(): Promise<{ canceled: boolean; dataUrl?: string }> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml';
    let settled = false;

    const finish = (result: { canceled: boolean; dataUrl?: string }) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        finish({ canceled: true });
        return;
      }
      if (file.size > 750 * 1024) {
        // Compress large raster images using canvas so Firestore 1MB doc limit is respected
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxDim = 640;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              const compressed = canvas.toDataURL('image/png');
              finish({ canceled: false, dataUrl: compressed });
            } else {
              finish({ canceled: false, dataUrl: String(reader.result || '') });
            }
          };
          img.onerror = () => finish({ canceled: false, dataUrl: String(reader.result || '') });
          img.src = String(reader.result || '');
        };
        reader.onerror = () => finish({ canceled: true });
        reader.readAsDataURL(file);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => finish({ canceled: false, dataUrl: String(reader.result || '') });
      reader.onerror = () => finish({ canceled: true });
      reader.readAsDataURL(file);
    };

    input.oncancel = () => finish({ canceled: true });
    input.click();
  });
}

function pickJsonFileBrowser(): Promise<{ canceled: boolean; text?: string; name?: string }> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    let settled = false;

    const finish = (result: { canceled: boolean; text?: string; name?: string }) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        finish({ canceled: true });
        return;
      }
      const reader = new FileReader();
      reader.onload = () =>
        finish({ canceled: false, text: String(reader.result || ''), name: file.name });
      reader.onerror = () => finish({ canceled: true });
      reader.readAsText(file, 'utf-8');
    };
    input.oncancel = () => finish({ canceled: true });
    input.click();
  });
}

type CounterKey =
  | 'clients'
  | 'catalog'
  | 'projects'
  | 'rabs'
  | 'invoices'
  | 'payments'
  | 'deliveries';

export function createFirebaseWebApi(uid: string): WindowApi {
  if (!firestoreDb) {
    throw new Error('Firebase Firestore belum dikonfigurasi.');
  }
  const db: Firestore = firestoreDb;

  const userCol = (name: string) => collection(db, 'users', uid, name);
  const userDoc = (colName: string, docId: string | number) =>
    doc(db, 'users', uid, colName, String(docId));

  let seededPromise: Promise<void> | null = null;

  async function nextId(key: CounterKey): Promise<number> {
    const counterRef = userDoc('meta', 'counters');
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      const data = snap.exists() ? (snap.data() as Record<string, number>) : {};
      const next = (Number(data[key]) || 0) + 1;
      tx.set(counterRef, { ...data, [key]: next }, { merge: true });
      return next;
    });
  }

  async function ensureSeeded(): Promise<void> {
    if (!seededPromise) {
      seededPromise = (async () => {
        const profileRef = userDoc('meta', 'company_profile');
        const profileSnap = await getDoc(profileRef);
        if (!profileSnap.exists()) {
          await setDoc(profileRef, buildDefaultCompanyProfile());
        }

        const seededRef = userDoc('meta', 'seeded');
        const seededSnap = await getDoc(seededRef);
        if (!seededSnap.exists()) {
          const existingCatalog = await getDocs(userCol('catalog'));
          if (existingCatalog.empty) {
            const batch = writeBatch(db);
            const ts = nowTimestamp();
            STARTER_CATALOG.forEach((item, index) => {
              const id = index + 1;
              batch.set(userDoc('catalog', id), {
                id,
                ...item,
                created_at: ts,
              });
            });
            batch.set(
              userDoc('meta', 'counters'),
              { catalog: STARTER_CATALOG.length },
              { merge: true }
            );
            batch.set(seededRef, { seeded_at: ts, version: 1 });
            await batch.commit();
          } else {
            await setDoc(seededRef, { seeded_at: nowTimestamp(), version: 1 });
          }
        }
      })().catch((err) => {
        seededPromise = null;
        throw err;
      });
    }
    return seededPromise;
  }

  async function getAllDocs<T>(colName: string): Promise<T[]> {
    const snap = await getDocs(userCol(colName));
    return snap.docs.map((d) => d.data() as T);
  }

  // ==================== COMPANY PROFILE ====================

  async function getCompanyProfile(): Promise<CompanyProfile> {
    await ensureSeeded();
    const snap = await getDoc(userDoc('meta', 'company_profile'));
    if (!snap.exists()) {
      const def = buildDefaultCompanyProfile();
      await setDoc(userDoc('meta', 'company_profile'), def);
      return def;
    }
    return {
      ...buildDefaultCompanyProfile(),
      ...(snap.data() as Partial<CompanyProfile>),
      id: 1,
      logo_data: OFFICIAL_TECH_SOLUTION_LOGO,
    };
  }

  async function updateCompanyProfile(data: Partial<CompanyProfile>): Promise<CompanyProfile> {
    const current = await getCompanyProfile();
    const updated: CompanyProfile = {
      ...current,
      name: String(data.name ?? current.name ?? 'TECH SOLUTION'),
      tagline: String(data.tagline ?? current.tagline ?? ''),
      address: String(data.address ?? current.address ?? ''),
      phone: String(data.phone ?? current.phone ?? ''),
      email: String(data.email ?? current.email ?? ''),
      website: String(data.website ?? current.website ?? ''),
      npwp: String(data.npwp ?? current.npwp ?? ''),
      bank_name: String(data.bank_name ?? current.bank_name ?? ''),
      bank_account_number: String(data.bank_account_number ?? current.bank_account_number ?? ''),
      bank_account_holder: String(data.bank_account_holder ?? current.bank_account_holder ?? ''),
      signer_name: String(data.signer_name ?? current.signer_name ?? ''),
      signer_title: String(data.signer_title ?? current.signer_title ?? ''),
      logo_data: OFFICIAL_TECH_SOLUTION_LOGO,
      avatar_data: String(data.avatar_data ?? current.avatar_data ?? ''),
      signature_data: String(data.signature_data ?? current.signature_data ?? ''),
      rab_prefix: String(data.rab_prefix ?? current.rab_prefix ?? 'RAB/TS'),
      invoice_prefix: String(data.invoice_prefix ?? current.invoice_prefix ?? 'INV/TS'),
      sj_prefix: String(data.sj_prefix ?? current.sj_prefix ?? 'SJ/TS'),
      bast_prefix: String(data.bast_prefix ?? current.bast_prefix ?? 'BAST/TS'),
      kwitansi_prefix: String(data.kwitansi_prefix ?? current.kwitansi_prefix ?? 'KWT/TS'),
      pdf_theme_color: String(data.pdf_theme_color ?? current.pdf_theme_color ?? '#1e3a8a'),
      default_tax_rate: Number(data.default_tax_rate ?? current.default_tax_rate ?? 11),
      default_rab_terms: String(data.default_rab_terms ?? current.default_rab_terms ?? ''),
      default_invoice_terms: String(
        data.default_invoice_terms ?? current.default_invoice_terms ?? ''
      ),
      updated_at: nowTimestamp(),
    };
    await setDoc(userDoc('meta', 'company_profile'), updated);
    return updated;
  }

  // ==================== CLIENTS ====================

  async function listClients(): Promise<Client[]> {
    await ensureSeeded();
    const list = await getAllDocs<Client>('clients');
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }

  async function createClient(data: Partial<Client>): Promise<Client> {
    const id = await nextId('clients');
    const client: Client = {
      id,
      name: String(data.name || ''),
      pic_name: String(data.pic_name || ''),
      phone: String(data.phone || ''),
      email: String(data.email || ''),
      address: String(data.address || ''),
      npwp: String(data.npwp || ''),
      notes: String(data.notes || ''),
      created_at: nowTimestamp(),
    };
    await setDoc(userDoc('clients', id), client);
    return client;
  }

  async function updateClient(id: number, data: Partial<Client>): Promise<Client> {
    const snap = await getDoc(userDoc('clients', id));
    const existing = snap.exists() ? (snap.data() as Client) : null;
    const updated: Client = {
      id,
      name: String(data.name ?? existing?.name ?? ''),
      pic_name: String(data.pic_name ?? existing?.pic_name ?? ''),
      phone: String(data.phone ?? existing?.phone ?? ''),
      email: String(data.email ?? existing?.email ?? ''),
      address: String(data.address ?? existing?.address ?? ''),
      npwp: String(data.npwp ?? existing?.npwp ?? ''),
      notes: String(data.notes ?? existing?.notes ?? ''),
      created_at: existing?.created_at || nowTimestamp(),
    };
    await setDoc(userDoc('clients', id), updated);
    return updated;
  }

  async function deleteClient(id: number): Promise<{ ok: boolean }> {
    const [projects, invoices] = await Promise.all([
      getAllDocs<Project>('projects'),
      getAllDocs<InvoiceDetail>('invoices'),
    ]);
    if (
      projects.some((p) => Number(p.client_id) === id) ||
      invoices.some((i) => Number(i.client_id) === id)
    ) {
      throw new Error(
        'Klien tidak dapat dihapus karena masih memiliki pekerjaan atau invoice terkait.'
      );
    }
    await deleteDoc(userDoc('clients', id));
    return { ok: true };
  }

  // ==================== CATALOG ====================

  async function listCatalog(): Promise<CatalogItem[]> {
    await ensureSeeded();
    const list = await getAllDocs<CatalogItem>('catalog');
    return list.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  }

  async function createCatalogItem(data: Partial<CatalogItem>): Promise<CatalogItem> {
    const id = await nextId('catalog');
    const item: CatalogItem = {
      id,
      code: String(data.code || ''),
      name: String(data.name || ''),
      category: String(data.category || 'Perangkat & Material'),
      unit: String(data.unit || 'Unit'),
      unit_price: Number(data.unit_price || 0),
      description: String(data.description || ''),
      created_at: nowTimestamp(),
    };
    await setDoc(userDoc('catalog', id), item);
    return item;
  }

  async function updateCatalogItem(id: number, data: Partial<CatalogItem>): Promise<CatalogItem> {
    const snap = await getDoc(userDoc('catalog', id));
    const existing = snap.exists() ? (snap.data() as CatalogItem) : null;
    const updated: CatalogItem = {
      id,
      code: String(data.code ?? existing?.code ?? ''),
      name: String(data.name ?? existing?.name ?? ''),
      category: String(data.category ?? existing?.category ?? 'Perangkat & Material'),
      unit: String(data.unit ?? existing?.unit ?? 'Unit'),
      unit_price: Number(data.unit_price ?? existing?.unit_price ?? 0),
      description: String(data.description ?? existing?.description ?? ''),
      created_at: existing?.created_at || nowTimestamp(),
    };
    await setDoc(userDoc('catalog', id), updated);
    return updated;
  }

  async function deleteCatalogItem(id: number): Promise<{ ok: boolean }> {
    await deleteDoc(userDoc('catalog', id));
    return { ok: true };
  }

  // ==================== PROJECTS ====================

  async function listProjects(): Promise<Project[]> {
    await ensureSeeded();
    const [projects, clients, rabs, invoices] = await Promise.all([
      getAllDocs<Project>('projects'),
      getAllDocs<Client>('clients'),
      getAllDocs<RabDetail>('rabs'),
      getAllDocs<InvoiceDetail>('invoices'),
    ]);
    const clientMap = new Map(clients.map((c) => [c.id, c]));

    return projects
      .map((p) => {
        const c = clientMap.get(p.client_id);
        const pRabs = rabs.filter((r) => Number(r.project_id) === p.id);
        const pInvs = invoices.filter(
          (i) => Number(i.project_id) === p.id && i.status !== 'Dibatalkan'
        );
        const approvedMax = pRabs
          .filter((r) => r.status === 'Disetujui')
          .reduce((m, r) => Math.max(m, Number(r.grand_total || 0)), 0);
        const anyMax = pRabs.reduce((m, r) => Math.max(m, Number(r.grand_total || 0)), 0);
        return {
          ...p,
          client_name: c?.name,
          client_pic: c?.pic_name,
          rab_count: pRabs.length,
          invoice_count: pInvs.length,
          total_rab_value: approvedMax > 0 ? approvedMax : anyMax,
          total_invoiced: pInvs.reduce((s, i) => s + Number(i.grand_total || 0), 0),
          total_paid: pInvs.reduce((s, i) => s + Number(i.paid_amount || 0), 0),
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
  }

  async function getProjectDetail(id: number): Promise<ProjectDetail | null> {
    const snap = await getDoc(userDoc('projects', id));
    if (!snap.exists()) return null;
    const project = snap.data() as Project;
    const [clients, rabs, invoices] = await Promise.all([
      getAllDocs<Client>('clients'),
      getAllDocs<RabDetail>('rabs'),
      getAllDocs<InvoiceDetail>('invoices'),
    ]);
    const client = clients.find((c) => c.id === project.client_id);
    const rabMap = new Map(rabs.map((r) => [r.id, r]));

    const projRabs: RabDocument[] = rabs
      .filter((r) => Number(r.project_id) === id)
      .map((r) => {
        const linked = invoices.filter(
          (i) => Number(i.rab_id) === r.id && i.status !== 'Dibatalkan'
        );
        return {
          ...r,
          tax_enabled: Boolean(r.tax_enabled),
          client_name: client?.name,
          project_name: project.name,
          invoiced_total: linked.reduce((s, i) => s + Number(i.grand_total || 0), 0),
          invoice_count: linked.length,
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    const projInvoices: InvoiceDocument[] = invoices
      .filter((i) => Number(i.project_id) === id)
      .map((i) => ({
        ...normalizeInvoiceStatus(i),
        client_name: client?.name,
        project_name: project.name,
        rab_number: i.rab_id ? rabMap.get(i.rab_id)?.rab_number : undefined,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    return {
      ...project,
      client_name: client?.name,
      client_pic: client?.pic_name,
      client,
      rabs: projRabs,
      invoices: projInvoices,
    };
  }

  async function createProject(data: Partial<Project>): Promise<Project> {
    const id = await nextId('projects');
    let code = String(data.code || '').trim();
    if (!code) {
      const { year, month } = getYearMonth();
      const existing = await getAllDocs<Project>('projects');
      code = `PRJ-${year}${month}-${padNumber(existing.length + 1, 3)}`;
    }
    const project: Project = {
      id,
      code,
      name: String(data.name || ''),
      client_id: Number(data.client_id),
      location: String(data.location || ''),
      status: (data.status as ProjectStatus) || 'Draft',
      start_date: String(data.start_date || todayIso()),
      notes: String(data.notes || ''),
      created_at: nowTimestamp(),
    };
    await setDoc(userDoc('projects', id), project);
    const clientSnap = await getDoc(userDoc('clients', project.client_id));
    const clientName = clientSnap.exists() ? (clientSnap.data() as Client).name : undefined;
    return { ...project, client_name: clientName };
  }

  async function updateProject(id: number, data: Partial<Project>): Promise<Project> {
    const snap = await getDoc(userDoc('projects', id));
    const existing = snap.exists() ? (snap.data() as Project) : null;
    const updated: Project = {
      id,
      code: String(data.code ?? existing?.code ?? ''),
      name: String(data.name ?? existing?.name ?? ''),
      client_id: Number(data.client_id ?? existing?.client_id ?? 0),
      location: String(data.location ?? existing?.location ?? ''),
      status: ((data.status ?? existing?.status) as ProjectStatus) || 'Draft',
      start_date: String(data.start_date ?? existing?.start_date ?? ''),
      notes: String(data.notes ?? existing?.notes ?? ''),
      created_at: existing?.created_at || nowTimestamp(),
    };
    await setDoc(userDoc('projects', id), updated);
    return updated;
  }

  async function deleteProject(id: number): Promise<{ ok: boolean }> {
    const [rabs, invoices, deliveries] = await Promise.all([
      getAllDocs<RabDetail>('rabs'),
      getAllDocs<InvoiceDetail>('invoices'),
      getAllDocs<DeliveryDetail>('deliveries'),
    ]);
    const batch = writeBatch(db);
    batch.delete(userDoc('projects', id));
    rabs
      .filter((r) => Number(r.project_id) === id)
      .forEach((r) => batch.delete(userDoc('rabs', r.id)));
    invoices
      .filter((i) => Number(i.project_id) === id)
      .forEach((i) => batch.set(userDoc('invoices', i.id), { ...i, project_id: null }));
    deliveries
      .filter((d) => Number(d.project_id) === id)
      .forEach((d) => batch.set(userDoc('deliveries', d.id), { ...d, project_id: null }));
    await batch.commit();
    return { ok: true };
  }

  // ==================== RAB DOCUMENTS ====================

  async function getNextRabNumber(issueDate?: string): Promise<string> {
    const [company, rabs] = await Promise.all([getCompanyProfile(), getAllDocs<RabDetail>('rabs')]);
    const prefix = String(company.rab_prefix || 'RAB/TS').replace(/\/+$/, '');
    const { year, month } = getYearMonth(issueDate);
    const matchPrefix = `${prefix}/${year}/${month}/`;
    const matching = rabs
      .map((r) => r.rab_number)
      .filter((n) => n && n.startsWith(matchPrefix))
      .sort()
      .reverse();
    let seq = 1;
    if (matching.length > 0) {
      const parts = matching[0].split('/');
      const lastNum = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(lastNum)) seq = lastNum + 1;
    }
    return `${matchPrefix}${padNumber(seq, 4)}`;
  }

  async function listRabs(): Promise<RabDocument[]> {
    await ensureSeeded();
    const [rabs, projects, clients, invoices] = await Promise.all([
      getAllDocs<RabDetail>('rabs'),
      getAllDocs<Project>('projects'),
      getAllDocs<Client>('clients'),
      getAllDocs<InvoiceDetail>('invoices'),
    ]);
    const projMap = new Map(projects.map((p) => [p.id, p]));
    const clientMap = new Map(clients.map((c) => [c.id, c]));

    return rabs
      .map((r) => {
        const p = projMap.get(r.project_id);
        const c = clientMap.get(r.client_id);
        const linked = invoices.filter(
          (i) => Number(i.rab_id) === r.id && i.status !== 'Dibatalkan'
        );
        return {
          ...r,
          tax_enabled: Boolean(r.tax_enabled),
          project_name: p?.name,
          project_location: p?.location,
          client_name: c?.name,
          client_pic: c?.pic_name,
          invoiced_total: linked.reduce((s, i) => s + Number(i.grand_total || 0), 0),
          invoice_count: linked.length,
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
  }

  async function getRabDetail(id: number): Promise<RabDetail | null> {
    const snap = await getDoc(userDoc('rabs', id));
    if (!snap.exists()) return null;
    const rab = snap.data() as RabDetail;
    const [projects, clients, invoices] = await Promise.all([
      getAllDocs<Project>('projects'),
      getAllDocs<Client>('clients'),
      getAllDocs<InvoiceDetail>('invoices'),
    ]);
    const p = projects.find((x) => x.id === rab.project_id);
    const c = clients.find((x) => x.id === rab.client_id);
    const linked = invoices
      .filter((i) => Number(i.rab_id) === id)
      .map((i) => ({
        ...normalizeInvoiceStatus(i),
        client_name: c?.name,
        project_name: p?.name,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const activeLinked = linked.filter((i) => i.status !== 'Dibatalkan');

    return {
      ...rab,
      tax_enabled: Boolean(rab.tax_enabled),
      project_name: p?.name,
      project_location: p?.location,
      client_name: c?.name,
      client_pic: c?.pic_name,
      client_address: c?.address,
      client_phone: c?.phone,
      client_email: c?.email,
      invoiced_total: activeLinked.reduce((s, i) => s + Number(i.grand_total || 0), 0),
      invoice_count: activeLinked.length,
      sections: rab.sections || [],
      linked_invoices: linked,
    };
  }

  async function saveRab(payload: Record<string, unknown>): Promise<RabDetail> {
    const rawSections = (payload.sections as Array<Record<string, unknown>>) || [];
    let computedSubtotal = 0;

    const projectId = Number(payload.project_id);
    let clientId = Number(payload.client_id || 0);
    if (!clientId && projectId) {
      const pSnap = await getDoc(userDoc('projects', projectId));
      if (pSnap.exists()) {
        clientId = Number((pSnap.data() as Project).client_id || 0);
      }
    }

    let rabId = Number(payload.id || 0);
    let existingCreatedAt = nowTimestamp();
    if (rabId > 0) {
      const ex = await getDoc(userDoc('rabs', rabId));
      if (ex.exists()) {
        existingCreatedAt = (ex.data() as RabDetail).created_at || existingCreatedAt;
      }
    } else {
      rabId = await nextId('rabs');
    }

    const sections: RabSection[] = rawSections.map((sec, secIdx) => {
      const secId = secIdx + 1;
      const rawItems = (sec.items as Array<Record<string, unknown>>) || [];
      const items = rawItems.map((it, itemIdx) => {
        const qty = Math.max(0, Number(it.qty) || 0);
        const unitPrice = Math.max(0, Number(it.unit_price) || 0);
        const totalPrice = qty * unitPrice;
        computedSubtotal += totalPrice;
        return {
          id: secId * 1000 + itemIdx + 1,
          rab_id: rabId,
          section_id: secId,
          catalog_item_id: it.catalog_item_id ? Number(it.catalog_item_id) : null,
          name: String(it.name || ''),
          description: String(it.description || ''),
          qty,
          unit: String(it.unit || 'Unit'),
          unit_price: unitPrice,
          total_price: totalPrice,
          sort_order: itemIdx,
        };
      });
      return {
        id: secId,
        rab_id: rabId,
        title: String(sec.title || `Kategori ${secIdx + 1}`),
        sort_order: secIdx,
        items,
      };
    });

    const discountType = payload.discount_type === 'percent' ? 'percent' : 'amount';
    const discountValue = Number(payload.discount_value || 0);
    const taxEnabled = Boolean(payload.tax_enabled);
    const taxRate = Number(payload.tax_rate ?? 11);
    const totals = calcTotals(computedSubtotal, discountType, discountValue, taxEnabled, taxRate);

    const rabNumber =
      String(payload.rab_number || '').trim() ||
      (await getNextRabNumber(String(payload.issue_date || '')));

    const record: Omit<RabDetail, 'linked_invoices'> = {
      id: rabId,
      rab_number: rabNumber,
      project_id: projectId,
      client_id: clientId,
      title: String(payload.title || ''),
      issue_date: String(payload.issue_date || todayIso()),
      valid_until: String(payload.valid_until || todayIso()),
      status: (String(payload.status || 'Draft') as RabStatus),
      discount_type: discountType,
      discount_value: discountValue,
      tax_enabled: taxEnabled,
      tax_rate: taxRate,
      subtotal: totals.subtotal,
      discount_amount: totals.discountAmount,
      tax_amount: totals.taxAmount,
      grand_total: totals.grandTotal,
      notes: String(payload.notes || ''),
      terms: String(payload.terms || ''),
      created_at: existingCreatedAt,
      updated_at: nowTimestamp(),
      sections,
    };

    await setDoc(userDoc('rabs', rabId), record);
    return (await getRabDetail(rabId))!;
  }

  async function duplicateRab(id: number): Promise<RabDetail> {
    const source = await getRabDetail(id);
    if (!source) throw new Error('RAB tidak ditemukan.');
    const newNumber = await getNextRabNumber();
    return saveRab({
      ...source,
      id: undefined,
      rab_number: newNumber,
      title: `${source.title} (Revisi)`,
      status: 'Draft',
      issue_date: todayIso(),
    });
  }

  async function updateRabStatus(id: number, status: string): Promise<RabDetail> {
    const snap = await getDoc(userDoc('rabs', id));
    if (!snap.exists()) throw new Error('RAB tidak ditemukan.');
    const current = snap.data() as RabDetail;
    await setDoc(userDoc('rabs', id), {
      ...current,
      status: status as RabStatus,
      updated_at: nowTimestamp(),
    });
    return (await getRabDetail(id))!;
  }

  async function deleteRab(id: number): Promise<{ ok: boolean }> {
    await deleteDoc(userDoc('rabs', id));
    return { ok: true };
  }

  // ==================== INVOICES ====================

  async function getNextInvoiceNumber(issueDate?: string): Promise<string> {
    const [company, invoices] = await Promise.all([
      getCompanyProfile(),
      getAllDocs<InvoiceDetail>('invoices'),
    ]);
    const prefix = String(company.invoice_prefix || 'INV/TS').replace(/\/+$/, '');
    const { year, month } = getYearMonth(issueDate);
    const matchPrefix = `${prefix}/${year}/${month}/`;
    const matching = invoices
      .map((i) => i.invoice_number)
      .filter((n) => n && n.startsWith(matchPrefix))
      .sort()
      .reverse();
    let seq = 1;
    if (matching.length > 0) {
      const parts = matching[0].split('/');
      const lastNum = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(lastNum)) seq = lastNum + 1;
    }
    return `${matchPrefix}${padNumber(seq, 4)}`;
  }

  async function listInvoices(): Promise<InvoiceDocument[]> {
    await ensureSeeded();
    const [invoices, clients, projects, rabs] = await Promise.all([
      getAllDocs<InvoiceDetail>('invoices'),
      getAllDocs<Client>('clients'),
      getAllDocs<Project>('projects'),
      getAllDocs<RabDetail>('rabs'),
    ]);
    const clientMap = new Map(clients.map((c) => [c.id, c]));
    const projMap = new Map(projects.map((p) => [p.id, p]));
    const rabMap = new Map(rabs.map((r) => [r.id, r]));

    return invoices
      .map((i) => {
        const c = clientMap.get(i.client_id);
        const p = i.project_id ? projMap.get(i.project_id) : undefined;
        const r = i.rab_id ? rabMap.get(i.rab_id) : undefined;
        return {
          ...normalizeInvoiceStatus(i),
          client_name: c?.name,
          client_pic: c?.pic_name,
          project_name: p?.name,
          rab_number: r?.rab_number,
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
  }

  async function getInvoiceDetail(id: number): Promise<InvoiceDetail | null> {
    const snap = await getDoc(userDoc('invoices', id));
    if (!snap.exists()) return null;
    const inv = snap.data() as InvoiceDetail;
    const [clients, projects, rabs] = await Promise.all([
      getAllDocs<Client>('clients'),
      getAllDocs<Project>('projects'),
      getAllDocs<RabDetail>('rabs'),
    ]);
    const c = clients.find((x) => x.id === inv.client_id);
    const p = inv.project_id ? projects.find((x) => x.id === inv.project_id) : undefined;
    const r = inv.rab_id ? rabs.find((x) => x.id === inv.rab_id) : undefined;

    const payments = [...(inv.payments || [])].sort(
      (a, b) => b.payment_date.localeCompare(a.payment_date) || b.id - a.id
    );

    return {
      ...normalizeInvoiceStatus(inv),
      client_name: c?.name,
      client_pic: c?.pic_name,
      client_address: c?.address,
      client_phone: c?.phone,
      client_email: c?.email,
      project_name: p?.name,
      rab_number: r?.rab_number,
      items: inv.items || [],
      payments,
    };
  }

  function applyPaymentTotals(inv: InvoiceDetail): InvoiceDetail {
    const payments = inv.payments || [];
    const paidAmount = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const remainingAmount = Math.max(0, Number(inv.grand_total || 0) - paidAmount);
    let newStatus: InvoiceStatus = inv.status;
    if (inv.status !== 'Dibatalkan') {
      if (remainingAmount <= 0 && Number(inv.grand_total || 0) > 0) {
        newStatus = 'Lunas';
      } else if (paidAmount > 0) {
        newStatus = 'Sebagian';
      } else {
        newStatus = 'Belum Bayar';
      }
    }
    return {
      ...inv,
      paid_amount: paidAmount,
      remaining_amount: remainingAmount,
      status: newStatus,
      updated_at: nowTimestamp(),
    };
  }

  async function saveInvoice(payload: Record<string, unknown>): Promise<InvoiceDetail> {
    const rawItems = (payload.items as Array<Record<string, unknown>>) || [];
    let computedSubtotal = 0;

    let invoiceId = Number(payload.id || 0);
    let existing: InvoiceDetail | null = null;
    if (invoiceId > 0) {
      const snap = await getDoc(userDoc('invoices', invoiceId));
      if (snap.exists()) existing = snap.data() as InvoiceDetail;
    } else {
      invoiceId = await nextId('invoices');
    }

    const items: InvoiceItem[] = rawItems.map((it, idx) => {
      const qty = Math.max(0, Number(it.qty) || 0);
      const unitPrice = Math.max(0, Number(it.unit_price) || 0);
      const totalPrice = qty * unitPrice;
      computedSubtotal += totalPrice;
      return {
        id: idx + 1,
        invoice_id: invoiceId,
        section_title: String(it.section_title || ''),
        name: String(it.name || ''),
        description: String(it.description || ''),
        qty,
        unit: String(it.unit || 'Unit'),
        unit_price: unitPrice,
        total_price: totalPrice,
        sort_order: idx,
      };
    });

    const discountType = payload.discount_type === 'percent' ? 'percent' : 'amount';
    const discountValue = Number(payload.discount_value || 0);
    const taxEnabled = Boolean(payload.tax_enabled);
    const taxRate = Number(payload.tax_rate ?? 11);
    const totals = calcTotals(computedSubtotal, discountType, discountValue, taxEnabled, taxRate);

    const invoiceNumber =
      String(payload.invoice_number || '').trim() ||
      (await getNextInvoiceNumber(String(payload.issue_date || '')));

    const baseRecord: InvoiceDetail = {
      id: invoiceId,
      invoice_number: invoiceNumber,
      rab_id: payload.rab_id ? Number(payload.rab_id) : null,
      project_id: payload.project_id ? Number(payload.project_id) : null,
      client_id: Number(payload.client_id),
      title: String(payload.title || ''),
      billing_type: (String(payload.billing_type || 'Penuh') as InvoiceBillingType),
      billing_percentage: Number(payload.billing_percentage ?? 100),
      issue_date: String(payload.issue_date || todayIso()),
      due_date: String(payload.due_date || todayIso()),
      status: (String(payload.status || existing?.status || 'Belum Bayar') as InvoiceStatus),
      discount_type: discountType,
      discount_value: discountValue,
      tax_enabled: taxEnabled,
      tax_rate: taxRate,
      subtotal: totals.subtotal,
      discount_amount: totals.discountAmount,
      tax_amount: totals.taxAmount,
      grand_total: totals.grandTotal,
      paid_amount: existing?.paid_amount || 0,
      remaining_amount: totals.grandTotal,
      notes: String(payload.notes || ''),
      terms: String(payload.terms || ''),
      created_at: existing?.created_at || nowTimestamp(),
      updated_at: nowTimestamp(),
      items,
      payments: existing?.payments || [],
    };

    const finalRecord = applyPaymentTotals(baseRecord);
    await setDoc(userDoc('invoices', invoiceId), finalRecord);
    return (await getInvoiceDetail(invoiceId))!;
  }

  async function convertRabToInvoice(payload: ConvertRabPayload): Promise<InvoiceDetail> {
    const rab = await getRabDetail(Number(payload.rab_id));
    if (!rab) throw new Error('Dokumen RAB tidak ditemukan.');

    const company = await getCompanyProfile();
    const mode = payload.mode === 'termin' ? 'termin' : 'full';
    const billingType = payload.billing_type || (mode === 'full' ? 'Penuh' : 'DP');
    const billingPercentage = mode === 'full' ? 100 : Number(payload.billing_percentage || 50);
    const issueDate = payload.issue_date || todayIso();
    const dueDate = payload.due_date || issueDate;
    const includeTax =
      payload.include_tax !== undefined ? Boolean(payload.include_tax) : Boolean(rab.tax_enabled);

    let invoiceItems: Array<Record<string, unknown>> = [];
    let discountType: 'percent' | 'amount' = 'amount';
    let discountValue = 0;

    if (mode === 'full') {
      for (const sec of rab.sections || []) {
        for (const it of sec.items || []) {
          invoiceItems.push({
            section_title: sec.title || '',
            name: it.name,
            description: it.description,
            qty: it.qty,
            unit: it.unit,
            unit_price: it.unit_price,
          });
        }
      }
      discountType = rab.discount_type || 'amount';
      discountValue = Number(rab.discount_value || 0);
    } else {
      const rabAfterDiscount = Math.max(
        0,
        Number(rab.subtotal || 0) - Number(rab.discount_amount || 0)
      );
      const terminBaseAmount =
        payload.custom_amount && Number(payload.custom_amount) > 0
          ? Number(payload.custom_amount)
          : Math.round((rabAfterDiscount * billingPercentage) / 100);

      const label =
        billingType === 'DP'
          ? `Uang Muka (DP ${billingPercentage}%)`
          : billingType === 'Pelunasan'
            ? `Pelunasan (${billingPercentage}%)`
            : `Pembayaran ${billingType} (${billingPercentage}%)`;

      invoiceItems = [
        {
          section_title: 'Tagihan Termin Pekerjaan',
          name: `${label} — ${rab.title || rab.project_name || ''}`,
          description: `Berdasarkan RAB No. ${rab.rab_number} (Total Nilai RAB: Rp ${Number(rab.grand_total || 0).toLocaleString('id-ID')})`,
          qty: 1,
          unit: 'Paket',
          unit_price: terminBaseAmount,
        },
      ];
    }

    return saveInvoice({
      rab_id: rab.id,
      project_id: rab.project_id,
      client_id: rab.client_id,
      title: payload.title || `Tagihan ${billingType} - ${rab.title || ''}`,
      billing_type: billingType,
      billing_percentage: billingPercentage,
      issue_date: issueDate,
      due_date: dueDate,
      status: 'Belum Bayar',
      discount_type: discountType,
      discount_value: discountValue,
      tax_enabled: includeTax,
      tax_rate: Number(rab.tax_rate ?? company.default_tax_rate ?? 11),
      notes: payload.notes || `Referensi RAB: ${rab.rab_number}`,
      terms: company.default_invoice_terms || '',
      items: invoiceItems,
    });
  }

  async function addInvoicePayment(
    invoiceId: number,
    data: { payment_date: string; amount: number; method: string; reference: string; notes: string }
  ): Promise<InvoiceDetail> {
    const amount = Math.max(0, Number(data.amount || 0));
    if (amount <= 0) throw new Error('Nominal pembayaran harus lebih besar dari 0.');

    const snap = await getDoc(userDoc('invoices', invoiceId));
    if (!snap.exists()) throw new Error('Invoice tidak ditemukan.');
    const inv = snap.data() as InvoiceDetail;
    const paymentId = await nextId('payments');
    const newPayment: InvoicePayment = {
      id: paymentId,
      invoice_id: invoiceId,
      payment_date: String(data.payment_date || todayIso()),
      amount,
      method: String(data.method || 'Transfer Bank'),
      reference: String(data.reference || ''),
      notes: String(data.notes || ''),
      created_at: nowTimestamp(),
    };
    const updated = applyPaymentTotals({
      ...inv,
      payments: [...(inv.payments || []), newPayment],
    });
    await setDoc(userDoc('invoices', invoiceId), updated);
    return (await getInvoiceDetail(invoiceId))!;
  }

  async function deleteInvoicePayment(paymentId: number): Promise<InvoiceDetail> {
    const invoices = await getAllDocs<InvoiceDetail>('invoices');
    const target = invoices.find((i) => (i.payments || []).some((p) => p.id === paymentId));
    if (!target) throw new Error('Data pembayaran tidak ditemukan.');
    const updated = applyPaymentTotals({
      ...target,
      payments: (target.payments || []).filter((p) => p.id !== paymentId),
    });
    await setDoc(userDoc('invoices', target.id), updated);
    return (await getInvoiceDetail(target.id))!;
  }

  async function updateInvoiceStatus(id: number, status: string): Promise<InvoiceDetail> {
    const snap = await getDoc(userDoc('invoices', id));
    if (!snap.exists()) throw new Error('Invoice tidak ditemukan.');
    const inv = snap.data() as InvoiceDetail;
    await setDoc(userDoc('invoices', id), {
      ...inv,
      status: status as InvoiceStatus,
      updated_at: nowTimestamp(),
    });
    return (await getInvoiceDetail(id))!;
  }

  async function deleteInvoice(id: number): Promise<{ ok: boolean }> {
    await deleteDoc(userDoc('invoices', id));
    return { ok: true };
  }

  // ==================== SURAT JALAN & BAST ====================

  async function getNextDeliveryNumber(docType: DeliveryDocType, docDate?: string): Promise<string> {
    const [company, deliveries] = await Promise.all([
      getCompanyProfile(),
      getAllDocs<DeliveryDetail>('deliveries'),
    ]);
    const rawPrefix =
      docType === 'BAST'
        ? String(company.bast_prefix || 'BAST/TS')
        : String(company.sj_prefix || 'SJ/TS');
    const prefix = rawPrefix.replace(/\/+$/, '');
    const { year, month } = getYearMonth(docDate);
    const matchPrefix = `${prefix}/${year}/${month}/`;
    const matching = deliveries
      .map((d) => d.doc_number)
      .filter((n) => n && n.startsWith(matchPrefix))
      .sort()
      .reverse();
    let seq = 1;
    if (matching.length > 0) {
      const parts = matching[0].split('/');
      const lastNum = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(lastNum)) seq = lastNum + 1;
    }
    return `${matchPrefix}${padNumber(seq, 4)}`;
  }

  async function listDeliveries(docType?: DeliveryDocType): Promise<DeliveryDocument[]> {
    await ensureSeeded();
    const [deliveries, clients, projects, rabs] = await Promise.all([
      getAllDocs<DeliveryDetail>('deliveries'),
      getAllDocs<Client>('clients'),
      getAllDocs<Project>('projects'),
      getAllDocs<RabDetail>('rabs'),
    ]);
    const clientMap = new Map(clients.map((c) => [c.id, c]));
    const projMap = new Map(projects.map((p) => [p.id, p]));
    const rabMap = new Map(rabs.map((r) => [r.id, r]));

    return deliveries
      .filter((d) => (!docType ? true : d.doc_type === docType))
      .map((d) => {
        const c = clientMap.get(d.client_id);
        const p = d.project_id ? projMap.get(d.project_id) : undefined;
        const r = d.rab_id ? rabMap.get(d.rab_id) : undefined;
        return {
          ...d,
          client_name: c?.name,
          client_pic: c?.pic_name,
          project_name: p?.name,
          rab_number: r?.rab_number,
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
  }

  async function getDeliveryDetail(id: number): Promise<DeliveryDetail | null> {
    const snap = await getDoc(userDoc('deliveries', id));
    if (!snap.exists()) return null;
    const d = snap.data() as DeliveryDetail;
    const [clients, projects, rabs] = await Promise.all([
      getAllDocs<Client>('clients'),
      getAllDocs<Project>('projects'),
      getAllDocs<RabDetail>('rabs'),
    ]);
    const c = clients.find((x) => x.id === d.client_id);
    const p = d.project_id ? projects.find((x) => x.id === d.project_id) : undefined;
    const r = d.rab_id ? rabs.find((x) => x.id === d.rab_id) : undefined;
    return {
      ...d,
      client_name: c?.name,
      client_pic: c?.pic_name,
      client_address: c?.address,
      client_phone: c?.phone,
      project_name: p?.name,
      rab_number: r?.rab_number,
      items: d.items || [],
    };
  }

  async function saveDelivery(payload: Record<string, unknown>): Promise<DeliveryDetail> {
    const docType: DeliveryDocType = payload.doc_type === 'BAST' ? 'BAST' : 'SURAT_JALAN';
    let deliveryId = Number(payload.id || 0);
    let existingCreatedAt = nowTimestamp();
    if (deliveryId > 0) {
      const ex = await getDoc(userDoc('deliveries', deliveryId));
      if (ex.exists()) {
        existingCreatedAt = (ex.data() as DeliveryDetail).created_at || existingCreatedAt;
      }
    } else {
      deliveryId = await nextId('deliveries');
    }

    const docNumber =
      String(payload.doc_number || '').trim() ||
      (await getNextDeliveryNumber(docType, String(payload.doc_date || '')));

    const rawItems = (payload.items as Array<Record<string, unknown>>) || [];
    const items: DeliveryItem[] = rawItems.map((it, idx) => ({
      id: idx + 1,
      delivery_id: deliveryId,
      name: String(it.name || ''),
      description: String(it.description || ''),
      qty: Math.max(0, Number(it.qty) || 0),
      unit: String(it.unit || 'Unit'),
      condition_note: String(
        it.condition_note || (docType === 'BAST' ? 'Terpasang & Berfungsi Baik' : 'Baik & Lengkap')
      ),
      sort_order: idx,
    }));

    const record: DeliveryDetail = {
      id: deliveryId,
      doc_type: docType,
      doc_number: docNumber,
      project_id: payload.project_id ? Number(payload.project_id) : null,
      rab_id: payload.rab_id ? Number(payload.rab_id) : null,
      client_id: Number(payload.client_id),
      title: String(payload.title || ''),
      doc_date: String(payload.doc_date || todayIso()),
      location: String(payload.location || ''),
      recipient_name: String(payload.recipient_name || ''),
      recipient_title: String(payload.recipient_title || ''),
      courier_name: String(payload.courier_name || ''),
      vehicle_info: String(payload.vehicle_info || ''),
      work_summary: String(payload.work_summary || ''),
      warranty_notes: String(payload.warranty_notes || ''),
      notes: String(payload.notes || ''),
      status: payload.status === 'Selesai' ? 'Selesai' : 'Draft',
      created_at: existingCreatedAt,
      updated_at: nowTimestamp(),
      items,
    };

    await setDoc(userDoc('deliveries', deliveryId), record);
    return (await getDeliveryDetail(deliveryId))!;
  }

  async function createDeliveryFromRab(
    rabId: number,
    docType: DeliveryDocType
  ): Promise<DeliveryDetail> {
    const rab = await getRabDetail(rabId);
    if (!rab) throw new Error('RAB tidak ditemukan.');
    const isBast = docType === 'BAST';
    const items: Array<Record<string, unknown>> = [];
    for (const sec of rab.sections || []) {
      for (const it of sec.items || []) {
        items.push({
          name: it.name,
          description: it.description,
          qty: it.qty,
          unit: it.unit,
          condition_note: isBast ? 'Terpasang & Berfungsi Baik' : 'Baik & Lengkap',
        });
      }
    }

    return saveDelivery({
      doc_type: isBast ? 'BAST' : 'SURAT_JALAN',
      project_id: rab.project_id,
      rab_id: rabId,
      client_id: rab.client_id,
      title: isBast
        ? `BAST Pekerjaan — ${rab.project_name || rab.title || ''}`
        : `Pengiriman Perangkat & Material — ${rab.project_name || rab.title || ''}`,
      doc_date: todayIso(),
      location: rab.project_location || rab.client_address || '',
      recipient_name: rab.client_pic || '',
      recipient_title: 'Perwakilan Klien / Penerima',
      courier_name: 'Tim Teknisi TECH SOLUTION',
      vehicle_info: '',
      work_summary: isBast
        ? `Seluruh rangkaian pekerjaan "${rab.project_name || rab.title || ''}" sesuai RAB No. ${rab.rab_number} telah selesai dilaksanakan, diuji coba bersama, dan diterima dalam kondisi baik dan berfungsi normal.`
        : '',
      warranty_notes:
        'Garansi perangkat mengikuti ketentuan distributor resmi dan garansi instalasi/pekerjaan berlaku selama 30 hari kalender sejak tanggal BAST ditandatangani.',
      notes: `Referensi RAB: ${rab.rab_number}`,
      status: 'Draft',
      items,
    });
  }

  async function deleteDelivery(id: number): Promise<{ ok: boolean }> {
    await deleteDoc(userDoc('deliveries', id));
    return { ok: true };
  }

  // ==================== DASHBOARD ====================

  async function getDashboardStats(): Promise<DashboardStats> {
    await ensureSeeded();
    const [projects, clients, rabs, invoices] = await Promise.all([
      getAllDocs<Project>('projects'),
      getAllDocs<Client>('clients'),
      listRabs(),
      listInvoices(),
    ]);

    const activeStatuses = new Set(['Draft', 'Penawaran', 'Disetujui', 'Berjalan']);
    const activeProjects = projects.filter((p) => activeStatuses.has(p.status)).length;
    const approvedRabs = rabs.filter((r) => r.status === 'Disetujui');
    const activeInvoices = invoices.filter((i) => i.status !== 'Dibatalkan');

    const overdueInvoices = invoices
      .filter(
        (inv) =>
          inv.status === 'Jatuh Tempo' ||
          (inv.status !== 'Lunas' &&
            inv.status !== 'Dibatalkan' &&
            Number(inv.remaining_amount || 0) > 0)
      )
      .slice(0, 6);

    return {
      active_projects: activeProjects,
      total_clients: clients.length,
      approved_rab_total: approvedRabs.reduce((s, r) => s + Number(r.grand_total || 0), 0),
      approved_rab_count: approvedRabs.length,
      total_invoiced: activeInvoices.reduce((s, i) => s + Number(i.grand_total || 0), 0),
      total_paid: activeInvoices.reduce((s, i) => s + Number(i.paid_amount || 0), 0),
      total_receivables: activeInvoices.reduce((s, i) => s + Number(i.remaining_amount || 0), 0),
      overdue_invoices: overdueInvoices,
      recent_rabs: rabs.slice(0, 6),
      recent_invoices: invoices.slice(0, 6),
    };
  }

  // ==================== BROWSER UTILITIES (PDF / PRINT / BACKUP) ====================

  async function exportPdf(html: string, defaultFileName: string) {
    await printDocumentViaIframe(html, defaultFileName);
    return { canceled: false, filePath: `${defaultFileName} (via Dialog Print/Save as PDF)` };
  }

  async function printHtml(html: string) {
    await printDocumentViaIframe(html);
    return { success: true };
  }

  async function pickImage() {
    return pickImageFileBrowser();
  }

  async function getDbInfo(): Promise<DbInfo> {
    const [clients, catalog, projects, rabs, invoices, deliveries] = await Promise.all([
      getAllDocs('clients'),
      getAllDocs('catalog'),
      getAllDocs('projects'),
      getAllDocs('rabs'),
      getAllDocs('invoices'),
      getAllDocs('deliveries'),
    ]);
    const approxBytes = new Blob([
      JSON.stringify({ clients, catalog, projects, rabs, invoices, deliveries }),
    ]).size;
    return {
      path: `Cloud Firestore (Firebase Project: ${firebaseProjectId})`,
      sizeBytes: approxBytes,
    };
  }

  async function backupDatabase(): Promise<{ canceled: boolean; filePath?: string }> {
    const [company_profile, countersSnap, clients, catalog, projects, rabs, invoices, deliveries] =
      await Promise.all([
        getCompanyProfile(),
        getDoc(userDoc('meta', 'counters')),
        getAllDocs('clients'),
        getAllDocs('catalog'),
        getAllDocs('projects'),
        getAllDocs('rabs'),
        getAllDocs('invoices'),
        getAllDocs('deliveries'),
      ]);

    const payload = {
      app: 'tech-solution-rab-invoice',
      version: 1,
      exported_at: nowTimestamp(),
      company_profile,
      counters: countersSnap.exists() ? countersSnap.data() : {},
      clients,
      catalog,
      projects,
      rabs,
      invoices,
      deliveries,
    };

    const fileName = `tech-solution-backup-${todayIso()}.json`;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return { canceled: false, filePath: fileName };
  }

  async function restoreDatabase(): Promise<{ canceled: boolean; filePath?: string }> {
    const picked = await pickJsonFileBrowser();
    if (picked.canceled || !picked.text) return { canceled: true };

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(picked.text);
    } catch {
      throw new Error('File backup tidak valid (bukan format JSON).');
    }

    if (parsed.app !== 'tech-solution-rab-invoice') {
      throw new Error('File JSON ini bukan backup dari aplikasi TECH SOLUTION RAB & Invoice.');
    }

    const cols = ['clients', 'catalog', 'projects', 'rabs', 'invoices', 'deliveries'] as const;
    for (const colName of cols) {
      const existing = await getDocs(userCol(colName));
      const delBatch = writeBatch(db);
      existing.docs.forEach((d) => delBatch.delete(d.ref));
      await delBatch.commit();

      const items = (parsed[colName] as Array<Record<string, unknown>>) || [];
      if (items.length > 0) {
        const addBatch = writeBatch(db);
        items.forEach((item) => {
          addBatch.set(userDoc(colName, Number(item.id)), item);
        });
        await addBatch.commit();
      }
    }

    if (parsed.company_profile) {
      await setDoc(userDoc('meta', 'company_profile'), parsed.company_profile);
    }
    if (parsed.counters) {
      await setDoc(userDoc('meta', 'counters'), parsed.counters);
    }

    return { canceled: false, filePath: picked.name || 'backup.json' };
  }

  return {
    getDashboardStats,
    getCompanyProfile,
    updateCompanyProfile,
    listClients,
    createClient,
    updateClient,
    deleteClient,
    listCatalog,
    createCatalogItem,
    updateCatalogItem,
    deleteCatalogItem,
    listProjects,
    getProjectDetail,
    createProject,
    updateProject,
    deleteProject,
    listRabs,
    getRabDetail,
    getNextRabNumber,
    saveRab,
    duplicateRab,
    updateRabStatus,
    deleteRab,
    listInvoices,
    getInvoiceDetail,
    getNextInvoiceNumber,
    saveInvoice,
    convertRabToInvoice,
    addInvoicePayment,
    deleteInvoicePayment,
    updateInvoiceStatus,
    deleteInvoice,
    listDeliveries,
    getDeliveryDetail,
    getNextDeliveryNumber,
    saveDelivery,
    createDeliveryFromRab,
    deleteDelivery,
    exportPdf,
    printHtml,
    pickImage,
    getDbInfo,
    backupDatabase,
    restoreDatabase,
  };
}

let webApiInstalled = false;

export function isElectronRuntime(): boolean {
  return typeof window !== 'undefined' && Boolean(window.api) && !webApiInstalled;
}

export function installFirebaseWebApi(uid: string): void {
  window.api = createFirebaseWebApi(uid);
  webApiInstalled = true;
}
