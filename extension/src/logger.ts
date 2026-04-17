import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { DailyPingEvent } from './types';

function getLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export class Logger {
  private readonly baseDir: string;

  constructor() {
    this.baseDir = path.join(os.homedir(), '.dailyping', 'logs');
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  private getLogPath(): string {
    return path.join(this.baseDir, `${getLocalDateString()}.jsonl`);
  }

  log(event: DailyPingEvent): void {
    const line = JSON.stringify(event) + '\n';
    try {
      fs.appendFileSync(this.getLogPath(), line);
    } catch (err: any) {
      console.error('[dailyPing] Failed to write log:', err.message);
    }
  }
}
