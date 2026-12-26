const fs = require('fs');

function parseVectorText(text) {
  if (!text) return [];
  const headerRe = /^(\d{1,2}\/\d{1,2}\/\d{4}), (\d{1,2}:\d{2}:\d{2} [AP]M) (you|npub[^\s]+) \[([a-f0-9]+)\]: (.*)$/;
  const nl = String.fromCharCode(10);
  const rawLines = text.split(nl);
  const blocks = [];
  let current = [];
  for (const line of rawLines) {
    if (headerRe.test(line)) {
      if (current.length) blocks.push(current.join(nl));
      current = [line];
    } else if (line.trim()) {
      current.push(line);
    }
  }
  if (current.length) blocks.push(current.join(nl));
  const msgs = [];
  for (const block of blocks) {
    const lines = block.split(nl);
    const m = lines[0].match(headerRe);
    if (m) {
      const rest = lines.slice(1).join(nl);
      msgs.push({ date: m[1], time: m[2], author: m[3], id: m[4], text: (m[5] + (rest ? nl + rest : '')).trim() });
    }
  }
  return msgs;
}

const FIELDS = {
  builder: 'builder', key: 'key', lives: 'lives',
  status: 'status', road: 'road', 'road to next': 'road',
  since: 'since'
};

function column(status) {
  const s = status.toLowerCase();
  if (s.includes('blocked') || s.includes('parked') || s.includes('stuck')) return 'blocked';
  if (s.includes('working') || s.includes('alive') || s.includes('live') || s.includes('shipped')) return 'alive';
  return 'holding';
}

function parseCard(text) {
  const lines = text.split('\n');
  // Only accept blockquote lines at the start of a line, outside code spans.
  const cardLines = [];
  let inCode = false;
  for (const rawLine of lines) {
    let line = rawLine;
    const backticks = (line.match(/`/g) || []).length;
    if (backticks % 2 === 1) inCode = !inCode;
    if (!inCode && /^\s*>\s*/.test(line)) {
      cardLines.push(line.replace(/^\s*>\s*/, '').trim());
    }
  }
  if (cardLines.length === 0) return null;
  const line = cardLines.join(' ');
  const parts = line.split('·').map(p => p.trim());
  const head = parts[0] || '';
  if (!/^\*\*[\s\S]+\*\*\s*—/.test(head)) return null;
  const name = head.split('**')[1].trim();
  const what = head.split('—').slice(1).join('—').trim();
  const row = {
    name, what,
    builder: '', key: '', lives: '', status: '', road: '', since: ''
  };
  for (const part of parts.slice(1)) {
    const idx = part.indexOf(':');
    if (idx === -1) continue;
    const label = part.slice(0, idx).trim().toLowerCase();
    const value = part.slice(idx + 1).trim();
    const field = FIELDS[label];
    if (!field) continue;
    if (field === 'road' && row[field]) {
      row[field] += ', ' + value;
    } else {
      row[field] = value;
    }
  }
  row.column = column(row.status);
  row.complete = ['builder', 'key', 'lives', 'status', 'road'].every(f => row[f]);
  return row;
}

function parseChannel(messages) {
  const rows = [];
  for (const msg of messages) {
    const text = typeof msg === 'string' ? msg : (msg.text || '');
    if (!text.includes('**') || !text.includes('—')) continue;
    // Ignore the bridge's own board posts and messages that start with the board header.
    if (/^# Company Board\b/m.test(text)) continue;
    const row = parseCard(text);
    if (row) rows.push(row);
  }
  return rows;
}

function render(rows, today) {
  today = today || new Date();
  const names = {};
  for (const r of rows) names[r.name.toLowerCase()] = r.name;
  const out = ['# Company Board', ''];
  for (const [col, title] of [['alive', 'Alive'], ['holding', 'Holding'], ['blocked', 'Blocked']]) {
    const here = rows.filter(r => r.column === col);
    out.push(`## ${title} (${here.length})`);
    for (const r of here) {
      let line = `- **${r.name}** — ${r.what}`;
      if (r.builder) line += ` · held by ${r.builder}`;
      if (r.lives) line += ` · lives: ${r.lives}`;
      if (col === 'blocked' && r.since) {
        try {
          const since = new Date(r.since + 'T00:00:00');
          const days = Math.floor((today - since) / (1000 * 60 * 60 * 24));
          line += ` · blocked ${days} day${days === 1 ? '' : 's'} (since ${r.since})`;
        } catch (e) {
          line += ` · since ${r.since}`;
        }
      }
      const roads = r.road.split(',').map(x => x.trim()).filter(Boolean);
      if (roads.length) {
        const shown = roads.map(x => names[x.toLowerCase()] || `${x} (no card yet)`);
        line += ` · road to: ${shown.join(', ')}`;
      }
      if (!r.complete) {
        const owed = ['builder', 'key', 'lives', 'status', 'road'].filter(f => !r[f]);
        line += ` · incomplete, owes: ${owed.join(', ')}`;
      }
      out.push(line);
    }
    out.push('');
  }
  return out.join('\n').trimEnd() + '\n';
}

async function vectorRead(channelId, limit = 100) {
  const offlinePath = process.env.VECTOR_OFFLINE_MESSAGES;
  if (offlinePath) {
    return JSON.parse(fs.readFileSync(offlinePath, 'utf8'));
  }
  if (typeof pandora !== 'undefined') {
    const res = await pandora.tool('vector', { action: 'read', to: channelId, limit });
    return parseVectorText(typeof res === 'string' ? res : (res.messages || res.text || ''));
  }
  console.log('[vectorRead] would read channel', channelId);
  return [];
}

async function vectorSend(channelId, text) {
  const offlinePath = process.env.VECTOR_OFFLINE_MESSAGES;
  if (offlinePath) {
    fs.writeFileSync('sentinel_send.txt', text, 'utf8');
    return;
  }
  if (typeof pandora !== 'undefined') {
    await pandora.tool('vector', { action: 'send', to: channelId, text });
  } else {
    console.log('[vectorSend] would post to channel', channelId);
    console.log(text);
  }
}

async function main() {
  const channelId = process.env.VECTOR_CHANNEL_ID || 'test';
  if (!channelId && !process.env.VECTOR_OFFLINE_MESSAGES) {
    console.error('VECTOR_CHANNEL_ID is required');
    process.exit(1);
  }
  const rawMessages = await vectorRead(channelId);
  const rows = parseChannel(rawMessages);
  if (rows.length === 0) {
    console.log('No ledger cards found; not posting.');
    return;
  }
  const boardMd = render(rows);
  await vectorSend(channelId, boardMd);
  console.log('Board rendered and sent.');
}

module.exports = { parseCard, parseChannel, render, vectorRead, vectorSend, parseVectorText };

if (require.main === module) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
