# AxiomOS — Open-Source First-Principles Work & Company OS

**AxiomOS** adalah proyek *open-source* (*Work & Company Operating System*) yang mengimplementasikan secara **Hulu ke Hilir** empat pilar produktivitas, manajemen proses, dan pengambilan keputusan **Elon Musk** (sebagaimana dibedah dalam studi kasus *First Principles Thinking*):

1. **HULU 1 — First Principles Lab (`Assumption & BoM Deconstructor`):** Membongkar masalah kompleks ke komponen/fakta dasar (*fundamental truths*), menghitung **Idiocy Index** (rasio harga pasar terhadap biaya material mentah), mengelola multi-canvas & komponen BoM secara interaktif, dan merakit solusi baru dari nol (*rebuild from scratch*).
2. **HULU 2 — Extreme Time Engine (`5-Minute Micro-Block & Context Shield`):** Menjadwalkan aktivitas dalam presisi 5 menit, menegakkan aturan **One-Day-One-Context** (mencegah *context switching*), memprioritaskan kerja kognitif berat di jam puncak pagi (`07:00–11:00`), mendeteksi konflik *overlap*, mengecualikan blok `RECOVERY`, dan menjaga waktu tidur $\ge 6\text{ jam}$.
3. **TENGAH — Flat-Org & Autonomous Micro-ERP (`DRI Pods & Real-Time Ledger`):** Menggantikan birokrasi berlapis dengan jaringan datar berbasis **DRI (*Directly Responsible Individual*)** (maksimal 2 layer, $\le 8$ *A-Players*), melacak keterlacakan asal *First Principles Canvas*, memantau realisasi anggaran secara *real-time*, dan menghitung metrik *Output per Jam*.
4. **HILIR — High-Velocity Decision & Anti-Meeting Engine (`Burn-Rate Timer & Walk-Out Protocol`):** Memangkas rapat tanpa tujuan jelas lewat *Gatekeeper*, menghitung **Live Meeting Burn-Rate** detik demi detik secara dinamis (akurat saat peserta *Walk-Out*), mengonversi hasil rapat langsung menjadi *Decision Log*, dan memantau skor *Time-to-Decision (TTD)* serta **AxiomOS Unified Health Score (0–100)**.

---

## Arsitektur Hulu ke Hilir

```text
[1. First Principles Lab] ──(Spawns Solution)──> [3. Flat-Org Micro-ERP Pod]
          │                                                  │
          ▼                                                  ▼
[2. 5-Min Timebox & Context Shield]             [4. Anti-Meeting & Rapid Decision]
          │                                                  │
          └──────────> [Unified Health Score & Odoo 20 XML Bridge] <────────────┘
```

## Struktur Proyek (v2.0)

```text
axiomos/
├── index.html                        # Antarmuka Web Mandiri (Local-First + Export/Import)
├── manifest.webmanifest              # Web App Manifest (PWA Standalone)
├── package.json                      # Konfigurasi paket & skrip pengujian
├── wrangler.jsonc                    # Konfigurasi aset statis Cloudflare Workers
├── LICENSE                           # Lisensi Open-Source MIT
├── assets/
│   └── favicon.svg                   # Ikon vektor AxiomOS
├── scripts/
│   └── build.js                      # Bundler statis ke ./dist + header keamanan Cloudflare
├── src/
│   ├── core/
│   │   ├── engine.js                 # Mesin kalkulasi murni (4 Modul + Health Score)
│   │   └── io.js                     # Proteksi XSS, validasi state JSON & generator XML Odoo 20
│   ├── data/
│   │   └── seed.js                   # Studi kasus SpaceX/Tesla & UMKM Indonesia
│   ├── ui/
│   │   ├── renderFirstPrinciples.js  # View Modul 1 (Multi-Canvas & BoM CRUD)
│   │   ├── renderTimeEngine.js       # View Modul 2 (5-Min Timebox & Guardrail)
│   │   ├── renderErpPods.js          # View Modul 3 (Flat-Org DRI Pods & Progress Bar)
│   │   └── renderDecisionEngine.js   # View Modul 4 (Gatekeeper, Live Burn-Rate & Decision Log)
│   ├── styles/
│   │   └── index.css                 # Desain sistem CSS murni
│   └── app.js                        # Pengendali state, timer dinamis & toast notification
├── odoo_addons/
│   └── axiomos_erp/                  # Custom Addon Odoo 20 (v20.0.2.0.0)
│       ├── __manifest__.py
│       ├── models/
│       │   ├── core_logic.py         # Paritas 1:1 logika domain dengan src/core/engine.js
│       │   └── axiomos_models.py     # Model ORM, constraints, & workflow Meeting -> Decision
│       ├── views/axiomos_views.xml   # View Odoo 20 (<list>, <kanban>, <search>, <form>, <chatter/>)
│       ├── security/ir.model.access.csv
│       └── data/seed_data.xml        # Seed awal lengkap (Modul 1 s.d. 4)
└── tests/
    ├── engine.test.js                # Unit test JS (node --test) untuk engine & IO/XML bridge
    └── test_odoo_logic.py            # Unit test Python & validasi struktural addon Odoo 20
```

