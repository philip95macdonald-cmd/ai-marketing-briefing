// Google Calendar adapter
// Docs: https://developers.google.com/calendar/api/v3/reference/events/list
// Env:  GOOGLE_CAL_TOKEN (OAuth access token — refresh externally or via service account)

export async function listEventsToday(auth) {
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const end   = new Date(now); end.setHours(23, 59, 59, 999);

  const params = new URLSearchParams({
    timeMin:      start.toISOString(),
    timeMax:      end.toISOString(),
    singleEvents: 'true',
    orderBy:      'startTime',
    maxResults:   '50',
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
    { headers: { Authorization: `Bearer ${auth.accessToken}` } }
  );
  if (!res.ok) throw new Error(`Google Calendar API ${res.status}: ${await res.text()}`);

  const data = await res.json();
  return (data.items || []).filter(e => e.status !== 'cancelled').map(normalize);
}

function normalize(e) {
  return {
    id:            e.id,
    title:         e.summary || '(no title)',
    start:         e.start?.dateTime || e.start?.date,
    end:           e.end?.dateTime   || e.end?.date,
    attendees:     (e.attendees || []).map(a => a.email).filter(Boolean),
    location:      e.location || null,
    conferenceUrl: e.hangoutLink || e.conferenceData?.entryPoints?.[0]?.uri || null,
  };
}
