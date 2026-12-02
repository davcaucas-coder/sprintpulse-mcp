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
exports.detectBlockers = detectBlockers;
const api_1 = __importStar(require("@forge/api"));
async function detectBlockers(projectKey, sprintId) {
    const sprintClause = sprintId ? `sprint = ${sprintId}` : `sprint in openSprints()`;
    const jql = `project = ${projectKey} AND ${sprintClause} AND statusCategory != Done`;
    const res = await api_1.default.asApp().requestJira((0, api_1.route) `/rest/api/3/search?jql=${jql}&maxResults=100&fields=summary,status,priority,assignee,duedate,updated,labels,issuetype`, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
        throw new Error(`Jira search failed: ${res.status}`);
    }
    const data = await res.json();
    const issues = data.issues ?? [];
    const now = new Date();
    const blockers = [];
    for (const issue of issues) {
        const reasons = [];
        const types = [];
        const priority = issue.fields?.priority?.name ?? 'Medium';
        const assignee = issue.fields?.assignee;
        const dueDate = issue.fields?.duedate ? new Date(issue.fields.duedate) : null;
        const updated = new Date(issue.fields?.updated ?? now);
        const daysSinceUpdate = Math.floor((now.getTime() - updated.getTime()) / 86400000);
        const labels = issue.fields?.labels ?? [];
        const statusName = issue.fields?.status?.name ?? '';
        if (priority === 'Highest' || priority === 'Blocker') {
            reasons.push(`Priority: ${priority}`);
            types.push('high_priority');
        }
        if (!assignee) {
            reasons.push('No assignee');
            types.push('unassigned');
        }
        if (dueDate && dueDate < now) {
            const overdueDays = Math.ceil((now.getTime() - dueDate.getTime()) / 86400000);
            reasons.push(`Overdue by ${overdueDays} day${overdueDays > 1 ? 's' : ''}`);
            types.push('overdue');
        }
        if (daysSinceUpdate >= 3) {
            reasons.push(`No activity for ${daysSinceUpdate} days`);
            types.push('stale');
        }
        if (labels.some((l) => l.toLowerCase().includes('blocked') || l.toLowerCase().includes('blocker'))) {
            reasons.push('Labelled as blocked');
            types.push('explicit_blocker');
        }
        if (statusName.toLowerCase().includes('blocked')) {
            reasons.push(`Status: ${statusName}`);
            types.push('explicit_blocker');
        }
        if (reasons.length > 0) {
            blockers.push({
                key: issue.key,
                summary: issue.fields?.summary ?? '',
                status: statusName,
                priority,
                assignee: assignee?.displayName ?? null,
                assigneeAvatar: assignee?.avatarUrls?.['48x48'] ?? null,
                dueDate: issue.fields?.duedate ?? null,
                updatedAt: issue.fields?.updated ?? '',
                daysSinceUpdate,
                blockerType: types[0],
                blockerReasons: reasons,
                url: `https://your-site.atlassian.net/browse/${issue.key}`,
            });
        }
    }
    // Sort: explicit blockers first, then by priority, then stale
    blockers.sort((a, b) => {
        const order = { explicit_blocker: 0, high_priority: 1, overdue: 2, unassigned: 3, stale: 4 };
        return (order[a.blockerType] ?? 5) - (order[b.blockerType] ?? 5);
    });
    const byType = {};
    for (const b of blockers) {
        byType[b.blockerType] = (byType[b.blockerType] ?? 0) + 1;
    }
    return {
        blockers,
        summary: {
            total: blockers.length,
            byType,
            criticalCount: blockers.filter((b) => ['explicit_blocker', 'high_priority'].includes(b.blockerType)).length,
        },
        generatedAt: now.toISOString(),
    };
}
//# sourceMappingURL=blockerDetector.js.map