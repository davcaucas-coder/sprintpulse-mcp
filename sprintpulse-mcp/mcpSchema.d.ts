export interface McpTool {
    name: string;
    description: string;
    inputSchema: {
        type: 'object';
        properties: Record<string, any>;
        required?: string[];
    };
}
export interface McpSchema {
    schema_version: string;
    server_name: string;
    server_description: string;
    tools: McpTool[];
    example_config: {
        kiro: object;
        claude_desktop: object;
    };
}
export declare function getMcpSchema(): McpSchema;
//# sourceMappingURL=mcpSchema.d.ts.map