/*!
Required Notice: Copyright 2026 Yanjun Chen (https://yanjunchen.me)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
*/
// The music box: it plays the tunes of songs.js along the crayon line. There is no recording to download: every sound is
// worked out here, in the reader's browser.
(function (root) {
  'use strict';
  const away = !root.document; if (away) importScripts(location.hash.slice(1)); // this same file, at work in a worker: see Band.fetch
  const { SONGS, FORM, sing, band, under, chordAt, hash } = root.Songs, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // ---------- The instruments ----------
  // A sound is a sum of tones that ring and die away, each at its own pace, the high ones first: what makes a plucked or
  // struck thing sound real is less which tones there are than how soon the high ones are gone.
  const ring = (b, sr, f, a, tau, from = 0) => { if (f > sr * .42) return; const w = 2 * Math.PI * f / sr, r = Math.exp(-1 / (tau * sr)), c = 2 * r * Math.cos(w), d = -r * r; let y0 = 0, y1 = a * r * Math.sin(w); for (let i = from + 1; i < b.length; i++) { b[i] += y1; const y2 = c * y1 + d * y0; y0 = y1; y1 = y2; } };
  const ease = (b, sr, up, down = .03) => { const n = up * sr | 0, m = down * sr | 0; for (let i = 0; i < n; i++) b[i] *= .5 - .5 * Math.cos(Math.PI * i / n); for (let i = 0; i < m; i++) b[b.length - 1 - i] *= i / m; return b; };
  const hz = p => 440 * 2 ** ((p - 69) / 12);
  const MAKE = {
    // A steel tooth held at one end: its tones are 1 : 6.27 : 17.55. Two of the first, a hair apart, so that it breathes; the
    // wooden box under it. Kept dark: next to nothing above two thousand hertz.
    box: { from: 57, to: 93, step: 3, long: 2.6, make(b, sr, f) { const k = (523 / f) ** .5; ring(b, sr, f * .9996, .62, .42 * k); ring(b, sr, f * 1.0005, .38, .95 * k); ring(b, sr, 2 * f, .07, .16 * k); ring(b, sr, 3 * f, .022, .09 * k); ring(b, sr, 6.27 * f, .05, .045 * k); ring(b, sr, 17.55 * f, .006, .012); ring(b, sr, 212, .05, .022); ring(b, sr, 437, .035, .016); ease(b, sr, .0022); } },
    // An electric piano: a fork that sings a round tone, with a short bell on top when it is struck.
    keys: { long: 3, make(b, sr, f) { const k = (262 / f) ** .5; ring(b, sr, f * .9997, .6, 1.25 * k); ring(b, sr, f * 1.0004, .4, .6 * k); ring(b, sr, 2 * f, .27, .42 * k); ring(b, sr, 3 * f, .085, .24 * k); ring(b, sr, 4 * f, .03, .15 * k); ring(b, sr, 7.1 * f, .022, .045); ring(b, sr, 96, .05, .02); ease(b, sr, .004); } },
    bass: { from: 32, to: 60, step: 4, long: 1.7, make(b, sr, f) { ring(b, sr, f, .72, .75); ring(b, sr, f * 1.012, .13, .05); ring(b, sr, 2 * f, .6, .42); ring(b, sr, 3 * f, .28, .22); ring(b, sr, 4 * f, .11, .11); ring(b, sr, 5 * f, .035, .06); ease(b, sr, .006); } },
    pluck: { from: 60, to: 92, step: 4, long: .9, make(b, sr, f) { const k = (523 / f) ** .4; ring(b, sr, f, .7, .16 * k); ring(b, sr, 3 * f, .06, .05 * k); ring(b, sr, 2 * f, .1, .07 * k); ease(b, sr, .004); } },
    kick: { long: .42, make(b, sr) { let u = 0; for (let i = 0; i < b.length; i++) { const t = i / sr; u += 2 * Math.PI * (47 + 62 * Math.exp(-t / .024)) / sr; b[i] = Math.sin(u) * Math.exp(-t / .105); } ease(b, sr, .003, .08); } },
    // The stick laid across the rim of the drum: wood, no hiss.
    rim: { long: .16, make(b, sr) { ring(b, sr, 392, .5, .02); ring(b, sr, 815, .4, .013); ring(b, sr, 1490, .16, .007); ease(b, sr, .0012); } },
    // Something like a shaker, far back: a breath of noise with neither bottom nor top.
    soft: { long: .11, make(b, sr) { let l = 0, h = 0; const c = 1 - Math.exp(-2 * Math.PI * 5200 / sr), e = 1 - Math.exp(-2 * Math.PI * 2600 / sr); for (let i = 0; i < b.length; i++) { const t = i / sr, x = hash(i, 7) * 2 - 1; l += c * (x - l); h += e * (l - h); b[i] = (l - h) * (1 - Math.exp(-t / .006)) * Math.exp(-t / .022); } ease(b, sr, .002, .02); } },
  };
  // One recording for every few notes; what lies between is played a little faster or slower. A chord is one recording too, its
  // four notes laid down one after another by a hand that is in no hurry.
  const cut = (k, p) => { const M = MAKE[k]; return k + (M.step ? clamp(M.from + Math.round((p - M.from) / M.step) * M.step, M.from, M.to) : 0); };
  const record = (id, sr) => {
    if (id === 'room') return room(1.1, sr); const [, k, q] = /^([a-z]+)(.*)$/.exec(id), M = MAKE[k === 'chord' ? 'keys' : k], d = new Float32Array(M.long * sr | 0); if (k !== 'chord') { M.make(d, sr, hz(+q)); return [d]; }
    q.split(',').forEach((p, i) => { const one = new Float32Array(d.length), from = i * .009 * sr | 0; M.make(one, sr, hz(+p)); for (let j = from; j < d.length; j++) d[j] += one[j - from] * (.88 + .04 * i); }); return [d];
  };
  // The room: noise that dies away, duller as it goes, with a few early steps of its own on either side.
  const room = (s, sr) => [0, 1].map(c => { const n = s * sr | 0, d = new Float32Array(n); let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = .5 * Math.exp(-t * 2.6) + .05; y += k * (hash(i, c + 1) * 2 - 1 - y); z += .02 * (y - z); d[i] = (y - z) * Math.exp(-t / .3) * Math.min(1, t / .012) * (1 - t / s); } let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; const m = .62 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= m; for (const t of [.011, .019, .027, .041]) d[(t + c * .0031) * sr | 0] += .09; return d; });

  // In the worker: what tune k needs, in the order it needs it from bar `from` on, and after each bar how many are ready. Then it is gone.
  if (away) {
    onmessage = ({ data: { k, from, sr, have } }) => {
      const s = SONGS[k], made = new Set(have), give = id => { if (made.has(id)) return; made.add(id); const a = record(id, sr); postMessage({ id, a }, a.map(v => v.buffer)); }; give('room'); for (const p of [72, 75, 78, 81, 69, 84, 66, 87, 63, 90, 60, 93, 57]) give('box' + p);
      const all = FORM.length * s.bars; for (let j = 0; j < all; j++) { const i = (from + j) % all, turn = i / s.bars | 0; for (const e of band(s, FORM[turn], i % s.bars, turn)) if (e.i !== 'pad') give(e.i === 'keys' ? 'chord' + e.p : cut(e.i, e.p)); postMessage({ done: j + 1 }); } close();
    }; return;
  }
  const SRC = root.Worker && document.currentScript?.src, SCORE = document.querySelector('script[src*="/music/songs.js"]')?.src;

  // How loud each of them is, and how much of it goes into the room and into the echo.
  const MIX = { box: [.42, .3, .2], hum: [.13, .34, .12], keys: [.17, .2, 0], bass: [.34, .02, 0], pluck: [.13, .3, .34], pad: [.052, .3, 0], kick: [.3, .02, 0], rim: [.17, .16, 0], soft: [.05, .1, 0] };

  class Band {
    constructor(ac, out) {
      this.ac = ac; this.on = new Set(); this.bank = {}; this.far = {}; this.helper = null; const g = v => { const n = ac.createGain(); n.gain.value = v; return n; }, f = (type, hz, v = 0) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = .6; if (v) n.gain.value = v; return n; };
      const main = this.main = g(.6), tilt = this.tilt = f('highshelf', 2600, -4); main.connect(f('highpass', 34)).connect(tilt).connect(out);
      const hall = this.hall = ac.createConvolver(), wet = g(1); hall.normalize = false; if (!SRC) hall.buffer = this.get('room'); wet.connect(hall).connect(main);
      const echo = g(1), a = ac.createDelay(1.5), b = ac.createDelay(1.5), dull = f('lowpass', 1900), again = g(.34), L = ac.createStereoPanner(), R = ac.createStereoPanner(); L.pan.value = -.55; R.pan.value = .55; this.delays = [a, b]; echo.connect(dull).connect(a); a.connect(L).connect(main); a.connect(b); b.connect(R).connect(main); b.connect(again).connect(a);
      this.bus = {}; for (const k in MIX) { const [v, w, e] = MIX[k], n = this.bus[k] = g(v); n.connect(main); if (w) n.connect(g(w)).connect(wet); if (e) n.connect(g(e)).connect(echo); }
      this.side = [-.32, 0, .32].map(x => { const n = ac.createStereoPanner(); n.pan.value = x; n.connect(this.bus.box); return n; });
      // The electric piano sways a little from side to side; the strings are kept under a lid.
      const sway = ac.createStereoPanner(), turn = ac.createOscillator(), far = g(.16); turn.frequency.value = 1.05; turn.connect(far).connect(sway.pan); turn.start(); this.keys = sway; sway.connect(this.bus.keys);
      this.lid = f('lowpass', 820); this.lid.connect(this.bus.pad);
      this.wave = { hum: ac.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, .14, .07, .015, .008])), pad: ac.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .5, .3, .18, .1, .06, .04, .02])) };
    }
    // Recordings are made by this same file in a worker, so that the page stays free for the reader; what has not come by the
    // time it is due is made here. (All of it was made here at first: on a phone the page stood still for a third of a second.)
    get(id) { return this.bank[id] ||= this.hold(record(id, this.ac.sampleRate)); }
    hold(a) { const b = this.ac.createBuffer(a.length, a[0].length, this.ac.sampleRate); a.forEach((d, i) => b.copyToChannel(d, i)); return b; }
    fetch(k, from = 0) {
      if (this.sought === k) return; this.sought = k; this.helper?.terminate(); this.helper = null; if (SRC) try { this.helper = new Worker(SRC + '#' + SCORE); } catch (e) { /* made here, then */ } const w = this.helper, alone = () => { this.helper = null; this.hall.buffer ||= this.get('room'); }; if (!w) { alone(); return; }
      w.onerror = alone; w.onmessage = ({ data: { id, a, done } }) => { if (id) this.bank[id] ||= this.hold(a); else this.far[k] = [from, done]; if (id === 'room') this.hall.buffer ||= this.bank.room; }; w.postMessage({ k, from, sr: this.ac.sampleRate, have: Object.keys(this.bank) });
    }
    ready(k, bar) { const [from, done] = this.far[k] || [0, 0], all = FORM.length * SONGS[k].bars; return !this.helper || (bar - from + all) % all < done; } // whether bar `bar` of tune k can be played without making anything here
    tone(k, p) { const id = cut(k, p); return [this.get(id), MAKE[k].step ? 2 ** ((p - id.slice(k.length)) / 12) : 1]; }
    chord(voice) { return this.get('chord' + voice); }
    keep(n, end, more = []) { this.on.add(n); n.onended = () => { this.on.delete(n); for (const m of [n, ...more]) m.disconnect(); }; n.stop(end); return n; }
    // Plays a recording into bus `to`; d: how long the key is held, 0 for what rings out by itself.
    sound(buffer, rate, at, v, d, to) { const { ac } = this, s = ac.createBufferSource(), g = ac.createGain(), end = at + buffer.duration / rate; s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = v; if (d) g.gain.setTargetAtTime(0, at + d, .09); s.connect(g).connect(to); s.start(at); return this.keep(s, d ? Math.min(end, at + d + .7) : end, [g]); }
    hit(k, at, p, v, to = this.bus[k]) { const [b, rate] = this.tone(k, p); return this.sound(b, rate, at, v, 0, to); }
    // Somebody humming along: a held tone that begins to waver after a while, and slides up or down to it from the last one.
    hum(at, p, v, d, slide) {
      const { ac } = this, o = ac.createOscillator(), g = ac.createGain(), w = ac.createOscillator(), a = ac.createGain(); o.setPeriodicWave(this.wave.hum); o.frequency.value = hz(p); if (slide) { o.detune.setValueAtTime(clamp(slide, -3, 3) * 100, at); o.detune.setTargetAtTime(0, at + .01, .035); }
      w.frequency.value = 5.1; a.gain.setValueAtTime(0, at); a.gain.setTargetAtTime(11, at + .28, .2); w.connect(a).connect(o.detune); g.gain.setValueAtTime(0, at); g.gain.setTargetAtTime(v, at, .035); g.gain.setTargetAtTime(v * .8, at + .15, .4); g.gain.setTargetAtTime(0, at + d, .07); o.connect(g).connect(this.bus.hum); o.start(at); w.start(at); return [this.keep(o, at + d + .5, [g]), this.keep(w, at + d + .5, [a])];
    }
    pad(at, voice, v, d) { const { ac } = this, g = ac.createGain(); g.gain.setValueAtTime(0, at); g.gain.setTargetAtTime(v, at, .3); g.gain.setTargetAtTime(0, at + d, .35); g.connect(this.lid); voice.forEach((p, i) => { const o = ac.createOscillator(); o.setPeriodicWave(this.wave.pad); o.frequency.value = hz(p); o.detune.value = i % 2 ? 6 : -5; o.connect(g); o.start(at); this.keep(o, at + d + 1.6, i ? [] : [g]); }); }
    // One event of songs.js at time `at`; `u` is how long a sixteenth is.
    play(e, at, u) { if (e.i === 'pad') this.pad(at, e.p, e.v, e.d * u); else if (e.i === 'keys') this.sound(this.chord(e.p), 1, at, e.v, e.d * u, this.keys); else if (e.i === 'bass') this.sound(...this.tone('bass', e.p), at, e.v, e.d * u, this.bus.bass); else this.hit(e.i, at, e.p, e.v); }
    // A note of the tune. It comes from where the note is on the line: from the left, the middle or the right. Hands back
    // what is sounding, so that a note can be taken back while it is still to come.
    lead(n, at, u, how, low, prev) {
      const side = Math.round(clamp((n.x - 5) / 3.4, -1, 1)), v = clamp(.6 + (n.p - 76) * .012 + (n.t % 4 === 0 ? .07 : 0) + .05 * (n.d > 3), .38, .85), on = [this.hit('box', at, n.p, v, this.side[side + 1])];
      if (how === 2) on.push(...this.hum(at, n.p - 12, v, Math.max(.12, n.d * u * .92), prev && prev.t + prev.d === n.t ? prev.p - n.p : 0)); if (how === 3) on.push(this.hit('box', at + .012, low, v * .55, this.side[1 - side])); return on;
    }
    // A song and its own echo, from `at` on; `u` is how long a sixteenth is.
    set(s, u, at) { for (const d of this.delays) d.delayTime.setValueAtTime(3 * u, at); this.main.gain.setTargetAtTime(.6 * (s.loud || 1), at, .015); }
    // Everything that sounds, and everything still to come, is over at `at`.
    quiet(at) { for (const n of this.on) try { n.stop(at); } catch (e) { /* it has ended by now */ } }
  }

  const late = (s, t) => t + (Math.floor(t) % 2 ? s.swing : 0); // an offbeat sixteenth comes late
  root.Band = Band; root.late = late; if (!document.getElementById('music-words')) return; // on a bench, for listening and measuring (07_homepage/05_tools/music_render.py)

  // ---------- On a page ----------
  // The audio keeps the time. What is to be heard is handed over AHEAD seconds early, so that a busy page is never heard;
  // a note of the tune that is still to come is taken back and sung anew when the reader changes the ground under it.
  const KEY = 'music-box', ASKED = 'music-asked', AHEAD = 1.7, LAPS = SONGS.length, HOP = 420, words = JSON.parse(document.getElementById('music-words').textContent), still = matchMedia('(prefers-reduced-motion: reduce)');
  const kept = (where, k) => { try { return root[where].getItem(k); } catch (e) { return null; } }, keep = (where, k, v) => { try { if (v == null) root[where].removeItem(k); else root[where].setItem(k, v); } catch (e) { /* a private window keeps nothing */ } };
  const stage = () => document.querySelector('[data-shared]')?.line, base = [], first = k => base[k] ||= root.LINE.shape(k), later = (f, at) => setTimeout(f, Math.max(0, at - ac.currentTime) * 1000);
  let ac = null, B = null, out = null, on = false, cur = null, coming = [], timer = 0, left = 0, own = null, walker = null, heard = 0, hushed = false, round = 0;

  // The page's clock and the audio's: when a sound of the one is heard on the other.
  const pair = () => { const t = ac.getOutputTimestamp?.(); return t && t.contextTime > 0 ? [t.contextTime, t.performanceTime] : [ac.currentTime - (ac.outputLatency || 0), performance.now()]; };
  const seen = at => { const [c, p] = pair(); return p + (at - c) * 1000; }, sounds = t => { const [c, p] = pair(); return c + (t - p) / 1000; };

  // The ground that is sung: the one on this page, or the one the reader drew on the home page, or the song's own.
  const ground = () => { const l = stage(); return l && (l.own || l.kind === cur.k) ? l.w.y : own || first(cur.k); };
  const tune = (s, h) => sing(s, h, ground(), first(cur.k));
  const voice = c => { c.on = B.lead(c.n, c.at, c.u, c.how, c.how === 3 ? under(c.s, c.h, c.n) : 0, c.prev); return c; };

  // What is being heard at this very moment, for whoever dances to it (theatre.js): how many beats into the tune, how many
  // voices sing, where on the score the tune is and how high it is in the hop to its next note.
  let beats = []; const hear = () => {
    if (!on || hushed || !beats.length) return null; const t = sounds(performance.now()); let i = beats.length - 1; while (i >= 0 && beats[i].at > t) i--; if (i < 0) return null; if (i > 8) { beats = beats.slice(i - 4); i = 4; } const b = beats[i], f = (t - b.at) / b.w; if (f > 1.05) return null;
    let j = coming.length - 1; while (j >= 0 && coming[j].at > t) j--; const a = coming[j], z = coming[j + 1], X = c => (c.x ?? c.n.x) / 10; let x = a ? X(a) : null, leap = 0; if (a && z) { const d = Math.min(HOP / 1000, z.at - a.at), v = (t - z.at + d) / d; if (v > 0) { x += (X(z) - x) * v; leap = 4 * v * (1 - v); } }
    const beat = (b.turn * b.bars + b.n) * b.per + b.q + f; return { k: b.k, beat, per: b.per, bar: beat / b.per, done: (b.turn + (b.n + (b.q + f) / b.per) / b.bars) / FORM.length, voices: b.voices, stuck: b.stuck, x, leap, note: a?.n && a.at };
  };

  const begin = (k, at, turn = 0, n = 0, q = 0) => {
    const s = SONGS[k]; cur = { k, s, turn, n, q, at, u: 15 / s.bpm, F: FORM[turn], stuck: 0, x: null }; B.fetch(k, turn * s.bars + n); B.set(s, cur.u, at); later(() => { if (on && cur?.k === k) show(); }, at);
  };
  // One beat of everybody.
  function beat() {
    const { s, F, u, n, q } = cur, from = q * 4, bar = cur.at - from * u, w = 4 * u; if (s.bar === 16 || !q) nod(cur.at); beats.push({ at: cur.at, w, k: cur.k, turn: cur.turn, n, q, per: s.bar / 4, bars: s.bars, voices: F.l, stuck: cur.stuck });
    if (!q || !cur.band) { cur.band = band(s, F, n, cur.turn); keep('sessionStorage', KEY, JSON.stringify({ k: cur.k, turn: cur.turn, n, at: Date.now() + (bar - ac.currentTime) * 1000, left, own: own && [...own].map(v => +v.toFixed(2)) })); }
    for (const e of cur.band) if (e.t >= from && e.t < from + 4) B.play(e, bar + late(s, e.t) * u, u);
    if (F.l) { const T = tune(s, F.h); T.forEach((m, i) => { const t = m.t - n * s.bar; if (t >= from && t < from + 4) coming.push(voice({ i, n: m, at: bar + late(s, t) * u + .008, u, s, h: F.h, how: F.l, prev: T[i - 1] })); }); }
    else { // nobody sings: the note walks over to where the next phrase begins, a step to the beat
      if (cur.x == null) cur.x = coming.length ? coming[coming.length - 1].x ?? coming[coming.length - 1].n.x : .4; const to = F.last ? cur.x : (FORM[cur.turn + 1] || F).h === 'B' ? 9.7 : .3, all = s.bars * s.bar / 4, i = n * s.bar / 4 + q + 1; coming.push({ x: cur.x + (to - cur.x) * i / all, at: cur.at + w });
    }
    cur.at += w; if (++cur.q * 4 < s.bar) return; cur.q = 0; cur.n++;
    // A dot that has gone astray takes the tune with it: the two bars around the coin come round again and again, until
    // somebody takes the coin away.
    const l = stage(); if (l?.bent && F.l && cur.stuck < 12) { const x = l.w.coin / 10, b = clamp(Math.round((F.h === 'B' ? 1 - x : x) * s.bars) - 1, 0, s.bars - 2); if (cur.n === b + 2) { cur.n = b; cur.stuck++; } } else if (!l?.bent) cur.stuck = 0;
    if (cur.n < s.bars) return; cur.n = 0; cur.x = null; if (++cur.turn < FORM.length) { cur.F = FORM[cur.turn]; return; }
    const end = cur.at, k = (cur.k + 1) % SONGS.length; if (--left > 0) { later(() => { if (on && cur?.k === k) root.Theatre?.needle(root.Theatre.swap(k)); }, end + .3); begin(k, end + 1.45); } else { cur = null; later(() => { if (on && !cur) Box.stop('done'); }, end + 1.5); } // the spring has run down
  }

  // What the dot on the line does is heard too: a coin rings, and at the flag there is a run up to it.
  function ring2(what, at) { const c = chordAt(cur.s.H[cur.F.h], (cur.n % cur.s.bars) * cur.s.bar + cur.q * 4), P = []; for (let p = 79; p < 96; p++) if (c.hand.some(i => (c.root + i - p) % 12 === 0)) P.push(p); if (what === 'coin') [P[1], P[2]].forEach((p, i) => B.hit('box', at + i * .075, p, .3)); else P.slice(0, 4).forEach((p, i) => B.hit('box', at + i * .07, p, .26 + i * .04)); }

  const tick = () => {
    if (!on || hushed || ac.state !== 'running') return; while (cur && cur.at < ac.currentTime + (B.ready(cur.k, cur.turn * cur.s.bars + cur.n) ? AHEAD : .3)) beat(); while (coming.length > 1 && coming[1].at < ac.currentTime - .5) coming.shift(); const l = stage(); if (!l || !cur) return;
    if (!l.own && l.kind !== cur.k && cur.at - ac.currentTime < AHEAD + .5) l.ground(cur.k); own = l.own ? l.w.y : null; if (!l.moved) { l.moved = moved; l.fresh = () => walker?.draw(); }
    const now = performance.now(), to = now + 260; for (const [t, what] of l.soon(Math.max(heard, now), to)) ring2(what, sounds(t)); heard = to; if (!still.matches && (walker || l.seen)) (walker ||= new Walker(l)).step(); // before it is seen the line has no measure to walk by
  };
  // The ground has moved: what has not been heard yet is sung as the ground is now.
  let last = 0; const moved = drawing => {
    walker?.step(true); const t = performance.now(); if (!drawing && t - last < 1200 || t - last < 110 || !cur) return; last = t; const T = {}; for (const c of coming) if (c.on && c.at > ac.currentTime + .05 && c.s === cur.s) { const n = (T[c.h] ||= tune(c.s, c.h))[c.i]; if (n.p !== c.n.p) { for (const s of c.on) try { s.stop(); } catch (e) { /* over already */ } c.n = n; voice(c); } }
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
      const L = coming.map(c => [c.x ?? c.n.x, seen(c.at), c]), end = now + 1500, unit = l.X(1) - l.X(0); if (!L.length) return;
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
    const s = SONGS[m.k], w = 60 / s.bpm, per = s.bar / 4, gone = (Date.now() - m.at) / 1000, j = gone < 30 ? Math.ceil((gone + .12) / w) : per, wait = gone < 30 ? j * w - gone : .15; let { turn } = m, n = m.n + Math.floor(j / per);
    while (n >= s.bars) { n -= s.bars; turn++; } while (n < 0) { n += s.bars; turn--; } return turn < 0 ? { turn: 0, n: 0, q: 0, wait: -gone } : { turn, n, q: (j % per + per) % per, wait };
  };

  // The case opens at once, for whoever has touched the page wants to see that something happens. The needle comes down when the
  // clock of the audio goes, which on some machines takes two seconds (measured 2026-12-31: the loudspeaker has to be woken),
  // and no note comes before it is down. m: what was playing on the page before; then there is no needle to wait for.
  const start = (k, m) => {
    on = true; hushed = false; cur = null; beats = []; coming = []; clearInterval(timer); const mine = ++round, t0 = performance.now(), c0 = ac.currentTime, ready = root.Theatre?.raise(k, !!m) ?? 0; let tries = 0; B.fetch(k, m ? m.turn * SONGS[k].bars + m.n : 0); show(k); channel?.postMessage('on');
    const go = () => {
      if (!on || mine !== round) return; const t = ac.currentTime; if (hushed || !(t > c0)) { if (!hushed && ++tries > 320) Box.stop('elsewhere'); else setTimeout(go, 25); return; }
      let { turn, n, q, wait } = m ? onward(m) : { turn: 0, n: 0, q: 0, wait: root.Theatre?.needle(ready - (performance.now() - t0) / 1000) ?? .15 }; if (turn >= FORM.length) { turn = FORM.length - 1; n = SONGS[k].bars - 1; }
      const from = t + Math.max(wait, .05); out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(0, t); out.gain.setTargetAtTime(level(), Math.max(t + .02, from - .1), m ? .2 : asked ? .06 : .9); begin(k, from, turn, n, q); timer = setInterval(tick, 100); show(); tick(); if (waits()) hush(true);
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
      else if (onward(m).turn >= FORM.length) start((m.k + 1) % SONGS.length); else start(m.k, m); return true;
    },
    // why: 'elsewhere', another page sings now; 'done', the spring has run down; else the reader has had enough of it. Then the
    // record runs down, and the tune with it.
    stop(why) {
      if (!on) return; on = false; clearInterval(timer); const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, why ? .09 : .2); if (!why) for (const s of B.on) if (s.playbackRate) s.playbackRate.setTargetAtTime(s.playbackRate.value * .45, t, .24); else { s.detune.cancelScheduledValues(t); s.detune.setTargetAtTime(-1400, t, .24); }
      B.quiet(t + .8); setTimeout(() => { if (!on) ac.suspend(); }, 900); walker?.hide(); root.Theatre?.lower(why === 'elsewhere' ? 0 : 2600); if (why !== 'elsewhere') keep('sessionStorage', KEY); if (!why) { keep('localStorage', 'music', 'off'); root.LineKit?.tell('music-off'); } show();
    },
  };
  document.querySelector('[data-shared]')?.addEventListener('ground', () => { if (on && cur && stage().kind !== cur.k) change(stage().kind); }); // the reader asked for another ground: its tune comes with it
  for (const e of ['play', 'pause', 'ended', 'volumechange']) document.addEventListener(e, v => { if (v.target.matches?.('video, audio')) hush(waits()); }, true);
  document.addEventListener('visibilitychange', () => hush(waits()));
  document.addEventListener('click', e => { if (on && e.target.closest?.('.nby')) Box.stop('elsewhere'); }, true); // the crayon film that talks (not-born-yet.js) has been woken: it has a voice and a sound of its own
  // A page the browser has kept and brings back goes on where the reader has got to since, and is quiet if they have stopped it.
  addEventListener('pagehide', () => { channel?.close(); channel = null; if (on) { on = false; clearInterval(timer); ac.suspend(); } }); addEventListener('pageshow', e => { if (!e.persisted) return; dial(); B?.quiet(ac.currentTime); if (before() && (B || !document.querySelector('[data-quiet]'))) Box.auto(); else if (B) { root.Theatre?.lower(0); show(); } });
})(typeof window === 'undefined' ? globalThis : window);
