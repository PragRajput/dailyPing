import { useEffect } from 'react'
import { X, GitBranch } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { ProjectStats } from '@/types'
import { formatDuration, getLangColor } from '@/lib/helpers'

interface ProjectModalProps {
  name: string
  stats: ProjectStats
  onClose: () => void
}

const STATUS_ORDER: Record<string, number> = { created: 0, deleted: 1, renamed: 2, edited: 3, viewed: 4 }

export function ProjectModal({ name, stats, onClose }: ProjectModalProps) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const allFiles = Object.values(stats.files).sort((a, b) => {
    const statusDiff = (STATUS_ORDER[a.status] ?? 5) - (STATUS_ORDER[b.status] ?? 5)
    if (statusDiff !== 0) return statusDiff
    return (b.saves + b.changes) - (a.saves + a.changes)
  })

  const createdCount = allFiles.filter(f => f.status === 'created').length
  const editedCount  = allFiles.filter(f => f.status === 'edited').length
  const deletedCount = allFiles.filter(f => f.status === 'deleted').length
  const renamedCount = allFiles.filter(f => f.status === 'renamed').length
  const viewedCount  = allFiles.length - createdCount - editedCount - deletedCount - renamedCount

  const topLangs = Object.entries(stats.languages).sort(([, a], [, b]) => b - a)

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      {/* Panel */}
      <div
        className="bg-surface border border-border rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-border shrink-0">
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold text-text-base truncate">{name}</h2>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-muted">
              <span className="text-green-400 font-medium">{formatDuration(stats.activeSeconds)}</span>
              <span>{allFiles.length} files</span>
              {stats.gitBranches?.length > 0 && (
                <span className="flex items-center gap-1 text-pink-400">
                  <GitBranch className="w-3 h-3" />
                  {stats.gitBranches.join(' → ')}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted hover:text-text-base transition-colors shrink-0 p-1 rounded hover:bg-white/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stats row */}
        <div className="flex flex-wrap gap-4 px-5 py-3 border-b border-border shrink-0 text-xs">
          {createdCount > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-400" />{createdCount} created</span>}
          {editedCount  > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-400" />{editedCount} edited</span>}
          {deletedCount > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-400" />{deletedCount} deleted</span>}
          {renamedCount > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-violet-400" />{renamedCount} renamed</span>}
          {viewedCount  > 0 && <span className="flex items-center gap-1.5 text-muted"><span className="w-2 h-2 rounded-full bg-muted/40" />{viewedCount} viewed</span>}
        </div>

        {/* Languages */}
        {topLangs.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-5 py-3 border-b border-border shrink-0">
            {topLangs.map(([lang, count]) => (
              <Badge key={lang} variant="lang" className="border-l-[3px]" style={{ borderLeftColor: getLangColor(lang) }}>
                {lang} <span className="ml-1 opacity-60">{count}</span>
              </Badge>
            ))}
          </div>
        )}

        {/* File list — scrollable */}
        <div className="overflow-y-auto flex-1 px-5 py-3">
          <ul className="space-y-1">
            {allFiles.map((file) => (
              <li key={file.filePath} className="file-row flex items-center gap-2 text-xs py-1.5" title={file.filePath}>
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: getLangColor(file.language) }}
                />
                <span className="flex-1 truncate text-muted hover:text-text-base transition-colors">
                  {file.relativePath}
                </span>
                <div className="flex items-center gap-2 shrink-0 text-muted/60">
                  {file.saves > 0 && <span>{file.saves}s</span>}
                  {file.changes > 0 && <span>{file.changes}c</span>}
                </div>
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
          </ul>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-border shrink-0 flex justify-between items-center text-xs text-muted">
          <span>First activity {new Date(stats.firstActivity).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          <span>Last activity {new Date(stats.lastActivity).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>
    </div>
  )
}
