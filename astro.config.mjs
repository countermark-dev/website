// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import { sidebar } from './src/docs-sidebar.mjs';
import scrollFocus from './src/plugins/scroll-focus.mjs';
import swaConfig from './src/plugins/swa-config.mjs';
import { indexing } from './src/site.config.ts';

// Static output only: no server, no cookies, no third-party scripts.
export default defineConfig({
  site: 'https://countermark.sh',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  markdown: {
    // A dark theme whose comments are readable on the site's dark code blocks.
    shikiConfig: { theme: 'github-dark-default' },
  },
  integrations: [
    // Starlight adds a sitemap by itself, but it leaves out pages that aren't
    // .astro files, like the example report.
    sitemap({ customPages: ['https://countermark.sh/example-report/'] }),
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
      tableOfContents: false,
      head: [
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon-64.png', type: 'image/png', sizes: '64x64' } },
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon.ico', sizes: '32x32' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
        { tag: 'link', attrs: { rel: 'manifest', href: '/site.webmanifest' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0E0F12' } },
        { tag: 'meta', attrs: { property: 'og:image', content: 'https://countermark.sh/social-card.png' } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: 'Countermark: tests for data agents' } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: 'https://countermark.sh/social-card.png' } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
        { tag: 'script', content: "document.documentElement.classList.add('js')" },
      ],
      customCss: [
        '@fontsource/bricolage-grotesque/700.css',
        '@fontsource/bricolage-grotesque/800.css',
        '@fontsource/inter/400.css',
        '@fontsource/inter/600.css',
        '@fontsource/inter/700.css',
        '@fontsource/jetbrains-mono/400.css',
        '@fontsource/jetbrains-mono/700.css',
        '@fontsource/caveat/600.css',
        './src/styles/design.css',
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
