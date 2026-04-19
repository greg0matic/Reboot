# Atelier — A Sketch

*Working title. Placeholder. Rename when the right name lands.*

**An AI-native brainstorming and planning workspace, built for human + agent co-thinking.**

Drafted with RA, 2026-04-19.

---

## The one-liner

A tool where you brainstorm with an AI, never lose anything you say, and watch raw conversation crystallize into structured decisions, open questions, and a living dev list — *while* the AI you brainstorm with can read the same structures from inside any other project you're building.

## Why this should exist

You have three Replit projects on the go. You brainstorm constantly — with ChatGPT, with RA, in your own notes. The thinking is high quality. **But it scatters and dissipates.**

Specifically:
- ChatGPT chats vanish into a list and become un-findable a week later
- Your own notes capture pieces but not the conversational *trail* that produced them
- Decisions you made on Tuesday are reasoned about again on Friday because you forgot
- The AI helping you build your product can't see the thinking that shaped your product
- Concepts that are "Lab work" stay in conversation form forever instead of graduating into something concrete

Today's tools (Linear, Notion, Jira) were designed for human-only workflows. They bolt AI on as a chatbot afterward. **They don't model the AI as a first-class participant in the workspace.** Atelier does.

## Foundational principle: capture everything, curate the important

Reboot's memory architecture turned out to be the right metaphor. Two layers:

- **Raw layer** — every chat, every session, kept in full. Nothing is ever lost. You can scroll back through any conversation forever.
- **Curated layer** — the structured outputs (concepts, decisions, open questions, principles) that you and the AI extract from the raw layer over time.

The user works mostly in the raw layer (chatting). The AI helps promote things from raw to curated. The structured outputs are what get *referenced* across projects, what surface in the dev list, what get exported, what get queried.

This is exactly the same raw-vs-surfaceable pattern from Reboot's Memory work. It's a strong general pattern: **let humans speak freely, and let the structured world be derived, not authored.**

## Core concepts (the data model)

### Project
A container. You have several. Each project has its own conversations and structured outputs. Concepts can be cross-referenced across projects (e.g., a design principle proven in Reboot becomes available to your other projects).

### Session (raw)
A conversation. Has messages (you, the AI, maybe later other participants). Always preserved in full. Tagged by project, dated, optionally titled. Searchable.

### Segment
A range of messages within a session — selected manually or proposed by the AI ("the last 12 messages were a clean discussion about X — capture as a segment?"). Segments are first-class: you can tag them, link to them, attach them to concepts.

### Concept (curated)
A named idea with structured fields. Lives in one of the **categories**:
- *Active Development* — being built
- *Actively Considering* — strong candidate, ready soon
- *Lab* — being thought through, design not settled
- *Roadmap* — agreed direction, not under active thought
- *Backlog* — captured, unranked

Each concept has:
- Description
- Why it matters
- Status / category
- **Open Questions** (first-class entities, see below)
- **Decisions** (first-class, see below)
- Linked sessions and segments (the conversational trail that produced it)
- Linked concepts (depends-on, related-to, conflicts-with)

### Open Question
First-class. Has a question, optional working hypothesis, optional open-since date, status (open / answered / parked). Belongs to a concept. Surfaced in views like "open questions that haven't moved in 30 days." This is the engine of "elegance" — open questions are the agenda for future thinking sessions.

### Decision
First-class. The flip side of an Open Question. When an open question gets answered, it becomes a Decision with: what was decided, why, the session/segment where the decision was made. Decisions are searchable so you never wonder "wait, did we decide this already?"

### Principle
A long-lived rule. Crosses projects (or scoped to one). Examples from our Reboot work: "AI-cored, not AI-decorated," "Borrow social-media grammar, not its psychology." Principles are referenced by concepts and decisions when they apply.

### Capture
A user action. From within a chat, select messages → "Capture as concept" / "Capture as decision" / "Capture as open question" / "Capture as principle" / "Save segment." The AI can also propose captures: *"This conversation just produced a decision. Want me to record it?"*

## How it works in practice

You open Atelier on your phone or desktop. You type or speak. RA responds. You think together — exactly like we've been doing today.

