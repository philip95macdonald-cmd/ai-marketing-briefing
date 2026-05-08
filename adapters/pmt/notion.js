// Notion adapter
// Docs: https://developers.notion.com/reference/post-database-query
// Env:  NOTION_TOKEN, NOTION_TASKS_DB_ID
//
// Expected database properties: Name (title), Status (status), Priority (select), Due (date)
// Adjust property names in normalize() if your DB uses different names.

export async function listOpenTasks(auth, databaseId) {
  const res = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
    method: 'POST',
    headers: {
      Authorization:    `Bearer ${auth.token}`,
      'Notion-Version': '2022-06-28',
      'Content-Type':   'application/json',
    },
    body: JSON.stringify({
      filter: {
        and: [
          { property: 'Status', status: { does_not_equal: 'Done' } },
          { property: 'Status', status: { does_not_equal: 'Cancelled' } },
        ],
      },
      sorts: [
        { property: 'Due',      direction: 'ascending' },
        { property: 'Priority', direction: 'ascending' },
      ],
      page_size: 50,
    }),
  });
  if (!res.ok) throw new Error(`Notion API ${res.status}: ${await res.text()}`);

  const data = await res.json();
  return (data.results || []).map(normalize);
}

function normalize(page) {
  const p = page.properties || {};
  return {
    id:       page.id,
    title:    extractText(p['Name'] ?? p['Title']),
    status:   mapStatus(p['Status']?.status?.name),
    priority: mapPriority(p['Priority']?.select?.name),
    dueDate:  p['Due']?.date?.start ?? null,
    url:      page.url,
  };
}

function extractText(prop) {
  if (!prop) return '(untitled)';
  if (Array.isArray(prop.title))     return prop.title.map(t => t.plain_text).join('');
  if (Array.isArray(prop.rich_text)) return prop.rich_text.map(t => t.plain_text).join('');
  return '(untitled)';
}

function mapStatus(s) {
  const map = {
    'Not started': 'todo', 'To Do': 'todo', 'Backlog': 'todo',
    'In progress': 'in_progress', 'In Progress': 'in_progress',
    'Review': 'review', 'In Review': 'review',
    'Done': 'done', 'Completed': 'done',
    'Cancelled': 'cancelled', 'Canceled': 'cancelled',
  };
  return map[s] || 'todo';
}

function mapPriority(p) {
  const map = { 'Low': 'low', 'Medium': 'medium', 'High': 'high', 'Critical': 'critical', 'Urgent': 'critical' };
  return map[p] || null;
}
