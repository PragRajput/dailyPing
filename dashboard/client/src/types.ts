export interface FileStats {
  filePath: string
  relativePath: string
  language: string
  opens: number
  saves: number
  changes: number
  creates: number
  deletes: number
  renames: number
  status: 'created' | 'edited' | 'viewed' | 'deleted' | 'renamed'
}

export interface ProjectStats {
  workspaceName: string
  workspaceRoot: string
  files: Record<string, FileStats>
  activeSeconds: number
  firstActivity: string
  lastActivity: string
  languages: Record<string, number>
  gitBranches: string[]
}

export interface DaySummary {
  date: string
  totalActiveSeconds: number
  sessionStartTime: string | null
  projects: Record<string, ProjectStats>
  timeline: Array<{ timestamp: string; type: string; workspaceName: string }>
  eventCount: number
}
