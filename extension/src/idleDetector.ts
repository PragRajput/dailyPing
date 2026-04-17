import { Logger } from './logger';

export class IdleDetector {
  private readonly IDLE_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastActivityAt = Date.now();
  private isPaused = false;

  constructor(private readonly logger: Logger, private readonly sessionId: string) {
    this.scheduleIdleCheck();
  }

  recordActivity(): void {
    if (this.isPaused) {
      const idleDurationSeconds = Math.round((Date.now() - this.lastActivityAt) / 1000);
      this.isPaused = false;
      this.logger.log({
        type: 'session_resume',
        timestamp: new Date().toISOString(),
        sessionId: this.sessionId,
        idleDurationSeconds,
      });
    }
    this.lastActivityAt = Date.now();
    this.scheduleIdleCheck();
  }

  private scheduleIdleCheck(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => this.checkIdle(), this.IDLE_THRESHOLD_MS);
  }

  private checkIdle(): void {
    if (Date.now() - this.lastActivityAt >= this.IDLE_THRESHOLD_MS && !this.isPaused) {
      this.isPaused = true;
      this.logger.log({
        type: 'session_pause',
        timestamp: new Date().toISOString(),
        sessionId: this.sessionId,
      });
    }
  }

  dispose(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
  }
}
