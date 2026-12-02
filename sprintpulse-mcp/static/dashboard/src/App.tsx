import React, { useState, useEffect, useCallback } from 'react';
import { invoke } from '@forge/bridge';
import { HealthDashboard } from './components/HealthDashboard';
import { BlockersList } from './components/BlockersList';
import { VelocityChart } from './components/VelocityChart';
import { ConfluenceReporter } from './components/ConfluenceReporter';
import { McpPlayground } from './components/McpPlayground';

type Tab = 'dashboard' | 'blockers' | 'velocity' | 'report' | 'mcp';

interface AppState {
  healthData: any;
  blockerData: any;
  velocityData: any;
  loading: boolean;
  error: string | null;
  useSampleData: boolean;
  projectKey: string;
}

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Sprint Health', icon: '🏥' },
  { id: 'blockers', label: 'Blockers', icon: '🚫' },
  { id: 'velocity', label: 'Velocity', icon: '📈' },
  { id: 'report', label: 'Confluence Report', icon: '📄' },
  { id: 'mcp', label: 'MCP Inspector', icon: '🔌' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [state, setState] = useState<AppState>({
    healthData: null,
    blockerData: null,
    velocityData: null,
    loading: true,
    error: null,
    useSampleData: false,
    projectKey: '',
  });

  const loadData = useCallback(async (useSample: boolean, projectKey?: string) => {
    setState((s) => ({ ...s, loading: true, error: null }));

    try {
      // Get project context from Forge bridge
      let key = projectKey || state.projectKey;
      if (!key && !useSample) {
        try {
          const ctx = await invoke<any>('getContext');
          key = ctx?.extension?.project?.key ?? '';
        } catch {
          // Fall through to sample data
        }
      }

      if (!key && !useSample) {
        // Auto-enable sample data if no project context
        useSample = true;
      }

      const [healthRes, blockerRes, velocityRes] = await Promise.all([
        invoke<any>('getSprintHealth', { projectKey: key || 'DEMO', useSampleData: useSample }),
        invoke<any>('detectBlockers', { projectKey: key || 'DEMO', useSampleData: useSample }),
        invoke<any>('analyzeVelocity', {
          projectKey: key || 'DEMO',
          sprintCount: 5,
          useSampleData: useSample,
        }),
      ]);

      setState((s) => ({
        ...s,
        healthData: healthRes.success ? healthRes.data : null,
        blockerData: blockerRes.success ? blockerRes.data : null,
        velocityData: velocityRes.success ? velocityRes.data : null,
        loading: false,
        error: healthRes.error || null,
        useSampleData: useSample,
        projectKey: key,
      }));
    } catch (err: any) {
      setState((s) => ({
        ...s,
        loading: false,
        error: err?.message ?? 'Failed to load data',
        useSampleData: useSample,
      }));
    }
  }, [state.projectKey]);

  useEffect(() => {
    loadData(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSampleData = () => {
    const next = !state.useSampleData;
    loadData(next);
  };

  const blockerCount = state.blockerData?.summary?.total ?? 0;
  const criticalCount = state.blockerData?.summary?.criticalCount ?? 0;

  return (
    <div className="sp-app">
      {/* Header */}
      <header className="sp-header">
        <div className="sp-header__brand">
          <div className="sp-header__logo">⚡</div>
          <div>
            <div className="sp-header__title">SprintPulse MCP</div>
            <div className="sp-header__subtitle">
              AI-powered sprint intelligence · Codegeist 2026
            </div>
          </div>
        </div>

        <div className="sp-header__actions">
          {state.projectKey && (
            <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>
              {state.projectKey}
            </span>
          )}
          <button
            className={`sp-sample-toggle ${state.useSampleData ? 'sp-sample-toggle--active' : ''}`}
            onClick={toggleSampleData}
            title="Toggle between live Jira data and built-in demo data"
          >
            <span className="sp-toggle-dot" />
            {state.useSampleData ? 'Demo Data' : 'Live Data'}
          </button>
          <button
            className="sp-btn sp-btn--outline sp-btn--sm"
            style={{ background: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.3)', color: 'white' }}
            onClick={() => loadData(state.useSampleData)}
            disabled={state.loading}
            title="Refresh data"
          >
            {state.loading ? '⟳' : '↻'} Refresh
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="sp-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`sp-tab ${activeTab === tab.id ? 'sp-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon} {tab.label}
            {tab.id === 'blockers' && blockerCount > 0 && (
              <span className={`sp-tab__badge ${criticalCount === 0 ? 'sp-tab__badge--warn' : ''}`}>
                {blockerCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Main content */}
      <main className="sp-content">
        {state.useSampleData && (
          <div className="sp-sample-banner">
            <span className="sp-sample-banner__text">
              🎭 <strong>Demo Mode</strong> — Showing sample sprint data for Payments v2 project. Toggle "Live Data" above to connect to your real Jira project.
            </span>
            <button
              className="sp-btn sp-btn--ghost sp-btn--sm"
              onClick={toggleSampleData}
            >
              Switch to Live
            </button>
          </div>
        )}

        {state.loading && (
          <div className="sp-loading">
            <div className="sp-spinner" />
            <span>Loading sprint data{state.useSampleData ? ' (demo)' : ''}…</span>
          </div>
        )}

        {!state.loading && state.error && !state.healthData && (
          <div className="sp-error">
            <span>⚠️</span>
            <div>
              <strong>Error loading data</strong>
              <p style={{ marginTop: 4, fontSize: 12 }}>{state.error}</p>
              <button
                className="sp-btn sp-btn--ghost sp-btn--sm"
                style={{ marginTop: 10 }}
                onClick={() => loadData(true)}
              >
                Load Demo Data Instead
              </button>
            </div>
          </div>
        )}

        {!state.loading && (state.healthData || state.useSampleData) && (
          <>
            {activeTab === 'dashboard' && (
              <HealthDashboard
                healthData={state.healthData}
                blockerData={state.blockerData}
                velocityData={state.velocityData}
                useSampleData={state.useSampleData}
                onTabSwitch={setActiveTab}
              />
            )}
            {activeTab === 'blockers' && (
              <BlockersList
                blockerData={state.blockerData}
                useSampleData={state.useSampleData}
                onRefresh={() => loadData(state.useSampleData)}
              />
            )}
            {activeTab === 'velocity' && (
              <VelocityChart
                velocityData={state.velocityData}
                useSampleData={state.useSampleData}
              />
            )}
            {activeTab === 'report' && (
              <ConfluenceReporter
                projectKey={state.projectKey || 'DEMO'}
                sprintName={state.healthData?.activeSprint?.name ?? 'Current Sprint'}
                useSampleData={state.useSampleData}
              />
            )}
            {activeTab === 'mcp' && (
              <McpPlayground
                useSampleData={state.useSampleData}
                projectKey={state.projectKey || 'DEMO'}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
