import Anthropic from '@anthropic-ai/sdk';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import * as googleCal from '../adapters/calendar/google.js';
import * as notion    from '../adapters/pmt/notion.js';
import * as slack     from '../adapters/chat/slack.js';

const __dir = dirname(fileURLToPath(import.meta.url));
const PROMPT_PATH = join(__dir, '../prompts/daily-briefing.md');

export async function generateMorningBriefing(env) {
  const today = new Date();

  // 1. Pull data (read-only)
  const [events, tasks] = await Promise.all([
    googleCal.listEventsToday({ accessToken: env.GOOGLE_CAL_TOKEN }),
    notion.listOpenTasks({ token: env.NOTION_TOKEN }, env.NOTION_TASKS_DB_ID),
  ]);

  // 2. Build prompt
  const template = await readFile(PROMPT_PATH, 'utf-8');
  const prompt = template
    .replace('{{DATE}}',     today.toDateString())
    .replace('{{TIMEZONE}}', env.USER_TZ || 'Europe/Berlin')
    .replace('{{EVENTS}}',   formatEvents(events)  || '(keine Termine)')
    .replace('{{TASKS}}',    formatTasks(tasks)     || '(keine offenen Tasks)');

  // 3. Call Claude
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const message = await client.messages.create({
    model:      'claude-sonnet-4-6',
    max_tokens: 600,
    system: [{
      type: 'text',
      text: prompt,
      cache_control: { type: 'ephemeral' },  // cache the prompt template
    }],
    messages: [{ role: 'user', content: 'Generate the briefing.' }],
  });
  const briefing = message.content[0].text;

  // 4. Send to Slack
  await slack.sendDM({ token: env.SLACK_BOT_TOKEN }, env.SLACK_USER_ID, briefing);

  return briefing;
}

function formatEvents(events) {
  return events
    .map(e => `- ${fmt(e.start)}–${fmt(e.end)} | ${e.title} | ${e.attendees.length} attendee(s)${e.conferenceUrl ? ' | video call' : ''}`)
    .join('\n');
}

function formatTasks(tasks) {
  return tasks
    .slice(0, 20)
    .map(t => `- [${t.status}] ${t.title} (due: ${t.dueDate ?? '—'}, priority: ${t.priority ?? 'normal'})`)
    .join('\n');
}

function fmt(iso) {
  if (!iso) return '?';
  return new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// CLI: node src/briefing.js
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  generateMorningBriefing(process.env)
    .then(out => console.log(out))
    .catch(e  => { console.error(e.message); process.exit(1); });
}
