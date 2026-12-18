# PANG'S JOB TODAY IS — Daily Planner

Aplikasi web statis **Daily Planner** bergaya komik menggunakan **HTML, CSS, dan JavaScript murni** tanpa backend. Data tersimpan otomatis di `localStorage` browser per tanggal dan mendukung **Import / Export Spreadsheet** (`.xlsx`, `.xls`, `.csv`) serta cetak **Print / PDF**.

---

## Struktur File

- [`index.html`](index.html) — Halaman utama planner: toolbar aksi, navigasi periode, kartu tanggal, tabel utama `PANG'S JOB TODAY IS`, dan kalender bulanan.
- `pages/` — Halaman tambahan: [`Auth.html`](pages/Auth.html) (Masuk & Daftar Akun) dan [`Profile.html`](pages/Profile.html) (Profil, Statistik & Backup).
- `css/` — [`styles.css`](css/styles.css) untuk styling latar biru denim, kartu komik, tabel, modal, mode cetak (`@media print`), dan tata letak responsif HP.
- `js/` — [`app.js`](js/app.js) (logika planner, penyimpanan `localStorage`/Supabase, & Export/Import `.xlsx`/`.csv`) serta [`supabase-config.js`](js/supabase-config.js).
- `assets/` — [`favicon.svg`](assets/favicon.svg) (ikon tab browser) dan aset gambar.
- `docs/` — [`Next.md`](docs/Next.md) (catatan rencana migrasi PostgreSQL).

---

## Tipografi (Font & Ukuran)

Font dimuat melalui **Google Fonts** pada [`index.html`](index.html):

1. **`Fredoka`** (Weight: `500`, `600`, `700`) — Digunakan untuk elemen judul dan angka bernuansa komik/display.
2. **`Plus Jakarta Sans`** (Weight: `400`, `500`, `600`, `700`, `800`) — Font utama seluruh antarmuka, input, tabel, dan tombol (fallback: `system-ui, -apple-system, sans-serif`).

### Daftar Ukuran Font per Elemen

| Elemen | Font Family | Weight | Ukuran (Desktop) | Ukuran (Mobile / Container) |
| :--- | :--- | :---: | :--- | :--- |
| Banner Utama (`PANG'S JOB TODAY IS`) | `Fredoka`, `Plus Jakarta Sans` | `700` | `clamp(1.2rem, 2.2vw, 1.6rem)` (`19.2px` – `25.6px`) | Menyesuaikan `clamp()` |
| Tahun Vertikal (`.year-input`) | `Fredoka` | `700` | `1.35rem` (`21.6px`) | `1.35rem` (`21.6px`) |
| Watermark Judul (`.wm-title`, *di-comment*) | `Fredoka` | `700` | `clamp(2.1rem, 4vw, 3.2rem)` | Menyesuaikan `clamp()` |
| Watermark Subjudul (`.wm-sub`, *di-comment*) | `Fredoka` | `700` | `0.95rem` (`15.2px`) | `0.95rem` (`15.2px`) |
| Modal Judul (`dialog h1`) | `Plus Jakarta Sans` | `700` | `1.15rem` (`18.4px`) | `1.15rem` (`18.4px`) |
| Modal Paragraf (`dialog p`) | `Plus Jakarta Sans` | `400` | `0.92rem` (`14.72px`) | `0.92rem` (`14.72px`) |
| Tombol Hapus Baris (`.btn-del-row`) | `Plus Jakarta Sans` | `800` | `1rem` (`16px`) | `1rem` (`16px`) |
| Label Pilih Tanggal (`.date-picker-label`) | `Plus Jakarta Sans` | `700` | `0.875rem` (`14px`) | `0.875rem` (`14px`) |
| Input Sel Tabel (`.cell-input`) | `Plus Jakarta Sans` | `500` | `0.875rem` (`14px`) | `0.9rem` (`14.4px`) di `@container < 680px` |
| Header Tabel (`thead th`) | `Plus Jakarta Sans` | `800` | `0.86rem` (`13.76px`) | `0.78rem` (`12.48px`) di `@container < 680px` |
| Nomor Baris Tabel (`tbody th`) | `Plus Jakarta Sans` | `700` | `0.85rem` (`13.6px`) | `0.85rem` (`13.6px`) |
| Input Wishlist & Tanggal (`.inline-input`) | `Plus Jakarta Sans` | `600` | `0.85rem` (`13.6px`) | `0.95rem` (`15.2px`) di `<= 640px` |
| Titik Dua (`.colon-cell`) | `Plus Jakarta Sans` | `800` | `0.85rem` (`13.6px`) | `0.85rem` (`13.6px`) |
| Tombol Toolbar (`.btn`) | `Plus Jakarta Sans` | `700` | `0.825rem` (`13.2px`) | `0.82rem` (`13.12px`) di `<= 640px` |
| Judul Wishlist & Label Tanggal (`.wishlist-title`, `.date-label`) | `Plus Jakarta Sans` | `800` | `0.78rem` (`12.48px`) | `0.78rem` (`12.48px`) |
| Nomor Wishlist (`.wish-num`) | `Plus Jakarta Sans` | `700` | `0.75rem` (`12px`) | `0.75rem` (`12px`) |
| Badge Status Simpan (`.save-badge`) | `Plus Jakarta Sans` | `700` | `0.75rem` (`12px`) | `0.75rem` (`12px`) |

