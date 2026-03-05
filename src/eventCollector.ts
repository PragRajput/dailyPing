import * as vscode from 'vscode';
import { Logger } from './logger';
import { IdleDetector } from './idleDetector';
import { FileContext } from './types';

function debounce<T extends (...args: any[]) => void>(fn: T, delayMs: number): T {
  let timer: ReturnType<typeof setTimeout>;
  return ((...args: any[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  }) as T;
}

function getFileContext(document: vscode.TextDocument): FileContext {
  const folder = vscode.workspace.getWorkspaceFolder(document.uri);
  return {
    workspaceName: folder?.name ?? vscode.workspace.name ?? 'untitled',
    workspaceRoot: folder?.uri.fsPath ?? '',
    relativePath: folder
      ? vscode.workspace.asRelativePath(document.uri, false)
      : document.uri.fsPath,
  };
}

function getFileContextFromUri(uri: vscode.Uri): FileContext {
  const folder = vscode.workspace.getWorkspaceFolder(uri);
  return {
    workspaceName: folder?.name ?? vscode.workspace.name ?? 'untitled',
    workspaceRoot: folder?.uri.fsPath ?? '',
    relativePath: folder
      ? vscode.workspace.asRelativePath(uri, false)
      : uri.fsPath,
  };
}

export function registerEventListeners(
  context: vscode.ExtensionContext,
  logger: Logger,
  idleDetector: IdleDetector,
  sessionId: string
): void {
  // file_create
  context.subscriptions.push(
    vscode.workspace.onDidCreateFiles((event) => {
      for (const uri of event.files) {
        if (uri.scheme !== 'file') continue;
        idleDetector.recordActivity();
        logger.log({
          type: 'file_create',
          timestamp: new Date().toISOString(),
          sessionId,
          filePath: uri.fsPath,
          language: '',
          ...getFileContextFromUri(uri),
        });
      }
    })
  );

  // file_open
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((doc) => {
      if (doc.uri.scheme !== 'file') return;
      idleDetector.recordActivity();
      logger.log({
        type: 'file_open',
        timestamp: new Date().toISOString(),
        sessionId,
        filePath: doc.uri.fsPath,
        language: doc.languageId,
        ...getFileContext(doc),
      });
    })
  );

  // file_save
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((doc) => {
      if (doc.uri.scheme !== 'file') return;
      idleDetector.recordActivity();
      logger.log({
        type: 'file_save',
        timestamp: new Date().toISOString(),
        sessionId,
        filePath: doc.uri.fsPath,
        language: doc.languageId,
        ...getFileContext(doc),
      });
    })
  );

  // file_change (debounced 2s, accumulates change count)
  const pendingChangeCounts = new Map<string, number>();
  const flushChange = debounce((doc: vscode.TextDocument, changeCount: number) => {
    if (doc.uri.scheme !== 'file') return;
    logger.log({
      type: 'file_change',
      timestamp: new Date().toISOString(),
      sessionId,
      filePath: doc.uri.fsPath,
      language: doc.languageId,
      changeCount,
      ...getFileContext(doc),
    });
    pendingChangeCounts.delete(doc.uri.fsPath);
  }, 2000);

  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document.uri.scheme !== 'file' || event.contentChanges.length === 0) return;
      idleDetector.recordActivity();
      const filePath = event.document.uri.fsPath;
      const current = pendingChangeCounts.get(filePath) ?? 0;
      pendingChangeCounts.set(filePath, current + event.contentChanges.length);
      flushChange(event.document, pendingChangeCounts.get(filePath)!);
    })
  );

  // workspace_change
  context.subscriptions.push(
    vscode.workspace.onDidChangeWorkspaceFolders((event) => {
      idleDetector.recordActivity();
      logger.log({
        type: 'workspace_change',
        timestamp: new Date().toISOString(),
        sessionId,
        added: event.added.map((f) => f.uri.fsPath),
        removed: event.removed.map((f) => f.uri.fsPath),
      });
    })
  );
}
