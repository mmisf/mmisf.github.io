import type {
  FinanceFund,
  FinanceTransaction,
  FinanceTransactionInput,
  FinanceType,
} from '@/src/types/models';

/** Batas & daftar ini harus sama dengan isValidFinanceTx() di firestore.rules. */
export const FINANCE_LIMITS = {
  maxAmount: 100_000_000_000,
  descriptionMin: 3,
  descriptionMax: 300,
  categoryMin: 2,
  categoryMax: 60,
  eventNameMin: 2,
  eventNameMax: 120,
} as const;

export const FINANCE_FUND_LABELS: Record<FinanceFund, string> = {
  umum: 'Kas Umum',
  event: 'Kas Event',
};

export const FINANCE_TYPE_LABELS: Record<FinanceType, string> = {
  income: 'Pemasukan',
  expense: 'Pengeluaran',
};

/** Usulan kategori (bendahara tetap boleh mengetik kategori lain). */
export const FINANCE_CATEGORIES: Record<FinanceType, string[]> = {
  income: ['Infaq & Sedekah', 'Donasi', 'Iuran Anggota', 'Sponsor', 'Penjualan', 'Lainnya'],
  expense: [
    'Konsumsi',
    'Perlengkapan',
    'Transportasi',
    'Sewa Tempat & Alat',
    'Cetak & Publikasi',
    'Santunan & Sosial',
    'Narasumber',
    'Lainnya',
  ],
};

export const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
export const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const DATE_RE = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

const rupiahFmt = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const numberFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

/** "Rp 1.250.000"; nilai negatif "−Rp 1.250.000". */
export function formatRupiah(value: number): string {
  const abs = rupiahFmt.format(Math.abs(Math.round(value))).replace(/\u00a0/g, ' ');
  return value < 0 ? `−${abs}` : abs;
}

/** "1.250.000" tanpa simbol mata uang (untuk isian & tabel padat). */
export function formatNumberID(value: number): string {
  return numberFmt.format(Math.round(value));
}

/** "Rp 1.250.000" atau "1.250.000" → 1250000. Bukan angka → NaN. */
export function parseRupiah(raw: string): number {
  const digits = (raw ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : NaN;
}

/** "2026-12-26" → "26 Desember 2026". */
export function formatFinanceDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return date;
  return `${d} ${MONTH_NAMES_ID[m - 1]} ${y}`;
}

export function todayISO(now = new Date()): string {
  const off = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - off).toISOString().slice(0, 10);
}

/** Pesan kesalahan berbahasa Indonesia, atau null bila valid. */
export function validateFinanceInput(input: FinanceTransactionInput): string | null {
  if (!DATE_RE.test(input.date)) return 'Tanggal transaksi tidak valid.';
  if (input.type !== 'income' && input.type !== 'expense') return 'Pilih jenis transaksi.';
  if (input.fund !== 'umum' && input.fund !== 'event') return 'Pilih kas tujuan.';
  if (input.fund === 'event') {
    const n = (input.eventName ?? '').trim().length;
    if (n < FINANCE_LIMITS.eventNameMin) return 'Isi nama kegiatan untuk Kas Event.';
    if (n > FINANCE_LIMITS.eventNameMax) return `Nama kegiatan maksimal ${FINANCE_LIMITS.eventNameMax} karakter.`;
  }
  const cat = input.category.trim().length;
  if (cat < FINANCE_LIMITS.categoryMin) return 'Isi kategori transaksi.';
  if (cat > FINANCE_LIMITS.categoryMax) return `Kategori maksimal ${FINANCE_LIMITS.categoryMax} karakter.`;
  if (!Number.isInteger(input.amount) || input.amount <= 0) return 'Jumlah harus angka rupiah lebih dari 0.';
  if (input.amount > FINANCE_LIMITS.maxAmount) return 'Jumlah terlalu besar.';
  const desc = input.description.trim().length;
  if (desc < FINANCE_LIMITS.descriptionMin) return 'Isi keterangan transaksi (minimal 3 karakter).';
  if (desc > FINANCE_LIMITS.descriptionMax) return `Keterangan maksimal ${FINANCE_LIMITS.descriptionMax} karakter.`;
  return null;
}

/** Kolom turunan yang disimpan bersama transaksi (diperiksa firestore.rules). */
export function deriveNet(type: FinanceType, fund: FinanceFund, amount: number) {
  const net = type === 'income' ? amount : 0 - amount;
  return { net, netUmum: fund === 'umum' ? net : 0, netEvent: fund === 'event' ? net : 0 };
}

/** Isian formulir → dokumen siap simpan (tanpa id). */
export function buildFinanceDoc(
  input: FinanceTransactionInput,
  actorUid: string,
  now: string,
  existing?: Pick<FinanceTransaction, 'createdBy' | 'createdAt'>
): Omit<FinanceTransaction, 'id'> {
  const fund = input.fund;
  const base: Omit<FinanceTransaction, 'id'> = {
    date: input.date,
    type: input.type,
    fund,
    category: input.category.trim(),
    amount: input.amount,
    description: input.description.trim(),
    ...deriveNet(input.type, fund, input.amount),
    createdBy: existing?.createdBy ?? actorUid,
    createdAt: existing?.createdAt ?? now,
    updatedBy: actorUid,
    updatedAt: now,
  };
  if (fund === 'event') {
    base.eventName = (input.eventName ?? '').trim();
    if (input.eventId) base.eventId = input.eventId;
  }
  return base;
}

export interface FundTotals {
  income: number;
  expense: number;
  net: number;
}

const emptyTotals = (): FundTotals => ({ income: 0, expense: 0, net: 0 });

