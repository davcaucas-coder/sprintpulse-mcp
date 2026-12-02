export interface BlockerIssue {
    key: string;
    summary: string;
    status: string;
    priority: string;
    assignee: string | null;
    assigneeAvatar: string | null;
    dueDate: string | null;
    updatedAt: string;
    daysSinceUpdate: number;
    blockerType: 'high_priority' | 'unassigned' | 'overdue' | 'stale' | 'explicit_blocker';
    blockerReasons: string[];
    url: string;
}
export interface BlockerResult {
    blockers: BlockerIssue[];
    summary: {
        total: number;
        byType: Record<string, number>;
        criticalCount: number;
    };
    generatedAt: string;
}
export declare function detectBlockers(projectKey: string, sprintId?: string): Promise<BlockerResult>;
//# sourceMappingURL=blockerDetector.d.ts.map