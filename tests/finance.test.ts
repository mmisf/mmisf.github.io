import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildFinanceDoc,
  categoryTotals,
  deriveNet,
  eventTotals,
  FINANCE_LIMITS,
  financeToCSV,
  formatRupiah,
  matchesFilter,
  monthlyTotals,
  openingFor,
  parseRupiah,
  summarize,
  validateFinanceInput,
  withRunningBalance,
} from '@/src/config/finance';
import type { FinanceTransaction, FinanceTransactionInput } from '@/src/types/models';

const input = (over: Partial<FinanceTransactionInput> = {}): FinanceTransactionInput => ({
  date: '2026-03-09',
  type: 'expense',
  fund: 'umum',
  category: 'Konsumsi',
  amount: 125000,
  description: 'Snack rapat',
  ...over,
});
let seq = 0;
const tx = (over: Partial<FinanceTransactionInput> = {}): FinanceTransaction => ({
  id: `t${++seq}`,
  ...buildFinanceDoc(input(over), 'KasirD', `2026-01-01T00:00:${String(seq).padStart(2, '0')}.000Z`),
});

describe('format & isian rupiah', () => {
  it('format Indonesia', () => {
    expect(formatRupiah(1250000)).toBe('Rp 1.250.000');
    expect(formatRupiah(-5000)).toBe('−Rp 5.000');
  });
  it('isian "Rp 1.250.000" → 1250000; kosong → NaN', () => {
    expect(parseRupiah('Rp 1.250.000')).toBe(1250000);
    expect(parseRupiah('')).toBeNaN();
  });
});

describe('validasi transaksi', () => {
  it('isian lengkap lolos', () => expect(validateFinanceInput(input())).toBeNull());
  it('Kas Event wajib nama kegiatan', () => {
    expect(validateFinanceInput(input({ fund: 'event' }))).toMatch(/nama kegiatan/);
    expect(validateFinanceInput(input({ fund: 'event', eventName: 'Lomba 17an' }))).toBeNull();
  });
  it('jumlah harus bulat > 0 dan tidak melebihi batas', () => {
    expect(validateFinanceInput(input({ amount: 0 }))).toMatch(/lebih dari 0/);
    expect(validateFinanceInput(input({ amount: 10.5 }))).toMatch(/lebih dari 0/);
    expect(validateFinanceInput(input({ amount: FINANCE_LIMITS.maxAmount + 1 }))).toMatch(/terlalu besar/);
  });
  it('tanggal, kategori, keterangan', () => {
    expect(validateFinanceInput(input({ date: '09/03/2026' }))).toMatch(/Tanggal/);
    expect(validateFinanceInput(input({ category: '' }))).toMatch(/kategori/);
    expect(validateFinanceInput(input({ description: 'ab' }))).toMatch(/keterangan/);
  });
});

describe('dokumen tersimpan', () => {
  it('nilai bertanda sesuai jenis & kas (dicek juga oleh firestore.rules)', () => {
    expect(deriveNet('income', 'umum', 100)).toEqual({ net: 100, netUmum: 100, netEvent: 0 });
    expect(deriveNet('expense', 'event', 100)).toEqual({ net: -100, netUmum: 0, netEvent: -100 });
  });
  it('Kas Umum tidak menyimpan nama kegiatan; ubah data mempertahankan pembuat', () => {
    const d = buildFinanceDoc(input({ eventName: 'x' }), 'KasirD', 'now');
    expect('eventName' in d).toBe(false);
    const edited = buildFinanceDoc(input(), 'KasirE', 'later', { createdBy: 'KasirD', createdAt: 'now' });
    expect(edited).toMatchObject({ createdBy: 'KasirD', createdAt: 'now', updatedBy: 'KasirE', updatedAt: 'later' });
  });
});

