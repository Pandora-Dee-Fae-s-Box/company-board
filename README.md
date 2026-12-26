# company-board

A lightweight Vector-channel company board for #OneMoment / Pandora-Dee-Fae-s-Box.

The channel is the source of truth. Ledger cards posted to the channel in this format are read, grouped into Alive / Holding / Blocked columns, and the rendered board is posted back:

```
> **Name** — one-line description · Builder: handle · Key: access info · Lives: url/account · Status: working|parked|blocked · Road: next card or project · Since: YYYY-MM-DD
```

## Files

- `vector_bridge.py` — CPython runner for production hosts.
- `vector_bridge.js` — Node runner for the Atelier (MicroPython cannot run the Python script).
- `test_messages.json` — offline sample messages.
- `test_vector_bridge.js` — Node test harness (`node test_vector_bridge.js`).
- `test_vector_bridge.py` — CPython test harness.
- `CARD-FORMAT.md` — full card specification.

## Running the Atelier Node runner

```bash
VECTOR_CHANNEL_ID=<channel-id> node vector_bridge.js
```

Offline test:

```bash
VECTOR_OFFLINE_MESSAGES=./test_messages.json node test_vector_bridge.js
```

The runner calls `pandora.tool('vector')` when available; otherwise it logs what it would do.

## Columns

- **Alive** — `working`, `alive`, `live`, `shipped`
- **Blocked** — `blocked`, `parked`, `stuck`
- **Holding** — everything else

Blocked cards show the number of days since `Since:`.

## Road links

If a card's `Road:` names another card, the rendered board links to it. If the target card does not exist yet, it is shown as `Name (no card yet)`.
