import {
  PieChart, Pie, Cell,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { DaySummary } from '@/types'
import { formatDuration } from '@/lib/helpers'

interface ActivityChartProps { daySummary: DaySummary | null }

const TYPE_CONFIG: Record<string, { color: string; label: string }> = {
  file_save:        { color: '#22c55e', label: 'Saves' },
  file_change:      { color: '#3b82f6', label: 'Edits' },
  file_open:        { color: '#f59e0b', label: 'Opens' },
  file_create:      { color: '#60a5fa', label: 'Created' },
  file_delete:      { color: '#ef4444', label: 'Deleted' },
  file_rename:      { color: '#a78bfa', label: 'Renamed' },
  git_branch:       { color: '#f472b6', label: 'Branch Switch' },
  session_start:    { color: '#8b5cf6', label: 'Session Start' },
  session_end:      { color: '#dc2626', label: 'Session End' },
  session_pause:    { color: '#f97316', label: 'Pauses' },
  session_resume:   { color: '#06b6d4', label: 'Resumes' },
  workspace_change: { color: '#ec4899', label: 'Workspace' },
}

const TICK = '#8b8fa8'
const GRID = 'rgba(255,255,255,0.04)'

function MiniStat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-surface border border-border rounded-lg p-4 flex flex-col gap-1 card-hover">
      <span className="text-xs text-muted uppercase tracking-wide">{label}</span>
      <span className="text-xl font-bold text-text-base tabular-nums">{value}</span>
      {sub && <span className="text-xs text-accent-light">{sub}</span>}
    </div>
  )
}

function CustomBarTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const items = payload.filter((p: any) => p.value > 0)
  if (!items.length) return null
  return (
    <div className="rounded-lg border border-border bg-surface2 px-3 py-2 shadow-xl text-xs space-y-1">
      <div className="font-semibold text-text-base mb-1">{label}</div>
      {items.map((item: any) => (
        <div key={item.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: item.fill || item.color }} />
            <span className="text-muted">{TYPE_CONFIG[item.dataKey]?.label ?? item.dataKey}</span>
          </span>
          <span className="font-medium text-text-base tabular-nums">{item.value}</span>
        </div>
      ))}
      <div className="border-t border-border pt-1 flex justify-between text-muted">
        <span>Total</span>
        <span className="font-medium text-text-base">{items.reduce((s: number, p: any) => s + p.value, 0)}</span>
      </div>
    </div>
  )
}

