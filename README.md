# Aplikasi Penilaian Ujian Syair — Guang Ming School

Tampilan web aplikasi penilaian Ujian Syair Bahasa Mandarin & Bahasa Inggris.

- Halaman ini hanya berisi **tampilan** (HTML/CSS/JavaScript). Tidak ada data siswa, nilai, atau password di repository ini.
- Data disimpan di Google Spreadsheet milik sekolah dan diproses oleh Google Apps Script (`API_URL` di `index.html`).
- Semua akses data wajib login. Halaman dilindungi Content-Security-Policy dan SRI.

**Update:** `index.html` dibuat dari `Index.html` Apps Script dengan `node build_pages.js`, dan `APP_VERSION`-nya harus sama dengan versi di Apps Script.
