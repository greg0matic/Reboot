# Brainstorm — 2026-04-19

## Topics
- What chat/diagnostic data we currently store
- Five+ uses of stored chat data (short-term memory, long-term coaching memory, scroll-back, favorites, partner sharing)
- Phone-native gestures vs UI primitives we own
- Like as foundational primitive
- Share as outward sibling of Like
- Notes as quick-win primitive

---

## What we currently store

**Permanent (Postgres):**
- `chat` table — sessions: id, userId, createdAt
- `message` table — every message: chatId, content, role (user/assistant), messageIndex, createdAt
- `consumed`, `weigh`, `memory` tables — structured logged data

**"Export Logs" feature on Developers page:**
- In-memory array in `server/lib/logs.ts`
- `logMessage()` is **never called anywhere** — feature is effectively dead code
- Filename `openai-logs.txt` suggests original intent was OpenAI request/response logging that was never wired up

**Diagnostics today:**
- Real diagnostic substrate is the message table
- Console logs are stdout-only, not persisted
- No structured OpenAI request/response log exists

---

## Five uses of stored chat data (user's framing)

1. Assistant short-term memory — look back through user's full week
2. Assistant long-term/coaching memory — observations about user
3. User scroll-back through week or longer
4. Favorites
5. Sharing with partner

**Key reframe:** These aren't five different storage needs — they're five different *consumers* of the same substrate. The raw chat log is fine; what's missing is the *processed views* (daily rollups, surfaceable memory, partner digest). One nightly job could power most of them.

**A sixth use surfaced:** export/portability — PDF for doctor/nutritionist.

---

## Two-column split: gestures vs UI primitives

### Phone-native gestures (borrow, don't invent)
- Double-tap to like (Instagram)
- Long-press for context menu (iOS/Android system)
- Swipe-to-action on rows (Mail, Things)
- Pull-to-refresh (Twitter)
- Horizontal paging (Stories)
- Reactions / tapback (iMessage)
- Hold-to-talk (WhatsApp)
- System share sheet
- Notification inline quick-reply
- Pinch / double-tap zoom

**Avoid:** hamburger menus, custom bottom sheets with novel drag affordances.

**Top three to design around:** double-tap to like, long-press for menu, horizontal day-paging for scroll-back.

### UI primitives we own and define
1. **Like** — inward signal to coach
2. **Favorite / Save** — durable user curation
3. **Share** — outward signal to another human
4. **Reaction set** — richer-than-like signal
5. **Note / annotation** — user-added text on logged items
6. **Watch list** — emergent, app-built
7. **Partner / relationship**
8. **Streak / milestone**

**Critical: keep Like and Favorite separate.** Twitter merged them and the heart became semantically useless. Like = signal (cheap, frequent). Favorite = curation (rare, deliberate).

---

## Like — deep dive

**Why foundational:** highest-signal, lowest-friction coach-training input. One tap, real semantic weight. "This thing was good for me."

**Hidden complexity:** same gesture means different things on different objects:
- Like a meal → "I'd repeat this"
- Like a coach message → "more like this"
- Like a daily summary → "good day"
- Like a memory entry → "yes, accurate"
- Like a partner's share → "I see you"

Coach needs to know *what* was liked. Data shape: `like(userId, targetType, targetId, createdAt)`.

**Three options for surfacing:**
1. Silent signal (coach learns, nothing changes visually)
2. Reflective surfacing (week's end: "you liked five things, all dinners with protein...")
3. Active surfacing (likes appear in a list — but this confuses Like with Favorite)

**Working answer:** (1) by default, (2) periodically. Never (3).

---

## Share — outward sibling of Like

- Like → me + the coach
- Share → me + another human

Inherits Like's multi-target structure (meal, coach moment, summary), plus an audience dimension (partner, friend via system share sheet, doctor PDF).

**Architectural fork to decide later:**
- Per-item sharing ("share this meal")
- Per-relationship subscription ("partner sees everything tagged shareable")

User's example — "ate a meal that might help someone else" — implies non-targeted sharing first (feed-style). Suggests partner concept eventually has a *shared timeline*, not just a digest.

---

## Notes — quick-win primitive

User-added free text on logged items. Captures context structured fields can't ("at restaurant", "felt sluggish after"). High user benefit before the coach even reads them. Becomes prime coach context once it does.

---

## Decisions / commitments

- Started a Dev List (`attached_assets/reboot-dev-list.md`)
- **Like** and **Notes** added to "Actively Considering" category — both quick to build, both high user benefit standalone
- Brainstorms now stored in `attached_assets/reboot-brainstorms/` per session
- Working principle confirmed: no new UI concepts; borrow only from phone interactions users already know
- Like and Favorite must remain semantically separate

## Open questions parked

- Like surfacing model: silent / reflective / active — leaning silent + periodic-reflective
- Share architecture: per-item vs per-relationship
- Notes audience: visible to partner when sharing? (default no)

---

## Continued — TrackingPage layout

Reviewed mobile patterns: hero metric, stories paging, coach narration as page, bento grid, today journal, segmented time tabs.

**Decision (incremental)**: keep the existing 6 tiles, demote the chart to a secondary position, use the freed space for coach narration. Two real changes only — tile pruning and tap-to-detail are deferred.

**Open**:
- Chart secondary position via swipe-horizontal vs scroll-vertical (lean swipe — enforces a hard "today vs trends" boundary)
- Coach narration above the tiles vs in the chart's old slot (lean above — voice-first signals AI-as-primary)

Captured in Lab as "TrackingPage redesign."

---

## Continued — Interaction grammar (user ↔ coach)

Framed as a constrained social-media-like interaction model. Borrows the *grammar* (likes, reactions, bubbles, notifications) but not the *psychology* (no public counts, no attention economy).

**Four channels each side**:

| | User → Coach | Coach → User |
|---|---|---|
| 1 | Chat | Chat |
| 2 | Notes | Bubbles (replies + branches) |
| 3 | Thumbs up / Thumbs down | Acknowledgment ("noted" / ✓) |
| 4 | Bubble taps | Notifications |

**Bubble symmetry**: same UI primitive, different intent. Coach bubbles are *invitations to continue*; user bubbles are *invitations to redirect*.

**Decisions**:
- Thumbs are symmetric (up + down). Both signals matter.
- Acknowledgment ships before coach reactions — warmth from the coach risks sycophancy if overused.

**Open**:
- Love (❤️) as a separate primitive from thumbs? Thumbs is functional ("right/wrong"), Love is emotional.
- Coach reactions on user messages — held back, ship acknowledgment first.
- Asymmetric friction on dislike (like = one tap, dislike = one tap + half-second)?

**Healthy asymmetries**: user has more expressive range; coach has more reach. User signals train; coach signals guide and acknowledge. Total symmetry would feel like the coach is your peer.

**Working principle added**: both-ends design — foundational layer and UI layer worked in parallel, meeting in the middle.

Captured in Lab as "Interaction grammar."
