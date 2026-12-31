/*!
The tunes of the music box. Copyright 2026 Yanjun Chen (https://yanjunchen.me)
CC BY-NC-ND 4.0: https://creativecommons.org/licenses/by-nc-nd/4.0/
SPDX-License-Identifier: CC-BY-NC-ND-4.0
*/
// The line on the home page is the score. A phrase is sung from one end of it to the other, A on the way to the flag and B
// on the way back, and where the ground is high the note is high: each tune here was written along one of the ready-made
// grounds of line.js. Draw another ground and the same tune bends to it (sing), always inside the chord of the moment, so
// whatever is drawn is in tune. Everything in this file is notes on paper; box.js plays them.
(function (root) {
  'use strict';
  const LEN = 10, RISE = 14; // a hill one unit higher is sung this many semitones higher
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, sharp = s => s === '#' ? 1 : s === 'b' ? -1 : 0;
  const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + PC[m[1]] + sharp(m[2]); };
  const mod = (a, n) => (a % n + n) % n, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // A chord: what the hands play (counted from the root, which is left to the bass) and what may be sung over it.
  const KIND = {
    maj9: [[4, 7, 11, 14], [0, 2, 4, 7, 9, 11]], 69: [[4, 7, 9, 14], [0, 2, 4, 7, 9]], lyd: [[4, 6, 11, 14], [0, 2, 4, 6, 7, 9, 11]],
    m9: [[3, 7, 10, 14], [0, 2, 3, 5, 7, 10]], m11: [[3, 5, 10, 14], [0, 2, 3, 5, 7, 10]], h9: [[3, 6, 10, 14], [0, 3, 5, 6, 8, 10]],
    13: [[4, 10, 14, 21], [0, 2, 4, 7, 9, 10]], sus: [[5, 10, 14, 21], [0, 2, 5, 7, 9, 10]], '7b9': [[4, 7, 10, 13], [0, 1, 4, 7, 8, 10]], '7b13': [[4, 10, 13, 20], [0, 1, 4, 7, 8, 10]],
  };
  // 'Bbmaj9 | A7b13 | Dm9 | Cm9 F13': bars, and what is in a bar shares it.
  const harmony = (s, bar) => s.split('|').flatMap((b, i) => { const w = b.trim().split(/\s+/); return w.map((c, k) => { const m = /^([A-G])([#b]?)(.*)$/.exec(c); return { t: i * bar + k * bar / w.length, d: bar / w.length, root: mod(PC[m[1]] + sharp(m[2]), 12), hand: KIND[m[3]][0], sung: KIND[m[3]][1] }; }); });
  // 'D5:2 r:2 F5:1': notes and rests, in sixteenths.
  const notes = s => { let t = 0; const out = []; for (const w of s.replace(/\|/g, ' ').trim().split(/\s+/)) { const [p, d] = w.split(':'); if (p !== 'r') out.push({ t, d: +d, p: midi(p) }); t += +d; } return Object.assign(out, { end: t }); };

  // The hands: of all the ways to lay the four notes out, the one that moves least from the chord before.
  function voicings(H) {
    let prev = [58, 62, 65, 69]; for (const c of H) {
      const p = c.hand.map(i => mod(c.root + i, 12)).sort((a, b) => a - b); let best = null, m = 1e9;
      for (let r = 0; r < 4; r++) for (let base = 48; base <= 60; base += 12) {
        const v = [0, 1, 2, 3].map(i => base + p[(r + i) % 4] + (r + i > 3 ? 12 : 0)), cost = v.reduce((s, x, i) => s + Math.abs(x - prev[i]), 0) + 2.2 * Math.abs((v[0] + v[3]) / 2 - 63) + (v[1] - v[0] < 2 ? 5 : 0) + (v[3] - v[2] < 2 ? 3 : 0) + (v[0] < 52 ? 9 : 0);
        if (cost < m) { m = cost; best = v; }
      }
      c.voice = prev = best; c.low = 35 + mod(c.root - 35, 12); // the bass keeps above 60 hertz: lower than that a laptop says nothing
    }
    return H;
  }
  const chordAt = (H, t) => { let c = H[0]; for (const x of H) if (x.t <= t + .01) c = x; return c; };

  // ---------- The line, sung ----------
  const height = (y, x) => { const u = clamp(x / LEN * (y.length - 1), 0, y.length - 1.001), i = u | 0; return y[i] + (y[i + 1] - y[i]) * (u - i); };
  // The nearest note of the chord's own scale; a note that is held, or falls on a beat, keeps to the chord.
  const near = (c, p, held) => { const S = held ? c.sung.filter(i => c.hand.some(h => mod(h, 12) === i) || i === 0 && c.sung.length < 7) : c.sung; let b = p, m = 1e9; for (let q = Math.floor(p) - 6; q <= p + 6; q++) if (S.includes(mod(q - c.root, 12)) && Math.abs(q - p) < m) { m = Math.abs(q - p); b = q; } return b; };
  // Part A or B of a song on the ground y; y0 is the ground it was written on. Where they are the same, so are the notes.
  function sing(song, part, y, y0) {
    const P = song[part], back = part === 'B'; return P.map((n, i) => {
      const u = n.t / P.end, x = LEN * (back ? 1 - u : u), up = height(y, x) - height(y0, x); if (Math.abs(up) < .03) return { ...n, x };
      return { ...n, x, p: near(chordAt(song.H[part], n.t), clamp(n.p + RISE * up, 60, 91), n.d > 2 || n.t % 4 === 0) };
    });
  }

  // ---------- The songs, one to a ground ----------
  // bpm and swing (how far an offbeat sixteenth comes late, in sixteenths); hands, bass and drums are what one bar is made
  // of: [when, how long, how loud, which note]. essay: the one this tune belongs to. loud: a thin one is turned up to where
  // the others are.
  const SONGS = [
    { // Uphill. The chords of "Just the Two of Us" and of half of Tokyo's city pop, and three notes, short, short, long, that start again a third higher: up a hill, down into the valley, up to the flag.
      id: 'uphill', bpm: 84, swing: .24, bar: 16,
      hA: 'Bbmaj9 | A7b13 | Dm9 | Cm9 F13', hB: 'Bbmaj9 | Am9 D7b9 | Gm9 C13 | Fmaj9 F13',
      A: 'D5:2 F5:1 A5:3 r:2 F5:2 A5:1 C6:3 r:2 | Bb5:2 A5:1 G5:3 r:2 F5:2 E5:1 C#5:3 r:2 | A4:2 C5:1 D5:3 r:2 D5:2 F5:1 A5:3 r:2 | G5:2 Bb5:1 C6:2 D6:1 C6:2 A5:2 C6:6',
      B: 'D6:3 C6:1 D6:4 C6:3 A5:1 C6:4 | A5:3 G5:1 E5:4 Eb5:3 D5:1 C5:4 | r:2 Bb4:1 C5:1 D5:4 E5:3 D5:1 G5:4 | A5:3 G5:1 C6:4 A5:3 F5:1 D5:4',
      hands: [[[0, 5, .62], [7, 2, .4], [10, 5, .5]], [[0, 6, .58], [8, 5, .54], [14, 2, .36]]],
      bass: [[[0, 5, .8, 'r'], [7, 2, .5, '5'], [10, 4, .66, 'r'], [14, 2, .56, 'a']]],
      kick: '9......5..7.....', rim: '....7.......7..2', soft: '4.3.4.3.4.3.4.33', pluck: [0, 2, 1, 3, 2, 1],
    },
    { // The Coin. A note, the one below it, and the first one again: wherever the tune goes, it has to touch something and come back.
      id: 'coin', essay: '2026/shortcut-never-touches-grader', bpm: 96, swing: .16, bar: 16,
      hA: 'Fmaj9 | G13 | Am9 | C69 E7b13', hB: 'Fmaj9 | Em9 A7b13 | Dm9 G13 | Cmaj9 E7b13',
      A: 'A5:2 G5:1 A5:3 r:2 C6:2 B5:1 C6:3 r:2 | G5:2 F5:1 G5:1 D5:4 B4:4 r:2 B4:2 | C5:2 B4:1 C5:1 E5:4 r:2 C5:1 B4:1 A4:4 | E5:2 D5:1 E5:3 r:2 B5:2 A5:1 B5:5',
      B: 'C6:5 B5:1 C6:4 A5:2 G5:2 r:2 | E5:5 D5:1 E5:4 C#5:4 r:2 | D5:3 C5:1 A4:4 B4:2 A4:1 B4:3 D5:2 | G5:3 B5:1 C6:4 B5:2 A5:1 B5:3 G#5:2',
      hands: [[[0, 3, .58], [3, 2, .4], [6, 3, .48], [10, 2, .5], [13, 2, .38]], [[0, 4, .56], [6, 2, .4], [8, 3, .52], [11, 4, .42]]],
      bass: [[[0, 6, .8, 'r'], [6, 2, .5, '5'], [8, 6, .7, 'r'], [14, 2, .52, 'a']]],
      kick: '9.....5.8.....4.', rim: '...6..6...6..5..', soft: '3.4.3.4.3.4.3.4.', pluck: [3, 1, 2, 0, 2, 1],
    },
    { // Stairs. A waltz: up a third, down a fourth, and wait. The ground goes up in three steps, and so do these three notes, a stair higher each time.
      id: 'stairs', bpm: 126, swing: 0, bar: 12,
      hA: 'Gmaj9 | F#h9 B7b9 | Em9 | Dm9 G13 | Cmaj9 | Bm9 E7b9 | Am9 D13 | Gmaj9', hB: 'Cmaj9 | Bm9 E7b9 | Am9 | D13 | Gmaj9 | F#h9 B7b13 | Em9 A13 | Am9 Dsus',
      A: 'B5:2 D6:4 A5:4 r:2 | A5:2 C6:4 F#5:4 r:2 | E5:2 G5:4 D5:4 B4:2 | C5:6 B4:4 r:2 | B4:2 D5:4 C5:4 r:2 | D5:2 F#5:4 E5:4 r:2 | G5:2 B5:4 A5:4 r:2 | B5:2 D6:4 A5:4 r:2',
      B: 'D6:6 B5:3 G5:3 | B5:6 G#5:3 E5:3 | G5:6 E5:4 r:2 | F#5:3 E5:1 D5:4 A4:4 | B4:7 r:3 A4:2 | C5:6 D#5:4 r:2 | E5:2 G5:4 B5:6 | A5:2 C6:4 B5:4 r:2',
      hands: [[[4, 3, .5], [8, 3, .42]], [[4, 3, .48], [8, 2, .4], [10, 2, .32]]],
      bass: [[[0, 7, .78, 'r'], [8, 3, .5, '5']], [[0, 5, .78, 'r'], [6, 5, .62, 'r']]],
      kick: '9...........', rim: '....5...4...', soft: '3...4...4.2.', pluck: [0, 1, 2, 3, 2, 1],
    },
    { // Still Running. Late at night: something keeps going in the background, evenly. The tune rocks on one note, falls into the hole and climbs out.
      id: 'running', bpm: 72, swing: 0, bar: 16, loud: 1.38,
      hA: 'Cmaj9 | Bm11 | Am9 | Bm9 Em9', hB: 'Cmaj9 | D13 | Gmaj9 | F#h9 B7b13',
      A: 'G5:6 F#5:2 G5:8 | B5:6 A5:2 D5:4 F#4:4 | r:4 C5:2 E5:2 G5:8 | A5:6 F#5:2 G5:8',
      B: 'B5:4 G5:4 D6:8 | C6:6 B5:2 A5:4 F#5:4 | r:4 A4:2 B4:2 D5:4 F#5:4 | A5:4 C6:4 B5:4 G5:4',
      hands: [[[0, 15, .5]], [[0, 7, .48], [8, 7, .44]]],
      bass: [[[0, 7, .72, 'r'], [8, 7, .56, 'r']], [[0, 7, .72, 'r'], [8, 4, .56, 'r'], [13, 3, .46, '5']]],
      kick: '8.........6.....', rim: '........5.......', soft: '2.3.2.3.2.3.2.3.', pluck: [0, 1, 2, 3, 1, 2], run: true,
    },
    { // Lucky Year. The ground is a real year (line.js). In February a careless happy remark, up a fourth and down a step; down and down until August, where one note is left between two rests; in December the same remark, higher, and meant.
      id: 'year', essay: '2026/lucky-year', bpm: 88, swing: .18, bar: 16,
      hA: 'Abmaj9 | Gm9 C7b13 | Fm9 | Bbsus Ebmaj9', hB: 'Abmaj9 Bb13 | Gm9 Cm9 | Fm9 Bb13 | Eb69 Ebmaj9',
      A: 'G5:2 C6:3 Bb5:5 r:2 G5:2 Eb5:2 | D5:2 G5:3 F5:3 E5:4 C5:2 r:2 | C5:3 Ab4:3 r:2 G4:2 r:2 C5:2 Eb5:2 | F5:4 r:2 Bb5:2 Eb6:3 D6:5',
      B: 'Eb6:6 C6:2 Bb5:4 r:2 G5:2 | D5:6 Bb4:2 G4:4 r:2 Bb4:2 | C5:6 Eb5:2 D5:4 r:2 F5:2 | Eb5:2 G5:2 C6:3 Bb5:5 G5:2 Eb5:2',
      hands: [[[0, 5, .6], [7, 2, .4], [10, 5, .5]], [[0, 6, .58], [8, 5, .54], [14, 2, .36]]],
      bass: [[[0, 6, .78, 'r'], [7, 2, .48, '5'], [8, 5, .66, 'r'], [14, 2, .54, 'a']]],
      kick: '9.....4.7.......', rim: '....7.......7...', soft: '4.3.4.3.4.3.4.3.', pluck: [0, 2, 1, 3, 2, 1],
    },
  ];
  // home: the chord a song comes to rest on.
  const HOME = { uphill: 'Dm9', coin: 'Am9', stairs: 'Gmaj9', running: 'Em9', year: 'Eb69' };
  const ready = s => { s.H = { A: voicings(harmony(s.hA, s.bar)), B: voicings(harmony(s.hB, s.bar)) }; s.home = voicings(harmony(HOME[s.id], s.bar))[0]; s.A = notes(s.A); s.B = notes(s.B); s.bars = s.A.end / s.bar; }; SONGS.forEach(ready);

  // ---------- What is played ----------
  // A part of a song: which chords (h) and which tune (l), sung by the box (1), with a hum under it (2), or by two boxes in
  // sixths (3); e the electric piano, b the bass, d the drums (1 light, 2 all of them), p the strings, k the plucked notes.
  // It begins with the tune: whoever has pressed the button wants to hear the line, not a prelude to it.
  const part = (h, l, e, b, d, p, k, more) => ({ h, l, e, b, d, p, k, ...more });
  const FORM = [
    part('A', 1, 1, 0, 0, 1, 0), part('B', 1, 1, 1, 0, 1, 0),
    part('A', 1, 1, 1, 1, 0, 0), part('B', 1, 1, 1, 2, 1, 0),
    part('A', 2, 1, 1, 2, 0, 0), part('B', 3, 1, 1, 2, 1, 1),
    part('A', 0, 1, 0, 0, 2, 1), part('B', 2, 0, 0, 0, 2, 1),
    part('A', 1, 1, 1, 2, 0, 1), part('B', 3, 1, 1, 2, 1, 1),
    part('A', 2, 1, 1, 2, 1, 1), part('B', 1, 1, 1, 1, 1, 0),
    part('A', 0, 1, 0, 0, 2, 0, { last: true }),
  ];
  const hash = (a, b = 0) => { let t = Math.imul(a * 374761393 + b * 668265263 ^ 0x5bf03635, 1274126177); t ^= t >>> 13; t = Math.imul(t, 1103515245); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  const drum = (s, i) => +(s[i] === '.' ? 0 : s[i]) / 9;

  // Everything but the tune, for bar `n` of a part: { i: who, t: when in the bar, p: which note, d: how long, v: how loud }.
  function band(song, F, n, turn) {
    const out = [], H = song.H[F.h], B = song.bar, at = n * B, add = (i, t, p, d, v) => out.push({ i, t, p, d, v }), total = song.bars * B, last = n === song.bars - 1;
    if (F.last && n >= song.bars - 2) { if (n === song.bars - 2) { const c = song.home; add('keys', .1, c.voice, B * 1.8, .5); add('bass', 0, c.low, B * 1.6, .7); add('pad', 0, c.voice, B * 1.7, .5); } return out; }
    const own = song.hands[n % song.hands.length]; if (F.e) for (const [t, d, v] of own) add('keys', t + .055 + .03 * hash(turn * 97 + n, t * 7), chordAt(H, at + t).voice, d, v * (.9 + .16 * hash(turn + n * 31, t)));
    if (F.b) for (const [t, d, v, w] of song.bass[n % song.bass.length]) { const c = chordAt(H, at + t), nx = chordAt(H, (at + t + 3) % total); let p = c.low; if (w === '5') p += p + 7 > 45 ? -5 : 7; if (w === 'a') { p = nx.low + (nx.low > c.low ? -1 : 1); if (nx === c) p = c.low + (c.low < 38 ? 12 : -5); } add('bass', t + .03, p, d, v); }
    if (F.d) { const fill = last && F.d > 1; for (let t = 0; t < B; t++) { const w = .9 + .2 * hash(turn * 13 + n, t); if (F.d > 1 && drum(song.kick, t)) add('kick', t, 0, 1, drum(song.kick, t) * w); if (drum(song.rim, t)) add('rim', t + .05, 0, 1, drum(song.rim, t) * w); if (F.d > 1 && drum(song.soft, t)) add('soft', t, 0, 1, drum(song.soft, t) * w); } if (fill) for (const [t, v] of [[B - 3, .3], [B - 2, .42], [B - 1, .55]]) add('rim', t + .05, 0, 1, v); }
    for (const c of H) if (c.t >= at && c.t < at + B) { if (F.p) add('pad', c.t - at, c.voice, c.d, F.p > 1 ? .62 : .4); }
    if (F.k || song.run) { const step = song.bar === 12 ? 2 : song.run ? 1 : 2; for (let t = 0, k = n * B / step; t < B; t += step, k++) { const c = chordAt(H, at + t), q = song.pluck[k % song.pluck.length]; add('pluck', t, c.voice[q] + 12, step, (song.run && !F.k ? .2 : .34) * (.75 + .25 * (t % 4 === 0)) * (.8 + .3 * hash(k, turn))); } }
    return out;
  }
  // The note under the tune, a sixth or so below it and in the chord.
  const under = (song, h, n) => near(chordAt(song.H[h], n.t), n.p - 8.4, true);

  root.Songs = { SONGS, FORM, sing, band, under, chordAt, height, hash, RISE, midi, ready };
  if (typeof module !== 'undefined') module.exports = root.Songs;
})(typeof window !== 'undefined' ? window : globalThis);
