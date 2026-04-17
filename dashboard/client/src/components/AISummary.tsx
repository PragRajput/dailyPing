import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatTime } from '@/lib/helpers'
import { Sparkles } from 'lucide-react'

interface SavedSummary { summary: string; generatedAt: string | null }
interface AISummaryProps {
  currentDate: string
  savedSummary: SavedSummary | null
  onSummaryGenerated: (data: SavedSummary) => void
}

function Spinner() {
  return (
    <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}

export function AISummary({ currentDate, savedSummary, onSummaryGenerated }: AISummaryProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/summarize/${currentDate}`, { method: 'POST' })
      const data = await res.json()
      if (data.summary) {
        onSummaryGenerated({ summary: data.summary, generatedAt: data.generatedAt })
      } else {
        setError(data.error ?? 'Unknown error.')
      }
    } catch {
      setError('Failed to reach the server.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="animate-slide-up" style={{ animationDelay: '100ms' }}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-text-base flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent-light" />
          AI Summary
        </h2>
        <Button onClick={handleGenerate} disabled={loading} size="sm" className="gap-1.5">
          {loading ? <><Spinner /> Generating…</> : <><Sparkles className="w-3.5 h-3.5" /> Generate</>}
        </Button>
      </div>
      <Card>
        <CardContent className="p-4 min-h-[72px] flex items-start">
          {loading && (
            <div className="w-full space-y-2 pt-1">
              <div className="skeleton h-3 w-full rounded" />
              <div className="skeleton h-3 w-4/5 rounded" />
              <div className="skeleton h-3 w-3/5 rounded" />
            </div>
          )}
          {!loading && error && (
            <p className="text-red-400 text-sm animate-fade-in">{error}</p>
          )}
          {!loading && !error && savedSummary?.summary ? (
            <div className="space-y-2 summary-reveal w-full">
              {savedSummary.generatedAt && (
                <p className="text-xs text-muted flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                  Generated at {formatTime(savedSummary.generatedAt)}
                </p>
              )}
              <p className="text-sm text-text-base whitespace-pre-wrap leading-relaxed border-l-2 border-accent pl-3">
                {savedSummary.summary}
              </p>
            </div>
          ) : (
            !loading && !error && (
              <p className="text-muted text-sm">
                Click <span className="text-accent-light font-medium">Generate</span> to create an AI standup summary.
              </p>
            )
          )}
        </CardContent>
      </Card>
    </section>
  )
}
