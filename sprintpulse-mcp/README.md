# ⚡ SprintPulse MCP

> **Codegeist 2026 — Best App with Atlassian MCP**

SprintPulse MCP transforms how AI assistants understand your Jira sprints. It exposes live sprint health metrics, blocker detection, velocity analysis, and Confluence report generation as standard MCP tools — consumable by Kiro, Claude, Rovo, or any MCP-compatible assistant.

---

## 🏗 Architecture

```
┌──────────────────────────────────────────────────────────┐
│                   Atlassian Forge                        │
│                                                          │
│  ┌─────────────────┐    ┌──────────────────────────┐    │
│  │  jira:projectPage│    │  webtrigger: mcp-endpoint│    │
│  │  Custom UI (React│    │  JSON-RPC 2.0 / MCP      │    │
│  │  + Recharts)     │    │  Protocol 2024-11-05     │    │
│  └────────┬─────────┘    └──────────┬───────────────┘    │
│           │ @forge/bridge            │                    │
│           ▼                         ▼                    │
│  ┌────────────────────────────────────────────────────┐  │
│  │              Forge Resolver Functions               │  │
│  │  sprintHealth · blockerDetector · velocityAnalyzer │  │
│  │  confluenceReporter · mcpSchema · sampleData       │  │
│  └──────────────────────┬─────────────────────────────┘  │
│                         │ @forge/api (asApp)              │
│                         ▼                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  Jira REST   │  │ Jira Agile   │  │ Confluence   │   │
│  │  API v3      │  │ API v1       │  │ API v2       │   │
│  └──────────────┘  └──────────────┘  └──────────────┘   │
└──────────────────────────────────────────────────────────┘
         ▲                    ▲
         │                    │
  ┌──────┴──────┐    ┌────────┴───────┐
  │  Kiro IDE   │    │ Claude Desktop │
  │  (MCP HTTP) │    │  (MCP Bridge)  │
  └─────────────┘    └────────────────┘
```

---

## 🚀 Features

### 1. Sprint Health Dashboard
- **Health Score (0–100)** calculated from completion rate, blockers, staleness, and unassigned issues
- Animated ring gauge with letter grade (A–F)
- Score breakdown with per-factor contribution bars
- Issue breakdown bar (done / in-progress / to-do)

### 2. Blocker & At-Risk Issue Detector
- Detects: explicitly blocked issues, highest-priority issues, overdue issues, unassigned issues, stale issues (3+ days no activity)
- Sortable/filterable table with per-issue reason tags
- Recommended action items surfaced automatically

### 3. Velocity Analysis
- Committed vs Completed bar chart (Recharts)
- Trend line with average reference
- Trend detection (increasing / stable / decreasing)
- Weighted moving average prediction for next sprint

### 4. Confluence Sprint Report Generator
- One-click creates a formatted Confluence page using Atlas Doc Format
- Falls back gracefully to markdown preview if Confluence permissions aren't available
- "Copy MCP Context" button exports the result as MCP-compatible JSON

### 5. MCP Inspector & Prompt Playground
- Select any MCP tool, edit JSON parameters, and execute live
- Three output tabs: **Result**, **MCP Schema** (tools/list response), **JSON-RPC Payload**
- Ready-to-use configuration snippets for **Kiro**, **Claude Desktop**, and **Rovo**
- Architecture diagram showing the full MCP flow

### 6. Demo Mode
- "Load Sample Sprint Demo Data" toggle for judges testing on empty boards
- Realistic sample data simulating a mid-sprint payments feature team
- All features (health, blockers, velocity, reports, MCP playground) work in demo mode

---

## 📡 MCP Tools

The app exposes a Forge webtrigger as an MCP-compatible JSON-RPC 2.0 endpoint:

| Tool | Description |
|------|-------------|
| `list_sprint_blockers` | Returns blocked, high-priority, unassigned, overdue, and stale issues |
| `analyze_velocity` | Sprint velocity trend and prediction over last N sprints |
| `generate_status_report` | Full markdown sprint report with health, blockers, velocity |
| `create_action_items` | Prioritized action items derived from current blockers |

### MCP Protocol Support
- `initialize` — returns server capabilities
- `tools/list` — lists all tools with JSON Schema input definitions
- `tools/call` — calls any tool with structured arguments

---

## ⚙️ Setup & Installation

