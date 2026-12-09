import type {
  CompanyProfile,
  DeliveryDetail,
  InvoiceDetail,
  InvoicePayment,
  RabDetail,
} from '../types/models';
import { formatDateId, formatNumber, formatRupiah, terbilangRupiah } from './format';
import { OFFICIAL_TECH_SOLUTION_LOGO } from '../assets/officialLogo';

function esc(str: string | null | undefined): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function nl2br(str: string | null | undefined): string {
  return esc(str).replace(/\n/g, '<br/>');
}

function buildStyles(themeColor: string): string {
  const accent = themeColor || '#1e3a8a';
  return `
  @page { size: A4; margin: 14mm 15mm 15mm 15mm; }
  * { box-sizing: border-box; }
  :root { --accent: ${accent}; }
  html, body {
    margin: 0;
    padding: 0;
    font-family: 'Segoe UI', 'Inter', Arial, Helvetica, sans-serif;
    color: #0f172a;
    font-size: 10.5px;
    line-height: 1.5;
    background: #ffffff;
    font-variant-numeric: tabular-nums;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    width: 100%;
    position: relative;
    background: #ffffff;
  }
  @media screen {
    .page {
      padding: 36px 42px 44px 42px;
      min-height: 1122px;
    }
  }
  @media print {
    .page {
      padding: 0;
    }
  }
  .top-accent-bar {
    height: 5px;
    width: 100%;
    background: linear-gradient(90deg, var(--accent) 0%, #06b6d4 100%);
    border-radius: 99px;
    margin-bottom: 18px;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 16px;
    border-bottom: 1.5px solid #e2e8f0;
    margin-bottom: 18px;
    gap: 16px;
  }
  .brand-block {
    display: flex;
    align-items: center;
    gap: 14px;
    max-width: 66%;
  }
  .brand-logo {
    width: 72px;
    height: 72px;
    object-fit: contain;
    background: transparent;
    flex-shrink: 0;
  }
  .brand-name {
    font-size: 19px;
    font-weight: 800;
    color: var(--accent);
    letter-spacing: 0.3px;
    margin: 0;
    line-height: 1.15;
  }
  .brand-tagline {
    font-size: 9.5px;
    font-weight: 600;
    color: #0284c7;
    margin: 3px 0 4px 0;
  }
  .brand-meta {
    font-size: 9px;
    color: #64748b;
    line-height: 1.45;
  }
  .doc-badge {
    text-align: right;
    flex-shrink: 0;
  }
  .doc-type {
    font-size: 18px;
    font-weight: 800;
    color: var(--accent);
    letter-spacing: 0.6px;
    margin: 0;
    line-height: 1.15;
  }
  .doc-subtitle {
    font-size: 9px;
    font-weight: 600;
    color: #64748b;
    letter-spacing: 0.4px;
    margin-top: 3px;
  }
  .doc-number {
    margin-top: 8px;
    display: inline-block;
    background: #f1f5f9;
    border: 1.5px solid var(--accent);
    color: var(--accent);
    font-weight: 700;
    font-size: 10.5px;
    padding: 4px 12px;
    border-radius: 99px;
    letter-spacing: 0.3px;
  }
  .info-grid {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 18px;
  }
  .info-box {
    flex: 1;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 12px 14px;
  }
  .info-label {
    font-size: 8.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.7px;
    color: #64748b;
    margin-bottom: 5px;
  }
  .info-title {
    font-size: 12.5px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 3px;
  }
  .meta-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 10px;
  }
  .meta-table td {
    padding: 2.5px 0;
    vertical-align: top;
  }
  .meta-table td:first-child {
    color: #64748b;
    width: 96px;
  }
  .meta-table td:last-child {
    font-weight: 600;
    color: #0f172a;
  }
  .items-table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    margin-bottom: 18px;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    overflow: hidden;
  }
  .items-table th {
    background: var(--accent);
    color: #ffffff;
    font-size: 9.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding: 9px 10px;
    text-align: left;
  }
  .items-table th.text-center { text-align: center; }
  .items-table th.text-right { text-align: right; }
  .items-table td {
    padding: 8px 10px;
    border-bottom: 1px solid #eef2f6;
    vertical-align: top;
    font-size: 10.5px;
  }
  .items-table tbody tr:last-child td {
    border-bottom: none;
  }
  .section-row td {
    background: #f1f5f9;
    color: var(--accent);
    font-weight: 700;
    font-size: 10px;
    padding: 7px 10px;
    letter-spacing: 0.2px;
  }
  .section-subtotal td {
    background: #f8fafc;
    font-weight: 600;
    color: #334155;
    font-size: 10px;
  }
  .item-desc {
    font-size: 9.2px;
    color: #64748b;
    margin-top: 2px;
  }
  .text-right { text-align: right; }
  .text-center { text-align: center; }
  .summary-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 20px;
    margin-top: 4px;
  }
  .left-notes {
    flex: 1;
  }
  .terbilang-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-left: 4px solid var(--accent);
    border-radius: 8px;
    padding: 9px 12px;
    margin-bottom: 12px;
    font-size: 10px;
  }
  .terbilang-label {
    font-size: 8.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #64748b;
  }
  .terbilang-text {
    font-style: italic;
    font-weight: 600;
    color: #0f172a;
    margin-top: 2px;
  }
  .bank-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-left: 4px solid #06b6d4;
    border-radius: 8px;
    padding: 10px 12px;
    margin-bottom: 12px;
    font-size: 10px;
    line-height: 1.55;
  }
  .bank-title {
    font-size: 9px;
    font-weight: 700;
    color: var(--accent);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }
  .totals-box {
    width: 265px;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    overflow: hidden;
    flex-shrink: 0;
  }
  .totals-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 10.5px;
  }
  .totals-table td {
    padding: 8px 12px;
    border-bottom: 1px solid #eef2f6;
  }
  .totals-table tr:last-child td {
    border-bottom: none;
  }
  .totals-grand td {
    background: var(--accent);
    color: #ffffff;
    font-weight: 700;
    font-size: 11.5px;
    padding: 10px 12px;
  }
  .terms-box {
    margin-top: 10px;
    font-size: 9.2px;
    color: #475569;
    line-height: 1.55;
  }
  .terms-title {
    font-weight: 700;
    color: #1e293b;
    margin-bottom: 3px;
    font-size: 9.5px;
  }
  .signature-section {
    margin-top: 28px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    page-break-inside: avoid;
  }
  .sig-col {
    width: 215px;
    text-align: center;
  }
  .sig-image-wrap {
    height: 68px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 6px 0;
  }
  .sig-image {
    max-height: 64px;
    max-width: 170px;
    object-fit: contain;
  }
  .sig-line {
    border-top: 1px solid #334155;
    padding-top: 5px;
    font-weight: 700;
    font-size: 10.5px;
  }
  .sig-role {
    font-size: 9px;
    color: #64748b;
  }
  .paid-stamp {
    position: absolute;
    top: 115px;
    right: 52px;
    border: 3px solid #16a34a;
    color: #16a34a;
    font-size: 20px;
    font-weight: 900;
    letter-spacing: 3px;
    padding: 4px 14px;
    border-radius: 6px;
    transform: rotate(-10deg);
    opacity: 0.85;
  }
  .kwitansi-card {
    border: 2px solid var(--accent);
    border-radius: 12px;
    padding: 22px 24px;
    background: #ffffff;
  }
  .kwitansi-row {
    display: flex;
    padding: 9px 0;
    border-bottom: 1px dashed #cbd5e1;
    font-size: 11px;
  }
  .kwitansi-label {
    width: 165px;
    font-weight: 700;
    color: #475569;
    flex-shrink: 0;
  }
  .kwitansi-value {
    flex: 1;
    color: #0f172a;
    font-weight: 600;
  }
  .kwitansi-amount-box {
    display: inline-block;
    margin-top: 14px;
    background: #f8fafc;
    border: 2px solid var(--accent);
    border-left: 8px solid var(--accent);
    padding: 10px 22px;
    font-size: 17px;
    font-weight: 900;
    color: var(--accent);
    letter-spacing: 0.5px;
    border-radius: 8px;
  }
  .bast-paragraph {
    font-size: 10.5px;
    line-height: 1.65;
    text-align: justify;
    margin-bottom: 12px;
    color: #1e293b;
  }
  .party-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-left: 4px solid var(--accent);
    border-radius: 8px;
    padding: 10px 14px;
    margin-bottom: 10px;
  }
`;
}

