@AGENTS.md

# Gemini CLI / Antigravity notes
- The block above is the full instruction set; follow its FIRST MESSAGE PROTOCOL on the first reply of every conversation. (If your tool does not expand the `@AGENTS.md` import, open `AGENTS.md` and read it first.)
- Skills: run `node tools/setup-agent.mjs` once so they appear in `.agent/skills` (Antigravity) and `.agents/skills`. Without it, read the `SKILL.md` by path.
- No hooks in this setup: never read `.env` files or print environment variables (the rule is in AGENTS.md).
