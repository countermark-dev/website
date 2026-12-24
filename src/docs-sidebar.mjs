// The docs menu, in the order of the docs brief (internal
// docs/countermark-docs-and-site-brief.md, section 6). Platform labels and
// release stages come from src/data/platforms.json, so the menu can't
// disagree with the platform pages. GA shows no pill in the menu; Public
// preview and Planned do.
import data from './data/platforms.json' with { type: 'json' };

const page = (slug, label) => ({ slug: `docs/${slug}`, label });
const stagePill = (stage) =>
  stage === 'ga' ? undefined : { text: data.stages[stage].short, variant: 'default', class: `stage stage-${stage}` };
const platform = (id) => {
  const p = data.platforms.find((x) => x.id === id);
  return { slug: p.href.replace(/^\//, ''), label: p.nav, badge: stagePill(p.stage), attrs: { 'data-stage': p.stage } };
};

export const sidebar = [
  { slug: 'docs', label: 'Docs home' },
  {
    label: 'Get started',
    items: [
      page('what-it-does', 'What Countermark does'),
      page('install', 'Install'),
      page('quickstart', 'Quickstart'),
      page('first-test', 'Your first real test'),
      page('use-cases', 'Use cases'),
    ],
  },
  {
    label: 'Countermark for Fabric',
    items: [
      page('fabric-workload', 'Overview'),
      page('fabric-workload/install', 'Add it to your organization'),
      page('fabric-workload/permissions', 'Permissions per source'),
      page('fabric-workload/first-check', 'Run your first check'),
      page('fabric-workload/trusted-definitions', 'Trusted definitions'),
      page('fabric-workload/schedules-and-alerts', 'Schedules and alerts'),
      page('fabric-workload/trial', 'The 7-day trial'),
      page('fabric-workload/buying', 'Buying and billing'),
      page('fabric-workload/partners', 'Partners'),
      page('fabric-workload/troubleshooting', 'Troubleshooting'),
      page('fabric-workload/faq', 'FAQ'),
    ],
  },
  {
    label: 'How-to guides',
    items: [
      page('test-fabric', 'Test a Microsoft Fabric data agent'),
      page('test-databricks', 'Test a Databricks Genie space'),
      page('test-foundry', 'Test a Microsoft Foundry agent'),
      page('test-snowflake', 'Test a Snowflake Cortex agent'),
      page('test-http', 'Test an agent you built (HTTP)'),
      page('test-mcp', 'Test an MCP agent'),
      page('write-tests', 'Write your own test file'),
      page('fix-and-rerun', 'Fix what failed and re-run only the failures'),
      page('compare-runs', 'Compare two runs'),
      page('repeat', 'Catch answers that change between runs'),
      page('github-actions', 'Add Countermark to GitHub Actions'),
      page('azure-devops', 'Add Countermark to Azure DevOps'),
      page('gates', 'Block a pull request when the score drops'),
      page('schedule', 'Run tests on a schedule'),
      page('after-changes', "Test after changing an agent's instructions or model"),
      page('row-level-security', 'Test with row-level security'),
      page('sign-in', 'Sign in, sign out and switch accounts'),
      page('service-principal', 'Use a service principal'),
      page('costs', 'Keep costs down'),
      page('proxy', 'Run behind a proxy or in a locked-down network'),
      page('ai-tools', 'Use Countermark with AI coding tools'),
      page('badge', 'Add the README badge'),
    ],
  },
  {
    label: 'Platforms',
    items: [
      ...['fabric', 'databricks', 'foundry', 'snowflake', 'cortex-agents', 'http', 'mcp', 'dbt', 'sqlserver', 'postgres', 'bigquery', 'kql', 'files'].map(platform),
      { slug: 'docs/databricks-dashboards', label: 'Databricks AI/BI dashboards', badge: stagePill('ga'), attrs: { 'data-stage': 'ga' } },
      page('release-stages', 'Release stages'),
    ],
  },
  {
    label: 'Concepts',
    items: [
      page('how-it-works', 'How Countermark works'),
      page('sources', 'Sources of truth'),
      page('report-visuals', 'Power BI report visuals'),
      page('discover', 'Find measures with discovery'),
      page('definitions', 'Confirm measure definitions'),
      page('tests-and-grades', 'Tests, grades and phrasings'),
      page('scoring', 'Scoring and tolerance'),
      page('why-it-failed', 'Why it failed (causes)'),
      page('consistency', 'Consistency and flip rate'),
      page('read-only', 'Read-only by design'),
      page('trust', 'What Countermark guarantees'),
      page('edge-cases', 'Edge cases'),
      page('privacy', 'Privacy and what leaves your machine'),
    ],
  },
  {
    label: 'Reference',
    items: [
      page('commands', 'CLI overview'),
      {
        label: 'Commands',
        collapsed: true,
        items: ['demo', 'init', 'doctor', 'discover', 'definitions', 'gen', 'run', 'report', 'diff', 'verify', 'auth-signout', 'ci-init', 'telemetry', 'self-update', 'version'].map((c) =>
          page(`commands/${c}`, c === 'auth-signout' ? 'countermark auth signout' : c === 'ci-init' ? 'countermark ci init' : `countermark ${c}`),
        ),
      },
      page('global-flags', 'Global flags'),
      page('config', 'countermark.yaml'),
      page('tests-file', 'Test file format'),
      page('environment', 'Environment variables'),
      page('exit-codes', 'Exit codes'),
      page('output', 'Output formats'),
      page('messages', 'Messages'),
      page('action', 'GitHub Action inputs and outputs'),
      page('glossary', 'Glossary'),
    ],
  },
  {
    label: 'Help',
    items: [
      page('troubleshooting', 'Troubleshooting'),
      page('faq', 'FAQ'),
      page('security', 'Security'),
      page('usage-data', 'Usage data'),
      { label: 'Changelog', link: '/changelog' },
      page('get-help', 'Get help'),
    ],
  },
];
