import type { DailyPingEvent, FileEvent, FileDeleteEvent, FileRenameEvent } from './logReader';

export interface FileStats {
  filePath: string;
  relativePath: string;
  language: string;
  opens: number;
  saves: number;
  changes: number;
  creates: number;
  deletes: number;
  renames: number;
  status: 'created' | 'edited' | 'viewed' | 'deleted' | 'renamed';
}

export interface ProjectStats {
  workspaceName: string;
  workspaceRoot: string;
  files: Record<string, FileStats>;
  activeSeconds: number;
  firstActivity: string;
  lastActivity: string;
  languages: Record<string, number>;
  gitBranches: string[];
}

export interface DaySummary {
  date: string;
  totalActiveSeconds: number;
  sessionStartTime: string | null;
  projects: Record<string, ProjectStats>;
  timeline: Array<{ timestamp: string; type: string; workspaceName: string }>;
  eventCount: number;
}

export function aggregate(date: string, events: DailyPingEvent[]): DaySummary {
  const projects: Record<string, ProjectStats> = {};
  const timeline: DaySummary['timeline'] = [];

  // Track session timing using active sub-intervals.
  // Each pause closes an interval; each resume opens a new one.
  // This correctly handles multiple pause/resume cycles per session.
  const sessionActiveStart: Record<string, number> = {};
  const sessionIntervals: Record<string, Array<[number, number]>> = {};
  const completedIntervals: Array<[number, number]> = [];
  let firstSessionStart: string | null = null;

  for (const event of events) {
    // Cross-day sessions: session_start is in the previous day's log file.
    // Initialize tracking on first encounter of any event bearing this sessionId.
    const evtSid = (event as any).sessionId as string | undefined;
    if (evtSid && !sessionIntervals[evtSid] && event.type !== 'session_start') {
      sessionIntervals[evtSid] = [];
      sessionActiveStart[evtSid] = Date.parse(event.timestamp);
    }

    if (event.type === 'session_start') {
      const ms = Date.parse(event.timestamp);
      sessionActiveStart[event.sessionId] = ms;
      sessionIntervals[event.sessionId] = [];
      if (!firstSessionStart) firstSessionStart = event.timestamp;
    }

    if (event.type === 'session_pause') {
      const activeStart = sessionActiveStart[event.sessionId];
      if (activeStart !== undefined) {
        sessionIntervals[event.sessionId]?.push([activeStart, Date.parse(event.timestamp)]);
        delete sessionActiveStart[event.sessionId];
      }
    }

    if (event.type === 'session_resume') {
      sessionActiveStart[event.sessionId] = Date.parse(event.timestamp);
    }

    if (event.type === 'session_end') {
      const endMs = Date.parse(event.timestamp);
      const activeStart = sessionActiveStart[event.sessionId];
      if (activeStart !== undefined) {
        sessionIntervals[event.sessionId]?.push([activeStart, endMs]);
        delete sessionActiveStart[event.sessionId];
      }
      const intervals = sessionIntervals[event.sessionId] ?? [];
      completedIntervals.push(...intervals);
      delete sessionIntervals[event.sessionId];
    }

    if (
      event.type === 'file_open' ||
      event.type === 'file_save' ||
      event.type === 'file_change' ||
      event.type === 'file_create'
    ) {
      const fe = event as FileEvent;
      const projectKey = fe.workspaceName;

      if (!projects[projectKey]) {
        projects[projectKey] = {
          workspaceName: fe.workspaceName,
          workspaceRoot: fe.workspaceRoot,
          files: {},
          activeSeconds: 0,
          firstActivity: fe.timestamp,
          lastActivity: fe.timestamp,
          languages: {},
          gitBranches: [],
        };
      }

      const project = projects[projectKey];
      project.lastActivity = fe.timestamp;

      if (!project.files[fe.filePath]) {
        project.files[fe.filePath] = {
          filePath: fe.filePath,
          relativePath: fe.relativePath,
          language: fe.language,
          opens: 0,
          saves: 0,
          changes: 0,
          creates: 0,
          deletes: 0,
          renames: 0,
          status: 'viewed',
        };
        project.languages[fe.language] = (project.languages[fe.language] ?? 0) + 1;
      }

      const fileStat = project.files[fe.filePath];
      if (fe.type === 'file_create') fileStat.creates++;
      if (fe.type === 'file_open') fileStat.opens++;
      if (fe.type === 'file_save') fileStat.saves++;
      if (fe.type === 'file_change') fileStat.changes += fe.changeCount ?? 1;
      if (fileStat.creates > 0) fileStat.status = 'created';
      else if (fileStat.saves > 0 || fileStat.changes > 0) fileStat.status = 'edited';
      else fileStat.status = 'viewed';
    }

    if (event.type === 'file_delete') {
      const de = event as FileDeleteEvent;
      const project = projects[de.workspaceName];
      if (project?.files[de.filePath]) {
        project.files[de.filePath].deletes++;
        project.files[de.filePath].status = 'deleted';
      }
    }

    if (event.type === 'file_rename') {
      const re = event as FileRenameEvent;
      const projectKey = re.workspaceName;
      if (projects[projectKey]) {
        const project = projects[projectKey];
        // Mark old path as renamed
        if (project.files[re.oldPath]) {
          project.files[re.oldPath].renames++;
          project.files[re.oldPath].status = 'renamed';
        }
        // Add new path entry
        project.files[re.newPath] = {
          filePath: re.newPath,
          relativePath: re.relativePath,
          language: re.language,
          opens: 0, saves: 0, changes: 0, creates: 0, deletes: 0, renames: 1,
          status: 'renamed',
        };
      }
    }

    if (event.type === 'git_branch') {
      const ge = event as any;
      const project = projects[ge.workspaceName];
      if (project && ge.branch && !project.gitBranches.includes(ge.branch)) {
        project.gitBranches.push(ge.branch);
      }
    }

    timeline.push({
      timestamp: event.timestamp,
      type: event.type,
      workspaceName: 'workspaceName' in event ? (event as FileEvent).workspaceName : '',
    });
  }

  // Sessions still open (VS Code still running during today's summary)
  const today = new Date().toISOString().slice(0, 10);
  if (date === today) {
    const now = Date.now();
    for (const [sessionId, intervals] of Object.entries(sessionIntervals)) {
      // Flush already-closed sub-intervals
      completedIntervals.push(...intervals);
      // If currently active (not paused), close it at now
      const activeStart = sessionActiveStart[sessionId];
      if (activeStart !== undefined) {
        completedIntervals.push([activeStart, now]);
      }
    }
  }

  // Merge overlapping intervals to avoid double-counting
  completedIntervals.sort((a, b) => a[0] - b[0]);
  let totalActiveMs = 0;
  let mergeStart = -1, mergeEnd = -1;
  for (const [s, e] of completedIntervals) {
    if (s > mergeEnd) {
      if (mergeEnd !== -1) totalActiveMs += mergeEnd - mergeStart;
      mergeStart = s; mergeEnd = e;
    } else {
      mergeEnd = Math.max(mergeEnd, e);
    }
  }
  if (mergeEnd !== -1) totalActiveMs += mergeEnd - mergeStart;

  // Compute per-project active seconds from first/last activity
  for (const project of Object.values(projects)) {
    const durationMs = Date.parse(project.lastActivity) - Date.parse(project.firstActivity);
    project.activeSeconds = Math.max(0, Math.round(durationMs / 1000));
  }

  return {
    date,
    totalActiveSeconds: Math.max(0, Math.round(totalActiveMs / 1000)),
    sessionStartTime: firstSessionStart,
    projects,
    timeline,
    eventCount: events.length,
  };
}
