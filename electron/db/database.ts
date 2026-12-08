import initSqlJs, { Database, SqlValue } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { app } from 'electron';

let dbInstance: Database | null = null;
let dbFilePath = '';

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS company_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT 'TECH SOLUTION',
  tagline TEXT NOT NULL DEFAULT 'IT Infrastructure, Networking, CCTV & Software Solution',
  address TEXT NOT NULL DEFAULT 'Jl. Teknologi Raya No. 88, Indonesia',
  phone TEXT NOT NULL DEFAULT '0812-0000-0000',
  email TEXT NOT NULL DEFAULT 'info@techsolution.co.id',
  website TEXT NOT NULL DEFAULT 'www.techsolution.co.id',
  npwp TEXT NOT NULL DEFAULT '',
  bank_name TEXT NOT NULL DEFAULT 'Bank BCA',
  bank_account_number TEXT NOT NULL DEFAULT '1234567890',
  bank_account_holder TEXT NOT NULL DEFAULT 'TECH SOLUTION',
  signer_name TEXT NOT NULL DEFAULT 'Direktur TECH SOLUTION',
  signer_title TEXT NOT NULL DEFAULT 'Pimpinan / Direktur',
  logo_data TEXT NOT NULL DEFAULT '',
  signature_data TEXT NOT NULL DEFAULT '',
  rab_prefix TEXT NOT NULL DEFAULT 'RAB/TS',
  invoice_prefix TEXT NOT NULL DEFAULT 'INV/TS',
  sj_prefix TEXT NOT NULL DEFAULT 'SJ/TS',
  bast_prefix TEXT NOT NULL DEFAULT 'BAST/TS',
  kwitansi_prefix TEXT NOT NULL DEFAULT 'KWT/TS',
  pdf_theme_color TEXT NOT NULL DEFAULT '#1e3a8a',
  default_tax_rate REAL NOT NULL DEFAULT 11,
  default_rab_terms TEXT NOT NULL DEFAULT '1. Penawaran harga berlaku selama 14 hari kalender sejak tanggal diterbitkan.\n2. Harga belum termasuk pekerjaan di luar rincian RAB di atas.\n3. Pembayaran DP sebesar 50% dilakukan sebelum pekerjaan dimulai, pelunasan 50% setelah serah terima pekerjaan (BAST).\n4. Garansi perangkat mengikuti ketentuan distributor resmi & garansi instalasi selama 30 hari.',
  default_invoice_terms TEXT NOT NULL DEFAULT '1. Pembayaran harap ditransfer ke rekening resmi TECH SOLUTION yang tertera di atas.\n2. Mohon mencantumkan Nomor Invoice pada berita transfer dan mengirimkan bukti transfer.\n3. Pembayaran dianggap sah setelah dana efektif masuk ke rekening kami.',
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  pic_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  npwp TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS catalog_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Perangkat & Material',
  unit TEXT NOT NULL DEFAULT 'Unit',
  unit_price REAL NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  client_id INTEGER NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Draft',
  start_date TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS rab_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rab_number TEXT NOT NULL UNIQUE,
  project_id INTEGER NOT NULL,
  client_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  issue_date TEXT NOT NULL,
  valid_until TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Draft',
  discount_type TEXT NOT NULL DEFAULT 'amount',
  discount_value REAL NOT NULL DEFAULT 0,
  tax_enabled INTEGER NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 11,
  subtotal REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  grand_total REAL NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  terms TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS rab_sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rab_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (rab_id) REFERENCES rab_documents(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rab_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rab_id INTEGER NOT NULL,
  section_id INTEGER NOT NULL,
  catalog_item_id INTEGER,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  qty REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'Unit',
  unit_price REAL NOT NULL DEFAULT 0,
  total_price REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (rab_id) REFERENCES rab_documents(id) ON DELETE CASCADE,
  FOREIGN KEY (section_id) REFERENCES rab_sections(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_number TEXT NOT NULL UNIQUE,
  rab_id INTEGER,
  project_id INTEGER,
  client_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  billing_type TEXT NOT NULL DEFAULT 'Penuh',
  billing_percentage REAL NOT NULL DEFAULT 100,
  issue_date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Belum Bayar',
  discount_type TEXT NOT NULL DEFAULT 'amount',
  discount_value REAL NOT NULL DEFAULT 0,
  tax_enabled INTEGER NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 11,
  subtotal REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  grand_total REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  remaining_amount REAL NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  terms TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (rab_id) REFERENCES rab_documents(id) ON DELETE SET NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL,
  section_title TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  qty REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'Unit',
  unit_price REAL NOT NULL DEFAULT 0,
  total_price REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS invoice_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL,
  payment_date TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  method TEXT NOT NULL DEFAULT 'Transfer Bank',
  reference TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS delivery_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doc_type TEXT NOT NULL DEFAULT 'SURAT_JALAN',
  doc_number TEXT NOT NULL UNIQUE,
  project_id INTEGER,
  rab_id INTEGER,
  client_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  doc_date TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  recipient_name TEXT NOT NULL DEFAULT '',
  recipient_title TEXT NOT NULL DEFAULT '',
  courier_name TEXT NOT NULL DEFAULT '',
  vehicle_info TEXT NOT NULL DEFAULT '',
  work_summary TEXT NOT NULL DEFAULT '',
  warranty_notes TEXT NOT NULL DEFAULT 'Garansi perangkat mengikuti ketentuan distributor resmi dan garansi instalasi/pekerjaan berlaku selama 30 hari kalender sejak tanggal BAST ditandatangani.',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Draft',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  FOREIGN KEY (rab_id) REFERENCES rab_documents(id) ON DELETE SET NULL,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS delivery_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  delivery_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  qty REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'Unit',
  condition_note TEXT NOT NULL DEFAULT 'Baik & Lengkap',
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (delivery_id) REFERENCES delivery_documents(id) ON DELETE CASCADE
);
`;

function resolveWasmPath(): string {
  const candidates = [
    path.join(process.resourcesPath || '', 'app.asar.unpacked', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    path.join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
  ];
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return require.resolve('sql.js/dist/sql-wasm.wasm');
}

export async function initDatabase(): Promise<void> {
  const userDataDir = app.getPath('userData');
  fs.mkdirSync(userDataDir, { recursive: true });
  dbFilePath = path.join(userDataDir, 'tech-solution.db');

  const wasmPath = resolveWasmPath();
  const SQL = await initSqlJs({
    locateFile: () => wasmPath,
  });

  if (fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  dbInstance.run(SCHEMA_SQL);
  runMigrations();
  seedDefaults();
  persistDatabase();
}

function runMigrations(): void {
  const cols = queryAll<{ name: string }>('PRAGMA table_info(company_profile)').map((c) => c.name);
  const additions: Array<[string, string]> = [
    ['sj_prefix', "TEXT NOT NULL DEFAULT 'SJ/TS'"],
    ['bast_prefix', "TEXT NOT NULL DEFAULT 'BAST/TS'"],
    ['kwitansi_prefix', "TEXT NOT NULL DEFAULT 'KWT/TS'"],
    ['pdf_theme_color', "TEXT NOT NULL DEFAULT '#1e3a8a'"],
  ];
  for (const [col, def] of additions) {
    if (!cols.includes(col)) {
      getDb().run(`ALTER TABLE company_profile ADD COLUMN ${col} ${def}`);
    }
  }
}

const DEFAULT_LOGO_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect x="6" y="6" width="148" height="148" rx="28" fill="url(#bg)"/><rect x="14" y="14" width="132" height="132" rx="22" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/><path d="M38 48 H122 M80 48 V114" stroke="#ffffff" stroke-width="12" stroke-linecap="round"/><path d="M98 76 C98 67, 118 67, 118 77 C118 88, 96 89, 96 101 C96 111, 118 112, 120 102" fill="none" stroke="#38bdf8" stroke-width="9" stroke-linecap="round"/><circle cx="46" cy="104" r="6" fill="#38bdf8"/><circle cx="62" cy="104" r="4" fill="rgba(255,255,255,0.75)"/><path d="M46 82 V98 M46 82 H62" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="3.5" stroke-linecap="round"/></svg>`
)}`;

function seedDefaults(): void {
  const profile = queryOne<{ id: number; logo_data: string }>(
    'SELECT id, logo_data FROM company_profile WHERE id = 1'
  );
  if (!profile) {
    run('INSERT INTO company_profile (id, name, logo_data) VALUES (1, ?, ?)', [
      'TECH SOLUTION',
      DEFAULT_LOGO_SVG,
    ]);
  } else if (!profile.logo_data) {
    run('UPDATE company_profile SET logo_data = ? WHERE id = 1', [DEFAULT_LOGO_SVG]);
  }

  const catalogCount = queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM catalog_items');
  if (catalogCount && catalogCount.cnt === 0) {
    const starterItems = [
      ['MAT-001', 'Kamera IP CCTV 4MP Indoor/Outdoor PoE', 'Perangkat & Material', 'Unit', 650000, 'Resolusi 4MP, IR Night Vision 30m, PoE'],
      ['MAT-002', 'NVR 8 Channel 4K + HDD 2TB Surveillance', 'Perangkat & Material', 'Set', 2450000, 'Network Video Recorder 8 Ch lengkap HDD 2TB'],
      ['MAT-003', 'Switch PoE 8 Port Gigabit Unmanaged', 'Perangkat & Material', 'Unit', 850000, '8 Port PoE+ 2 Port Uplink Gigabit'],
      ['MAT-004', 'Kabel UTP Cat6 Belden / Commscope', 'Perangkat & Material', 'Meter', 8500, 'Kabel LAN Cat6 original per meter'],
      ['MAT-005', 'Access Point WiFi 6 Dual Band Ceiling', 'Perangkat & Material', 'Unit', 1450000, 'WiFi 6 AX1800, support PoE'],
      ['JAS-001', 'Jasa Instalasi & Tarik Kabel Titik CCTV/LAN', 'Jasa Instalasi & Konfigurasi', 'Titik', 250000, 'Termasuk crimping, pelabelan, dan testing'],
      ['JAS-002', 'Jasa Konfigurasi Mikrotik / Router & Jaringan', 'Jasa Instalasi & Konfigurasi', 'Paket', 1500000, 'Setup VLAN, firewall, failover & dokumentasi'],
      ['JAS-003', 'Jasa Pengembangan Aplikasi / Website Custom', 'Software & Lisensi', 'Paket', 8500000, 'Analisa, UI/UX, pengembangan, testing & deploy'],
      ['MNT-001', 'Maintenance & Support IT Bulanan', 'Maintenance & Support', 'Bulan', 1750000, 'Preventive maintenance, monitoring & remote support'],
      ['AKO-001', 'Mobilisasi & Akomodasi Tim Teknisi', 'Akomodasi & Lainnya', 'Lot', 350000, 'Transportasi dan perlengkapan kerja di lokasi'],
    ];

    for (const item of starterItems) {
      run(
        `INSERT INTO catalog_items (code, name, category, unit, unit_price, description)
         VALUES (?, ?, ?, ?, ?, ?)`,
        item
      );
    }
  }
}

export function getDb(): Database {
  if (!dbInstance) {
    throw new Error('Database belum diinisialisasi');
  }
  return dbInstance;
}

export function getDbPath(): string {
  return dbFilePath;
}

export function persistDatabase(): void {
  if (!dbInstance || !dbFilePath) return;
  const data = dbInstance.export();
  const tempPath = `${dbFilePath}.tmp`;
  fs.writeFileSync(tempPath, Buffer.from(data));
  fs.renameSync(tempPath, dbFilePath);
}

export function queryAll<T = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = []
): T[] {
  const db = getDb();
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function queryOne<T = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = []
): T | undefined {
  const rows = queryAll<T>(sql, params);
  return rows[0];
}

export function run(sql: string, params: SqlValue[] = []): { lastInsertRowid: number } {
  const db = getDb();
  db.run(sql, params);
  const res = db.exec('SELECT last_insert_rowid() as id');
  const lastId = res.length > 0 && res[0].values.length > 0 ? Number(res[0].values[0][0]) : 0;
  return { lastInsertRowid: lastId };
}

export function backupDatabase(destinationPath: string): void {
  persistDatabase();
  fs.copyFileSync(dbFilePath, destinationPath);
}

export async function restoreDatabase(sourcePath: string): Promise<void> {
  const buffer = fs.readFileSync(sourcePath);
  // Validate SQLite file header ("SQLite format 3\0")
  const header = buffer.subarray(0, 15).toString('utf8');
  if (header !== 'SQLite format 3') {
    throw new Error('File yang dipilih bukan file database SQLite yang valid.');
  }

  const wasmPath = resolveWasmPath();
  const SQL = await initSqlJs({ locateFile: () => wasmPath });
  const testDb = new SQL.Database(buffer);

  // Validate required tables exist
  const tablesRes = testDb.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('company_profile','clients','projects','rab_documents','invoices')"
  );
  const foundCount = tablesRes.length > 0 ? tablesRes[0].values.length : 0;
  if (foundCount < 5) {
    testDb.close();
    throw new Error('Struktur database tidak cocok dengan aplikasi TECH SOLUTION RAB & Invoice.');
  }

  if (dbInstance) {
    dbInstance.close();
  }
  dbInstance = testDb;
  dbInstance.run('PRAGMA foreign_keys = ON;');
  persistDatabase();
}
