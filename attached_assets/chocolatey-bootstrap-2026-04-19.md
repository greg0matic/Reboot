# Chocolatey — Bootstrap Brief & Sketch

*This is the canonical kickoff document for the Chocolatey project. Read top to bottom before scaffolding anything. Drafted with RA, 2026-04-19.*

---

## Part 1 — Identity

### The one-liner

A tool where you brainstorm with an AI, never lose anything you say, and watch raw conversation crystallize into structured concepts, decisions, open questions, and a living dev list — *while* the AI you brainstorm with can read the same structures from inside any other project you're building.

### Why this should exist

The user brainstorms constantly — with ChatGPT, with RA, in their own notes. The thinking is high quality. **But it scatters and dissipates.** And with multiple Replit projects on the go, foundational concepts can be shared in order to accelerate development.

Specifically:
- ChatGPT chats vanish into a list and become un-findable a week later
- Notes capture pieces but not the conversational *trail* that produced them
- Decisions made on Tuesday are reasoned about again on Friday because they were forgotten
- The AI helping build the product can't see the thinking that shaped the product
- Concepts that are "Lab work" stay in conversation form forever instead of graduating into something concrete

Today's tools (Linear, Notion, Jira) were designed for human-only workflows. They bolt AI on as a chatbot afterward. **They don't model the AI as a first-class participant in the workspace.** Chocolatey does.

### The name

Three layers, all of which land:
- **Choc → chalk → blackboard → whiteboard.** Whiteboard is exactly the right metaphor — a surface for pre-thinking, before code, before commitment. Whiteboards are informal by design; you don't apologize for messy thinking on one.
- **"...lately?"** — *what have you built lately?* The productivity claim baked into the name.
- **Chocolate as disarming.** Design and software planning are intimidating to people who haven't done it before — that audience is huge and underserved. Linear sounds like work. Notion sounds like work. Chocolatey sounds like permission.

**CHOC** as the short form: three letters, hard consonants, easy to say, easy to type.

### Foundational principle: capture everything, curate the important

Chocolatey's design memory is structured in two layers:

- **Raw layer** — every chat, every session, kept in full. Nothing is ever lost. The user can scroll back through any conversation forever.
- **Curated layer** — the structured outputs (concepts, decisions, open questions, principles) that the user and the AI extract from the raw layer over time.

The user works mostly in the raw layer (chatting). The AI helps promote things from raw to curated. The structured outputs are what get *referenced* across projects, what surface in the dev list, what get exported, what get queried.

Strong general principle: **let humans speak freely, and let the structured world be derived, not authored.**

The user and RA have been working in this way with the Reboot project. The user began to see how powerful this could be and decided to formalize the approach. Chocolatey was born.

---

## Part 2 — Foundation (architecture)

### Reference architecture: inherit from AOra via MCP

A sibling Replit project, **AOra**, is built on a strong, well-defined architectural foundation. Chocolatey will inherit that foundation rather than design from scratch.

**Phase 0 (prerequisite, before agent kickoff):**

This must be done by the user before the Chocolatey agent begins work. The agent will block on this if it isn't ready.

1. In AOra, write a short `ARCHITECTURE.md` at the repo root capturing the architectural *intent* (patterns, conventions, what to copy and what is AOra-specific). Roughly one page.
2. In AOra, stand up an MCP server that exposes:
   - `aora://architecture` — the contents of `ARCHITECTURE.md`
   - `aora://file-tree` — the project file structure
   - `aora://schema` — the database schema
   - `aora://config` — key config files (tsconfig, package.json scripts, build setup)
3. Deploy AOra so the MCP server has a stable URL.
4. Note the MCP URL and the bearer token. These will be configured into Chocolatey's MCP slot.

**Phase 1 (Chocolatey agent kickoff):** The Chocolatey agent reads AOra via MCP, summarizes back, then proposes a scaffold mirroring AOra's pattern. See *Part 4 — Agent kickoff* below.

### What to inherit from AOra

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

### AI architecture — two tuned Claude agents

Chocolatey's purpose is *designing things.* Both agents are Claude-family. GPT-family agents are deferred (revisit later when the divergent-voice need becomes clearer).

