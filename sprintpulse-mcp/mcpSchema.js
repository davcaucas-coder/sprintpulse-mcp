"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMcpSchema = getMcpSchema;
function getMcpSchema() {
    return {
        schema_version: '2024-11-05',
        server_name: 'sprintpulse-mcp',
        server_description: 'SprintPulse MCP exposes sprint health metrics, blocker detection, velocity analysis, and Confluence report generation as MCP tools consumable by any MCP-compatible AI assistant (Kiro, Claude, Rovo).',
        tools: [
            {
                name: 'list_sprint_blockers',
                description: 'Returns all blocked, high-priority, unassigned, overdue, or stale issues in the current or specified Jira sprint. Useful for daily standups and risk assessment.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        project_key: {
                            type: 'string',
                            description: 'Jira project key (e.g. "PROJ")',
                        },
                        sprint_id: {
                            type: 'string',
                            description: 'Optional specific sprint ID. Defaults to the active sprint.',
                        },
                    },
                    required: ['project_key'],
                },
            },
            {
                name: 'analyze_velocity',
                description: 'Analyzes sprint velocity over the last N completed sprints and returns trend, average, and predicted next sprint capacity.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        project_key: {
                            type: 'string',
                            description: 'Jira project key (e.g. "PROJ")',
                        },
                        sprint_count: {
                            type: 'number',
                            description: 'Number of past sprints to analyze (default: 5)',
                            default: 5,
                        },
                    },
                    required: ['project_key'],
                },
            },
            {
                name: 'generate_status_report',
                description: 'Generates a comprehensive sprint status report in Markdown or creates a Confluence page. Includes health score, blocker summary, and velocity insight.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        project_key: {
                            type: 'string',
                            description: 'Jira project key (e.g. "PROJ")',
                        },
                        sprint_name: {
                            type: 'string',
                            description: 'Human-readable sprint name for the report title',
                        },
                        format: {
                            type: 'string',
                            enum: ['markdown', 'confluence'],
                            description: 'Output format (default: markdown)',
                            default: 'markdown',
                        },
                        space_key: {
                            type: 'string',
                            description: 'Confluence space key for page creation (only used when format=confluence)',
                        },
                    },
                    required: ['project_key', 'sprint_name'],
                },
            },
            {
                name: 'create_action_items',
                description: 'Generates a prioritized list of action items based on current sprint blockers and health issues. Suitable for retrospective preparation or stakeholder updates.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        project_key: {
                            type: 'string',
                            description: 'Jira project key (e.g. "PROJ")',
                        },
                        include_assignees: {
                            type: 'boolean',
                            description: 'Whether to include current assignees in the output (default: true)',
                            default: true,
                        },
                    },
                    required: ['project_key'],
                },
            },
        ],
        example_config: {
            kiro: {
                mcpServers: {
                    'sprintpulse-mcp': {
                        type: 'http',
                        url: 'https://your-forge-site.atlassian.net/x/invoke/sprintpulse-mcp/mcp-endpoint',
                        description: 'SprintPulse MCP — Sprint health, blockers, velocity & reports',
                    },
                },
            },
            claude_desktop: {
                mcpServers: {
                    'sprintpulse-mcp': {
                        command: 'npx',
                        args: [
                            '-y',
                            '@sprintpulse/mcp-bridge',
                            '--forge-url',
                            'https://your-forge-site.atlassian.net/x/invoke/sprintpulse-mcp/mcp-endpoint',
                        ],
                    },
                },
            },
        },
    };
}
//# sourceMappingURL=mcpSchema.js.map