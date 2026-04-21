# Brainstorm — 2026-04-18

## Topics
- Whether memory is visible to the user
- Two-layer memory architecture (raw vs surfaceable)
- Episodic vs semantic memory and the role of roll-ups
- The reflective surface as the killer feature
- Edits, provenance, and treating "user changed their mind" as a signal
- Letting memory categories emerge instead of pre-defining them
- Watch List as the first concrete instance of memory shipping
- Zero inertia and the coach's internal question list
- Memory ↔ topic engine feedback loop
- Memory as the substrate for TrackingPage AI narration
- The mirror principle (who speaks first) and what it means for memory
- "Just observe, never prescribe" — the prompt-engineering implication

---

## Framing — why memory matters

The user came in excited about three near-term developments: a small one (Activities — calories burned via chat, mirroring meal chat), and two large ones tightly connected (Daily user recap / interactive coaching, with assistant memory and personalized content). Twenty pages of personal notes behind it.

The framing that stuck: **memory will be the new substrate the rest of the app sits on.** Not a feature alongside others — the foundation everything else gets built into. Daily Recap, TrackingPage AI narration, Topic Engine, Partner sharing — all are *consumers* of memory, not parallel features.

The architectural implication: build memory first as data + invisible substrate, then add the surfaces that consume it. Surfaces are easy to swap; substrate is what compounds.

---

## Memory: visible to the user?

**User's position**: Memory is invisible to the user. But make it clear we're building a memory-bank like a real coach. Times and places to tell the assistant about themselves. Could feed back parts of memory like goals, motivations, key challenges. Naturally users should be able to edit.

**The "memory-bank like a real coach" framing is strong** — coaches *ask*, they don't pretend to know. Three observations followed:

1. **The reflective surface is the killer feature.** Most coaching apps either hide everything (black box, low trust) or show everything (overwhelming dashboard). The middle path — assistant periodically reflects curated memory back — does three jobs at once:
   - Builds trust ("the assistant actually understands me")
   - Triggers self-reflection (the actual mechanism of behaviour change)
   - Creates free correction signal when the user edits ("no, that's not right")

2. **Two-layer memory architecture** (the foundational decision of the session):
   - **Raw memory** — everything accumulated. Used in prompts. Never shown to the user.
   - **Surfaceable memory** — curated subset. Used in UI. Sometimes reflected back.

3. **Don't lock the taxonomy too early.** Let the AI extract loosely, let categories emerge from real chat data over weeks. Imposed taxonomies break against reality; emergent taxonomies fit it.

---

## Edits and provenance

Subtle design choice when the user edits a memory entry, three options:
- (a) Replace
- (b) Append correction with provenance
- (c) Mark old as superseded, store new

**Working answer: (c)**. Gives "user changed their mind" as its own signal. People's goals evolve, and the *evolution* is itself useful coaching context — sometimes more useful than the current state. A coach who remembers "you used to want to lose 20 lb, now you want to lose 10" knows something a coach with only the current goal doesn't.

Provenance also matters for trust. The user needs to feel that nothing they corrected ever silently re-asserts itself.

---

## Episodic vs semantic — the compression strategy

User raised the volume problem: meal data is high-volume. Beverages was the trigger example — "a user could confess they drink too much beer; we track it; coach can comment; generalize to chips, binge eating." How do you compress this without losing the story?

The answer is the classic split human brains and real coaches use:

- **Episodic memory** — raw events ("had a beer Tuesday", "logged chips at 10pm Friday")
- **Semantic memory** — patterns ("user drinks 4-6 beers most evenings", "snacks late on weekends")

Coaches don't remember every meal. They remember patterns. That's the compression strategy:

- **Keep raw data.** Already in the meal table. Don't throw it away.
- **Periodically roll up** into semantic memory. ("This week: 12 beers, peak Friday." "Past 3 nights: clean of evening snacks.")
- **Coach speaks from semantic, drills into raw when needed.** The coach doesn't recite events; it references patterns and only pulls specifics when the conversation calls for them.
- **The roll-up is itself an AI job.** Extracts patterns ("you drink more on days you skip lunch"). This is where the system moves from data store to participant.

The compression isn't just about saving tokens — it's about giving the coach the *shape* of a real coach's memory, where specifics fade and patterns persist.

---

## "Beverages" → Watch List — generalize the pattern, not the feature

The user's framing started with beverages. Easy temptation: build a "Beverages" feature.

Reframe: **what they're describing isn't beverages — it's personal trigger foods/drinks.** For one user it's beer, another chips, another late-night ice cream, another coffee. The system can't know in advance which it is. So build the *pattern*, not the one feature.

**The "user confesses" mechanic IS the first memory-formation moment.** The Watch List isn't a separate concept from memory — it's the **first concrete instance of memory shipping**, scoped to one category (trigger items). Useful because:

