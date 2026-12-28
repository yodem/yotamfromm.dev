#!/usr/bin/env zsh
# Store the Exa API key in the macOS Keychain and export it from ~/.zshenv, so the research gatherer
# (gather.mjs reads EXA_API_KEY from the environment) and every new shell see it. The key never lands in a file.
# Run it yourself: ! zsh web/scripts/content/research/set-exa-key.sh
set -euo pipefail

SERVICE="exa-api-key"
LINE='export EXA_API_KEY="$(security find-generic-password -s exa-api-key -w 2>/dev/null)"'

read -rs "key?Exa API key (input hidden): "
echo
[[ -n "$key" ]] || { echo "No key given; nothing changed." >&2; exit 1; }

security add-generic-password -U -a "$USER" -s "$SERVICE" -w "$key"
unset key
echo "Saved to Keychain as '$SERVICE'."

touch ~/.zshenv
if grep -qF "$LINE" ~/.zshenv; then
  echo "~/.zshenv already exports EXA_API_KEY."
else
  printf '\n# Exa key for the yotam-site research gatherer (value lives in the Keychain)\n%s\n' "$LINE" >> ~/.zshenv
  echo "Added the export to ~/.zshenv."
fi

export EXA_API_KEY="$(security find-generic-password -s "$SERVICE" -w)"
[[ -n "$EXA_API_KEY" ]] && echo "OK: EXA_API_KEY resolves (${#EXA_API_KEY} chars). New shells pick it up."
