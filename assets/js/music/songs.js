/*!
Required Notice: Copyright 2026 Yanjun Chen (https://yanjunchen.me)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
*/
// The line on the home page is the score. A part is sung from one end of it to the other, A on the way to the flag and B on
// the way back, and where the ground is high the note is high: each tune of scores.js was written along one of the
// ready-made grounds of line.js. Draw another ground and the same tune bends to it (sing), always inside the chord of the
// moment, so whatever is drawn is in tune. This file reads the scores and says what is to be heard; box.js plays it.
(function (root) {
  'use strict'; if (!root.MusicScores && typeof require === 'function') require('./scores.js');
  const LEN = 10, RISE = 14; // a hill one unit higher is sung this many semitones higher
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, sharp = s => s === '#' ? 1 : s === 'b' ? -1 : 0;
  const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + PC[m[1]] + sharp(m[2]); };
  const mod = (a, n) => (a % n + n) % n, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // ---------- Reading ----------
  // What a chord is made of, counted from its root: its own notes, and what may be held over it besides. What is in neither
  // is only ever passed through.
  const KIND = [
    [/^(maj7|maj9|maj13|6|69|maj7#11|)$/, [0, 4, 7, 9, 11], [2, 6]], [/^(m6|m69|mMaj7|mMaj9)$/, [0, 3, 7, 9, 11], [2, 5]], [/^(m7|m9|m11|m)$/, [0, 3, 7, 10], [2, 5, 9]],
    [/^(7|9|13|7#11|13#11|9#11)$/, [0, 4, 7, 10], [2, 6, 9]], [/^(7b9|7b13|7alt|7#9|13b9|7b9b13|7#5)$/, [0, 4, 10], [1, 3, 6, 7, 8, 9]], [/^(sus|7sus|9sus|13sus)$/, [0, 5, 7, 10], [2, 9]],
    [/^(m7b5|m9b5)$/, [0, 3, 6, 10], [2, 5, 8]], [/^(dim|dim7)$/, [0, 3, 6, 9], [2, 5, 8, 11]],
  ];
  const chord = s => { const m = /^([A-G])([#b]?)(.*?)(?:\/([A-G])([#b]?))?$/.exec(s), k = KIND.find(q => q[0].test(m[3])), r = mod(PC[m[1]] + sharp(m[2]), 12); return { s, root: r, bass: m[4] ? mod(PC[m[4]] + sharp(m[5]), 12) : r, core: k[1].map(i => mod(r + i, 12)), more: k[2].map(i => mod(r + i, 12)), b9: /b9|b13|alt/.test(m[3]) }; };
  // 'Bbmaj9 | Em7b5 A7b13': bars, and what is in a bar shares it. Time is counted in eighths.
  const harmony = (s, per) => s.split('|').flatMap((b, i) => { const w = b.trim().split(/\s+/); return w.map((c, k) => ({ t: (i + k / w.length) * per, d: per / w.length, ...chord(c) })); });
  // 'D5:2 r:3 F3+A3+D4:3 (A5 G5 F5):2 [D5 E5]:1': a note, a rest, notes at once, a triplet, two sixteenths; behind it > for
  // louder, ? for softer, ~ for held on into the same note.
  const line = (s, per) => { const out = []; s.split('|').forEach((b, i) => { let t = i * per; for (const w of b.trim().match(/\([^)]*\):\S+|\[[^\]]*\]:\S+|\S+/g) || []) {
    const m = /^(.*):([\d.]+)([>?~]*)$/.exec(w), d = +m[2], g = /^[([](.*)[)\]]$/.exec(m[1]), q = g ? g[1].trim().split(/\s+/) : [m[1]];
    q.forEach((x, j) => { if (x === 'r') return; const n = { t: t + d * j / q.length, d: d / q.length, p: x.split('+').map(midi).sort((a, b) => a - b), v: m[3].includes('>') ? 1.18 : m[3].includes('?') ? .8 : 1, even: !!g && q.length === 3 }, last = out[out.length - 1]; if (last?.tie && last.t + last.d === n.t && last.p.join() === n.p.join()) { last.d += n.d; last.tie = m[3].includes('~'); } else out.push(Object.assign(n, { tie: m[3].includes('~') })); }); t += d;
  } }); return out; };
  // A song made ready: each part of it with its chords (C), the tune, what the left hand plays (comp) and the bass. What is
  // held on into the next part is struck only once.
  const ready = s => {
    s.per = s.beats * 2; s.form.forEach((F, i) => { F.C = harmony(F.chords, s.per); F.bars = F.chords.split('|').length; F.len = F.bars * s.per; const E = s.form[i - 1]; for (const k of ['tune', 'comp', 'bass']) { if (typeof F[k] === 'string') F[k] = line(F[k], s.per); const a = E?.[k][E[k].length - 1], b = F[k][0]; if (a?.tie && a.t + a.d === E.len && b?.t === 0 && a.p.join() === b.p.join()) { a.d += b.d; a.tie = false; F[k].shift(); } } }); s.bars = s.form[0].bars; return s;
  };
  const chordAt = (C, t) => { let c = C[0]; for (const x of C) if (x.t <= t + .01) c = x; return c; };

  // ---------- The line, sung ----------
  const height = (y, x) => { const u = clamp(x / LEN * (y.length - 1), 0, y.length - 1.001), i = u | 0; return y[i] + (y[i + 1] - y[i]) * (u - i); };
  // The nearest note of the chord, no lower than `low` and not a semitone off one that the left hand is holding. A note that
  // is held, or falls on a beat, keeps to the chord's own.
  const near = (c, p, held, low, hand) => { const S = held ? c.core : [...c.core, ...c.more]; let b = p, m = 1e9; for (let q = Math.max(low, Math.floor(p) - 7); q <= Math.max(low, p) + 9; q++) if (S.includes(mod(q, 12)) && Math.abs(q - p) < m && !hand.some(h => mod(q - h, 12) === 1)) { m = Math.abs(q - p); b = q; } return b; };
  // Part i of a song on the ground y; y0 is the ground it was written on. Where they are the same, so are the notes.
  function sing(song, i, y, y0) {
    const F = song.form[i], back = F.h === 'B'; return F.tune.map(n => {
      const u = n.t / F.len, x = LEN * (back ? 1 - u : u), up = height(y, x) - height(y0, x); if (Math.abs(up) < .03) return { ...n, x };
      // What the left hand holds keeps its place, and the tune stays above it; who sings along goes up and down with the tune.
      const hand = F.comp.filter(k => k.t < n.t + n.d && k.t + k.d > n.t).flatMap(k => k.p), low = Math.max(60, ...hand.map(h => h + 3)), c = chordAt(F.C, n.t), was = n.p[n.p.length - 1], top = near(c, clamp(was + RISE * up, low, 89), n.d > 1 || n.t % 2 === 0, low, hand);
      return { ...n, x, p: [...new Set(n.p.slice(0, -1).map(v => near(c, top - was + v, true, low, hand)).filter(v => top - v > 2)), top] };
    });
  }

  // ---------- The drums ----------
  // Brushes on a snare, a cymbal, the foot on the hi-hat: for each way of playing what one or two bars are made of, an eighth
  // to a letter, 9 the loudest. stir: a round stroke of the brush; tap: a light one.
  const KIT = {
    swing: { stir: ['6.8.5.8.'], tap: ['..6...6.', '..6...64', '..6...6.', '..6..36.'], ride: ['6.745.74', '6.745.7.'], foot: ['..5...5.'] },
    bossa: { stir: ['63546354'], tap: ['6..5..6.', '..6..5..'], ride: ['54545454'], foot: ['..4...4.'] },
    waltz: { stir: ['7.5.5.', '6.5.6.'], tap: ['....5.', '..5...'], ride: ['6.5.5.', '6.545.'], foot: ['..5...'] },
    ballad: { stir: ['6.7.5.7.'], tap: ['..4...4.'], ride: ['5.5.5.5.'], foot: ['..4...4.'] },
  };
  const hash = (a, b = 0) => { let t = Math.imul(a * 374761393 + b * 668265263 ^ 0x5bf03635, 1274126177); t ^= t >>> 13; t = Math.imul(t, 1103515245); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  // Everything but the tune that begins in bar n of part i: { i: who, t: when in the part, p: which notes, d: how long, v: how loud }.
  function band(song, i, n) {
    const F = song.form[i], a = n * song.per, here = e => e.t >= a && e.t < a + song.per, out = [...F.comp.filter(here).map(e => ({ ...e, i: 'hand' })), ...F.bass.filter(here).map(e => ({ ...e, i: 'bass' }))];
    for (const w of F.drums.split(' ')) { const P = KIT[song.feel][w]; if (!P) continue; const s = P[n % P.length]; for (let t = 0; t < song.per; t++) if (s[t] !== '.') out.push({ i: w, t: a + t, d: 1, v: +s[t] / 9 * (.88 + .24 * hash(i * 64 + n, t * 8 + w.length)) }); }
    return out;
  }
  // When in the part a note falls that is written at t: the second eighth of a beat comes late, except in a triplet.
  const swung = (song, e) => { if (e.even) return e.t; const b = Math.floor(e.t / 2 + 1e-6), f = e.t / 2 - b; return 2 * (b + (f < .5 - 1e-6 ? f * 2 * song.swing : song.swing + (f - .5) * 2 * (1 - song.swing))); };

  // ---------- The songs, one to a ground ----------
  // beats: how many to a bar; swing: where in a beat its second eighth falls, .5 is even; loud: a thin one is turned up to
  // where the others are; essay: the one this tune belongs to. A part: which way along the line (h), how many voices it is for
  // (l: one that sings alone, two, or whole chords), who sings when it is not the piano, the drums, how loud (v).
  const SONGS = root.MusicScores.map(ready);

  root.Songs = { SONGS, sing, band, swung, chordAt, chord, line, height, hash, RISE, midi, ready };
  if (typeof module !== 'undefined') module.exports = root.Songs;
})(typeof window !== 'undefined' ? window : globalThis);
