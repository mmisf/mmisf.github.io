# Muda Mudi Islam Shihabul Fatta

Platform digital resmi **Muda Mudi Islam Shihabul Fatta**, Sorowajan, Bantul, Daerah Istimewa Yogyakarta.

Dibangun dengan React + Vite + Tailwind CSS. Data, login, dan media disimpan di Firebase (Cloud Firestore, Authentication, Storage). Proyek awalnya dibuat dengan Google AI Studio.

## Menjalankan di komputer sendiri

Prasyarat: [Node.js](https://nodejs.org) versi 22 LTS.

```bash
npm install
npm run dev
```

Lalu buka http://localhost:3000.

Secara default aplikasi langsung terhubung ke Firebase lewat `firebase-applet-config.json`.
Kalau ingin mencoba tanpa Firebase (pakai data contoh), buat file `.env.local` berisi:

```
VITE_DATA_SOURCE="mock"
```

## Build produksi

```bash
npm run build
```

Hasilnya ada di folder `dist/`.

## Deploy ke GitHub Pages (otomatis)

Website tayang di https://mmisf.my.id (domain kustom untuk GitHub Pages `mmisf.github.io`). Setiap push ke branch `main` menjalankan workflow `.github/workflows/main.yml`, yang mem-build proyek lalu menayangkan hasilnya ke GitHub Pages.

Pengaturan yang dibutuhkan (cukup sekali):

1. Repo **Settings → Pages → Source**: pilih **GitHub Actions**.
2. Firebase Console → **Authentication → Settings → Authorized domains**: tambahkan `mmisf.my.id` (dan `mmisf.github.io`) supaya login admin bisa dipakai di domain tersebut.
3. Repo **Settings → Pages → Custom domain**: isi `mmisf.my.id`, lalu centang **Enforce HTTPS**.

## Deploy ke Firebase Hosting (alternatif)

```bash
npm install -g firebase-tools
firebase login
npm run build
firebase deploy --only hosting,firestore,storage
```

Proyek Firebase yang dipakai sudah diatur di `.firebaserc` dan `firebase.json`.

## Panel admin terpisah (admin.mmisf.my.id)

Satu kode menghasilkan dua situs:

| Situs | Alamat | Isi |
| --- | --- | --- |
| Publik | https://mmisf.my.id | Halaman publik saja, tanpa kode panel admin |
| Panel admin | https://admin.mmisf.my.id | Login & dashboard pengurus (tidak diindeks mesin pencari) |

Mode build diatur oleh `VITE_APP_MODE` (`public` / `admin`; tanpa nilai = keduanya, dipakai `npm run dev`). Workflow `.github/workflows/main.yml` membangun keduanya: situs publik ke GitHub Pages repo ini, dan panel admin ke branch `gh-pages` di repo **mmisf/panel**.

Selama secret `ADMIN_DEPLOY_KEY` belum diisi, situs publik **tetap** memuat panel admin di `/admin`, supaya akses tidak hilang selama setup.

### Setup (sekali saja)

1. **Buat repo** `panel` di organisasi mmisf: **Public**, kosong (tanpa README).
2. **Buat kunci deploy** di Terminal Mac:
   ```bash
   ssh-keygen -t ed25519 -N "" -C "deploy panel admin" -f ~/Desktop/mmisf_panel_key
   ```
   Perintah ini menghasilkan dua file di Desktop: `mmisf_panel_key` (rahasia) dan `mmisf_panel_key.pub` (publik).
3. Buka repo **mmisf/panel → Settings → Deploy keys → Add deploy key**. Beri judul `deploy`, tempel isi `mmisf_panel_key.pub`, lalu centang **Allow write access**.
4. Buka repo **mmisf/mmisf.github.io → Settings → Secrets and variables → Actions → New repository secret**. Isi nama `ADMIN_DEPLOY_KEY`, lalu tempel seluruh isi file `mmisf_panel_key` (termasuk baris `-----BEGIN…` dan `…END-----`). Setelah itu hapus kedua file kunci dari Desktop.
5. Jalankan workflow: buka tab **Actions → Deploy ke GitHub Pages → Run workflow**, lalu tunggu sampai ✅. Branch `gh-pages` akan muncul di repo `panel`.
6. Buka repo **mmisf/panel → Settings → Pages**:
   - **Source**: Deploy from a branch, branch `gh-pages`, folder `/ (root)`.
   - **Custom domain**: `admin.mmisf.my.id`, lalu centang **Enforce HTTPS** setelah tersedia.
7. **DNS** domain `mmisf.my.id`: tambahkan record **CNAME** dengan nama `admin` yang mengarah ke `mmisf.github.io`.
8. **Firebase Console → Authentication → Settings → Authorized domains**: tambahkan `admin.mmisf.my.id`.

Pengurus perlu login ulang di alamat baru (sesi login per domain). Keamanan data tetap dijaga `firestore.rules`; alamat terpisah hanya menyembunyikan panel admin dari situs publik.

## Konten Halaman (khusus Super Admin)

Semua teks dan foto di halaman publik bisa diubah lewat **Dashboard → Konten Halaman**, yang punya satu tab per halaman:

- **Beranda:** foto utama, deskripsi, bagian Tentang, empat Nilai Utama, dan ajakan bergabung.
- **Tentang:** judul, Gambaran Umum (dua paragraf + foto), Sejarah Singkat, Visi, Misi (satu butir per baris), empat Tujuan Organisasi, dan penutup.
- **Program, Kegiatan, Artikel, Galeri, Kepengurusan:** label kecil, judul, dan deskripsi halaman. Untuk Program, termasuk teks tautan di setiap kartu.
- **Bergabung:** judul halaman dan tiga Tahapan Tinjauan.
- **Kontak:** judul halaman dan kotak peta, termasuk link Google Maps.
- **Logo & Ikon:** logo untuk latar terang (Navbar, login) dan latar gelap (Footer, sidebar dashboard), pilihan menampilkan nama di samping logo, ikon tab browser (favicon), judul tab browser, dan deskripsi untuk mesin pencari. Kalau dikosongkan, dipakai logo resmi bawaan (`public/logo.png`, `public/logo-light.png`) dan `public/favicon.png`.
- **Navbar & Footer:** semua tulisan menu, tombol utama, judul dan tautan kolom Footer, teks hak cipta (penanda `{year}` = tahun berjalan), dan teks kanan bawah.

Nama organisasi, nama singkat, lokasi, deskripsi singkat, dan kontak diatur di **Pengaturan Umum**, lalu dipakai di semua halaman, Navbar, dan Footer. Di teks halaman bisa dipakai penanda `{name}`, `{shortName}`, `{location}`, `{locationShort}`, `{description}`, dan `{year}`, yang otomatis diganti dengan nilai tersebut.

Data disimpan di koleksi `siteContent`: `siteContent/homepage` untuk Beranda, dan `siteContent/<id halaman>` untuk halaman lain. Semua orang boleh membacanya, tetapi hanya Super Admin yang aktif yang boleh mengubahnya.

### Menambah atau mengubah isian halaman

Daftar isian halaman (selain Beranda) ada di `src/config/pageContent.schema.json`. File ini sekaligus menentukan form di panel admin, isi bawaan, dan aturan Firestore. Setelah mengubahnya:

```bash
npm run rules:generate                                          # perbarui firestore.rules
npx firebase-tools deploy --only firestore --project mmisf-4c4e5
```

`npm test` akan gagal kalau `firestore.rules` belum disinkronkan.

## Thumbnail saat link dibagikan

Gambar pratinjau saat link dibagikan di WhatsApp, Facebook, Telegram, atau X adalah `public/og-image.jpg` (1200×630 px). Gambar ini dipasang lewat meta tag `og:image` di `index.html`.

Gambar ini **tidak bisa** diatur dari panel admin. Aplikasi chat tidak menjalankan JavaScript, jadi gambarnya harus berupa file statis. Untuk menggantinya:

1. Siapkan gambar JPG 1200×630 px dengan ukuran di bawah 300 KB. Letakkan teks penting di tengah, karena WhatsApp kadang memotong gambar jadi persegi.
2. Timpa `public/og-image.jpg` dengan gambar itu (nama file tetap sama), lalu commit dan push.
3. WhatsApp dan Facebook menyimpan pratinjau lama. Perbarui lewat https://developers.facebook.com/tools/debug/ (tempel link, lalu klik **Scrape Again**). Untuk menguji di WhatsApp, bagikan link dengan tambahan `?v=2` di belakangnya.

## Upload gambar ke Google Drive

Firebase Storage membutuhkan paket berbayar (Blaze), jadi gambar yang diunggah dari panel admin (Galeri, sampul Artikel, sampul Kegiatan) disimpan di **Google Drive** melalui Google Apps Script di folder `apps-script/`. Gratis dan tanpa kartu.

Setiap upload tetap aman:

- Script memeriksa token login Firebase pengirim.
- Script membaca profil pengurus dengan token itu, sehingga `firestore.rules` tetap berlaku.
- Hanya pengurus **aktif** dengan peran yang berwenang atas folder tujuan yang boleh mengunggah atau menghapus (aturannya sama dengan `storage.rules`).
- Isi berkas dicek benar-benar JPG/PNG/WebP, dengan ukuran maksimal 35 MB (batas teknis Apps Script).

### Pemasangan (sekali saja)

1. Buka https://script.google.com dengan akun Google yang Drive-nya akan menampung gambar (disarankan akun organisasi), lalu klik **New project** dan beri nama `MMISF Media Uploader`.
2. Hapus isi `Code.gs` di editor, lalu tempel seluruh isi file `apps-script/Code.gs`.
3. Buka **Project Settings** (ikon roda gigi), centang **Show "appsscript.json" manifest file in editor**. Lalu kembali ke editor dan ganti isi `appsscript.json` dengan file `apps-script/appsscript.json`.
4. Di toolbar, pilih fungsi **`setup`**, lalu klik **Run**. Berikan izin yang diminta: pilih akun → *Advanced* → *Go to MMISF Media Uploader (unsafe)* → *Allow*. Peringatan ini muncul karena script-nya milik sendiri dan belum diverifikasi Google. Folder **MMISF Website Media** akan dibuat di Drive.
5. Klik **Deploy → New deployment**, klik ikon roda gigi, lalu pilih **Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**. Wajib; kalau memilih "Anyone with Google account", website tidak bisa memanggilnya.
6. Klik **Deploy** dan salin **Web app URL** (berakhiran `/exec`).
7. Tempel URL itu ke `DRIVE_UPLOAD_URL` di `src/config/media.ts`, lalu commit dan push.

Kalau nanti `Code.gs` diubah, buka **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. URL-nya tetap sama.

> Gambar ditampilkan lewat link `lh3.googleusercontent.com/d/<id>`. Jangan pindahkan atau hapus folder **MMISF Website Media** dari Drive, karena gambar di website akan hilang.

## Akun pengurus & peran

Login dan hak akses adalah dua hal terpisah:

1. Siapa pun bisa login (Google atau email/kata sandi), tetapi **tidak mendapat peran apa pun secara otomatis**.
2. Akun yang belum terdaftar melihat layar **"Menunggu persetujuan Super Admin"** berisi email dan UID (ada tombol *Salin UID*). Sesi login tetap aktif. Permintaan pendaftaran tercatat otomatis di koleksi `registrationRequests/{uid}` tanpa peran.
3. Super Admin membuka **Dashboard → Pengguna & Peran**. Di bagian **Menunggu Pendaftaran**, klik **Daftarkan**, lalu pilih peran dan status. Profil disimpan di `users/{uid}` (ID dokumen = UID).
4. Untuk mencabut akses tanpa menghapus data, ubah status menjadi **Nonaktif**.

Penegakan keamanan ada di `firestore.rules` dan `storage.rules`:

- Hanya Super Admin yang bisa membuat profil, mengubah peran, atau mengubah status.
- Field `uid` wajib sama dengan ID dokumen.
- Pengguna tidak bisa mengubah peran atau status miliknya sendiri, dan Super Admin tidak bisa menonaktifkan atau menurunkan dirinya sendiri.
- Akun nonaktif kehilangan semua hak akses.
- Profil lama tanpa field `status` dianggap aktif.

Pemilik proyek (`fahruladitya.work@gmail.com`, email harus terverifikasi) otomatis menjadi Super Admin pertama saat login pertama kali.

> Profil yang dibuat sebelum perbaikan ini mungkin memakai ID dokumen acak (20 karakter), bukan UID. Profil seperti itu ditandai di halaman Pengguna & Peran. Hapus, lalu daftarkan ulang dengan UID asli.

## Test

```bash
npm test              # unit test logika akun & tampilan "menunggu persetujuan"
npm run test:rules    # test firestore.rules di Firebase Emulator (butuh Java 21+)
```

## Struktur folder

| Folder / file | Isi |
| --- | --- |
| `src/pages/public` | Halaman publik (beranda, kegiatan, artikel, galeri, dll.) |
| `src/pages/admin` | Panel admin |
| `src/services/firebase` | Integrasi Firebase (auth, Firestore, Storage) |
| `src/services/mock` | Data contoh untuk mode `mock` |
| `firestore.rules`, `storage.rules` | Aturan keamanan Firebase |

## Catatan keamanan

- `firebase-applet-config.json` berisi konfigurasi web Firebase. Nilai ini memang bersifat publik (ikut terkirim ke browser setiap pengunjung), jadi aman berada di repo. Yang melindungi data adalah `firestore.rules` dan `storage.rules`.
- Jangan pernah meng-commit file `.env`, file service account (`*-firebase-adminsdk-*.json`), atau kunci privat apa pun. File `.env*` sudah diabaikan lewat `.gitignore`.

## Laporan Keuangan (Kas Umum & Kas Event)

- **Publik:** `/keuangan` — saldo, arus kas per bulan, kategori, rekap per kegiatan, rincian transaksi
  dengan saldo berjalan, tombol **Cetak / Simpan PDF** dan **Unduh Excel (CSV)**. Tautan ada di footer.
- **Admin:** `/admin/keuangan` — hanya peran **Bendahara** yang dapat mencatat, mengubah, dan menghapus.
  Super Admin & Administrator dapat melihat (termasuk foto nota). Setiap perubahan tercatat di log audit.
- **Data:** koleksi `financeTransactions` (baca publik) dan `financeReceipts` (nota, privat).
  Kolom `net`/`netUmum`/`netEvent` dipakai untuk menjumlah saldo awal di server (agregasi), sehingga
  hemat kuota baca dan tidak butuh indeks gabungan.
- **Setelah memperbarui kode:**
  1. `npx firebase-tools deploy --only firestore --project mmisf-4c4e5` (aturan baru).
  2. Salin ulang `apps-script/Code.gs` ke editor Apps Script → **Deploy → Manage deployments → Edit →
     Version: New version → Deploy** (peran `bendahara` + folder `finance` untuk nota).
  3. Super Admin memberi peran **Bendahara** ke akun bendahara di menu Pengguna & Peran.
