export type EventType =
  | 'session_start'
  | 'session_end'
  | 'session_pause'
  | 'session_resume'
  | 'file_open'
  | 'file_save'
  | 'file_change'
  | 'file_create'
  | 'file_delete'
  | 'file_rename'
  | 'git_branch'
  | 'workspace_change';

export interface BaseEvent {
  type: EventType;
  timestamp: string;
  sessionId: string;
}

export interface SessionStartEvent extends BaseEvent {
  type: 'session_start';
}

export interface SessionEndEvent extends BaseEvent {
  type: 'session_end';
}

export interface SessionPauseEvent extends BaseEvent {
  type: 'session_pause';
}

export interface SessionResumeEvent extends BaseEvent {
  type: 'session_resume';
  idleDurationSeconds: number;
}

export interface FileContext {
  workspaceName: string;
  workspaceRoot: string;
  relativePath: string;
}

export interface FileOpenEvent extends BaseEvent, FileContext {
  type: 'file_open';
  filePath: string;
  language: string;
}

export interface FileCreateEvent extends BaseEvent, FileContext {
  type: 'file_create';
  filePath: string;
  language: string;
}

export interface FileSaveEvent extends BaseEvent, FileContext {
  type: 'file_save';
  filePath: string;
  language: string;
}

export interface FileChangeEvent extends BaseEvent, FileContext {
  type: 'file_change';
  filePath: string;
  language: string;
  changeCount: number;
}

export interface FileDeleteEvent extends BaseEvent, FileContext {
  type: 'file_delete';
  filePath: string;
}

export interface FileRenameEvent extends BaseEvent, FileContext {
  type: 'file_rename';
  oldPath: string;
  newPath: string;
  language: string;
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

export type DailyPingEvent =
  | SessionStartEvent
  | SessionEndEvent
  | SessionPauseEvent
  | SessionResumeEvent
  | FileOpenEvent
  | FileCreateEvent
  | FileSaveEvent
  | FileChangeEvent
  | FileDeleteEvent
  | FileRenameEvent
  | GitBranchEvent
  | WorkspaceChangeEvent;
