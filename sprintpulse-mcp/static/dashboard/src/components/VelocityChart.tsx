import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine, LineChart, Line,
} from 'recharts';

interface Props {
  velocityData: any;
  useSampleData: boolean;
}

const TREND_ICONS = { increasing: '📈', decreasing: '📉', stable: '➡️' };
const TREND_COLORS = { increasing: 'var(--color-success)', decreasing: 'var(--color-danger)', stable: 'var(--color-warning)' };

export function VelocityChart({ velocityData, useSampleData }: Props) {
  if (!velocityData) {
    return (
      <div className="sp-empty">
        <div className="sp-empty__icon">📈</div>
        <div className="sp-empty__title">No velocity data</div>
        <div className="sp-empty__text">Enable Demo Mode or complete at least one sprint to see velocity.</div>
      </div>
    );
  }

  const { sprints, averageVelocity, trend, predictedNextSprint, insights } = velocityData;

  if (sprints.length === 0) {
    return (
      <div className="sp-empty">
        <div className="sp-empty__icon">📊</div>
        <div className="sp-empty__title">No completed sprints yet</div>
        <div className="sp-empty__text">Complete your first sprint to start tracking velocity.</div>
      </div>
    );
  }

  const chartData = [
    ...sprints.map((s: any) => ({
      name: s.sprintName.replace(/^Sprint /, 'S'),
      Committed: s.committed,
      Completed: s.completed,
      Rate: s.completionRate,
    })),
    {
      name: 'Next (pred)',
      Committed: predictedNextSprint,
      Completed: 0,
      Rate: 0,
      predicted: true,
    },
  ];

  const lineData = sprints.map((s: any) => ({
    name: s.sprintName.replace(/^Sprint /, 'S'),
    velocity: s.completed,
    avg: averageVelocity,
  }));

  const trendColor = TREND_COLORS[trend as keyof typeof TREND_COLORS] ?? '#6B778C';
  const trendIcon = TREND_ICONS[trend as keyof typeof TREND_ICONS] ?? '➡️';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Summary cards */}
      <div className="sp-grid sp-grid--3">
        <StatCard
          value={averageVelocity}
          unit=" pts"
          label="Average Velocity"
          color="var(--color-brand)"
          sub="per sprint"
        />
        <StatCard
          value={predictedNextSprint}
          unit=" pts"
          label="Predicted Next Sprint"
          color="var(--color-success)"
          sub="weighted avg"
        />
        <div className="sp-card">
          <div className="sp-card__body" style={{ textAlign: 'center', padding: '20px 16px' }}>
            <div style={{ fontSize: 36, marginBottom: 4 }}>{trendIcon}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: trendColor, textTransform: 'capitalize' }}>
              {trend}
            </div>
            <div style={{ fontSize: 11, color: 'var(--color-neutral-100)', marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Velocity Trend
            </div>
          </div>
        </div>
      </div>

      {/* Bar chart: committed vs completed */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">📊 Committed vs Completed (Story Points)</div>
          {useSampleData && <span style={{ fontSize: 11, color: 'var(--color-neutral-100)' }}>Demo data</span>}
        </div>
        <div className="sp-card__body">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-neutral-30)" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-neutral-100)' }} />
              <YAxis tick={{ fontSize: 12, fill: 'var(--color-neutral-100)' }} />
              <Tooltip
                contentStyle={{
                  background: 'white',
                  border: '1px solid var(--color-neutral-40)',
                  borderRadius: 8,
                  fontSize: 13,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 13 }} />
              <ReferenceLine y={averageVelocity} stroke="#0052CC" strokeDasharray="4 4" label={{ value: `Avg ${averageVelocity}`, fill: '#0052CC', fontSize: 11 }} />
              <Bar dataKey="Committed" fill="#DFE1E6" radius={[4, 4, 0, 0]} name="Committed" />
              <Bar dataKey="Completed" fill="#0052CC" radius={[4, 4, 0, 0]} name="Completed" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Line chart: velocity over time */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">📈 Velocity Trend Line</div>
        </div>
        <div className="sp-card__body">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={lineData} margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-neutral-30)" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-neutral-100)' }} />
              <YAxis tick={{ fontSize: 12, fill: 'var(--color-neutral-100)' }} />
              <Tooltip
                contentStyle={{
                  background: 'white',
                  border: '1px solid var(--color-neutral-40)',
                  borderRadius: 8,
                  fontSize: 13,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 13 }} />
              <Line
                type="monotone"
                dataKey="velocity"
                stroke="#0052CC"
                strokeWidth={2.5}
                dot={{ fill: '#0052CC', r: 5 }}
                activeDot={{ r: 7 }}
                name="Velocity"
              />
              <Line
                type="monotone"
                dataKey="avg"
                stroke="#FF8B00"
                strokeDasharray="5 5"
                strokeWidth={1.5}
                dot={false}
                name="Average"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Sprint table */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">📋 Sprint Details</div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="sp-blockers-table">
            <thead>
              <tr>
                <th>Sprint</th>
                <th>Committed</th>
                <th>Completed</th>
                <th>Completion Rate</th>
                <th>vs Average</th>
              </tr>
            </thead>
            <tbody>
              {sprints.map((sprint: any) => {
                const diff = sprint.completed - averageVelocity;
                return (
                  <tr key={sprint.sprintId}>
                    <td style={{ fontWeight: 500 }}>{sprint.sprintName}</td>
                    <td>{sprint.committed}</td>
                    <td style={{ fontWeight: 600, color: 'var(--color-brand)' }}>{sprint.completed}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div
                          style={{
                            width: `${sprint.completionRate}%`,
                            maxWidth: 100,
                            height: 6,
                            background: sprint.completionRate >= 80 ? 'var(--color-success)' : sprint.completionRate >= 60 ? 'var(--color-warning)' : 'var(--color-danger)',
                            borderRadius: 3,
                          }}
                        />
                        <span style={{ fontSize: 12 }}>{sprint.completionRate}%</span>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          fontWeight: 600,
                          color: diff >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                        }}
                      >
                        {diff >= 0 ? '+' : ''}{diff}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Insights */}
      <div className="sp-card">
        <div className="sp-card__header">
          <div className="sp-card__title">💡 Velocity Insights</div>
        </div>
        <div className="sp-insights">
          {insights.map((insight: string, i: number) => (
            <div key={i} className="sp-insight">
              <span>→</span>
              <span>{insight}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ value, unit, label, color, sub }: { value: number; unit: string; label: string; color: string; sub?: string }) {
  return (
    <div className="sp-card">
      <div className="sp-card__body" style={{ textAlign: 'center', padding: '20px 16px' }}>
        <div style={{ fontSize: 36, fontWeight: 800, color, letterSpacing: -1 }}>
          {value}<span style={{ fontSize: 18 }}>{unit}</span>
        </div>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-neutral-300)', marginTop: 4 }}>
          {label}
        </div>
        {sub && (
          <div style={{ fontSize: 11, color: 'var(--color-neutral-100)', marginTop: 2 }}>{sub}</div>
        )}
      </div>
    </div>
  );
}
