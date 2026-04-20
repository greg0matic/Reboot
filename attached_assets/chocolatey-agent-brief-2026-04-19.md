# Chocolatey — Agent Bootstrap Brief

*Paste this as your first message to the agent in the new Chocolatey Replit project, or save as `BRIEF.md` at the repo root and tell the agent to read it first.*

---

## 1. What you're building

**Chocolatey** (working name; CHOC for short) is an AI-native brainstorming and planning workspace. It is the tool a solo builder uses to think out loud with an AI, never lose anything they say, and watch raw conversation crystallize into structured concepts, decisions, open questions, and a living dev list.

The planning tool itself can also expose its data via MCP, so that the same AI working *in other projects* can read the planning context directly — closing the brainstorm-to-build loop.

A full sketch of the product lives at `attached_assets/atelier-sketch-2026-04-19.md` (working name "Atelier" was renamed to Chocolatey). Read it before scaffolding anything.

## 2. Reference architecture

A sibling Replit project, **AOra**, is exposing its architecture via MCP. Its patterns are the foundation we want to inherit. Specifically, before scaffolding anything, do the following in order:

1. Read AOra's `ARCHITECTURE.md` via the MCP resource it exposes.
2. Inspect AOra's file tree via the MCP resource it exposes.
3. Note the conventions used for: project layout, frontend framework setup, backend framework setup, database (ORM, schema location, migration pattern), authentication pattern, environment configuration, build/deploy setup, testing approach (if any).
4. Briefly summarize back to the user what you observed and what you intend to inherit.

Do not read AOra's business logic. Do not copy AOra's domain code. Read only the architectural shape.

## 3. What to inherit from AOra

Inherit (copy patterns, adapt to Chocolatey):
- Project layout convention (folder structure, separation of client/server/shared)
- TypeScript configuration
- Build tooling and dev server setup
- Database ORM choice and schema-file location
- Routing pattern (frontend and backend)
- State management / data-fetching pattern
- UI component library and styling system
- Authentication pattern (if Chocolatey needs auth — see scope below)
- Environment variable handling
- Deploy/publish configuration

Do not inherit:
- Any AOra-specific schema, table, or domain model
- Any AOra-specific UI components beyond the foundational ones
- Any AOra-specific business logic, services, or external integrations

## 4. Scope — v0 then v0.1

**v0 (POC, days of work):** Prove the MCP plumbing works.
- Bare-bones project scaffolded in AOra's pattern.
- A single data store (could be markdown files in a directory, or a single Postgres table) holding "concepts."
- A minimal MCP server exposing those concepts as a readable resource.
- No real UI required for v0 if it slows you down. A single page that lists concepts is sufficient.
- Goal: another Replit project (Reboot) configured to point at v0's MCP server can read the concepts.

**v0.1 (Reboot's planning needs):** Real product, scoped to one project.
- Data model: Concept, Decision, Open Question, Principle, Session, Message. Defined in the schema file using the ORM AOra uses.
- Surfaces (in priority order):
  1. **Chat** — a conversational surface for thinking with the AI. Full-screen, primary.
  2. **Dev List** — categorized concepts (Active Development / Actively Considering / Lab / Roadmap / Backlog).
  3. **Capture button** — manual capture of selected message ranges into a Concept, Decision, Open Question, or Principle.
- One project hardcoded (Reboot). Multi-project comes later.
- Manual capture only. No AI-proposed capture in v0.1.
- Export to markdown is non-negotiable — the user must always be able to leave with their data.
- The MCP server now exposes Concepts, Decisions, Open Questions, Principles as readable resources for any agent that connects.

**Not in v0 or v0.1** (defer):
- Choc Board (the spatial whiteboard surface)
- Sessions list and search
- Cross-project references
- Multi-user / collaboration
- AI-proposed captures
- Drift detection (comparing planning data to actual code state in other projects)
- Doctrine comparison (checking new ideas against existing principles)

## 5. Data model — minimum viable

Define in the project's schema file using AOra's ORM convention. Adjust naming to match AOra's style.

- **project** — id, name, createdAt
- **session** — id, projectId, title, createdAt
- **message** — id, sessionId, role (user / assistant), content, createdAt, messageIndex
- **concept** — id, projectId, name, description, category (active / considering / lab / roadmap / backlog), createdAt, updatedAt
- **decision** — id, projectId, conceptId (nullable), summary, rationale, sessionId (source), createdAt
- **openQuestion** — id, projectId, conceptId, question, workingHypothesis (nullable), status (open / answered / parked), createdAt, answeredAt (nullable)
- **principle** — id, projectId (nullable for global), name, statement, createdAt
- **capture** — id, sessionId, messageRangeStart, messageRangeEnd, capturedAs (concept / decision / question / principle), targetId, createdAt

## 6. Working principles for this project

These come from prior brainstorms — apply them throughout:
- **AI-cored, not AI-decorated.** AI is the substrate, not a feature.
- **No new UI concepts.** Borrow only from interactions users already know.
- **Both-ends design.** Foundational layer and UI layer in parallel; meet in the middle.
- **Raw and curated.** Nothing the user says is ever lost; structured outputs are derived, not authored.
- **Manual capture before AI-proposed capture.** Trust the user to drive curation first.
- **Export is non-negotiable.** The user can always leave with their data.
- **Borrow social-media interaction grammar; do not borrow its psychology.** No public counts, no comparative metrics, no attention economy.

## 7. First tasks (in order)

1. Read AOra's `ARCHITECTURE.md` and file tree via MCP. Summarize back.
2. Read `attached_assets/atelier-sketch-2026-04-19.md` to understand what we're building.
3. Propose a project scaffold mirroring AOra's pattern, adapted for Chocolatey. Wait for user approval before creating files.
4. Once approved, scaffold the project. Confirm the dev server runs.
5. Define the data model in the schema file. Push to the database.
6. Build the v0 MCP server exposing concepts. Confirm with user how to test it from another project.
7. Stop. Report what you've built. Wait for direction before starting v0.1 work.

## 8. Things to ask the user about, not assume

- The exact name of the AOra MCP resources (file tree resource URI, architecture-doc resource URI, etc.) — ask if not obvious from the resources/list response.
- Authentication — does Chocolatey need user auth in v0.1? If unclear, default to no, and note it as an open question.
- Hosting / deployment — match AOra's pattern unless told otherwise.
- Any naming preferences for tables, files, or routes that differ from AOra's convention.

## 9. Things to never do without asking

- Modify AOra (you are reading from it via MCP, never writing to it).
- Add features beyond the v0 / v0.1 scope.
- Introduce new dependencies that AOra doesn't already use, unless they are strictly required for Chocolatey-specific functionality (and even then, ask first).
- Build the Choc Board, AI-proposed capture, drift detection, or any deferred feature.
- Add mock or placeholder data unless explicitly requested.

---

*End of brief. Confirm you've read this before taking any action.*
