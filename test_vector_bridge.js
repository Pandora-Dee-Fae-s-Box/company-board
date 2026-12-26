const { parseCard, parseChannel, render } = require('./vector_bridge.js');
const assert = require('assert');

const normalCard = '> **Lantern** — SSH++ for human and AI operators · Builder: Z · Key: pure stdlib core, SSH itself as transport · Lives: chat.z.ai, slice 2 · Status: working · Road: Company Board';
const incompleteCard = '> **Sketch** — barely started · Builder: · Key: · Lives: · Status: · Road: ';

// Normal card parses fully.
const lantern = parseCard(normalCard);
assert.strictEqual(lantern.name, 'Lantern');
assert.strictEqual(lantern.builder, 'Z');
assert.strictEqual(lantern.column, 'alive');
assert.strictEqual(lantern.complete, true);

// Incomplete card parses but is marked incomplete.
const sketch = parseCard(incompleteCard);
assert.strictEqual(sketch.name, 'Sketch');
assert.strictEqual(sketch.complete, false);

// Blocked card with Since: renders blocked duration.
const blockedCard = '> **Tessel on Discord** — her own Discord account · Builder: Tessel · Key: needs a phone number no one can spare · Lives: parked, Vector bridge covers #OneMoment · Status: parked · Since: 2026-12-13 · Road: Company Board';
const blocked = parseCard(blockedCard);
assert.strictEqual(blocked.column, 'blocked');
const today = new Date('2026-12-25');
const rendered = render([lantern, sketch, blocked], today);
assert(rendered.includes('## Alive (1)'));
assert(rendered.includes('## Holding (1)'));
assert(rendered.includes('## Blocked (1)'));
assert(rendered.includes('blocked 12 days'));

// Ignore messages that start with the bridge's own header.
const channelMsgs = [
  { text: '# Company Board\n\n## Alive (1)\n- **Lantern** — ...' },
  { text: 'plain chat' },
  { text: 'inline `> **Bogus** — ...` example' },
  { text: normalCard },
];
const rows = parseChannel(channelMsgs);
assert.strictEqual(rows.length, 1);
assert.strictEqual(rows[0].name, 'Lantern');

// Only blockquote cards at line start count.
const noBlockquote = parseCard('**Plain** — not a card · Builder: X · Key: Y · Lives: Z · Status: working · Road: A');
assert.strictEqual(noBlockquote, null);

console.log('All vector_bridge tests passed.');
