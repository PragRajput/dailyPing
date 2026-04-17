import { GoogleGenAI } from '@google/genai';
import type { DaySummary } from './aggregator';

function formatProjectData(summary: DaySummary): string {
  const lines: string[] = [];

  for (const [projectName, stats] of Object.entries(summary.projects)) {
    const fileCount = Object.keys(stats.files).length;
    const topFiles = Object.values(stats.files)
      .sort((a, b) => (b.saves + b.changes) - (a.saves + a.changes))
      .slice(0, 8)
      .map((f) => `    - ${f.relativePath} (${f.saves} saves, ${f.changes} changes, lang: ${f.language})`)
      .join('\n');

    const langs = Object.entries(stats.languages)
      .sort(([, a], [, b]) => b - a)
      .map(([l, n]) => `${l}(${n})`)
      .join(', ');

    const hours = Math.round(stats.activeSeconds / 3600 * 10) / 10;

    lines.push(`Project: ${projectName}`);
    lines.push(`  Span: ${hours} hours`);
    lines.push(`  Files touched: ${fileCount}`);
    lines.push(`  Languages: ${langs}`);
    lines.push(`  Most-edited files:\n${topFiles}`);
  }

  return lines.join('\n');
}

export async function generateSummary(summary: DaySummary): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';

  const projectData = formatProjectData(summary);
  const totalHours = Math.round(summary.totalActiveSeconds / 3600 * 10) / 10;

  const prompt = `You are helping a developer write their daily standup update.

Here is their activity data for ${summary.date}:
Total active coding time: ${totalHours} hours
Projects worked on: ${Object.keys(summary.projects).join(', ')}

${projectData}

Write a concise, first-person standup-style summary of what they worked on today.
Infer likely tasks from file names and languages (e.g. "server.ts" → "worked on the server", "auth.ts" → "worked on authentication").
Use phrases like "worked on", "built", "fixed", "updated", "refactored".
Keep it to 3-5 sentences. Sound natural, like a developer speaking in a team standup.
Do not mention raw numbers of saves or changes.`;

  const response = await ai.models.generateContent({ model, contents: prompt });
  return response.text ?? 'Unable to generate summary.';
}