describe('ringkasan laporan', () => {
  const list = [
    tx({ type: 'income', amount: 1_000_000, date: '2026-01-05', category: 'Donasi' }),
    tx({ type: 'expense', amount: 200_000, date: '2026-01-20', category: 'Konsumsi' }),
    tx({ type: 'income', fund: 'event', eventName: 'Pesantren Kilat', amount: 2_000_000, date: '2026-03-02', category: 'Sponsor' }),
    tx({ type: 'expense', fund: 'event', eventName: 'Pesantren Kilat', amount: 1_250_000, date: '2026-03-09', category: 'Konsumsi' }),
    tx({ type: 'expense', amount: 300_000, date: '2026-03-15', category: 'Perlengkapan' }),
  ];
  const opening = { total: 500_000, umum: 500_000, event: 0 };

  it('saldo awal + pemasukan − pengeluaran = saldo akhir', () => {
    const s = summarize(list, opening.total);
    expect(s).toMatchObject({ opening: 500_000, income: 3_000_000, expense: 1_750_000, closing: 1_750_000, count: 5 });
  });
  it('saldo awal bulan Maret Kas Umum = saldo awal tahun + transaksi Kas Umum Jan–Feb', () => {
    expect(openingFor(list, opening, { fund: 'umum', month: 3 })).toBe(500_000 + 1_000_000 - 200_000);
    expect(openingFor(list, opening, { fund: 'all', month: null })).toBe(500_000);
    expect(openingFor(list, opening, { fund: 'event', eventName: 'Pesantren Kilat', month: null })).toBe(0);
  });
  it('filter kas, kegiatan, bulan', () => {
    expect(list.filter((t) => matchesFilter(t, { fund: 'event', month: null }))).toHaveLength(2);
    expect(list.filter((t) => matchesFilter(t, { fund: 'all', month: 1 }))).toHaveLength(2);
    expect(list.filter((t) => matchesFilter(t, { fund: 'event', eventName: 'Lain', month: null }))).toHaveLength(0);
  });
  it('per bulan, per kategori, per kegiatan', () => {
    const m = monthlyTotals(list);
    expect(m[0]).toEqual({ income: 1_000_000, expense: 200_000, net: 800_000 });
    expect(m[2].expense).toBe(1_550_000);
    const cats = categoryTotals(list, 'expense');
    expect(cats[0]).toMatchObject({ category: 'Konsumsi', amount: 1_450_000 });
    expect(cats.reduce((a, c) => a + c.share, 0)).toBeCloseTo(1);
    expect(eventTotals(list)).toEqual([
      expect.objectContaining({ eventName: 'Pesantren Kilat', income: 2_000_000, expense: 1_250_000, net: 750_000 }),
    ]);
  });
  it('saldo berjalan & CSV (pemisah titik koma, BOM, kutip bila perlu)', () => {
    const rows = withRunningBalance(list, opening.total);
    expect(rows.at(-1)!.balance).toBe(1_750_000);
    const csv = financeToCSV(rows, { title: 'Laporan', period: 'Tahun 2026', opening: 500_000, summary: summarize(list, 500_000) });
    expect(csv.startsWith('\ufeffLaporan')).toBe(true);
    expect(csv).toContain('Tanggal;Kas;Kegiatan;Kategori;Keterangan;Pemasukan;Pengeluaran;Saldo');
    expect(csv).toContain('2026-03-02;Kas Event;Pesantren Kilat;Sponsor;Snack rapat;2000000;;3300000');
    const tricky = withRunningBalance([tx({ description: 'Sewa; "tenda"' })], 0);
    expect(financeToCSV(tricky, { title: 't', period: 'p', opening: 0, summary: summarize([], 0) })).toContain('"Sewa; ""tenda"""');
  });
});

describe('aturan & peran', () => {
  const rules = readFileSync('firestore.rules', 'utf8');
  it('transaksi publik-baca, tulis hanya bendahara, nota privat', () => {
    expect(rules).toMatch(/match \/financeTransactions\/\{txId\} \{\s*allow get, list: if true;/);
    expect(rules).toContain("return userRole() == 'bendahara';");
    expect(rules).toMatch(/match \/financeReceipts\/\{txId\} \{\s*allow get, list: if isTreasurer\(\) \|\| isAdmin\(\);/);
    expect(rules).toContain('data.amount <= 100000000000');
  });
  it('bendahara terdaftar sebagai peran valid & staf (boleh menulis log audit)', () => {
    const roleBlocks = rules.match(/'organization_manager',\s*'bendahara'/g) ?? [];
    expect(roleBlocks.length).toBe(2);
  });
  it('Apps Script: bendahara dikenal & folder finance terdaftar', () => {
    const gs = readFileSync('apps-script/Code.gs', 'utf8');
    expect(gs).toContain("'homepage', 'finance']");
    expect(gs).toContain("'organization_manager', 'bendahara']");
  });
});
