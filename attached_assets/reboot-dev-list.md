# Reboot Dev List

A living document tracking what we're building, considering, and parking. Updated as we brainstorm.

Categories, in order of commitment:

1. **Active Development** — currently being built
2. **Actively Considering** — strong candidates, semantics being thought through
3. **Roadmap** — agreed-on direction, not yet under active thought
4. **Backlog / Ideas** — captured so we don't lose them, unranked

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

## 3. Roadmap

### Activities tracking
- Logging non-meal events that affect health (workouts, sleep, mood, etc.)

### Memory system
- Two-layer: raw observations vs surfaceable coach-facing entries
- Structured memory table with kind/confidence/recency
- Prevents prompt-bloat as history grows

### Daily Recap / coaching narration
- Coach narrates the day back to the user
- Pull-to-refresh on TrackingPage as the natural trigger

### TrackingPage AI narration
- Replace static cards with coach-spoken-summary

### Topic generation engine
- Coach proactively raises observations, not just reactive

### TrackingPage UX redesign
- Once narration exists, page can shed structured-card weight

### Favorites
- Durable curation, distinct from Like
- Pointers to underlying objects (meal, coach message, moment)

### Partner / sharing
- Relationship object, mutual consent
- Visibility layer: raw vs surfaceable (same engine as memory)
- Per-item share vs per-relationship subscription — design fork

---

## 4. Backlog / Ideas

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
