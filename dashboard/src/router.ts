import { Router } from 'express';
import type { Request, Response } from 'express';

type DateParam = Request<{ date: string }>;
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { readEvents, listAvailableDates } from './logReader';
import { aggregate } from './aggregator';
import { generateSummary } from './summarizer';

const SUMMARIES_DIR = path.join(os.homedir(), '.dailyping', 'summaries');
fs.mkdirSync(SUMMARIES_DIR, { recursive: true });

function summaryPath(date: string) {
  return path.join(SUMMARIES_DIR, `${date}.json`);
}

function loadSavedSummary(date: string): { summary: string; generatedAt: string } | null {
  try {
    return JSON.parse(fs.readFileSync(summaryPath(date), 'utf8'));
  } catch {
    return null;
  }
}

function saveSummary(date: string, summary: string) {
  fs.writeFileSync(summaryPath(date), JSON.stringify({ summary, generatedAt: new Date().toISOString() }));
}

export const router = Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const summaryInFlight = new Set<string>();

router.get('/api/dates', (_req: Request, res: Response) => {
  res.json({ dates: listAvailableDates() });
});

router.get('/api/summary/:date', (req: DateParam, res: Response) => {
  const { date } = req.params;
  if (!DATE_RE.test(date)) {
    res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    return;
  }
  const events = readEvents(date);
  const summary = aggregate(date, events);
  res.json(summary);
});

router.get('/api/events/:date', (req: DateParam, res: Response) => {
  const { date } = req.params;
  if (!DATE_RE.test(date)) {
    res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    return;
  }
  res.json({ events: readEvents(date) });
});

router.get('/api/saved-summary/:date', (req: DateParam, res: Response) => {
  const { date } = req.params;
  if (!DATE_RE.test(date)) {
    res.status(400).json({ error: 'Invalid date format.' });
    return;
  }
  const saved = loadSavedSummary(date);
  if (!saved) {
    res.status(404).json({ error: 'No saved summary for this date.' });
    return;
  }
  res.json(saved);
});

router.post('/api/summarize/:date', async (req: DateParam, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY not set in .env file.' });
    return;
  }
  const { date } = req.params;
  if (!DATE_RE.test(date)) {
    res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    return;
  }
  if (summaryInFlight.has(date)) {
    res.status(409).json({ error: 'Summary generation already in progress for this date.' });
    return;
  }
  const events = readEvents(date);
  if (events.length === 0) {
    res.status(404).json({ error: 'No events found for this date. Is the VS Code extension installed and active?' });
    return;
  }
  summaryInFlight.add(date);
  try {
    const summary = aggregate(date, events);
    const text = await generateSummary(summary);
    saveSummary(date, text);
    const saved = loadSavedSummary(date);
    res.json({ summary: text, generatedAt: saved?.generatedAt ?? new Date().toISOString() });
  } catch (err: any) {
    res.status(502).json({ error: `AI summary failed: ${err.message ?? 'Unknown error'}` });
  } finally {
    summaryInFlight.delete(date);
  }
});
