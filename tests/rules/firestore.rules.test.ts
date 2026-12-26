/**
 * Test aturan keamanan Firestore untuk penyediaan akun pengurus.
 * Butuh Firebase Emulator (Java 21+). Jalankan:  npm run test:rules
 */
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, collection, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;
const NOW = '2026-12-21T00:00:00.000Z';

const profile = (uid: string, role: string, status?: 'active' | 'inactive') => ({
  uid,
  name: `Pengurus ${uid}`,
  email: `${uid.toLowerCase()}@contoh.id`,
  role,
  ...(status ? { status } : {}),
  photoURL: '',
  createdAt: NOW,
});

const request = (uid: string, email: string, emailVerified = true) => ({
  uid,
  email,
  name: 'Calon',
  photoURL: '',
  emailVerified,
  createdAt: NOW,
});

const as = (uid: string, email = `${uid.toLowerCase()}@contoh.id`, emailVerified = true) =>
  env.authenticatedContext(uid, { email, email_verified: emailVerified }).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-mmisf-rules',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/SuperA'), profile('SuperA', 'super_admin', 'active'));
    await setDoc(doc(db, 'users/AdminB'), profile('AdminB', 'administrator', 'active'));
    await setDoc(doc(db, 'users/EditorC'), profile('EditorC', 'editor', 'active'));
    await setDoc(doc(db, 'users/KasirD'), profile('KasirD', 'bendahara', 'active'));
    await setDoc(doc(db, 'users/KasirOff'), profile('KasirOff', 'bendahara', 'inactive'));
    await setDoc(doc(db, 'users/AdminOff'), profile('AdminOff', 'administrator', 'inactive'));
    // Profil lama tanpa uid/status harus tetap berfungsi.
    const { uid: _u, ...legacy } = profile('LegacyAdm', 'administrator');
    await setDoc(doc(db, 'users/LegacyAdm'), legacy);
    await setDoc(doc(db, 'registrationRequests/NewUserX'), request('NewUserX', 'newuserx@contoh.id'));
  });
});

describe('akun baru / belum terdaftar', () => {
  it('boleh membuat permintaan pendaftaran untuk UID sendiri tanpa peran', async () => {
    await assertSucceeds(setDoc(doc(as('Fresh1'), 'registrationRequests/Fresh1'), request('Fresh1', 'fresh1@contoh.id')));
  });
  it('tidak boleh menyisipkan peran/status di permintaan', async () => {
    await assertFails(setDoc(doc(as('Fresh2'), 'registrationRequests/Fresh2'), { ...request('Fresh2', 'fresh2@contoh.id'), role: 'super_admin' }));
  });
  it('tidak boleh membuat permintaan atas nama UID lain atau email lain', async () => {
    await assertFails(setDoc(doc(as('Fresh3'), 'registrationRequests/Other9'), request('Other9', 'fresh3@contoh.id')));
    await assertFails(setDoc(doc(as('Fresh4'), 'registrationRequests/Fresh4'), request('Fresh4', 'palsu@contoh.id')));
  });
  it('tidak boleh mengaku emailVerified bila token belum terverifikasi', async () => {
    await assertFails(setDoc(doc(as('Fresh5', 'fresh5@contoh.id', false), 'registrationRequests/Fresh5'), request('Fresh5', 'fresh5@contoh.id', true)));
  });
  it('tidak boleh membuat profil users sendiri dengan peran apa pun', async () => {
    await assertFails(setDoc(doc(as('Fresh6'), 'users/Fresh6'), profile('Fresh6', 'editor', 'active')));
    await assertFails(setDoc(doc(as('Fresh6'), 'users/Fresh6'), profile('Fresh6', 'super_admin', 'active')));
  });
  it('boleh membaca profil sendiri (meski belum ada) tetapi tidak daftar users', async () => {
    await assertSucceeds(getDoc(doc(as('Fresh7'), 'users/Fresh7')));
    await assertFails(getDocs(collection(as('Fresh7'), 'users')));
  });
  it('tidak boleh membuat permintaan bila profil users sudah ada', async () => {
    await assertFails(setDoc(doc(as('EditorC'), 'registrationRequests/EditorC'), request('EditorC', 'editorc@contoh.id')));
  });
});

