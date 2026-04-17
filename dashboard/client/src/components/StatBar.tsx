import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { DaySummary } from '@/types'
import { formatDuration, formatTime } from '@/lib/helpers'

interface StatBarProps { summary: DaySummary | null }

function useAnimatedValue(target: string) {
  const [display, setDisplay] = useState('—')
  useEffect(() => {
    if (target === '—') { setDisplay('—'); return }
    // Numeric animation
    const num = parseInt(target.replace(/\D/g, ''), 10)
    if (!isNaN(num) && num > 0 && !target.includes('h') && !target.includes('m')) {
      let start = 0
      const step = Math.ceil(num / 20)
      const timer = setInterval(() => {
        start = Math.min(start + step, num)
        setDisplay(String(start))
        if (start >= num) clearInterval(timer)
      }, 30)
      return () => clearInterval(timer)
    }
    setDisplay(target)
  }, [target])
  return display
}

function StatCard({ value, label, sublabel, accent }: {
  value: string; label: string; sublabel?: string; accent?: boolean
}) {
  const animated = useAnimatedValue(value)
  return (
    <Card className="flex-1 min-w-0 animate-slide-up">
      <CardContent className="p-5">
        <div className={`text-2xl font-bold tabular-nums animate-count-up ${accent ? 'text-accent-light stat-value-glow' : 'text-text-base'}`}>
          {animated}
        </div>
        <div className="text-xs text-muted mt-1 uppercase tracking-wide">{label}</div>
        {sublabel && (
          <div className="text-xs text-green-400 mt-1 font-medium">{sublabel}</div>
        )}
      </CardContent>
    </Card>
  )
}

function SkeletonCard() {
  return (
    <div className="flex-1 min-w-0 rounded bg-surface border border-border p-5 space-y-2">
      <div className="skeleton h-7 w-16 rounded" />
      <div className="skeleton h-3 w-20 rounded" />
    </div>
  )
}

export function StatBar({ summary }: StatBarProps) {
  if (!summary) {
    return (
      <div className="flex gap-3 flex-wrap">
        {[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}
      </div>
    )
  }

  const projects = Object.values(summary.projects)
  const totalFiles = projects.reduce((acc, p) => acc + Object.keys(p.files).length, 0)
  const totalSaves = projects.reduce(
    (acc, p) => acc + Object.values(p.files).reduce((s, f) => s + f.saves, 0), 0
  )
  const startLabel = summary.sessionStartTime ? `Started ${formatTime(summary.sessionStartTime)}` : ''

  return (
    <div className="flex gap-3 flex-wrap stagger">
      <StatCard value={formatDuration(summary.totalActiveSeconds)} label="Active Time" sublabel={startLabel} accent />
      <StatCard value={String(projects.length)} label="Projects" />
      <StatCard value={String(totalFiles)} label="Files Touched" />
      <StatCard value={String(totalSaves)} label="Saves" />
      <StatCard value={String(summary.eventCount)} label="Events" />
    </div>
  )
}
