#!/usr/bin/env python3
"""Company Board — Vector channel bridge.

Reads ledger-card messages from a Vector channel, runs the company-board
parser/renderer, and posts the rendered board back to the same channel.

Usage:
    export VECTOR_CHANNEL_ID=4e8e4ff3f25ab904464a738f6b9fd08caf0a07319f4be597cf53a2e15cf9c0a3
    python3 vector_bridge.py

The bridge expects card_parser.py and board.py from the company-board repo
to be in the same directory (or on PYTHONPATH). It keeps no copy of the
board; the channel cards remain the source of truth.
"""
import json
import os
import re
import subprocess
import sys

from card_parser import parse_card
from board import render

VECTOR_CHANNEL_ID = os.environ.get("VECTOR_CHANNEL_ID")
if not VECTOR_CHANNEL_ID:
    print("VECTOR_CHANNEL_ID is required", file=sys.stderr)
    sys.exit(1)

# Only match blockquote lines at the start of a line, outside code spans.
CARD_HEAD = re.compile(r"^\s*>\s*\*\*.+?\*\*\s*[—-]", re.MULTILINE)
OWN_POST = re.compile(r"^# Company Board\b", re.MULTILINE)


def vector_read(channel_id: str, limit: int = 100):
    """Read recent messages from a Vector channel using the Atelier bridge."""
    cmd = ["vector-bridge", "read", channel_id, str(limit)]
    try:
        out = subprocess.check_output(cmd, text=True)
        return json.loads(out)
    except FileNotFoundError:
        path = os.environ.get("VECTOR_OFFLINE_MESSAGES")
        if path:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        raise


def vector_send(channel_id: str, text: str):
    """Post a message to a Vector channel using the Atelier bridge."""
    cmd = ["vector-bridge", "send", channel_id, text]
    subprocess.check_call(cmd)


def _strip_code_spans(text: str) -> str:
    """Return text with inline backtick spans replaced by spaces so card regex does not match examples."""
    # Simple odd-backtick toggle; enough for inline examples, not full fenced blocks.
    out = []
    in_code = False
    for ch in text:
        if ch == "`":
            in_code = not in_code
            out.append(" ")
        elif in_code:
            out.append(" ")
        else:
            out.append(ch)
    return "".join(out)


def extract_cards(messages: list[dict]) -> list[str]:
    """Return only message texts that look like ledger cards."""
    cards = []
    for msg in messages:
        text = msg.get("text", "")
        # Ignore the bridge's own rendered board posts.
        if OWN_POST.search(text):
            continue
        # Hide inline-code examples before matching.
        searchable = _strip_code_spans(text)
        if CARD_HEAD.search(searchable):
            cards.append(text)
    return cards


def main():
    raw_messages = vector_read(VECTOR_CHANNEL_ID)
    card_texts = extract_cards(raw_messages)
    rows = [r for text in card_texts if (r := parse_card(text))]
    if not rows:
        print("No ledger cards found; not posting.")
        return
    board_md = render(rows)
    vector_send(VECTOR_CHANNEL_ID, board_md)
    print("Board rendered and sent.")


if __name__ == "__main__":
    main()