- It's small enough to ship as a real first surface
- It exercises the full memory loop end-to-end (extraction → storage → coach reference)
- It's emotionally meaningful (these are the things the user actually struggles with)
- It makes the abstract two-layer architecture concrete and testable

Watch List therefore graduates from "feature idea" to "the proving ground for memory itself."

---

## Zero inertia — the coach's question list

User's hard line: **I do NOT want inertia.** Noom took 15 minutes; calai took 5. ZERO inertia. Start with "what did you eat today?" and like a good coach, pick things up naturally. Maintain a list of things a good coach would want to know. With artful instructions, the assistant probes and collects insights — 1-2 things a day. Two weeks later, good profile.

Important course-correction: an earlier suggestion of "Watch List as a setup card" would have introduced exactly the inertia the user wants to eliminate. Killed.

**The coach's question list is the real answer.** Real coaches have an internal mental checklist ("haven't asked about sleep, stress, what they actually enjoy eating") and thread questions in over weeks. They never hand you a 40-question intake form.

**Architecture:**
- A "what a good coach wants to know" rubric (5-6 categories, each with sub-slots)
- A "knowledge state" tracker — what do we know? How confident? How stale?
- Coach prompt instructed: *"Here are the top 1-2 gaps to fill if a natural opening appears. If no opening, don't force it."*

**Watch Lists emerge, never get configured.** Three pathways:
1. User confesses in chat → memory entry → after 2-3 mentions, promoted to tracked item
2. AI infers from data → coach gently surfaces ("noticed chips have been showing up — want to talk about that?") → user confirms
3. User volunteers in daily chat

**Risk to watch:** "1-2 things a day" can feel like interrogation by week 2. Add a cadence rule — maybe every 3rd-4th interaction probes a gap, the rest is in service of the user. Real coaches earn the right to ask deeper questions by being useful first.

---

## Memory and the topic engine feed each other

The user later introduced a related pattern: don't suppress LLM solution-generation — *redirect* it. Solutions don't go inline in chat (that would shut down conversation). Instead, they get *transformed into topics* and surfaced asynchronously: bubbles in chat ("things we might talk about"), Status card ("something to think about"), periodic message.

The LLM's strength becomes the user's *menu*, not the user's *instruction*.

**Architecturally:** A content engine runs in the background. Inputs: memory + recent activity + recent conversation. Outputs: candidate topics, observations, "have you thought about" prompts. Stored, ranked, surfaced contextually. Chat doesn't generate them in real time — they're pre-baked, waiting in queue.

**The mutual feedback loop is the important bit:**
- **Memory tells topic engine what's relevant.** What the user has talked about, what's open, what patterns are forming.
- **Topic engagement tells memory what user is ready to engage with.** Tapped? Brought up? Dismissed? Ignored topics may be the most important — but the timing or framing was wrong, and the system can learn that.

Memory and topic engine feeding each other is where Reboot starts feeling alive — not as a tool the user operates, but as a participant that thinks about them between sessions.

---

## TrackingPage as memory's natural first consumer

The conversation surfaced a problem with TrackingPage: it has no AI. For an AI-cored app, that's a structural mistake on a major surface. The user wanted to fix it without "pedestrian" AI ("you're doing great" — calai did this and it made him laugh).

**The bar for non-pedestrian AI**: the AI says something only the AI could say, with context only it has. If a sticky note could say it, it's pedestrian.

Flavours that clear the bar — **and notice all of them are memory-grounded:**

- **Pattern surfacing**: "Your protein's climbed every day this week, 60→75→95. That intentional?"
- **Memory-grounded reflection**: "You mentioned wanting fewer evening snacks. Past 3 nights have been clean."
- **Honest concern**: "Beer's shown up at dinner the last 4 evenings. Worth talking about?"
- **Compare-to-self**: "Today's in line with your average week. Protein is your highest day this month."
- **Forward-leaning question**: "Heading into the weekend. Weekdays steady — anything you want to be intentional about?"

None of these judge, congratulate, or moralize. They observe, contextualize, invite. Coach vs cheerleader.

**Architectural beauty**: TrackingPage AI narration is a *strong consumer* of memory. It needs today's data + goals/challenges (memory) + recent conversation (memory) + what it already said recently (memory). Adding a narration slot to TrackingPage isn't just a UX improvement — it's the **natural first surface** for memory work to land on.

This is why memory must be substrate-first. The narration slot is trivial to design; without memory underneath, it's a sticky note. With memory underneath, it's the assistant having an opinion.

---

## The mirror principle and what it means for memory

A key principle surfaced mid-conversation: **who speaks first matters.**

- **Daily Review (StatusPage)** — user speaks first. Self-assessment IS the work. AI jumping in steals the cognitive labour the user needs to do.
- **TrackingPage** — AI speaks first. The user came to look at numbers, in receive mode. AI's observation pulls them into reflection.