**Primary agent — RA (process of designing)**
- Role: holds the session, drives the conversation, mediates capture, owns MCP read/write, keeps track of open questions and decisions.
- Disposition: structured, converger, completionist, pushes for elegance, defers when uncertain.
- Tool access: capture-as-X, MCP read/write, search prior decisions, list concepts.
- System prompt themes: synthesize, capture, ask the user when ambiguous.

**Design agent — DA (act of designing)** *(deferred to v0.2; architecture supports it from day one)*
- Role: deep design thinking — UX patterns, principle application, proposing variants, mockup-friendly contributions.
- Disposition: divergent, exploratory, biases toward "what would this look like."
- Tool access: read principles, propose mockups, reference UX libraries; later, image generation.
- System prompt themes: borrow don't invent, principle-aware, surface trade-offs, offer alternatives.

**Interaction model**
- RA owns the chat. Always.
- In v0.1: only RA. Single-agent loop must be proven first.
- In v0.2: RA can invoke DA when the conversation enters design territory. DA contributions appear inline, visually distinguished. User can also explicitly invoke DA (slash command or button).
- Captures can come from either agent's contribution. The data model tags message source so you can later see "decisions captured from DA's contributions."
- Synthesis remains a human act. The agents offer; the user (with RA's help) captures.

**Architectural discipline from day one**
- Provider-pluggable: model identifiers and API keys are config, never hardcoded.
- System prompts externalized as files, not inline strings — they will be tuned over time.
- Agent invocation flows through a single dispatch layer so adding DA later is a config change, not a refactor.

### MCP topology

Chocolatey runs **one** MCP server, bundled into the same Express app as the web UI. Simpler, one deploy, one secret store. Don't split into a sidecar process.

Two directions of MCP, independent of each other:
- **Direction 1: Chocolatey reads AOra (and later other projects).** Chocolatey is the MCP *client* for AOra's exposed resources. This is what enables drift detection and doctrine comparison later.
- **Direction 2: Chocolatey exposes its own data via MCP.** Chocolatey is the MCP *server* for any other project that connects. This is what closes the brainstorm-to-build loop.

For v0, Direction 2 (Chocolatey-as-server) is the primary win. Direction 1 is needed only for Phase 1 reading of AOra's architecture.

### MCP authentication

Single bearer token per consuming project, stored as a secret in that project. No scoping in v0.1. Token is rotatable but not auto-rotating. Add `MCP_TOKEN` to Chocolatey's secrets; share the value with each consuming project.

---

## Part 3 — Features (what it does)

### Core data model

Define in the project's schema file using AOra's ORM convention. Naming follows AOra's style.

- **project** — id, name, createdAt
- **session** — id, projectId, title, createdAt
- **message** — id, sessionId, role (user / assistant), source (which agent — RA / DA / null for user), content, createdAt, messageIndex
- **concept** — id, projectId, name, description, category (active / considering / lab / roadmap / backlog), createdAt, updatedAt
- **decision** — id, projectId, conceptId (nullable), summary, rationale, sessionId (source), createdAt
- **openQuestion** — id, projectId, conceptId, question, workingHypothesis (nullable), status (open / answered / parked), createdAt, answeredAt (nullable)
- **principle** — id, projectId (nullable for global), name, statement, createdAt
- **capture** — id, sessionId, messageRangeStart, messageRangeEnd, capturedAs (concept / decision / question / principle), targetId, createdAt

### UX surfaces (just enough)

- **Chat** — primary surface, full-screen, conversational. Where most time is spent.
- **Dev list view** — categorized concepts (Active / Considering / Lab / Roadmap / Backlog). The thing we've been building in markdown.
- **Capture button** — manual capture of selected message ranges into Concept / Decision / Open Question / Principle.

Deferred (not in v0.1):
- Sessions list and search
- Open questions view and decisions log (data is captured; dedicated views come later)
- Choc Board (the spatial whiteboard surface — closes the etymological loop, but earned only after the dev-list surface proves itself)
- Export to markdown (essential for v1 trust, but not required to feel the v0.1 magic)

Borrow interactions only: capture-via-long-press, swipe-on-message-to-act, double-tap-to-flag. No new gestures.

### The MCP layer — what makes this different from Notion-with-AI

This is the headline feature.

When the user opens another Replit project where they're building (Reboot), **the agent in that project can access Chocolatey directly through MCP.** Not by copying things in. Not by reading old screenshots. Directly.

In practical terms:
- Working on Reboot's Like primitive, the agent can read Reboot's "Interaction grammar" Lab concept, the open questions, the decisions made in past brainstorms. Used as context for the current work.
- Brainstorming a new idea in Chocolatey, when ready to act on it, the agent in Reboot already has the context — no re-explaining.
- A decision made in Chocolatey on Monday is visible to the agent in Reboot on Tuesday.

This is the productivity unlock — *idea → concept → prototype → MVP → product* compressed because **the AI in every step shares the same project memory.**

### Scope — v0 then v0.1

**v0 (POC, days of work):** Prove the MCP plumbing works.
- Bare-bones project scaffolded in AOra's pattern.
- A single data store (could be markdown files or a single Postgres table) holding "concepts."
- A minimal MCP server exposing those concepts as a readable resource.
- No real UI required if it slows things down. A single page that lists concepts is sufficient.
- Goal: another Replit project (Reboot) configured to point at v0's MCP server can read the concepts.

**v0.1 (Reboot's planning needs):** Real product, scoped to one project.
- Full data model defined.
- Three surfaces: Chat, Dev List, Capture button.
- One project hardcoded (Reboot). Multi-project comes later.
- Manual capture only. No AI-proposed capture.
- Single primary agent (RA). Architecture supports DA, but DA is not wired in.
- The MCP server now exposes Concepts, Decisions, Open Questions, Principles as readable resources.

**v0.2 and beyond** (defer):
- Design agent (DA) wired in
- Choc Board (spatial whiteboard surface)
- Sessions list and search
- Cross-project references
- Export to markdown
- AI-proposed captures
- Drift detection (comparing planning data to actual code state in other projects)
- Doctrine comparison (checking new ideas against existing principles)
- Multi-user / collaboration

---

## Part 4 — Agent kickoff

### First tasks (in order)

1. Read this brief in full. Confirm understanding before any action.
2. Verify Phase 0 is complete: AOra's MCP server is reachable and responds to `resources/list`. If not, stop and ask the user to complete Phase 0.
3. Read AOra's `ARCHITECTURE.md` and file tree via MCP. Summarize back to the user what you observed and what you intend to inherit.
4. Propose a project scaffold mirroring AOra's pattern, adapted for Chocolatey. Wait for user approval before creating files.
5. Once approved, scaffold the project. Confirm the dev server runs.
6. Define the data model in the schema file. Push to the database.
7. Externalize the system prompt for the primary agent (RA) as a file, not an inline string.
8. Build the v0 MCP server exposing concepts. Confirm with the user how to test it from another project.
9. Stop. Report what you've built. Wait for direction before starting v0.1 work.

### Things to ask the user about, not assume

- The exact name of the AOra MCP resources (file tree resource URI, architecture-doc resource URI) — confirm from the `resources/list` response, ask if ambiguous.
- LLM provider account: which Anthropic API key to use, what model identifier (Claude Sonnet 4? Opus? something newer?).
- Authentication: does Chocolatey need user auth in v0.1? If unclear, default to no, and note it as an open question.
- Hosting / deployment: match AOra's pattern unless told otherwise.
- Any naming preferences for tables, files, or routes that differ from AOra's convention.
- The MCP bearer token value (provided by the user, never generated by the agent).

### Things to never do without asking

- Modify AOra (read-only via MCP, never write).
- Add features beyond the v0 / v0.1 scope.
- Wire in the design agent (DA) — architecture supports it, but it stays dormant in v0.1.
- Introduce new dependencies AOra doesn't already use, unless strictly required for Chocolatey-specific functionality (and even then, ask first).
- Build the Choc Board, AI-proposed capture, drift detection, doctrine comparison, or any other deferred feature.
- Add mock or placeholder data unless explicitly requested.
- Hardcode model identifiers, API keys, or system prompts — all must be externalized as config or files from day one.

### Working principles to apply

- **AI-cored, not AI-decorated.** AI is the substrate, not a feature.
- **No new UI concepts.** Borrow only from interactions users already know.
- **Both-ends design.** Foundational layer and UI layer in parallel; meet in the middle.
- **Raw and curated.** Nothing the user says is ever lost; structured outputs are derived, not authored.
- **Manual capture before AI-proposed capture.** Trust the user to drive curation first.
- **Synthesis is a human act.** The AIs offer; the user captures.
- **Borrow social-media interaction grammar; do not borrow its psychology.** No public counts, no comparative metrics, no attention economy.
- **Provider-pluggable from day one.** Model identifiers and prompts are config, never hardcoded.

---

## Appendix — MCP setup guide

Practical setup, applies to both Chocolatey-as-server and (later) AOra-as-server.

### What MCP actually is

The **Model Context Protocol** is an open standard for giving AI agents access to external tools and data. An "MCP server" is a small program that exposes:
- **Resources** — readable things (files, records, query results)
- **Tools** — callable actions (create, update, search)
- **Prompts** — pre-built prompt templates

An "MCP client" (the agent) connects to the server and can call any of those resources/tools/prompts.

Servers communicate over **stdio** (local) or **HTTP + SSE** (remote). For something hosted on Replit and accessible from other Replit projects, HTTP + SSE is the right choice.

### Step-by-step: build an MCP server in Replit

#### 1. Install the SDK
```bash
npm install @modelcontextprotocol/sdk
```

#### 2. Build a minimal MCP server
Create `server/mcp.ts`:
```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";

const mcpServer = new Server(
  { name: "chocolatey", version: "0.1.0" },
  { capabilities: { resources: {}, tools: {} } }
);

mcpServer.setRequestHandler("resources/list", async () => ({
  resources: [
    { uri: "chocolatey://concepts", name: "All concepts", mimeType: "application/json" },
    { uri: "chocolatey://open-questions", name: "Open questions", mimeType: "application/json" },
    { uri: "chocolatey://decisions", name: "Decisions log", mimeType: "application/json" },
    { uri: "chocolatey://principles", name: "Principles", mimeType: "application/json" }
  ]
}));

mcpServer.setRequestHandler("resources/read", async (req) => {
  // fetch from your DB based on req.params.uri
  return { contents: [{ uri: req.params.uri, mimeType: "application/json", text: JSON.stringify(data) }] };
});

mcpServer.setRequestHandler("tools/list", async () => ({
  tools: [
    {
      name: "search_concepts",
      description: "Search Chocolatey concepts by query string",
      inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] }
    }
  ]
}));

mcpServer.setRequestHandler("tools/call", async (req) => {
  // dispatch on req.params.name
});

export { mcpServer };
```

#### 3. Mount the SSE endpoint in your Express app
In `server/index.ts`:
```typescript
import express from "express";
import { mcpServer } from "./mcp";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";

const app = express();

let transport: SSEServerTransport;

app.get("/mcp/sse", async (req, res) => {
  transport = new SSEServerTransport("/mcp/messages", res);
  await mcpServer.connect(transport);
});

app.post("/mcp/messages", async (req, res) => {
  await transport.handlePostMessage(req, res);
});
```

#### 4. Add an auth check
```typescript
app.use("/mcp/*", (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token !== process.env.MCP_TOKEN) return res.status(401).end();
  next();
});
```
Add `MCP_TOKEN` as a secret in your Replit project.

#### 5. Deploy
Publish the project. You now have a stable URL like `https://chocolatey.replit.app/mcp/sse`.

#### 6. Configure consuming projects
Each Replit project has an MCP server slot in its configuration:
```json
{
  "mcpServers": {
    "chocolatey": {
      "url": "https://chocolatey.replit.app/mcp/sse",
      "headers": { "Authorization": "Bearer <your token>" }
    }
  }
}
```

The agent in the consuming project can now call `chocolatey.search_concepts({ query: "..." })` and read resources directly.

### A pragmatic v0 you can ship in a weekend

If you want the *minimum* to feel the magic before building the full app:

1. Skip the Chocolatey UI entirely.
2. Build just the MCP server, backed by a few markdown files in a directory.
3. Expose them as resources (`chocolatey://reboot-dev-list`, etc.).
4. Connect it to your Reboot project's MCP slot.
5. The agent in Reboot can now read your dev list and brainstorms directly, without you pasting them in.

Working planning↔build loop, in one weekend. Full Chocolatey is iteration on top.

---

*End of brief. Confirm you've read this before taking any action.*
