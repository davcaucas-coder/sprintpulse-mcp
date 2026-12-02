export interface SprintHealthResult {
    score: number;
    grade: 'A' | 'B' | 'C' | 'D' | 'F';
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
    } | null;
    insights: string[];
    scoreBreakdown: {
        completionScore: number;
        blockerPenalty: number;
        stalePenalty: number;
        unassignedPenalty: number;
    };
}
export declare function getSprintHealth(projectKey: string): Promise<SprintHealthResult>;
//# sourceMappingURL=sprintHealth.d.ts.map