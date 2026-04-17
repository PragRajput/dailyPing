import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

export type EventType =
  | 'session_start' | 'session_end' | 'session_pause' | 'session_resume'
  | 'file_open' | 'file_save' | 'file_change' | 'file_create'
  | 'file_delete' | 'file_rename' | 'git_branch' | 'workspace_change';

export interface BaseEvent {
  type: EventType;
  timestamp: string;
  sessionId: string;
}

export interface FileEvent extends BaseEvent {
  type: 'file_open' | 'file_save' | 'file_change' | 'file_create';
  filePath: string;
  relativePath: string;
  language: string;
  workspaceName: string;
  workspaceRoot: string;
  changeCount?: number;
}

export interface FileDeleteEvent extends BaseEvent {
  type: 'file_delete';
  filePath: string;
  relativePath: string;
  workspaceName: string;
  workspaceRoot: string;
}

export interface FileRenameEvent extends BaseEvent {
  type: 'file_rename';
  oldPath: string;
  newPath: string;
  relativePath: string;
  language: string;
  workspaceName: string;
  workspaceRoot: string;
}

export interface GitBranchEvent extends BaseEvent {
  type: 'git_branch';
  branch: string;
  workspaceName: string;
}

export interface WorkspaceChangeEvent extends BaseEvent {
  type: 'workspace_change';
  added: string[];
  removed: string[];
}

export interface SessionEvent extends BaseEvent {
  type: 'session_start' | 'session_end' | 'session_pause' | 'session_resume';
  idleDurationSeconds?: number;
}

export type DailyPingEvent = FileEvent | FileDeleteEvent | FileRenameEvent | GitBranchEvent | WorkspaceChangeEvent | SessionEvent;

const LOG_DIR = path.join(os.homedir(), '.dailyping', 'logs');

export function readEvents(date: string): DailyPingEvent[] {
  const filePath = path.join(LOG_DIR, `${date}.jsonl`);
  if (!fs.existsSync(filePath)) return [];

  const raw = fs.readFileSync(filePath, 'utf8');
  const events: DailyPingEvent[] = [];

  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      events.push(JSON.parse(trimmed) as DailyPingEvent);
    } catch {
      // Corrupt/partial line — skip silently
    }
  }

  return events;
}

export function listAvailableDates(): string[] {
  if (!fs.existsSync(LOG_DIR)) return [];
  return fs
    .readdirSync(LOG_DIR)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f))
    .map((f) => f.replace('.jsonl', ''))
    .sort()
    .reverse();
}
