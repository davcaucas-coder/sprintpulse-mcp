import React, { useState } from 'react';
import { invoke } from '@forge/bridge';

interface Props {
  projectKey: string;
  sprintName: string;
  useSampleData: boolean;
}

type ReportState = 'idle' | 'loading' | 'success' | 'preview';

export function ConfluenceReporter({ projectKey, sprintName, useSampleData }: Props) {
  const [state, setState] = useState<ReportState>('idle');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [spaceKey, setSpaceKey] = useState('');
  const [customSprintName, setCustomSprintName] = useState(sprintName);
  const [configTab, setConfigTab] = useState<'preview' | 'confluence'>('preview');

  const generate = async (toConfluence: boolean) => {
    setState('loading');
    setError(null);

    try {
      const res = await invoke<any>('generateConfluenceReport', {
        projectKey,
        sprintName: customSprintName,
        spaceKey: spaceKey || undefined,
        useSampleData,
      });

      if (res.success) {
        setResult(res.data);
        setState(res.data.type === 'confluence_page' ? 'success' : 'preview');
      } else {
        setError(res.error ?? 'Generation failed');
        setState('idle');
      }
    } catch (err: any) {
      setError(err?.message ?? 'Unknown error');
      setState('idle');
    }
  };

  const copyMarkdown = () => {
    if (result?.content) {
      navigator.clipboard.writeText(result.content).catch(() => {});
    }
  };

  const copyMcpContext = () => {
    const mcpContext = {
      tool: 'generate_status_report',
      params: {
        project_key: projectKey,
        sprint_name: customSprintName,
        format: 'markdown',
      },
      result: result,
    };
    navigator.clipboard.writeText(JSON.stringify(mcpContext, null, 2)).catch(() => {});
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Configuration */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">⚙️ Report Configuration</div>
        </div>
        <div className="sp-card__body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-200)', display: 'block', marginBottom: 6 }}>
                Sprint Name
              </label>
              <input
                type="text"
                value={customSprintName}
                onChange={(e) => setCustomSprintName(e.target.value)}
                placeholder="e.g. Sprint 42 — Payments v2"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid var(--color-neutral-40)',
                  borderRadius: 4,
                  fontSize: 14,
                  outline: 'none',
                  fontFamily: 'var(--font-sans)',
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-200)', display: 'block', marginBottom: 6 }}>
                Confluence Space Key <span style={{ fontWeight: 400, color: 'var(--color-neutral-100)' }}>(optional)</span>
              </label>
              <input
                type="text"
                value={spaceKey}
                onChange={(e) => setSpaceKey(e.target.value)}
                placeholder="e.g. ENG"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid var(--color-neutral-40)',
                  borderRadius: 4,
                  fontSize: 14,
                  outline: 'none',
                  fontFamily: 'var(--font-sans)',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              className="sp-btn sp-btn--success sp-btn--lg"
              onClick={() => generate(true)}
              disabled={state === 'loading'}
            >
              {state === 'loading' ? '⟳ Generating…' : '📄 Create Confluence Page'}
            </button>
            <button
              className="sp-btn sp-btn--outline sp-btn--lg"
              onClick={() => generate(false)}
              disabled={state === 'loading'}
            >
              👁 Preview Markdown
            </button>
          </div>

          {useSampleData && (
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--color-neutral-100)' }}>
              💡 Using demo data — toggle "Live Data" in the header to generate a report from your real Jira sprint.
            </div>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="sp-error">
          <span>⚠️</span>
          <div>
            <strong>Generation failed</strong>
            <p style={{ marginTop: 4, fontSize: 12 }}>{error}</p>
            <p style={{ marginTop: 4, fontSize: 12 }}>
              Tip: Check that your Confluence space key is correct, or use Preview Markdown for a local fallback.
            </p>
          </div>
        </div>
      )}

      {/* Success: Confluence page created */}
      {state === 'success' && result?.type === 'confluence_page' && (
        <div className="sp-success-banner">
          <span style={{ fontSize: 20 }}>✅</span>
          <div>
            <div>Confluence page created successfully!</div>
            <div style={{ fontSize: 12, marginTop: 2 }}>
              <strong>{result.title}</strong> in space {result.spaceKey}
            </div>
          </div>
          <a
            href={result.url}
            target="_blank"
            rel="noopener noreferrer"
            className="sp-btn sp-btn--outline sp-btn--sm"
            style={{ marginLeft: 'auto' }}
          >
            Open in Confluence →
          </a>
        </div>
      )}

      {/* Preview: Markdown output */}
      {(state === 'preview' || (state === 'success' && result?.type === 'markdown_preview')) && result && (
        <div className="sp-card">
          <div className="sp-card__header">
            <div className="sp-card__title">
              {result.type === 'markdown_preview' ? '👁 Markdown Preview' : '📄 Report Preview'}
              {result.message && (
                <span style={{ fontSize: 11, color: 'var(--color-warning)', fontWeight: 400, marginLeft: 8 }}>
                  ({result.message})
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="sp-btn sp-btn--ghost sp-btn--sm" onClick={copyMarkdown}>
                📋 Copy Markdown
              </button>
              <button className="sp-btn sp-btn--ghost sp-btn--sm" onClick={copyMcpContext}>
                🔌 Copy MCP Context
              </button>
            </div>
          </div>
          <div className="sp-report-preview">
            {(result.content ?? '').split('\n').map((line: string, i: number) => {
              if (line.startsWith('#')) {
                return <div key={i} style={{ color: '#E06C75', fontWeight: 'bold' }}>{line}</div>;
              }
              if (line.startsWith('**') || line.startsWith('|')) {
                return <div key={i} style={{ color: '#E5C07B' }}>{line}</div>;
              }
              if (line.startsWith('-') || line.startsWith('*')) {
                return <div key={i} style={{ color: '#98C379' }}>{line}</div>;
              }
              return <div key={i}>{line || '\u00A0'}</div>;
            })}
          </div>
        </div>
      )}

      {/* MCP Configuration export */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">🔌 Use in AI Assistants</div>
        </div>
        <div className="sp-card__body">
          <p style={{ fontSize: 13, color: 'var(--color-neutral-200)', marginBottom: 16 }}>
            Once deployed, wire SprintPulse MCP into your AI assistant so it can call{' '}
            <code style={{ background: 'var(--color-neutral-20)', padding: '1px 5px', borderRadius: 3, fontFamily: 'var(--font-mono)' }}>
              generate_status_report
            </code>{' '}
            directly from a chat prompt.
          </p>
          <div className="sp-config-snippet">
            <div className="sp-config-snippet__tabs">
              {(['preview', 'confluence'] as const).map((t) => (
                <button
                  key={t}
                  className={`sp-config-snippet__tab ${configTab === t ? 'sp-config-snippet__tab--active' : ''}`}
                  onClick={() => setConfigTab(t)}
                >
                  {t === 'preview' ? 'Kiro Config' : 'Prompt Example'}
                </button>
              ))}
            </div>
            <pre>
              {configTab === 'preview'
                ? `// .kiro/settings/mcp.json
{
  "mcpServers": {
    "sprintpulse-mcp": {
      "type": "http",
      "url": "https://<your-site>.atlassian.net/x/invoke/sprintpulse-mcp/mcp-endpoint"
    }
  }
}`
                : `// In Kiro / Claude chat:
"Generate a sprint status report for project ${projectKey}
using the generate_status_report tool. Format: markdown."

// Or with Rovo:
"Use SprintPulse MCP to analyze sprint velocity for
${projectKey} and identify the top 3 blockers."`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
