// Each platform's status, in one place. "live" means Countermark has run
// against the real service. "beta" means it's built from the platform's
// documented APIs and tested against fakes built from those docs, not yet
// against a real workspace. scripts/check-claims.mjs checks that every beta
// platform's page says so.

export type Status = 'live' | 'beta' | 'later';

export const statusText = {
  live: 'Run against the real service.',
  beta: "Built from the platform's documented APIs and tested against fakes built from those docs. We're testing it on real workspaces now.",
};

export const platforms: { href: string; status: Status; name: string; text: string; vendor?: string }[] = [
  { href: '/docs/foundry', status: 'live', name: 'Microsoft Foundry', text: 'Prompt agents, tested live. Hosted agents and published agent applications are built from the docs.' },
  { href: '/docs/http', status: 'live', name: 'Your own agent', text: 'LangGraph, CrewAI, the OpenAI Agents SDK, a FastAPI service, or any HTTP endpoint.' },
  { href: '/docs/mcp', status: 'live', name: 'MCP agents', text: 'Anything that answers questions through an MCP tool.' },
  { href: '/docs/fabric', status: 'beta', vendor: 'Microsoft', name: 'Microsoft Fabric and Power BI', text: 'Fabric data agents, tested against semantic models, example queries and lakehouse tables.' },
  { href: '/docs/databricks', status: 'beta', vendor: 'Databricks', name: 'Databricks Genie', text: 'Genie spaces, tested against metric views, example SQL and tables.' },
  { href: '/docs/snowflake', status: 'beta', vendor: 'Snowflake', name: 'Snowflake Cortex Analyst', text: 'Cortex Analyst, tested against semantic views and verified queries.' },
  { href: '/docs/cortex-agents', status: 'beta', vendor: 'Snowflake', name: 'Snowflake Cortex Agents', text: 'Cortex Agents, tested against the semantic views their Analyst tools use.' },
  { href: '/docs/dbt', status: 'later', name: 'dbt', text: 'MetricFlow metrics as a source of truth. Not in v0.1.' },
];

/** The sentence every beta platform's page starts with. */
export const betaNote = (vendor: string) =>
  `Built from ${vendor}'s documented APIs. Beta: we're testing it on real workspaces now.`;
