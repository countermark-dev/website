// countermark.sh/install: the shell install script, copied from the CLI repo
// (src/data/cli/install.sh, checked in CI against its main branch).
import script from '../data/cli/install.sh?raw';

export function GET() {
  return new Response(script, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
