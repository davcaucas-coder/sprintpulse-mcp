import React, { useState, useRef } from 'react';
import { invoke } from '@forge/bridge';

interface Props {
  useSampleData: boolean;
  projectKey: string;
}

type ConfigClient = 'kiro' | 'claude' | 'rovo';

const TOOLS = [
  {
    name: 'list_sprint_blockers',
    label: '🚫 list_sprint_blockers',
    description: 'Returns blocked, high-priority, unassigned, overdue, and stale issues in the active sprint.',
    defaultParams: { project_key: 'DEMO', sprint_id: null },
  },
  {
    name: 'analyze_velocity',
    label: '📈 analyze_velocity',
    description: 'Analyzes sprint velocity over the last N completed sprints and returns trend + prediction.',
    defaultParams: { project_key: 'DEMO', sprint_count: 5 },
  },
  {
    name: 'generate_status_report',
    label: '📄 generate_status_report',
    description: 'Generates a sprint status report in Markdown with health score, blockers, and velocity insight.',
    defaultParams: { project_key: 'DEMO', sprint_name: 'Sprint 42', format: 'markdown' },
  },
  {
    name: 'create_action_items',
    label: '✅ create_action_items',
    description: 'Generates a prioritized action item list from current sprint blockers and health issues.',
    defaultParams: { project_key: 'DEMO', include_assignees: true },
  },
];

const MCP_SCHEMA = {
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/list',
  result: {
    tools: TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: {
        type: 'object',
        properties: Object.fromEntries(
          Object.entries(t.defaultParams).map(([k, v]) => [
            k,
            { type: v === null ? 'string' : typeof v, description: `${k}` },
          ])
        ),
      },
    })),
  },
};

const CONFIG_SNIPPETS: Record<ConfigClient, string> = {
  kiro: `// .kiro/settings/mcp.json
{
  "mcpServers": {
    "sprintpulse-mcp": {
      "type": "http",
      "url": "https://<your-site>.atlassian.net/x/invoke/sprintpulse-mcp/mcp-endpoint",
      "description": "Sprint health, blockers, velocity & reports"
    }
  }
}`,
  claude: `// claude_desktop_config.json
{
  "mcpServers": {
    "sprintpulse-mcp": {
      "command": "npx",
      "args": [
        "-y", "@sprintpulse/mcp-bridge",
        "--forge-url",
        "https://<your-site>.atlassian.net/x/invoke/sprintpulse-mcp/mcp-endpoint"
      ]
    }
  }
}`,
  rovo: `// Rovo Agent Skill config
{
  "skills": [{
    "name": "sprintpulse",
    "type": "mcp",
    "endpoint": "https://<your-site>.atlassian.net/x/invoke/sprintpulse-mcp/mcp-endpoint",
    "tools": ["list_sprint_blockers", "analyze_velocity", "generate_status_report", "create_action_items"]
  }]
}`,
};

