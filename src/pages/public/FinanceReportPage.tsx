import { useMemo, useState } from 'react';
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconFileSpreadsheet,
  IconPrinter,
  IconScale,
  IconWallet,
} from '@tabler/icons-react';
import { CategoryBreakdown, MonthlyBarChart } from '@/src/components/finance/FinanceCharts';
import { ErrorState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import {
  categoryTotals,
  eventTotals,
  FINANCE_FUND_LABELS,
  financeToCSV,
  formatDateTimeShort,
  formatFinanceDate,
  formatRupiah,
  matchesFilter,
  MONTH_NAMES_ID,
  monthlyTotals,
  openingFor,
  summarize,
  withRunningBalance,
  type FinanceFilter,
} from '@/src/config/finance';
import { useFinance } from '@/src/hooks/useFinance';
import { useSiteIdentity } from '@/src/hooks/useSiteContent';
import type { FinanceFund } from '@/src/types/models';

export function periodLabel(year: number, f: FinanceFilter): string {
  const when = f.month ? `${MONTH_NAMES_ID[f.month - 1]} ${year}` : `Tahun ${year}`;
  const fund = f.fund === 'all' ? 'Semua Kas' : FINANCE_FUND_LABELS[f.fund];
  return `${fund}${f.fund === 'event' && f.eventName ? ` · ${f.eventName}` : ''} · ${when}`;
}

export function downloadText(filename: string, content: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const selectCls =
  'h-10 pl-3 pr-8 text-sm bg-white border border-[#E0D8C8] rounded-lg focus:border-[#174D38] text-[#292D29] cursor-pointer';

export function FinanceReportPage() {
  const identity = useSiteIdentity();
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [filter, setFilter] = useState<FinanceFilter>({ fund: 'all', month: null });
  const { transactions, opening, firstYear, loading, error, reload, lastUpdated } = useFinance({ year });

  const years = useMemo(() => {
    const from = Math.min(firstYear ?? thisYear, year, thisYear);
    return Array.from({ length: thisYear - from + 1 }, (_, i) => thisYear - i);
  }, [firstYear, thisYear, year]);

  const events = useMemo(() => eventTotals(transactions), [transactions]);
  const fundOnly = useMemo(
    () => transactions.filter((t) => matchesFilter(t, { ...filter, month: null })),
    [transactions, filter]
  );
  const filtered = useMemo(() => transactions.filter((t) => matchesFilter(t, filter)), [transactions, filter]);
  const startBalance = useMemo(() => openingFor(transactions, opening, filter), [transactions, opening, filter]);
  const summary = useMemo(() => summarize(filtered, startBalance), [filtered, startBalance]);
  const rows = useMemo(() => withRunningBalance(filtered, startBalance), [filtered, startBalance]);
  const monthly = useMemo(() => monthlyTotals(fundOnly), [fundOnly]);

  const fundClosing = useMemo(() => {
    const out: Record<FinanceFund, number> = { umum: 0, event: 0 };
    for (const fund of ['umum', 'event'] as FinanceFund[]) {
      const f: FinanceFilter = { fund, month: filter.month };
      out[fund] = summarize(transactions.filter((t) => matchesFilter(t, f)), openingFor(transactions, opening, f)).closing;
    }
    return out;
  }, [transactions, opening, filter.month]);

  const label = periodLabel(year, filter);
  const setFund = (fund: FinanceFilter['fund']) => setFilter((f) => ({ ...f, fund, eventName: undefined }));

  function exportCSV() {
    const csv = financeToCSV(rows, {
      title: `Laporan Keuangan ${identity.name}`,
      period: label,
      opening: startBalance,
      summary,
    });
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    downloadText(`laporan-keuangan-${slug}.csv`, csv);
  }

  const cards = [
    { label: 'Saldo awal', value: summary.opening, icon: <IconWallet size={20} />, tone: 'text-[#103629]' },
    { label: 'Pemasukan', value: summary.income, icon: <IconArrowDownLeft size={20} />, tone: 'text-[#174D38]' },
    { label: 'Pengeluaran', value: summary.expense, icon: <IconArrowUpRight size={20} />, tone: 'text-[#987838]' },
    { label: 'Saldo akhir', value: summary.closing, icon: <IconScale size={20} />, tone: 'text-[#103629]', strong: true },
  ];

  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8] print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">Transparansi</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12] max-w-3xl">Laporan Keuangan</h1>
          <p className="mt-4 text-base text-[#565B56] max-w-2xl leading-[1.7]">
            Catatan pemasukan dan pengeluaran Kas Umum serta Kas Event {identity.name}, dicatat langsung oleh Bendahara
            dan terbuka untuk jamaah, donatur, dan masyarakat.
          </p>
        </div>
      </section>

      {/* Kop laporan khusus cetak / PDF */}
      <div className="hidden print:block px-2 pb-4 mb-4 border-b-2 border-[#103629]">
        <p className="text-xs uppercase tracking-[0.18em] text-[#987838]">Laporan Keuangan</p>
        <h1 className="text-2xl font-extrabold text-[#103629]">{identity.name}</h1>
        <p className="text-sm text-[#292D29] mt-1">{label}</p>
        <p className="text-xs text-[#565B56] mt-0.5">{identity.location}</p>
      </div>

      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8 print:py-0 print:px-2">
          <div className="print:hidden">
            <PreviewDataNotice />
          </div>

          {/* Filter */}
          <div className="print:hidden flex flex-col lg:flex-row lg:items-end gap-4 lg:justify-between p-4 sm:p-5 rounded-2xl bg-[#FAF8F3] border border-[#E0D8C8]">
            <div className="flex flex-wrap items-end gap-3">
              <div role="tablist" aria-label="Pilih kas" className="inline-flex p-1 rounded-xl bg-white border border-[#E0D8C8]">
                {(['all', 'umum', 'event'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={filter.fund === f}
                    onClick={() => setFund(f)}
                    className={`px-3.5 h-8 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                      filter.fund === f ? 'bg-[#174D38] text-white' : 'text-[#292D29] hover:bg-[#F5F1E8]'
                    }`}
                  >
                    {f === 'all' ? 'Semua Kas' : FINANCE_FUND_LABELS[f]}
                  </button>
                ))}
              </div>
              {filter.fund === 'event' && (
                <label className="flex flex-col gap-1 text-xs font-medium text-[#565B56]">
                  Kegiatan
                  <select
                    value={filter.eventName ?? ''}
                    onChange={(e) => setFilter((f) => ({ ...f, eventName: e.target.value || undefined }))}
                    className={selectCls}
                  >
                    <option value="">Semua kegiatan</option>
                    {events.map((ev) => (
                      <option key={ev.eventName} value={ev.eventName}>
                        {ev.eventName}
                      </option>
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
                  <option value="">Setahun penuh</option>
                  {MONTH_NAMES_ID.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-[#565B56]">
                Tahun
                <select
                  value={year}
                  onChange={(e) => {
                    setYear(Number(e.target.value));
                    setFilter((f) => ({ ...f, eventName: undefined }));
                  }}
                  className={selectCls}
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                disabled={loading}
                className="inline-flex items-center gap-2 h-10 px-4 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg disabled:opacity-50 cursor-pointer"
              >
                <IconPrinter size={17} />
                Cetak / Simpan PDF
              </button>
              <button
                type="button"
                onClick={exportCSV}
                disabled={loading}
                className="inline-flex items-center gap-2 h-10 px-4 text-sm font-semibold text-[#174D38] bg-white border border-[#BFDCCB] hover:bg-[#EEF6F1] rounded-lg disabled:opacity-50 cursor-pointer"
              >
                <IconFileSpreadsheet size={17} />
                Unduh Excel (CSV)
              </button>
            </div>
          </div>

          {loading ? (
            <LoadingState label="Memuat laporan keuangan..." />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void reload()} />
          ) : (
            <>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#103629]">{label}</h2>
                {lastUpdated && (
                  <p className="text-xs text-[#8A8F8A] mt-1">Pembaruan terakhir: {formatDateTimeShort(lastUpdated)}</p>
                )}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {cards.map((c) => (
                  <div
                    key={c.label}
                    className={`rounded-2xl border p-4 sm:p-5 break-inside-avoid ${
                      c.strong ? 'bg-[#103629] border-[#103629] text-white' : 'bg-white border-[#E0D8C8]'
                    }`}
                  >
                    <div className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] ${c.strong ? 'text-[#D5B778]' : 'text-[#8A8F8A]'}`}>
                      <span className={c.strong ? 'text-[#D5B778]' : c.tone}>{c.icon}</span>
                      {c.label}
                    </div>
                    <p className={`mt-2 text-lg sm:text-2xl font-extrabold tabular-nums tracking-tight ${c.strong ? 'text-white' : c.tone}`}>
                      {formatRupiah(c.value)}
                    </p>
                  </div>
                ))}
              </div>

              {filter.fund === 'all' && (
                <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
                  {(['umum', 'event'] as FinanceFund[]).map((fund) => (
                    <button
                      key={fund}
                      type="button"
                      onClick={() => setFund(fund)}
                      className="flex items-center justify-between gap-4 rounded-xl border border-[#E0D8C8] bg-[#FAF8F3] px-4 sm:px-5 py-3.5 text-left hover:border-[#174D38] transition-colors cursor-pointer print:cursor-auto"
                    >
                      <span>
                        <span className="block text-sm font-semibold text-[#103629]">Saldo {FINANCE_FUND_LABELS[fund]}</span>
                        <span className="block text-xs text-[#8A8F8A]">
                          {fund === 'umum' ? 'Operasional organisasi' : 'Dana kegiatan & kepanitiaan'}
                        </span>
                      </span>
                      <span className="text-base sm:text-lg font-bold text-[#103629] tabular-nums">{formatRupiah(fundClosing[fund])}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="rounded-2xl border border-[#E0D8C8] p-4 sm:p-6 break-inside-avoid">
                <h2 className="text-base font-bold text-[#103629] mb-4">Arus kas per bulan · {year}</h2>
                <MonthlyBarChart
                  data={monthly}
                  activeMonth={filter.month}
                  onSelectMonth={(m) => setFilter((f) => ({ ...f, month: f.month === m ? null : m }))}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#E0D8C8] p-4 sm:p-6 break-inside-avoid">
                  <CategoryBreakdown title="Sumber pemasukan" items={categoryTotals(filtered, 'income')} tone="income" />
                </div>
                <div className="rounded-2xl border border-[#E0D8C8] p-4 sm:p-6 break-inside-avoid">
                  <CategoryBreakdown title="Penggunaan dana" items={categoryTotals(filtered, 'expense')} tone="expense" />
                </div>
              </div>

              {filter.fund !== 'umum' && !filter.eventName && events.length > 0 && (
                <div className="rounded-2xl border border-[#E0D8C8] overflow-hidden break-inside-avoid">
                  <h2 className="text-base font-bold text-[#103629] px-4 sm:px-6 pt-5 pb-3">Kas Event per kegiatan · {year}</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#FAF8F3] text-xs uppercase tracking-[0.08em] text-[#8A8F8A]">
                        <tr>
                          <th className="text-left font-semibold px-4 sm:px-6 py-2.5">Kegiatan</th>
                          <th className="text-right font-semibold px-3 py-2.5">Pemasukan</th>
                          <th className="text-right font-semibold px-3 py-2.5">Pengeluaran</th>
                          <th className="text-right font-semibold px-4 sm:px-6 py-2.5">Sisa dana</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1ECE1]">
                        {events.map((ev) => (
                          <tr key={ev.eventName}>
                            <td className="px-4 sm:px-6 py-3">
                              <button
                                type="button"
                                onClick={() => setFilter((f) => ({ ...f, fund: 'event', eventName: ev.eventName }))}
                                className="font-medium text-[#174D38] editorial-link text-left cursor-pointer print:no-underline"
                              >
                                {ev.eventName}
                              </button>
                            </td>
                            <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(ev.income)}</td>
                            <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(ev.expense)}</td>
                            <td className={`px-4 sm:px-6 py-3 text-right font-semibold tabular-nums ${ev.net < 0 ? 'text-[#9E2A2B]' : 'text-[#103629]'}`}>
                              {formatRupiah(ev.net)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[#E0D8C8] overflow-hidden">
                <div className="flex items-baseline justify-between gap-3 px-4 sm:px-6 pt-5 pb-3">
                  <h2 className="text-base font-bold text-[#103629]">Rincian transaksi</h2>
                  <span className="text-xs text-[#8A8F8A]">{summary.count} transaksi</span>
                </div>
                {rows.length === 0 ? (
                  <p className="px-4 sm:px-6 pb-6 text-sm text-[#8A8F8A]">Belum ada transaksi pada periode ini.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[720px]">
                      <thead className="bg-[#FAF8F3] text-xs uppercase tracking-[0.08em] text-[#8A8F8A]">
                        <tr>
                          <th className="text-left font-semibold px-4 sm:px-6 py-2.5">Tanggal</th>
                          <th className="text-left font-semibold px-3 py-2.5">Keterangan</th>
                          <th className="text-right font-semibold px-3 py-2.5">Masuk</th>
                          <th className="text-right font-semibold px-3 py-2.5">Keluar</th>
                          <th className="text-right font-semibold px-4 sm:px-6 py-2.5">Saldo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1ECE1]">
                        <tr className="bg-[#FDFCF9] text-[#565B56]">
                          <td className="px-4 sm:px-6 py-2.5" colSpan={4}>
                            Saldo awal
                          </td>
                          <td className="px-4 sm:px-6 py-2.5 text-right font-semibold tabular-nums">{formatRupiah(startBalance)}</td>
                        </tr>
                        {rows.map(({ tx, balance }) => (
                          <tr key={tx.id} className="align-top break-inside-avoid">
                            <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-[#565B56]">{formatFinanceDate(tx.date)}</td>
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
                            <td className="px-4 sm:px-6 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                              {formatRupiah(balance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-[#FAF8F3] font-semibold text-[#103629]">
                        <tr>
                          <td className="px-4 sm:px-6 py-3" colSpan={2}>
                            Jumlah
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(summary.income)}</td>
                          <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(summary.expense)}</td>
                          <td className="px-4 sm:px-6 py-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(summary.closing)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>

              <p className="text-xs text-[#8A8F8A] leading-relaxed max-w-3xl">
                Semua angka dalam rupiah. Laporan disusun dari catatan Bendahara; bukti transaksi (nota/kuitansi) disimpan
                pengurus dan dapat diperiksa di sekretariat. Saldo awal tahun dihitung dari seluruh transaksi tahun-tahun
                sebelumnya.
              </p>
              <p className="hidden print:block text-xs text-[#565B56]">
                Dicetak dari {typeof window !== 'undefined' ? window.location.host : ''} pada{' '}
                {formatDateTimeShort(new Date().toISOString())}.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