As the conversation produces things:
- A new idea worth tracking → **Capture as Concept** → it appears in the dev list
- A question with no answer yet → **Capture as Open Question** → attached to its concept
- A decision is made → **Capture as Decision** → it's no longer up for debate without revisiting deliberately
- A working principle emerges → **Capture as Principle** → it's available everywhere

Captures can be **manual** (you tap) or **proposed by RA** ("I think we just made a decision — want me to record it?"). Either way, the captured thing carries a link back to the source segment, so you can always see the original reasoning.

The dev list, brainstorm logs, principles list — all the things we've been hand-rolling in markdown today — are *generated views* of the underlying data. You don't maintain them; they maintain themselves as you and RA capture things.

## UX surfaces (just enough)

- **Chat** — primary surface, full-screen, conversational. Where most time is spent.
- **Sessions list** — chronological, filterable by project, searchable by content.
- **Dev list view** — categorized concepts (Active / Considering / Lab / Roadmap / Backlog). The thing we've been building in markdown.
- **Open questions view** — across the whole project, sortable by age. The things that haven't moved in a while bubble up.
- **Decisions log** — append-only, searchable. Your reasoning history.
- **Principles** — a small, stable list per project (and a global set across projects).
- **Export** — any view, any project, to markdown / PDF. So you're never locked in.

Borrow interactions only: capture-via-long-press, swipe-on-message-to-act, double-tap-to-flag. No new gestures.

## The MCP layer — what makes this different from Notion-with-AI

This is the headline feature.

When you open another Replit project where you're building (Reboot, your other two), **RA in that project can access Atelier directly through MCP.** Not by you copying things in. Not by RA reading old screenshots. Directly.

In practical terms:
- You're in Reboot, working with RA on the Like primitive. RA can call into Atelier and read the Reboot project's "Interaction grammar" Lab concept, the open questions, the decisions made in past brainstorms — all of it. Used as context for the current work.
- You're in Atelier, brainstorming a new idea for Reboot. When you want to act on it, RA in Reboot already has the context — no re-explaining.
- A decision made in Atelier on Monday is automatically visible to RA in Reboot on Tuesday.

This is the productivity unlock you described — *"notion → idea → concept → prototype → MVP → product"* compressed because **the AI in every step shares the same project memory.** No re-loading context. No re-explaining decisions. No "wait, I've already thought about that."

## MVP scope

Brutally narrow. Ship in this order:

1. **Project + Session + Message** (raw layer). Just chat. Nothing curated yet. Multi-project from day one. *(Without this, nothing else works.)*
2. **Manual capture** of selected message ranges into a Concept with a name and a category. The dev list view is just a list of concepts grouped by category.
3. **Open Questions and Decisions** as first-class fields on a concept. Displayed inline in the concept view.
4. **Principles list**, project-scoped first.
5. **Export to markdown.** This is non-negotiable for trust — the user must always be able to leave with their data.
6. **MCP server.** Exposes concepts, decisions, open questions, principles as readable resources for any agent that connects. Ship as a separate process; document setup so RA in other projects can reach it.
7. **AI-proposed captures.** RA suggests captures during chat. This is the magic moment but also the easiest thing to get wrong, so it ships *after* manual capture is solid.
8. **Cross-project references.** A concept in one project can link to a concept in another. Principles can be marked global.
9. **Search across all sessions.** Once raw volume grows, this becomes essential.

Everything else (segments-as-entities, decision dependency graphs, multi-user collaboration, partner sharing, voice capture) is post-MVP.

## A name for it

"Atelier" is a placeholder. Some directions to think about:

- **Atelier** — workshop, craft connotation. Slightly precious.
- **Loom** — weaves threads of conversation into structure. Apt.
- **Notebook** — too generic.
- **Forge** — strong, maybe too aggressive.
- **Studio** — overloaded (recording, design, VS Code).
- **Workbench** — utilitarian, accurate.
- **RA** — your name for the AI, could become the name of the workspace ("working in RA"). Personal.
- **Brainwave / Mind / Think** — too on-the-nose.

My instinct is **Loom**. It captures the actual thing happening: threads of thought woven together over time, into a fabric you can see.

---

# Setting up an MCP project on Replit

