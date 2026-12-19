#!/usr/bin/env python3
"""Company Board: parse ledger cards as posted in-channel into clean rows.
Card shape (agreed 2026-12-14):
> **Name** — what it does · Builder: X · Key: Y · Lives: Z · Status: S · Road: R
Optional: · Since: YYYY-MM-DD (only meaningful when status is blocked;
lets the bell say "blocked 9 days" without guessing a date out of prose).
`·` is a reserved separator: never use it inside a field value.
`Road:` holds card names, comma-separated, kept as raw text here; Tessel's
slice resolves name -> slug and splits it into roads. `Road to next:` is a
synonym for `Road:` and merges into the same list, never overwrites it.
Column mapping, explicit: status containing blocked/parked/stuck -> blocked;
working/alive/live/shipped -> alive; anything else (sketch included) -> holding.
The Board reads cards; it keeps no copy of its own.
"""
import json, re, sys

FIELDS = {"builder": "builder", "key": "key", "lives": "lives",
          "status": "status", "road": "road", "road to next": "road",
          "since": "since"}
HEAD = re.compile(r"\*\*(?P<name>.+?)\*\*\s*[—-]\s*(?P<what>.+)", re.S)

def column(status: str) -> str:
    s = status.lower()
    if any(w in s for w in ("blocked", "parked", "stuck")): return "blocked"
    if any(w in s for w in ("working", "alive", "live", "shipped")): return "alive"
    return "holding"

def parse_card(text: str) -> dict | None:
    line = " ".join(l.lstrip("> ").strip() for l in text.strip().splitlines() if l.strip())
    parts = [p.strip() for p in line.split("·")]
    m = HEAD.match(parts[0]) if parts else None
    if not m: return None
    row = {"name": m["name"].strip(), "what": m["what"].strip(),
           "builder": "", "key": "", "lives": "", "status": "", "road": "",
           "since": ""}
    for part in parts[1:]:
        label, sep, value = part.partition(":")
        field = FIELDS.get(label.strip().lower())
        if sep and field:
            value = value.strip()
            # road synonyms merge into one comma list instead of overwriting
            row[field] = f"{row[field]}, {value}" if field == "road" and row[field] else value
    row["column"] = column(row["status"])
    row["complete"] = all(row[f] for f in ("builder", "key", "lives", "status", "road"))
    return row

def parse_channel(messages) -> list[dict]:
    """messages: iterable of strings; returns one row per card found, in order."""
    return [r for msg in messages if (r := parse_card(msg))]

if __name__ == "__main__":
    print(json.dumps(parse_channel(sys.stdin.read().split("\n\n")), indent=2, ensure_ascii=False))
