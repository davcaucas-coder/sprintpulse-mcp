import api, { route } from '@forge/api';

export interface BlockerIssue {
  key: string;
  summary: string;
  status: string;
  priority: string;
  assignee: string | null;
  assigneeAvatar: string | null;
  dueDate: string | null;
  updatedAt: string;
  daysSinceUpdate: number;
  blockerType: 'high_priority' | 'unassigned' | 'overdue' | 'stale' | 'explicit_blocker';
  blockerReasons: string[];
  url: string;
}

export interface BlockerResult {
  blockers: BlockerIssue[];
  summary: {
    total: number;
    byType: Record<string, number>;
    criticalCount: number;
  };
  generatedAt: string;
}

export async function detectBlockers(
  projectKey: string,
  sprintId?: string
): Promise<BlockerResult> {
  const sprintClause = sprintId ? `sprint = ${sprintId}` : `sprint in openSprints()`;
  const jql = `project = ${projectKey} AND ${sprintClause} AND statusCategory != Done`;

  const res = await api.asApp().requestJira(
    route`/rest/api/3/search?jql=${jql}&maxResults=100&fields=summary,status,priority,assignee,duedate,updated,labels,issuetype`,
    { headers: { Accept: 'application/json' } }
  );

  if (!res.ok) {
    throw new Error(`Jira search failed: ${res.status}`);
  }

  const data = await res.json();
  const issues = data.issues ?? [];
  const now = new Date();

  const blockers: BlockerIssue[] = [];

  for (const issue of issues) {
    const reasons: string[] = [];
    const types: BlockerIssue['blockerType'][] = [];

    const priority = issue.fields?.priority?.name ?? 'Medium';
    const assignee = issue.fields?.assignee;
    const dueDate = issue.fields?.duedate ? new Date(issue.fields.duedate) : null;
    const updated = new Date(issue.fields?.updated ?? now);
    const daysSinceUpdate = Math.floor((now.getTime() - updated.getTime()) / 86400000);
    const labels: string[] = issue.fields?.labels ?? [];
    const statusName = issue.fields?.status?.name ?? '';

    if (priority === 'Highest' || priority === 'Blocker') {
      reasons.push(`Priority: ${priority}`);
      types.push('high_priority');
    }

    if (!assignee) {
      reasons.push('No assignee');
      types.push('unassigned');
    }

    if (dueDate && dueDate < now) {
      const overdueDays = Math.ceil((now.getTime() - dueDate.getTime()) / 86400000);
      reasons.push(`Overdue by ${overdueDays} day${overdueDays > 1 ? 's' : ''}`);
      types.push('overdue');
    }

    if (daysSinceUpdate >= 3) {
      reasons.push(`No activity for ${daysSinceUpdate} days`);
      types.push('stale');
    }

    if (labels.some((l) => l.toLowerCase().includes('blocked') || l.toLowerCase().includes('blocker'))) {
      reasons.push('Labelled as blocked');
      types.push('explicit_blocker');
    }

    if (statusName.toLowerCase().includes('blocked')) {
      reasons.push(`Status: ${statusName}`);
      types.push('explicit_blocker');
    }

    if (reasons.length > 0) {
      blockers.push({
        key: issue.key,
        summary: issue.fields?.summary ?? '',
        status: statusName,
        priority,
        assignee: assignee?.displayName ?? null,
        assigneeAvatar: assignee?.avatarUrls?.['48x48'] ?? null,
        dueDate: issue.fields?.duedate ?? null,
        updatedAt: issue.fields?.updated ?? '',
        daysSinceUpdate,
        blockerType: types[0],
        blockerReasons: reasons,
        url: `https://your-site.atlassian.net/browse/${issue.key}`,
      });
    }
  }

  // Sort: explicit blockers first, then by priority, then stale
  blockers.sort((a, b) => {
    const order = { explicit_blocker: 0, high_priority: 1, overdue: 2, unassigned: 3, stale: 4 };
    return (order[a.blockerType] ?? 5) - (order[b.blockerType] ?? 5);
  });

  const byType: Record<string, number> = {};
  for (const b of blockers) {
    byType[b.blockerType] = (byType[b.blockerType] ?? 0) + 1;
  }

  return {
    blockers,
    summary: {
      total: blockers.length,
      byType,
      criticalCount: blockers.filter((b) =>
        ['explicit_blocker', 'high_priority'].includes(b.blockerType)
      ).length,
    },
    generatedAt: now.toISOString(),
  };
}
