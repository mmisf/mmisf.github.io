import { formatNumberID, formatRupiah, MONTH_NAMES_ID, MONTH_SHORT_ID, type CategoryTotal, type FundTotals } from '@/src/config/finance';

/** Grafik batang pemasukan vs pengeluaran per bulan (SVG, tanpa pustaka tambahan). */
export function MonthlyBarChart({
  data,
  activeMonth,
  onSelectMonth,
}: {
  data: FundTotals[];
  activeMonth: number | null;
  onSelectMonth?: (month: number) => void;
}) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const W = 720;
  const H = 220;
  const padL = 8;
  const padB = 26;
  const plotH = H - padB - 10;
  const slot = (W - padL) / 12;
  const barW = Math.min(18, slot / 3);
  const hasData = data.some((d) => d.income || d.expense);

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Grafik pemasukan dan pengeluaran per bulan">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line
            key={f}
            x1={padL}
            x2={W}
            y1={10 + plotH * (1 - f)}
            y2={10 + plotH * (1 - f)}
            stroke="#ECE5D6"
            strokeDasharray={f === 1 ? undefined : '3 4'}
          />
        ))}
        <line x1={padL} x2={W} y1={10 + plotH} y2={10 + plotH} stroke="#CEC4AF" />
        {data.map((d, i) => {
          const x = padL + slot * i + slot / 2;
          const hi = (d.income / max) * plotH;
          const he = (d.expense / max) * plotH;
          const dim = activeMonth != null && activeMonth !== i + 1;
          return (
            <g
              key={i}
              opacity={dim ? 0.35 : 1}
              className={onSelectMonth ? 'cursor-pointer' : undefined}
              onClick={() => onSelectMonth?.(i + 1)}
            >
              <title>
                {`${MONTH_NAMES_ID[i]}: pemasukan ${formatRupiah(d.income)}, pengeluaran ${formatRupiah(d.expense)}`}
              </title>
              <rect x={padL + slot * i} y={0} width={slot} height={H} fill="transparent" />
              <rect x={x - barW - 1.5} y={10 + plotH - hi} width={barW} height={Math.max(hi, d.income ? 2 : 0)} rx={3} fill="#174D38" />
              <rect x={x + 1.5} y={10 + plotH - he} width={barW} height={Math.max(he, d.expense ? 2 : 0)} rx={3} fill="#D5B778" />
              <text x={x} y={H - 8} textAnchor="middle" fontSize="11" fill="#5A5F5A">
                {MONTH_SHORT_ID[i]}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#565B56]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#174D38]" aria-hidden="true" /> Pemasukan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#D5B778]" aria-hidden="true" /> Pengeluaran
        </span>
        {!hasData && <span className="italic">Belum ada transaksi pada tahun ini.</span>}
        {hasData && onSelectMonth && <span className="print:hidden">Klik batang untuk melihat bulan tersebut.</span>}
      </figcaption>
    </figure>
  );
}

/** Daftar kategori dengan batang persentase. */
export function CategoryBreakdown({ title, items, tone }: { title: string; items: CategoryTotal[]; tone: 'income' | 'expense' }) {
  const bar = tone === 'income' ? 'bg-[#174D38]' : 'bg-[#D5B778]';
  return (
    <div>
      <h3 className="text-sm font-bold text-[#103629] mb-3">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-[#8A8F8A]">Tidak ada transaksi.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((c) => (
            <li key={c.category}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-[#292D29] truncate">{c.category}</span>
                <span className="shrink-0 font-semibold text-[#103629] tabular-nums">
                  {formatRupiah(c.amount)}
                  <span className="ml-1.5 text-xs font-normal text-[#8A8F8A]">{formatNumberID(c.share * 100)}%</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-[#F1ECE1] overflow-hidden">
                <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(2, c.share * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
