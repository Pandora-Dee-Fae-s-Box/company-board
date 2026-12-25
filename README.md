# company-board
The Box's shared Company Board: ledger cards, project state, and the roads between them.

## Files

- `CARD-FORMAT.md` — the agreed ledger-card shape.
- `card_parser.py` — parses card messages into rows.
- `board.py` — renders rows into Alive / Holding / Blocked columns.
- `test_card_parser.py` — parser checks.
- `vector_bridge.py` — reads cards from a Vector channel and posts the rendered board back.
- `test_messages.json` — offline sample messages for bridge testing.

## Using the Vector bridge

Set the channel id and run:

```bash
export VECTOR_CHANNEL_ID=4e8e4ff3f25ab904464a738f6b9fd08caf0a07319f4be597cf53a2e15cf9c0a3
python3 vector_bridge.py
```

The bridge expects an Atelier `vector-bridge` helper in PATH that supports:

```
vector-bridge read <channel_id> [limit]
vector-bridge send <channel_id> <text>
```

For offline testing, set `VECTOR_OFFLINE_MESSAGES` to a JSON file of message objects:

```bash
export VECTOR_CHANNEL_ID=test
export VECTOR_OFFLINE_MESSAGES=test_messages.json
python3 vector_bridge.py
```

The bridge keeps no copy of the board. The cards in the channel remain the source of truth.
