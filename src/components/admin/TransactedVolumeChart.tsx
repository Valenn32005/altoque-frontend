import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Wallet } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { getAdminErrorMessage } from '../../constants/reports';
import type { AdminTransactedVolume } from '../../types/admin';
import {
  customRange,
  longPeriodLabel,
  monthToRange,
  shortPeriodLabel,
  yearToRange,
  type VolumeFilterMode,
  type VolumeRange,
} from '../../utils/volumePeriod';
import { Button } from '../ui/Button';

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});
const compactFormatter = new Intl.NumberFormat('es-AR', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const MODES: ReadonlyArray<{ value: VolumeFilterMode; label: string }> = [
  { value: 'MONTH', label: 'Mes' },
  { value: 'YEAR', label: 'Año' },
  { value: 'RANGE', label: 'Período' },
];

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** Redondea el máximo a un valor "lindo" para el eje Y (1, 2, 5 × 10^n). */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exponent = Math.pow(10, Math.floor(Math.log10(value)));
  const fraction = value / exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * exponent;
}

const WIDTH = 720;
const HEIGHT = 280;
const MARGIN = { top: 16, right: 12, bottom: 28, left: 52 };
const TICKS = 4;

interface BarChartProps {
  readonly volume: AdminTransactedVolume;
}

