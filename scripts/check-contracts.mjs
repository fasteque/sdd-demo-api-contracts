// Consistency checks between specs, schemas and docs.
// Needs ajv: npm install --no-save ajv@8   then: node scripts/check-contracts.mjs
import { readFileSync, readdirSync } from "node:fs";
import Ajv from "ajv";

const failures = [];
const fail = (msg) => failures.push(msg);

// 1. Every schema compiles as strict draft-07 JSON Schema.
const ajv = new Ajv({ strict: true, allErrors: true });
const schemaFiles = readdirSync("schemas").filter((f) => f.endsWith(".schema.json"));
const validators = {};
for (const file of schemaFiles) {
  try {
    validators[file] = ajv.compile(JSON.parse(readFileSync(`schemas/${file}`, "utf8")));
  } catch (e) {
    fail(`schemas/${file}: ${e.message}`);
  }
}

// 2. Every spec and schema is referenced from the docs summary.
const docsPath = "docs/api-guidelines.md";
const docs = readFileSync(docsPath, "utf8");
const specs = readdirSync("openspec/specs", { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);
for (const spec of specs) {
  if (!docs.includes(`openspec/specs/${spec}/spec.md`)) fail(`${docsPath}: does not reference spec "${spec}"`);
}
for (const file of schemaFiles) {
  if (!docs.includes(`schemas/${file}`)) fail(`${docsPath}: does not reference schemas/${file}`);
}

// 3. Each JSON example in the docs validates against the schema its section points to.
for (const section of docs.split(/^## /m).slice(1)) {
  const heading = section.split("\n", 1)[0].trim();
  const schemaRefs = [...section.matchAll(/schemas\/([\w.-]+\.schema\.json)/g)].map((m) => m[1]);
  const examples = [...section.matchAll(/```json\r?\n([\s\S]*?)```/g)].map((m) => m[1]);
  if (examples.length === 0) continue;
  if (schemaRefs.length !== 1) {
    fail(`${docsPath} "${heading}": JSON example(s) but ${schemaRefs.length} schema references (need exactly 1)`);
    continue;
  }
  const validate = validators[schemaRefs[0]];
  if (!validate) continue; // missing or broken schema already reported
  examples.forEach((src, i) => {
    let data;
    try {
      data = JSON.parse(src);
    } catch (e) {
      return fail(`${docsPath} "${heading}" example ${i + 1}: invalid JSON (${e.message})`);
    }
    if (!validate(data)) {
      fail(`${docsPath} "${heading}" example ${i + 1} does not match ${schemaRefs[0]}: ${ajv.errorsText(validate.errors)}`);
    }
  });
}

if (failures.length) {
  console.error(failures.map((f) => `✗ ${f}`).join("\n"));
  process.exit(1);
}
console.log(`✓ ${schemaFiles.length} schemas, ${specs.length} specs, docs examples consistent`);
