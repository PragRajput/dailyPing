import * as vscode from 'vscode';
import { Logger } from './logger';
import { IdleDetector } from './idleDetector';
import { FileContext } from './types';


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

  // file_change (debounced 2s per file, accumulates change count)
  const pendingChangeCounts = new Map<string, number>();
  const flushTimers = new Map<string, ReturnType<typeof setTimeout>>();

  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document.uri.scheme !== 'file' || event.contentChanges.length === 0) return;
      idleDetector.recordActivity();
      const doc = event.document;
      const filePath = doc.uri.fsPath;
      pendingChangeCounts.set(filePath, (pendingChangeCounts.get(filePath) ?? 0) + event.contentChanges.length);
      const existing = flushTimers.get(filePath);
      if (existing) clearTimeout(existing);
      flushTimers.set(filePath, setTimeout(() => {
        const changeCount = pendingChangeCounts.get(filePath) ?? 0;
        pendingChangeCounts.delete(filePath);
        flushTimers.delete(filePath);
        logger.log({
          type: 'file_change',
          timestamp: new Date().toISOString(),
          sessionId,
          filePath,
          language: doc.languageId,
          changeCount,
          ...getFileContext(doc),
        });
      }, 2000));
    })
  );

  // file_delete
  context.subscriptions.push(
    vscode.workspace.onDidDeleteFiles((event) => {
      for (const uri of event.files) {
        if (uri.scheme !== 'file') continue;
        idleDetector.recordActivity();
        logger.log({
          type: 'file_delete',
          timestamp: new Date().toISOString(),
          sessionId,
          filePath: uri.fsPath,
          ...getFileContextFromUri(uri),
        });
      }
    })
  );

  // file_rename
  context.subscriptions.push(
    vscode.workspace.onDidRenameFiles((event) => {
      for (const { oldUri, newUri } of event.files) {
        if (newUri.scheme !== 'file') continue;
        idleDetector.recordActivity();
        const ctx = getFileContextFromUri(newUri);
        logger.log({
          type: 'file_rename',
          timestamp: new Date().toISOString(),
          sessionId,
          oldPath: oldUri.fsPath,
          newPath: newUri.fsPath,
          language: '',
          ...ctx,
        });
      }
    })
  );

  // git_branch — watch for branch changes via VS Code git extension
  try {
    const gitExt = vscode.extensions.getExtension('vscode.git')?.exports;
    const git = gitExt?.getAPI(1);
    if (git) {
      const trackRepo = (repo: any) => {
        let lastBranch = repo.state.HEAD?.name ?? '';
        repo.state.onDidChange(() => {
          const branch = repo.state.HEAD?.name ?? '';
          if (branch && branch !== lastBranch) {
            lastBranch = branch;
            logger.log({
              type: 'git_branch',
              timestamp: new Date().toISOString(),
              sessionId,
              branch,
              workspaceName: repo.rootUri
                ? (vscode.workspace.getWorkspaceFolder(repo.rootUri)?.name ?? vscode.workspace.name ?? 'untitled')
                : (vscode.workspace.name ?? 'untitled'),
            });
          }
        });
      };
      git.repositories.forEach(trackRepo);
      git.onDidOpenRepository(trackRepo);
    }
  } catch {
    // git extension not available — skip silently
  }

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
