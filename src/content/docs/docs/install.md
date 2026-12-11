---
title: Install
description: One binary. No runtime, no account. Pick whichever you already use.
---

> Every option on this page is **available at launch**. Until then there's no public release to install.

## macOS and Linux

```
# the install script
curl -fsSL countermark.sh/install | sh

# Homebrew
brew install --cask countermark-dev/tap/countermark
```

The script finds your OS and CPU, downloads the matching release archive and `checksums.txt` from GitHub Releases, checks the archive's SHA-256, checks the signature on `checksums.txt` if `cosign` is installed, and puts `countermark` in `~/.local/bin`. It never uses sudo.

Settings, all optional, as environment variables:

| Variable | What it does |
|---|---|
| `CM_VERSION` | A version to install, like `0.1.0`. The latest by default |
| `CM_INSTALL_DIR` | Where to put the binary. `~/.local/bin` by default |
| `CM_ARCH` | The CPU build to get, `amd64` or `arm64`. Found by itself by default |
| `CM_DOWNLOAD_URL` | Where releases are, for a mirror. GitHub by default |

The script is at [countermark.sh/install](/install) (also [/install.sh](/install.sh)). Read it before you run it.

## Windows

```
# PowerShell
irm countermark.sh/install.ps1 | iex

# Scoop
scoop bucket add countermark https://github.com/countermark-dev/scoop-bucket
scoop install countermark

# winget
winget install Countermark.Countermark
```

The PowerShell script does what the shell script does and puts `countermark.exe` in `%LOCALAPPDATA%\Programs\countermark`. It doesn't need admin rights. It takes the same settings. It's at [countermark.sh/install.ps1](/install.ps1).

> Downloading the .exe straight from a browser shows a SmartScreen warning, because the Windows build isn't code-signed yet. The script, Scoop and winget avoid it.

## Docker

```
docker run --rm -v "$PWD:/work" ghcr.io/countermark-dev/countermark run
```

The image has the binary and nothing else, runs as a user that isn't root, works in `/work`, and has usage data turned off.

## GitHub Actions

```yaml
- uses: countermark-dev/setup-countermark@v1
```

See [GitHub Actions](/docs/github-actions).

## Check it worked

```
$ countermark version
```

## Update and remove

| Installed with | Update | Remove |
|---|---|---|
| Script | `countermark self-update` | Delete the binary: `rm ~/.local/bin/countermark` |
| Homebrew | `brew upgrade countermark` | `brew uninstall countermark` |
| Scoop | `scoop update countermark` | `scoop uninstall countermark` |
| winget | `winget upgrade Countermark.Countermark` | `winget uninstall Countermark.Countermark` |

`countermark self-update --check` only says whether there's a newer version.

## Verify a download

Every release has `checksums.txt` and a Sigstore signature for it, `checksums.txt.sigstore.json`, so you can check the files were built by the release workflow in the public repo:

```
cosign verify-blob checksums.txt \
  --bundle checksums.txt.sigstore.json \
  --certificate-identity-regexp '^https://github.com/countermark-dev/countermark/\.github/workflows/release\.yml@refs/tags/v' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
sha256sum --check --ignore-missing checksums.txt
```
