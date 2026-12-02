/**
 * Sample sprint data for judges testing on empty Jira projects.
 * Simulates a realistic mid-sprint scenario.
 */
export declare const SAMPLE_DATA: {
    sprintHealth: {
        score: number;
        grade: "C";
        metrics: {
            completionRate: number;
            blockerCount: number;
            unassignedCount: number;
            overdueCount: number;
            staleCount: number;
            totalIssues: number;
            doneIssues: number;
            inProgressIssues: number;
            toDoIssues: number;
        };
        activeSprint: {
            id: string;
            name: string;
            startDate: string;
            endDate: string;
            daysRemaining: number;
        };
        insights: string[];
        scoreBreakdown: {
            completionScore: number;
            blockerPenalty: number;
            stalePenalty: number;
            unassignedPenalty: number;
        };
    };
    blockers: {
        blockers: ({
            key: string;
            summary: string;
            status: string;
            priority: string;
            assignee: null;
            assigneeAvatar: null;
            dueDate: string;
            updatedAt: string;
            daysSinceUpdate: number;
            blockerType: "high_priority";
            blockerReasons: string[];
            url: string;
        } | {
            key: string;
            summary: string;
            status: string;
            priority: string;
            assignee: string;
            assigneeAvatar: null;
            dueDate: null;
            updatedAt: string;
            daysSinceUpdate: number;
            blockerType: "explicit_blocker";
            blockerReasons: string[];
            url: string;
        } | {
            key: string;
            summary: string;
            status: string;
            priority: string;
            assignee: string;
            assigneeAvatar: null;
            dueDate: null;
            updatedAt: string;
            daysSinceUpdate: number;
            blockerType: "stale";
            blockerReasons: string[];
            url: string;
        } | {
            key: string;
            summary: string;
            status: string;
            priority: string;
            assignee: null;
            assigneeAvatar: null;
            dueDate: null;
            updatedAt: string;
            daysSinceUpdate: number;
            blockerType: "unassigned";
            blockerReasons: string[];
            url: string;
        })[];
        summary: {
            total: number;
            byType: {
                high_priority: number;
                explicit_blocker: number;
                stale: number;
                unassigned: number;
            };
            criticalCount: number;
        };
        generatedAt: string;
    };
    velocity: {
        sprints: {
            sprintId: string;
            sprintName: string;
            committed: number;
            completed: number;
            completionRate: number;
            startDate: string;
            endDate: string;
        }[];
        averageVelocity: number;
        trend: "stable";
        predictedNextSprint: number;
        insights: string[];
    };
    actionItems: {
        action_items: {
            issue_key: string;
            action: string;
            priority: string;
            assignee: string;
            reasons: string[];
        }[];
        generated_at: string;
    };
};
//# sourceMappingURL=sampleData.d.ts.map