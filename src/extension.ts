import * as vscode from 'vscode';
import { randomUUID } from 'crypto';
import { Logger } from './logger';
import { IdleDetector } from './idleDetector';
import { registerEventListeners } from './eventCollector';

export function activate(context: vscode.ExtensionContext): void {
  const sessionId = randomUUID();
  const logger = new Logger();
  const idleDetector = new IdleDetector(logger, sessionId);

  logger.log({ type: 'session_start', timestamp: new Date().toISOString(), sessionId });

  registerEventListeners(context, logger, idleDetector, sessionId);

  context.subscriptions.push(
    vscode.commands.registerCommand('dailyping.openDashboard', () => {
      vscode.env.openExternal(vscode.Uri.parse('http://localhost:3847'));
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('dailyping.showStatus', () => {
      vscode.window.showInformationMessage(
        'dailyPing is tracking your activity. Open the dashboard at http://localhost:3847'
      );
    })
  );

  context.subscriptions.push({
    dispose() {
      idleDetector.dispose();
      logger.log({ type: 'session_end', timestamp: new Date().toISOString(), sessionId });
    },
  });
}

export function deactivate(): void {}
