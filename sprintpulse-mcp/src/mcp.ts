/**
 * MCP HTTP endpoint handler — exposes SprintPulse tools via JSON-RPC 2.0
 * compatible with the Model Context Protocol specification.
 *
 * This webtrigger accepts POST requests with MCP JSON-RPC payloads and
 * returns structured tool results consumable by Kiro, Claude, Rovo, etc.
 */

import { getSprintHealth } from './sprintHealth';
import { detectBlockers } from './blockerDetector';
import { analyzeVelocity } from './velocityAnalyzer';
import { getMcpSchema } from './mcpSchema';
import { SAMPLE_DATA } from './sampleData';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: string | number;
  method: string;
  params?: Record<string, any>;
}

interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: any;
  error?: { code: number; message: string; data?: any };
}

export async function handler(event: any, _context: any) {
  // Set CORS headers for playground access
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (event.requestContext?.http?.method === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  // Handle capability discovery (GET)
  if (event.requestContext?.http?.method === 'GET') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        name: 'SprintPulse MCP',
        version: '1.0.0',
        description: 'Sprint health, blocker detection, velocity analysis, and report generation for Jira',
        capabilities: { tools: {} },
        schema: getMcpSchema(),
      }),
    };
  }

  let req: JsonRpcRequest;
  try {
    req = JSON.parse(event.body ?? '{}');
  } catch {
    return errorResponse(null, -32700, 'Parse error', headers);
  }

  if (req.jsonrpc !== '2.0' || !req.method) {
    return errorResponse(req?.id ?? null, -32600, 'Invalid Request', headers);
  }

  try {
    const result = await dispatch(req.method, req.params ?? {});
    const response: JsonRpcResponse = { jsonrpc: '2.0', id: req.id, result };
    return { statusCode: 200, headers, body: JSON.stringify(response) };
  } catch (err: any) {
    return errorResponse(req.id, -32000, err.message ?? 'Internal error', headers);
  }
}

async function dispatch(method: string, params: Record<string, any>): Promise<any> {
  const projectKey = params.project_key ?? params.arguments?.project_key;
  const useSample = !projectKey || projectKey === 'DEMO';

  switch (method) {
    // ── MCP protocol methods ────────────────────────────────────────────────
    case 'initialize':
      return {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'sprintpulse-mcp', version: '1.0.0' },
      };

    case 'tools/list':
      return { tools: getMcpSchema().tools };

    case 'tools/call': {
      const toolName = params.name as string;
      const args = (params.arguments ?? {}) as Record<string, any>;
      return callTool(toolName, args);
    }

    // ── Direct tool shortcuts (for playground convenience) ──────────────────
    case 'list_sprint_blockers':
      if (useSample) return SAMPLE_DATA.blockers;
      return detectBlockers(projectKey, params.sprint_id);

    case 'analyze_velocity':
      if (useSample) return SAMPLE_DATA.velocity;
      return analyzeVelocity(projectKey, params.sprint_count ?? 5);

    case 'generate_status_report':
      if (useSample) return { markdown: buildMarkdownReport(SAMPLE_DATA.sprintHealth, SAMPLE_DATA.blockers, SAMPLE_DATA.velocity, params.sprint_name ?? 'Demo Sprint', 'DEMO') };
      const health = await getSprintHealth(projectKey);
      const blockers = await detectBlockers(projectKey);
      const velocity = await analyzeVelocity(projectKey, 5);
      return { markdown: buildMarkdownReport(health, blockers, velocity, params.sprint_name ?? 'Current Sprint', projectKey) };

    case 'create_action_items':
      if (useSample) return SAMPLE_DATA.actionItems;
      const blockersForActions = await detectBlockers(projectKey);
      return {
        action_items: blockersForActions.blockers.map((b) => ({
          issue_key: b.key,
          action: `Resolve: ${b.summary}`,
          priority: b.priority,
          assignee: b.assignee ?? 'Unassigned',
          reasons: b.blockerReasons,
        })),
        generated_at: new Date().toISOString(),
      };

    default:
      throw Object.assign(new Error(`Method not found: ${method}`), { code: -32601 });
  }
}

async function callTool(name: string, args: Record<string, any>): Promise<any> {
  return dispatch(name, args);
}

function buildMarkdownReport(health: any, blockers: any, velocity: any, sprintName: string, projectKey: string): string {
  const now = new Date().toISOString().split('T')[0];
  const trendEmoji = velocity.trend === 'increasing' ? '📈' : velocity.trend === 'decreasing' ? '📉' : '➡️';

  return `# Sprint Status Report — ${sprintName}

**Project:** ${projectKey}  
**Generated:** ${now}  
**Health Score:** ${health.score}/100 (Grade: ${health.grade})

## 📊 Metrics

| Metric | Value |
|--------|-------|
| Total Issues | ${health.metrics.totalIssues} |
| Completion Rate | ${health.metrics.completionRate}% |
| Blockers | ${health.metrics.blockerCount} |
| Unassigned | ${health.metrics.unassignedCount} |
| Overdue | ${health.metrics.overdueCount} |
| Stale (3+ days) | ${health.metrics.staleCount} |

## 🚫 Blockers (${blockers.summary.total})

${blockers.blockers.slice(0, 10).map((b: any) =>
  `- **${b.key}** ${b.summary} _(${b.blockerReasons.join(', ')})_`
).join('\n') || '_No blockers detected_'}

## 📈 Velocity

Trend: ${trendEmoji} ${velocity.trend} | Avg: ${velocity.averageVelocity} pts | Predicted: ${velocity.predictedNextSprint} pts

## 💡 Insights

${health.insights.map((i: string) => `- ${i}`).join('\n')}

---
_Generated by [SprintPulse MCP](https://marketplace.atlassian.com)_
`;
}

function errorResponse(id: string | number | null, code: number, message: string, headers: Record<string, string>) {
  const body: JsonRpcResponse = { jsonrpc: '2.0', id, error: { code, message } };
  return { statusCode: 200, headers, body: JSON.stringify(body) };
}
