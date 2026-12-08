# TECH SOLUTION — RAB & Invoice Manager (Windows Desktop App)

Aplikasi desktop Windows 100% offline untuk **TECH SOLUTION** yang digunakan untuk menyusun **RAB (Rencana Anggaran Biaya)** per pekerjaan, menerbitkan **Invoice** (penuh maupun DP/Termin/Pelunasan), mencetak **Kwitansi Pembayaran**, serta membuat **Surat Jalan** dan **BAST (Berita Acara Serah Terima)** dalam format **PDF A4**.

## Fitur Utama
- **Dashboard Ringkasan**: KPI pekerjaan aktif, nilai RAB disetujui, pembayaran masuk, sisa piutang, dan peringatan jatuh tempo.
- **Pekerjaan / Proyek & Data Klien**: Pengelompokan seluruh RAB dan riwayat Invoice berdasarkan proyek dan klien.
- **Editor RAB Multi-Kategori**: Pengelompokan item per kategori dengan subtotal per bagian, katalog barang & jasa, diskon (`%` / `Rp`), PPN opsional, dan Terbilang Rupiah otomatis.
- **Konversi RAB → Invoice**: Mode Tagihan Penuh (100%) maupun Termin/DP/Pelunasan dengan pemantauan sisa nilai RAB yang belum ditagihkan.
- **Pencatatan Pembayaran & Kwitansi PDF**: Catat pembayaran bertahap/lunas dan cetak **Kwitansi Pembayaran** resmi.
- **Surat Jalan & BAST**: Buat langsung dari RAB (item tersalin otomatis) atau mandiri, lengkap dengan template PDF A4 resmi.
- **Branding & Backup Database**: Logo default TECH SOLUTION / upload custom, tanda tangan & stempel digital, pilihan warna tema kop PDF, serta Backup & Restore file SQLite (`.db`).

## Menjalankan di Mode Pengembangan
```powershell
npm install
npm run dev
```

## Build Installer Windows (.exe)
```powershell
npm run package:win
```
Hasil installer NSIS dan versi portable tersimpan di folder `release/`.
