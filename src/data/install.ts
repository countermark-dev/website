// Every way to install Countermark. A method shows on the site only when
// `works` is true, and it's set true only after that method was checked on a
// real machine against a real release (the post-release checks in the
// internal repo's launch report).

export interface Method {
  id: string;
  name: string;
  icon: 'terminal' | 'windows' | 'beer' | 'scoop' | 'box' | 'pr';
  cmd: string;
  note: string;
  works: boolean;
}

export const methods: Method[] = [
  { id: 'curl', name: 'macOS and Linux', icon: 'terminal', cmd: 'curl -fsSL countermark.sh/install | sh', note: 'Checks the checksum, then installs to ~/.local/bin. No sudo.', works: false },
  { id: 'ps', name: 'Windows', icon: 'windows', cmd: 'irm countermark.sh/install.ps1 | iex', note: 'PowerShell. Checks the checksum and installs for your user only.', works: false },
  { id: 'brew', name: 'Homebrew', icon: 'beer', cmd: 'brew install countermark-dev/tap/countermark', note: 'macOS and Linux. Updates with brew upgrade.', works: false },
  { id: 'scoop', name: 'Scoop', icon: 'scoop', cmd: 'scoop bucket add countermark https://github.com/countermark-dev/scoop-bucket\nscoop install countermark', note: 'Windows, no admin rights.', works: false },
  { id: 'winget', name: 'winget', icon: 'windows', cmd: 'winget install Countermark.Countermark', note: 'The Windows package manager.', works: false },
  { id: 'docker', name: 'Docker', icon: 'box', cmd: 'docker run --rm ghcr.io/countermark-dev/countermark demo', note: 'Runs as non-root. amd64 and arm64.', works: false },
  { id: 'action', name: 'GitHub Action', icon: 'pr', cmd: 'uses: countermark-dev/setup-countermark@v1', note: 'Fails a pull request when the score drops below your gate.', works: false },
];

export const working = methods.filter((m) => m.works);
export const oneLiner = methods.find((m) => m.id === 'curl')!;
