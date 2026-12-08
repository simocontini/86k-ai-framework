#!/usr/bin/env bash
set -euo pipefail

: "${RUNNER_TEMP:?Run this helper in GitHub Actions on a Linux x64 runner}"
: "${GITHUB_PATH:?GitHub Actions must provide GITHUB_PATH}"
target="$(mktemp -d "$RUNNER_TEMP/keel-oasdiff.XXXXXXXX")"
asset="oasdiff_1.42.0_linux_amd64.tar.gz"
sha256="38e86350eac8a1cb6e0dfe2e87b0fee04ebb44f552e2db693ce7284cbaed9462"

curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' \
  "https://github.com/oasdiff/oasdiff/releases/download/v1.42.0/$asset" --output "$target/$asset"
printf '%s  %s\n' "$sha256" "$target/$asset" | sha256sum --check
tar -xzf "$target/$asset" -C "$target" oasdiff
"$target/oasdiff" --version
printf '%s\n' "$target" >> "$GITHUB_PATH"
