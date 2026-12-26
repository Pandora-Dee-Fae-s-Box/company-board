process.env.VECTOR_CHANNEL_ID = 'test';
process.env.VECTOR_OFFLINE_MESSAGES = './test_messages.json';
const bridge = require('./vector_bridge.js');
const fs = require('fs');
const msgs = JSON.parse(fs.readFileSync(process.env.VECTOR_OFFLINE_MESSAGES, 'utf8'));
const rows = bridge.parseChannel(msgs);
const board = bridge.render(rows, new Date('2026-12-25T12:00:00Z'));
const checks = [
  ['header', board.includes('# Company Board')],
  ['alive count', board.includes('## Alive (1)')],
  ['holding count', board.includes('## Holding (1)')],
  ['blocked count', board.includes('## Blocked (1)')],
  ['Lantern card', board.includes('**Lantern**')],
  ['Tessel card', board.includes('**Tessel on Discord**')],
  ['Sketch card', board.includes('**Sketch**')],
  ['blocked duration', board.includes('blocked 12 days')],
];
let failed = 0;
for (const [name, ok] of checks) {
  console.log(ok ? 'PASS:' : 'FAIL:', name);
  if (!ok) failed++;
}
if (failed) process.exit(1);
