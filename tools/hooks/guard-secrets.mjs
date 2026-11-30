// Blocks reading secret files (.env, .env.local, *.key) via file-read tools or shell commands, and env-var dumps.
// Works as a hook for Cursor (beforeReadFile / beforeShellExecution: reads JSON on stdin, answers JSON on stdout)
// and for Claude Code (PreToolUse: reads {tool_name, tool_input}, blocks with exit code 2 + a message on stderr).
// Other agents (Codex, Antigravity, ...) have no hooks: the same rule is written in AGENTS.md. Fails open on any error.
let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let input = {};
  try { input = JSON.parse(raw || "{}"); } catch {}
  const claude = !!input.tool_name;
  const ti = claude ? input.tool_input || {} : input;
  const secretPath = /(^|[\\/])\.env(\.[\w.-]+)?$/i;
  const file = ti.file_path || ti.path || "";
  const cmd = ti.command || "";
  const readsEnv = /(\bcat\b|\btype\b|Get-Content|\bgc\b|\bmore\b|\bless\b|\bcp\b|Copy-Item|\bgrep\b|\brg\b|Select-String|\bcurl\b[^|]*-d\s*@)[^\n|;&]*\.env(\.local|\b)(?!\.example)/i.test(cmd);
  const dumpsEnv = /(\bprintenv\b|\benv\b\s*$|Get-ChildItem\s+env:|\bdir\s+env:|\bset\s*$)/i.test(cmd.trim());
  let msg = "";
  if (file && secretPath.test(file) && !/\.env\.example$/i.test(file)) msg = "Blocked: reading .env files is not allowed. Ask the user to set keys themselves; never print keys.";
  else if (cmd && (readsEnv || dumpsEnv)) msg = "Blocked: this command would print .env contents or environment variables. Do not expose keys.";
  if (claude) { if (msg) { console.error(msg); process.exit(2); } process.exit(0); }
  process.stdout.write(JSON.stringify(msg ? { permission: "deny", user_message: msg, agent_message: msg } : { permission: "allow" }));
  process.exit(0);
});