---

## Palet Warna

### Variabel CSS Utama (`:root`)

| Nama Variabel | Kode Hex | Kegunaan |
| :--- | :--- | :--- |
| `--denim-bg` | `#194469` | Warna dasar latar belakang biru denim & latar `favicon.svg` |
| `--denim-dark` | `#133554` | Warna gradasi radial tepi latar denim |
| `--blue-banner` | `#2874b8` | Banner judul `PANG'S JOB TODAY IS`, fokus outline sel, & aksen `favicon.svg` |
| `--yellow-header` | `#f7ba1e` | Header kolom tabel, tombol utama (`.btn-primary`), & aksen `favicon.svg` |
| `--ink` | `#111827` | Warna teks utama |
| `--border-ink` | `#141414` | Warna garis tepi komik, bayangan tombol, & teks header tabel |
| `--card-bg` | `#ffffff` | Latar belakang kartu utama |
| `--muted-line` | `#374151` | Warna garis sekunder / teks deskripsi modal |
| `--watermark-blue` | `#6b8cae` | Warna teks watermark (*di-comment*) |
| `--danger` | `#dc2626` | Warna aksen bahaya / checkbox `TERMINATED` |
| `--primary` | `#2563eb` | Variabel aksen biru primer |

### Warna Tambahan & Status UI

| Elemen / Kondisi | Warna Latar | Warna Teks / Garis |
| :--- | :--- | :--- |
| Latar Denim Radial Highlight | `#205480` (pusat gradasi) | Pola garis diagonal `rgba(255, 255, 255, 0.03)` & `rgba(0, 0, 0, 0.06)` |
| Header Wishlist & Strip Tahun | `#f9fafb` | Border `#141414` |
| Nomor Wishlist (`.wish-num`) | `#fcfcfd` | Border `#9ca3af` |
| Baris Tabel Normal & Hover | `rgba(255, 255, 255, 0.72)` / Hover: `rgba(254, 249, 195, 0.55)` | Border sel `#4b5563` |
| Fokus Input Inline (`.inline-input:focus`) | `#fef9c3` | — |
| Fokus Sel Tabel (`.cell-input:focus`) | `rgba(254, 243, 199, 0.85)` | Inset ring `#2874b8` |
| Baris `TERMINATED` (`.row-is-terminated`) | — | Teks `#6b7280` + coretan (`line-through`) |
| Badge Tersimpan (`.save-badge`) | `#dcfce7` | Teks & border `#166534` |
| Tombol Reset / Error / Hover Hapus (`.btn-danger`, `.btn-del-row:hover`) | `#fee2e2` | Teks & border `#991b1b` |
| Backdrop Modal (`dialog::backdrop`) | `rgba(15, 23, 42, 0.55)` | Efek `backdrop-filter: blur(2px)` |

---

## Layout, Border, & Breakpoint Responsif

- **Lebar Maksimal Kanvas**: `1180px` (`.toolbar`, `.planner-canvas`).
- **Gaya Kartu Komik (`.comic-card`)**: Border `3px solid #141414`, radius `10px`, bayangan `0 8px 24px rgba(0, 0, 0, 0.28)`.
- **Breakpoint Responsif**:
  - `@media (max-width: 860px)`: Grid atas berubah menjadi 1 kolom dan kartu tanggal `2026` dipindah ke atas (`order: -1`).
  - `@media (max-width: 640px)`: Toolbar dirapikan (pemilih tanggal sejajar kiri–kanan, badge status penuh, dan tombol aksi menjadi grid 2 kolom dengan tinggi sentuh minimal `42px`).
  - `@media (max-width: 520px)`: Daftar `WISHLIST` berubah dari 2 kolom menjadi 1 kolom penuh.
  - `@container (width < 680px)`: Tabel tetap berbentuk tabel (horizontal scroll) dengan kolom **`NO`** bersifat `sticky` di sisi kiri dan tinggi sel minimal `40px`.
  - `@media print`: Menyembunyikan toolbar dan kolom `AKSI` (`.no-print`), serta menghapus bayangan kartu agar hasil cetak/PDF bersih.

---

## Penyimpanan Data & Spreadsheet

- **Key `localStorage`**: `pangs_job_planner_v1::<YYYY-MM-DD>` (tersimpan otomatis ~180 ms setelah mengetik).
- **Struktur Data JSON**:
  - `meta`: `{ year, day, date, month }`
  - `wishlistNote`: `string`
  - `wishlist`: `string[10]`
  - `rows`: array objek `{ job, progres1, progres2, progres3, evaluasi, terminatedDone, terminatedNote }` (default `10` baris).
- **Export**:
  - **Excel (`.xlsx`)**: Menggunakan SheetJS (`xlsx-0.20.3` via CDN) dengan nama file `pangs-job-YYYY-MM-DD.xlsx`.
  - **CSV (`.csv`)**: Generator native JavaScript dengan UTF-8 BOM (`\uFEFF`) dan nama file `pangs-job-YYYY-MM-DD.csv` (berfungsi penuh secara offline).
- **Import**: Mendukung file `.xlsx`, `.xls`, dan `.csv`, baik dari hasil export aplikasi ini maupun tabel spreadsheet umum dengan header `PANG'S JOB`, `PROGRES 1`, `PROGRES 2`, `PROGRES 3`, `EVALUASI`, dan `TERMINATED`.
