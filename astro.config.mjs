// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import { sidebar } from './src/docs-sidebar.mjs';
import scrollFocus from './src/plugins/scroll-focus.mjs';
import swaConfig from './src/plugins/swa-config.mjs';
import fillFacts from './src/plugins/fill-facts.mjs';
import { indexing } from './src/site.config.ts';

// Static output only: no server, no cookies, no third-party scripts.
export default defineConfig({
  site: 'https://countermark.sh',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  markdown: {
    // Light code blocks, and dark ones when dark is chosen (site.css swaps
    // to the --shiki-dark colours).
    shikiConfig: { themes: { light: 'github-light-default', dark: 'github-dark-default' }, defaultColor: 'light' },
  },
  integrations: [
    // Starlight adds a sitemap by itself, but it leaves out pages that aren't
    // .astro files, like the full example report.
    sitemap({ customPages: ['https://countermark.sh/example-report/full/'] }),
    // {{facts.key}} in the docs, from src/data/facts.ts. Before scrollFocus
    // and swaConfig, which work on the final HTML.
    fillFacts(),
    scrollFocus(),
    // After scrollFocus, so the script hashes are of the final HTML.
    swaConfig({ indexing }),
    starlight({
      title: 'Countermark docs',
      description: 'How to install Countermark, connect your data agent and read the results.',
      favicon: '/favicon.svg',
      disable404Route: true,
      pagefind: false,
      expressiveCode: false,
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 2 },
      head: [
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon-64.png', type: 'image/png', sizes: '64x64' } },
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon.ico', sizes: '32x32' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
        { tag: 'link', attrs: { rel: 'manifest', href: '/site.webmanifest' } },
        { tag: 'meta', attrs: { property: 'og:image', content: 'https://countermark.sh/social-card.png' } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: 'Countermark: tests for data agents' } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: 'https://countermark.sh/social-card.png' } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
      ],
      customCss: [
        '@fontsource/bricolage-grotesque/latin-700.css',
        '@fontsource/bricolage-grotesque/latin-800.css',
        '@fontsource/inter/latin-400.css',
        '@fontsource/inter/latin-500.css',
        '@fontsource/inter/latin-600.css',
        '@fontsource/inter/latin-700.css',
        '@fontsource/jetbrains-mono/latin-400.css',
        '@fontsource/jetbrains-mono/latin-500.css',
        '@fontsource/jetbrains-mono/latin-700.css',
        '@fontsource/atkinson-hyperlegible/latin-400.css',
        '@fontsource/atkinson-hyperlegible/latin-700.css',
        './src/styles/tokens.css',
        './src/styles/site.css',
        './src/styles/docs.css',
      ],
      components: {
        Head: './src/components/docs/Head.astro',
        PageFrame: './src/components/docs/PageFrame.astro',
        Header: './src/components/docs/Header.astro',
        Sidebar: './src/components/docs/Sidebar.astro',
        TwoColumnContent: './src/components/docs/TwoColumnContent.astro',
        ContentPanel: './src/components/docs/ContentPanel.astro',
        PageTitle: './src/components/docs/PageTitle.astro',
        MarkdownContent: './src/components/docs/MarkdownContent.astro',
        Footer: './src/components/docs/Footer.astro',
        ThemeProvider: './src/components/docs/Empty.astro',
        ThemeSelect: './src/components/docs/Empty.astro',
        Search: './src/components/docs/Empty.astro',
        MobileMenuToggle: './src/components/docs/Empty.astro',
        MobileMenuFooter: './src/components/docs/Empty.astro',
        PageSidebar: './src/components/docs/Empty.astro',
      },
      sidebar,
    }),
  ],
});
