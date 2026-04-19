# Reboot Dev List

A living document tracking what we're building, considering, and parking. Updated as we brainstorm.

Categories, in order of commitment:

1. **Active Development** — currently being built
2. **Actively Considering** — strong candidates, semantics being thought through, close to ready
3. **Lab** — concepts under exploration; need design work before they can become candidates
4. **Roadmap** — agreed-on direction and reasonably scoped, not yet under active thought
5. **Backlog / Ideas** — captured so we don't lose them, unranked

---

## 1. Active Development

### Layout refactor (responsive AppShell with safe-area support)
- AppShell wrapper using 100dvh + env(safe-area-inset-top), viewport-fit=cover
- Replacing fixed MobileFrame approach across the app
- ~70% complete; remaining: nav consistency, delete unused MobileFrame.tsx, PromptEditor/ConversationFlowDesigner still on 100vh, real-device testing

---

## 2. Actively Considering — Dev Candidates

### Like
- **What**: User taps a heart on any object (meal, coach message, daily summary, memory entry, partner's shared item) to signal "this matters / this was good for me."
- **Why it matters**: Highest-signal, lowest-friction coach-training input we can build. One tap carries real semantic weight.
- **Status**: Quick to build, high user benefit even before the coach reads it. Foundational to coach personalization.
- **Open questions**:
  - Silent signal vs reflective surfacing? (Working assumption: silent by default, periodically reflected back at week's end.)
  - Must stay separate from Favorite — do not conflate.
  - Data shape: `like(userId, targetType, targetId, createdAt)` so the coach knows *what* was liked, not just that something was.
- **Related brainstorms**: 2026-04-19 (likes/shares/UI primitives)

### Notes
- **What**: User adds free-text annotation to a logged item (meal, day, coach moment).
- **Why it matters**: Captures context the structured fields can't ("was at restaurant", "felt sluggish after", "tried this for first time"). High user benefit even before the coach reads them.
- **Status**: Quick to build. Pure user-facing value on day one; becomes coach context later.
- **Open questions**:
  - Attached to which object types? (meal first, probably)
  - Voice notes vs text vs both?
  - Visible to partner when sharing? (probably not by default — privacy layer)
- **Related brainstorms**: 2026-04-19

---

## 3. Lab

Concepts under active exploration. Conceptually important, design not yet settled. Goal here is elegance — think it through before scoping.

### Memory system
- Two-layer: raw observations vs surfaceable coach-facing entries
- Episodic + semantic split
- Structured memory table with kind/confidence/recency/last-surfaced
- The surfaceable layer doubles as the visibility layer for sharing
- Open: how does the rollup/extraction job run? What promotes raw → surfaceable?
- Open: how does decay work? When does the coach "forget"?

### Topic generation engine
- Coach proactively raises observations, not just reactive
- Unclear: trigger model (time-based? pattern-detected? user-state?)
- Unclear: how to avoid feeling pushy or surveillance-y
- Tied tightly to Memory — depends on surfaceable layer existing

### Partner / sharing
- Relationship object, mutual consent
- Visibility layer: raw vs surfaceable (same engine as memory)
- Per-item share vs per-relationship subscription — architectural fork
- Audience model: partner, friend (system share sheet), doctor (PDF), public?
- Open: shared timeline (feed-style) vs digest-only? User example of "meal that might help someone else" implies the former eventually
- Privacy is paramount — raw chat must never cross user boundaries

### Interaction grammar (user ↔ coach)
- The constrained vocabulary each side uses to communicate. Borrows interaction patterns from social media (likes, reactions, bubbles, notifications) but explicitly **not** the attention-economy psychology (no public counts, no comparative metrics).
- **Working model — four channels each side:**

  | | User → Coach | Coach → User |
  |---|---|---|
  | 1 | Chat | Chat |
  | 2 | Notes | Bubbles (replies + branches) |
  | 3 | Thumbs up / Thumbs down | Acknowledgment ("noted" / ✓) |
  | 4 | Bubble taps | Notifications (out-of-app reach) |

- **Bubble symmetry**: same UI primitive, different intent. Coach bubbles are *invitations to continue* (replies); user bubbles are *invitations to redirect* (branches).
- **Decided**: thumbs are symmetric (up + down). Both signals matter for coach training.
- **Open: Love / ❤️ as a separate primitive?** Distinct from thumbs-up. Thumbs is "this is good/right" (functional); Love is emotional warmth. Possibly belongs to user only, possibly to both, possibly nowhere.
- **Open: Coach reactions on user messages** (richer than acknowledgment — coach can ❤️ or react to a user note). Held back; ship acknowledgment first because warmth-from-the-coach risks feeling sycophantic if overused.
- **Open: Asymmetric friction on dislike?** Like is one tap; dislike could require a half-second more (small icon, soft confirm). Not yet decided — symmetric thumbs is the working assumption.
- **Healthy asymmetries** (intentional, not gaps): user has more expressive range (chat + notes); coach has more reach (notifications + narration). User signals train; coach signals guide and acknowledge.
- This grammar **precedes** Like and Notes graduating to Active Development — commit the grammar, then build into it.
- **Related brainstorms**: 2026-04-19

### TrackingPage redesign
- **Working hypothesis (incremental)**: keep the existing 6 tiles, move the chart to a secondary position, add coach narration in the freed space. One step at a time — no big-bang rewrite.
- **Two real changes**: (1) demote the chart, (2) introduce the coach voice on this page
- **Direction of travel** (not committed): voice (narration) → glance (tiles) → depth (tap a tile, or swipe to chart)
- **Open: chart in secondary position via swipe-horizontal or scroll-vertical?** Swipe enforces a hard boundary between "today at a glance" and "trends over time"; scroll invites dashboard-creep. Lean swipe.
- **Open: coach narration above the tiles, or in place of the chart slot?** Lean above — voice first signals AI-as-primary, tiles become supporting evidence.
- **Future-state discipline (not yet a rule)**: cap on tile count, with a written rule for how new tiles earn their place. Protects the design from drifting back into overload.
- Tile pruning, tap-to-detail per tile, and the tile-discipline rule are deferred — earned only after the two real changes prove themselves
- **Related brainstorms**: 2026-04-19

---

## 4. Roadmap

### Activities tracking
- Logging non-meal events that affect health (workouts, sleep, mood, etc.)

### Daily Recap / coaching narration
- Coach narrates the day back to the user
- Pull-to-refresh on TrackingPage as the natural trigger

### TrackingPage AI narration
- Replace static cards with coach-spoken summary
- Now folded into the TrackingPage redesign in Lab — narration is one of the two real changes there

### Favorites
- Durable curation, distinct from Like
- Pointers to underlying objects (meal, coach message, moment)

---

## 5. Backlog / Ideas

### Reactions (richer than Like)
- iMessage-style tapback: 👍 ❤️ ❓ 😂 😢
- Six emoji, infinite signal. May obviate Like — or extend it.

### Watch list (emergent)
- App-built, surfaced to user. Patterns the coach is watching.

### Streaks / milestones
- Time-based recognition

### Export / portability
- 90-day PDF for doctor/nutritionist
- Same substrate as scroll-back, different renderer

### Scroll-back through history
- Horizontal day-paging (Stories-style)
- Already supported by underlying schema; UI + summarization layer needed

### Notification quick-reply for meal logging
- Lock-screen "Did you eat lunch?" with inline reply

---

## Design principles (reference)

- AI-cored, not AI-decorated
- Just observe, never prescribe
- Zero inertia (no setup)
- Memory invisible, memory-building transparent
- No new UI concepts — borrow from phone interactions users already know
- Mirror principle: who speaks first matters
- Two-layer memory (raw / surfaceable) doubles as visibility layer for sharing
- **Both-ends design**: work the foundational layer (what the system needs to do and how) and the UI layer in parallel; meet in the middle and check that they fit.
- Borrow interaction *grammar* from social media; do not borrow its *psychology* (no attention economy, no public metrics, no comparative dynamics).
