/**
 * MMISF Media Uploader — Google Apps Script
 * -----------------------------------------------------------------------------
 * Menyimpan gambar dari panel admin website ke Google Drive pemilik script.
 *
 * Alur keamanan setiap permintaan:
 *   1. Website mengirim Firebase ID token milik pengurus yang sedang login.
 *   2. Token diverifikasi ke Firebase Authentication (accounts:lookup).
 *   3. Profil `users/{uid}` dibaca dari Firestore MEMAKAI token pengguna itu sendiri,
 *      sehingga firestore.rules tetap berlaku.
 *   4. Hanya pengurus AKTIF dengan peran yang berwenang atas folder tujuan yang boleh
 *      mengunggah/menghapus (sama dengan aturan storage.rules).
 *   5. Isi berkas dicek (JPG/PNG/WebP asli, maks 35 MB) sebelum disimpan.
 *
 * Tidak ada rahasia di file ini: API key Firebase web memang publik.
 * Cara pasang: lihat bagian "Upload gambar ke Google Drive" di README.md.
 */

var CONFIG = {
  FIREBASE_API_KEY: 'AIzaSyDyQ_8QWj9WF0m-c9hSQUdVgzMhuUYJMQE',
  PROJECT_ID: 'mmisf-4c4e5',
  DATABASE_ID: 'ai-studio-mudamudiislamshi-b99c56c2-bd8c-43f2-aa6c-6e221a0b4d27',
  BOOTSTRAP_OWNER_EMAIL: 'fahruladitya.work@gmail.com',
  ROOT_FOLDER_NAME: 'MMISF Website Media',
  // 35 MB: batas teknis Apps Script (±50 MB per permintaan; base64 menambah ±33%).
  // Harus sama dengan DRIVE_MAX_UPLOAD_MB di src/config/media.ts.
  MAX_BYTES: 35 * 1024 * 1024,
  ALLOWED_MIME: ['image/jpeg', 'image/png', 'image/webp'],
  FOLDERS: ['articles', 'events', 'gallery', 'albums', 'members', 'homepage', 'finance'],
  ROLES: ['super_admin', 'administrator', 'editor', 'event_manager', 'organization_manager', 'bendahara'],
};

/** Jalankan SEKALI dari editor Apps Script untuk memberi izin & membuat folder Drive. */
function setup() {
  var root = getRootFolder_();
  Logger.log('Folder media siap: ' + root.getUrl());
  return root.getUrl();
}

function doGet() {
  return json_({ ok: true, service: 'mmisf-media', version: 1 });
}

function doPost(e) {
  try {
    var body = parseBody_(e);
    var actor = authorize_(body.idToken);

    if (body.action === 'upload') return json_(handleUpload_(actor, body));
    if (body.action === 'delete') return json_(handleDelete_(actor, body));
    throw httpError_('bad_request', 'Aksi tidak dikenal.');
  } catch (err) {
    return json_({
      ok: false,
      code: (err && err.code) || 'internal',
      error: (err && err.publicMessage) || 'Terjadi kesalahan pada server media.',
    });
  }
}

// -----------------------------------------------------------------------------
// Otorisasi
// -----------------------------------------------------------------------------

