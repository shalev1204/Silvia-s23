global.window = {}; require(process.argv[2]);
const L = window.WIRE_MARCH_EVENTS;
for (const leg of Object.keys(L)) for (const sl of L[leg]) for (const ev of sl.pool) if (ev.choices) console.log(leg, ev.id, ev.lapse ? 'lapse' : 'NO LAPSE', ev.choices.map(c => c.text).join(' / '));