export function ActivityChart({ daySummary }: ActivityChartProps) {
  const timeline = daySummary?.timeline ?? []

  if (timeline.length === 0) {
    return (
      <div className="h-[240px] flex flex-col items-center justify-center text-muted text-sm gap-2">
        <div className="text-3xl opacity-30">📊</div>
        <span>No activity recorded yet.</span>
      </div>
    )
  }

  // ── Event type counts ──────────────────────────────────────────
  const typeCounts: Record<string, number> = {}
  for (const e of timeline) {
    typeCounts[e.type] = (typeCounts[e.type] ?? 0) + 1
  }

  const pieData = Object.entries(typeCounts)
    .sort(([, a], [, b]) => b - a)
    .map(([type, value]) => ({ type, value, name: TYPE_CONFIG[type]?.label ?? type, color: TYPE_CONFIG[type]?.color ?? '#888' }))

  const total = pieData.reduce((s, d) => s + d.value, 0)
  const topType = pieData[0]

  const chartConfig: ChartConfig = Object.fromEntries(
    pieData.map((d) => [d.type, { label: d.name, color: d.color }])
  )

  // ── Hourly bar data ────────────────────────────────────────────
  const hourMap: Record<number, Record<string, number>> = {}
  for (const e of timeline) {
    const h = new Date(e.timestamp).getHours()
    if (!hourMap[h]) hourMap[h] = {}
    hourMap[h][e.type] = (hourMap[h][e.type] ?? 0) + 1
  }

  const activeHours = Object.keys(hourMap).map(Number).sort((a, b) => a - b)
  const minH = Math.max(0, activeHours[0] - 1)
  const maxH = Math.min(23, activeHours[activeHours.length - 1] + 1)
  const hourRange: number[] = []
  for (let h = minH; h <= maxH; h++) hourRange.push(h)

  const hourlyData = hourRange.map((h) => ({
    hour: `${String(h).padStart(2, '0')}:00`,
    ...(hourMap[h] ?? {}),
  }))

  const presentTypes = [...new Set(timeline.map((e) => e.type))]
  const typeOrder = ['file_change', 'file_save', 'file_open', 'file_create', 'session_start', 'session_end', 'session_pause', 'session_resume', 'workspace_change']
  const sortedTypes = presentTypes.sort((a, b) => typeOrder.indexOf(a) - typeOrder.indexOf(b))

  // Peak hour
  const peakHour = activeHours.reduce((best, h) => {
    const count = Object.values(hourMap[h]).reduce((s, v) => s + v, 0)
    const bestCount = Object.values(hourMap[best] ?? {}).reduce((s, v) => s + v, 0)
    return count > bestCount ? h : best
  }, activeHours[0])
  const peakLabel = `${String(peakHour).padStart(2, '0')}:00`

  // ── Workspace breakdown ────────────────────────────────────────
  const workspaces = daySummary ? Object.entries(daySummary.projects) : []
  const maxWorkspaceTime = Math.max(...workspaces.map(([, p]) => p.activeSeconds), 1)

  return (
    <div className="space-y-6">

      {/* Mini stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MiniStat label="Total Events" value={String(total)} />
        <MiniStat label="Peak Hour" value={peakLabel} sub={`${Object.values(hourMap[peakHour] ?? {}).reduce((s, v) => s + v, 0)} events`} />
        <MiniStat label="Top Activity" value={topType?.name ?? '—'} sub={topType ? `${topType.value} events` : undefined} />
        <MiniStat label="Active Time" value={formatDuration(daySummary?.totalActiveSeconds ?? 0)} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Hourly bar chart */}
        <div className="lg:col-span-3 bg-surface border border-border rounded-lg p-4 card-hover">
          <h3 className="text-sm font-semibold text-text-base mb-4">Hourly Activity</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={hourlyData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barCategoryGap="30%">
              <defs>
                {sortedTypes.map((type) => {
                  const color = TYPE_CONFIG[type]?.color ?? '#888'
                  return (
                    <linearGradient key={type} id={`hgrad-${type}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity={0.95} />
                      <stop offset="100%" stopColor={color} stopOpacity={0.55} />
                    </linearGradient>
                  )
                })}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
              <XAxis dataKey="hour" tick={{ fill: TICK, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: TICK, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              {sortedTypes.map((type, i) => (
                <Bar
                  key={type}
                  dataKey={type}
                  stackId="a"
                  fill={`url(#hgrad-${type})`}
                  radius={i === sortedTypes.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                  animationDuration={700}
                  animationBegin={i * 60}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Donut */}
        <div className="lg:col-span-2 bg-surface border border-border rounded-lg p-4 card-hover">
          <h3 className="text-sm font-semibold text-text-base mb-2">Event Breakdown</h3>
          <div className="flex flex-col items-center">
            <div className="relative">
              <ChartContainer config={chartConfig} className="aspect-square h-[160px]">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="type" hideLabel />} />
                  <Pie data={pieData} dataKey="value" nameKey="type" innerRadius={44} outerRadius={70} paddingAngle={2} animationBegin={0} animationDuration={700}>
                    {pieData.map((entry) => (
                      <Cell key={entry.type} fill={entry.color} stroke="transparent" className="hover:opacity-80 transition-opacity duration-150" />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-bold text-text-base tabular-nums">{total}</span>
                <span className="text-xs text-muted">total</span>
              </div>
            </div>
            {/* Legend */}
            <div className="w-full space-y-1 mt-1">
              {pieData.map((entry) => (
                <div key={entry.type} className="flex items-center gap-2 group">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: entry.color }} />
                  <span className="text-xs text-muted flex-1 truncate group-hover:text-text-base transition-colors">{entry.name}</span>
                  <span className="text-xs font-medium text-text-base tabular-nums">{entry.value}</span>
                  <span className="text-xs text-muted/60 w-7 text-right tabular-nums">{Math.round((entry.value / total) * 100)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Workspace breakdown */}
      {workspaces.length > 0 && (
        <div className="bg-surface border border-border rounded-lg p-4 card-hover">
          <h3 className="text-sm font-semibold text-text-base mb-4">Workspace Breakdown</h3>
          <div className="space-y-3">
            {workspaces
              .sort(([, a], [, b]) => b.activeSeconds - a.activeSeconds)
              .map(([name, stats]) => {
                const pct = (stats.activeSeconds / maxWorkspaceTime) * 100
                const fileCount = Object.keys(stats.files).length
                const topLang = Object.entries(stats.languages).sort(([, a], [, b]) => b - a)[0]?.[0]
                return (
                  <div key={name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-text-base truncate">{name}</span>
                      <div className="flex items-center gap-3 text-muted shrink-0 ml-4">
                        {topLang && <span className="text-accent-light">{topLang}</span>}
                        <span>{fileCount} file{fileCount !== 1 ? 's' : ''}</span>
                        <span className="text-green-400 font-medium">{formatDuration(stats.activeSeconds)}</span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-surface2 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #6c63ff, #8b85ff)' }}
                      />
                    </div>
                  </div>
                )
              })}
          </div>
        </div>
      )}
    </div>
  )
}
