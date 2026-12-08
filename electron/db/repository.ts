import { persistDatabase, queryAll, queryOne, run } from './database';
import { OFFICIAL_TECH_SOLUTION_LOGO } from '../assets/officialLogo';

function padNumber(n: number, len = 4): string {
  return String(n).padStart(len, '0');
}

function getYearMonth(dateStr?: string): { year: string; month: string } {
  const d = dateStr ? new Date(dateStr) : new Date();
  const valid = !isNaN(d.getTime()) ? d : new Date();
  const year = String(valid.getFullYear());
  const month = String(valid.getMonth() + 1).padStart(2, '0');
  return { year, month };
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

// ==================== COMPANY PROFILE ====================

export function getCompanyProfile() {
  return queryOne('SELECT * FROM company_profile WHERE id = 1');
}

export function updateCompanyProfile(data: Record<string, unknown>) {
  run(
    `UPDATE company_profile SET
      name = ?, tagline = ?, address = ?, phone = ?, email = ?, website = ?, npwp = ?,
      bank_name = ?, bank_account_number = ?, bank_account_holder = ?,
      signer_name = ?, signer_title = ?, logo_data = ?, avatar_data = ?, signature_data = ?,
      rab_prefix = ?, invoice_prefix = ?, sj_prefix = ?, bast_prefix = ?, kwitansi_prefix = ?,
      pdf_theme_color = ?, default_tax_rate = ?,
      default_rab_terms = ?, default_invoice_terms = ?,
      updated_at = datetime('now', 'localtime')
     WHERE id = 1`,
    [
      String(data.name || 'TECH SOLUTION'),
      String(data.tagline || ''),
      String(data.address || ''),
      String(data.phone || ''),
      String(data.email || ''),
      String(data.website || ''),
      String(data.npwp || ''),
      String(data.bank_name || ''),
      String(data.bank_account_number || ''),
      String(data.bank_account_holder || ''),
      String(data.signer_name || ''),
      String(data.signer_title || ''),
      OFFICIAL_TECH_SOLUTION_LOGO,
      String(data.avatar_data || ''),
      String(data.signature_data || ''),
      String(data.rab_prefix || 'RAB/TS'),
      String(data.invoice_prefix || 'INV/TS'),
      String(data.sj_prefix || 'SJ/TS'),
      String(data.bast_prefix || 'BAST/TS'),
      String(data.kwitansi_prefix || 'KWT/TS'),
      String(data.pdf_theme_color || '#1e3a8a'),
      Number(data.default_tax_rate ?? 11),
      String(data.default_rab_terms || ''),
      String(data.default_invoice_terms || ''),
    ]
  );
  persistDatabase();
  return getCompanyProfile();
}

// ==================== CLIENTS ====================

export function listClients() {
  return queryAll('SELECT * FROM clients ORDER BY name ASC');
}

export function createClient(data: Record<string, unknown>) {
  const { lastInsertRowid } = run(
    `INSERT INTO clients (name, pic_name, phone, email, address, npwp, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      String(data.name || ''),
      String(data.pic_name || ''),
      String(data.phone || ''),
      String(data.email || ''),
      String(data.address || ''),
      String(data.npwp || ''),
      String(data.notes || ''),
    ]
  );
  persistDatabase();
  return queryOne('SELECT * FROM clients WHERE id = ?', [lastInsertRowid]);
}

export function updateClient(id: number, data: Record<string, unknown>) {
  run(
    `UPDATE clients SET name = ?, pic_name = ?, phone = ?, email = ?, address = ?, npwp = ?, notes = ?
     WHERE id = ?`,
    [
      String(data.name || ''),
      String(data.pic_name || ''),
      String(data.phone || ''),
      String(data.email || ''),
      String(data.address || ''),
      String(data.npwp || ''),
      String(data.notes || ''),
      id,
    ]
  );
  persistDatabase();
  return queryOne('SELECT * FROM clients WHERE id = ?', [id]);
}

export function deleteClient(id: number) {
  const proj = queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM projects WHERE client_id = ?', [id]);
  const inv = queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM invoices WHERE client_id = ?', [id]);
  if ((proj?.cnt || 0) > 0 || (inv?.cnt || 0) > 0) {
    throw new Error('Klien tidak dapat dihapus karena masih memiliki pekerjaan atau invoice terkait.');
  }
  run('DELETE FROM clients WHERE id = ?', [id]);
  persistDatabase();
  return { ok: true };
}

// ==================== CATALOG ITEMS ====================

export function listCatalog() {
  return queryAll('SELECT * FROM catalog_items ORDER BY category ASC, name ASC');
}

export function createCatalogItem(data: Record<string, unknown>) {
  const { lastInsertRowid } = run(
    `INSERT INTO catalog_items (code, name, category, unit, unit_price, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      String(data.code || ''),
      String(data.name || ''),
      String(data.category || 'Perangkat & Material'),
      String(data.unit || 'Unit'),
      Number(data.unit_price || 0),
      String(data.description || ''),
    ]
  );
  persistDatabase();
  return queryOne('SELECT * FROM catalog_items WHERE id = ?', [lastInsertRowid]);
}

export function updateCatalogItem(id: number, data: Record<string, unknown>) {
  run(
    `UPDATE catalog_items SET code = ?, name = ?, category = ?, unit = ?, unit_price = ?, description = ?
     WHERE id = ?`,
    [
      String(data.code || ''),
      String(data.name || ''),
      String(data.category || 'Perangkat & Material'),
      String(data.unit || 'Unit'),
      Number(data.unit_price || 0),
      String(data.description || ''),
      id,
    ]
  );
  persistDatabase();
  return queryOne('SELECT * FROM catalog_items WHERE id = ?', [id]);
}

export function deleteCatalogItem(id: number) {
  run('DELETE FROM catalog_items WHERE id = ?', [id]);
  persistDatabase();
  return { ok: true };
}

// ==================== PROJECTS ====================

export function listProjects() {
  return queryAll(`
    SELECT
      p.*,
      c.name AS client_name,
      c.pic_name AS client_pic,
      (SELECT COUNT(*) FROM rab_documents r WHERE r.project_id = p.id) AS rab_count,
      (SELECT COUNT(*) FROM invoices i WHERE i.project_id = p.id AND i.status != 'Dibatalkan') AS invoice_count,
      COALESCE((SELECT MAX(r.grand_total) FROM rab_documents r WHERE r.project_id = p.id AND r.status = 'Disetujui'),
               (SELECT MAX(r.grand_total) FROM rab_documents r WHERE r.project_id = p.id), 0) AS total_rab_value,
      COALESCE((SELECT SUM(i.grand_total) FROM invoices i WHERE i.project_id = p.id AND i.status != 'Dibatalkan'), 0) AS total_invoiced,
      COALESCE((SELECT SUM(i.paid_amount) FROM invoices i WHERE i.project_id = p.id AND i.status != 'Dibatalkan'), 0) AS total_paid
    FROM projects p
    LEFT JOIN clients c ON c.id = p.client_id
    ORDER BY p.created_at DESC, p.id DESC
  `);
}

export function getProjectDetail(id: number) {
  const project = queryOne<Record<string, unknown>>(
    `SELECT p.*, c.name AS client_name, c.pic_name AS client_pic
     FROM projects p
     LEFT JOIN clients c ON c.id = p.client_id
     WHERE p.id = ?`,
    [id]
  );
  if (!project) return null;
  const client = queryOne('SELECT * FROM clients WHERE id = ?', [Number(project.client_id)]);
  const rabs = queryAll(
    `SELECT r.*, c.name AS client_name, p.name AS project_name,
      COALESCE((SELECT SUM(i.grand_total) FROM invoices i WHERE i.rab_id = r.id AND i.status != 'Dibatalkan'), 0) AS invoiced_total,
      (SELECT COUNT(*) FROM invoices i WHERE i.rab_id = r.id AND i.status != 'Dibatalkan') AS invoice_count
     FROM rab_documents r
     LEFT JOIN clients c ON c.id = r.client_id
     LEFT JOIN projects p ON p.id = r.project_id
     WHERE r.project_id = ?
     ORDER BY r.created_at DESC`,
    [id]
  ).map(normalizeRabRow);

  const invoices = queryAll(
    `SELECT i.*, c.name AS client_name, p.name AS project_name, r.rab_number AS rab_number
     FROM invoices i
     LEFT JOIN clients c ON c.id = i.client_id
     LEFT JOIN projects p ON p.id = i.project_id
     LEFT JOIN rab_documents r ON r.id = i.rab_id
     WHERE i.project_id = ?
     ORDER BY i.created_at DESC`,
    [id]
  ).map(normalizeInvoiceRow);

  return { ...project, client, rabs, invoices };
}

export function createProject(data: Record<string, unknown>) {
  let code = String(data.code || '').trim();
  if (!code) {
    const { year, month } = getYearMonth();
    const countRow = queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM projects');
    code = `PRJ-${year}${month}-${padNumber((countRow?.cnt || 0) + 1, 3)}`;
  }

  const { lastInsertRowid } = run(
    `INSERT INTO projects (code, name, client_id, location, status, start_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      code,
      String(data.name || ''),
      Number(data.client_id),
      String(data.location || ''),
      String(data.status || 'Draft'),
      String(data.start_date || todayIso()),
      String(data.notes || ''),
    ]
  );
  persistDatabase();
  return queryOne(
    `SELECT p.*, c.name AS client_name FROM projects p LEFT JOIN clients c ON c.id = p.client_id WHERE p.id = ?`,
    [lastInsertRowid]
  );
}

export function updateProject(id: number, data: Record<string, unknown>) {
  run(
    `UPDATE projects SET code = ?, name = ?, client_id = ?, location = ?, status = ?, start_date = ?, notes = ?
     WHERE id = ?`,
    [
      String(data.code || ''),
      String(data.name || ''),
      Number(data.client_id),
      String(data.location || ''),
      String(data.status || 'Draft'),
      String(data.start_date || ''),
      String(data.notes || ''),
      id,
    ]
  );
  persistDatabase();
  return queryOne('SELECT * FROM projects WHERE id = ?', [id]);
}

export function deleteProject(id: number) {
  run('DELETE FROM projects WHERE id = ?', [id]);
  persistDatabase();
  return { ok: true };
}

// ==================== RAB DOCUMENTS ====================

function normalizeRabRow(row: Record<string, unknown>) {
  return {
    ...row,
    tax_enabled: Boolean(row.tax_enabled),
  };
}

export function getNextRabNumber(issueDate?: string): string {
  const company = getCompanyProfile() as Record<string, unknown> | undefined;
  const prefix = String(company?.rab_prefix || 'RAB/TS').replace(/\/+$/, '');
  const { year, month } = getYearMonth(issueDate);
  const pattern = `${prefix}/${year}/${month}/%`;
  const rows = queryAll<{ rab_number: string }>(
    'SELECT rab_number FROM rab_documents WHERE rab_number LIKE ? ORDER BY rab_number DESC LIMIT 1',
    [pattern]
  );
  let seq = 1;
  if (rows.length > 0) {
    const parts = rows[0].rab_number.split('/');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) seq = lastNum + 1;
  }
  return `${prefix}/${year}/${month}/${padNumber(seq, 4)}`;
}

export function listRabs() {
  return queryAll(`
    SELECT
      r.*,
      p.name AS project_name,
      p.location AS project_location,
      c.name AS client_name,
      c.pic_name AS client_pic,
      COALESCE((SELECT SUM(i.grand_total) FROM invoices i WHERE i.rab_id = r.id AND i.status != 'Dibatalkan'), 0) AS invoiced_total,
      (SELECT COUNT(*) FROM invoices i WHERE i.rab_id = r.id AND i.status != 'Dibatalkan') AS invoice_count
    FROM rab_documents r
    LEFT JOIN projects p ON p.id = r.project_id
    LEFT JOIN clients c ON c.id = r.client_id
    ORDER BY r.created_at DESC, r.id DESC
  `).map(normalizeRabRow);
}

export function getRabDetail(id: number) {
  const rab = queryOne<Record<string, unknown>>(
    `SELECT
      r.*,
      p.name AS project_name,
      p.location AS project_location,
      c.name AS client_name,
      c.pic_name AS client_pic,
      c.address AS client_address,
      c.phone AS client_phone,
      c.email AS client_email,
      COALESCE((SELECT SUM(i.grand_total) FROM invoices i WHERE i.rab_id = r.id AND i.status != 'Dibatalkan'), 0) AS invoiced_total,
      (SELECT COUNT(*) FROM invoices i WHERE i.rab_id = r.id AND i.status != 'Dibatalkan') AS invoice_count
     FROM rab_documents r
     LEFT JOIN projects p ON p.id = r.project_id
     LEFT JOIN clients c ON c.id = r.client_id
     WHERE r.id = ?`,
    [id]
  );
  if (!rab) return null;

  const sections = queryAll<Record<string, unknown>>(
    'SELECT * FROM rab_sections WHERE rab_id = ? ORDER BY sort_order ASC, id ASC',
    [id]
  );
  const items = queryAll<Record<string, unknown>>(
    'SELECT * FROM rab_items WHERE rab_id = ? ORDER BY sort_order ASC, id ASC',
    [id]
  );

  const groupedSections = sections.map((sec) => ({
    ...sec,
    items: items.filter((it) => Number(it.section_id) === Number(sec.id)),
  }));

  const linkedInvoices = queryAll<Record<string, unknown>>(
    `SELECT i.*, c.name AS client_name, p.name AS project_name
     FROM invoices i
     LEFT JOIN clients c ON c.id = i.client_id
     LEFT JOIN projects p ON p.id = i.project_id
     WHERE i.rab_id = ?
     ORDER BY i.created_at DESC`,
    [id]
  ).map(normalizeInvoiceRow);

  return {
    ...normalizeRabRow(rab),
    sections: groupedSections,
    linked_invoices: linkedInvoices,
  };
}

export function saveRab(payload: Record<string, unknown>) {
  const sections = (payload.sections as Array<Record<string, unknown>>) || [];
  let computedSubtotal = 0;
  for (const sec of sections) {
    const items = (sec.items as Array<Record<string, unknown>>) || [];
    for (const item of items) {
      const qty = Math.max(0, Number(item.qty) || 0);
      const unitPrice = Math.max(0, Number(item.unit_price) || 0);
      computedSubtotal += qty * unitPrice;
    }
  }

  const discountType = payload.discount_type === 'percent' ? 'percent' : 'amount';
  const discountValue = Number(payload.discount_value || 0);
  const taxEnabled = Boolean(payload.tax_enabled);
  const taxRate = Number(payload.tax_rate ?? 11);
  const totals = calcTotals(computedSubtotal, discountType, discountValue, taxEnabled, taxRate);

  const projectId = Number(payload.project_id);
  const project = queryOne<{ client_id: number }>('SELECT client_id FROM projects WHERE id = ?', [projectId]);
  const clientId = Number(payload.client_id || project?.client_id);

  let rabId = Number(payload.id || 0);
  const rabNumber = String(payload.rab_number || '').trim() || getNextRabNumber(String(payload.issue_date || ''));

  if (rabId > 0) {
    run(
      `UPDATE rab_documents SET
        rab_number = ?, project_id = ?, client_id = ?, title = ?, issue_date = ?, valid_until = ?,
        status = ?, discount_type = ?, discount_value = ?, tax_enabled = ?, tax_rate = ?,
        subtotal = ?, discount_amount = ?, tax_amount = ?, grand_total = ?,
        notes = ?, terms = ?, updated_at = datetime('now', 'localtime')
       WHERE id = ?`,
      [
        rabNumber,
        projectId,
        clientId,
        String(payload.title || ''),
        String(payload.issue_date || todayIso()),
        String(payload.valid_until || todayIso()),
        String(payload.status || 'Draft'),
        discountType,
        discountValue,
        taxEnabled ? 1 : 0,
        taxRate,
        totals.subtotal,
        totals.discountAmount,
        totals.taxAmount,
        totals.grandTotal,
        String(payload.notes || ''),
        String(payload.terms || ''),
        rabId,
      ]
    );
    run('DELETE FROM rab_items WHERE rab_id = ?', [rabId]);
    run('DELETE FROM rab_sections WHERE rab_id = ?', [rabId]);
  } else {
    const res = run(
      `INSERT INTO rab_documents (
        rab_number, project_id, client_id, title, issue_date, valid_until, status,
        discount_type, discount_value, tax_enabled, tax_rate,
        subtotal, discount_amount, tax_amount, grand_total, notes, terms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        rabNumber,
        projectId,
        clientId,
        String(payload.title || ''),
        String(payload.issue_date || todayIso()),
        String(payload.valid_until || todayIso()),
        String(payload.status || 'Draft'),
        discountType,
        discountValue,
        taxEnabled ? 1 : 0,
        taxRate,
        totals.subtotal,
        totals.discountAmount,
        totals.taxAmount,
        totals.grandTotal,
        String(payload.notes || ''),
        String(payload.terms || ''),
      ]
    );
    rabId = res.lastInsertRowid;
  }

  sections.forEach((sec, secIdx) => {
    const { lastInsertRowid: sectionId } = run(
      'INSERT INTO rab_sections (rab_id, title, sort_order) VALUES (?, ?, ?)',
      [rabId, String(sec.title || `Kategori ${secIdx + 1}`), secIdx]
    );
    const items = (sec.items as Array<Record<string, unknown>>) || [];
    items.forEach((item, itemIdx) => {
      const qty = Math.max(0, Number(item.qty) || 0);
      const unitPrice = Math.max(0, Number(item.unit_price) || 0);
      const totalPrice = qty * unitPrice;
      run(
        `INSERT INTO rab_items (
          rab_id, section_id, catalog_item_id, name, description, qty, unit, unit_price, total_price, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          rabId,
          sectionId,
          item.catalog_item_id ? Number(item.catalog_item_id) : null,
          String(item.name || ''),
          String(item.description || ''),
          qty,
          String(item.unit || 'Unit'),
          unitPrice,
          totalPrice,
          itemIdx,
        ]
      );
    });
  });

  persistDatabase();
  return getRabDetail(rabId);
}

export function duplicateRab(id: number) {
  const source = getRabDetail(id) as Record<string, unknown> | null;
  if (!source) throw new Error('RAB tidak ditemukan.');
  const newNumber = getNextRabNumber();
  const copyPayload = {
    ...source,
    id: undefined,
    rab_number: newNumber,
    title: `${String(source.title || '')} (Revisi)`,
    status: 'Draft',
    issue_date: todayIso(),
  };
  return saveRab(copyPayload);
}

export function updateRabStatus(id: number, status: string) {
  run("UPDATE rab_documents SET status = ?, updated_at = datetime('now', 'localtime') WHERE id = ?", [
    status,
    id,
  ]);
  persistDatabase();
  return getRabDetail(id);
}

export function deleteRab(id: number) {
  run('DELETE FROM rab_documents WHERE id = ?', [id]);
  persistDatabase();
  return { ok: true };
}

// ==================== INVOICES ====================

function normalizeInvoiceRow(row: Record<string, unknown>) {
  const status = String(row.status || 'Belum Bayar');
  const dueDate = String(row.due_date || '');
  const remaining = Number(row.remaining_amount || 0);
  let computedStatus = status;
  if (
    status !== 'Lunas' &&
    status !== 'Dibatalkan' &&
    remaining > 0 &&
    dueDate &&
    dueDate < todayIso()
  ) {
    computedStatus = 'Jatuh Tempo';
  }
  return {
    ...row,
    tax_enabled: Boolean(row.tax_enabled),
    status: computedStatus,
  };
}

export function getNextInvoiceNumber(issueDate?: string): string {
  const company = getCompanyProfile() as Record<string, unknown> | undefined;
  const prefix = String(company?.invoice_prefix || 'INV/TS').replace(/\/+$/, '');
  const { year, month } = getYearMonth(issueDate);
  const pattern = `${prefix}/${year}/${month}/%`;
  const rows = queryAll<{ invoice_number: string }>(
    'SELECT invoice_number FROM invoices WHERE invoice_number LIKE ? ORDER BY invoice_number DESC LIMIT 1',
    [pattern]
  );
  let seq = 1;
  if (rows.length > 0) {
    const parts = rows[0].invoice_number.split('/');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) seq = lastNum + 1;
  }
  return `${prefix}/${year}/${month}/${padNumber(seq, 4)}`;
}

export function listInvoices() {
  return queryAll(`
    SELECT
      i.*,
      c.name AS client_name,
      c.pic_name AS client_pic,
      p.name AS project_name,
      r.rab_number AS rab_number
    FROM invoices i
    LEFT JOIN clients c ON c.id = i.client_id
    LEFT JOIN projects p ON p.id = i.project_id
    LEFT JOIN rab_documents r ON r.id = i.rab_id
    ORDER BY i.created_at DESC, i.id DESC
  `).map(normalizeInvoiceRow);
}

export function getInvoiceDetail(id: number) {
  const inv = queryOne<Record<string, unknown>>(
    `SELECT
      i.*,
      c.name AS client_name,
      c.pic_name AS client_pic,
      c.address AS client_address,
      c.phone AS client_phone,
      c.email AS client_email,
      p.name AS project_name,
      r.rab_number AS rab_number
     FROM invoices i
     LEFT JOIN clients c ON c.id = i.client_id
     LEFT JOIN projects p ON p.id = i.project_id
     LEFT JOIN rab_documents r ON r.id = i.rab_id
     WHERE i.id = ?`,
    [id]
  );
  if (!inv) return null;

  const items = queryAll(
    'SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY sort_order ASC, id ASC',
    [id]
  );
  const payments = queryAll(
    'SELECT * FROM invoice_payments WHERE invoice_id = ? ORDER BY payment_date DESC, id DESC',
    [id]
  );

  return {
    ...normalizeInvoiceRow(inv),
    items,
    payments,
  };
}

function recalculateInvoicePayments(invoiceId: number) {
  const inv = queryOne<{ grand_total: number; status: string }>(
    'SELECT grand_total, status FROM invoices WHERE id = ?',
    [invoiceId]
  );
  if (!inv) return;

  const sumRow = queryOne<{ paid: number }>(
    'SELECT COALESCE(SUM(amount), 0) as paid FROM invoice_payments WHERE invoice_id = ?',
    [invoiceId]
  );
  const paidAmount = Number(sumRow?.paid || 0);
  const remainingAmount = Math.max(0, Number(inv.grand_total) - paidAmount);

  let newStatus = inv.status;
  if (inv.status !== 'Dibatalkan') {
    if (remainingAmount <= 0 && Number(inv.grand_total) > 0) {
      newStatus = 'Lunas';
    } else if (paidAmount > 0) {
      newStatus = 'Sebagian';
    } else {
      newStatus = 'Belum Bayar';
    }
  }

  run(
    `UPDATE invoices SET paid_amount = ?, remaining_amount = ?, status = ?, updated_at = datetime('now', 'localtime')
     WHERE id = ?`,
    [paidAmount, remainingAmount, newStatus, invoiceId]
  );
}

export function saveInvoice(payload: Record<string, unknown>) {
  const items = (payload.items as Array<Record<string, unknown>>) || [];
  let computedSubtotal = 0;
  for (const item of items) {
    const qty = Math.max(0, Number(item.qty) || 0);
    const unitPrice = Math.max(0, Number(item.unit_price) || 0);
    computedSubtotal += qty * unitPrice;
  }

  const discountType = payload.discount_type === 'percent' ? 'percent' : 'amount';
  const discountValue = Number(payload.discount_value || 0);
  const taxEnabled = Boolean(payload.tax_enabled);
  const taxRate = Number(payload.tax_rate ?? 11);
  const totals = calcTotals(computedSubtotal, discountType, discountValue, taxEnabled, taxRate);

  let invoiceId = Number(payload.id || 0);
  const invoiceNumber =
    String(payload.invoice_number || '').trim() ||
    getNextInvoiceNumber(String(payload.issue_date || ''));

  if (invoiceId > 0) {
    run(
      `UPDATE invoices SET
        invoice_number = ?, rab_id = ?, project_id = ?, client_id = ?, title = ?,
        billing_type = ?, billing_percentage = ?, issue_date = ?, due_date = ?, status = ?,
        discount_type = ?, discount_value = ?, tax_enabled = ?, tax_rate = ?,
        subtotal = ?, discount_amount = ?, tax_amount = ?, grand_total = ?,
        notes = ?, terms = ?, updated_at = datetime('now', 'localtime')
       WHERE id = ?`,
      [
        invoiceNumber,
        payload.rab_id ? Number(payload.rab_id) : null,
        payload.project_id ? Number(payload.project_id) : null,
        Number(payload.client_id),
        String(payload.title || ''),
        String(payload.billing_type || 'Penuh'),
        Number(payload.billing_percentage ?? 100),
        String(payload.issue_date || todayIso()),
        String(payload.due_date || todayIso()),
        String(payload.status || 'Belum Bayar'),
        discountType,
        discountValue,
        taxEnabled ? 1 : 0,
        taxRate,
        totals.subtotal,
        totals.discountAmount,
        totals.taxAmount,
        totals.grandTotal,
        String(payload.notes || ''),
        String(payload.terms || ''),
        invoiceId,
      ]
    );
    run('DELETE FROM invoice_items WHERE invoice_id = ?', [invoiceId]);
  } else {
    const res = run(
      `INSERT INTO invoices (
        invoice_number, rab_id, project_id, client_id, title,
        billing_type, billing_percentage, issue_date, due_date, status,
        discount_type, discount_value, tax_enabled, tax_rate,
        subtotal, discount_amount, tax_amount, grand_total, paid_amount, remaining_amount,
        notes, terms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      [
        invoiceNumber,
        payload.rab_id ? Number(payload.rab_id) : null,
        payload.project_id ? Number(payload.project_id) : null,
        Number(payload.client_id),
        String(payload.title || ''),
        String(payload.billing_type || 'Penuh'),
        Number(payload.billing_percentage ?? 100),
        String(payload.issue_date || todayIso()),
        String(payload.due_date || todayIso()),
        String(payload.status || 'Belum Bayar'),
        discountType,
        discountValue,
        taxEnabled ? 1 : 0,
        taxRate,
        totals.subtotal,
        totals.discountAmount,
        totals.taxAmount,
        totals.grandTotal,
        totals.grandTotal,
        String(payload.notes || ''),
        String(payload.terms || ''),
      ]
    );
    invoiceId = res.lastInsertRowid;
  }

  items.forEach((item, idx) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const unitPrice = Math.max(0, Number(item.unit_price) || 0);
    run(
      `INSERT INTO invoice_items (
        invoice_id, section_title, name, description, qty, unit, unit_price, total_price, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        invoiceId,
        String(item.section_title || ''),
        String(item.name || ''),
        String(item.description || ''),
        qty,
        String(item.unit || 'Unit'),
        unitPrice,
        qty * unitPrice,
        idx,
      ]
    );
  });

  recalculateInvoicePayments(invoiceId);
  persistDatabase();
  return getInvoiceDetail(invoiceId);
}

export function convertRabToInvoice(payload: Record<string, unknown>) {
  const rabId = Number(payload.rab_id);
  const rab = getRabDetail(rabId) as Record<string, unknown> | null;
  if (!rab) throw new Error('Dokumen RAB tidak ditemukan.');

  const company = getCompanyProfile() as Record<string, unknown> | undefined;
  const mode = payload.mode === 'termin' ? 'termin' : 'full';
  const billingType = String(payload.billing_type || (mode === 'full' ? 'Penuh' : 'DP'));
  const billingPercentage = mode === 'full' ? 100 : Number(payload.billing_percentage || 50);
  const issueDate = String(payload.issue_date || todayIso());
  const dueDate = String(payload.due_date || issueDate);
  const includeTax =
    payload.include_tax !== undefined ? Boolean(payload.include_tax) : Boolean(rab.tax_enabled);

  let invoiceItems: Array<Record<string, unknown>> = [];
  let discountType = 'amount';
  let discountValue = 0;

  if (mode === 'full') {
    const sections = (rab.sections as Array<Record<string, unknown>>) || [];
    for (const sec of sections) {
      const secTitle = String(sec.title || '');
      const items = (sec.items as Array<Record<string, unknown>>) || [];
      for (const it of items) {
        invoiceItems.push({
          section_title: secTitle,
          name: it.name,
          description: it.description,
          qty: it.qty,
          unit: it.unit,
          unit_price: it.unit_price,
        });
      }
    }
    discountType = String(rab.discount_type || 'amount');
    discountValue = Number(rab.discount_value || 0);
  } else {
    // Termin / DP / Pelunasan mode: calculate based on RAB net before tax (or custom amount)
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
        name: `${label} — ${String(rab.title || rab.project_name || '')}`,
        description: `Berdasarkan RAB No. ${String(rab.rab_number)} (Total Nilai RAB: Rp ${Number(rab.grand_total || 0).toLocaleString('id-ID')})`,
        qty: 1,
        unit: 'Paket',
        unit_price: terminBaseAmount,
      },
    ];
  }

  return saveInvoice({
    rab_id: rabId,
    project_id: rab.project_id,
    client_id: rab.client_id,
    title: String(payload.title || `Tagihan ${billingType} - ${String(rab.title || '')}`),
    billing_type: billingType,
    billing_percentage: billingPercentage,
    issue_date: issueDate,
    due_date: dueDate,
    status: 'Belum Bayar',
    discount_type: discountType,
    discount_value: discountValue,
    tax_enabled: includeTax,
    tax_rate: Number(rab.tax_rate ?? company?.default_tax_rate ?? 11),
    notes: String(payload.notes || `Referensi RAB: ${String(rab.rab_number)}`),
    terms: String(company?.default_invoice_terms || ''),
    items: invoiceItems,
  });
}

export function addInvoicePayment(invoiceId: number, data: Record<string, unknown>) {
  const amount = Math.max(0, Number(data.amount || 0));
  if (amount <= 0) throw new Error('Nominal pembayaran harus lebih besar dari 0.');

  run(
    `INSERT INTO invoice_payments (invoice_id, payment_date, amount, method, reference, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      invoiceId,
      String(data.payment_date || todayIso()),
      amount,
      String(data.method || 'Transfer Bank'),
      String(data.reference || ''),
      String(data.notes || ''),
    ]
  );
  recalculateInvoicePayments(invoiceId);
  persistDatabase();
  return getInvoiceDetail(invoiceId);
}

export function deleteInvoicePayment(paymentId: number) {
  const row = queryOne<{ invoice_id: number }>(
    'SELECT invoice_id FROM invoice_payments WHERE id = ?',
    [paymentId]
  );
  if (!row) throw new Error('Data pembayaran tidak ditemukan.');
  run('DELETE FROM invoice_payments WHERE id = ?', [paymentId]);
  recalculateInvoicePayments(row.invoice_id);
  persistDatabase();
  return getInvoiceDetail(row.invoice_id);
}

export function updateInvoiceStatus(id: number, status: string) {
  run("UPDATE invoices SET status = ?, updated_at = datetime('now', 'localtime') WHERE id = ?", [
    status,
    id,
  ]);
  persistDatabase();
  return getInvoiceDetail(id);
}

export function deleteInvoice(id: number) {
  run('DELETE FROM invoices WHERE id = ?', [id]);
  persistDatabase();
  return { ok: true };
}

// ==================== SURAT JALAN & BAST ====================

export function getNextDeliveryNumber(docType: string, docDate?: string): string {
  const company = getCompanyProfile() as Record<string, unknown> | undefined;
  const rawPrefix =
    docType === 'BAST'
      ? String(company?.bast_prefix || 'BAST/TS')
      : String(company?.sj_prefix || 'SJ/TS');
  const prefix = rawPrefix.replace(/\/+$/, '');
  const { year, month } = getYearMonth(docDate);
  const pattern = `${prefix}/${year}/${month}/%`;
  const rows = queryAll<{ doc_number: string }>(
    'SELECT doc_number FROM delivery_documents WHERE doc_number LIKE ? ORDER BY doc_number DESC LIMIT 1',
    [pattern]
  );
  let seq = 1;
  if (rows.length > 0) {
    const parts = rows[0].doc_number.split('/');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) seq = lastNum + 1;
  }
  return `${prefix}/${year}/${month}/${padNumber(seq, 4)}`;
}

export function listDeliveries(docType?: string) {
  if (docType) {
    return queryAll(
      `SELECT d.*, c.name AS client_name, c.pic_name AS client_pic, p.name AS project_name, r.rab_number AS rab_number
       FROM delivery_documents d
       LEFT JOIN clients c ON c.id = d.client_id
       LEFT JOIN projects p ON p.id = d.project_id
       LEFT JOIN rab_documents r ON r.id = d.rab_id
       WHERE d.doc_type = ?
       ORDER BY d.created_at DESC, d.id DESC`,
      [docType]
    );
  }
  return queryAll(
    `SELECT d.*, c.name AS client_name, c.pic_name AS client_pic, p.name AS project_name, r.rab_number AS rab_number
     FROM delivery_documents d
     LEFT JOIN clients c ON c.id = d.client_id
     LEFT JOIN projects p ON p.id = d.project_id
     LEFT JOIN rab_documents r ON r.id = d.rab_id
     ORDER BY d.created_at DESC, d.id DESC`
  );
}

export function getDeliveryDetail(id: number) {
  const doc = queryOne<Record<string, unknown>>(
    `SELECT d.*,
      c.name AS client_name, c.pic_name AS client_pic, c.address AS client_address, c.phone AS client_phone,
      p.name AS project_name, r.rab_number AS rab_number
     FROM delivery_documents d
     LEFT JOIN clients c ON c.id = d.client_id
     LEFT JOIN projects p ON p.id = d.project_id
     LEFT JOIN rab_documents r ON r.id = d.rab_id
     WHERE d.id = ?`,
    [id]
  );
  if (!doc) return null;
  const items = queryAll(
    'SELECT * FROM delivery_items WHERE delivery_id = ? ORDER BY sort_order ASC, id ASC',
    [id]
  );
  return { ...doc, items };
}

export function saveDelivery(payload: Record<string, unknown>) {
  const docType = payload.doc_type === 'BAST' ? 'BAST' : 'SURAT_JALAN';
  let deliveryId = Number(payload.id || 0);
  const docNumber =
    String(payload.doc_number || '').trim() ||
    getNextDeliveryNumber(docType, String(payload.doc_date || ''));

  if (deliveryId > 0) {
    run(
      `UPDATE delivery_documents SET
        doc_type = ?, doc_number = ?, project_id = ?, rab_id = ?, client_id = ?,
        title = ?, doc_date = ?, location = ?, recipient_name = ?, recipient_title = ?,
        courier_name = ?, vehicle_info = ?, work_summary = ?, warranty_notes = ?,
        notes = ?, status = ?, updated_at = datetime('now', 'localtime')
       WHERE id = ?`,
      [
        docType,
        docNumber,
        payload.project_id ? Number(payload.project_id) : null,
        payload.rab_id ? Number(payload.rab_id) : null,
        Number(payload.client_id),
        String(payload.title || ''),
        String(payload.doc_date || todayIso()),
        String(payload.location || ''),
        String(payload.recipient_name || ''),
        String(payload.recipient_title || ''),
        String(payload.courier_name || ''),
        String(payload.vehicle_info || ''),
        String(payload.work_summary || ''),
        String(payload.warranty_notes || ''),
        String(payload.notes || ''),
        String(payload.status || 'Draft'),
        deliveryId,
      ]
    );
    run('DELETE FROM delivery_items WHERE delivery_id = ?', [deliveryId]);
  } else {
    const res = run(
      `INSERT INTO delivery_documents (
        doc_type, doc_number, project_id, rab_id, client_id,
        title, doc_date, location, recipient_name, recipient_title,
        courier_name, vehicle_info, work_summary, warranty_notes, notes, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        docType,
        docNumber,
        payload.project_id ? Number(payload.project_id) : null,
        payload.rab_id ? Number(payload.rab_id) : null,
        Number(payload.client_id),
        String(payload.title || ''),
        String(payload.doc_date || todayIso()),
        String(payload.location || ''),
        String(payload.recipient_name || ''),
        String(payload.recipient_title || ''),
        String(payload.courier_name || ''),
        String(payload.vehicle_info || ''),
        String(payload.work_summary || ''),
        String(payload.warranty_notes || ''),
        String(payload.notes || ''),
        String(payload.status || 'Draft'),
      ]
    );
    deliveryId = res.lastInsertRowid;
  }

  const items = (payload.items as Array<Record<string, unknown>>) || [];
  items.forEach((it, idx) => {
    run(
      `INSERT INTO delivery_items (delivery_id, name, description, qty, unit, condition_note, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        deliveryId,
        String(it.name || ''),
        String(it.description || ''),
        Math.max(0, Number(it.qty) || 0),
        String(it.unit || 'Unit'),
        String(it.condition_note || (docType === 'BAST' ? 'Terpasang & Berfungsi Baik' : 'Baik & Lengkap')),
        idx,
      ]
    );
  });

  persistDatabase();
  return getDeliveryDetail(deliveryId);
}

export function createDeliveryFromRab(rabId: number, docType: string) {
  const rab = getRabDetail(rabId) as Record<string, unknown> | null;
  if (!rab) throw new Error('RAB tidak ditemukan.');

  const isBast = docType === 'BAST';
  const sections = (rab.sections as Array<Record<string, unknown>>) || [];
  const items: Array<Record<string, unknown>> = [];

  for (const sec of sections) {
    const secItems = (sec.items as Array<Record<string, unknown>>) || [];
    for (const it of secItems) {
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
      ? `BAST Pekerjaan — ${String(rab.project_name || rab.title || '')}`
      : `Pengiriman Perangkat & Material — ${String(rab.project_name || rab.title || '')}`,
    doc_date: todayIso(),
    location: String(rab.project_location || rab.client_address || ''),
    recipient_name: String(rab.client_pic || ''),
    recipient_title: 'Perwakilan Klien / Penerima',
    courier_name: 'Tim Teknisi TECH SOLUTION',
    vehicle_info: '',
    work_summary: isBast
      ? `Seluruh rangkaian pekerjaan "${String(rab.project_name || rab.title || '')}" sesuai RAB No. ${String(rab.rab_number)} telah selesai dilaksanakan, diuji coba bersama, dan diterima dalam kondisi baik dan berfungsi normal.`
      : '',
    warranty_notes:
      'Garansi perangkat mengikuti ketentuan distributor resmi dan garansi instalasi/pekerjaan berlaku selama 30 hari kalender sejak tanggal BAST ditandatangani.',
    notes: `Referensi RAB: ${String(rab.rab_number)}`,
    status: 'Draft',
    items,
  });
}

export function deleteDelivery(id: number) {
  run('DELETE FROM delivery_documents WHERE id = ?', [id]);
  persistDatabase();
  return { ok: true };
}

// ==================== DASHBOARD ====================

export function getDashboardStats() {
  const activeProjects = queryOne<{ cnt: number }>(
    "SELECT COUNT(*) as cnt FROM projects WHERE status IN ('Draft', 'Penawaran', 'Disetujui', 'Berjalan')"
  );
  const totalClients = queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM clients');
  const approvedRab = queryOne<{ total: number; cnt: number }>(
    "SELECT COALESCE(SUM(grand_total), 0) as total, COUNT(*) as cnt FROM rab_documents WHERE status = 'Disetujui'"
  );
  const invSummary = queryOne<{ total: number; paid: number; receivables: number }>(
    `SELECT
      COALESCE(SUM(grand_total), 0) as total,
      COALESCE(SUM(paid_amount), 0) as paid,
      COALESCE(SUM(remaining_amount), 0) as receivables
     FROM invoices WHERE status != 'Dibatalkan'`
  );

  const allInvoices = listInvoices() as Array<Record<string, unknown>>;
  const overdueInvoices = allInvoices
    .filter((inv) => inv.status === 'Jatuh Tempo' || (inv.status !== 'Lunas' && inv.status !== 'Dibatalkan' && Number(inv.remaining_amount) > 0))
    .slice(0, 6);

  const recentRabs = (listRabs() as Array<Record<string, unknown>>).slice(0, 6);
  const recentInvoices = allInvoices.slice(0, 6);

  return {
    active_projects: Number(activeProjects?.cnt || 0),
    total_clients: Number(totalClients?.cnt || 0),
    approved_rab_total: Number(approvedRab?.total || 0),
    approved_rab_count: Number(approvedRab?.cnt || 0),
    total_invoiced: Number(invSummary?.total || 0),
    total_paid: Number(invSummary?.paid || 0),
    total_receivables: Number(invSummary?.receivables || 0),
    overdue_invoices: overdueInvoices,
    recent_rabs: recentRabs,
    recent_invoices: recentInvoices,
  };
}
