import type { SprintHealthResult } from './sprintHealth';
import type { BlockerResult } from './blockerDetector';
import type { VelocityResult } from './velocityAnalyzer';
interface ReportInput {
    projectKey: string;
    sprintName: string;
    spaceKey?: string;
    healthData: SprintHealthResult;
    blockerData: BlockerResult;
    velocityData: VelocityResult;
}
export declare function generateConfluenceReport(input: ReportInput): Promise<{
    type: string;
    pageId: any;
    title: any;
    url: any;
    spaceKey: string;
}>;
export {};
//# sourceMappingURL=confluenceReporter.d.ts.map