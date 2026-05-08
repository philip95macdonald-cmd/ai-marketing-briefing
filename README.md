# ai-marketing-briefing

Every morning at 07:30: pulls your Google Calendar and Notion task list, sends a prioritised briefing to Slack via Claude.

No dashboards to open. No context-switching. The briefing lands in your DMs before the first standup.

```
Google Calendar ─┐
                  ├─▶ Claude (claude-sonnet-4-6) ─▶ Slack DM
Notion Tasks    ─┘
```

## What the briefing looks like

> **Heute fokussieren** — Campaign-Brief für Q3-Launch fertigstellen (Deadline morgen), SEA-Budget-Review vorbereiten.
>
> **Zeitkritisch** — "Landingpage Copy" ist seit gestern überfällig.
>
> **Meeting-Prep** — 10:00 Jour Fixe (4 Personen, kein Agenda-Doc gesetzt). 14:00–16:00 back-to-back, davor Puffer einplanen.
>
> **Morgen** — Kein Pflichttermin vor 11:00, guter Slot für Deep Work.

## Setup

**1. Clone and install**
```bash
git clone https://github.com/philip95macdonald-cmd/ai-marketing-briefing
cd ai-marketing-briefing
npm install
```

**2. Configure**
```bash
cp .env.example .env
# Fill in your tokens (see comments in .env.example)
```

**3. Test locally**
```bash
node src/briefing.js
```

**4. Schedule via GitHub Actions**

Add these as repository secrets (Settings → Secrets → Actions):

| Secret | Where to get it |
|---|---|
| `ANTHROPIC_API_KEY` | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| `GOOGLE_CAL_TOKEN` | [Google Cloud Console](https://developers.google.com/calendar/api/quickstart/nodejs) |
| `NOTION_TOKEN` | [Notion Integrations](https://www.notion.so/my-integrations) |
| `NOTION_TASKS_DB_ID` | The 32-char ID from your database URL |
| `SLACK_BOT_TOKEN` | [api.slack.com/apps](https://api.slack.com/apps) → OAuth & Permissions |
| `SLACK_USER_ID` | Your Slack member ID (Profile → ··· → Copy member ID) |

The workflow runs Mon–Fri at 07:30 CET. Trigger manually anytime via Actions → "Daily Marketing Briefing" → Run workflow.

## Adapters

Swap any adapter without touching `src/briefing.js`:

| Slot | Current | Alternatives |
|---|---|---|
| Calendar | Google Calendar | Outlook (MS Graph), CalDAV |
| Tasks | Notion | Linear, Asana, Trello (any API) |
| Chat | Slack | Teams, Discord, Telegram |
| LLM | Claude Sonnet | Any model via same interface |

Each adapter is a single file under `adapters/` with one exported function. See the `_interface.md` comments in each directory.

## Notion database setup

The adapter expects these properties (rename in `adapters/pmt/notion.js` if yours differ):

| Property | Type |
|---|---|
| Name / Title | Title |
| Status | Status |
| Priority | Select (Low / Medium / High / Critical) |
| Due | Date |

## Google Calendar auth

For a personal cron, get a long-lived OAuth refresh token — here's the quickest path:

1. Go to [Google Cloud Console](https://console.cloud.google.com) → Create a project → Enable **Google Calendar API**
2. Create OAuth 2.0 credentials (type: Desktop app) → download the JSON
3. Run the one-time auth flow:
   ```bash
   node scripts/get-token.js   # opens browser, saves refresh_token to .env
   ```
4. Add `GOOGLE_CAL_TOKEN` (the refresh token) as a GitHub Actions secret — it doesn't expire unless revoked

For a team setup, use a service account with domain-wide delegation instead.

## How to find your Notion database ID

Open your Notion database in a browser. The URL looks like:
```
https://www.notion.so/yourworkspace/abc123def456...?v=...
```
The 32-character string between the last `/` and `?v=` is your `NOTION_TASKS_DB_ID`.
You also need to share the database with your integration: open the database → ··· → Connections → select your integration.

## You know it worked when

- Running `node src/briefing.js` locally prints a briefing to the console (no Slack DM in local mode unless `SLACK_BOT_TOKEN` is set)
- The GitHub Actions workflow shows a green check after its first scheduled run
- The Slack DM arrives in your workspace at 07:30 CET Mon–Fri

## License

MIT
