// Each platform's status, in one place. Decided from the live-run records in
// the internal repo (reports/phase-07-release.md and the run of December 11,
// 2026): Microsoft Foundry prompt agents have a recorded run against the
// real service. So do Fabric data agents, signed in as a user (internal
// reports/fabric-live-test.md, December 13 and 14, 2026), and Databricks Genie,
// as a user and as a service principal (internal testing/databricks-live-test,
// December 14 and 15, 2026). Everything else is "public preview": built from the vendor's
// documented APIs and tested end to end against fakes and example agents, with
// no recorded run against a real workspace or someone's own agent yet.
// scripts/check-site.mjs checks that every preview platform's docs page starts
// with a "Public preview:" note saying there's no recorded run yet.

export type Status = 'live' | 'preview' | 'later';

export const statusName: Record<Status, string> = { live: 'Tested live', preview: 'Public preview', later: 'Later' };

export const statusText = {
  live: 'Run against the real service, with the run on record.',
  preview: "Built from the vendor's documented APIs and tested end to end against fakes and example agents. No recorded run against a real workspace yet.",
};

export interface Platform {
  href: string;
  status: Status;
  name: string;
  short: string;
  icon: 'hex' | 'plug' | 'grid' | 'db' | 'flake' | 'layers';
  tile: string;
  vendor?: string;
  /** Where the right answers come from. */
  truth: string;
  /** How Countermark asks the agent. */
  asks: string;
  /** What you need before you start. */
  need: string[];
}

export const platforms: Platform[] = [
  {
    href: '/docs/foundry', status: 'live', name: 'Microsoft Foundry', short: 'Foundry', icon: 'hex', tile: 'violet',
    truth: 'The data platform you choose', asks: 'Prompt agents on the Responses API, with nothing stored',
    need: ['The Foundry User role on the project', 'A browser sign-in, or the Azure CLI'],
  },
  {
    href: '/docs/http', status: 'preview', name: 'Your own agent over HTTP', short: 'HTTP', icon: 'plug', tile: 'ink', vendor: 'your agent',
    truth: 'The data platform you choose', asks: 'Your HTTP endpoint, one question per call',
    need: ["The agent's URL", 'Any headers it needs, from environment variables'],
  },
  {
    href: '/docs/mcp', status: 'preview', name: 'MCP agents', short: 'MCP', icon: 'plug', tile: 'sky', vendor: 'the MCP',
    truth: 'The data platform you choose', asks: 'Your MCP tool, over stdio or streamable HTTP',
    need: ['The MCP command or URL', 'The name of the tool that answers questions'],
  },
  {
    href: '/docs/fabric', status: 'live', name: 'Microsoft Fabric and Power BI', short: 'Fabric', icon: 'grid', tile: 'teal', vendor: 'Microsoft',
    truth: 'DAX on your semantic model', asks: 'Your Fabric data agent',
    need: ['A Microsoft sign-in with read access to the workspace', 'Read and Build permission on the semantic model'],
  },
  {
    href: '/docs/databricks', status: 'live', name: 'Databricks Genie', short: 'Genie', icon: 'db', tile: 'red', vendor: 'Databricks',
    truth: 'SQL on your metric views', asks: 'The Genie API. One conversation per question, deleted after',
    need: ['A browser sign-in to the workspace', 'Access to the Genie space and a SQL warehouse'],
  },
  {
    href: '/docs/snowflake', status: 'preview', name: 'Snowflake Cortex Analyst', short: 'Cortex Analyst', icon: 'flake', tile: 'sky', vendor: 'Snowflake',
    truth: 'SQL on your semantic views', asks: 'Cortex Analyst',
    need: ['A key pair or a programmatic access token', 'The SNOWFLAKE.CORTEX_USER role and SELECT on the view'],
  },
  {
    href: '/docs/cortex-agents', status: 'preview', name: 'Snowflake Cortex Agents', short: 'Cortex Agents', icon: 'flake', tile: 'sky', vendor: 'Snowflake',
    truth: 'SQL on the semantic views its Analyst tools use', asks: 'Your Cortex Agent',
    need: ['A key pair or a programmatic access token', 'USAGE on the agent and SELECT on its views'],
  },
];

export const later = [{ href: '/docs/dbt', name: 'dbt', text: 'MetricFlow metrics as a source of truth. Not in v0.1.' }];

