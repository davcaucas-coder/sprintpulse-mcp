export interface SprintVelocity {
    sprintId: string;
    sprintName: string;
    committed: number;
    completed: number;
    completionRate: number;
    startDate: string;
    endDate: string;
}
export interface VelocityResult {
    sprints: SprintVelocity[];
    averageVelocity: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    predictedNextSprint: number;
    insights: string[];
}
export declare function analyzeVelocity(projectKey: string, sprintCount?: number): Promise<VelocityResult>;
//# sourceMappingURL=velocityAnalyzer.d.ts.map