describe('Super Admin', () => {
  it('dapat melihat daftar permintaan; administrator tidak', async () => {
    await assertSucceeds(getDocs(collection(as('SuperA'), 'registrationRequests')));
    await assertFails(getDocs(collection(as('AdminB'), 'registrationRequests')));
  });
  it('dapat mendaftarkan UID (profil + hapus permintaan dalam satu batch)', async () => {
    const db = as('SuperA');
    const batch = writeBatch(db);
    batch.set(doc(db, 'users/NewUserX'), profile('NewUserX', 'editor', 'active'));
    batch.delete(doc(db, 'registrationRequests/NewUserX'));
    await assertSucceeds(batch.commit());
  });
  it('ditolak bila field uid tidak sama dengan ID dokumen atau peran tidak valid', async () => {
    await assertFails(setDoc(doc(as('SuperA'), 'users/NewUserY'), profile('LainUid', 'editor', 'active')));
    await assertFails(setDoc(doc(as('SuperA'), 'users/NewUserY'), profile('NewUserY', 'owner', 'active')));
  });
  it('dapat mengubah peran dan menonaktifkan akun lain', async () => {
    await assertSucceeds(updateDoc(doc(as('SuperA'), 'users/EditorC'), { role: 'event_manager', updatedAt: NOW }));
    await assertSucceeds(updateDoc(doc(as('SuperA'), 'users/EditorC'), { status: 'inactive', updatedAt: NOW }));
  });
  it('tidak dapat menurunkan peran atau menonaktifkan dirinya sendiri', async () => {
    await assertFails(updateDoc(doc(as('SuperA'), 'users/SuperA'), { role: 'editor' }));
    await assertFails(updateDoc(doc(as('SuperA'), 'users/SuperA'), { status: 'inactive' }));
  });
  it('tidak dapat mengubah uid atau createdAt', async () => {
    await assertFails(updateDoc(doc(as('SuperA'), 'users/EditorC'), { uid: 'Lain' }));
    await assertFails(updateDoc(doc(as('SuperA'), 'users/EditorC'), { createdAt: '2020-01-01T00:00:00.000Z' }));
  });
});

describe('perubahan peran tanpa izin', () => {
  it('pengurus tidak dapat mengubah peran/status sendiri', async () => {
    await assertFails(updateDoc(doc(as('EditorC'), 'users/EditorC'), { role: 'super_admin' }));
    await assertFails(updateDoc(doc(as('EditorC'), 'users/EditorC'), { status: 'active' }));
  });
  it('administrator tidak dapat mendaftarkan atau mengubah peran', async () => {
    await assertFails(setDoc(doc(as('AdminB'), 'users/NewUserX'), profile('NewUserX', 'editor', 'active')));
    await assertFails(updateDoc(doc(as('AdminB'), 'users/EditorC'), { role: 'administrator' }));
  });
  it('akun belum terdaftar tidak dapat menghapus/mengubah permintaan orang lain', async () => {
    await assertFails(deleteDoc(doc(as('Fresh8'), 'registrationRequests/NewUserX')));
    await assertFails(updateDoc(doc(as('NewUserX'), 'registrationRequests/NewUserX'), { name: 'Ubah' }));
  });
});

describe('akun nonaktif & data lama', () => {
  it('administrator nonaktif kehilangan seluruh hak akses admin', async () => {
    await assertFails(getDocs(collection(as('AdminOff'), 'users')));
    await assertSucceeds(getDoc(doc(as('AdminOff'), 'users/AdminOff')));
  });
  it('profil lama tanpa status tetap dianggap aktif', async () => {
    await assertSucceeds(getDocs(collection(as('LegacyAdm'), 'users')));
  });
});

