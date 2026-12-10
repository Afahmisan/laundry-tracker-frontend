import EmptyState from './EmptyState.jsx';
import Rupiah from './Rupiah.jsx';
import { formatDate, formatRupiah } from '../lib/format.js';

function shortDayLabel(isoDate) {
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  return `${Number(parts[2])}/${Number(parts[1])}`;
}

export default function RevenueChart({ series = [], loading = false }) {
  if (loading && !series.length) {
    return <p className="py-6 text-center text-ink-2">Memuat data grafik pendapatan…</p>;
  }

  if (!series.length) {
    return (
      <EmptyState title="Belum ada pendapatan pada rentang tanggal ini">
        Grafik pendapatan harian akan muncul setelah ada pembayaran yang tercatat.
      </EmptyState>
    );
  }

  const maxAmount = Math.max(...series.map((d) => d.amount), 1);
  const totalAmount = series.reduce((sum, d) => sum + d.amount, 0);
  const peak = series.reduce((best, cur) => (cur.amount > best.amount ? cur : best), series[0]);

  const width = 680;
  const height = 240;
  const padLeft = 78;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const slotW = plotW / series.length;
  const barW = Math.min(24, Math.max(8, slotW - 4));
  const ticks = [0, 0.33, 0.66, 1];
  const labelStride = series.length > 10 ? Math.ceil(series.length / 7) : 1;

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <svg
          role="img"
          aria-label={`Grafik batang pendapatan harian, total ${formatRupiah(totalAmount)} dari ${series.length} hari pembayaran`}
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="h-auto w-full min-w-[20rem]"
        >
          {ticks.map((ratio, idx) => {
            const val = Math.round(maxAmount * ratio);
            const y = padTop + plotH - ratio * plotH;
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--color-rule)"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--color-muted)"
                  fontSize="11"
                  fontFamily="var(--font-body)"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {val === 0 ? 'Rp0' : formatRupiah(val)}
                </text>
              </g>
            );
          })}

          {series.map((point, index) => {
            const barH = Math.max(2, (point.amount / maxAmount) * plotH);
            const x = padLeft + index * slotW + (slotW - barW) / 2;
            const y = padTop + plotH - barH;
            const showTick = index % labelStride === 0 || index === series.length - 1;

            return (
              <g key={point.date}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="2"
                  fill="var(--color-accent)"
                >
                  <title>
                    {formatDate(point.date)}: {formatRupiah(point.amount)}
                  </title>
                </rect>
                {showTick && (
                  <text
                    x={x + barW / 2}
                    y={height - 10}
                    textAnchor="middle"
                    fill="var(--color-muted)"
                    fontSize="11"
                    fontFamily="var(--font-body)"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {shortDayLabel(point.date)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <dl className="grid gap-3 border-t border-rule pt-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted">Total pada grafik</dt>
          <dd className="font-display text-md font-semibold text-ink">
            <Rupiah amount={totalAmount} />
          </dd>
        </div>
        <div>
          <dt className="text-muted">Hari tertinggi</dt>
          <dd className="font-display text-md font-semibold text-ink">
            {formatDate(peak.date)} (<Rupiah amount={peak.amount} />)
          </dd>
        </div>
        <div>
          <dt className="text-muted">Hari dengan pembayaran</dt>
          <dd className="font-display text-md font-semibold text-ink num">{series.length} hari</dd>
        </div>
      </dl>
    </div>
  );
}
