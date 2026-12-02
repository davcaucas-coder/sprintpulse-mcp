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
exports.getSprintHealth = getSprintHealth;
const api_1 = __importStar(require("@forge/api"));
async function getSprintHealth(projectKey) {
    // Get project boards
    const boardsRes = await api_1.default
        .asApp()
        .requestJira((0, api_1.route) `/rest/agile/1.0/board?projectKeyOrId=${projectKey}&type=scrum`, {
        headers: { Accept: 'application/json' },
    });
    if (!boardsRes.ok) {
        throw new Error(`Failed to fetch boards: ${boardsRes.status}`);
    }
    const boardsData = await boardsRes.json();
    const boards = boardsData.values ?? [];
    if (boards.length === 0) {
        throw new Error(`No scrum board found for project ${projectKey}`);
    }
    const boardId = boards[0].id;
    // Get active sprint
    const sprintRes = await api_1.default
        .asApp()
        .requestJira((0, api_1.route) `/rest/agile/1.0/board/${boardId}/sprint?state=active`, {
        headers: { Accept: 'application/json' },
    });
    if (!sprintRes.ok) {
        throw new Error(`Failed to fetch sprints: ${sprintRes.status}`);
    }
    const sprintData = await sprintRes.json();
    const sprints = sprintData.values ?? [];
    const activeSprint = sprints[0] ?? null;
    // Get issues for the active sprint or all open issues
    let jql;
    if (activeSprint) {
        jql = `project = ${projectKey} AND sprint = ${activeSprint.id}`;
    }
    else {
        jql = `project = ${projectKey} AND sprint in openSprints()`;
    }
    const issuesRes = await api_1.default.asApp().requestJira((0, api_1.route) `/rest/api/3/search?jql=${jql}&maxResults=100&fields=status,priority,assignee,duedate,updated,issuetype,summary,labels`, { headers: { Accept: 'application/json' } });
    if (!issuesRes.ok) {
        throw new Error(`Failed to fetch issues: ${issuesRes.status}`);
    }
    const issuesData = await issuesRes.json();
    const issues = issuesData.issues ?? [];
    return computeSprintHealth(issues, activeSprint);
}
function computeSprintHealth(issues, activeSprint) {
    const now = new Date();
    let doneCount = 0;
    let inProgressCount = 0;
    let toDoCount = 0;
    let blockerCount = 0;
    let unassignedCount = 0;
    let overdueCount = 0;
    let staleCount = 0;
    const staleCutoff = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000); // 3 days
    for (const issue of issues) {
        const statusCategory = issue.fields?.status?.statusCategory?.key ?? '';
        const priority = issue.fields?.priority?.name ?? '';
        const assignee = issue.fields?.assignee;
        const dueDate = issue.fields?.duedate ? new Date(issue.fields.duedate) : null;
        const updated = issue.fields?.updated ? new Date(issue.fields.updated) : null;
        if (statusCategory === 'done')
            doneCount++;
        else if (statusCategory === 'indeterminate')
            inProgressCount++;
        else
            toDoCount++;
        if (priority === 'Highest' || priority === 'Blocker')
            blockerCount++;
        if (!assignee)
            unassignedCount++;
        if (dueDate && dueDate < now && statusCategory !== 'done')
            overdueCount++;
        if (updated && updated < staleCutoff && statusCategory !== 'done')
            staleCount++;
    }
    const total = issues.length || 1;
    const completionRate = Math.round((doneCount / total) * 100);
    // Score calculation (0-100)
    const completionScore = completionRate * 0.5; // up to 50 pts
    const blockerPenalty = Math.min(blockerCount * 8, 25);
    const stalePenalty = Math.min(staleCount * 5, 15);
    const unassignedPenalty = Math.min(unassignedCount * 3, 10);
    const score = Math.max(0, Math.round(completionScore + 50 - blockerPenalty - stalePenalty - unassignedPenalty));
    const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
    const insights = [];
    if (blockerCount > 0)
        insights.push(`${blockerCount} blocker${blockerCount > 1 ? 's' : ''} require immediate attention`);
    if (unassignedCount > 0)
        insights.push(`${unassignedCount} unassigned issue${unassignedCount > 1 ? 's' : ''} may cause delays`);
    if (staleCount > 0)
        insights.push(`${staleCount} issue${staleCount > 1 ? 's have' : ' has'} had no activity for 3+ days`);
    if (completionRate >= 80)
        insights.push('Sprint is on track for strong completion');
    if (overdueCount > 0)
        insights.push(`${overdueCount} overdue issue${overdueCount > 1 ? 's' : ''} need re-scoping or escalation`);
    let sprintInfo = null;
    if (activeSprint) {
        const endDate = new Date(activeSprint.endDate);
        const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / 86400000));
        sprintInfo = {
            id: String(activeSprint.id),
            name: activeSprint.name,
            startDate: activeSprint.startDate,
            endDate: activeSprint.endDate,
            daysRemaining,
        };
    }
    return {
        score,
        grade,
        metrics: {
            completionRate,
            blockerCount,
            unassignedCount,
            overdueCount,
            staleCount,
            totalIssues: issues.length,
            doneIssues: doneCount,
            inProgressIssues: inProgressCount,
            toDoIssues: toDoCount,
        },
        activeSprint: sprintInfo,
        insights,
        scoreBreakdown: {
            completionScore: Math.round(completionScore),
            blockerPenalty,
            stalePenalty,
            unassignedPenalty,
        },
    };
}
//# sourceMappingURL=sprintHealth.js.map