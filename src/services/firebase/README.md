# Integrasi Firebase — Shihabul Fatta

Status saat ini: **Terhubung ke proyek Firebase `mmisf-4c4e5`** (database Firestore: `ai-studio-mudamudiislamshi-b99c56c2-bd8c-43f2-aa6c-6e221a0b4d27`). Mode fallback `mock` tetap tersedia untuk pengembangan lokal bila `VITE_DATA_SOURCE="mock"`.

Aplikasi membaca konfigurasi publik dari `firebase-applet-config.json` (dengan dukungan override `VITE_FIREBASE_*`) dan tidak menyimpan kunci privat service account di kode sumber maupun `.env.example`.

## Struktur Modul

- `src/services/firebase/config.ts` — pembacaan `firebase-applet-config.json` / environment variable `VITE_FIREBASE_*`, pendeteksian mode `VITE_DATA_SOURCE` (`mock` / `firebase`), daftar nama koleksi Firestore (`FIRESTORE_COLLECTIONS`), dan prefix folder Storage (`STORAGE_PATHS`).
- `src/services/firebase/app.ts` — inisialisasi lazy `FirebaseApp`, `Auth`, `Firestore` (dengan named database ID), `Storage`, dan pemeriksaan konektivitas `testFirestoreConnection()`.
- `src/services/firebase/authService.ts` — autentikasi Google Sign-In (`signInWithPopup`) & email/kata sandi, pengamat status auth, pembacaan peran RBAC dari `users/{uid}`, serta pemetaan pesan kesalahan Bahasa Indonesia.
- `src/services/firebase/firestoreService.ts` — operasi CRUD Cloud Firestore berbatas `limit(...)`, penanganan kesalahan terstruktur (`OperationType` / `FirestoreErrorInfo` / `handleFirestoreError`), serta penulis `auditLogs`.
- `src/services/firebase/storageService.ts` — unggah media ke Firebase Storage dengan validasi tipe MIME (`JPG`, `PNG`, `WebP`) dan batas ukuran (35 MB untuk Google Drive, 5 MB untuk Firebase Storage; lihat `src/config/media.ts`), pelaporan progres, serta penghapusan berkas.
- `src/services/firebase/repositories.ts` — implementasi lengkap `IRepositoryBundle` menggunakan Cloud Firestore dengan pembatasan kueri berbasis peran (`setActiveFirebaseRole`).
- `src/contexts/AuthContext.tsx` — manajemen status autentikasi (`authReady`, `authLoading`, `authError`, `currentUser`) yang mendukung mode Firebase Auth maupun mode pratinjau lokal.
- `firebase-blueprint.json` — cetak biru skema seluruh koleksi Firestore.
- `firestore.rules` — aturan keamanan Firestore berbasis RBAC dan isolasi data privat (telah di-deploy).
- `storage.rules` — aturan keamanan Firebase Storage (perlu di-deploy melalui Firebase Console / Firebase CLI).

## Cara Mengganti Mode atau Deployment Produksi

1. Salin `.env.example` menjadi `.env` jika ingin menimpa konfigurasi menggunakan environment variable `VITE_FIREBASE_*`.
2. Untuk menguji secara lokal tanpa Firebase, atur `VITE_DATA_SOURCE="mock"`.
3. `firestore.rules` telah di-deploy ke database aplikasi. Untuk mengaktifkan proteksi unggah berkas di produksi, deploy `storage.rules` melalui Firebase Console atau perintah `firebase deploy --only storage`.
4. Aktifkan metode login yang diperlukan (Google & opsional Email/Password) di Firebase Authentication Console dan pastikan setiap dokumen `users/{uid}` memiliki ID dokumen yang sama persis dengan UID Auth.
5. Tinjau dan uji `firestore.rules` serta `storage.rules` menggunakan Firebase Emulator Suite sebelum peluncuran luas.

## Catatan Keamanan

- **Jangan pernah** meletakkan service account JSON atau private key Firebase Admin SDK di kode frontend.
- `eventRegistrations`, `membershipApplications`, `contactMessages`, dan `users` tidak pernah dapat dibaca oleh publik.
- `auditLogs` bersifat append-only (tidak dapat diubah atau dihapus dari klien).
- Seluruh aturan keamanan harus ditinjau ulang dan diperketat sesuai kebutuhan operasional sebelum aplikasi dipublikasikan secara luas.