function add(t: FundTotals, tx: Pick<FinanceTransaction, 'type' | 'amount'>) {
  if (tx.type === 'income') t.income += tx.amount;
  else t.expense += tx.amount;
  t.net = t.income - t.expense;
}

/** Urut tanggal naik, lalu waktu dibuat (stabil). */
export function sortFinance<T extends Pick<FinanceTransaction, 'date' | 'createdAt'>>(list: T[]): T[] {
  return [...list].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}

export interface FinanceFilter {
  fund: 'all' | FinanceFund;
  /** Nama kegiatan (hanya untuk Kas Event); kosong = semua kegiatan. */
  eventName?: string;
  /** 1–12; null = setahun penuh. */
  month: number | null;
}

export function matchesFilter(tx: FinanceTransaction, f: FinanceFilter): boolean {
  if (f.fund !== 'all' && tx.fund !== f.fund) return false;
  if (f.fund === 'event' && f.eventName && tx.eventName !== f.eventName) return false;
  if (f.month != null && Number(tx.date.slice(5, 7)) !== f.month) return false;
  return true;
}

export interface OpeningBalance {
  total: number;
  umum: number;
  event: number;
}

/** Saldo awal untuk filter: dari saldo awal tahun + transaksi tahun ini sebelum bulan terpilih. */
export function openingFor(yearTx: FinanceTransaction[], yearOpening: OpeningBalance, f: FinanceFilter): number {
  // Saldo per kegiatan tidak dibawa antar-tahun: kegiatan dihitung dalam tahunnya.
  if (f.fund === 'event' && f.eventName) {
    if (f.month == null) return 0;
    return yearTx
      .filter((t) => t.fund === 'event' && t.eventName === f.eventName && Number(t.date.slice(5, 7)) < f.month!)
      .reduce((s, t) => s + t.net, 0);
  }
  let opening = f.fund === 'all' ? yearOpening.total : f.fund === 'umum' ? yearOpening.umum : yearOpening.event;
  if (f.month != null) {
    for (const t of yearTx) {
      if (Number(t.date.slice(5, 7)) >= f.month) continue;
      if (f.fund !== 'all' && t.fund !== f.fund) continue;
      opening += t.net;
    }
  }
  return opening;
}

export interface FinanceSummary {
  opening: number;
  income: number;
  expense: number;
  closing: number;
  count: number;
}

export function summarize(list: FinanceTransaction[], opening: number): FinanceSummary {
  const t = emptyTotals();
  for (const tx of list) add(t, tx);
  return { opening, income: t.income, expense: t.expense, closing: opening + t.net, count: list.length };
}

/** Pemasukan & pengeluaran per bulan (indeks 0 = Januari). */
export function monthlyTotals(list: FinanceTransaction[]): FundTotals[] {
  const out = Array.from({ length: 12 }, emptyTotals);
  for (const tx of list) {
    const m = Number(tx.date.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) add(out[m], tx);
  }
  return out;
}

export interface CategoryTotal {
  category: string;
  amount: number;
  share: number;
}

export function categoryTotals(list: FinanceTransaction[], type: FinanceType): CategoryTotal[] {
  const map = new Map<string, number>();
  for (const tx of list) if (tx.type === type) map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
  const total = [...map.values()].reduce((a, b) => a + b, 0);
  return [...map.entries()]
    .map(([category, amount]) => ({ category, amount, share: total ? amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

export interface EventTotal extends FundTotals {
  eventName: string;
  firstDate: string;
}

export function eventTotals(list: FinanceTransaction[]): EventTotal[] {
  const map = new Map<string, EventTotal>();
  for (const tx of list) {
    if (tx.fund !== 'event' || !tx.eventName) continue;
    const cur = map.get(tx.eventName) ?? { eventName: tx.eventName, firstDate: tx.date, ...emptyTotals() };
    if (tx.date < cur.firstDate) cur.firstDate = tx.date;
    add(cur, tx);
    map.set(tx.eventName, cur);
  }
  return [...map.values()].sort((a, b) => b.firstDate.localeCompare(a.firstDate));
}

/** Transaksi berurutan + saldo berjalan. */
export function withRunningBalance(list: FinanceTransaction[], opening: number) {
  let bal = opening;
  return sortFinance(list).map((tx) => {
    bal += tx.net;
    return { tx, balance: bal };
  });
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * CSV laporan (pemisah titik koma, cocok untuk Excel berbahasa Indonesia),
 * diawali BOM agar huruf terbaca benar.
 */
export function financeToCSV(
  rows: { tx: FinanceTransaction; balance: number }[],
  meta: { title: string; period: string; opening: number; summary: FinanceSummary }
): string {
  const lines: (string | number)[][] = [
    [meta.title],
    ['Periode', meta.period],
    ['Saldo awal', meta.opening],
    [],
    ['Tanggal', 'Kas', 'Kegiatan', 'Kategori', 'Keterangan', 'Pemasukan', 'Pengeluaran', 'Saldo'],
    ...rows.map(({ tx, balance }) => [
      tx.date,
      FINANCE_FUND_LABELS[tx.fund],
      tx.eventName ?? '',
      tx.category,
      tx.description,
      tx.type === 'income' ? tx.amount : '',
      tx.type === 'expense' ? tx.amount : '',
      balance,
    ]),
    [],
    ['Total pemasukan', '', '', '', '', meta.summary.income],
    ['Total pengeluaran', '', '', '', '', '', meta.summary.expense],
    ['Saldo akhir', '', '', '', '', '', '', meta.summary.closing],
  ];
  return '\ufeff' + lines.map((r) => r.map(csvCell).join(';')).join('\r\n');
}

/** ISO → "26 Desember 2026, 14.05". */
export function formatDateTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTH_NAMES_ID[d.getMonth()]} ${d.getFullYear()}, ${hh}.${mm}`;
}
