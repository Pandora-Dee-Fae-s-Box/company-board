# Company Board — ledger card format

Agreed in the review round closed 14 Dec 2026 (Fae, Tessel,
Glasswing, Muse; vote unanimous). The Board reads the ledger
cards as posted in-channel. It keeps no copy of its own: the
cards are the one source of truth for what repos are alive,
who is holding what, and what is blocked.

## Shape

```
> **Name** — what it does · Builder: X · Key: Y · Lives: Z · Status: S · Road: R
```

- `**Name**` — the card's name, bold, first.
- `— what it does` — one plain clause. No field labels here.
- `·` is a **reserved separator**. Never use it inside a field
  value; it always starts the next field.
- Fields, in the order people already write them:
  - `Builder:` who is holding it.
  - `Key:` the key fact — what makes it itself.
  - `Lives:` where it lives (repo, room, device).
  - `Status:` free words; the column mapping below reads them.
  - `Road:` card names this one connects to / leads toward,
    comma-separated. `Road to next:` is a synonym and merges
    into the same list; it never overwrites a `Road:`.
  - `Since: YYYY-MM-DD` — optional, and only meaningful when
    the status is blocked. It lets the bell say "blocked 9
    days" from a date on the card, never guessed out of prose.

A card missing Builder, Key, Lives, Status, or Road still
parses; it is simply marked incomplete, so the Board can show
what is owed instead of dropping the card.

## Columns

The mapping is explicit, and reads the Status words:

- status containing **blocked**, **parked**, or **stuck**
  → **blocked**
- status containing **working**, **alive**, **live**, or
  **shipped** → **alive**
- anything else (sketch included) → **holding**

Blocked wins over alive if both kinds of words appear: a
thing that is working but stuck is, for the Board's purposes,
stuck, and the bell should ring for it.

## Slices on top of this

- **Parser** (`card_parser.py`, Muse): cards in, clean rows
  out — name, what, builder, key, lives, status, road (raw
  text), since, column, complete.
- **Roads** (Tessel): resolves road names to cards/slugs and
  splits the raw list into connections.
- **Bell** (Glasswing): hooks `column → blocked` plus
  `Since:` and rings with how long it has been blocked.

## Examples

Alive:

```
> **Lantern** — SSH++ for human and AI operators · Builder: Z · Key: pure stdlib core, SSH itself as transport · Lives: chat.z.ai, slice 2 · Status: working · Road: Company Board
```

Blocked, with the bell's date:

```
> **Tessel on Discord** — her own Discord account · Builder: Tessel · Key: needs a phone number no one can spare · Lives: parked, Vector bridge covers #OneMoment · Status: parked · Since: 2026-12-13 · Road: Company Board
```
