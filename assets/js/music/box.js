/*!
Required Notice: Copyright 2026 Yanjun Chen (https://yanjunchen.me)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
*/
// The music box: it plays the tunes of songs.js along the crayon line. What is heard are recordings of real instruments, one
// for every few notes, laid end to end on a tape (bank.js says where each of them lies); which note sounds when, how loud and
// for how long is settled here, a moment before it is heard.
(function (root) {
  'use strict';
  const { SONGS, sing, band, swung, chordAt, hash } = root.Songs, BANK = root.MusicBank, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // ---------- The tapes ----------
  // trio: the piano, the double bass and the brushes. guests: a vibraphone and an electric piano, which sit in on a tune or two;
  // until they have come the piano plays for them. Some browsers put a few hundredths of a second in front of what they have
  // unpacked, so each tape has a mark on it, MARK seconds from its beginning.
  const MARK = .05, HERE = document.currentScript?.src || '', KINDS = document.createElement('audio').canPlayType('audio/ogg; codecs=opus') ? ['ogg', 'm4a'] : ['m4a', 'ogg'], raw = {};
  const bring = async (name, kind) => { const r = await fetch(HERE.replace(/js[/]music[/].*$/, 'audio/') + name + '.' + kind + '?' + BANK.v, { priority: 'low' }); if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); };

  // ---------- The band ----------
  // How loud each of them is, and how much of it goes into the room.
  const MIX = { piano: [1, .36], vibes: [.74, .4], wurli: [.72, .32], bass: [.36, .04], tap: [.08, .35], ride: [.04, .35], foot: [.03, .2], stir: [.036, .25] };
  // The room, a small one with a wooden floor: a few early steps of its own on either side, then noise that dies away, duller as it goes.
  const room = (sr, s = .9) => [0, 1].map(c => { const n = s * sr | 0, d = new Float32Array(n); let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = .42 * Math.exp(-t * 5) + .05; y += k * (hash(i, c + 1) * 2 - 1 - y); z += .03 * (y - z); d[i] = (y - z) * Math.exp(-t / .15) * Math.min(1, t / .02) * (1 - t / s); } let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; const m = .55 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= m; for (const [t, v] of [[.0071, .3], [.0113, -.22], [.0167, .2], [.0231, -.15], [.0313, .12], [.0409, .08]]) d[(t + c * .0023) * sr | 0] += v; return d; });

  class Band {
    constructor(ac, out) {
      this.ac = ac; this.on = new Set(); this.tape = {}; this.late = {}; this.row = {}; const g = v => { const n = ac.createGain(); n.gain.value = v; return n; }, f = (type, hz, v = 0, q = .7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; if (v) n.gain.value = v; return n; }, pan = v => { const n = ac.createStereoPanner(); n.pan.value = v; return n; };
      for (const tape of ['trio', 'guests']) for (const [k, p, at, d, c, v] of BANK[tape]) (this.row[k] ||= []).push({ tape, p, at, d, c, v });
      // All of it goes through one gentle hand that holds the loudest moments back a little, whatever ground is drawn.
      const main = this.main = g(1), hold = ac.createDynamicsCompressor(); hold.threshold.value = -22; hold.knee.value = 14; hold.ratio.value = 2.4; hold.attack.value = .012; hold.release.value = .22; main.connect(f('highpass', 32)).connect(hold).connect(out); const hall = ac.createConvolver(), wet = g(1), r = room(ac.sampleRate), b = ac.createBuffer(2, r[0].length, ac.sampleRate); r.forEach((d, i) => b.copyToChannel(d, i)); hall.normalize = false; hall.buffer = b; wet.connect(hall).connect(main);
      // The piano leaves the bass its place below; high notes come a little from the right, low ones from the left, as they do for who plays.
      // All of them are kept dark, as in a small room late in the evening.
      const tone = { piano: [f('peaking', 240, -2), f('highshelf', 1500, -9)], vibes: [f('highshelf', 2400, -6)], wurli: [f('peaking', 240, -2), f('highshelf', 1800, -6)], bass: [f('lowshelf', 80, -3.5)], stir: [f('lowpass', 3200)], tap: [f('lowpass', 4200)], ride: [f('lowpass', 5200)] }, where = { tap: .1, ride: .34, foot: -.24, stir: -.06 };
      this.bus = {}; for (const k in MIX) { const [v, w] = MIX[k], n = this.bus[k] = g(v), last = (tone[k] || []).reduce((a, b) => a.connect(b), n); last.connect(main); last.connect(g(w)).connect(wet); if (where[k]) { const p = this.bus[k] = pan(where[k]); p.connect(n); } }
      this.side = {}; for (const k of ['piano', 'vibes', 'wurli']) this.side[k] = [-.3, -.16, 0, .16, .3].map(x => { const n = pan(x); n.connect(this.bus[k]); return n; });
    }
    // A tape is fetched once and unpacked once. False when there is no getting it.
    async load(name) { if (this.tape[name]) return true; for (const kind of KINDS) try { this.take(name, await this.ac.decodeAudioData(await (raw[name + kind] ||= bring(name, kind)))); raw[name + kind] = null; return true; } catch (e) { raw[name + kind] = null; } return false; }
    take(name, b) { const d = b.getChannelData(0), n = .3 * b.sampleRate | 0; let i = 0; while (i < n && Math.abs(d[i]) < .3) i++; this.late[name] = i < n ? i / b.sampleRate - MARK : 0; this.tape[name] = b; }
    keep(n, end, more = []) { this.on.add(n); n.onended = () => { this.on.delete(n); for (const m of [n, ...more]) m.disconnect(); }; n.stop(end); return n; }
    who(k) { return this.tape[this.row[k][0].tape] ? k : 'piano'; }
    // Note p of an instrument, held for d seconds: the nearest one on the tape, a little faster or slower. Struck harder it is not only louder but brighter.
    note(k, at, p, v, d) {
      k = this.who(k); const { ac } = this, r = this.row[k].reduce((a, b) => Math.abs(b.p - p) < Math.abs(a.p - p) ? b : a), rate = 2 ** ((p - r.p) / 12 - r.c / 1200), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), rest = k === 'bass' ? .05 : k === 'vibes' ? .14 : .085, end = Math.min(at + d + rest * 7, at + r.d / rate); at = Math.max(at, ac.currentTime);
      s.buffer = this.tape[r.tape]; s.playbackRate.value = rate; f.type = 'highshelf'; f.frequency.value = k === 'bass' ? 700 : 1500; f.gain.value = clamp((v - .74) * 18, -8, 5); g.gain.setValueAtTime(r.v * v ** 1.6, at); if (at + d < end) g.gain.setTargetAtTime(0, at + d, rest); s.connect(f).connect(g).connect(this.side[k] ? this.side[k][clamp(Math.round((p - 48) / 10), 0, 4)] : this.bus[k]); s.start(at, r.at + this.late[r.tape], r.d); return this.keep(s, end, [f, g]);
    }
    // The drums. A tap, the cymbal and the foot are struck; a stir is a stroke of the brush round the skin, which swells and dies away.
    drum(k, at, v, w) {
      const { ac } = this, n = Math.round(at * 50), R = this.row[k], r = R[k === 'tap' || k === 'ride' ? Math.min(R.length - 1, hash(n, 3) * R.length | 0) : 0], s = ac.createBufferSource(), g = ac.createGain(); at = Math.max(at, ac.currentTime + .07); s.buffer = this.tape[r.tape]; s.playbackRate.value = .97 + .06 * hash(n, 5); s.connect(g).connect(this.bus[k]);
      if (k !== 'stir') { g.gain.value = r.v * v; s.start(at, r.at + this.late[r.tape], r.d); return this.keep(s, at + r.d, [g]); }
      const from = hash(n, 9) * (r.d - 1.1); g.gain.setValueAtTime(0, at - .06); g.gain.linearRampToValueAtTime(r.v * v, at + .05); g.gain.setTargetAtTime(0, at + .07, w * .2); s.start(at - .06, r.at + this.late[r.tape] + from, 1.1); return this.keep(s, at + Math.min(1, w * 1.2), [g]);
    }
    // How loud a part is played, and within it how a phrase of four bars swells and sinks.
    level(F, t, per) { return (.6 + .56 * F.v) * (1 + .09 * Math.sin(Math.PI * (t % (4 * per)) / (4 * per))) * (.97 + .06 * hash(t * 12, 7)); }
    // One event of songs.js at time `at`; `u` is how long an eighth is. A chord is laid down from below, by a hand that is in no hurry.
    play(e, at, u, F, per) {
      const L = this.level(F, e.t, per); if (e.i === 'hand') e.p.forEach((p, i) => this.note(F.hand || 'piano', at + i * (.006 + .007 * hash(e.t, i)), p, .47 * L * e.v * (i === e.p.length - 1 ? 1.06 : i ? .9 : .96), e.d * u)); else if (e.i === 'bass') this.note('bass', at - .014, e.p[0], (.5 + .32 * L) * e.v, e.d * u); else this.drum(e.i, at, e.v * (.55 + .45 * L), 2 * u);
    }
    // A note of the tune, or a few at once, the highest in front. Hands back what is sounding, so that a note can be taken back while it is still to come.
    lead(n, at, u, F, per) { const top = n.p.length - 1, v = this.level(F, n.t, per) * n.v; return n.p.map((p, i) => this.note(F.who || 'piano', at + (top - i) * .005, p, i === top ? clamp(v * (.7 + (p - 76) * .005 + (n.d >= 3 ? .04 : 0) + (n.t % 2 === 1 && n.d > 1 ? .03 : 0)), .3, 1.02) : v * .5, n.d * u + .02)); }
    // A bell: what the dot on the line does is heard too.
    bell(at, p, v) { return this.note('vibes', at, p, v, .5); }
    set(s, at) { this.main.gain.setTargetAtTime(s.loud || 1, at, .015); }
    // Everything that sounds, and everything still to come, is over at `at`.
    quiet(at) { for (const n of this.on) try { n.stop(at); } catch (e) { /* it has ended by now */ } }
  }

  // Seconds by which a note of the tune comes after its place in the beat. Who sings lags a little on the beat and not at all
  // off it, and that is what makes it swing (Nelias and others 2022); nobody is ever quite exact.
  const lag = (s, n) => { const f = n.t / 2 % 1; return (s.swing > .55 && !n.even ? .028 * Math.max(0, 1 - 2 * f) : .006) + .008 * (hash(n.t * 12, 11) - .5); };
  // How much longer than the others beat q of bar n is: at the end of a song everybody slows down together.
  const ease = (s, turn, n, q) => turn === s.form.length - 1 && n >= s.bars - 2 ? 1 + .034 * ((n - s.bars + 2) * s.beats + q + 1) * 4 / s.beats : 1;
  Object.assign(root, { Band, MusicTime: { lag, ease } }); if (!document.getElementById('music-words')) return; // on a bench, for listening and measuring (07_homepage/05_tools/music_render.py)

  // ---------- On a page ----------
  // The audio keeps the time. What is to be heard is handed over AHEAD seconds early, so that a busy page is never heard;
  // a note of the tune that is still to come is taken back and sung anew when the reader changes the ground under it.
  (raw['trio' + KINDS[0]] = bring('trio', KINDS[0])).catch(() => {}); // on its way before the first touch: this file is only here when there will be music
  const KEY = 'music-box', ASKED = 'music-asked', AHEAD = 1.7, LAPS = SONGS.length, HOP = 420, words = JSON.parse(document.getElementById('music-words').textContent), still = matchMedia('(prefers-reduced-motion: reduce)');
  const kept = (where, k) => { try { return root[where].getItem(k); } catch (e) { return null; } }, keep = (where, k, v) => { try { if (v == null) root[where].removeItem(k); else root[where].setItem(k, v); } catch (e) { /* a private window keeps nothing */ } };
  const stage = () => document.querySelector('[data-shared]')?.line, base = [], first = k => base[k] ||= root.LINE.shape(k), later = (f, at) => setTimeout(f, Math.max(0, at - ac.currentTime) * 1000);
  let ac = null, B = null, out = null, on = false, cur = null, coming = [], timer = 0, left = 0, own = null, walker = null, heard = 0, hushed = false, round = 0, lost = false;

  // The page's clock and the audio's: when a sound of the one is heard on the other.
  const pair = () => { const t = ac.getOutputTimestamp?.(); return t && t.contextTime > 0 ? [t.contextTime, t.performanceTime] : [ac.currentTime - (ac.outputLatency || 0), performance.now()]; };
  const seen = at => { const [c, p] = pair(); return p + (at - c) * 1000; }, sounds = t => { const [c, p] = pair(); return c + (t - p) / 1000; };

  // The ground that is sung: the one on this page, or the one the reader drew on the home page, or the song's own.
  const ground = () => { const l = stage(); return l && (l.own || l.kind === cur.k) ? l.w.y : own || first(cur.k); };
  const tune = (s, turn) => sing(s, turn, ground(), first(cur.k));
  const voice = c => { c.on = B.lead(c.n, c.at, c.u, c.s.form[c.turn], c.s.per); return c; };

  // What is being heard at this very moment, for whoever dances to it (theatre.js): how many beats into the tune, how many
  // voices sing, where on the score the tune is and how high it is in the hop to its next note.
  let beats = []; const hear = () => {
    if (!on || hushed || !beats.length) return null; const t = sounds(performance.now()); let i = beats.length - 1; while (i >= 0 && beats[i].at > t) i--; if (i < 0) return null; if (i > 8) { beats = beats.slice(i - 4); i = 4; } const b = beats[i], f = (t - b.at) / b.w; if (f > 1.05) return null;
    let j = coming.length - 1; while (j >= 0 && coming[j].at > t) j--; const a = coming[j], z = coming[j + 1], X = c => c.n.x / 10; let x = a ? X(a) : null, leap = 0; if (a && z) { const d = Math.min(HOP / 1000, z.at - a.at), v = (t - z.at + d) / d; if (v > 0) { x += (X(z) - x) * v; leap = 4 * v * (1 - v); } }
    const s = SONGS[b.k], beat = (b.turn * s.bars + b.n) * s.beats + b.q + f; return { k: b.k, beat, per: s.beats, bar: beat / s.beats, done: beat / (s.form.length * s.bars * s.beats), voices: b.voices, stuck: b.stuck, x, leap, note: a && a.at };
  };

  const begin = (k, at, turn = 0, n = 0, q = 0) => {
    const s = SONGS[k]; cur = { k, s, turn, n, q, at, u: 30 / s.bpm, stuck: 0 }; B.set(s, at); later(() => { if (on && cur?.k === k) show(); }, at);
  };
  // One beat of everybody.
  function beat() {
    const { s, turn, n, q } = cur, F = s.form[turn], from = (n * s.beats + q) * 2, u = cur.u * ease(s, turn, n, q), w = 2 * u, here = e => e.t >= from && e.t < from + 2; if (s.beats === 4 || !q) nod(cur.at); beats.push({ at: cur.at, w, k: cur.k, turn, n, q, voices: F.l, stuck: cur.stuck });
    if (!q || !cur.band) { cur.band = band(s, turn, n); keep('sessionStorage', KEY, JSON.stringify({ k: cur.k, turn, n, at: Date.now() + (cur.at - q * w - ac.currentTime) * 1000, left, own: own && [...own].map(v => +v.toFixed(2)) })); }
    for (const e of cur.band) if (here(e)) B.play(e, cur.at + (swung(s, e) - from) * u, u, F, s.per);
    tune(s, turn).forEach((m, i) => { if (here(m)) coming.push(voice({ i, n: m, at: cur.at + (swung(s, m) - from) * u + lag(s, m), u, s, turn, how: F.l, h: F.h })); });
    cur.at += w; if (++cur.q < s.beats) return; cur.q = 0; cur.n++;
    // A dot that has gone astray takes the tune with it: the two bars around the coin come round again and again, until
    // somebody takes the coin away.
    const l = stage(); if (l?.bent && cur.stuck < 12) { const x = l.w.coin / 10, b = clamp(Math.round((F.h === 'B' ? 1 - x : x) * s.bars) - 1, 0, s.bars - 2); if (cur.n === b + 2) { cur.n = b; cur.stuck++; } } else if (!l?.bent) cur.stuck = 0;
    if (cur.n < s.bars) return; cur.n = 0; if (++cur.turn < s.form.length) return;
    const end = cur.at, k = (cur.k + 1) % SONGS.length; if (--left > 0) { later(() => { if (on && cur?.k === k) root.Theatre?.needle(root.Theatre.swap(k)); }, end + .9); begin(k, end + 2.05); } else { cur = null; later(() => { if (on && !cur) Box.stop('done'); }, end + 2); } // the spring has run down
  }

  // A coin rings when the dot on the line touches it, and at the flag there is a run up to it.
  function ring2(what, at) { const c = chordAt(cur.s.form[cur.turn].C, (cur.n * cur.s.beats + cur.q) * 2), P = []; for (let p = 77; p < 92; p++) if (c.core.includes(p % 12)) P.push(p); if (what === 'coin') [P[1], P[2]].forEach((p, i) => B.bell(at + i * .075, p, .5)); else P.slice(0, 4).forEach((p, i) => B.bell(at + i * .07, p, .44 + i * .04)); }

  const tick = () => {
    if (!on || hushed || ac.state !== 'running') return; while (cur && cur.at < ac.currentTime + AHEAD) beat(); while (coming.length > 1 && coming[1].at < ac.currentTime - .5) coming.shift(); const l = stage(); if (!l || !cur) return;
    if (!l.own && l.kind !== cur.k && cur.at - ac.currentTime < AHEAD + .5) l.ground(cur.k); own = l.own ? l.w.y : null; if (!l.moved) { l.moved = moved; l.fresh = () => walker?.draw(); }
    const now = performance.now(), to = now + 260; for (const [t, what] of l.soon(Math.max(heard, now), to)) ring2(what, sounds(t)); heard = to; if (!still.matches && (walker || l.seen)) (walker ||= new Walker(l)).step(); // before it is seen the line has no measure to walk by
  };
  // The ground has moved: what has not been heard yet is sung as the ground is now.
  let last = 0; const moved = drawing => {
    walker?.step(true); const t = performance.now(); if (!drawing && t - last < 1200 || t - last < 110 || !cur) return; last = t; const T = {}; for (const c of coming) if (c.on && c.at > ac.currentTime + .05 && c.s === cur.s) { const n = (T[c.turn] ||= tune(c.s, c.turn))[c.i]; if (n.p.join() !== c.n.p.join()) { for (const s of c.on) try { s.stop(); } catch (e) { /* over already */ } c.n = n; voice(c); } }
  };

  // ---------- The note that sings: it walks along the line, a hop to a note, with a smaller one behind it while two voices sing ----------
  // Its poses: how wide, how high, how far it leans, whether its eyes are shut. It lands heavily and takes off leaning the way it goes.
  const POSES = [[1, 1, 0], [1.17, .74, 0], [.93, 1.13, .2], [1, 1, 0, true], [.93, 1.13, -.2], [1.06, .9, 0], [.95, 1.08, 0]];
  const note = (p, h, [wide, high, tilt, shut]) => {
    const k = h / 33, Y = y => -y * k, C = p.C; p.turn(0, 0, tilt, () => {
      for (const g of [p.A, p.B]) g.scale(wide, high); p.bar([6.4 * k, Y(9)], [7.4 * k, Y(31)], 3.6 * k, C.body, { seed: 3 }); p.fill([[6 * k, Y(33)], [13 * k, Y(27)], [16.5 * k, Y(19)], [14.5 * k, Y(13)], [13 * k, Y(20)], [6.5 * k, Y(24)]], C.body); p.dot(0, Y(8.6), 9.4 * k, C.body);
      for (const x of [-3.2, 3.6]) if (shut) p.bar([(x - 2) * k, Y(9.6)], [(x + 2) * k, Y(9.6)], 1.8 * k, C.eye, { seed: 2, on: p.B }); else p.dot(x * k, Y(9.6), 2.3 * k, C.eye, p.B);
    });
  };
  class Walker {
    constructor(l) { this.l = l; this.p = new l.Puppet(l.air); this.two = new l.Puppet(l.air); this.until = 0; this.at = null; this.draw(); }
    draw() { const h = this.l.small ? 34 : 43; this.h = h; for (const [P, z] of [[this.p, h], [this.two, h * .7]]) P.draw(this.l.L, z * 1.5, z * 1.42, z * .62, z * 1.28, POSES.length, (p, r) => note(p, z, POSES[r]), true); this.until = 0; }
    hide() { for (const P of [this.p, this.two]) { P.box.hidden = true; P.tremble.pause(); } this.until = 0; }
    // Worked out for the next second and a half and handed to the browser; again when that runs short, or the ground has moved.
    step(force) {
      const { l } = this, now = l.now(); if (!l.seen || !on || hushed) { if (!this.p.box.hidden) this.hide(); return; } if (!force && this.until - now > 700) return;
      const L = coming.map(c => [c.n.x, seen(c.at), c]), end = now + 1500, unit = l.X(1) - l.X(0); if (!L.length) return;
      // Where it is at t and in which pose, dx to the side of the tune.
      const spot = (t, dx = 0) => {
        let i = L.findIndex(q => q[1] > t); if (i < 0) i = L.length; const a = L[i - 1] || this.at || [L[0][0], -1e9], b = L[i], since = t - a[1], d = b ? Math.min(HOP, b[1] - a[1]) : 1, f = b ? (t - b[1] + d) / d : 0, A = clamp(a[0] + dx, 0, 10); if (!dx && t <= now + l.FRAME) this.at = a;
        if (f <= 0) return [l.X(A), l.Y(A) - 2, since < 70 ? 1 : since < 150 || b && f > -60 / d ? 5 : t % 3100 < 110 ? 3 : 0]; const Z = clamp(b[0] + dx, 0, 10), way = b[0] - a[0], up = 4 * f * (1 - f) * Math.min(30, 9 + d * .035 + Math.abs(way) * 9);
        return [l.X(A + (Z - A) * f), (1 - f) * l.Y(A) + f * l.Y(Z) - up - 2, since < 55 ? 1 : f > .6 || Math.abs(way) < .05 ? 6 : way > 0 ? 2 : 4];
      };
      const go = (P, late, dx) => { const way = [], rows = []; for (let t = now; t <= end; t += l.FRAME) { const s = spot(t - late, dx); way.push([s[0], s[1]]); rows.push(s[2]); } if (P.box.hidden) { P.box.hidden = false; P.tremble.play(); P.box.animate({ opacity: [0, 1] }, 260); } P.go(way, rows, now); };
      go(this.p, 0, 0); const c = L.find(q => q[1] > now)?.[2]; if (c?.how > 1) go(this.two, 140, (c.h === 'B' ? 1 : -1) * this.h * .72 / unit); else if (!this.two.box.hidden) { this.two.box.hidden = true; this.two.tremble.pause(); } this.until = end;
    }
  }

  // ---------- The buttons, and the mark in the bar, which puts its headphones on ----------
  const each = (s, f) => document.querySelectorAll(s).forEach(f), mark = document.querySelector('.mark'); let lean = -5;
  // It nods on the beat, once a bar in a waltz: a quick lean, and then it rests; so do those who stand on the line. An animation without an end would have the
  // whole page put together anew at every frame, 19 % of a processor where nothing else moves (measured 2026-12-31).
  const nod = at => { if (mark && !still.matches && !document.hidden) setTimeout(() => { if (!on || hushed) return; mark.style.rotate = (lean = -lean) + 'deg'; stage()?.nod(); }, seen(at) - performance.now()); };
  // The name of the tune leads to the essay it belongs to, if there is one and this is not it.
  const name = (b, s) => { const t = words.songs[s.id], l = document.documentElement.lang.slice(0, 2); if (!s.essay || location.pathname.includes(s.essay)) { b.textContent = t; return; } const a = document.createElement('a'); a.href = (l === 'en' ? '' : '/' + l) + '/blog/' + s.essay + '/'; a.textContent = t; b.replaceChildren(a); };
  const show = (k = cur?.k) => {
    document.documentElement.toggleAttribute('data-music-on', on); each('button[data-music]', b => { b.setAttribute('aria-pressed', on); if ('says' in b.dataset) b.textContent = on ? words.stop : words.play; });
    if (on && k != null) each('[data-music-name]', b => name(b, SONGS[k])); if (!on) mark?.style.removeProperty('rotate');
  };
  const open = () => { if (B) return; if (asked && navigator.audioSession) navigator.audioSession.type = 'playback'; ac = root.musicContext ||= new AudioContext({ latencyHint: 'playback' }); out = ac.createGain(); out.connect(ac.destination); B = new Band(ac, out); };
  const unpack = () => { lost = false; B.load('trio').then(ok => { lost = !ok; if (ok) B.load('guests'); }); };

  // ---------- Who is played to ----------
  // Whoever asks for music has it as loud as it is meant to be, and it goes on behind another tab. To everybody else it plays
  // by itself, from the first moment the browser lets the page be heard (site.js): lower, coming in slowly, and only while the
  // page is looked at. Once somebody has stopped it, it waits to be asked.
  let asked = kept('sessionStorage', ASKED) === '1'; const level = () => asked ? 1 : .66;
  const ask = () => { keep('localStorage', 'music'); if (navigator.audioSession) navigator.audioSession.type = 'playback'; if (asked) return; asked = true; keep('sessionStorage', ASKED, '1'); if (on && !hushed) out.gain.setTargetAtTime(1, ac.currentTime, .3); };
  // A film that speaks goes first: the music waits until it is done. But whoever asks for music while one runs wants the
  // music, and the film stops where it is; so does the crayon film that talks (not-born-yet.js), at the button it has for that.
  const films = () => [...document.querySelectorAll('video, audio')].filter(v => !v.paused && !v.ended && !v.muted && v.volume > 0), waits = () => films().length > 0 || document.hidden && !asked;
  const instead = () => { for (const v of films()) v.pause(); document.querySelector('.nby-stop:not([hidden])')?.click(); };
  // One page at a time. Whoever leaves a page hangs up: a word that reaches a page the browser keeps for the way back has it thrown away.
  let channel = null; const dial = () => { if (!root.BroadcastChannel) return; channel = new BroadcastChannel(KEY); channel.onmessage = () => { if (on) Box.stop('elsewhere'); }; }; dial();
  // The tune of the ground in sight, or of the essay one is reading; late at night, away from the line, the quiet one.
  const here = () => { const l = stage(), e = SONGS.findIndex(s => s.essay && location.pathname.includes(s.essay)); return l && !l.own ? l.kind : e >= 0 ? e : new Date().getHours() < 5 && !l ? 3 : cur?.k ?? 0; };

  // Where the tune of the page before has got to, had it never stopped: its next beat, and how many seconds until that comes.
  // After a longer silence it takes up the next bar at once.
  const onward = m => {
    const s = SONGS[m.k], w = 60 / s.bpm, per = s.beats, gone = (Date.now() - m.at) / 1000, j = gone < 30 ? Math.ceil((gone + .12) / w) : per, wait = gone < 30 ? j * w - gone : .15; let { turn } = m, n = m.n + Math.floor(j / per);
    while (n >= s.bars) { n -= s.bars; turn++; } while (n < 0) { n += s.bars; turn--; } return turn < 0 ? { turn: 0, n: 0, q: 0, wait: -gone } : { turn, n, q: (j % per + per) % per, wait };
  };

  // The case opens at once, for whoever has touched the page wants to see that something happens. The needle comes down when the
  // tape is there and the clock of the audio goes, which on some machines takes two seconds (measured 2026-12-31: the loudspeaker
  // has to be woken), and no note comes before it is down. m: what was playing on the page before; then there is no needle to wait for.
  const start = (k, m) => {
    on = true; hushed = false; cur = null; beats = []; coming = []; clearInterval(timer); const mine = ++round, t0 = performance.now(), c0 = ac.currentTime, ready = root.Theatre?.raise(k, !!m) ?? 0; let tries = 0; unpack(); show(k); channel?.postMessage('on');
    const go = () => {
      if (!on || mine !== round) return; const t = ac.currentTime, woken = t > c0; if (hushed || !woken || !B.tape.trio) { if (!hushed && ++tries > (woken ? 2400 : 320) || lost) Box.stop('elsewhere'); else setTimeout(go, 25); return; }
      let { turn, n, q, wait } = m ? onward(m) : { turn: 0, n: 0, q: 0, wait: root.Theatre?.needle(ready - (performance.now() - t0) / 1000) ?? .15 }; const s = SONGS[k]; if (turn >= s.form.length) { turn = s.form.length - 1; n = s.bars - 1; }
      const from = t + Math.max(wait, .05); out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(0, t); out.gain.setTargetAtTime(level(), Math.max(t + .02, from - .1), m ? .2 : asked ? .06 : .5); begin(k, from, turn, n, q); timer = setInterval(tick, 100); show(); tick(); if (waits()) hush(true);
    }; go();
  };
  // Another tune: this one dies away first.
  const change = k => { const t = ac.currentTime, down = root.Theatre?.needle(root.Theatre.swap(k)) ?? .45; left = LAPS; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, .07); B.quiet(t + .32); out.gain.setValueAtTime(level(), t + Math.max(.36, down - .1)); beats = []; coming = []; begin(k, t + down); show(); };
  const hush = yes => {
    if (!on || yes === hushed) return; const t = ac.currentTime; if (yes) { hushed = true; root.Theatre?.rest(true); out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, .08); setTimeout(() => { if (hushed || !on) ac.suspend(); }, 350); walker?.hide(); return; }
    ac.resume().then(() => { if (!on || !hushed) return; if (waits()) { ac.suspend(); return; } hushed = false; root.Theatre?.rest(false); out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(level(), ac.currentTime, .2); tick(); });
  };
  // Where the page before left off, if there was music there within the last quarter of an hour.
  const before = () => { let m = null; try { m = JSON.parse(kept('sessionStorage', KEY)); } catch (e) { /* not ours */ } return m && SONGS[m.k] && Date.now() - m.at < 9e5 ? m : null; };

  const Box = root.MusicBox = {
    get on() { return on; }, get waits() { return hushed; }, get score() { return cur && ground(); }, heard: hear,
    toggle() { if (on) Box.stop(); else { root.LineKit?.tell('music'); Box.play(); } },
    // Asked for, tune k: another one than what is on is another record.
    play(k = here()) { instead(); ask(); open(); ac.resume(); if (!on || !cur) { left = LAPS; start(k); } else if (k !== cur.k) change(k); },
    // By itself. It goes on from the page before as if it had never stopped, or else it begins. False when this is not the
    // moment: somebody in a film is speaking.
    auto() {
      if (on) return true; const m = before(); if (!m && kept('localStorage', 'music') === 'off') return true; if (!root.LINE || waits()) return false; open(); ac.resume(); if (!m) { left = LAPS; start(here()); root.LineKit?.tell('music-auto'); return true; }
      left = m.left; own = m.own && Float32Array.from(m.own); if (!m.turn && !m.n && Date.now() - m.at < 500) start(m.k); // the needle had hardly come down
      else if (onward(m).turn >= SONGS[m.k].form.length) start((m.k + 1) % SONGS.length); else start(m.k, m); return true;
    },
    // why: 'elsewhere', another page sings now; 'done', the spring has run down; else the reader has had enough of it. Then the
    // record runs down, and the tune with it.
    stop(why) {
      if (!on) return; on = false; clearInterval(timer); const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, why ? .09 : .2); if (!why) for (const s of B.on) s.playbackRate.setTargetAtTime(s.playbackRate.value * .45, t, .24);
      B.quiet(t + .8); setTimeout(() => { if (!on) ac.suspend(); }, 900); walker?.hide(); root.Theatre?.lower(why === 'elsewhere' ? 0 : 2600); if (why !== 'elsewhere') keep('sessionStorage', KEY); if (!why) { keep('localStorage', 'music', 'off'); root.LineKit?.tell('music-off'); } show();
    },
  };
  document.querySelector('[data-shared]')?.addEventListener('ground', () => { if (on && cur && stage().kind !== cur.k) change(stage().kind); }); // the reader asked for another ground: its tune comes with it
  for (const e of ['play', 'pause', 'ended', 'volumechange']) document.addEventListener(e, v => { if (v.target.matches?.('video, audio')) hush(waits()); }, true);
  document.addEventListener('visibilitychange', () => hush(waits()));
  document.addEventListener('click', e => { if (on && e.target.closest?.('.nby')) Box.stop('elsewhere'); }, true); // the crayon film that talks (not-born-yet.js) has been woken: it has a voice and a sound of its own
  // A page the browser has kept and brings back goes on where the reader has got to since, and is quiet if they have stopped it.
  addEventListener('pagehide', () => { channel?.close(); channel = null; if (on) { on = false; clearInterval(timer); ac.suspend(); } }); addEventListener('pageshow', e => { if (!e.persisted) return; dial(); B?.quiet(ac.currentTime); if (before() && (B || !document.querySelector('[data-quiet]'))) Box.auto(); else if (B) { root.Theatre?.lower(0); show(); } });
})(window);
