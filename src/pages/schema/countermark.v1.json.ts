// The config schema at the URL its $id names, for editors.
import { reference } from '../../data/reference';

export function GET() {
  return new Response(JSON.stringify(reference.config_schema, null, 2) + '\n', {
    headers: { 'Content-Type': 'application/schema+json' },
  });
}
