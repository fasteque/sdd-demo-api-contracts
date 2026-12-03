// Claude Code PostToolUse hook: after an edit to specs, schemas or docs, run the
// consistency checks and report failures back to the agent (exit code 2).
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
let filePath = "";
try {
  filePath = JSON.parse(readFileSync(0, "utf8"))?.tool_input?.file_path ?? "";
} catch {
  process.exit(0);
}
const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/");
if (!/^(openspec\/specs|schemas|docs)\//.test(rel)) process.exit(0);

const checks = [["openspec validate --specs --strict --no-interactive", "spec validation"]];
if (existsSync(path.join(root, "node_modules", "ajv"))) {
  checks.push(["node scripts/check-contracts.mjs", "schema/docs consistency"]);
}

const failures = [];
for (const [cmd, name] of checks) {
  try {
    execSync(cmd, { cwd: root, stdio: "pipe", encoding: "utf8" });
  } catch (e) {
    failures.push(`${name} failed after editing ${rel}:\n${(e.stdout || "") + (e.stderr || "")}`.trim());
  }
}
if (failures.length) {
  process.stderr.write(failures.join("\n\n") + "\n");
  process.exit(2);
}
