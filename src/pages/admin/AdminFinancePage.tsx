import { useMemo, useState } from 'react';
import {
  IconExternalLink,
  IconEye,
  IconInfoCircleFilled,
  IconPencil,
  IconPlus,
  IconReceipt,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import { ImageUploadField } from '@/src/components/admin/ImageUploadField';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { PublicLink } from '@/src/components/common/PublicLink';
import { ErrorState, LoadingState } from '@/src/components/common/StateViews';
import {
  eventTotals,
  FINANCE_CATEGORIES,
  FINANCE_FUND_LABELS,
  FINANCE_LIMITS,
  formatFinanceDate,
  formatNumberID,
  formatRupiah,
  matchesFilter,
  MONTH_NAMES_ID,
  openingFor,
  parseRupiah,
  summarize,
  todayISO,
  validateFinanceInput,
  withRunningBalance,
  type FinanceFilter,
} from '@/src/config/finance';
import { useDataStore } from '@/src/hooks/useDataStore';
import { useFinance } from '@/src/hooks/useFinance';
import { STORAGE_PATHS } from '@/src/services/firebase/config';
import type { FinanceFund, FinanceTransaction, FinanceType } from '@/src/types/models';

interface Draft {
  id?: string;
  date: string;
  type: FinanceType;
  fund: FinanceFund;
  eventName: string;
  category: string;
  amountText: string;
  description: string;
  receiptUrl: string;
}

const emptyDraft = (): Draft => ({
  date: todayISO(),
  type: 'income',
  fund: 'umum',
  eventName: '',
  category: '',
  amountText: '',
  description: '',
  receiptUrl: '',
});

const inputCls =
  'w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38] text-[#292D29]';
const selectCls = 'h-10 pl-3 pr-8 text-sm bg-white border border-[#E0D8C8] rounded-lg focus:border-[#174D38] cursor-pointer';

export function AdminFinancePage() {
  const { currentUser, dataSource, notify, events } = useDataStore();
  const isTreasurer = currentUser?.role === 'bendahara';
  const isFirebaseMode = dataSource === 'firebase';
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [filter, setFilter] = useState<FinanceFilter>({ fund: 'all', month: null });
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<FinanceTransaction | null>(null);

  const { transactions, opening, firstYear, receipts, loading, error, reload, save, remove } = useFinance({
    year,
    currentUser,
    withReceipts: true,
  });

  const years = useMemo(() => {
    const from = Math.min(firstYear ?? thisYear, year, thisYear);
    return Array.from({ length: thisYear - from + 2 }, (_, i) => thisYear + 1 - i);
  }, [firstYear, thisYear, year]);

  const eventNames = useMemo(() => {
    const set = new Set<string>(eventTotals(transactions).map((e) => e.eventName));
    for (const ev of events) set.add(ev.title);
    return [...set];
  }, [transactions, events]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter(
      (t) =>
        matchesFilter(t, filter) &&
        (!q || `${t.description} ${t.category} ${t.eventName ?? ''}`.toLowerCase().includes(q))
    );
  }, [transactions, filter, search]);
  const start = useMemo(() => openingFor(transactions, opening, filter), [transactions, opening, filter]);
  const summary = useMemo(() => summarize(filtered, start), [filtered, start]);
  const rows = useMemo(() => withRunningBalance(filtered, start).reverse(), [filtered, start]);

  const openNew = () => {
    setFormError(null);
    setDraft(emptyDraft());
  };
  const openEdit = (tx: FinanceTransaction) => {
    setFormError(null);
    setDraft({
      id: tx.id,
      date: tx.date,
      type: tx.type,
      fund: tx.fund,
      eventName: tx.eventName ?? '',
      category: tx.category,
      amountText: formatNumberID(tx.amount),
      description: tx.description,
      receiptUrl: receipts[tx.id] ?? '',
    });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const amount = parseRupiah(draft.amountText);
    const match = events.find((ev) => ev.title === draft.eventName.trim());
    const input = {
      date: draft.date,
      type: draft.type,
      fund: draft.fund,
      eventName: draft.fund === 'event' ? draft.eventName.trim() : undefined,
      eventId: draft.fund === 'event' && match ? match.id : undefined,
      category: draft.category.trim(),
      amount,
      description: draft.description.trim(),
    };
    const err = validateFinanceInput(input);
    if (err) {
      setFormError(err);
      return;
    }
    try {
      setSaving(true);
      setFormError(null);
      const receiptUrl = draft.receiptUrl.trim();
      const hadReceipt = draft.id ? Boolean(receipts[draft.id]) : false;
      await save(input, {
        id: draft.id,
        // undefined = nota tidak diubah.
        receiptUrl: receiptUrl ? receiptUrl : hadReceipt ? null : undefined,
      });
      notify(draft.id ? 'Transaksi berhasil diperbarui.' : 'Transaksi berhasil dicatat.');
      if (Number(input.date.slice(0, 4)) !== year) setYear(Number(input.date.slice(0, 4)));
      setDraft(null);
    } catch (err2) {
      setFormError(err2 instanceof Error ? err2.message : 'Gagal menyimpan transaksi. Coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const tx = toDelete;
    setToDelete(null);
    try {
      await remove(tx.id);
      notify('Transaksi dihapus.');
    } catch {
      notify('Gagal menghapus transaksi.', 'error');
    }
  }

  const categories = draft ? FINANCE_CATEGORIES[draft.type] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#103629]">Keuangan</h1>
          <p className="text-sm text-[#565B56] mt-0.5">Kas Umum & Kas Event. Laporan otomatis tampil di halaman publik.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PublicLink
            to="/keuangan"
            newTab
            className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-semibold text-[#174D38] bg-white border border-[#BFDCCB] hover:bg-[#EEF6F1] rounded-lg"
          >
            <IconExternalLink size={16} />
            Lihat laporan publik
          </PublicLink>
          {isTreasurer && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg cursor-pointer"
            >
              <IconPlus size={17} />
              Catat transaksi
            </button>
          )}
        </div>
      </div>

      {!isTreasurer && (
        <div className="flex gap-2.5 p-3.5 rounded-xl bg-[#FBF6EA] border border-[#E8D9B5] text-sm text-[#5C4A1F]">
          <IconEye size={18} className="shrink-0 mt-0.5" />
          <p>
            Mode baca. Hanya pengguna berperan <strong>Bendahara</strong> yang dapat mencatat, mengubah, dan menghapus
            transaksi. Atur peran di menu Pengguna & Peran.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3 p-4 rounded-xl bg-white border border-[#E0D8C8]">
        <label className="flex flex-col gap-1 text-xs font-medium text-[#565B56]">
          Kas
          <select
            value={filter.fund}
            onChange={(e) => setFilter((f) => ({ ...f, fund: e.target.value as FinanceFilter['fund'], eventName: undefined }))}
            className={selectCls}
          >
            <option value="all">Semua kas</option>
            <option value="umum">Kas Umum</option>
            <option value="event">Kas Event</option>
          </select>
        </label>
        {filter.fund === 'event' && (
          <label className="flex flex-col gap-1 text-xs font-medium text-[#565B56]">
            Kegiatan
            <select
              value={filter.eventName ?? ''}
              onChange={(e) => setFilter((f) => ({ ...f, eventName: e.target.value || undefined }))}
              className={selectCls}
            >
              <option value="">Semua kegiatan</option>
              {eventTotals(transactions).map((ev) => (
                <option key={ev.eventName}>{ev.eventName}</option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1 text-xs font-medium text-[#565B56]">
          Bulan
          <select
            value={filter.month ?? ''}
            onChange={(e) => setFilter((f) => ({ ...f, month: e.target.value ? Number(e.target.value) : null }))}
            className={selectCls}
          >
            <option value="">Setahun</option>
            {MONTH_NAMES_ID.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-[#565B56]">
          Tahun
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={selectCls}>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-[#565B56] flex-1 min-w-[180px]">
          Cari
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Keterangan, kategori, kegiatan…"
            className="h-10 px-3 text-sm bg-white border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['Saldo awal', summary.opening],
          ['Pemasukan', summary.income],
          ['Pengeluaran', summary.expense],
          ['Saldo akhir', summary.closing],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-xl bg-white border border-[#E0D8C8] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#8A8F8A]">{label}</p>
            <p className="mt-1.5 text-lg font-extrabold text-[#103629] tabular-nums">{formatRupiah(value as number)}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Memuat transaksi..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : (
        <div className="rounded-xl bg-white border border-[#E0D8C8] overflow-hidden">
          {rows.length === 0 ? (
            <p className="p-6 text-sm text-[#8A8F8A] text-center">
              Belum ada transaksi pada filter ini.{isTreasurer ? ' Klik "Catat transaksi" untuk mulai.' : ''}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[760px]">
                <thead className="bg-[#FAF8F3] text-xs uppercase tracking-[0.08em] text-[#8A8F8A]">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2.5">Tanggal</th>
                    <th className="text-left font-semibold px-3 py-2.5">Keterangan</th>
                    <th className="text-right font-semibold px-3 py-2.5">Masuk</th>
                    <th className="text-right font-semibold px-3 py-2.5">Keluar</th>
                    <th className="text-right font-semibold px-3 py-2.5">Saldo</th>
                    <th className="text-right font-semibold px-4 py-2.5">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE1]">
                  {rows.map(({ tx, balance }) => (
                    <tr key={tx.id} className="align-top hover:bg-[#FDFCF9]">
                      <td className="px-4 py-3 whitespace-nowrap text-[#565B56]">{formatFinanceDate(tx.date)}</td>
                      <td className="px-3 py-3">
                        <p className="text-[#292D29]">{tx.description}</p>
                        <p className="text-xs text-[#8A8F8A] mt-0.5">
                          {tx.category} · {FINANCE_FUND_LABELS[tx.fund]}
                          {tx.eventName ? ` · ${tx.eventName}` : ''}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-[#174D38] whitespace-nowrap">
                        {tx.type === 'income' ? formatRupiah(tx.amount) : ''}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-[#987838] whitespace-nowrap">
                        {tx.type === 'expense' ? formatRupiah(tx.amount) : ''}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums whitespace-nowrap">{formatRupiah(balance)}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1">
                          {receipts[tx.id] && (
                            <a
                              href={receipts[tx.id]}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Lihat nota"
                              aria-label="Lihat nota"
                              className="p-1.5 rounded-md text-[#174D38] hover:bg-[#EEF6F1]"
                            >
                              <IconReceipt size={17} />
                            </a>
                          )}
                          {isTreasurer && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(tx)}
                                aria-label="Ubah transaksi"
                                className="p-1.5 rounded-md text-[#174D38] hover:bg-[#EEF6F1] cursor-pointer"
                              >
                                <IconPencil size={17} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setToDelete(tx)}
                                aria-label="Hapus transaksi"
                                className="p-1.5 rounded-md text-[#9E2A2B] hover:bg-[#FBEDED] cursor-pointer"
                              >
                                <IconTrash size={17} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {draft && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#103629]/55 p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={draft.id ? 'Ubah transaksi' : 'Catat transaksi'}
        >
          <form
            onSubmit={submit}
            className="w-full sm:max-w-xl max-h-[94vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-xl"
          >
            <div className="sticky top-0 bg-white flex items-center justify-between px-5 py-4 border-b border-[#E0D8C8]">
              <h2 className="text-base font-bold text-[#103629]">{draft.id ? 'Ubah transaksi' : 'Catat transaksi'}</h2>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label="Tutup"
                className="p-1.5 rounded-md text-[#565B56] hover:bg-[#F5F1E8] cursor-pointer"
              >
                <IconX size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Jenis transaksi">
                {(['income', 'expense'] as FinanceType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={draft.type === t}
                    onClick={() => setDraft({ ...draft, type: t, category: '' })}
                    className={`h-11 rounded-lg text-sm font-semibold border cursor-pointer ${
                      draft.type === t
                        ? t === 'income'
                          ? 'bg-[#174D38] text-white border-[#174D38]'
                          : 'bg-[#D5B778] text-[#103629] border-[#D5B778]'
                        : 'bg-white text-[#292D29] border-[#E0D8C8] hover:bg-[#FAF8F3]'
                    }`}
                  >
                    {t === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-[#292D29] mb-1.5">Kas</span>
                  <select
                    value={draft.fund}
                    onChange={(e) => setDraft({ ...draft, fund: e.target.value as FinanceFund })}
                    className={inputCls}
                  >
                    <option value="umum">Kas Umum</option>
                    <option value="event">Kas Event</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-[#292D29] mb-1.5">Tanggal</span>
                  <input
                    type="date"
                    required
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className={inputCls}
                  />
                </label>
              </div>

              {draft.fund === 'event' && (
                <label className="block">
                  <span className="block text-xs font-medium text-[#292D29] mb-1.5">Nama kegiatan</span>
                  <input
                    list="fin-events"
                    value={draft.eventName}
                    maxLength={FINANCE_LIMITS.eventNameMax}
                    onChange={(e) => setDraft({ ...draft, eventName: e.target.value })}
                    placeholder="Pilih dari daftar Kegiatan atau ketik nama baru"
                    className={inputCls}
                  />
                  <datalist id="fin-events">
                    {eventNames.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                  <span className="block mt-1 text-[11px] text-[#565B56]">
                    Tulis nama yang sama persis untuk transaksi kegiatan yang sama agar rekapnya tergabung.
                  </span>
                </label>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-[#292D29] mb-1.5">Kategori</span>
                  <input
                    list="fin-categories"
                    value={draft.category}
                    maxLength={FINANCE_LIMITS.categoryMax}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    placeholder={categories[0]}
                    className={inputCls}
                  />
                  <datalist id="fin-categories">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-[#292D29] mb-1.5">Jumlah (Rp)</span>
                  <input
                    inputMode="numeric"
                    value={draft.amountText}
                    onChange={(e) => {
                      const n = parseRupiah(e.target.value);
                      setDraft({ ...draft, amountText: Number.isNaN(n) ? '' : formatNumberID(n) });
                    }}
                    placeholder="0"
                    className={`${inputCls} text-right tabular-nums font-semibold`}
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-[#292D29] mb-1.5">Keterangan</span>
                <textarea
                  rows={2}
                  value={draft.description}
                  maxLength={FINANCE_LIMITS.descriptionMax}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Contoh: Pembelian konsumsi rapat panitia"
                  className={inputCls}
                />
                <span className="flex gap-1.5 mt-1 text-[11px] text-[#7A5E25]">
                  <IconInfoCircleFilled size={13} className="shrink-0 mt-px" />
                  Keterangan tampil di laporan publik. Untuk donatur yang tidak ingin disebut, tulis "Hamba Allah".
                </span>
              </label>

              <div>
                <ImageUploadField
                  label="Foto nota / kuitansi (opsional, tidak tampil di publik)"
                  value={draft.receiptUrl}
                  onChange={(v) => setDraft({ ...draft, receiptUrl: v })}
                  folder={STORAGE_PATHS.finance}
                  isFirebaseMode={isFirebaseMode}
                  onUploaded={() => notify('Nota terunggah. Klik Simpan untuk menyimpan transaksi.', 'info')}
                />
              </div>

              {formError && (
                <p role="alert" className="text-sm text-[#9E2A2B] bg-[#FBEDED] border border-[#F2CFCF] rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}
            </div>

            <div className="sticky bottom-0 bg-[#FDFCF9] flex justify-end gap-2 px-5 py-3 border-t border-[#E0D8C8]">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="px-4 h-10 text-sm font-medium text-[#292D29] bg-[#F5F1E8] hover:bg-[#EDE6D6] rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 h-10 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan…' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus transaksi?"
        description={
          toDelete
            ? `${toDelete.description} (${formatRupiah(toDelete.amount)}, ${formatFinanceDate(toDelete.date)}) akan dihapus dari laporan. Tindakan ini tercatat di log audit dan tidak dapat dibatalkan.`
            : ''
        }
        confirmLabel="Hapus"
        destructive
        onConfirm={() => void confirmDelete()}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