function authorize_(idToken) {
  if (typeof idToken !== 'string' || idToken.length < 100) {
    throw httpError_('unauthenticated', 'Sesi login tidak valid. Silakan masuk ulang.');
  }

  // 1) Verifikasi token ke Firebase Authentication.
  var lookup = UrlFetchApp.fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + CONFIG.FIREBASE_API_KEY,
    {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ idToken: idToken }),
      muteHttpExceptions: true,
    }
  );
  if (lookup.getResponseCode() !== 200) {
    throw httpError_('unauthenticated', 'Sesi login kedaluwarsa. Silakan masuk ulang.');
  }
  var users = JSON.parse(lookup.getContentText()).users || [];
  if (!users.length || !users[0].localId) {
    throw httpError_('unauthenticated', 'Akun tidak ditemukan.');
  }
  var uid = users[0].localId;
  var email = String(users[0].email || '').toLowerCase();
  var emailVerified = users[0].emailVerified === true;

  // 2) Baca profil pengurus dengan token pengguna (firestore.rules tetap berlaku).
  var docUrl =
    'https://firestore.googleapis.com/v1/projects/' + CONFIG.PROJECT_ID +
    '/databases/' + encodeURIComponent(CONFIG.DATABASE_ID) +
    '/documents/users/' + encodeURIComponent(uid);
  var res = UrlFetchApp.fetch(docUrl, {
    method: 'get',
    headers: { Authorization: 'Bearer ' + idToken },
    muteHttpExceptions: true,
  });

  var role = null;
  var active = false;
  if (res.getResponseCode() === 200) {
    var fields = JSON.parse(res.getContentText()).fields || {};
    role = fields.role && fields.role.stringValue;
    var status = (fields.status && fields.status.stringValue) || 'active';
    active = status === 'active' && CONFIG.ROLES.indexOf(role) !== -1;
  } else if (res.getResponseCode() !== 404) {
    throw httpError_('unavailable', 'Gagal memeriksa profil pengurus. Coba lagi.');
  }

  var isOwner = emailVerified && email === CONFIG.BOOTSTRAP_OWNER_EMAIL;
  if (!active && !isOwner) {
    throw httpError_('forbidden', 'Akun Anda belum terdaftar atau sedang nonaktif sebagai pengurus.');
  }

  return { uid: uid, email: email, role: isOwner ? 'super_admin' : role };
}

/** Sama dengan canManageFolder() di storage.rules. */
function canManageFolder_(role, folder) {
  if (role === 'super_admin' || role === 'administrator') return true;
  if (role === 'editor') return ['articles', 'gallery', 'albums'].indexOf(folder) !== -1;
  if (role === 'event_manager') return folder === 'events';
  if (role === 'organization_manager') return folder === 'members';
  // Nota/kuitansi keuangan hanya diunggah bendahara.
  if (role === 'bendahara') return folder === 'finance';
  return false;
}

// -----------------------------------------------------------------------------
// Upload & hapus
// -----------------------------------------------------------------------------

function handleUpload_(actor, body) {
  var folder = String(body.folder || '');
  if (CONFIG.FOLDERS.indexOf(folder) === -1) {
    throw httpError_('bad_request', 'Folder tujuan tidak valid.');
  }
  if (!canManageFolder_(actor.role, folder)) {
    throw httpError_('forbidden', 'Peran Anda tidak berwenang mengunggah ke folder ini.');
  }

  var mimeType = String(body.mimeType || '');
  if (CONFIG.ALLOWED_MIME.indexOf(mimeType) === -1) {
    throw httpError_('bad_request', 'Format berkas tidak didukung. Gunakan JPG, PNG, atau WebP.');
  }
  if (typeof body.data !== 'string' || !body.data.length) {
    throw httpError_('bad_request', 'Isi berkas kosong.');
  }
  // Tolak lebih awal sebelum decode bila jelas melebihi batas (base64 ≈ 4/3 ukuran asli).
  if (body.data.length > Math.ceil(CONFIG.MAX_BYTES * 4 / 3) + 8) {
    throw httpError_('too_large', 'Ukuran berkas melebihi batas maksimal ' + (CONFIG.MAX_BYTES / 1048576) + ' MB.');
  }

  var bytes = Utilities.base64Decode(body.data);
  if (bytes.length === 0) throw httpError_('bad_request', 'Isi berkas kosong.');
  if (bytes.length > CONFIG.MAX_BYTES) {
    throw httpError_('too_large', 'Ukuran berkas melebihi batas maksimal ' + (CONFIG.MAX_BYTES / 1048576) + ' MB.');
  }
  if (detectImageMime_(bytes) !== mimeType) {
    throw httpError_('bad_request', 'Isi berkas bukan gambar JPG/PNG/WebP yang valid.');
  }

  var name = Date.now() + '-' + sanitizeFileName_(body.fileName);
  var blob = Utilities.newBlob(bytes, mimeType, name);
  var file = getSubFolder_(folder).createFile(blob);
  file.setDescription('Diunggah oleh ' + actor.email + ' (' + actor.uid + ') melalui panel admin.');
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var id = file.getId();
  return {
    ok: true,
    fileId: id,
    url: 'https://lh3.googleusercontent.com/d/' + id,
    storagePath: 'drive:' + id,
    contentType: mimeType,
    sizeBytes: bytes.length,
  };
}

