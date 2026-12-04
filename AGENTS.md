# Project Conventions — sdd-demo-api-contracts

## What this repo is

This is an **OpenSpec store** — a standalone planning repository, not a code repo.
It holds platform-wide API conventions consumed by multiple independent microservices
(currently `sdd-demo`, `sdd-demo-products`, and future services).

There is no application code here. There is nothing to build or run, apart from the
consistency checks below.

## Layout

- `openspec/specs/` — the normative conventions (source of truth)
- `openspec/changes/` — active proposals; `openspec/changes/archive/` holds finished ones
- `schemas/` — reusable JSON Schema files that implement the specs
- `docs/api-guidelines.md` — human-readable summary of the specs
- `scripts/check-contracts.mjs` — checks that schemas and docs stay consistent with the specs

## What does NOT apply here

- No Compound Engineering plugin — there is no code to plan, implement, or review
- No tiers, no `ce-*` commands, no dependency whitelist
- No OpenAPI generation workflow — this repo does not implement any service's API,
  it only defines conventions those services should follow

## Setup

The OpenSpec skills are installed per machine, not committed to this repo. Install the
OpenSpec CLI (2.1 or newer), then run `openspec update` and answer Yes to set up your
tools — or, non-interactively, `openspec init --scope global --tools <ids>`.
Don't add copies of the built-in skills back into the repo.

## Workflow

Standard OpenSpec only:
`/openspec-propose` → human review → `/openspec-apply-change` → `/openspec-sync-specs` → `/openspec-archive-change`.

Since there is no code, `/openspec-apply-change` typically only produces documentation and shared
schema artifacts under `schemas/`, not application code.

## Checking your work

CI (`.github/workflows/validate.yml`) runs these on every push to `main` and every PR;
run them locally before committing:

- `openspec validate --specs --strict` — the specs are well-formed.
- `node scripts/check-contracts.mjs` (needs `npm install --no-save ajv@8.20.0` once) — every
  schema compiles, `docs/api-guidelines.md` references every spec and schema, and each
  JSON example in the docs validates against the schema its section points to. Each
  schema also needs invalid examples in `schemas/examples/invalid/<schema-name>/`: each must
  break exactly one rule, so the check catches a schema that has been loosened.
- In Claude Code, a hook (`scripts/post-edit-check.mjs`) runs both checks automatically
  after any edit under `openspec/specs/`, `schemas/` or `docs/` and reports failures back.
  It skips the schema/docs check until `ajv` is installed.
- `openspec validate --all` currently reports one expected failure:
  `define-api-contract-enforcement` is a deliberate backlog stub with no spec deltas yet.
  Do not "fix" it by adding placeholder specs or `skip_specs: true` — it gets real
  deltas when it is scoped.

## Rules

- Nothing defined here may reference a specific consuming service's field names,
  endpoints, or domain model — conventions must generalize across all services
- When a spec under `openspec/specs/` changes, update the matching file in `schemas/`
  and the summary in `docs/api-guidelines.md` in the same change, so the three never drift
- Tasks that require real-world coordination (team review, announcements, ownership
  decisions) must be left unchecked in `tasks.md` until that coordination genuinely
  happens — never marked done as a placeholder
