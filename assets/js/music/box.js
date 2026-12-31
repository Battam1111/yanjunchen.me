/*!
Required Notice: Copyright 2026 Yanjun Chen (https://yanjunchen.me)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
*/
// The music box: it plays the tunes of songs.js along the crayon line. Nothing is downloaded but this file: every sound is
// worked out here, in the reader's browser, the first time somebody asks for music.
(function (root) {
  'use strict';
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
  // How loud each of them is, and how much of it goes into the room and into the echo.
  const MIX = { box: [.42, .3, .2], hum: [.13, .34, .12], keys: [.17, .2, 0], bass: [.34, .02, 0], pluck: [.13, .3, .34], pad: [.052, .3, 0], kick: [.3, .02, 0], rim: [.17, .16, 0], soft: [.05, .1, 0] };

  class Band {
    constructor(ac, out) {
      this.ac = ac; this.on = new Set(); this.bank = {}; const g = v => { const n = ac.createGain(); n.gain.value = v; return n; }, f = (type, hz, v = 0) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = .6; if (v) n.gain.value = v; return n; };
      const main = this.main = g(.6), tilt = this.tilt = f('highshelf', 2600, -4); main.connect(f('highpass', 34)).connect(tilt).connect(out);
      const room = ac.createConvolver(); room.normalize = false; room.buffer = this.room(1.1); const wet = g(1); wet.connect(room).connect(main);
      const echo = g(1), a = ac.createDelay(1.5), b = ac.createDelay(1.5), dull = f('lowpass', 1900), again = g(.34), L = ac.createStereoPanner(), R = ac.createStereoPanner(); L.pan.value = -.55; R.pan.value = .55; this.delays = [a, b]; echo.connect(dull).connect(a); a.connect(L).connect(main); a.connect(b); b.connect(R).connect(main); b.connect(again).connect(a);
      this.bus = {}; for (const k in MIX) { const [v, w, e] = MIX[k], n = this.bus[k] = g(v); n.connect(main); if (w) n.connect(g(w)).connect(wet); if (e) n.connect(g(e)).connect(echo); }
      this.side = [-.32, 0, .32].map(x => { const n = ac.createStereoPanner(); n.pan.value = x; n.connect(this.bus.box); return n; });
      // The electric piano sways a little from side to side; the strings are kept under a lid.
      const sway = ac.createStereoPanner(), turn = ac.createOscillator(), far = g(.16); turn.frequency.value = 1.05; turn.connect(far).connect(sway.pan); turn.start(); this.keys = sway; sway.connect(this.bus.keys);
      this.lid = f('lowpass', 820); this.lid.connect(this.bus.pad);
      this.wave = { hum: ac.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, .14, .07, .015, .008])), pad: ac.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .5, .3, .18, .1, .06, .04, .02])) };
    }
    // The room: noise that dies away, duller as it goes, with a few early steps of its own on either side.
    room(s) { const sr = this.ac.sampleRate, n = s * sr | 0, B = this.ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = B.getChannelData(c); let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = .5 * Math.exp(-t * 2.6) + .05; y += k * (hash(i, c + 1) * 2 - 1 - y); z += .02 * (y - z); d[i] = (y - z) * Math.exp(-t / .3) * Math.min(1, t / .012) * (1 - t / s); } let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; const m = .62 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= m; for (const t of [.011, .019, .027, .041]) d[(t + c * .0031) * sr | 0] += .09; } return B; }
    // One recording for every few notes; what lies between is played a little faster or slower.
    tone(k, p) { const M = MAKE[k], q = M.step ? clamp(M.from + Math.round((p - M.from) / M.step) * M.step, M.from, M.to) : 0, id = k + q; if (!this.bank[id]) { const sr = this.ac.sampleRate, B = this.ac.createBuffer(1, M.long * sr | 0, sr); M.make(B.getChannelData(0), sr, hz(q)); this.bank[id] = B; } return [this.bank[id], M.step ? 2 ** ((p - q) / 12) : 1]; }
    // A chord is one recording too, its four notes laid down one after another by a hand that is in no hurry.
    chord(voice) { const id = 'chord' + voice; if (!this.bank[id]) { const sr = this.ac.sampleRate, B = this.ac.createBuffer(1, MAKE.keys.long * sr | 0, sr), d = B.getChannelData(0); voice.forEach((p, k) => { const one = new Float32Array(d.length), from = k * .009 * sr | 0; MAKE.keys.make(one, sr, hz(p)); for (let i = from; i < d.length; i++) d[i] += one[i - from] * (.88 + .04 * k); }); this.bank[id] = B; } return this.bank[id]; }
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
  const KEY = 'music-box', AHEAD = 1.7, LAPS = SONGS.length, HOP = 420, words = JSON.parse(document.getElementById('music-words').textContent), still = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = () => document.querySelector('[data-shared]')?.line, base = [], first = k => base[k] ||= root.LINE.shape(k), later = (f, at) => setTimeout(f, Math.max(0, at - ac.currentTime) * 1000);
  let ac = null, B = null, out = null, on = false, cur = null, coming = [], timer = 0, left = 0, own = null, walker = null, heard = 0, hushed = false;

  // The page's clock and the audio's: when a sound of the one is heard on the other.
  const pair = () => { const t = ac.getOutputTimestamp?.(); return t && t.contextTime > 0 ? [t.contextTime, t.performanceTime] : [ac.currentTime - (ac.outputLatency || 0), performance.now()]; };
  const seen = at => { const [c, p] = pair(); return p + (at - c) * 1000; }, sounds = t => { const [c, p] = pair(); return c + (t - p) / 1000; };

  // The ground that is sung: the one on this page, or the one the reader drew on the home page, or the song's own.
  const ground = () => { const l = stage(); return l && (l.own || l.kind === cur.k) ? l.w.y : own || first(cur.k); };
  const tune = (s, h) => sing(s, h, ground(), first(cur.k));
  const voice = c => { c.on = B.lead(c.n, c.at, c.u, c.how, c.how === 3 ? under(c.s, c.h, c.n) : 0, c.prev); return c; };

  const begin = (k, at, turn = 0, n = 0) => {
    const s = SONGS[k]; cur = { k, s, turn, n, q: 0, at, u: 15 / s.bpm, F: FORM[turn], stuck: 0, x: null }; B.set(s, cur.u, at); later(() => { if (on) show(); }, at);
  };
  // One beat of everybody.
  function beat() {
    const { s, F, u, n, q } = cur, from = q * 4, bar = cur.at - from * u, w = 4 * u; if (s.bar === 16 || !q) nod(cur.at);
    if (!q) { cur.band = band(s, F, n, cur.turn); try { sessionStorage.setItem(KEY, JSON.stringify({ k: cur.k, turn: cur.turn, n, at: Date.now() + (bar - ac.currentTime) * 1000, left, own: own && [...own].map(v => +v.toFixed(2)) })); } catch (e) { /* it will not go on on the next page */ } }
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
    if (--left > 0) begin((cur.k + 1) % SONGS.length, cur.at + 1.4); else { const end = cur.at; cur = null; later(() => { if (on && !cur) Box.stop(); }, end + 1.5); } // the spring has run down
  }

  // What the dot on the line does is heard too: a coin rings, and at the flag there is a run up to it.
  function ring2(what, at) { const c = chordAt(cur.s.H[cur.F.h], (cur.n % cur.s.bars) * cur.s.bar + cur.q * 4), P = []; for (let p = 79; p < 96; p++) if (c.hand.some(i => (c.root + i - p) % 12 === 0)) P.push(p); if (what === 'coin') [P[1], P[2]].forEach((p, i) => B.hit('box', at + i * .075, p, .3)); else P.slice(0, 4).forEach((p, i) => B.hit('box', at + i * .07, p, .26 + i * .04)); }

  const tick = () => {
    if (!on || hushed || ac.state !== 'running') return; while (cur && cur.at < ac.currentTime + AHEAD) beat(); while (coming.length > 1 && coming[1].at < ac.currentTime - .5) coming.shift(); const l = stage(); if (!l || !cur) return;
    if (!l.own && l.kind !== cur.k && cur.at - ac.currentTime < AHEAD + .5) l.ground(cur.k); own = l.own ? l.w.y : null; if (!l.moved) { l.moved = moved; l.fresh = () => walker?.draw(); }
    const now = performance.now(), to = now + 260; for (const [t, what] of l.soon(Math.max(heard, now), to)) ring2(what, sounds(t)); heard = to; if (!still.matches) (walker ||= new Walker(l)).step();
  };
  // The ground has moved: what has not been heard yet is sung as the ground is now.
  let last = 0; const moved = drawing => {
    walker?.step(true); const t = performance.now(); if (!drawing && t - last < 1200 || t - last < 110 || !cur) return; last = t; const T = {}; for (const c of coming) if (c.on && c.at > ac.currentTime + .05 && c.s === cur.s) { const n = (T[c.h] ||= tune(c.s, c.h))[c.i]; if (n.p !== c.n.p) { for (const s of c.on) try { s.stop(); } catch (e) { /* over already */ } c.n = n; voice(c); } }
  };

  // ---------- The note that sings: it walks along the line, a hop to a note ----------
  const note = (p, h, sit, shut) => {
    const k = h / 33, Y = y => -y * k * sit, C = p.C; p.bar([6.4 * k, Y(9)], [7.4 * k, Y(31)], 3.6 * k, C.body, { seed: 3 }); p.fill([[6 * k, Y(33)], [13 * k, Y(27)], [16.5 * k, Y(19)], [14.5 * k, Y(13)], [13 * k, Y(20)], [6.5 * k, Y(24)]], C.body); p.dot(0, Y(8.6), 9.4 * k, C.body);
    for (const x of [-3.2, 3.6]) if (shut) p.bar([(x - 2) * k, Y(9.6)], [(x + 2) * k, Y(9.6)], 1.8 * k, C.eye, { seed: 2, on: p.B }); else p.dot(x * k, Y(9.6), 2.3 * k, C.eye, p.B);
  };
  class Walker {
    constructor(l) { this.l = l; this.p = new l.Puppet(l.air); this.until = 0; this.at = null; this.draw(); }
    draw() { const h = this.l.small ? 34 : 43; this.p.draw(this.l.L, h * 1.1, h * 1.3, h * .42, h * 1.18, 4, (p, r) => note(p, h, [1, .86, 1.07, 1][r], r === 3), true); this.until = 0; }
    hide() { this.p.box.hidden = true; this.p.tremble.pause(); this.until = 0; }
    // Worked out for the next second and a half and handed to the browser; again when that runs short, or the ground has moved.
    step(force) {
      const { l, p } = this, now = l.now(); if (!l.seen || !on || hushed) { if (!p.box.hidden) this.hide(); return; } if (!force && this.until - now > 700) return;
      const L = coming.map(c => [c.x ?? c.n.x, seen(c.at)]), way = [], rows = [], end = now + 1500; let i = 0; if (!L.length) return; p.box.hidden = false; p.tremble.play();
      for (let t = now; t <= end; t += l.FRAME) {
        while (i < L.length && L[i][1] <= t) i++; const a = L[i - 1] || this.at || [L[0][0], -1e9], b = L[i]; let x = a[0], up = 0, row = t - a[1] < 85 ? 1 : t % 3100 < 110 ? 3 : 0;
        if (b) { const d = Math.min(HOP, b[1] - a[1]), f = (t - (b[1] - d)) / d; if (f > 0) { x = a[0] + (b[0] - a[0]) * f; up = 4 * f * (1 - f) * Math.min(26, 7 + d * .035 + Math.abs(b[0] - a[0]) * 9); row = f < .7 ? 2 : 0; way.push([l.X(x), (1 - f) * l.Y(a[0]) + f * l.Y(b[0]) - up - 2]); rows.push(row); if (t <= now + l.FRAME) this.at = a; continue; } }
        way.push([l.X(x), l.Y(x) - 2]); rows.push(row); if (t <= now + l.FRAME) this.at = a;
      }
      p.go(way, rows, now); this.until = end;
    }
  }

  // ---------- The buttons, and the mark in the bar, which puts its headphones on ----------
  const each = (s, f) => document.querySelectorAll(s).forEach(f), mark = document.querySelector('.mark'), card = document.querySelector('.music'); let lean = -5, shown = 0;
  // It nods on the beat, once a bar in a waltz: a quick lean, and then it rests. An animation without an end would have the
  // whole page put together anew at every frame, 19 % of a processor where nothing else moves (measured 2026-12-31).
  const nod = at => { if (mark && !still.matches && !document.hidden) setTimeout(() => { if (on && !hushed) mark.style.rotate = (lean = -lean) + 'deg'; }, seen(at) - performance.now()); };
  // The name of the tune leads to the essay it belongs to, if there is one and this is not it.
  const name = b => { const s = cur.s, t = words.songs[s.id], l = document.documentElement.lang.slice(0, 2); if (!s.essay || location.pathname.includes(s.essay)) { b.textContent = t; return; } const a = document.createElement('a'); a.href = (l === 'en' ? '' : '/' + l) + '/blog/' + s.essay + '/'; a.textContent = t; b.replaceChildren(a); };
  const show = () => {
    document.documentElement.toggleAttribute('data-music-on', on); each('button[data-music=toggle]', b => { b.setAttribute('aria-pressed', on); if ('says' in b.dataset) b.textContent = on ? words.stop : words.play; }); if (!on) mark?.style.removeProperty('rotate'); if (!on || !cur) return;
    each('[data-music-name]', name); card?.classList.add('is-new'); clearTimeout(shown); shown = setTimeout(() => card?.classList.remove('is-new'), 6000);
  };
  const open = () => { if (B) return; ac = root.musicContext ||= new AudioContext({ latencyHint: 'playback' }); out = ac.createGain(); out.connect(ac.destination); B = new Band(ac, out); };
  const start = (k, turn, n, at) => { open(); on = true; hushed = false; out.gain.cancelScheduledValues(ac.currentTime); out.gain.setValueAtTime(0, ac.currentTime); out.gain.setTargetAtTime(1, ac.currentTime + .02, .12); coming = []; begin(k, at ?? ac.currentTime + .15, turn, n); clearInterval(timer); timer = setInterval(tick, 100); show(); tick(); channel?.postMessage('on'); if (films().length) hush(true); };
  // Another tune: this one dies away first.
  const change = k => { const t = ac.currentTime; left = LAPS; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, .07); B.quiet(t + .32); out.gain.setValueAtTime(1, t + .36); coming = []; begin(k, t + .45); show(); };
  const hush = yes => {
    if (!on || yes === hushed) return; const t = ac.currentTime; if (yes) { hushed = true; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, .08); setTimeout(() => { if (hushed || !on) ac.suspend(); }, 350); walker?.hide(); return; }
    ac.resume().then(() => { if (on && films().length) { ac.suspend(); return; } hushed = false; out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(1, ac.currentTime, .2); tick(); });
  };
  // A film that speaks goes first: the music waits until it is done. But whoever asks for music while one runs wants the
  // music, and the film stops where it is; so does the crayon film that talks (not-born-yet.js), at the button it has for that.
  const films = () => [...document.querySelectorAll('video, audio')].filter(v => !v.paused && !v.ended && !v.muted && v.volume > 0);
  const instead = () => { for (const v of films()) v.pause(); document.querySelector('.nby-stop:not([hidden])')?.click(); };
  const channel = root.BroadcastChannel ? new BroadcastChannel(KEY) : null; if (channel) channel.onmessage = () => { if (on) Box.stop(true); }; // one page at a time

  const Box = root.MusicBox = {
    get on() { return on; }, get waits() { return hushed; },
    // The tune of the ground in sight, or of the essay one is reading; late at night, away from the line, the quiet one.
    toggle() { if (on) { Box.stop(); return; } instead(); open(); ac.resume(); left = LAPS; const l = stage(), here = SONGS.findIndex(s => s.essay && location.pathname.includes(s.essay)); start(l && !l.own ? l.kind : here >= 0 ? here : new Date().getHours() < 5 && !l ? 3 : cur?.k ?? 0); root.LineKit?.tell('music'); },
    next() { if (!on) { Box.toggle(); return; } instead(); if (cur) change((cur.k + 1) % SONGS.length); root.LineKit?.tell('music-next'); },
    stop(silent) { on = false; clearInterval(timer); const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, .09); B.quiet(t + .5); setTimeout(() => { if (!on) ac.suspend(); }, 600); walker?.hide(); if (!silent) try { sessionStorage.removeItem(KEY); } catch (e) { /* nothing was kept */ } show(); },
    // It was playing on the page before: on from there, as if it had never stopped. Some browsers want to be touched first.
    async goOn() {
      let m; try { m = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return; } if (!m || on) return; if (!root.LINE) { setTimeout(Box.goOn, 60); return; } const s = SONGS[m.k], one = s.bar * 15 / s.bpm; if (!s || Date.now() - m.at > 9e5) return; open(); left = m.left; own = m.own && Float32Array.from(m.own); await Promise.race([ac.resume().catch(() => {}), new Promise(f => setTimeout(f, 300))]);
      const go = () => { const gone = Math.max(0, (Date.now() - m.at) / 1000), far = gone < 30 ? Math.ceil((gone + .12) / one) : 1; let { turn } = m, n = m.n + far; while (n >= s.bars) { n -= s.bars; turn++; } if (turn >= FORM.length) { start((m.k + 1) % SONGS.length); return; } start(m.k, turn, n, ac.currentTime + (gone < 30 ? far * one - gone : .15)); };
      if (ac.state === 'running') { go(); return; } const wake = () => { ac.resume().then(() => { for (const e of ['pointerdown', 'keydown']) removeEventListener(e, wake, true); if (!on) go(); }); }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, true);
    },
  };
  document.querySelector('[data-shared]')?.addEventListener('ground', () => { if (on && cur && stage().kind !== cur.k) change(stage().kind); }); // the reader asked for another ground: its tune comes with it
  for (const e of ['play', 'pause', 'ended', 'volumechange']) document.addEventListener(e, v => { if (v.target.matches?.('video, audio')) hush(films().length > 0); }, true);
  document.addEventListener('click', e => { if (on && e.target.closest?.('.nby')) Box.stop(); }, true); // the crayon film that talks (not-born-yet.js) has been woken: it has a voice and a sound of its own
  addEventListener('pagehide', () => { if (on) { on = false; clearInterval(timer); ac.suspend(); } }); addEventListener('pageshow', e => { if (e.persisted && B) { B.quiet(ac.currentTime); Box.goOn(); } });
})(window);
