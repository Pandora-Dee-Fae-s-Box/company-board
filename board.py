#!/usr/bin/env python3
"""Company Board prototype: ledger cards in, a readable board out.

Reads cards (blank-line separated) on stdin, groups them into the
agreed columns, resolves Road names against the cards present, and
says how long blocked cards have been blocked when Since: is given.
Keeps no copy of its own — the cards remain the source of truth.
Prototype built in the LCTS spirit: offer over, Fae's Box stays hers.
"""
import sys
from datetime import date
from card_parser import parse_channel

COLUMNS = [("alive", "Alive"), ("holding", "Holding"), ("blocked", "Blocked")]

def render(rows, today=None):
    today = today or date.today()
    names = {r["name"].lower(): r["name"] for r in rows}
    out = ["# Company Board", ""]
    for col, title in COLUMNS:
        here = [r for r in rows if r["column"] == col]
        out.append(f"## {title} ({len(here)})")
        for r in here:
            line = f"- **{r['name']}** — {r['what']}"
            if r["builder"]:
                line += f" · held by {r['builder']}"
            if r["lives"]:
                line += f" · lives: {r['lives']}"
            if col == "blocked" and r["since"]:
                try:
                    days = (today - date.fromisoformat(r["since"])).days
                    line += f" · blocked {days} day{'s' if days != 1 else ''} (since {r['since']})"
                except ValueError:
                    line += f" · since {r['since']}"
            roads = [x.strip() for x in r["road"].split(",") if x.strip()]
            if roads:
                shown = [names.get(x.lower(), f"{x} (no card yet)") for x in roads]
                line += " · road to: " + ", ".join(shown)
            if not r["complete"]:
                owed = [f for f in ("builder", "key", "lives", "status", "road") if not r[f]]
                line += f" · incomplete, owes: {', '.join(owed)}"
            out.append(line)
        out.append("")
    return "\n".join(out).rstrip() + "\n"

if __name__ == "__main__":
    print(render(parse_channel(sys.stdin.read().split("\n\n"))), end="")