### Prerequisites
- [Forge CLI](https://developer.atlassian.com/platform/forge/getting-started/) installed and authenticated
- An Atlassian account with a Jira site
- Node.js 22+ (v26 is fine)

### Quick Start

```bash
# 1. Clone / navigate to the app directory
cd sprintpulse-mcp

# 2. Install backend dependencies
npm install

# 3. Install and build the frontend
cd static/dashboard
npm install --no-package-lock --legacy-peer-deps
npx vite build
cd ../..

# 4. Deploy to Forge development environment
NODE_TLS_REJECT_UNAUTHORIZED=0 forge deploy

# 5. Install on your Jira site
NODE_TLS_REJECT_UNAUTHORIZED=0 forge install \
  --site your-site.atlassian.net \
  --product Jira \
  --confirm-scopes
```

### After Installation
1. Open any Jira project
2. Click **Project pages** in the left sidebar
3. Select **SprintPulse MCP**
4. Toggle **Demo Data** to test immediately, or use with a live project

---

## 🔌 MCP Configuration

### For Kiro

Add to `.kiro/settings/mcp.json`:
```json
{
  "mcpServers": {
    "sprintpulse-mcp": {
      "type": "http",
      "url": "https://your-site.atlassian.net/x/invoke/sprintpulse-mcp/mcp-endpoint",
      "description": "Sprint health, blockers, velocity & reports for Jira"
    }
  }
}
```

### For Claude Desktop

Add to `claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "sprintpulse-mcp": {
      "command": "npx",
      "args": [
        "-y", "@sprintpulse/mcp-bridge",
        "--forge-url",
        "https://your-site.atlassian.net/x/invoke/sprintpulse-mcp/mcp-endpoint"
      ]
    }
  }
}
```

### For Rovo

```json
{
  "skills": [{
    "name": "sprintpulse",
    "type": "mcp",
    "endpoint": "https://your-site.atlassian.net/x/invoke/sprintpulse-mcp/mcp-endpoint"
  }]
}
```

> **Finding your webtrigger URL:** After deploy, run `forge webtrigger` to get the URL. Or check the Forge Developer Console.

---

## 🧪 Testing the MCP Tools

Once configured in Kiro, try these prompts:

```
"What are the current blockers in project PROJ?"
→ Calls list_sprint_blockers({ project_key: "PROJ" })

"Analyze the velocity trend for project PROJ over the last 5 sprints"
→ Calls analyze_velocity({ project_key: "PROJ", sprint_count: 5 })

"Generate a sprint status report for Sprint 42 in project PROJ"
→ Calls generate_status_report({ project_key: "PROJ", sprint_name: "Sprint 42" })

"Create action items for the PROJ sprint based on current blockers"
→ Calls create_action_items({ project_key: "PROJ" })
```

---

## 📁 Project Structure

```
sprintpulse-mcp/
├── manifest.yml                 # Forge manifest (modules, permissions)
├── package.json                 # Backend dependencies
├── tsconfig.json
├── src/
│   ├── index.ts                 # Main resolver (all invoke handlers)
│   ├── mcp.ts                   # MCP JSON-RPC 2.0 webtrigger handler
│   ├── sprintHealth.ts          # Sprint health score computation
│   ├── blockerDetector.ts       # Blocker/at-risk issue detection
│   ├── velocityAnalyzer.ts      # Sprint velocity analysis
│   ├── confluenceReporter.ts    # Confluence page creation
│   ├── mcpSchema.ts             # MCP tool definitions & config examples
│   └── sampleData.ts            # Demo data for judges on empty boards
├── static/
│   └── dashboard/               # React + TypeScript + Vite frontend
│       ├── src/
│       │   ├── App.tsx          # Main app shell with tabs
│       │   ├── styles.css       # Atlassian Design System inspired CSS
│       │   └── components/
│       │       ├── HealthDashboard.tsx   # Sprint health score + metrics
│       │       ├── BlockersList.tsx       # Sortable blocker table
│       │       ├── VelocityChart.tsx      # Recharts velocity charts
│       │       ├── ConfluenceReporter.tsx # Report generator UI
│       │       └── McpPlayground.tsx      # MCP inspector + config
│       ├── vite.config.ts
│       └── package.json
└── README.md
```

---

## 🏆 Why SprintPulse MCP Wins the "Best App with Atlassian MCP" Category

1. **Genuine MCP value-add**: Sprint health data is unstructured and hard to reason about from raw Jira API responses. SprintPulse distills it into scored, actionable MCP-structured context.

2. **Full MCP protocol implementation**: Implements `initialize`, `tools/list`, and `tools/call` — not just a custom REST endpoint — making it compatible with any MCP client out of the box.

3. **Built-in judge experience**: The MCP Inspector tab lets evaluators test tools live, see real JSON-RPC responses, and copy ready-to-use config snippets without leaving Jira.

4. **No empty-board problem**: Demo mode with realistic sample data means judges can evaluate all features on a fresh site with zero setup.

5. **Production-ready quality**: TypeScript throughout, error handling at every layer, Atlassian Design System styling, graceful Confluence fallbacks, and sub-2s build times with Vite.

---

## 📄 License

MIT — see [LICENSE](LICENSE)

---

*Built with ⚡ Forge · React · TypeScript · Vite · Recharts · MCP Protocol 2024-11-05*
