import test from 'node:test';
import assert from 'node:assert/strict';
import { momentum5, isBest, processPair } from '../src/run.js';
import { formatEvent } from '../src/telegram.js';
import { journalRow } from '../src/journal.js';
import { freshState } from '../src/state.js';
import { instrument } from '../src/config.js';
import { seq, zigzag, utc } from './helpers/candles.js';

const day = 86400, T = utc('2026-11-20T15:00:00Z'); // Fri 17:00 SAST, New York session
const daily = (closes) => closes.map((c, k) => ({ time: T - (closes.length - k + 1) * day, open: c, high: c + 0.001, low: c - 0.001, close: c }));

test('5-day momentum: last completed daily close vs five closes before it', () => {
  assert.equal(momentum5(daily([0.70, 0.71, 0.72, 0.71, 0.73, 0.74]), T), 'bull');
  assert.equal(momentum5(daily([0.74, 0.71, 0.72, 0.71, 0.73, 0.70]), T), 'bear');
  assert.equal(momentum5(daily([0.70, 0.71, 0.72]), T), null, 'not enough history');
  assert.equal(momentum5(daily([0.70, 0.71, 0.72, 0.71, 0.73, 0.70]), T), null, 'flat');
});

test('best setup: with momentum, not London, stop 10+ pips (40 pts on GER40), no 1H no-wick against', () => {
  const inst = instrument('OANDA:AUDUSD'), base = { mom: 'bull', dir: 'bull', session: 'New York', setup: { entry: 0.7, stop: 0.699 }, inst, htfAgainst: null };
  assert.equal(isBest(base), true);
  assert.equal(isBest({ ...base, mom: 'bear' }), false);
  assert.equal(isBest({ ...base, session: 'London' }), false);
  assert.equal(isBest({ ...base, setup: { entry: 0.7, stop: 0.6991 } }), false, '9 pips');
  assert.equal(isBest({ ...base, htfAgainst: { level: 1 } }), false);
  const ger = instrument('FOREXCOM:GER40');
  assert.equal(isBest({ ...base, inst: ger, setup: { entry: 25000, stop: 24960 } }), true);
  assert.equal(isBest({ ...base, inst: ger, setup: { entry: 25000, stop: 24970 } }), false);
});

const level = { id: 'x', num: 3, pair: 'OANDA:AUDUSD', tf: 900, dir: 'bull', level: 0.7, candleOpen: T - 900, deadline: T + 9 * 900, session: 'New York', upgrades: [],
  setup: { entry: 0.7, stop: 0.699, tp: 0.701, warnings: [] }, internal: { dir: 'bull', count: 1 }, external: { dir: 'bull', count: 1 }, best: true, mom5: 'with', status: 'won' };

test('🏆 tag on every message of a best setup, the reason on the formation alert, and in the journal', () => {
  const formed = formatEvent({ kind: 'formed', level });
  assert.ok(formed.includes('#03 AUDUSD 15m BUY 🏆 BEST ⭐ A+</b>') && formed.includes('🏆 Best setup: with the 5-day momentum'), formed);
  assert.ok(formatEvent({ kind: 'result', level, outcome: 'won', time: T }).includes('🏆 BEST'));
  assert.ok(!formatEvent({ kind: 'formed', level: { ...level, best: false } }).includes('🏆'));
  assert.ok(journalRow(level).endsWith(',with,yes'));
});

test('processPair marks momentum on every no-wick and best only on qualifying alerts', () => {
  const UP = [0.700, 0.702, 0.701, 0.703, 0.702, 0.704, 0.7032], rows = zigzag(UP), nw = T - 900;
  const m15 = seq(nw - rows.length * 900, 900, rows);
  m15.push({ time: nw, open: 0.7032, high: 0.7041, low: 0.7032, close: 0.7039 });
  const data = { m1: [], m15, m30: [], h1: [], h4: seq(nw - rows.length * 14400, 14400, rows), d1: daily([0.70, 0.71, 0.72, 0.71, 0.73, 0.74]) };
  const state = freshState();
  state.pairs['OANDA:AUDUSD'] = { last1m: T, last15: nw };
  const { events } = processPair(state, 'OANDA:AUDUSD', data, T + 60, { ok: true, events: [] });
  const l = events[0]?.level ?? state.levels.at(-1);
  assert.equal(l.mom5, 'with');
  const big = Math.abs(l.setup.entry - l.setup.stop) >= 0.001 - 1e-9;
  assert.equal(Boolean(l.best), big && !l.shadow && !l.htfAgainst, JSON.stringify({ stop: l.setup?.stop, shadow: l.shadow, best: l.best }));
  assert.ok(l.best && events[0]?.kind === 'formed', 'this fixture is a 15-pip, with-momentum, New York alert');
  const against = { ...data, d1: daily([0.74, 0.71, 0.72, 0.71, 0.73, 0.70]) }, s2 = freshState();
  s2.pairs['OANDA:AUDUSD'] = { last1m: T, last15: nw };
  processPair(s2, 'OANDA:AUDUSD', against, T + 60, { ok: true, events: [] });
  assert.equal(s2.levels.at(-1).mom5, 'against');
  assert.ok(!s2.levels.at(-1).best, 'against momentum is never best');
});