export function McpPlayground({ useSampleData, projectKey }: Props) {
  const [selectedTool, setSelectedTool] = useState(TOOLS[0]);
  const [params, setParams] = useState(() =>
    JSON.stringify({ ...TOOLS[0].defaultParams, project_key: projectKey || 'DEMO' }, null, 2)
  );
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outputTab, setOutputTab] = useState<'result' | 'schema' | 'rpc'>('result');
  const [configClient, setConfigClient] = useState<ConfigClient>('kiro');
  const [copied, setCopied] = useState<string | null>(null);
  const paramsRef = useRef<HTMLTextAreaElement>(null);

  const selectTool = (toolName: string) => {
    const tool = TOOLS.find((t) => t.name === toolName) ?? TOOLS[0];
    setSelectedTool(tool);
    setParams(JSON.stringify({ ...tool.defaultParams, project_key: projectKey || 'DEMO' }, null, 2));
    setResult(null);
    setError(null);
  };

  const execute = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    let parsedParams: Record<string, any>;
    try {
      parsedParams = JSON.parse(params);
    } catch {
      setError('Invalid JSON in parameters');
      setLoading(false);
      return;
    }

    try {
      const res = await invoke<any>('executeMcpTool', {
        tool: selectedTool.name,
        params: parsedParams,
        useSampleData,
      });
      setResult(res);
      setOutputTab('result');
    } catch (err: any) {
      setError(err?.message ?? 'Tool execution failed');
    } finally {
      setLoading(false);
    }
  };

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    }).catch(() => {});
  };

  const rpcPayload = JSON.stringify(
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: selectedTool.name,
        arguments: (() => {
          try { return JSON.parse(params); } catch { return {}; }
        })(),
      },
    },
    null,
    2
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header description */}
      <div className="sp-card" style={{ borderLeft: '4px solid var(--color-brand)' }}>
        <div className="sp-card__body">
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ fontSize: 32 }}>🔌</div>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>MCP Inspector & Prompt Playground</h2>
              <p style={{ fontSize: 13, color: 'var(--color-neutral-200)', lineHeight: 1.6 }}>
                Test the SprintPulse MCP tools live. Select a tool, edit parameters, and execute to see real JSON-RPC responses. Copy the MCP configuration snippet below to wire SprintPulse into Kiro, Claude, or Rovo.
              </p>
              {useSampleData && (
                <p style={{ fontSize: 12, color: 'var(--color-warning)', marginTop: 8 }}>
                  🎭 Demo mode active — results use built-in sample data.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tool executor */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">🛠 Tool Executor</div>
          <div style={{ fontSize: 12, color: 'var(--color-neutral-100)' }}>
            JSON-RPC 2.0 · MCP Protocol 2024-11-05
          </div>
        </div>
        <div className="sp-card__body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Tool selector */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-200)', display: 'block', marginBottom: 6 }}>
              Tool
            </label>
            <select
              className="sp-tool-selector"
              value={selectedTool.name}
              onChange={(e) => selectTool(e.target.value)}
            >
              {TOOLS.map((t) => (
                <option key={t.name} value={t.name}>{t.label}</option>
              ))}
            </select>
            <p style={{ marginTop: 8, fontSize: 12, color: 'var(--color-neutral-100)' }}>
              {selectedTool.description}
            </p>
          </div>

          {/* Parameters editor */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-200)', display: 'block', marginBottom: 6 }}>
              Parameters (JSON)
            </label>
            <div className="sp-json-editor">
              <div className="sp-json-editor__header">
                <span>
                  <span className="sp-json-editor__dot" style={{ background: '#FF5F57' }} />
                  <span className="sp-json-editor__dot" style={{ background: '#FEBC2E' }} />
                  <span className="sp-json-editor__dot" style={{ background: '#28C840' }} />
                  params.json
                </span>
                <button
                  style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: 12 }}
                  onClick={() => copy(params, 'params')}
                >
                  {copied === 'params' ? '✓ Copied' : '📋 Copy'}
                </button>
              </div>
              <textarea
                ref={paramsRef}
                value={params}
                onChange={(e) => setParams(e.target.value)}
                spellCheck={false}
                style={{ minHeight: 120 }}
              />
            </div>
          </div>

          <button
            className="sp-btn sp-btn--primary sp-btn--lg"
            onClick={execute}
            disabled={loading}
            style={{ alignSelf: 'flex-start' }}
          >
            {loading ? '⟳ Executing…' : '▶ Execute Tool'}
          </button>

          {error && (
            <div className="sp-error">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Output */}
      {(result || loading) && (
        <div className="sp-card">
          <div className="sp-card__header">
            <div style={{ display: 'flex', gap: 0 }}>
              {(['result', 'schema', 'rpc'] as const).map((tab) => (
                <button
                  key={tab}
                  className={`sp-config-snippet__tab ${outputTab === tab ? 'sp-config-snippet__tab--active' : ''}`}
                  onClick={() => setOutputTab(tab)}
                  style={{ fontSize: 13 }}
                >
                  {tab === 'result' ? '📤 Result' : tab === 'schema' ? '📋 MCP Schema' : '🔄 JSON-RPC Payload'}
                </button>
              ))}
            </div>
            <button
              className="sp-btn sp-btn--ghost sp-btn--sm"
              onClick={() => {
                const text = outputTab === 'result'
                  ? JSON.stringify(result, null, 2)
                  : outputTab === 'schema'
                  ? JSON.stringify(MCP_SCHEMA, null, 2)
                  : rpcPayload;
                copy(text, 'output');
              }}
            >
              {copied === 'output' ? '✓ Copied' : '📋 Copy'}
            </button>
          </div>
          <div className="sp-json-output">
            {loading ? (
              <div style={{ color: 'rgba(255,255,255,0.4)' }}>Waiting for response…</div>
            ) : (
              <JsonHighlight
                json={
                  outputTab === 'result'
                    ? result
                    : outputTab === 'schema'
                    ? MCP_SCHEMA
                    : JSON.parse(rpcPayload)
                }
              />
            )}
          </div>
        </div>
      )}

      {/* MCP Configuration Snippets */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">📎 Ready-to-Use MCP Config</div>
          <button
            className="sp-btn sp-btn--ghost sp-btn--sm"
            onClick={() => copy(CONFIG_SNIPPETS[configClient], 'config')}
          >
            {copied === 'config' ? '✓ Copied!' : '📋 Copy Snippet'}
          </button>
        </div>
        <div className="sp-config-snippet">
          <div className="sp-config-snippet__tabs">
            {(['kiro', 'claude', 'rovo'] as ConfigClient[]).map((client) => (
              <button
                key={client}
                className={`sp-config-snippet__tab ${configClient === client ? 'sp-config-snippet__tab--active' : ''}`}
                onClick={() => setConfigClient(client)}
              >
                {client === 'kiro' ? '⚡ Kiro' : client === 'claude' ? '🤖 Claude Desktop' : '🌀 Rovo'}
              </button>
            ))}
          </div>
          <pre>{CONFIG_SNIPPETS[configClient]}</pre>
        </div>
      </div>

      {/* How it works */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">📖 How MCP Works in SprintPulse</div>
        </div>
        <div className="sp-card__body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
            {[
              { step: '1', icon: '🤖', title: 'AI Request', desc: 'Kiro or Claude calls the MCP endpoint with a tools/call JSON-RPC request.' },
              { step: '2', icon: '⚡', title: 'Forge Webtrigger', desc: 'The SprintPulse Forge webtrigger receives the request and routes it to the matching resolver.' },
              { step: '3', icon: '📊', title: 'Jira API', desc: 'The resolver calls Jira REST APIs using @forge/api with app-level permissions — no OAuth tokens needed.' },
              { step: '4', icon: '📤', title: 'Structured Response', desc: 'Sprint health metrics, blockers, and reports are returned as structured JSON the AI can reason over.' },
            ].map((item) => (
              <div key={item.step} style={{ textAlign: 'center', padding: '16px 12px' }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>{item.icon}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-brand)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Step {item.step}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{item.title}</div>
                <div style={{ fontSize: 12, color: 'var(--color-neutral-100)' }}>{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function JsonHighlight({ json }: { json: any }) {
  const formatted = JSON.stringify(json, null, 2);

  // Simple syntax highlighting via spans
  const highlighted = formatted.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    (match) => {
      let cls = 'json-number';
      if (/^"/.test(match)) {
        cls = /:$/.test(match) ? 'json-key' : 'json-string';
      } else if (/true|false/.test(match)) {
        cls = 'json-bool';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      }
      return `<span class="${cls}">${match.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`;
    }
  );

  return (
    <div
      dangerouslySetInnerHTML={{ __html: highlighted }}
      style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#ABB2BF' }}
    />
  );
}
