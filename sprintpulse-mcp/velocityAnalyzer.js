"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeVelocity = analyzeVelocity;
const api_1 = __importStar(require("@forge/api"));
async function analyzeVelocity(projectKey, sprintCount = 5) {
    // Find board
    const boardRes = await api_1.default
        .asApp()
        .requestJira((0, api_1.route) `/rest/agile/1.0/board?projectKeyOrId=${projectKey}&type=scrum`, {
        headers: { Accept: 'application/json' },
    });
    if (!boardRes.ok)
        throw new Error(`Board fetch failed: ${boardRes.status}`);
    const boardData = await boardRes.json();
    const boardId = boardData.values?.[0]?.id;
    if (!boardId)
        throw new Error('No board found');
    // Get closed sprints
    const sprintRes = await api_1.default
        .asApp()
        .requestJira((0, api_1.route) `/rest/agile/1.0/board/${boardId}/sprint?state=closed&maxResults=${sprintCount}`, { headers: { Accept: 'application/json' } });
    if (!sprintRes.ok)
        throw new Error(`Sprint fetch failed: ${sprintRes.status}`);
    const sprintData = await sprintRes.json();
    const sprints = (sprintData.values ?? []).slice(-sprintCount);
    if (sprints.length === 0) {
        return {
            sprints: [],
            averageVelocity: 0,
            trend: 'stable',
            predictedNextSprint: 0,
            insights: ['No completed sprints found — velocity data will appear after your first sprint closes.'],
        };
    }
    // For each sprint, get story points
    const velocities = await Promise.all(sprints.map(async (sprint) => {
        const issuesRes = await api_1.default
            .asApp()
            .requestJira((0, api_1.route) `/rest/agile/1.0/sprint/${sprint.id}/issue?maxResults=100&fields=story_points,status,customfield_10016`, { headers: { Accept: 'application/json' } });
        let committed = 0;
        let completed = 0;
        if (issuesRes.ok) {
            const issueData = await issuesRes.json();
            for (const issue of issueData.issues ?? []) {
                const pts = issue.fields?.customfield_10016 ?? issue.fields?.story_points ?? 1;
                committed += pts;
                if (issue.fields?.status?.statusCategory?.key === 'done') {
                    completed += pts;
                }
            }
        }
        return {
            sprintId: String(sprint.id),
            sprintName: sprint.name,
            committed,
            completed,
            completionRate: committed > 0 ? Math.round((completed / committed) * 100) : 0,
            startDate: sprint.startDate ?? '',
            endDate: sprint.endDate ?? '',
        };
    }));
    const completedVelocities = velocities.map((v) => v.completed);
    const avg = completedVelocities.reduce((a, b) => a + b, 0) / (completedVelocities.length || 1);
    // Trend: compare first half vs second half
    const half = Math.floor(completedVelocities.length / 2);
    const firstHalf = completedVelocities.slice(0, half);
    const secondHalf = completedVelocities.slice(half);
    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / (firstHalf.length || 1);
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / (secondHalf.length || 1);
    let trend = 'stable';
    if (secondAvg > firstAvg * 1.1)
        trend = 'increasing';
    else if (secondAvg < firstAvg * 0.9)
        trend = 'decreasing';
    // Predict next sprint (weighted moving average)
    const weights = completedVelocities.map((_, i) => i + 1);
    const weightedSum = completedVelocities.reduce((acc, v, i) => acc + v * weights[i], 0);
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const predicted = Math.round(weightedSum / (totalWeight || 1));
    const insights = [];
    if (trend === 'increasing')
        insights.push('Velocity is trending upward — team is gaining momentum');
    if (trend === 'decreasing')
        insights.push('Velocity is declining — consider a team retrospective');
    if (avg > 0)
        insights.push(`Average velocity: ${Math.round(avg)} story points per sprint`);
    insights.push(`Predicted next sprint: ${predicted} story points`);
    return {
        sprints: velocities,
        averageVelocity: Math.round(avg),
        trend,
        predictedNextSprint: predicted,
        insights,
    };
}
//# sourceMappingURL=velocityAnalyzer.js.map