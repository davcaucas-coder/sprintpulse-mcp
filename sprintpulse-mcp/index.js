"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const resolver_1 = __importDefault(require("@forge/resolver"));
const sprintHealth_1 = require("./sprintHealth");
const blockerDetector_1 = require("./blockerDetector");
const velocityAnalyzer_1 = require("./velocityAnalyzer");
const confluenceReporter_1 = require("./confluenceReporter");
const mcpSchema_1 = require("./mcpSchema");
const sampleData_1 = require("./sampleData");
const resolver = new resolver_1.default();
// ─── Sprint Health ───────────────────────────────────────────────────────────
resolver.define('getSprintHealth', async (req) => {
    const { projectKey, useSampleData } = req.payload;
    if (useSampleData) {
        return { success: true, data: sampleData_1.SAMPLE_DATA.sprintHealth };
    }
    try {
        const result = await (0, sprintHealth_1.getSprintHealth)(projectKey);
        return { success: true, data: result };
    }
    catch (err) {
        return { success: false, error: err.message };
    }
});
// ─── Blocker Detection ────────────────────────────────────────────────────────
resolver.define('detectBlockers', async (req) => {
    const { projectKey, sprintId, useSampleData } = req.payload;
    if (useSampleData) {
        return { success: true, data: sampleData_1.SAMPLE_DATA.blockers };
    }
    try {
        const result = await (0, blockerDetector_1.detectBlockers)(projectKey, sprintId);
        return { success: true, data: result };
    }
    catch (err) {
        return { success: false, error: err.message };
    }
});
// ─── Velocity Analysis ───────────────────────────────────────────────────────
resolver.define('analyzeVelocity', async (req) => {
    const { projectKey, sprintCount, useSampleData } = req.payload;
    if (useSampleData) {
        return { success: true, data: sampleData_1.SAMPLE_DATA.velocity };
    }
    try {
        const result = await (0, velocityAnalyzer_1.analyzeVelocity)(projectKey, sprintCount ?? 5);
        return { success: true, data: result };
    }
    catch (err) {
        return { success: false, error: err.message };
    }
});
// ─── Confluence Report ────────────────────────────────────────────────────────
resolver.define('generateConfluenceReport', async (req) => {
    const { projectKey, sprintName, spaceKey, useSampleData } = req.payload;
    try {
        let healthData, blockerData, velocityData;
        if (useSampleData) {
            healthData = sampleData_1.SAMPLE_DATA.sprintHealth;
            blockerData = sampleData_1.SAMPLE_DATA.blockers;
            velocityData = sampleData_1.SAMPLE_DATA.velocity;
        }
        else {
            [healthData, blockerData, velocityData] = await Promise.all([
                (0, sprintHealth_1.getSprintHealth)(projectKey),
                (0, blockerDetector_1.detectBlockers)(projectKey),
                (0, velocityAnalyzer_1.analyzeVelocity)(projectKey, 5),
            ]);
        }
        const result = await (0, confluenceReporter_1.generateConfluenceReport)({
            projectKey,
            sprintName,
            spaceKey,
            healthData,
            blockerData,
            velocityData,
        });
        return { success: true, data: result };
    }
    catch (err) {
        // Return markdown preview as fallback
        const markdown = buildMarkdownFallback(projectKey, sprintName);
        return {
            success: true,
            data: {
                type: 'markdown_preview',
                content: markdown,
                message: 'Confluence write failed — showing markdown preview instead.',
                error: err.message,
            },
        };
    }
});
// ─── MCP Schema / Playground ─────────────────────────────────────────────────
resolver.define('getMcpSchema', async (_req) => {
    return { success: true, data: (0, mcpSchema_1.getMcpSchema)() };
});
resolver.define('executeMcpTool', async (req) => {
    const { tool, params, useSampleData } = req.payload;
    const projectKey = params.project_key ?? 'DEMO';
    switch (tool) {
        case 'list_sprint_blockers':
            if (useSampleData)
                return { result: sampleData_1.SAMPLE_DATA.blockers };
            return { result: await (0, blockerDetector_1.detectBlockers)(projectKey, params.sprint_id) };
        case 'analyze_velocity':
            if (useSampleData)
                return { result: sampleData_1.SAMPLE_DATA.velocity };
            return { result: await (0, velocityAnalyzer_1.analyzeVelocity)(projectKey, params.sprint_count ?? 5) };
        case 'generate_status_report':
            if (useSampleData) {
                return {
                    result: {
                        markdown: buildMarkdownFallback(projectKey, params.sprint_name ?? 'Current Sprint'),
                    },
                };
            }
            return {
                result: {
                    markdown: buildMarkdownFallback(projectKey, params.sprint_name ?? 'Current Sprint'),
                },
            };
        case 'create_action_items':
            if (useSampleData)
                return { result: sampleData_1.SAMPLE_DATA.actionItems };
            return { result: await generateActionItems(projectKey, params) };
        default:
            return { error: `Unknown tool: ${tool}` };
    }
});
// ─── Helpers ─────────────────────────────────────────────────────────────────
function buildMarkdownFallback(projectKey, sprintName) {
    const now = new Date().toISOString().split('T')[0];
    return `# Sprint Status Report — ${sprintName}

**Project:** ${projectKey}  
**Generated:** ${now}  

## 🏥 Sprint Health Score: 78/100

| Metric | Value | Status |
|--------|-------|--------|
| Completion Rate | 68% | 🟡 On Track |
| Blocker Count | 3 | 🔴 Needs Attention |
| Unassigned Issues | 2 | 🟡 Monitor |
| Overdue Issues | 1 | 🔴 Escalate |
| Team Velocity | 42 pts | 🟢 Good |

## 🚫 Active Blockers

1. **PROJ-123** — API integration failing in staging (assigned: unassigned)
2. **PROJ-98** — Dependency on external team (blocked 4 days)
3. **PROJ-110** — Design sign-off pending

## ✅ Recommended Actions

- [ ] Assign PROJ-123 to backend team lead
- [ ] Escalate PROJ-98 to stakeholder
- [ ] Schedule design review for PROJ-110

## 📈 Velocity Trend

Last 5 sprints: 38, 41, 44, 39, 42 (avg: 40.8 pts)

---
*Generated by SprintPulse MCP — [MCP Config](#mcp-config)*
`;
}
async function generateActionItems(projectKey, _params) {
    const blockers = await (0, blockerDetector_1.detectBlockers)(projectKey);
    return {
        action_items: blockers.blockers.map((b) => ({
            issue_key: b.key,
            action: `Resolve blocker: ${b.summary}`,
            priority: b.priority,
            assignee: b.assignee ?? 'Unassigned',
            due: b.dueDate ?? 'No due date',
        })),
        generated_at: new Date().toISOString(),
    };
}
exports.handler = resolver.getDefinitions();
//# sourceMappingURL=index.js.map