// The docs menu, in the design's order. Labels are what the menu shows.
const page = (slug, label) => ({ slug: `docs/${slug}`, label });

export const sidebar = [
  { label: 'Start', items: [page('quickstart', 'Quickstart'), page('install', 'Install'), page('demo', 'Run the demo')] },
  {
    label: 'Concepts',
    items: [page('how-it-works', 'How it works'), page('sources', 'Sources of truth'), page('scoring', 'Grades and scoring'), page('why-it-failed', 'Why it failed')],
  },
  {
    label: 'Platforms',
    items: [
      page('fabric', 'Fabric and Power BI (public preview)'),
      page('databricks', 'Databricks Genie (public preview)'),
      page('snowflake', 'Snowflake Cortex Analyst (public preview)'),
      page('cortex-agents', 'Snowflake Cortex Agents (public preview)'),
      page('foundry', 'Microsoft Foundry'),
      page('http', 'Your own agent over HTTP (public preview)'),
      page('mcp', 'MCP agents (public preview)'),
      page('dbt', 'dbt (later)'),
    ],
  },
  {
    label: 'Reference',
    items: [page('commands', 'Commands'), page('config', 'countermark.yaml'), page('tests-file', 'Test file format'), page('exit-codes', 'Exit codes'), page('output', 'Reading the output')],
  },
  {
    label: 'Guides',
    items: [
      page('github-actions', 'GitHub Actions'),
      page('repeat', 'Asking each question more than once'),
      page('azure-devops', 'Azure DevOps'),
      page('ai-tools', 'Using AI coding tools'),
      page('badge', 'README badge'),
      page('security', 'Security and privacy'),
      page('usage-data', 'Usage data'),
      page('troubleshooting', 'Troubleshooting'),
    ],
  },
];
