import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

// kind: the Diátaxis kind of page (tutorial, how-to, reference, explanation).
// platform: an id from src/data/platforms.json; the page then shows that
// platform's release stage and limitations under its title, from the data.
export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({
      extend: z.object({
        kind: z.enum(['tutorial', 'how-to', 'reference', 'explanation', 'home']).optional(),
        platform: z.string().optional(),
      }),
    }),
  }),
};