describe('siteContent/homepage (isi Beranda)', () => {
  const homepage = () => ({
    heroDescription: 'Deskripsi utama yang cukup panjang.',
    heroImage: 'https://lh3.googleusercontent.com/d/abcdefghij123',
    heroImageAlt: 'Foto kegiatan',
    heroCaption: '',
    introTitle: 'Tentang kami',
    introParagraph1: 'Paragraf pertama yang cukup.',
    introParagraph2: 'Paragraf kedua yang cukup.',
    valuesTitle: 'Nilai kami',
    valuesNote: '',
    values: [1, 2, 3, 4].map((n) => ({ title: `Nilai ${n}`, description: `Deskripsi nilai ${n}` })),
    ctaTitle: 'Ayo gabung',
    ctaText: 'Teks ajakan yang cukup panjang.',
    updatedAt: NOW,
  });
  it('siapa pun (termasuk tamu) boleh membaca', async () => {
    await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'siteContent/homepage')));
  });
  it('hanya Super Admin yang boleh menyimpan', async () => {
    await assertSucceeds(setDoc(doc(as('SuperA'), 'siteContent/homepage'), homepage()));
    await assertFails(setDoc(doc(as('AdminB'), 'siteContent/homepage'), homepage()));
    await assertFails(setDoc(doc(as('EditorC'), 'siteContent/homepage'), homepage()));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'siteContent/homepage'), homepage()));
  });
  it('skema ketat: field asing, jumlah nilai salah, atau URL tidak aman ditolak', async () => {
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/homepage'), { ...homepage(), script: '<x>' }));
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/homepage'), { ...homepage(), values: homepage().values.slice(0, 3) }));
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/homepage'), { ...homepage(), heroImage: 'javascript:alert(1)' }));
    // Slideshow: opsional, maks 9 URL aman.
    await assertSucceeds(setDoc(doc(as('SuperA'), 'siteContent/homepage'), { ...homepage(), heroSlides: ['/b.jpg', 'https://x.com/c.jpg'] }));
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/homepage'), { ...homepage(), heroSlides: ['javascript:alert(1)'] }));
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/homepage'), { ...homepage(), heroSlides: [''] }));
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/homepage'), { ...homepage(), heroSlides: Array(10).fill('/a.jpg') }));
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/homepage'), { ...homepage(), heroSlides: '/a.jpg' }));
  });
  it('dokumen lain di siteContent tidak boleh dibuat', async () => {
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/lain'), homepage()));
  });
});

describe('siteContent/{halaman} (konten halaman lain)', () => {
  const about = () => ({ overviewTitle: 'Gambaran Umum', overviewParagraph1: 'Paragraf.', image: 'https://lh3.googleusercontent.com/d/abcdefghij1', updatedAt: NOW });
  it('Super Admin boleh menyimpan; administrator, editor, dan tamu tidak', async () => {
    await assertSucceeds(setDoc(doc(as('SuperA'), 'siteContent/about'), about()));
    await assertFails(setDoc(doc(as('AdminB'), 'siteContent/about'), about()));
    await assertFails(setDoc(doc(as('EditorC'), 'siteContent/about'), about()));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'siteContent/about'), about()));
  });
  it('siapa pun boleh membaca dan melihat daftar konten', async () => {
    await assertSucceeds(getDocs(collection(env.unauthenticatedContext().firestore(), 'siteContent')));
  });
  it('field di luar skema, URL tidak aman, teks terlalu panjang, atau halaman tak dikenal ditolak', async () => {
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/about'), { ...about(), bocor: 'x' }));
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/about'), { ...about(), image: 'javascript:alert(1)' }));
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/about'), { ...about(), overviewTitle: 'x'.repeat(121) }));
    await assertFails(setDoc(doc(as('SuperA'), 'siteContent/rahasia'), about()));
  });
  it('Super Admin nonaktif tidak boleh menyimpan', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users/SuperOff'), profile('SuperOff', 'super_admin', 'inactive'));
    });
    await assertFails(setDoc(doc(as('SuperOff'), 'siteContent/about'), about()));
  });
});

describe('siteContent/branding & navigation', () => {
  it('Super Admin boleh mengganti logo, favicon, dan label; nilai ya/tidak dicek', async () => {
    const db = as('SuperA');
    await assertSucceeds(setDoc(doc(db, 'siteContent/branding'), { logoImage: 'https://lh3.googleusercontent.com/d/abcdefghij1', favicon: '', showNameWithLogo: 'false', siteTitle: 'Judul', updatedAt: NOW }));
    await assertFails(setDoc(doc(db, 'siteContent/branding'), { showNameWithLogo: 'ya', updatedAt: NOW }));
    await assertFails(setDoc(doc(db, 'siteContent/branding'), { favicon: 'data:image/svg+xml,<svg onload=alert(1)>', updatedAt: NOW }));
    await assertSucceeds(setDoc(doc(db, 'siteContent/navigation'), { navCta: 'Daftar', footerCopyright: '© {year} {name}', updatedAt: NOW }));
    await assertFails(setDoc(doc(as('AdminB'), 'siteContent/navigation'), { navCta: 'Daftar', updatedAt: NOW }));
  });
});



