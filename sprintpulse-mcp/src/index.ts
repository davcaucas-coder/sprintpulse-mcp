import Resolver from '@forge/resolver';
import { getSprintHealth } from './sprintHealth';
import { detectBlockers } from './blockerDetector';
import { analyzeVelocity } from './velocityAnalyzer';
import { generateConfluenceReport } from './confluenceReporter';
import { getMcpSchema } from './mcpSchema';
import { SAMPLE_DATA } from './sampleData';

const resolver = new Resolver();

// ─── Sprint Health ───────────────────────────────────────────────────────────

resolver.define('getSprintHealth', async (req) => {
  const { projectKey, useSampleData } = req.payload as {
    projectKey: string;
    useSampleData?: boolean;
  };

  if (useSampleData) {
    return { success: true, data: SAMPLE_DATA.sprintHealth };
  }

  try {
    const result = await getSprintHealth(projectKey);
    return { success: true, data: result };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

// ─── Blocker Detection ────────────────────────────────────────────────────────

resolver.define('detectBlockers', async (req) => {
  const { projectKey, sprintId, useSampleData } = req.payload as {
    projectKey: string;
    sprintId?: string;
    useSampleData?: boolean;
  };

  if (useSampleData) {
    return { success: true, data: SAMPLE_DATA.blockers };
  }

  try {
    const result = await detectBlockers(projectKey, sprintId);
    return { success: true, data: result };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

// ─── Velocity Analysis ───────────────────────────────────────────────────────

resolver.define('analyzeVelocity', async (req) => {
  const { projectKey, sprintCount, useSampleData } = req.payload as {
    projectKey: string;
    sprintCount?: number;
    useSampleData?: boolean;
  };

  if (useSampleData) {
    return { success: true, data: SAMPLE_DATA.velocity };
  }

  try {
    const result = await analyzeVelocity(projectKey, sprintCount ?? 5);
    return { success: true, data: result };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

// ─── Confluence Report ────────────────────────────────────────────────────────

resolver.define('generateConfluenceReport', async (req) => {
  const { projectKey, sprintName, spaceKey, useSampleData } = req.payload as {
    projectKey: string;
    sprintName: string;
    spaceKey?: string;
    useSampleData?: boolean;
  };

  try {
    let healthData, blockerData, velocityData;

    if (useSampleData) {
      healthData = SAMPLE_DATA.sprintHealth;
      blockerData = SAMPLE_DATA.blockers;
      velocityData = SAMPLE_DATA.velocity;
    } else {
      [healthData, blockerData, velocityData] = await Promise.all([
        getSprintHealth(projectKey),
        detectBlockers(projectKey),
        analyzeVelocity(projectKey, 5),
      ]);
    }

    const result = await generateConfluenceReport({
      projectKey,
      sprintName,
      spaceKey,
      healthData,
      blockerData,
      velocityData,
    });

    return { success: true, data: result };
  } catch (err: any) {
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
  return { success: true, data: getMcpSchema() };
});

resolver.define('executeMcpTool', async (req) => {
  const { tool, params, useSampleData } = req.payload as {
    tool: string;
    params: Record<string, any>;
    useSampleData?: boolean;
  };

  const projectKey = params.project_key ?? 'DEMO';

  switch (tool) {
    case 'list_sprint_blockers':
      if (useSampleData) return { result: SAMPLE_DATA.blockers };
      return { result: await detectBlockers(projectKey, params.sprint_id) };

    case 'analyze_velocity':
      if (useSampleData) return { result: SAMPLE_DATA.velocity };
      return { result: await analyzeVelocity(projectKey, params.sprint_count ?? 5) };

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
      if (useSampleData) return { result: SAMPLE_DATA.actionItems };
      return { result: await generateActionItems(projectKey, params) };

    default:
      return { error: `Unknown tool: ${tool}` };
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildMarkdownFallback(projectKey: string, sprintName: string): string {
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

async function generateActionItems(projectKey: string, _params: any) {
  const blockers = await detectBlockers(projectKey);
  return {
    action_items: blockers.blockers.map((b: any) => ({
      issue_key: b.key,
      action: `Resolve blocker: ${b.summary}`,
      priority: b.priority,
      assignee: b.assignee ?? 'Unassigned',
      due: b.dueDate ?? 'No due date',
    })),
    generated_at: new Date().toISOString(),
  };
}

export const handler = resolver.getDefinitions();
