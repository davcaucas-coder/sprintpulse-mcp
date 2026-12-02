import React from 'react';

interface Props {
  healthData: any;
  blockerData: any;
  velocityData: any;
  useSampleData: boolean;
  onTabSwitch: (tab: any) => void;
}

const GRADE_COLORS: Record<string, string> = {
  A: '#00875A', B: '#36B37E', C: '#FF8B00', D: '#FF5630', F: '#DE350B',
};

const RING_CIRCUMFERENCE = 2 * Math.PI * 60; // r=60

export function HealthDashboard({ healthData, blockerData, velocityData, useSampleData, onTabSwitch }: Props) {
  if (!healthData) {
    return (
      <div className="sp-empty">
        <div className="sp-empty__icon">📊</div>
        <div className="sp-empty__title">No sprint data available</div>
        <div className="sp-empty__text">Enable Demo Mode to see a sample dashboard.</div>
      </div>
    );
  }

  const { score, grade, metrics, activeSprint, insights, scoreBreakdown } = healthData;
  const gradeColor = GRADE_COLORS[grade] ?? '#6B778C';
  const dashOffset = RING_CIRCUMFERENCE * (1 - score / 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top row: Health Ring + Sprint Info + Score Breakdown */}
      <div className="sp-grid sp-grid--3">

        {/* Health Score Ring */}
        <div className="sp-card">
          <div className="sp-card__header">
            <div className="sp-card__title">🏥 Sprint Health Score</div>
            {activeSprint && (
              <span style={{ fontSize: 12, color: 'var(--color-neutral-100)' }}>
                {activeSprint.daysRemaining}d remaining
              </span>
            )}
          </div>
          <div className="sp-health-score">
            <div className="sp-health-score__ring">
              <svg width="160" height="160" viewBox="0 0 160 160">
                <circle className="sp-health-score__ring-bg" cx="80" cy="80" r="60" />
                <circle
                  className="sp-health-score__ring-fill"
                  cx="80" cy="80" r="60"
                  stroke={gradeColor}
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="sp-health-score__center">
                <div className="sp-health-score__number" style={{ color: gradeColor }}>
                  {score}
                </div>
                <div className="sp-health-score__label">/ 100</div>
              </div>
            </div>
            <div className="sp-health-score__grade" style={{ color: gradeColor }}>
              Grade {grade}
            </div>
            {activeSprint && (
              <div className="sp-health-score__sprint">
                {activeSprint.name}
              </div>
            )}
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="sp-card">
          <div className="sp-card__header">
            <div className="sp-card__title">📐 Score Breakdown</div>
          </div>
          <div className="sp-card__body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <BreakdownRow
                label="Completion (50 pts max)"
                value={scoreBreakdown.completionScore}
                max={50}
                color="#0052CC"
                plus
              />
              <BreakdownRow
                label="Blocker Penalty"
                value={scoreBreakdown.blockerPenalty}
                max={25}
                color="#DE350B"
                plus={false}
              />
              <BreakdownRow
                label="Stale Issue Penalty"
                value={scoreBreakdown.stalePenalty}
                max={15}
                color="#FF8B00"
                plus={false}
              />
              <BreakdownRow
                label="Unassigned Penalty"
                value={scoreBreakdown.unassignedPenalty}
                max={10}
                color="#6554C0"
                plus={false}
              />
              <div style={{ borderTop: '1px solid var(--color-neutral-30)', paddingTop: 12, marginTop: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                  <span>Final Score</span>
                  <span style={{ color: gradeColor }}>{score} / 100</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Velocity Snapshot */}
        <div className="sp-card">
          <div className="sp-card__header">
            <div className="sp-card__title">📈 Velocity Snapshot</div>
            <button className="sp-btn sp-btn--ghost sp-btn--sm" onClick={() => onTabSwitch('velocity')}>
              View Full →
            </button>
          </div>
          <div className="sp-card__body">
            {velocityData ? (
              <div className="sp-velocity-stats">
                <div className="sp-velocity-stat">
                  <div className="sp-velocity-stat__value">{velocityData.averageVelocity}</div>
                  <div className="sp-velocity-stat__label">Avg pts</div>
                </div>
                <div className="sp-velocity-stat">
                  <div className="sp-velocity-stat__value">{velocityData.predictedNextSprint}</div>
                  <div className="sp-velocity-stat__label">Predicted</div>
                </div>
                <div className="sp-velocity-stat">
                  <div className="sp-velocity-stat__value" style={{ fontSize: 20 }}>
                    {velocityData.trend === 'increasing' ? '📈' : velocityData.trend === 'decreasing' ? '📉' : '➡️'}
                  </div>
                  <div className="sp-velocity-stat__label">{velocityData.trend}</div>
                </div>
              </div>
            ) : (
              <div className="sp-text-muted">No velocity data</div>
            )}
          </div>
        </div>
      </div>

      {/* Metrics chips row */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">📊 Sprint Metrics</div>
          {activeSprint && (
            <span style={{ fontSize: 12, color: 'var(--color-neutral-100)' }}>
              {new Date(activeSprint.startDate).toLocaleDateString()} –{' '}
              {new Date(activeSprint.endDate).toLocaleDateString()}
            </span>
          )}
        </div>
        <div className="sp-card__body">
          <div className="sp-metrics-row">
            <MetricChip
              value={metrics.completionRate}
              label="Completion %"
              unit="%"
              variant={metrics.completionRate >= 70 ? 'success' : metrics.completionRate >= 40 ? 'warn' : 'danger'}
            />
            <MetricChip
              value={metrics.blockerCount}
              label="Blockers"
              variant={metrics.blockerCount === 0 ? 'success' : metrics.blockerCount <= 2 ? 'warn' : 'danger'}
              onClick={() => onTabSwitch('blockers')}
              clickable
            />
            <MetricChip
              value={metrics.unassignedCount}
              label="Unassigned"
              variant={metrics.unassignedCount === 0 ? 'success' : 'warn'}
            />
            <MetricChip
              value={metrics.overdueCount}
              label="Overdue"
              variant={metrics.overdueCount === 0 ? 'success' : 'danger'}
            />
          </div>

          {/* Issue breakdown bar */}
          <div style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6, color: 'var(--color-neutral-100)' }}>
              <span>Issue breakdown ({metrics.totalIssues} total)</span>
              <span>{metrics.doneIssues} done · {metrics.inProgressIssues} in progress · {metrics.toDoIssues} to do</span>
            </div>
            <div style={{ display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 }}>
              <div
                style={{
                  flex: metrics.doneIssues,
                  background: '#00875A',
                  borderRadius: '3px 0 0 3px',
                  transition: 'flex 0.6s ease',
                }}
              />
              <div
                style={{
                  flex: metrics.inProgressIssues,
                  background: '#0052CC',
                  transition: 'flex 0.6s ease',
                }}
              />
              <div
                style={{
                  flex: metrics.toDoIssues,
                  background: '#DFE1E6',
                  borderRadius: '0 3px 3px 0',
                  transition: 'flex 0.6s ease',
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 11, color: 'var(--color-neutral-100)' }}>
              <span><span style={{ color: '#00875A' }}>■</span> Done</span>
              <span><span style={{ color: '#0052CC' }}>■</span> In Progress</span>
              <span><span style={{ color: '#97A0AF' }}>■</span> To Do</span>
            </div>
          </div>
        </div>
      </div>

      {/* Insights + Quick Actions */}
      <div className="sp-grid sp-grid--2">
        <div className="sp-card">
          <div className="sp-card__header">
            <div className="sp-card__title">💡 AI Insights</div>
          </div>
          <div className="sp-insights">
            {insights.length > 0 ? (
              insights.map((insight: string, i: number) => (
                <div key={i} className="sp-insight">
                  <span>→</span>
                  <span>{insight}</span>
                </div>
              ))
            ) : (
              <div className="sp-insight">
                <span>✅</span>
                <span>Sprint looks healthy! No major issues detected.</span>
              </div>
            )}
          </div>
        </div>

        <div className="sp-card">
          <div className="sp-card__header">
            <div className="sp-card__title">⚡ Quick Actions</div>
          </div>
          <div className="sp-card__body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="sp-btn sp-btn--primary" onClick={() => onTabSwitch('blockers')}>
              🚫 View {blockerData?.summary?.total ?? 0} Blockers
            </button>
            <button className="sp-btn sp-btn--success" onClick={() => onTabSwitch('report')}>
              📄 Generate Confluence Report
            </button>
            <button className="sp-btn sp-btn--outline" onClick={() => onTabSwitch('mcp')}>
              🔌 Open MCP Inspector
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricChip({
  value, label, unit = '', variant = 'neutral', onClick, clickable,
}: {
  value: number;
  label: string;
  unit?: string;
  variant?: 'success' | 'warn' | 'danger' | 'neutral';
  onClick?: () => void;
  clickable?: boolean;
}) {
  return (
    <div
      className={`sp-metric-chip sp-metric-chip--${variant !== 'neutral' ? variant : ''}`}
      onClick={onClick}
      style={clickable ? { cursor: 'pointer' } : undefined}
      title={clickable ? `Click to view ${label}` : undefined}
    >
      <div className="sp-metric-chip__value">{value}{unit}</div>
      <div className="sp-metric-chip__label">{label}</div>
    </div>
  );
}

function BreakdownRow({
  label, value, max, color, plus,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  plus: boolean;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
        <span style={{ color: 'var(--color-neutral-200)' }}>{label}</span>
        <span style={{ fontWeight: 600, color }}>
          {plus ? '+' : '-'}{value}
        </span>
      </div>
      <div className="sp-progress">
        <div
          className="sp-progress__fill"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}
