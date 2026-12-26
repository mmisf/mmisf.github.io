import { collection, getAggregateFromServer, orderBy, query, sum, where } from 'firebase/firestore';
import { deriveNet, type OpeningBalance } from '@/src/config/finance';
import { getFirebaseServices } from '@/src/services/firebase/app';
import { activeDataSource, FIRESTORE_COLLECTIONS } from '@/src/services/firebase/config';
import {
  createCollectionDoc,
  deleteDocumentById,
  handleFirestoreError,
  listCollectionDocs,
  OperationType,
  setDocumentById,
} from '@/src/services/firebase/firestoreService';
import type { FinanceTransaction } from '@/src/types/models';

export interface FinanceRepository {
  /** Semua transaksi pada satu tahun, urut tanggal. */
  listYear(year: number): Promise<FinanceTransaction[]>;
  /** Saldo (umum, event, total) dari seluruh transaksi sebelum tanggal ini. */
  openingBefore(date: string): Promise<OpeningBalance>;
  /** Tahun transaksi paling awal (null bila belum ada transaksi). */
  firstYear(): Promise<number | null>;
  create(doc: Omit<FinanceTransaction, 'id'>): Promise<FinanceTransaction>;
  replace(id: string, doc: Omit<FinanceTransaction, 'id'>): Promise<FinanceTransaction>;
  remove(id: string): Promise<void>;
  /** Nota (privat): id transaksi → URL foto. */
  listReceipts(): Promise<Record<string, string>>;
  setReceipt(id: string, url: string, actorUid: string): Promise<void>;
  removeReceipt(id: string): Promise<void>;
}

const TX = FIRESTORE_COLLECTIONS.financeTransactions;
const RC = FIRESTORE_COLLECTIONS.financeReceipts;
const MAX_PER_YEAR = 5000;

function createFirebaseFinanceRepository(): FinanceRepository {
  return {
    listYear: (year) =>
      listCollectionDocs<FinanceTransaction>(
        TX,
        [where('date', '>=', `${year}-01-01`), where('date', '<=', `${year}-12-31`), orderBy('date', 'asc')],
        MAX_PER_YEAR
      ),
    openingBefore: async (date) => {
      const { db } = getFirebaseServices();
      try {
        // Agregasi di server: 1 baca per 1.000 transaksi, bukan 1 baca per transaksi.
        const snap = await getAggregateFromServer(query(collection(db, TX), where('date', '<', date)), {
          total: sum('net'),
          umum: sum('netUmum'),
          event: sum('netEvent'),
        });
        const d = snap.data();
        return { total: d.total ?? 0, umum: d.umum ?? 0, event: d.event ?? 0 };
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, TX);
      }
    },
    firstYear: async () => {
      const first = await listCollectionDocs<FinanceTransaction>(TX, [orderBy('date', 'asc')], 1);
      return first[0] ? Number(first[0].date.slice(0, 4)) : null;
    },
    create: (doc) => createCollectionDoc<FinanceTransaction>(TX, doc),
    // Ditulis utuh (bukan merge) agar kolom lama, mis. nama kegiatan, ikut terhapus.
    replace: (id, doc) => setDocumentById<FinanceTransaction>(TX, id, doc, false),
    remove: async (id) => {
      await deleteDocumentById(TX, id);
    },
    listReceipts: async () => {
      const docs = await listCollectionDocs<{ id: string; url: string }>(RC, [], MAX_PER_YEAR);
      return Object.fromEntries(docs.map((d) => [d.id, d.url]));
    },
    setReceipt: async (id, url, actorUid) => {
      await setDocumentById<{ id: string; url: string; updatedBy: string; updatedAt: string }>(
        RC,
        id,
        { url, updatedBy: actorUid, updatedAt: new Date().toISOString() },
        false
      );
    },
    removeReceipt: (id) => deleteDocumentById(RC, id),
  };
}

