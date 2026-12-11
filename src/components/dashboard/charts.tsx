'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useChartColors } from '@/components/dashboard/chartTheme';
import { formatDate, formatNumber, formatShortDate } from '@/lib/format';
import type { AnalyticsResponse } from '@/types';

/* --------------------------------- Tooltip --------------------------------- */
interface TooltipEntry {
  name?: string | number;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<TooltipEntry>;
  label?: string | number;
  formatLabel?: (label: string) => string;
}

function ChartTooltip({ active, payload, label, formatLabel }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const title = label !== undefined ? (formatLabel ? formatLabel(String(label)) : String(label)) : null;
  return (
    <div className="min-w-36 rounded-xl border border-line bg-surface px-3.5 py-2.5 shadow-pop">
      {title && <p className="mb-1.5 text-xs font-semibold text-ink-2">{title}</p>}
      <ul className="space-y-1">
        {payload.map((entry) => (
          <li key={String(entry.dataKey ?? entry.name)} className="flex items-center justify-between gap-5 text-[13px]">
            <span className="flex items-center gap-2 text-ink-2">
              <span className="size-2 rounded-full" style={{ background: entry.color }} />
              {entry.name}
            </span>
            <span className="tabular font-bold text-ink">{formatNumber(Number(entry.value ?? 0))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ----------------------------- Visits over time ----------------------------- */
export interface DatePoint {
  date: string;
  patients: number;
  doctors: number;
}

/** Fill missing calendar days with zeros so the x-axis is a true timeline. */
export function fillDateGaps(points: DatePoint[]): DatePoint[] {
  if (points.length < 2) return points;
  const byDate = new Map(points.map((p) => [p.date, p]));
  const first = new Date(`${points[0].date}T00:00:00`);
  const last = new Date(`${points[points.length - 1].date}T00:00:00`);
  const spanDays = Math.round((last.getTime() - first.getTime()) / 86_400_000);
  if (spanDays > 180) return points;

  const out: DatePoint[] = [];
  for (let i = 0; i <= spanDays; i += 1) {
    const d = new Date(first);
    d.setDate(first.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    out.push(byDate.get(iso) ?? { date: iso, patients: 0, doctors: 0 });
  }
  return out;
}

export function VisitsChart({ data }: { data: DatePoint[] }) {
  const c = useChartColors();
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 12, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="grad-patients" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.brand} stopOpacity={0.28} />
            <stop offset="100%" stopColor={c.brand} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={c.grid} strokeDasharray="3 4" />
        <XAxis
          dataKey="date"
          tickFormatter={formatShortDate}
          tick={{ fill: c.axis, fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          minTickGap={28}
          tickMargin={10}
        />
        <YAxis allowDecimals={false} tick={{ fill: c.axis, fontSize: 12 }} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={<ChartTooltip formatLabel={formatDate} />} cursor={{ stroke: c.axis, strokeDasharray: '3 3' }} />
        <Area
          type="monotone"
          dataKey="patients"
          name="Patient visits"
          stroke={c.brand}
          strokeWidth={2.5}
          fill="url(#grad-patients)"
          dot={false}
          activeDot={{ r: 5, strokeWidth: 2 }}
        />
        <Area
          type="monotone"
          dataKey="doctors"
          name="Doctors onboarded"
          stroke={c.teal}
          strokeWidth={2}
          fill="transparent"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------- Status donut ------------------------------- */
export function StatusDonut({ data }: { data: AnalyticsResponse['byStatus'] }) {
  const c = useChartColors();
  const total = data.reduce((sum, row) => sum + row.count, 0);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
      <div className="relative size-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="status"
              innerRadius={58}
              outerRadius={84}
              paddingAngle={data.length > 1 ? 3 : 0}
              cornerRadius={5}
              stroke="none"
            >
              {data.map((row) => (
                <Cell key={row.status} fill={c.status[row.status]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular font-display text-3xl font-extrabold text-ink">{formatNumber(total)}</span>
          <span className="text-xs font-medium text-ink-3">patients</span>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-2.5">
        {data.map((row) => (
          <li key={row.status} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2.5 text-ink-2">
              <span className="size-2.5 rounded-full" style={{ background: c.status[row.status] }} />
              {row.status}
            </span>
            <span className="tabular flex items-baseline gap-2">
              <b className="font-bold text-ink">{formatNumber(row.count)}</b>
              <span className="w-10 text-right text-xs text-ink-3">{total ? Math.round((row.count / total) * 100) : 0}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ----------------------------- Horizontal bars ----------------------------- */
interface HBarProps {
  data: { label: string; value: number }[];
  color: string;
  unit: string;
}

export function HorizontalBars({ data, color, unit }: HBarProps) {
  const c = useChartColors();
  const height = Math.max(200, data.length * 38 + 16);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }} barCategoryGap={10}>
        <XAxis type="number" hide domain={[0, 'dataMax']} />
        <YAxis
          type="category"
          dataKey="label"
          width={124}
          tickLine={false}
          axisLine={false}
          tick={{ fill: c.axis, fontSize: 12.5 }}
          tickFormatter={(value: string) => (value.length > 18 ? `${value.slice(0, 17)}…` : value)}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: c.grid, fillOpacity: 0.45 }} />
        <Bar dataKey="value" name={unit} fill={color} radius={[0, 6, 6, 0]} barSize={18}>
          <LabelList dataKey="value" position="right" style={{ fill: c.axis, fontSize: 12, fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
