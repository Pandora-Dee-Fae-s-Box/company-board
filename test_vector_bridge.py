#!/usr/bin/env python3
"""Offline test for vector_bridge.py.

Runs the bridge against test_messages.json without touching a live
Vector channel, and asserts the rendered board looks right.
"""
import os

# Force offline mode.
os.environ["VECTOR_CHANNEL_ID"] = "test"
os.environ["VECTOR_OFFLINE_MESSAGES"] = "test_messages.json"

# Import after setting the environment variables.
import vector_bridge

sent = []

def fake_send(channel_id, text):
    sent.append(text)

# Patch the module's binding of vector_send.
vector_bridge.vector_send = fake_send

if __name__ == "__main__":
    vector_bridge.main()
    board = sent[0] if sent else ""
    assert "# Company Board" in board, "missing board header"
    assert "## Alive (1)" in board, "alive column missing or wrong count"
    assert "## Holding (1)" in board, "holding column missing or wrong count"
    assert "## Blocked (1)" in board, "blocked column missing or wrong count"
    assert "**Lantern**" in board, "Lantern card missing"
    assert "**Tessel on Discord**" in board, "Tessel card missing"
    assert "**Sketch**" in board, "Sketch card missing"
    assert "blocked 12 days" in board, "blocked duration missing"
    print("vector_bridge: all checks pass")
    print(board)
