// countermark.sh/install.ps1: the PowerShell install script, copied from the CLI repo.
import script from '../data/cli/install.ps1?raw';

export function GET() {
  return new Response(script, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
