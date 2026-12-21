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

Website tayang di https://mmisf.github.io. Setiap push ke branch `main` menjalankan workflow `.github/workflows/deploy.yml`, yang mem-build proyek lalu menayangkan hasilnya ke GitHub Pages.

Pengaturan yang dibutuhkan (cukup sekali):

1. Repo **Settings → Pages → Source**: pilih **GitHub Actions**.
2. Firebase Console → **Authentication → Settings → Authorized domains**: tambahkan `mmisf.github.io` supaya login admin bisa dipakai di domain ini.

## Deploy ke Firebase Hosting (alternatif)

```bash
npm install -g firebase-tools
firebase login
npm run build
firebase deploy --only hosting,firestore,storage
```

Proyek Firebase yang dipakai sudah diatur di `.firebaserc` dan `firebase.json`.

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