## Fitur Baru di v2.0

- **Full CRUD Interaktif di Semua 4 Modul:** Tambah/edit/hapus *canvas* dan komponen BoM, kelola blok waktu 5-menit beserta kategori `DEEP_TECH` / `CRITICAL_DECISION` / `OPS_SYNC` / `RECOVERY`, buat & ubah DRI Pod, serta atur parameter rapat & peserta langsung dari browser.
- **Unified AxiomOS Health Score:** Skor agregat (`0–100`, Grade `S/A/B/C`) di bilah atas yang mengevaluasi keempat pilar secara *real-time*.
- **Live Burn-Rate Timer Akurat:** Biaya rapat terakumulasi per detik mengikuti peserta aktif (*Walk-Out* langsung menurunkan laju pembakaran biaya detik berikutnya tanpa memutus input yang sedang diketik).
- **Backup JSON & Jembatan Ekspor Odoo 20 XML:** Ekspor/impor workspace `.json` tervalidasi serta tombol **Export Odoo XML** untuk mengunduh berkas data siap muat ke addon `axiomos_erp`.
- **Odoo 20 Addon v20.0.2.0.0:** Dilengkapi `<search>` view di seluruh model, `<kanban>` view untuk DRI Pods, `<form>` + `<chatter/>` untuk Decision Log, batasan `@api.constrains`, serta aksi konversi Rapat $\rightarrow$ Keputusan (*Meeting to Decision*).

## Cara Menjalankan

1. **Jalankan Seluruh Unit Tests (JS & Python + Validasi Odoo 20):**
   ```bash
   npm test
   ```
2. **Buka Aplikasi Web:**
   Jalankan server statis lokal:
   ```bash
   npm start
   ```
3. **Build & Deploy ke Cloudflare (Pages / Workers):**
   - **Via Dashboard Cloudflare (Zero-Config Git Integration):**
     Hubungkan repositori `ridloabelian/axiomos` di **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, gunakan:
     - **Build command:** `npm run build`
     - **Build output directory:** `dist`
   - **Via GitHub Actions (Otomatis setiap Push ke `main`):**
     Tambahkan `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID` pada **Settings → Secrets and variables → Actions** di repositori GitHub. Workflow [`.github/workflows/deploy-cloudflare.yml`](./.github/workflows/deploy-cloudflare.yml) akan otomatis mempublikasikan ke proyek Cloudflare Pages `axiomos`.
   - **Via Wrangler CLI:**
     ```bash
     npm run deploy:cf:workers
     ```
4. **Instalasi Custom Addon di Odoo 20 (`odoo_addons/axiomos_erp`):**
   - Salin folder [`odoo_addons/axiomos_erp`](./odoo_addons/axiomos_erp) ke direktori `custom_addons` pada server **Odoo 20** Anda.
   - Restart layanan Odoo, aktifkan *Developer Mode*, klik **Apps → Update Apps List**, lalu cari dan instal **`AxiomOS — First-Principles Hulu-Hilir ERP`** (`axiomos_erp`).
   - Jalankan unit test logika Python Odoo secara lokal:
     ```bash
     npm run test:odoo
     ```

## Lisensi

Dirilis di bawah [MIT License](./LICENSE). Bebas digunakan, dimodifikasi, dan dikembangkan untuk individu, startup, maupun UMKM.
