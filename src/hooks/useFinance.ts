import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildFinanceDoc,
  formatRupiah,
  FINANCE_FUND_LABELS,
  FINANCE_TYPE_LABELS,
  type OpeningBalance,
} from '@/src/config/finance';
import { getFinanceRepository } from '@/src/services/finance/financeRepository';
import { getRepositories } from '@/src/services/repositories';
import type { FinanceTransaction, FinanceTransactionInput, User } from '@/src/types/models';

interface Options {
  year: number;
  /** Pengguna yang login (null di situs publik). */
  currentUser?: User | null;
  /** Muat nota (privat) — hanya untuk bendahara/admin. */
  withReceipts?: boolean;
}

const ZERO: OpeningBalance = { total: 0, umum: 0, event: 0 };

/** Data & aksi keuangan untuk satu tahun. Aksi tulis hanya berhasil untuk peran Bendahara. */
export function useFinance({ year, currentUser = null, withReceipts = false }: Options) {
  const repo = useMemo(() => getFinanceRepository(), []);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [opening, setOpening] = useState<OpeningBalance>(ZERO);
  const [firstYear, setFirstYear] = useState<number | null>(null);
  const [receipts, setReceipts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const [list, open, first, rc] = await Promise.all([
        repo.listYear(year),
        repo.openingBefore(`${year}-01-01`),
        repo.firstYear(),
        withReceipts ? repo.listReceipts().catch(() => ({})) : Promise.resolve({}),
      ]);
      if (id !== reqId.current) return;
      setTransactions(list);
      setOpening(open);
      setFirstYear(first);
      setReceipts(rc);
    } catch {
      if (id !== reqId.current) return;
      setError('Data keuangan belum dapat dimuat. Periksa koneksi lalu muat ulang halaman.');
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [repo, year, withReceipts]);

  useEffect(() => {
    void load();
  }, [load]);

  const audit = useCallback(
    async (action: 'create' | 'update' | 'delete', id: string, summary: string) => {
      if (!currentUser) return;
      try {
        await getRepositories().auditLogs.append({
          actorId: currentUser.id,
          actorName: currentUser.name,
          actorRole: currentUser.role,
          action,
          resource: 'financeTransactions',
          resourceId: id,
          summary: summary.slice(0, 500),
        });
      } catch {
        // Log audit gagal tidak membatalkan pencatatan.
      }
    },
    [currentUser]
  );

  const describe = (d: { type: FinanceTransactionInput['type']; fund: FinanceTransactionInput['fund']; amount: number; date: string; eventName?: string }) =>
    `${FINANCE_TYPE_LABELS[d.type]} ${FINANCE_FUND_LABELS[d.fund]}${d.eventName ? ` (${d.eventName})` : ''} ${formatRupiah(d.amount)} tanggal ${d.date}`;

  const save = useCallback(
    async (input: FinanceTransactionInput, opts: { id?: string; receiptUrl?: string | null } = {}) => {
      if (!currentUser) throw new Error('Silakan masuk sebagai Bendahara.');
      const now = new Date().toISOString();
      const existing = opts.id ? transactions.find((t) => t.id === opts.id) : undefined;
      const doc = buildFinanceDoc(input, currentUser.id, now, existing);
      const saved = opts.id ? await repo.replace(opts.id, doc) : await repo.create(doc);
      if (opts.receiptUrl !== undefined) {
        try {
          if (opts.receiptUrl) await repo.setReceipt(saved.id, opts.receiptUrl, currentUser.id);
          else if (receipts[saved.id]) await repo.removeReceipt(saved.id);
        } catch {
          throw new Error('Transaksi tersimpan, tetapi foto nota gagal disimpan. Coba unggah ulang notanya.');
        }
      }
      await audit(opts.id ? 'update' : 'create', saved.id, `${opts.id ? 'Mengubah' : 'Mencatat'} ${describe(doc)}.`);
      await load();
      return saved;
    },
    [currentUser, transactions, receipts, repo, audit, load]
  );

  const remove = useCallback(
    async (id: string) => {
      const tx = transactions.find((t) => t.id === id);
      await repo.remove(id);
      if (receipts[id]) await repo.removeReceipt(id).catch(() => undefined);
      if (tx) await audit('delete', id, `Menghapus ${describe(tx)}: ${tx.description}`);
      await load();
    },
    [transactions, receipts, repo, audit, load]
  );

  const lastUpdated = useMemo(
    () => transactions.reduce<string | null>((m, t) => (!m || t.updatedAt > m ? t.updatedAt : m), null),
    [transactions]
  );

  return { transactions, opening, firstYear, receipts, loading, error, reload: load, save, remove, lastUpdated };
}