describe('Keuangan', () => {
  const tx = (over: Record<string, unknown> = {}) => ({
    date: '2026-03-09',
    type: 'expense',
    fund: 'event',
    eventName: 'Pesantren Kilat',
    category: 'Konsumsi',
    amount: 125000,
    description: 'Snack peserta',
    net: -125000,
    netUmum: 0,
    netEvent: -125000,
    createdBy: 'KasirD',
    createdAt: NOW,
    updatedBy: 'KasirD',
    updatedAt: NOW,
    ...over,
  });

  it('publik (tamu) boleh membaca transaksi, tidak boleh menulis', async () => {
    const guest = env.unauthenticatedContext().firestore();
    await assertSucceeds(getDocs(collection(guest, 'financeTransactions')));
    await assertFails(setDoc(doc(guest, 'financeTransactions/t1'), tx()));
  });
  it('hanya Bendahara aktif yang boleh mencatat; Super Admin/Administrator/Editor tidak', async () => {
    await assertSucceeds(setDoc(doc(as('KasirD'), 'financeTransactions/t1'), tx()));
    for (const uid of ['SuperA', 'AdminB', 'EditorC', 'KasirOff']) {
      await assertFails(setDoc(doc(as(uid), 'financeTransactions/t2'), tx({ createdBy: uid, updatedBy: uid })));
    }
  });
  it('nilai turunan harus konsisten & jumlah > 0', async () => {
    const db = as('KasirD');
    await assertFails(setDoc(doc(db, 'financeTransactions/a'), tx({ net: 125000 })));
    await assertFails(setDoc(doc(db, 'financeTransactions/b'), tx({ netUmum: -125000, netEvent: 0 })));
    await assertFails(setDoc(doc(db, 'financeTransactions/c'), tx({ amount: 0, net: 0, netEvent: 0 })));
    await assertFails(setDoc(doc(db, 'financeTransactions/d'), tx({ amount: 1.5 })));
    await assertFails(setDoc(doc(db, 'financeTransactions/e'), tx({ eventName: '' })));
    await assertFails(setDoc(doc(db, 'financeTransactions/f'), tx({ date: '09-03-2026' })));
    await assertFails(setDoc(doc(db, 'financeTransactions/g'), tx({ createdBy: 'SuperA' })));
    await assertFails(setDoc(doc(db, 'financeTransactions/h'), tx({ receiptUrl: 'https://x' })));
    const { eventName: _e, ...umum } = tx({ type: 'income', fund: 'umum', net: 125000, netUmum: 125000, netEvent: 0 });
    await assertSucceeds(setDoc(doc(db, 'financeTransactions/i'), umum));
  });
  it('ubah: pembuat & waktu dibuat tidak boleh berubah; hapus hanya Bendahara', async () => {
    const db = as('KasirD');
    await assertSucceeds(setDoc(doc(db, 'financeTransactions/t1'), tx()));
    await assertSucceeds(setDoc(doc(db, 'financeTransactions/t1'), tx({ amount: 150000, net: -150000, netEvent: -150000 })));
    await assertFails(setDoc(doc(db, 'financeTransactions/t1'), tx({ createdAt: '2025-01-01T00:00:00.000Z' })));
    await assertFails(deleteDoc(doc(as('SuperA'), 'financeTransactions/t1')));
    await assertSucceeds(deleteDoc(doc(db, 'financeTransactions/t1')));
  });
  it('nota privat: dibaca Bendahara/Super Admin/Administrator, tidak oleh tamu/editor', async () => {
    const receipt = { url: 'https://lh3.googleusercontent.com/d/abcdef1234', updatedBy: 'KasirD', updatedAt: NOW };
    await assertSucceeds(setDoc(doc(as('KasirD'), 'financeReceipts/t1'), receipt));
    await assertFails(setDoc(doc(as('SuperA'), 'financeReceipts/t1'), { ...receipt, updatedBy: 'SuperA' }));
    await assertSucceeds(getDoc(doc(as('SuperA'), 'financeReceipts/t1')));
    await assertSucceeds(getDoc(doc(as('AdminB'), 'financeReceipts/t1')));
    await assertFails(getDoc(doc(as('EditorC'), 'financeReceipts/t1')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'financeReceipts/t1')));
  });
});