function handleDelete_(actor, body) {
  var fileId = String(body.fileId || '');
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(fileId)) {
    throw httpError_('bad_request', 'ID berkas tidak valid.');
  }
  var file;
  try {
    file = DriveApp.getFileById(fileId);
  } catch (err) {
    throw httpError_('not_found', 'Berkas tidak ditemukan.');
  }
  // Hanya berkas di dalam folder media website yang boleh dihapus.
  var folderName = findMediaSubfolder_(file);
  if (!folderName) {
    throw httpError_('forbidden', 'Berkas ini bukan milik folder media website.');
  }
  if (!canManageFolder_(actor.role, folderName)) {
    throw httpError_('forbidden', 'Peran Anda tidak berwenang menghapus berkas di folder ini.');
  }
  file.setTrashed(true);
  return { ok: true };
}

// -----------------------------------------------------------------------------
// Utilitas
// -----------------------------------------------------------------------------

function getRootFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('ROOT_FOLDER_ID');
  if (id) {
    try {
      return DriveApp.getFolderById(id);
    } catch (err) {
      // Folder terhapus: buat ulang di bawah.
    }
  }
  var folder = DriveApp.createFolder(CONFIG.ROOT_FOLDER_NAME);
  props.setProperty('ROOT_FOLDER_ID', folder.getId());
  return folder;
}

function getSubFolder_(name) {
  var root = getRootFolder_();
  var it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}

/** Mengembalikan nama subfolder media (mis. 'gallery') bila berkas berada di dalamnya. */
function findMediaSubfolder_(file) {
  var rootId = getRootFolder_().getId();
  var parents = file.getParents();
  while (parents.hasNext()) {
    var parent = parents.next();
    var grand = parent.getParents();
    while (grand.hasNext()) {
      if (grand.next().getId() === rootId && CONFIG.FOLDERS.indexOf(parent.getName()) !== -1) {
        return parent.getName();
      }
    }
  }
  return null;
}

/** Deteksi jenis gambar dari "magic bytes", bukan dari nama/klaim MIME. */
function detectImageMime_(bytes) {
  var b = function (i) { return bytes[i] & 0xff; };
  if (bytes.length >= 3 && b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return 'image/jpeg';
  if (bytes.length >= 8 && b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47 &&
      b(4) === 0x0d && b(5) === 0x0a && b(6) === 0x1a && b(7) === 0x0a) return 'image/png';
  if (bytes.length >= 12 && b(0) === 0x52 && b(1) === 0x49 && b(2) === 0x46 && b(3) === 0x46 &&
      b(8) === 0x57 && b(9) === 0x45 && b(10) === 0x42 && b(11) === 0x50) return 'image/webp';
  return null;
}

function sanitizeFileName_(name) {
  var clean = String(name || 'media')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return clean || 'media';
}

function parseBody_(e) {
  if (!e || !e.postData || !e.postData.contents) {
    throw httpError_('bad_request', 'Permintaan kosong.');
  }
  try {
    return JSON.parse(e.postData.contents);
  } catch (err) {
    throw httpError_('bad_request', 'Format permintaan tidak valid.');
  }
}

function httpError_(code, publicMessage) {
  var err = new Error(publicMessage);
  err.code = code;
  err.publicMessage = publicMessage;
  return err;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