function renderBrandHeader(
  company: CompanyProfile,
  docType: string,
  docSubtitle: string,
  docNumber: string
): string {
  return `
    <div class="top-accent-bar"></div>
    <div class="header">
      <div class="brand-block">
        <img class="brand-logo" src="${OFFICIAL_TECH_SOLUTION_LOGO}" alt="TECH SOLUTION Logo" />
        <div>
          <h1 class="brand-name">${esc(company.name)}</h1>
          ${company.tagline ? `<div class="brand-tagline">${esc(company.tagline)}</div>` : ''}
          <div class="brand-meta">
            ${esc(company.address)}<br/>
            Telp: ${esc(company.phone)}${company.email ? ` | Email: ${esc(company.email)}` : ''}${company.website ? ` | ${esc(company.website)}` : ''}
            ${company.npwp ? `<br/>NPWP: ${esc(company.npwp)}` : ''}
          </div>
        </div>
      </div>
      <div class="doc-badge">
        <h2 class="doc-type">${esc(docType)}</h2>
        <div class="doc-subtitle">${esc(docSubtitle)}</div>
        <div class="doc-number">${esc(docNumber)}</div>
      </div>
    </div>
  `;
}

export function buildRabHtml(rab: RabDetail, company: CompanyProfile): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let rowsHtml = '';

  rab.sections.forEach((sec, secIdx) => {
    const prefix = letters[secIdx] || String(secIdx + 1);
    const secSubtotal = sec.items.reduce((sum, it) => sum + Number(it.total_price || 0), 0);

    rowsHtml += `
      <tr class="section-row">
        <td colspan="6">${prefix}. ${esc(sec.title)}</td>
      </tr>
    `;

    sec.items.forEach((item, idx) => {
      rowsHtml += `
        <tr>
          <td class="text-center">${idx + 1}</td>
          <td>
            <div style="font-weight:600;">${esc(item.name)}</div>
            ${item.description ? `<div class="item-desc">${nl2br(item.description)}</div>` : ''}
          </td>
          <td class="text-center">${formatNumber(item.qty)}</td>
          <td class="text-center">${esc(item.unit)}</td>
          <td class="text-right">${formatRupiah(item.unit_price)}</td>
          <td class="text-right" style="font-weight:600;">${formatRupiah(item.total_price)}</td>
        </tr>
      `;
    });

    rowsHtml += `
      <tr class="section-subtotal">
        <td colspan="5" class="text-right">Subtotal ${prefix}. ${esc(sec.title)}</td>
        <td class="text-right">${formatRupiah(secSubtotal)}</td>
      </tr>
    `;
  });

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${esc(rab.rab_number)}</title>
  <style>${buildStyles(company.pdf_theme_color)}</style>
