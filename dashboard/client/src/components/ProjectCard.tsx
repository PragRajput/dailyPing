import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ProjectStats } from '@/types'
import { formatDuration, getLangColor } from '@/lib/helpers'
import { ProjectModal } from '@/components/ProjectModal'

interface ProjectCardProps { name: string; stats: ProjectStats }

export function ProjectCard({ name, stats }: ProjectCardProps) {
  const [showModal, setShowModal] = useState(false)
  const allFiles = Object.values(stats.files)
  const createdCount = allFiles.filter((f) => f.status === 'created').length
  const editedCount = allFiles.filter((f) => f.status === 'edited').length
  const deletedCount = allFiles.filter((f) => f.status === 'deleted').length
  const renamedCount = allFiles.filter((f) => f.status === 'renamed').length
  const viewedCount = allFiles.length - createdCount - editedCount - deletedCount - renamedCount

  const STATUS_ORDER: Record<string, number> = { created: 0, deleted: 1, renamed: 2, edited: 3, viewed: 4 }

  const topFiles = [...allFiles]
    .sort((a, b) => {
      const statusDiff = (STATUS_ORDER[a.status] ?? 5) - (STATUS_ORDER[b.status] ?? 5)
      if (statusDiff !== 0) return statusDiff
      return (b.saves + b.changes) - (a.saves + a.changes)
    })
    .slice(0, 5)

  const topLangs = Object.entries(stats.languages)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4)
    .map(([l]) => l)

  // Mini activity bar: proportion of edited vs viewed
  const total = allFiles.length || 1
  const editedPct = ((editedCount + createdCount) / total) * 100

  return (
    <>
    {showModal && <ProjectModal name={name} stats={stats} onClose={() => setShowModal(false)} />}
    <Card className="overflow-hidden group animate-slide-up cursor-pointer" onClick={() => setShowModal(true)}>
      {/* Top accent bar that grows on hover */}
      <div
        className="h-0.5 w-full transition-all duration-500 group-hover:h-1"
        style={{
          background: `linear-gradient(90deg, #6c63ff ${editedPct}%, #2e3148 ${editedPct}%)`,
        }}
      />
      <CardContent className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-text-base truncate group-hover:text-accent-light transition-colors duration-200" title={name}>
            {name}
          </span>
          <span className="text-xs text-green-400 font-medium shrink-0 tabular-nums">
            {formatDuration(stats.activeSeconds)}
          </span>
        </div>

        {/* Git branch */}
        {stats.gitBranches?.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <span className="text-pink-400">⎇</span>
            {stats.gitBranches.join(' → ')}
          </div>
        )}

        {/* Language badges */}
        {topLangs.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {topLangs.map((lang) => (
              <Badge
                key={lang}
                variant="lang"
                className="border-l-[3px] transition-transform duration-150 hover:scale-105"
                style={{ borderLeftColor: getLangColor(lang) }}
              >
                {lang}
              </Badge>
            ))}
          </div>
        )}

        {/* File summary */}
        <div className="flex flex-wrap gap-3 text-xs text-muted">
          {createdCount > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0 animate-glow-pulse" />
              {createdCount} created
            </span>
          )}
          {editedCount > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
              {editedCount} edited
            </span>
          )}
          {deletedCount > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
              {deletedCount} deleted
            </span>
          )}
          {renamedCount > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-violet-400 shrink-0" />
              {renamedCount} renamed
            </span>
          )}
          {viewedCount > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: '#8b8fa8' }} />
              {viewedCount} viewed
            </span>
          )}
        </div>

        {/* File list */}
        {topFiles.length > 0 && (
          <ul className="space-y-0.5 pt-2 border-t border-border stagger">
            {topFiles.map((file) => (
              <li key={file.filePath} className="file-row flex items-center gap-2 text-xs" title={file.filePath}>
                <span
                  className="w-2 h-2 rounded-full shrink-0 transition-transform duration-150 group-hover:scale-110"
                  style={{ background: getLangColor(file.language) }}
                />
                <span className="flex-1 truncate text-muted group-hover:text-text-base transition-colors duration-200">
                  {file.relativePath}
                </span>
                <Badge
                  variant={
                    file.status === 'created' ? 'created' :
                    file.status === 'edited'  ? 'edited'  :
                    file.status === 'deleted' ? 'deleted' :
                    file.status === 'renamed' ? 'renamed' : 'viewed'
                  }
                >
                  {file.status}
                </Badge>
              </li>
            ))}
            {allFiles.length > 5 && (
              <li className="text-xs text-muted/50 pt-1 text-center hover:text-accent-light transition-colors">
                +{allFiles.length - 5} more — click to view all
              </li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
    </>
  )
}
