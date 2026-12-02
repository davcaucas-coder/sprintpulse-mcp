import api, { route } from '@forge/api';

export interface SprintVelocity {
  sprintId: string;
  sprintName: string;
  committed: number;
  completed: number;
  completionRate: number;
  startDate: string;
  endDate: string;
}

export interface VelocityResult {
  sprints: SprintVelocity[];
  averageVelocity: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  predictedNextSprint: number;
  insights: string[];
}

export async function analyzeVelocity(
  projectKey: string,
  sprintCount: number = 5
): Promise<VelocityResult> {
  // Find board
  const boardRes = await api
    .asApp()
    .requestJira(route`/rest/agile/1.0/board?projectKeyOrId=${projectKey}&type=scrum`, {
      headers: { Accept: 'application/json' },
    });

  if (!boardRes.ok) throw new Error(`Board fetch failed: ${boardRes.status}`);
  const boardData = await boardRes.json();
  const boardId = boardData.values?.[0]?.id;
  if (!boardId) throw new Error('No board found');

  // Get closed sprints
  const sprintRes = await api
    .asApp()
    .requestJira(
      route`/rest/agile/1.0/board/${boardId}/sprint?state=closed&maxResults=${sprintCount}`,
      { headers: { Accept: 'application/json' } }
    );

  if (!sprintRes.ok) throw new Error(`Sprint fetch failed: ${sprintRes.status}`);
  const sprintData = await sprintRes.json();
  const sprints = (sprintData.values ?? []).slice(-sprintCount);

  if (sprints.length === 0) {
    return {
      sprints: [],
      averageVelocity: 0,
      trend: 'stable',
      predictedNextSprint: 0,
      insights: ['No completed sprints found — velocity data will appear after your first sprint closes.'],
    };
  }

  // For each sprint, get story points
  const velocities: SprintVelocity[] = await Promise.all(
    sprints.map(async (sprint: any) => {
      const issuesRes = await api
        .asApp()
        .requestJira(
          route`/rest/agile/1.0/sprint/${sprint.id}/issue?maxResults=100&fields=story_points,status,customfield_10016`,
          { headers: { Accept: 'application/json' } }
        );

      let committed = 0;
      let completed = 0;

      if (issuesRes.ok) {
        const issueData = await issuesRes.json();
        for (const issue of issueData.issues ?? []) {
          const pts = issue.fields?.customfield_10016 ?? issue.fields?.story_points ?? 1;
          committed += pts;
          if (issue.fields?.status?.statusCategory?.key === 'done') {
            completed += pts;
          }
        }
      }

      return {
        sprintId: String(sprint.id),
        sprintName: sprint.name,
        committed,
        completed,
        completionRate: committed > 0 ? Math.round((completed / committed) * 100) : 0,
        startDate: sprint.startDate ?? '',
        endDate: sprint.endDate ?? '',
      };
    })
  );

  const completedVelocities = velocities.map((v) => v.completed);
  const avg =
    completedVelocities.reduce((a, b) => a + b, 0) / (completedVelocities.length || 1);

  // Trend: compare first half vs second half
  const half = Math.floor(completedVelocities.length / 2);
  const firstHalf = completedVelocities.slice(0, half);
  const secondHalf = completedVelocities.slice(half);
  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / (firstHalf.length || 1);
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / (secondHalf.length || 1);

  let trend: VelocityResult['trend'] = 'stable';
  if (secondAvg > firstAvg * 1.1) trend = 'increasing';
  else if (secondAvg < firstAvg * 0.9) trend = 'decreasing';

  // Predict next sprint (weighted moving average)
  const weights = completedVelocities.map((_, i) => i + 1);
  const weightedSum = completedVelocities.reduce((acc, v, i) => acc + v * weights[i], 0);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const predicted = Math.round(weightedSum / (totalWeight || 1));

  const insights: string[] = [];
  if (trend === 'increasing') insights.push('Velocity is trending upward — team is gaining momentum');
  if (trend === 'decreasing') insights.push('Velocity is declining — consider a team retrospective');
  if (avg > 0) insights.push(`Average velocity: ${Math.round(avg)} story points per sprint`);
  insights.push(`Predicted next sprint: ${predicted} story points`);

  return {
    sprints: velocities,
    averageVelocity: Math.round(avg),
    trend,
    predictedNextSprint: predicted,
    insights,
  };
}