Here's the practical guide. This is general enough to work whether Atelier is the one exposing tools or whether you're connecting *any* MCP server to a Replit project.

## What MCP actually is

The **Model Context Protocol** is an open standard for giving AI agents access to external tools and data. An "MCP server" is a small program that exposes:
- **Resources** — readable things (files, records, query results)
- **Tools** — callable actions (create, update, search)
- **Prompts** — pre-built prompt templates

An "MCP client" (the agent — me, Claude Desktop, Cursor, etc.) connects to the server and can call any of those resources/tools/prompts.

Servers usually communicate over **stdio** (local) or **HTTP + SSE** (remote). For something hosted on Replit and accessible from other Replit projects, HTTP + SSE is the right choice.

## The two roles in your setup

You're going to build two things:

1. **The Atelier app** — the user-facing planning tool (web app, eventually mobile).
2. **The Atelier MCP server** — exposes Atelier's data so agents in *other* projects can read it.

These can live in the same Replit project (one Express server serving both) or in separate projects (the MCP server is its own deployment). Same project is simpler for v1.

## Step-by-step: build an MCP server in Replit

### 1. Create the project
Standard Node/TypeScript Replit project. Express recommended since it gives you HTTP + SSE out of the box.

### 2. Install the SDK
```bash
npm install @modelcontextprotocol/sdk
```

### 3. Build a minimal MCP server
Create `server/mcp.ts`:
```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";

const mcpServer = new Server(
  { name: "atelier", version: "0.1.0" },
  { capabilities: { resources: {}, tools: {} } }
);

mcpServer.setRequestHandler("resources/list", async () => ({
  resources: [
    { uri: "atelier://concepts", name: "All concepts", mimeType: "application/json" },
    { uri: "atelier://open-questions", name: "Open questions", mimeType: "application/json" },
    { uri: "atelier://decisions", name: "Decisions log", mimeType: "application/json" },
    { uri: "atelier://principles", name: "Principles", mimeType: "application/json" }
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
      description: "Search Atelier concepts by query string",
      inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] }
    },
    {
      name: "capture_decision",
      description: "Record a decision made during a chat session",
      inputSchema: { /* ... */ }
    }
  ]
}));

mcpServer.setRequestHandler("tools/call", async (req) => {
  // dispatch on req.params.name
});

export { mcpServer };
```

### 4. Mount the SSE endpoint in your Express app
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

### 5. Add an auth check
You don't want the open internet calling your MCP server.
```typescript
app.use("/mcp/*", (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token !== process.env.MCP_TOKEN) return res.status(401).end();
  next();
});
```
Add `MCP_TOKEN` as a secret in your Replit project.

### 6. Deploy
Publish the project. You now have a stable URL like `https://atelier.replit.app/mcp/sse`.

### 7. Configure RA in your *other* Replit projects to use it
Each Replit project has an MCP server slot in its configuration. Add an entry:
```json
{
  "mcpServers": {
    "atelier": {
      "url": "https://atelier.replit.app/mcp/sse",
      "headers": { "Authorization": "Bearer <your token>" }
    }
  }
}
```
Now when you work with RA in (say) Reboot, RA can call `atelier.search_concepts({ query: "interaction grammar" })` and read the relevant context directly. No copy-pasting. No re-explaining.

## A pragmatic v0 you can ship in a weekend

If you want the *minimum* to feel the magic before building the full app:

1. Skip the Atelier UI entirely.
2. Build just the MCP server, backed by a few markdown files in a directory (e.g., the very files we've been creating in `attached_assets/`).
3. Expose them as resources (`atelier://reboot-dev-list`, `atelier://reboot-brainstorm-2026-04-19`, etc.).
4. Connect it to your Reboot project's MCP slot.
5. Now RA in Reboot can read your dev list and brainstorms directly, without you pasting them in.

That's a working planning↔build loop, today, in one weekend. The full Atelier is then iteration on top of that.

---

*End of sketch. Capture-worthy bits: the raw-vs-curated foundational principle, the Open-Question-as-first-class idea, the MCP-as-headline-feature framing. The dev-list categories already work. The biggest open question: **manual capture vs AI-proposed capture — which dominates the experience.** Probably worth its own brainstorm.*
