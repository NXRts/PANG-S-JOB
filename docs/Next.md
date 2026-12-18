# Rencana Migrasi ke PostgreSQL — PANG'S JOB TODAY IS

Dokumen ini mencatat rencana pengembangan berikutnya untuk memigrasikan penyimpanan dari `localStorage` ke **PostgreSQL** (disarankan melalui **Supabase** agar tetap bisa memakai frontend statis + fitur login bawaan, atau melalui **Backend API + PostgreSQL**).

---

## 1. Tujuan Migrasi

- Menambahkan **sistem login / autentikasi** pengguna agar data bersifat pribadi.
- Menyinkronkan data planner secara otomatis antar perangkat (HP & laptop).
- Mempertahankan `localStorage` sebagai *cache* lokal / *fallback* offline sebelum atau sesudah sinkronisasi ke database.

---

## 2. Pemetaan Data Saat Ini (`localStorage`)

Saat ini [`app.js`](app.js) menyimpan data per periode dengan prefix `pangs_job_planner_v1::` untuk 4 mode tampilan:

| Mode (`currentView`) | Format `sheet_key` | Isi Utama `JSON` |
| :--- | :--- | :--- |
| `daily` (Harian) | `YYYY-MM-DD` (mis. `2026-12-13`) | `meta`, `wishlistNote`, `wishlist[10]`, `rows[]` |
| `weekly` (Mingguan) | `week::YYYY-Www` (mis. `week::2026-W50`) | `meta`, `wishlistNote`, `wishlist[10]`, `rows[]` |
| `monthly` (Bulanan) | `month::YYYY-MM` (mis. `month::2026-12`) | `meta`, `rows[]` (`days{}`) |
| `calendar` (Kalender Bulanan) | `cal::YYYY-MM` (mis. `cal::2026-12`) | `calDays{}`, `wishlist[10]`, `reminders[7]` |

---

## 3. Rancangan Skema PostgreSQL

Karena setiap lembar kerja sudah berbentuk objek JSON yang rapi, struktur tabel PostgreSQL bisa dibuat ringkas dengan tipe **`JSONB`**:

```sql
CREATE TABLE IF NOT EXISTS planner_sheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  view_type TEXT NOT NULL CHECK (view_type IN ('daily', 'weekly', 'monthly', 'calendar')),
  sheet_key TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, sheet_key)
);

CREATE INDEX IF NOT EXISTS idx_planner_sheets_user_key
  ON planner_sheets (user_id, sheet_key);
```

### Opsional: Keamanan Per User (Row Level Security di Supabase/PostgreSQL)

```sql
ALTER TABLE planner_sheets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "User hanya bisa akses datanya sendiri"
  ON planner_sheets
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

---

## 4. Pilihan Arsitektur Implementasi

### Opsi A — Supabase (PostgreSQL + Auth, Tetap Statis) *(Disarankan)*
- Tetap menggunakan HTML, CSS, dan JS statis (bisa di-host di GitHub Pages / Vercel / Netlify).
- Tambahkan SDK `@supabase/supabase-js` via CDN di [`index.html`](index.html).
- Login menggunakan **Supabase Auth** (Email/Password atau Google Sign-In).
- Operasi baca/tulis dari [`app.js`](app.js) langsung ke tabel `planner_sheets` menggunakan `upsert` berdasarkan `(user_id, sheet_key)`.

### Opsi B — Backend Sendiri + PostgreSQL
- Frontend statis memanggil REST API (misalnya Node.js/Express atau Python/FastAPI) yang terhubung ke database PostgreSQL lokal/VPS.
- Endpoint minimal yang dibutuhkan:
  - `POST /api/auth/login` & `POST /api/auth/register` (session/JWT)
  - `GET /api/sheets/:sheetKey` — mengambil data planner per periode
  - `PUT /api/sheets/:sheetKey` — menyimpan/memperbarui `data JSONB`
  - `POST /api/sheets/import-local` — mengunggah data lama dari `localStorage`

---

## 5. Checklist Langkah Migrasi di Kode

1. **Auth UI**: Tambahkan modal `<dialog>` login/daftar & tombol keluar pada toolbar [`index.html`](index.html).
2. **Lapisan Storage (`app.js`)**:
   - Ubah `loadState(isoDate)` menjadi `async` untuk mengambil data dari PostgreSQL (jika user sudah login), dengan *fallback* ke `localStorage`.
   - Ubah `persistState()` menjadi `async` untuk melakukan `upsert` ke `planner_sheets` setelah jeda ketik (*debounce*), sekaligus memperbarui status pada `#save-status`.
3. **Migrasi Data Lama**: Saat user pertama kali login, cek seluruh key `pangs_job_planner_v1::*` di `localStorage` dan tawarkan sinkronisasi/upload ke akun PostgreSQL agar catatan lama tidak hilang.
4. **Verifikasi**: Uji simpan otomatis, pindah menu (`Harian`, `Mingguan`, `Bulanan`, `Kalender`), Export/Import Excel & CSV, serta akses dari dua browser/perangkat berbeda.
