/**
 * MCP HTTP endpoint handler — exposes SprintPulse tools via JSON-RPC 2.0
 * compatible with the Model Context Protocol specification.
 *
 * This webtrigger accepts POST requests with MCP JSON-RPC payloads and
 * returns structured tool results consumable by Kiro, Claude, Rovo, etc.
 */
export declare function handler(event: any, _context: any): Promise<{
    statusCode: number;
    headers: Record<string, string>;
    body: string;
} | {
    statusCode: number;
    headers: {
        'Content-Type': string;
        'Access-Control-Allow-Origin': string;
        'Access-Control-Allow-Methods': string;
        'Access-Control-Allow-Headers': string;
    };
    body: string;
}>;
//# sourceMappingURL=mcp.d.ts.map