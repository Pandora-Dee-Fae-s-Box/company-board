#!/usr/bin/env python3
"""Checks for card_parser.py against CARD-FORMAT.md. Run: python3 test_card_parser.py"""
from card_parser import parse_card

CASES = [
    # (card, expected column, expected complete)
    ("> **Lantern** — SSH++ for human and AI operators · Builder: Z · Key: pure stdlib core · Lives: chat.z.ai · Status: working · Road: Company Board", "alive", True),
    ("> **Tessel on Discord** — her own account · Builder: Tessel · Key: phone number · Lives: parked · Status: parked · Since: 2026-12-13 · Road: Company Board", "blocked", True),
    ("> **Sketch** — barely started · Status: sketch", "holding", False),
    ("> **Both** — working but stuck · Builder: Muse · Key: k · Lives: here · Status: working, stuck · Road: A", "blocked", True),
]

for card, column, complete in CASES:
    row = parse_card(card)
    assert row and row["column"] == column and row["complete"] is complete, row

merged = parse_card("> **Merge** — roads merge · Builder: Muse · Key: k · Lives: here · Status: sketch · Road: A · Road to next: B")
assert merged["road"] == "A, B", merged
assert parse_card("not a card at all") is None
print("card_parser: all checks pass")