function seedTransactions(): FinanceTransaction[] {
  const y = new Date().getFullYear();
  const rows: [string, 'income' | 'expense', 'umum' | 'event', string, number, string, string?][] = [
    [`${y - 1}-11-10`, 'income', 'umum', 'Infaq & Sedekah', 1_500_000, '[Contoh] Saldo kotak infaq akhir tahun'],
    [`${y}-01-05`, 'income', 'umum', 'Iuran Anggota', 450_000, '[Contoh] Iuran anggota bulan Januari'],
    [`${y}-01-20`, 'expense', 'umum', 'Perlengkapan', 275_000, '[Contoh] Pembelian sound portable'],
    [`${y}-02-14`, 'income', 'umum', 'Donasi', 1_000_000, '[Contoh] Donasi Hamba Allah'],
    [`${y}-03-02`, 'income', 'event', 'Sponsor', 2_000_000, '[Contoh] Sponsor toko bangunan', 'Pesantren Kilat Ramadhan'],
    [`${y}-03-09`, 'expense', 'event', 'Konsumsi', 1_250_000, '[Contoh] Snack & takjil peserta', 'Pesantren Kilat Ramadhan'],
    [`${y}-03-10`, 'expense', 'event', 'Narasumber', 500_000, '[Contoh] Bisyarah pemateri', 'Pesantren Kilat Ramadhan'],
    [`${y}-04-02`, 'expense', 'umum', 'Cetak & Publikasi', 150_000, '[Contoh] Cetak spanduk kajian rutin'],
    [`${y}-08-01`, 'income', 'event', 'Iuran Anggota', 800_000, '[Contoh] Iuran panitia', 'Lomba 17 Agustus'],
    [`${y}-08-17`, 'expense', 'event', 'Perlengkapan', 650_000, '[Contoh] Hadiah lomba anak', 'Lomba 17 Agustus'],
  ];
  return rows.map(([date, type, fund, category, amount, description, eventName], i) => ({
    id: `fin-${i + 1}`,
    date,
    type,
    fund,
    ...(eventName ? { eventName } : {}),
    category,
    amount,
    description,
    ...deriveNet(type, fund, amount),
    createdBy: 'preview',
    createdAt: `${date}T08:00:00.000Z`,
    updatedBy: 'preview',
    updatedAt: `${date}T08:00:00.000Z`,
  }));
}

function createMockFinanceRepository(): FinanceRepository {
  let txs = seedTransactions();
  let receipts: Record<string, string> = {};
  let n = txs.length;
  const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 60));
  return {
    listYear: (year) =>
      delay(txs.filter((t) => t.date.startsWith(`${year}-`)).sort((a, b) => a.date.localeCompare(b.date))),
    openingBefore: (date) => {
      const before = txs.filter((t) => t.date < date);
      return delay({
        total: before.reduce((s, t) => s + t.net, 0),
        umum: before.reduce((s, t) => s + t.netUmum, 0),
        event: before.reduce((s, t) => s + t.netEvent, 0),
      });
    },
    firstYear: () => delay(txs.length ? Math.min(...txs.map((t) => Number(t.date.slice(0, 4)))) : null),
    create: (doc) => {
      const item = { ...doc, id: `fin-${++n}` };
      txs = [...txs, item];
      return delay(item);
    },
    replace: (id, doc) => {
      const item = { ...doc, id };
      txs = txs.map((t) => (t.id === id ? item : t));
      return delay(item);
    },
    remove: (id) => {
      txs = txs.filter((t) => t.id !== id);
      return delay(undefined);
    },
    listReceipts: () => delay({ ...receipts }),
    setReceipt: (id, url) => {
      receipts = { ...receipts, [id]: url };
      return delay(undefined);
    },
    removeReceipt: (id) => {
      const { [id]: _drop, ...rest } = receipts;
      receipts = rest;
      return delay(undefined);
    },
  };
}

let cached: FinanceRepository | null = null;

export function getFinanceRepository(): FinanceRepository {
  if (!cached) {
    cached = activeDataSource === 'firebase' ? createFirebaseFinanceRepository() : createMockFinanceRepository();
  }
  return cached;
}
