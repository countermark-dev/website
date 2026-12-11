// countermark.sh/install.sh: the same script, under the name its own header uses.
import script from '../data/cli/install.sh?raw';

export function GET() {
  return new Response(script, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
