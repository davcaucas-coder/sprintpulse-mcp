import React, { useState } from 'react';

interface Props {
  blockerData: any;
  useSampleData: boolean;
  onRefresh: () => void;
}

type SortKey = 'priority' | 'days' | 'type';

const PRIORITY_ORDER: Record<string, number> = {
  Blocker: 0, Highest: 1, High: 2, Medium: 3, Low: 4,
};

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  explicit_blocker: { label: '🛑 Blocked', color: 'var(--color-danger)' },
  high_priority: { label: '🔥 High Priority', color: '#FF5630' },
  overdue: { label: '⏰ Overdue', color: '#FF8B00' },
  unassigned: { label: '👤 Unassigned', color: '#6554C0' },
  stale: { label: '😴 Stale', color: 'var(--color-neutral-100)' },
};

export function BlockersList({ blockerData, useSampleData, onRefresh }: Props) {
  const [sort, setSort] = useState<SortKey>('priority');
  const [filter, setFilter] = useState<string>('all');

  if (!blockerData) {
    return (
      <div className="sp-empty">
        <div className="sp-empty__icon">🚫</div>
        <div className="sp-empty__title">No blocker data</div>
        <div className="sp-empty__text">Enable Demo Mode to see sample blockers.</div>
      </div>
    );
  }

  const { blockers, summary } = blockerData;

  let filtered = [...blockers];
  if (filter !== 'all') filtered = filtered.filter((b: any) => b.blockerType === filter);

  if (sort === 'priority') {
    filtered.sort((a: any, b: any) => (PRIORITY_ORDER[a.priority] ?? 5) - (PRIORITY_ORDER[b.priority] ?? 5));
  } else if (sort === 'days') {
    filtered.sort((a: any, b: any) => b.daysSinceUpdate - a.daysSinceUpdate);
  } else if (sort === 'type') {
    const typeOrder: Record<string, number> = { explicit_blocker: 0, high_priority: 1, overdue: 2, unassigned: 3, stale: 4 };
    filtered.sort((a: any, b: any) => (typeOrder[a.blockerType] ?? 5) - (typeOrder[b.blockerType] ?? 5));
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Summary cards */}
      <div className="sp-grid sp-grid--4">
        <SummaryCard value={summary.total} label="Total Flagged" color="var(--color-brand)" />
        <SummaryCard value={summary.criticalCount} label="Critical" color="var(--color-danger)" />
        <SummaryCard value={summary.byType?.unassigned ?? 0} label="Unassigned" color="#6554C0" />
        <SummaryCard value={summary.byType?.stale ?? 0} label="Stale (3+ days)" color="var(--color-warning)" />
      </div>

      {/* Filters and sort */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">🚫 Blockers & At-Risk Issues</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              className="sp-tool-selector"
              style={{ maxWidth: 160, flex: 'none' }}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All types</option>
              <option value="explicit_blocker">🛑 Blocked</option>
              <option value="high_priority">🔥 High Priority</option>
              <option value="overdue">⏰ Overdue</option>
              <option value="unassigned">👤 Unassigned</option>
              <option value="stale">😴 Stale</option>
            </select>
            <select
              className="sp-tool-selector"
              style={{ maxWidth: 140, flex: 'none' }}
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              <option value="priority">Sort: Priority</option>
              <option value="type">Sort: Type</option>
              <option value="days">Sort: Staleness</option>
            </select>
            <button className="sp-btn sp-btn--ghost sp-btn--sm" onClick={onRefresh}>↻</button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="sp-empty" style={{ padding: '32px 24px' }}>
            <div className="sp-empty__icon">✅</div>
            <div className="sp-empty__title">No issues found</div>
            <div className="sp-empty__text">
              {filter !== 'all' ? 'No issues match this filter.' : 'No blockers in this sprint!'}
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="sp-blockers-table">
              <thead>
                <tr>
                  <th>Issue</th>
                  <th>Summary</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                  <th>Stale (days)</th>
                  <th>Reasons</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((blocker: any) => (
                  <BlockerRow key={blocker.key} blocker={blocker} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Action suggestions */}
      {summary.criticalCount > 0 && (
        <div className="sp-card" style={{ borderLeft: '4px solid var(--color-danger)' }}>
          <div className="sp-card__header">
            <div className="sp-card__title">🎯 Recommended Actions</div>
          </div>
          <div className="sp-card__body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {blockers
                .filter((b: any) => ['explicit_blocker', 'high_priority'].includes(b.blockerType))
                .slice(0, 5)
                .map((b: any) => (
                  <div key={b.key} className="sp-insight">
                    <span>→</span>
                    <span>
                      <strong>{b.key}</strong>:{' '}
                      {b.assignee ? `Escalate with ${b.assignee}` : 'Assign immediately'} —{' '}
                      {b.summary}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="sp-card">
      <div className="sp-card__body" style={{ textAlign: 'center', padding: '20px 16px' }}>
        <div style={{ fontSize: 32, fontWeight: 800, color, letterSpacing: -1 }}>{value}</div>
        <div style={{ fontSize: 12, color: 'var(--color-neutral-100)', marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {label}
        </div>
      </div>
    </div>
  );
}

function BlockerRow({ blocker }: { blocker: any }) {
  const typeInfo = TYPE_LABELS[blocker.blockerType] ?? { label: blocker.blockerType, color: '#6B778C' };

  const priorityClass =
    blocker.priority === 'Highest' || blocker.priority === 'Blocker'
      ? 'highest'
      : blocker.priority === 'High'
      ? 'high'
      : blocker.priority === 'Medium'
      ? 'medium'
      : 'low';

  return (
    <tr>
      <td>
        <a className="sp-blocker-key" href={blocker.url} target="_blank" rel="noopener noreferrer">
          {blocker.key}
        </a>
      </td>
      <td>
        <span className="sp-truncate" style={{ maxWidth: 300, display: 'block' }}>
          {blocker.summary}
        </span>
      </td>
      <td>
        <span style={{ fontSize: 12, color: typeInfo.color, fontWeight: 600, whiteSpace: 'nowrap' }}>
          {typeInfo.label}
        </span>
      </td>
      <td>
        <span className={`sp-priority-badge sp-priority-badge--${priorityClass}`}>
          {blocker.priority}
        </span>
      </td>
      <td>
        {blocker.assignee ? (
          <span style={{ fontSize: 13 }}>{blocker.assignee}</span>
        ) : (
          <span className="sp-unassigned">Unassigned</span>
        )}
      </td>
      <td>
        <span
          style={{
            fontWeight: blocker.daysSinceUpdate >= 3 ? 700 : 400,
            color: blocker.daysSinceUpdate >= 5
              ? 'var(--color-danger)'
              : blocker.daysSinceUpdate >= 3
              ? 'var(--color-warning)'
              : 'var(--color-neutral-200)',
          }}
        >
          {blocker.daysSinceUpdate}d
        </span>
      </td>
      <td>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          {blocker.blockerReasons.map((r: string, i: number) => (
            <span
              key={i}
              className={`sp-reason-tag ${
                r.includes('Overdue') || r.includes('Blocked')
                  ? 'sp-reason-tag--danger'
                  : r.includes('No assignee') || r.includes('activity')
                  ? 'sp-reason-tag--warn'
                  : ''
              }`}
            >
              {r}
            </span>
          ))}
        </div>
      </td>
    </tr>
  );
}
