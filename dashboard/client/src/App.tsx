import { useState, useEffect, useCallback } from 'react'
import { DaySummary } from '@/types'
import { getTodayLocal, offsetDate } from '@/lib/helpers'
import { StatBar } from '@/components/StatBar'
import { ProjectCard } from '@/components/ProjectCard'
import { ActivityChart } from '@/components/ActivityChart'
import { AISummary } from '@/components/AISummary'
import { DateNav } from '@/components/DateNav'
import { Loader } from '@/components/Loader'
import { Sidebar, type Page } from '@/components/Sidebar'

interface SavedSummary { summary: string; generatedAt: string | null }

export default function App() {
  const [currentDate, setCurrentDate] = useState<string>(getTodayLocal)
  const [daySummary, setDaySummary] = useState<DaySummary | null>(null)
  const [savedSummary, setSavedSummary] = useState<SavedSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [contentKey, setContentKey] = useState(0)
  const [page, setPage] = useState<Page>(
    () => (localStorage.getItem('dp:page') as Page | null) ?? 'overview'
  )

  const loadDay = useCallback(async (date: string) => {
    setLoading(true)
    setDaySummary(null)
    setSavedSummary(null)

    try {
      const [summaryRes, savedRes] = await Promise.all([
        fetch(`/api/summary/${date}`),
        fetch(`/api/saved-summary/${date}`).catch(() => null),
      ])

      const summary: DaySummary = await summaryRes.json()
      setDaySummary(summary)

      if (savedRes?.ok) {
        const saved = await savedRes.json().catch(() => null)
        if (saved?.summary) setSavedSummary(saved)
      }
    } catch (err) {
      console.error('Failed to load day:', err)
    } finally {
      setLoading(false)
      setContentKey((k) => k + 1)
    }
  }, [])

  useEffect(() => { loadDay(currentDate) }, [currentDate, loadDay])

  function handleNavigate(delta: number) {
    setCurrentDate((prev) => offsetDate(prev, delta))
  }

  const projects = daySummary ? Object.entries(daySummary.projects) : []

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {loading && <Loader />}

      {/* Header */}
      <header className="border-b border-border bg-surface sticky top-0 z-10 backdrop-blur-sm">
        <div className="px-6 py-3 flex items-center justify-between">
          <div>
            <div className="text-lg font-bold text-text-base flex items-center gap-2">
              <span className="text-accent-light">⚡</span> dailyPing
            </div>
            <div className="text-xs text-muted">Your coding activity at a glance</div>
          </div>
          <DateNav currentDate={currentDate} onNavigate={handleNavigate} />
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar current={page} onChange={(p) => { localStorage.setItem('dp:page', p); setPage(p) }} />

        <main key={contentKey} className="flex-1 overflow-y-auto px-8 py-8">

          {/* ── Overview ── */}
          {page === 'overview' && (
            <div className="space-y-8 animate-slide-up w-full">

              <section>
                <p className="text-xs font-semibold text-muted uppercase tracking-widest mb-3">Today at a Glance</p>
                <StatBar summary={daySummary} />
              </section>

              <section>
                <p className="text-xs font-semibold text-muted uppercase tracking-widest mb-3">AI Standup</p>
                <AISummary
                  currentDate={currentDate}
                  savedSummary={savedSummary}
                  onSummaryGenerated={setSavedSummary}
                />
              </section>

              <section>
                <p className="text-xs font-semibold text-muted uppercase tracking-widest mb-3">Activity Snapshot</p>
                <div className="bg-surface border border-border rounded-xl p-6">
                  <ActivityChart daySummary={daySummary} />
                </div>
              </section>

            </div>
          )}

          {/* ── Projects ── */}
          {page === 'projects' && (
            <div className="animate-slide-up w-full">
              <p className="text-xs font-semibold text-muted uppercase tracking-widest mb-4">Projects</p>
              {!loading && projects.length === 0 ? (
                <div className="text-center py-20 rounded-xl bg-surface border border-border animate-fade-in">
                  <div className="text-5xl mb-4 opacity-20">🔌</div>
                  <p className="text-muted">No activity recorded for this day.</p>
                  <p className="text-xs text-muted/60 mt-1">Make sure the VS Code extension is installed and active.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
                  {projects.map(([name, stats]) => (
                    <ProjectCard key={name} name={name} stats={stats} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Activity ── */}
          {page === 'activity' && (
            <div className="animate-slide-up w-full">
              <p className="text-xs font-semibold text-muted uppercase tracking-widest mb-4">Activity Timeline</p>
              <ActivityChart daySummary={daySummary} />
            </div>
          )}

        </main>
      </div>
    </div>
  )
}
