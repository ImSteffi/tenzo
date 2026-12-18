#!/usr/bin/env bash
# One chat turn with the Claude Code login that is already in WSL. The request comes in on stdin, JSON goes out.
# No tools, no MCP servers, no project files: it runs in a new empty folder that is removed afterwards.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)" BIN="$HOME/.local/bin/claude"
[ -x "$BIN" ] || BIN="$(command -v claude || true)"
[ -n "$BIN" ] || { echo "claude not found" >&2; exit 127; }
SYSTEM="$(tr -d '\r' < "$HERE/chat-prompt.txt")" SCHEMA="$(tr -d '\r\n' < "$HERE/chat-schema.json")"
unset ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN # only the normal login, never a paid API key
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT; cd "$TMP"
timeout 75 "$BIN" -p --model sonnet --output-format json --tools "" --strict-mcp-config --safe-mode --disable-slash-commands \
  --no-session-persistence --system-prompt "$SYSTEM" --json-schema "$SCHEMA"