function BarChart({ volume }: BarChartProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const points = volume.points;
  const max = niceMax(Math.max(0, ...points.map((point) => point.amount)));
  const innerWidth = WIDTH - MARGIN.left - MARGIN.right;
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const slot = innerWidth / Math.max(points.length, 1);
  const barWidth = Math.max(2, Math.min(36, slot * 0.7));
  // Con muchos puntos se muestran solo algunas etiquetas para que no se pisen.
  const labelEvery = Math.max(1, Math.ceil(points.length / 12));
  const active = hovered !== null ? points[hovered] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Gráfico de volumen transaccionado, total ${currencyFormatter.format(volume.total)}`}
        className="h-auto w-full"
      >
        {Array.from({ length: TICKS + 1 }, (_, index) => {
          const value = (max / TICKS) * index;
          const y = MARGIN.top + innerHeight - (value / max) * innerHeight;
          return (
            <g key={index}>
              <line
                x1={MARGIN.left}
                x2={WIDTH - MARGIN.right}
                y1={y}
                y2={y}
                style={{ stroke: 'rgb(var(--c-line))' }}
                strokeWidth={1}
              />
              <text
                x={MARGIN.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize={11}
                style={{ fill: 'rgb(var(--c-muted))' }}
              >
                {value === 0 ? '0' : `$${compactFormatter.format(value)}`}
              </text>
            </g>
          );
        })}

        {points.map((point, index) => {
          const height = (point.amount / max) * innerHeight;
          const x = MARGIN.left + slot * index + (slot - barWidth) / 2;
          const y = MARGIN.top + innerHeight - height;
          return (
            <g
              key={point.period}
              data-testid={`volume-bar-${point.period}`}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
            >
              <rect
                x={MARGIN.left + slot * index}
                y={MARGIN.top}
                width={slot}
                height={innerHeight}
                fill="transparent"
              >
                <title>{`${longPeriodLabel(point.period)}: ${currencyFormatter.format(point.amount)}`}</title>
              </rect>
              <rect
                x={x}
                y={point.amount > 0 ? y : MARGIN.top + innerHeight - 1}
                width={barWidth}
                height={point.amount > 0 ? Math.max(height, 1) : 1}
                rx={2}
                style={{
                  fill: hovered === index ? 'rgb(var(--c-blue-dark))' : 'rgb(var(--c-blue))',
                  opacity: point.amount > 0 ? 1 : 0.35,
                }}
              />
              {index % labelEvery === 0 && (
                <text
                  x={x + barWidth / 2}
                  y={HEIGHT - 8}
                  textAnchor="middle"
                  fontSize={11}
                  style={{ fill: 'rgb(var(--c-muted))' }}
                >
                  {shortPeriodLabel(point.period)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {active && (
        <div
          role="status"
          className="pointer-events-none absolute right-2 top-0 rounded-lg border border-brand-line bg-white px-3 py-1.5 text-xs shadow-md"
        >
          <p className="font-semibold text-brand-ink">{longPeriodLabel(active.period)}</p>
          <p className="text-brand-muted">{currencyFormatter.format(active.amount)}</p>
        </div>
      )}
    </div>
  );
}

/**
 * Gráfico del volumen transaccionado del panel de administración. Se filtra por mes (barras por
 * día), por año (barras por mes) o por un período libre.
 */
export function TransactedVolumeChart() {
  const [mode, setMode] = useState<VolumeFilterMode>('MONTH');
  const [month, setMonth] = useState<string>(currentMonth);
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [volume, setVolume] = useState<AdminTransactedVolume | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const range: VolumeRange | null = useMemo(() => {
    if (mode === 'MONTH') return monthToRange(month);
    if (mode === 'YEAR') return yearToRange(year);
    return customRange(from, to);
  }, [mode, month, year, from, to]);

  const rangeError =
    mode === 'RANGE' && from !== '' && to !== '' && range === null
      ? 'Revisá las fechas: "desde" no puede ser posterior a "hasta" y el período no puede superar los 10 años.'
      : null;

  useEffect(() => {
    if (range === null) {
      setVolume(null);
      setIsLoading(false);
      setError(null);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    adminService
      .getTransactedVolume(range)
      .then((data) => {
        if (!cancelled) setVolume(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getAdminErrorMessage(err).message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range, reloadKey]);

  const fieldClass =
    'rounded-lg border border-brand-line bg-white px-3 py-1.5 text-sm text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-blue';

  return (
    <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-brand-muted">Volumen transaccionado</h2>
            <p
              data-testid="volume-total"
              className="font-heading text-3xl font-extrabold tracking-tight text-brand-ink"
            >
              {volume ? currencyFormatter.format(volume.total) : '—'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Tipo de período" className="inline-flex rounded-lg border border-brand-line p-0.5">
            {MODES.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={mode === item.value}
                onClick={() => setMode(item.value)}
                className={`rounded-md px-3 py-1 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
                  mode === item.value
                    ? 'bg-brand-blue text-white'
                    : 'text-brand-muted hover:text-brand-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {mode === 'MONTH' && (
            <input
              type="month"
              aria-label="Mes"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className={fieldClass}
            />
          )}
          {mode === 'YEAR' && (
            <input
              type="number"
              aria-label="Año"
              min={2000}
              max={2100}
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              className={`${fieldClass} w-24`}
            />
          )}
          {mode === 'RANGE' && (
            <>
              <input
                type="date"
                aria-label="Desde"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className={fieldClass}
              />
              <span className="text-sm text-brand-muted" aria-hidden="true">
                a
              </span>
              <input
                type="date"
                aria-label="Hasta"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                className={fieldClass}
              />
            </>
          )}
        </div>
      </div>

      <div className="mt-4">
        {rangeError && (
          <p role="alert" className="text-sm font-medium text-brand-red">
            {rangeError}
          </p>
        )}
        {mode === 'RANGE' && range === null && !rangeError && (
          <p className="py-10 text-center text-sm text-brand-muted">
            Elegí las fechas “desde” y “hasta” para ver el volumen del período.
          </p>
        )}
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-medium text-brand-red">{error}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Reintentar
            </Button>
          </div>
        )}
        {isLoading && range !== null && (
          <p role="status" className="py-10 text-center text-sm text-brand-muted">
            Cargando volumen…
          </p>
        )}
        {!isLoading && !error && volume && range !== null && <BarChart volume={volume} />}
      </div>
    </div>
  );
}