</head>
<body>
  <div class="page">
    ${renderBrandHeader(company, 'RENCANA ANGGARAN BIAYA', 'PENAWARAN HARGA PEKERJAAN (RAB)', rab.rab_number)}

    <div class="info-grid">
      <div class="info-box">
        <div class="info-label">Kepada Yth.</div>
        <div class="info-title">${esc(rab.client_name)}</div>
        <div style="font-size:10px;color:#475569;">
          ${rab.client_pic ? `UP: ${esc(rab.client_pic)}<br/>` : ''}
          ${rab.client_address ? `${nl2br(rab.client_address)}<br/>` : ''}
          ${rab.client_phone ? `Telp: ${esc(rab.client_phone)}` : ''}
        </div>
      </div>
      <div class="info-box">
        <div class="info-label">Detail Dokumen RAB</div>
        <table class="meta-table">
          <tr><td>Pekerjaan</td><td>: ${esc(rab.project_name || rab.title)}</td></tr>
          <tr><td>Judul RAB</td><td>: ${esc(rab.title)}</td></tr>
          ${rab.project_location ? `<tr><td>Lokasi</td><td>: ${esc(rab.project_location)}</td></tr>` : ''}
          <tr><td>Tanggal Terbit</td><td>: ${formatDateId(rab.issue_date)}</td></tr>
          <tr><td>Berlaku Hingga</td><td>: ${formatDateId(rab.valid_until)}</td></tr>
        </table>
      </div>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th style="width:38px;" class="text-center">No</th>
          <th>Uraian Pekerjaan / Spesifikasi</th>
          <th style="width:54px;" class="text-center">Vol</th>
          <th style="width:66px;" class="text-center">Satuan</th>
          <th style="width:115px;" class="text-right">Harga Satuan</th>
          <th style="width:125px;" class="text-right">Jumlah Harga</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="summary-row">
      <div class="left-notes">
        <div class="terbilang-box">
          <div class="terbilang-label">Terbilang</div>
          <div class="terbilang-text"># ${esc(terbilangRupiah(rab.grand_total))} #</div>
        </div>
        ${
          rab.notes
            ? `<div class="terms-box"><div class="terms-title">Catatan Pekerjaan:</div><div>${nl2br(rab.notes)}</div></div>`
            : ''
        }
        ${
          rab.terms
            ? `<div class="terms-box"><div class="terms-title">Syarat &amp; Ketentuan:</div><div>${nl2br(rab.terms)}</div></div>`
            : ''
        }
      </div>

      <div class="totals-box">
        <table class="totals-table">
          <tr>
            <td>Subtotal</td>
            <td class="text-right" style="font-weight:600;">${formatRupiah(rab.subtotal)}</td>
          </tr>
          ${
            rab.discount_amount > 0
              ? `<tr>
                  <td>Diskon${rab.discount_type === 'percent' ? ` (${rab.discount_value}%)` : ''}</td>
                  <td class="text-right" style="color:#dc2626;">- ${formatRupiah(rab.discount_amount)}</td>
                </tr>`
              : ''
          }
          ${
            rab.tax_enabled
              ? `<tr>
                  <td>PPN (${rab.tax_rate}%)</td>
                  <td class="text-right">${formatRupiah(rab.tax_amount)}</td>
                </tr>`
              : ''
          }
          <tr class="totals-grand">
            <td>GRAND TOTAL</td>
            <td class="text-right">${formatRupiah(rab.grand_total)}</td>
          </tr>
        </table>
      </div>
    </div>

    <div class="signature-section">
      <div class="sig-col">
        <div style="font-size:10px;color:#475569;">Disetujui Oleh,</div>
        <div style="font-size:10px;font-weight:600;">${esc(rab.client_name)}</div>
        <div class="sig-image-wrap"></div>
        <div class="sig-line">${esc(rab.client_pic || '( .................................... )')}</div>
        <div class="sig-role">Klien / Pemberi Tugas</div>
      </div>
      <div class="sig-col">
        <div style="font-size:10px;color:#475569;">Hormat Kami,</div>
        <div style="font-size:10px;font-weight:600;">${esc(company.name)}</div>
        <div class="sig-image-wrap">
          ${company.signature_data ? `<img class="sig-image" src="${company.signature_data}" alt="TTD" />` : ''}
        </div>
        <div class="sig-line">${esc(company.signer_name)}</div>
        <div class="sig-role">${esc(company.signer_title)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function buildInvoiceHtml(inv: InvoiceDetail, company: CompanyProfile): string {
  let rowsHtml = '';
  let lastSection = '';

  inv.items.forEach((item, idx) => {
    if (item.section_title && item.section_title !== lastSection) {
      lastSection = item.section_title;
      rowsHtml += `
        <tr class="section-row">
          <td colspan="6">${esc(item.section_title)}</td>
        </tr>
      `;
    }
    rowsHtml += `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td>
          <div style="font-weight:600;">${esc(item.name)}</div>
          ${item.description ? `<div class="item-desc">${nl2br(item.description)}</div>` : ''}
        </td>
        <td class="text-center">${formatNumber(item.qty)}</td>
        <td class="text-center">${esc(item.unit)}</td>
        <td class="text-right">${formatRupiah(item.unit_price)}</td>
        <td class="text-right" style="font-weight:600;">${formatRupiah(item.total_price)}</td>
      </tr>
    `;
  });

  const isPaid = inv.status === 'Lunas';

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${esc(inv.invoice_number)}</title>
  <style>${buildStyles(company.pdf_theme_color)}</style>
</head>
<body>
  <div class="page">
    ${isPaid ? '<div class="paid-stamp">LUNAS</div>' : ''}
    ${renderBrandHeader(company, 'INVOICE', `TAGIHAN PEKERJAAN (${inv.billing_type.toUpperCase()})`, inv.invoice_number)}

    <div class="info-grid">
      <div class="info-box">
        <div class="info-label">Ditagihkan Kepada</div>
        <div class="info-title">${esc(inv.client_name)}</div>
        <div style="font-size:10px;color:#475569;">
          ${inv.client_pic ? `UP: ${esc(inv.client_pic)}<br/>` : ''}
          ${inv.client_address ? `${nl2br(inv.client_address)}<br/>` : ''}
          ${inv.client_phone ? `Telp: ${esc(inv.client_phone)}` : ''}
        </div>
      </div>
      <div class="info-box">
        <div class="info-label">Informasi Invoice</div>
        <table class="meta-table">
          <tr><td>Tanggal Terbit</td><td>: ${formatDateId(inv.issue_date)}</td></tr>
          <tr><td>Jatuh Tempo</td><td>: ${formatDateId(inv.due_date)}</td></tr>
          ${inv.project_name ? `<tr><td>Pekerjaan</td><td>: ${esc(inv.project_name)}</td></tr>` : ''}
          ${inv.rab_number ? `<tr><td>Ref. RAB</td><td>: ${esc(inv.rab_number)}</td></tr>` : ''}
          <tr><td>Status</td><td>: ${esc(inv.status)}</td></tr>
        </table>
      </div>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th style="width:38px;" class="text-center">No</th>
          <th>Deskripsi Item / Tagihan</th>
          <th style="width:54px;" class="text-center">Qty</th>
          <th style="width:66px;" class="text-center">Satuan</th>
          <th style="width:115px;" class="text-right">Harga Satuan</th>
          <th style="width:125px;" class="text-right">Total</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="summary-row">
      <div class="left-notes">
        <div class="terbilang-box">
          <div class="terbilang-label">Terbilang</div>
          <div class="terbilang-text"># ${esc(terbilangRupiah(inv.grand_total))} #</div>
        </div>

        <div class="bank-box">
          <div class="bank-title">Informasi Pembayaran / Transfer Bank</div>
          <div><strong>${esc(company.bank_name)}</strong></div>
          <div>No. Rekening: <strong style="font-size:11.5px;letter-spacing:0.5px;">${esc(company.bank_account_number)}</strong></div>
          <div>Atas Nama: <strong>${esc(company.bank_account_holder)}</strong></div>
        </div>

        ${
          inv.notes
            ? `<div class="terms-box"><div class="terms-title">Catatan:</div><div>${nl2br(inv.notes)}</div></div>`
            : ''
        }
        ${
          inv.terms
            ? `<div class="terms-box"><div class="terms-title">Ketentuan Pembayaran:</div><div>${nl2br(inv.terms)}</div></div>`
            : ''
        }
      </div>

      <div class="totals-box">
        <table class="totals-table">
          <tr>
            <td>Subtotal</td>
            <td class="text-right" style="font-weight:600;">${formatRupiah(inv.subtotal)}</td>
          </tr>
          ${
            inv.discount_amount > 0
              ? `<tr>
                  <td>Diskon${inv.discount_type === 'percent' ? ` (${inv.discount_value}%)` : ''}</td>
                  <td class="text-right" style="color:#dc2626;">- ${formatRupiah(inv.discount_amount)}</td>
                </tr>`
              : ''
          }
          ${
            inv.tax_enabled
              ? `<tr>
                  <td>PPN (${inv.tax_rate}%)</td>
                  <td class="text-right">${formatRupiah(inv.tax_amount)}</td>
                </tr>`
              : ''
          }
          <tr class="totals-grand">
            <td>TOTAL TAGIHAN</td>
            <td class="text-right">${formatRupiah(inv.grand_total)}</td>
          </tr>
          ${
            inv.paid_amount > 0
              ? `<tr>
                  <td style="color:#15803d;">Sudah Dibayar</td>
                  <td class="text-right" style="color:#15803d;font-weight:600;">${formatRupiah(inv.paid_amount)}</td>
                </tr>
                <tr>
                  <td style="font-weight:700;">Sisa Tagihan</td>
                  <td class="text-right" style="font-weight:700;color:${inv.remaining_amount > 0 ? '#dc2626' : '#15803d'};">${formatRupiah(inv.remaining_amount)}</td>
                </tr>`
              : ''
          }
        </table>
      </div>
    </div>

    <div class="signature-section" style="justify-content:flex-end;">
      <div class="sig-col">
        <div style="font-size:10px;color:#475569;">Hormat Kami,</div>
        <div style="font-size:10px;font-weight:600;">${esc(company.name)}</div>
        <div class="sig-image-wrap">
          ${company.signature_data ? `<img class="sig-image" src="${company.signature_data}" alt="TTD" />` : ''}
        </div>
        <div class="sig-line">${esc(company.signer_name)}</div>
        <div class="sig-role">${esc(company.signer_title)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function buildKwitansiHtml(
  inv: InvoiceDetail,
  company: CompanyProfile,
  payment?: InvoicePayment
): string {
  const prefix = (company.kwitansi_prefix || 'KWT/TS').replace(/\/+$/, '');
  const kwtNumber = payment
    ? `${prefix}/${inv.invoice_number.split('/').slice(-3).join('/')}-P${payment.id}`
    : `${prefix}/${inv.invoice_number.split('/').slice(-3).join('/')}`;

  const amount = payment ? payment.amount : inv.paid_amount > 0 ? inv.paid_amount : inv.grand_total;
  const dateStr = payment ? payment.payment_date : inv.issue_date;
  const method = payment ? payment.method : 'Transfer Bank';
  const ref = payment?.reference ? ` (Ref: ${payment.reference})` : '';
  const paymentPurpose = payment
    ? `Pembayaran ${inv.billing_type} untuk "${inv.title}" — Ref. Invoice ${inv.invoice_number}${inv.rab_number ? ` / RAB ${inv.rab_number}` : ''}${payment.notes ? `. Catatan: ${payment.notes}` : ''}`
    : `Pembayaran ${inv.billing_type} untuk "${inv.title}" — Ref. Invoice ${inv.invoice_number}${inv.rab_number ? ` / RAB ${inv.rab_number}` : ''}`;

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${esc(kwtNumber)}</title>
  <style>${buildStyles(company.pdf_theme_color)}</style>
</head>
<body>
  <div class="page">
    <div class="kwitansi-card">
      ${renderBrandHeader(company, 'KWITANSI PEMBAYARAN', 'BUKTI PENERIMAAN PEMBAYARAN RESMI', kwtNumber)}

      <div class="kwitansi-row">
        <div class="kwitansi-label">Sudah Terima Dari</div>
        <div class="kwitansi-value">
          : ${esc(inv.client_name)}${inv.client_pic ? ` (UP: ${esc(inv.client_pic)})` : ''}
        </div>
      </div>

      <div class="kwitansi-row">
        <div class="kwitansi-label">Uang Sejumlah</div>
        <div class="kwitansi-value" style="font-style:italic;background:#f8fafc;padding:6px 10px;border-radius:4px;border-left:3px solid var(--accent);">
          # ${esc(terbilangRupiah(amount))} #
        </div>
      </div>

      <div class="kwitansi-row">
        <div class="kwitansi-label">Untuk Pembayaran</div>
        <div class="kwitansi-value">: ${esc(paymentPurpose)}</div>
      </div>

      <div class="kwitansi-row">
        <div class="kwitansi-label">Metode Pembayaran</div>
        <div class="kwitansi-value">: ${esc(method)}${esc(ref)}</div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:20px;">
        <div>
          <div style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">Jumlah Diterima</div>
          <div class="kwitansi-amount-box">${formatRupiah(amount)}</div>
          <div style="margin-top:8px;font-size:9.5px;color:#64748b;">
            Status Invoice: <strong style="color:${inv.status === 'Lunas' ? '#15803d' : '#b45309'};">${esc(inv.status)}</strong>
            ${inv.remaining_amount > 0 ? ` • Sisa Tagihan: ${formatRupiah(inv.remaining_amount)}` : ' • Lunas 100%'}
          </div>
        </div>

        <div class="sig-col">
          <div style="font-size:10px;color:#475569;">Tanggal: ${formatDateId(dateStr)}</div>
          <div style="font-size:10px;font-weight:700;margin-top:2px;">${esc(company.name)}</div>
          <div class="sig-image-wrap">
            ${company.signature_data ? `<img class="sig-image" src="${company.signature_data}" alt="TTD" />` : ''}
          </div>
          <div class="sig-line">${esc(company.signer_name)}</div>
          <div class="sig-role">${esc(company.signer_title)}</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function buildSuratJalanHtml(doc: DeliveryDetail, company: CompanyProfile): string {
  const rowsHtml = doc.items
    .map(
      (item, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td>
          <div style="font-weight:600;">${esc(item.name)}</div>
          ${item.description ? `<div class="item-desc">${nl2br(item.description)}</div>` : ''}
        </td>
        <td class="text-center" style="font-weight:600;">${formatNumber(item.qty)}</td>
        <td class="text-center">${esc(item.unit)}</td>
        <td>${esc(item.condition_note || 'Baik & Lengkap')}</td>
      </tr>
    `
    )
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${esc(doc.doc_number)}</title>
  <style>${buildStyles(company.pdf_theme_color)}</style>
</head>
<body>
  <div class="page">
    ${renderBrandHeader(company, 'SURAT JALAN', 'BUKTI PENGIRIMAN BARANG / PERANGKAT (DELIVERY ORDER)', doc.doc_number)}

    <div class="info-grid">
      <div class="info-box">
        <div class="info-label">Dikirim Kepada</div>
        <div class="info-title">${esc(doc.client_name)}</div>
        <div style="font-size:10px;color:#475569;">
          ${doc.recipient_name ? `Penerima: ${esc(doc.recipient_name)}<br/>` : ''}
          ${doc.location || doc.client_address ? `${nl2br(doc.location || doc.client_address)}<br/>` : ''}
          ${doc.client_phone ? `Telp: ${esc(doc.client_phone)}` : ''}
        </div>
      </div>
      <div class="info-box">
        <div class="info-label">Informasi Pengiriman</div>
        <table class="meta-table">
          <tr><td>Tanggal Kirim</td><td>: ${formatDateId(doc.doc_date)}</td></tr>
          ${doc.project_name ? `<tr><td>Pekerjaan</td><td>: ${esc(doc.project_name)}</td></tr>` : ''}
          ${doc.rab_number ? `<tr><td>Ref. RAB</td><td>: ${esc(doc.rab_number)}</td></tr>` : ''}
          ${doc.courier_name ? `<tr><td>Pengirim / Teknisi</td><td>: ${esc(doc.courier_name)}</td></tr>` : ''}
          ${doc.vehicle_info ? `<tr><td>Kendaraan / No.Pol</td><td>: ${esc(doc.vehicle_info)}</td></tr>` : ''}
        </table>
      </div>
    </div>

    <p class="bast-paragraph" style="margin-bottom:10px;">
      Bersama ini kami kirimkan barang / perangkat dengan rincian sebagai berikut untuk keperluan <strong>${esc(doc.title)}</strong>. Mohon diperiksa kesesuaian jumlah dan kondisinya saat diterima.
    </p>

    <table class="items-table">
      <thead>
        <tr>
          <th style="width:38px;" class="text-center">No</th>
          <th>Nama Barang / Perangkat &amp; Spesifikasi</th>
          <th style="width:60px;" class="text-center">Qty</th>
          <th style="width:68px;" class="text-center">Satuan</th>
          <th style="width:155px;">Kondisi / Keterangan</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    ${
      doc.notes
        ? `<div class="terms-box"><div class="terms-title">Catatan Pengiriman:</div><div>${nl2br(doc.notes)}</div></div>`
        : ''
    }

    <div class="signature-section" style="margin-top:34px;">
      <div class="sig-col" style="width:180px;">
        <div style="font-size:10px;color:#475569;">Penerima Barang,</div>
        <div style="font-size:10px;font-weight:600;">${esc(doc.client_name)}</div>
        <div class="sig-image-wrap"></div>
        <div class="sig-line">${esc(doc.recipient_name || '( .............................. )')}</div>
        <div class="sig-role">Nama &amp; Tanda Tangan</div>
      </div>

      <div class="sig-col" style="width:180px;">
        <div style="font-size:10px;color:#475569;">Pengirim / Teknisi,</div>
        <div style="font-size:10px;font-weight:600;">${esc(company.name)}</div>
        <div class="sig-image-wrap"></div>
        <div class="sig-line">${esc(doc.courier_name || '( .............................. )')}</div>
        <div class="sig-role">Kurir / Tim Lapangan</div>
      </div>

      <div class="sig-col" style="width:180px;">
        <div style="font-size:10px;color:#475569;">Hormat Kami,</div>
        <div style="font-size:10px;font-weight:600;">${esc(company.name)}</div>
        <div class="sig-image-wrap">
          ${company.signature_data ? `<img class="sig-image" src="${company.signature_data}" alt="TTD" />` : ''}
        </div>
        <div class="sig-line">${esc(company.signer_name)}</div>
        <div class="sig-role">${esc(company.signer_title)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function buildBastHtml(doc: DeliveryDetail, company: CompanyProfile): string {
  const rowsHtml = doc.items
    .map(
      (item, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td>
          <div style="font-weight:600;">${esc(item.name)}</div>
          ${item.description ? `<div class="item-desc">${nl2br(item.description)}</div>` : ''}
        </td>
        <td class="text-center" style="font-weight:600;">${formatNumber(item.qty)}</td>
        <td class="text-center">${esc(item.unit)}</td>
        <td>${esc(item.condition_note || 'Terpasang & Berfungsi Baik')}</td>
      </tr>
    `
    )
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${esc(doc.doc_number)}</title>
  <style>${buildStyles(company.pdf_theme_color)}</style>
</head>
<body>
  <div class="page">
    ${renderBrandHeader(company, 'BERITA ACARA SERAH TERIMA', 'SERAH TERIMA HASIL PEKERJAAN (BAST)', doc.doc_number)}

    <p class="bast-paragraph">
      Pada hari ini tanggal <strong>${formatDateId(doc.doc_date)}</strong>, bertempat di <strong>${esc(doc.location || doc.client_address || 'Lokasi Pekerjaan')}</strong>, yang bertanda tangan di bawah ini:
    </p>

    <div class="party-box">
      <div class="info-label">PIHAK PERTAMA (PELAKSANA PEKERJAAN)</div>
      <table class="meta-table">
        <tr><td>Nama Perusahaan</td><td>: ${esc(company.name)}</td></tr>
        <tr><td>Nama / Jabatan</td><td>: ${esc(company.signer_name)} (${esc(company.signer_title)})</td></tr>
        <tr><td>Alamat</td><td>: ${esc(company.address)}</td></tr>
      </table>
    </div>

    <div class="party-box">
      <div class="info-label">PIHAK KEDUA (PEMBERI TUGAS / KLIEN)</div>
      <table class="meta-table">
        <tr><td>Nama Perusahaan</td><td>: ${esc(doc.client_name)}</td></tr>
        <tr><td>Nama / Jabatan</td><td>: ${esc(doc.recipient_name || doc.client_pic || '-')} ${doc.recipient_title ? `(${esc(doc.recipient_title)})` : ''}</td></tr>
        <tr><td>Alamat</td><td>: ${esc(doc.client_address || doc.location || '-')}</td></tr>
      </table>
    </div>

    <p class="bast-paragraph">
      Dengan ini menyatakan bahwa <strong>PIHAK PERTAMA</strong> telah menyelesaikan dan menyerahkan hasil pekerjaan <strong>${esc(doc.title)}</strong>${doc.rab_number ? ` sesuai dengan RAB No. <strong>${esc(doc.rab_number)}</strong>` : ''}, dan <strong>PIHAK KEDUA</strong> telah memeriksa serta menerima hasil pekerjaan tersebut dengan rincian sebagai berikut:
    </p>

    ${
      doc.work_summary
        ? `<div class="terbilang-box" style="margin-bottom:12px;"><div class="terbilang-label">Ringkasan Hasil Pekerjaan</div><div style="margin-top:3px;color:#0f172a;">${nl2br(doc.work_summary)}</div></div>`
        : ''
    }

    <table class="items-table">
      <thead>
        <tr>
          <th style="width:38px;" class="text-center">No</th>
          <th>Uraian Pekerjaan / Perangkat Diserahkan</th>
          <th style="width:56px;" class="text-center">Qty</th>
          <th style="width:66px;" class="text-center">Satuan</th>
          <th style="width:165px;">Status / Hasil Uji</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    ${
      doc.warranty_notes
        ? `<div class="terms-box"><div class="terms-title">Ketentuan Garansi:</div><div>${nl2br(doc.warranty_notes)}</div></div>`
        : ''
    }
    ${
      doc.notes
        ? `<div class="terms-box"><div class="terms-title">Catatan Tambahan:</div><div>${nl2br(doc.notes)}</div></div>`
        : ''
    }

    <p class="bast-paragraph" style="margin-top:12px;">
      Demikian Berita Acara Serah Terima (BAST) ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya.
    </p>

    <div class="signature-section">
      <div class="sig-col">
        <div style="font-size:10px;color:#475569;">PIHAK KEDUA (Yang Menerima),</div>
        <div style="font-size:10px;font-weight:700;">${esc(doc.client_name)}</div>
        <div class="sig-image-wrap"></div>
        <div class="sig-line">${esc(doc.recipient_name || doc.client_pic || '( .................................... )')}</div>
        <div class="sig-role">${esc(doc.recipient_title || 'Penerima / Klien')}</div>
      </div>

      <div class="sig-col">
        <div style="font-size:10px;color:#475569;">PIHAK PERTAMA (Yang Menyerahkan),</div>
        <div style="font-size:10px;font-weight:700;">${esc(company.name)}</div>
        <div class="sig-image-wrap">
          ${company.signature_data ? `<img class="sig-image" src="${company.signature_data}" alt="TTD" />` : ''}
        </div>
        <div class="sig-line">${esc(company.signer_name)}</div>
        <div class="sig-role">${esc(company.signer_title)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
