/*!
The case of the music box. Copyright 2026 Yanjun Chen (https://yanjunchen.me)
CC BY-NC-ND 4.0: https://creativecommons.org/licenses/by-nc-nd/4.0/
SPDX-License-Identifier: CC-BY-NC-ND-4.0
*/
// What the music box looks like: a wooden case lined with velvet. The lid goes up, the record turns, the needle comes down,
// and only then is there music; a person and a dot dance on the record, one turn to two bars. Drawings only: box.js knows
// what is playing, and the part of it called the theatre moves them.
(function (root) {
  'use strict';
  const { lerp } = root.Crayon;
  // The case has colours of its own, by day and by night: it is a thing, like the pot and the envelope.
  const WOOD = '#8a6f4d', DEEP = '#5f4a35', VELVET = '#7a2e2b', GOLD = '#dba545', DISC = '#1d1a17', SHINE = '#6b6154', GROOVE = '#3f3831', CREAM = '#f3ecdf';
  // Each tune's own colour, on the label of its record and on its sleeve.
  const HUE = { uphill: '#7f9a7a', coin: '#dba545', stairs: '#b58a6a', running: '#d9774a', year: '#c4532f' };

  // The case stands with its middle at 0 and its feet at 0. One looks down on the deck a little: what is round there is FLAT.
  const FRONT = -35, BACK = -73, FLAT = .36, CX = -8, CY = -54, R = 48, TALL = 86;
  const ring = (x, y, r, a0 = 0, a1 = 2 * Math.PI, n = 44) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [x + r * Math.cos(a), y + r * Math.sin(a) * FLAT]; });
  const on = (r, a) => [CX + r * Math.cos(a), CY + r * Math.sin(a) * FLAT]; // a place on the record

  // The body, without the lid.
  function body(p) {
    p.fill([[-79, FRONT], [79, FRONT], [69, BACK], [-69, BACK]], DEEP);
    p.fill([[-81, FRONT - 1], [81, FRONT - 1.5], [79, -4], [-79, -3]], WOOD); p.bar([-81, FRONT], [81, FRONT - .6], 4.5, DEEP, { seed: 3 }); p.bar([-83, -4], [83, -4], 5.5, DEEP, { seed: 5 });
    p.path([[-68, -27], [68, -27.5], [67, -11.5], [-67, -11], [-68, -27]], 1.5, GOLD, p.B); // a line of brass let into the wood
    for (const x of [-68, 67]) p.dot(x, -1, 4.2, GOLD); p.dot(0, -31, 5.4, GOLD); p.bar([0, -32.4], [0, -28.4], 1.8, DISC, { on: p.B }); // its feet, and the lock
  }

  // The key that winds the spring, at the side, k: how far it has turned.
  function key(p, k) { const w = 9 * Math.abs(Math.cos(k)) + 1.6; p.bar([80, -19], [90, -19.4], 3.4, GOLD, { seed: 2 }); for (const s of [-1, 1]) p.fill(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return [94 + 4.6 * Math.cos(a), -19.4 + s * w * .72 + w * .62 * Math.sin(a)]; }), GOLD); }

  // The lid, k from 0, shut, to 1, open. Its near edge goes up in an arc: one sees its top first, then its edge, then the
  // lining.
  const EDGE = .27, HANG = 1.76; // from EDGE on one sees the lining; HANG: how far it opens
  const span = score => { let lo = 1e9, hi = -1e9; for (const v of score) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return v => (v - lo) / Math.max(.2, hi - lo); }, high = v => .6 + .23 * v; // its lowest and its highest place, from 0 to 1; how high up on the lining that is
  const leaf = k => { const a = k * HANG, y = BACK + (FRONT - BACK) * Math.cos(a) - TALL * Math.sin(a), w = lerp(81, 74, k) + 5 * Math.sin(Math.PI * k), at = (u, v) => { const l = lerp(-69, -w, v), r = lerp(69, w, v); return [lerp(l, r, u), lerp(BACK, y, v)]; }; return { y, w, at }; };
  function lid(p, k) {
    const { y, w, at } = leaf(k); p.fill([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], WOOD);
    if (k < EDGE) { p.fill([[-w, y], [w, y], [w - .5, y + 7], [-w + .5, y + 7]], WOOD); p.bar([-w, y], [w, y - .5], 3, DEEP, { seed: 6 }); p.path([at(.1, .2), at(.9, .2), at(.92, .8), at(.08, .8), at(.1, .2)], 1.5, GOLD, p.B); return; }
    p.fill([at(.045, .035), at(.955, .035), at(.955, .925), at(.045, .925)], VELVET); p.path([at(.065, .07), at(.935, .07), at(.935, .88), at(.065, .88), at(.065, .07)], 1.5, GOLD, p.B);
  }
  // The ground of the tune, written on the lining in chalk once the lid is open; and where it is at x, from 0 to 1.
  const line = (p, score) => { const { at } = leaf(1), v = span(score), n = 48; p.path(Array.from({ length: n + 1 }, (_, i) => at(.1 + .8 * i / n, high(v(score[Math.round(i / n * (score.length - 1))])))), 2.8, CREAM); };
  const onScore = (score, x) => leaf(1).at(.1 + .8 * x, high(span(score)(score[Math.round(x * (score.length - 1))])));

  // The record, a: how far it has turned. The light on it stays where it is; what goes round is the label and a few scratches.
  function disc(p, a, hue, x = CX, y = CY - 2, s = 1, flat = 1) {
    const E = (r, c, g) => p.fill(ring(x, y, r * s).map(([X, Y]) => [X, y + (Y - y) * flat]), c, g), arc = (r, b, d, w, c) => p.path(ring(x, y, r * s, b, b + d, 10).map(([X, Y]) => [X, y + (Y - y) * flat]), w, c, p.B); if (s === 1 && flat === 1) p.fill(ring(x, y + 3, R + 3), DEEP); E(R, DISC);
    for (const r of [41.5, 35, 28.5, 22]) arc(r, 0, 2 * Math.PI, 1.1, GROOVE); for (const b of [-.85, 2.29]) for (const r of [44, 38, 32, 25.5]) arc(r, b, .46, 1.9, SHINE);
    for (let i = 0; i < 3; i++) { const b = a + i * 2 * Math.PI / 3; p.path([[27, 0], [43, .12]].map(([r, d]) => [x + r * s * Math.cos(b + d), y + r * s * Math.sin(b + d) * FLAT * flat]), 1.7, SHINE, p.B); }
    E(16, hue); for (let i = 0; i < 3; i++) { const b = a + i * 2 * Math.PI / 3; p.dot(x + 10.4 * s * Math.cos(b), y + 10.4 * s * Math.sin(b) * FLAT * flat, 1.4, CREAM, p.B); } p.dot(x, y - .8, 1.9, CREAM, p.B);
  }

  // The arm, b: which way it points, seen from above, in degrees; 88 is home, beside the record; it plays from 117, the rim,
  // to 137, the last groove. up: how high it is held.
  const PIVOT = [66, -40], REACH = 62;
  function arm(p, b, up = 0) {
    const a = b * Math.PI / 180, [X, Y] = PIVOT, x = CX + X, y = CY + Y * FLAT, q = [x + REACH * Math.cos(a), CY + (Y + REACH * Math.sin(a)) * FLAT - 4 - up], t = [x, y - 12], k = [lerp(t[0], q[0], .8), lerp(t[1], q[1], .8) - 1.5], w = [t[0] + (t[0] - q[0]) * .2, t[1] + (t[1] - q[1]) * .2];
    p.dot(x, y + 1, 7, DEEP); p.bar([x, y + 1], t, 6, GOLD, { seed: 2 }); p.bar(w, k, 3.4, GOLD, { seed: 3 }); p.dot(w[0], w[1], 4.6, GOLD); p.bar(k, q, 6, CREAM, { seed: 4 });
  }

  // A sleeve, z wide, its middle at 0 and its foot at 0: the ground of the tune on its colour. out: its record looks out of it.
  function sleeve(p, z, hue, score, out = 0) {
    if (out > 0) { p.dot(0, -z * .5 - out * z * .42, z * .44, DISC); p.dot(0, -z * .5 - out * z * .42, z * .15, hue); } const h = z / 2; p.fill([[-h, -z], [h, -z + .8], [h - .5, 0], [-h + .4, .4]], hue);
    const v = span(score), n = 26; p.path(Array.from({ length: n + 1 }, (_, i) => [(-.38 + .76 * i / n) * z, -z * (v(score[Math.round(i / n * (score.length - 1))]) * .4 + .3)]), Math.max(2, z * .07), DISC);
  }

  // What is hidden behind it, with the lid at k: over words the grain would let them through.
  const outline = k => { const { at } = leaf(k); return [[[-82, 0], [-80, FRONT - 3], [-69, BACK - 1], [69, BACK - 1], [80, FRONT - 3], [82, 0]], [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], [[82, -27], [98, -27], [98, -11], [82, -11]]]; };

  root.Case = { outline, HUE, FLAT, CX, CY, R, EDGE, FRONT, BACK, TALL, CREAM, GOLD, body, key, lid, line, disc, arm, sleeve, on, onScore };
})(window);
