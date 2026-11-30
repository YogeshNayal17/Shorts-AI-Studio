@AGENTS.md

# Claude Code notes
- The block above is the full instruction set; follow its FIRST MESSAGE PROTOCOL on the first reply of every conversation.
- Skills: run `node tools/setup-agent.mjs` once so Claude Code finds them in `.claude/skills` (general skills plus every niche's skills). Without it, read the `SKILL.md` by path.
- `.claude/settings.json` registers the secret-file guard (`tools/hooks/guard-secrets.mjs`). Test it with `node tools/hooks/run-tests.mjs`.