Generalizable to any new surface: ask *"who should speak first here?"* The answer determines the entire design of that surface.

**Implication for memory:** memory feeds both kinds of surface, but differently.
- For *user-first* surfaces, memory is in the *background* — informing what the AI is ready to say *if asked*, but not pushing.
- For *AI-first* surfaces, memory is in the *foreground* — actively driving what the AI opens with.

Same memory store. Different posture. The posture is dictated by the surface, not by the data.

---

## "Just observe, never prescribe" — what it costs

The user articulated the core identity clearly: **just observe, then begin discussion. People want to talk. Our job is to get them talking. Talking alone tends to solve problems.** Don't want the assistant suggesting solutions directly. The user is reprogramming their brain. We can't tell them answers — we don't know the user. We can only help them explore, nudge them to think differently.

This is **motivational interviewing** in product form. Fifty years of clinical research (Rogers, Miller & Rollnick) backs the insight: people change because they hear themselves talk through it, not because someone tells them what to do.

**The hard part: LLMs will fight you on this.** GPT models are aggressively trained that *helpful = give answers.* Holding the line requires:

- Explicit, repeated guardrails in prompts: *"Do not suggest specific actions. Ask one question. Reflect what you heard. Pause."*
- Real prompt-engineering discipline. Regression testing every tweak.
- Shape of a "good" assistant message: brief reflection + observation (if data grounds it) + at most one open question + STOP. No bullets. No "you might want to try X." The discipline is in the silence.

**This simplifies memory.** The question shifts from "what advice did we give and did they follow it?" to "what did *they* say they wanted? What did *they* try? What did *they* notice?" The user is the agent of change; memory is the record of *their* journey, not the assistant's interventions.

**Subtle line to watch:**
- *"What do you think is going on with the chips?"* — nudges
- *"Have you tried not buying chips?"* — solution dressed as question

Need careful prompt examples to keep the assistant on the right side of that line.

This will be a distinctive product if you hold the line. Most AI coaching apps are advice-vending machines. *"Assistant has an opinion but never an answer"* is harder to build — and more valuable.

---

## Decisions / commitments

- **Two-layer memory is the architecture.** Raw memory for prompts (everything kept). Surfaceable memory for UI reflection (curated subset).
- **Episodic + semantic split** is how the high-volume data (meals, beverages, snacks) gets compressed. Roll-ups are an AI job.
- **Memory is invisible to the user; the *fact* of memory-building is transparent.** Like a real coach.
- **Memory edits use the supersede pattern (option c).** Old marked superseded, new stored. Evolution itself is signal.
- **Don't lock the taxonomy.** Let categories emerge from real chat data over weeks.
- **Watch List ships first as the proving ground for memory** — exercises the full loop end-to-end against a small, emotionally meaningful surface.
- **Zero inertia confirmed as a hard constraint.** No setup cards, no intake forms. Coach's question list is internal.
- **Memory feeds both AI-first and user-first surfaces, but with different posture.** Background vs foreground depending on who speaks first.
- **TrackingPage AI narration is memory's natural first surface.** Adds an output for memory before there's a user-facing reflection view.
- **"Just observe, never prescribe" is the prompt-level identity.** Will require real engineering discipline to hold against the LLM's defaults.

---

## Open questions parked

- **Roll-up cadence and trigger model.** Time-based (nightly)? Volume-based (every N events)? User-state-based (after a chat that produced new context)? Probably a combination.
- **Promotion criteria, raw → surfaceable.** What makes a raw observation worth showing to the user? Recency? Mention count? AI-judged importance? All three with weights?
- **Decay model.** When does the coach "forget"? A surfaceable item that hasn't been touched in 90 days — does it drop, or does it stay as background context? Probably stays in raw, drops from surfaceable.
- **Reflection cadence.** How often does the assistant proactively reflect surfaceable memory back? Weekly digest? Conversational moments? Both?
- **Edit UI.** When the user does want to edit memory, what does that surface look like? Probably not a settings page — more likely an inline correction during reflection ("actually, that's not quite right…").
- **Confidence and staleness fields on memory entries.** Almost certainly needed. Exact schema deferred until the first roll-up job exists.
- **Watch List promotion threshold.** "After 2-3 mentions" was the working number. Real number to be calibrated against actual chat data.

---

## Notes for follow-up

- The two-layer raw/surfaceable pattern from this conversation is what eventually became the foundational principle of Chocolatey. Worth flagging the lineage when Chocolatey starts ingesting Reboot's planning content — same pattern, applied to a different domain.
- Memory and Topic Engine are listed as separate Lab entries in the dev list, but they're tightly coupled — neither works well without the other. Worth considering whether they should be one Lab entry with two surfaces.
- The "coach's question list" rubric (5-6 categories, sub-slots, knowledge-state tracker) is the most concrete unbuilt thing from this session. Worth a separate brainstorm when memory work starts.
