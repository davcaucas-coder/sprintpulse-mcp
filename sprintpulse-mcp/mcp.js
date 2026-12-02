"use strict";
/**
 * MCP HTTP endpoint handler — exposes SprintPulse tools via JSON-RPC 2.0
 * compatible with the Model Context Protocol specification.
 *
 * This webtrigger accepts POST requests with MCP JSON-RPC payloads and
 * returns structured tool results consumable by Kiro, Claude, Rovo, etc.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = handler;
const sprintHealth_1 = require("./sprintHealth");
const blockerDetector_1 = require("./blockerDetector");
const velocityAnalyzer_1 = require("./velocityAnalyzer");
const mcpSchema_1 = require("./mcpSchema");
const sampleData_1 = require("./sampleData");
async function handler(event, _context) {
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
                schema: (0, mcpSchema_1.getMcpSchema)(),
            }),
        };
    }
    let req;
    try {
        req = JSON.parse(event.body ?? '{}');
    }
    catch {
        return errorResponse(null, -32700, 'Parse error', headers);
    }
    if (req.jsonrpc !== '2.0' || !req.method) {
        return errorResponse(req?.id ?? null, -32600, 'Invalid Request', headers);
    }
    try {
        const result = await dispatch(req.method, req.params ?? {});
        const response = { jsonrpc: '2.0', id: req.id, result };
        return { statusCode: 200, headers, body: JSON.stringify(response) };
    }
    catch (err) {
        return errorResponse(req.id, -32000, err.message ?? 'Internal error', headers);
    }
}
async function dispatch(method, params) {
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
            return { tools: (0, mcpSchema_1.getMcpSchema)().tools };
        case 'tools/call': {
            const toolName = params.name;
            const args = (params.arguments ?? {});
            return callTool(toolName, args);
        }
        // ── Direct tool shortcuts (for playground convenience) ──────────────────
        case 'list_sprint_blockers':
            if (useSample)
                return sampleData_1.SAMPLE_DATA.blockers;
            return (0, blockerDetector_1.detectBlockers)(projectKey, params.sprint_id);
        case 'analyze_velocity':
            if (useSample)
                return sampleData_1.SAMPLE_DATA.velocity;
            return (0, velocityAnalyzer_1.analyzeVelocity)(projectKey, params.sprint_count ?? 5);
        case 'generate_status_report':
            if (useSample)
                return { markdown: buildMarkdownReport(sampleData_1.SAMPLE_DATA.sprintHealth, sampleData_1.SAMPLE_DATA.blockers, sampleData_1.SAMPLE_DATA.velocity, params.sprint_name ?? 'Demo Sprint', 'DEMO') };
            const health = await (0, sprintHealth_1.getSprintHealth)(projectKey);
            const blockers = await (0, blockerDetector_1.detectBlockers)(projectKey);
            const velocity = await (0, velocityAnalyzer_1.analyzeVelocity)(projectKey, 5);
            return { markdown: buildMarkdownReport(health, blockers, velocity, params.sprint_name ?? 'Current Sprint', projectKey) };
        case 'create_action_items':
            if (useSample)
                return sampleData_1.SAMPLE_DATA.actionItems;
            const blockersForActions = await (0, blockerDetector_1.detectBlockers)(projectKey);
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
async function callTool(name, args) {
    return dispatch(name, args);
}
function buildMarkdownReport(health, blockers, velocity, sprintName, projectKey) {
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

${blockers.blockers.slice(0, 10).map((b) => `- **${b.key}** ${b.summary} _(${b.blockerReasons.join(', ')})_`).join('\n') || '_No blockers detected_'}

## 📈 Velocity

Trend: ${trendEmoji} ${velocity.trend} | Avg: ${velocity.averageVelocity} pts | Predicted: ${velocity.predictedNextSprint} pts

## 💡 Insights

${health.insights.map((i) => `- ${i}`).join('\n')}

---
_Generated by [SprintPulse MCP](https://marketplace.atlassian.com)_
`;
}
function errorResponse(id, code, message, headers) {
    const body = { jsonrpc: '2.0', id, error: { code, message } };
    return { statusCode: 200, headers, body: JSON.stringify(body) };
}
//# sourceMappingURL=mcp.js.map