// Slack adapter
// Docs: https://api.slack.com/methods/chat.postMessage
// Env:  SLACK_BOT_TOKEN (scopes: chat:write, im:write), SLACK_USER_ID

export async function sendDM(auth, userId, message) {
  const res = await fetch('https://slack.com/api/chat.postMessage', {
    method: 'POST',
    headers: {
      Authorization:  `Bearer ${auth.token}`,
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify({ channel: userId, text: message, mrkdwn: true }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Slack API error: ${data.error}`);
  return { ok: true, ts: data.ts };
}
