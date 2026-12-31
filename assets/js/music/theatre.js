/*!
Required Notice: Copyright 2026 Yanjun Chen (https://yanjunchen.me)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
*/
// The theatre: it moves the case of case.js in the corner of the page while there is music, and says how long the needle
// takes, so that no note comes before it is down. box.js tells it when to open, to change the record and to shut, and lets
// it ask what is being heard right now (MusicBox.heard): everybody in it keeps to that.
(function (root) {
  'use strict';
  const K = root.LineKit, C = root.Case; if (!K || !C) return;
  const { INKS, ren, studio, clamp, lerp, E, mix } = root.Crayon, { SONGS } = root.Songs, INK = INKS.dark, TAU = 2 * Math.PI;
  const hill = u => Math.sin(Math.PI * u), slow = u => 1 - (1 - u) ** 3, swing = u => u < .72 ? 1.05 * E.io2(u / .72) : lerp(1.05, 1, E.io2((u - .72) / .28)); // swing: a lid that goes a little too far and comes back
  const W = 218, H = 222, X0 = 104, Y0 = 212, Q = 1.4; // the sheet, where on it the case stands, and how much finer its grain is than that of the line: a small thing, seen from near
  let S = 1, r = 1, wrap = null, cv = null, g = null, timer = 0, last = 0, kind = 0, was = 0, turned = 0, from = null, end = null, stuck = 0, sung = null, closing = 0, words = null, page = '', theme = null; const air = [], sleeves = []; // S: pixels of the page to a unit; r: of the screen

  // ---------- What moves: a few numbers, and where each of them is going next ----------
  const V = { rise: 0, lid: 0, wind: 0, arm: 88, up: 0, spin: 0, folk: 0, flip: 0, jump: 0, bow: 0, skip: 0, zest: 0, lift: 0 }, T = {}, set = o => { for (const k in o) { V[k] = o[k]; delete T[k]; } };
  const to = (k, b, ms, after = 0, f = E.io2) => { (T[k] ||= []).push({ a: null, b, at: performance.now() + after, ms, f }); }, drop = (...names) => { for (const k of names) delete T[k]; }, near = (k, b, dt, pace) => { V[k] += (b - V[k]) * (1 - Math.exp(-dt * pace)); };
  const run = now => { for (const k in T) { while (T[k]?.length && now >= T[k][0].at) { const q = T[k][0]; q.a ??= V[k]; const u = clamp((now - q.at) / q.ms); V[k] = lerp(q.a, q.b, q.f(u)); if (u < 1) break; T[k].shift(); if (!T[k].length) delete T[k]; } } };

  // ---------- Cels ----------
  // Each thing is drawn once in each of its poses, like a figure for a film on celluloid, and from then on only put in its
  // place, so that the shader of the crayon need not run for every picture: with that the case took 14 % of a core for itself.
  // The box is what the drawing takes up; without a key it is a passing one and nobody keeps it.
  const cels = new Map(), slate = {};
  const cel = (key, [a, b, c, d], draw, boil = 0) => {
    const old = key && cels.get(key); if (old) { cels.delete(key); cels.set(key, old); return old; } const w = Math.ceil((c - a) * r), h = Math.ceil((d - b) * r), size = w + 'x' + h, q = !key && slate[size] || Object.assign(document.createElement('canvas'), { width: w, height: h });
    studio({ g: q.getContext('2d'), w, h, r: r / Q, ink: INK }, p => { for (const G of [p.A, p.B]) { G.scale(Q, Q); G.translate(-a, -b); } draw(p); }, boil); const one = { q, a, b, w: w / r, h: h / r }; if (!key) { slate[size] = q; return one; } cels.set(key, one); if (cels.size > 220) cels.delete(cels.keys().next().value); return one;
  };
  const put = (c, x = 0, y = 0, turn = 0, sx = 1, sy = sx) => { g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.scale(sx, sy); g.drawImage(c.q, c.a, c.b, c.w, c.h); g.restore(); };

  // ---------- The case, the record on it, and what is written in the lid ----------
  const ground = k => root.LINE.shape(k), hue = k => C.HUE[SONGS[k].id], shown = () => V.flip > .5 ? kind : was, THIRD = TAU / 3, WHOLE = [-88, -172, 88, 8], LID = [-76, -160, 76, -106], DISC = [C.CX - 53, C.CY - 24, C.CX + 53, C.CY + 23];
  // The line that is sung, also when the reader has drawn it; while the record turns over, one tune becomes the other.
  const score = () => { const a = ground(was), b = root.MusicBox?.score || ground(kind); return V.flip > 0 && V.flip < 1 ? a.map((v, i) => lerp(v, b[i], V.flip)) : was === kind ? b : a; };
  function scenery(now, S) {
    g.fillStyle = g.strokeStyle = page; g.lineWidth = 7; g.lineJoin = 'round'; for (const P of C.outline(V.lid)) { g.beginPath(); for (const q of P) g.lineTo(...q); g.closePath(); g.fill(); g.stroke(); } // it hides what is behind it
    const open = V.lid >= C.EDGE, still = V.lid === 1 && !T.lid, boil = Math.floor(now / 125) % 4, k = Math.round(8 * Math.abs(Math.cos(turned * .5 + V.wind + .4)));
    put(cel(still && 'case' + boil, WHOLE, p => { if (open) C.lid(p, V.lid); C.body(p); if (!open) C.lid(p, V.lid); }, boil)); if (still) put(cel(!T.flip && 'score' + S.reduce((a, v, i) => a + v * (i + 1), 0).toFixed(3), LID, p => C.line(p, S)));
    put(cel('key' + k, [78, -33, 102, -6], p => C.key(p, Math.acos(k / 8)))); if (!open) return; if (V.flip > 0) { put(cel(null, [DISC[0], DISC[1] - 26, DISC[2], DISC[3]], p => C.disc(p, turned, hue(shown()), C.CX, C.CY - 2 - 22 * hill(V.flip), 1, Math.max(.08, Math.abs(Math.cos(Math.PI * V.flip)))))); return; }
    const i = Math.round((turned % THIRD + THIRD) % THIRD / THIRD * 18) % 18; put(cel('disc' + was + ',' + i, DISC, p => C.disc(p, i / 18 * THIRD, hue(was)), i % 6)); // it looks the same after a third of a turn
  }

  // ---------- The two on the record ----------
  // Hand in hand round its middle: a person is flat, so one sees it turn. They step on every beat, the dot is swung round in
  // every fourth bar and lifted up in every eighth, in every other one where two boxes sing; where nobody sings they hold
  // still, the dot on high, as the couple on an old music box does.
  const few = (v, n) => Math.round(v * n) / n, hand = (a, b) => put(cel('hand', [-3, -5, 27, 5], p => p.bar([0, 0], [24, 0], 4.8, INK.body, { seed: 7 })), ...a, Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]) / 24, 1);
  function couple(h, now) {
    const beat = h ? h.beat : 0, per = h ? h.per : 4, f = beat % 1, n = h ? Math.floor(h.bar) : 0, q = h ? h.bar % 1 : 0, a = turned + .5, A = C.on(14, a), D = C.on(16, a + Math.PI), face = -Math.cos(a), side = Math.sign(face) || 1, z = V.zest, L = V.lift, held = few(L, 2), R = 14;
    const deep = per === 3 && Math.floor(beat) % 3 ? .6 : 1.1, hop = z * deep * 3.4 * Math.abs(Math.sin(Math.PI * beat)), land = z * Math.max(0, 1 - f * 5), sway = z * Math.sin(Math.PI * beat), whirl = h && h.voices && n % 4 === 3 && n % 8 !== 7 ? E.io2(q) * TAU * 1.5 : 0, up = 30 * V.jump;
    const him = { x: 0, y: 0, h: 52, sp: lerp(.68, .5, held), dir: side * few(Math.max(.5, Math.abs(face)), 6), lean: 4 * Math.round((lerp(25 + 8 * sway, 13 + 3 * sway, held) + 34 * V.bow) / 4), look: held > .5 ? [0, -1] : end == null ? [side, .25] : [0, .5], blink: +(now % 3300 < 110) }, P = ren(null, him), x = A[0], y = A[1] - 1 - hop - up, sy = 1 - .09 * land, sx = 1 + .03 * land, on = q => [x + q[0] * sx, y + q[1] * sy];
    const floor = [D[0], D[1] - R - z * deep * 3.2 * Math.abs(Math.cos(Math.PI * beat)) - up * 1.15 + 3 * V.bow], top = on(P.T), high = [top[0] + 1.5 * side, top[1] - R - 5], d = [lerp(floor[0], high[0], L), lerp(floor[1], high[1], L) - 9 * hill(L)], m = mix(on(P.K), top, .55);
    const person = () => { if (V.bow < .3) { const v = [m[0] - d[0], m[1] - d[1]], l = Math.hypot(...v) || 1; hand(m, [d[0] + v[0] / l * R * .7, d[1] + v[1] / l * R * .7]); if (L > .4) hand(m, [d[0] - side * R * .72, d[1] + R * .55]); } put(cel('p' + [him.dir, him.lean, held, him.look, him.blink], [-32, -66, 32, 6], p => p.ren(him), Math.abs(him.lean / 4) % 6), x, y, 0, sx, sy); };
    const look = (whirl ? [Math.sin(whirl), -.2] : L > .5 ? [.5 * side, .1] : end == null ? [-side * .85, -.4] : [0, .1]).map(v => few(v, 5)), eyes = +!(whirl && Math.cos(whirl) < -.15), blink = +(V.bow > .3 || (now + 1500) % 2900 < 110), dot = () => put(cel('d' + [look, eyes, blink], [-17, -17, 17, 17], p => p.agent(0, 0, R, { look, eyes, blink })), ...d, 0, 1 + .03 * land);
    if (A[1] < D[1] || L > .3) { person(); dot(); } else { dot(); person(); }
  }

  // ---------- One picture ----------
  const NOTE = p => { const col = C.GOLD; p.dot(0, 0, 5, col); p.bar([3.9, 0], [4.6, -15], 2.3, col, { seed: 2 }); p.bar([4.4, -15], [10, -10], 2.6, col, { seed: 4 }); };
  let wait = 40; // how long this picture stays
  function paint() {
    const now = performance.now(), dt = clamp((now - last) / 1000, 0, .08), h = root.MusicBox?.heard() || null; last = now; run(now); if (!studio.ready()) return; if (theme !== document.documentElement.dataset.theme) { theme = document.documentElement.dataset.theme; page = getComputedStyle(document.documentElement).getPropertyValue('--bg'); }
    // The record goes round with the music, once in two bars and a little ahead on the beat, from wherever it is when the needle comes down; without music it just runs.
    if (h) { const b = Math.floor(h.beat), f = h.beat - b, step = (b + lerp(f, slow(f), .55)) / h.per / 2 * TAU; from ??= turned - step; turned = from + step; } else { from = null; turned += end == null ? V.spin * dt * 1.5 : (end - turned) * (1 - Math.exp(-dt * 4)); }
    if (h && !T.arm && V.up < 1) V.arm = lerp(118, 131, h.done); near('zest', h ? h.voices ? 1 : .3 : 0, dt, 6);
    const n = h ? Math.floor(h.bar) : 0, q = h ? h.bar % 1 : 0; near('lift', h && !V.bow ? h.voices ? +((h.voices > 2 ? n % 2 : n % 8 === 7) && q > .12 && q < .8) : 1 : 0, dt, 9);
    if (h && h.stuck !== stuck) { if (h.stuck > stuck) { to('skip', 1, 300, 0, hill); to('jump', .5, 300, 0, hill); } stuck = h.stuck; } // the needle has jumped back a groove
    const S = score(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(r, 0, 0, r, X0 * r, (Y0 + (1 - V.rise) * H) * r); scenery(now, S); if (V.lid < C.EDGE) return;

    // The tune: a bead of brass goes along the score on the lid, and what has been sung goes up in the air, behind the two.
    if (h && h.x != null && V.lid > .97 && !T.flip) { const [x, y] = C.onScore(S, h.x); put(cel('bead', [-6, -6, 6, 6], p => p.dot(0, 0, 4.4, C.GOLD)), x, y - 3 - 6 * h.leap); if (h.note !== sung) { sung = h.note; if (air.length < 6) air.push({ at: now, x: lerp(C.CX - 34, C.CX + 34, h.x), w: air.length % 2 ? 1 : -1, z: .8 + .35 * Math.random() }); } }
    for (let i = air.length - 1; i >= 0; i--) { const o = air[i], u = (now - o.at) / 2100; if (u >= 1) { air.splice(i, 1); continue; } put(cel('note', [-7, -19, 14, 7], NOTE), o.x + o.w * (9 * Math.sin(u * 7) + 10 * u), lerp(-116, -203, slow(u) * .6 + u * .4), 0, o.z * Math.min(1, u * 9, (1 - u) * 3.2)); }
    if (V.folk > .04) { g.save(); g.translate(C.CX, C.CY); g.scale(lerp(1, V.folk, .4), V.folk); g.translate(-C.CX, -C.CY); couple(h, now); g.restore(); }
    const b = Math.round(V.arm - 6 * V.skip), up = 2 * Math.round((V.up + 8 * V.skip) / 2); put(cel('arm' + b + ',' + up, [2, -100, 76, -40], p => C.arm(p, b, up)));
    // While something opens, turns over or shuts there are twenty-five pictures a second. A dance needs no more than an animated film,
    // about twelve, if they fall on the beat: eight to a beat, six to a fast one, the first of them where the feet come down.
    wait = 40; if (h && !Object.keys(T).length) { const m = SONGS[h.k].bpm > 110 ? 6 : 8; wait = Math.max(30, ((Math.floor(h.beat * m + .4) + 1) / m - h.beat) * 60000 / SONGS[h.k].bpm); }
  }
  // A timer between two pictures, and the screen's own clock only for the next one: asked for at every frame, the browser would go through the whole page each time.
  const loop = () => { timer = setTimeout(() => requestAnimationFrame(() => { if (!timer) return; paint(); loop(); }), Math.max(0, wait - 9 - performance.now() + last)); }, live = yes => { if (yes === !!timer) return; clearTimeout(timer); timer = 0; if (yes) { last = performance.now(); loop(); } };

  // ---------- The corner of the page ----------
  const make = (tag, cls, at) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; at?.append(e); return e; };
  const size = () => { const s = innerWidth < 760 ? .7 : clamp(((innerWidth - 1040) / 2 - 14) / 208, .74, 1.15), k = s * Math.min(devicePixelRatio || 1, 2); if (k === r && s === S && cv.width > 300) return; S = s; r = k; cels.clear(); wrap.style.setProperty('--case-w', Math.round(W * S) + 'px'); wrap.style.setProperty('--case-h', Math.round(H * S) + 'px'); cv.width = Math.round(W * r); cv.height = Math.round(H * r); };
  // It can be taken and put down anywhere, with a mouse, a finger or the arrow keys, and stands there on the next page too; put
  // down near its corner it goes back into it. A press that has not moved it stops the music.
  const HOME = 8; let place = null, pos = [HOME, 0, false]; try { place = JSON.parse(localStorage.getItem('music-place')); } catch (e) { /* in its corner, then */ }
  const settle = (x, y) => { // x: its left edge, y: how high its foot is; the whole of it stays on the screen, under the bar
    const lo = 4 - 21 * S; x = clamp(x, lo, Math.max(lo, innerWidth - 4 - 206 * S)); y = clamp(y, 0, Math.max(0, innerHeight - 64 - 175 * S)); pos = [x, y, x + W * S / 2 > innerWidth / 2]; wrap.style.translate = `${x - HOME}px ${-y}px`; wrap.style.setProperty('--card-x', Math.max(4, 8 - x) + 'px'); wrap.classList.toggle('is-right', pos[2]); wrap.classList.toggle('is-high', innerHeight - y - 165 * S < 170);
  }, stand = () => { if (place) settle(place[0] ? innerWidth - W * S - place[1] : place[1], place[2]); else settle(HOME, 0); };
  const put_down = dropped => { const [x, y, right] = pos; place = (dropped ? Math.abs(x - HOME) < 36 && y < 36 : x === HOME && !y) ? null : [+right, right ? innerWidth - W * S - x : x, y]; try { if (place) localStorage.setItem('music-place', JSON.stringify(place)); else localStorage.removeItem('music-place'); } catch (e) { /* here only, then */ } stand(); if (dropped && timer) to('jump', .4, 280, 0, hill); };
  const handle = box => {
    let at = null, moved = false; addEventListener('dragstart', e => { if (at) e.preventDefault(); }, true); // once the case has moved away, the browser would begin to drag the link that lay under it, and the case would stay behind
    box.addEventListener('pointerdown', e => { moved = false; if (e.button) return; at = [e.clientX, e.clientY, ...pos]; box.setPointerCapture(e.pointerId); });
    box.addEventListener('pointermove', e => { if (!at) return; const dx = e.clientX - at[0], dy = e.clientY - at[1]; if (!moved && Math.hypot(dx, dy) < 6) return; moved = true; wrap.classList.add('is-held'); settle(at[2] + dx, at[3] - dy); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, () => { if (!at) return; at = null; wrap.classList.remove('is-held'); if (moved) put_down(true); });
    box.addEventListener('click', () => { if (moved) moved = false; else root.MusicBox.toggle(); }); box.addEventListener('keydown', e => { const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, 24], ArrowDown: [0, -24] }[e.key]; if (!d) return; e.preventDefault(); settle(pos[0] + d[0], pos[1] + d[1]); put_down(); });
  };
  // A sleeve is a sheet like any other drawing of the page, with a finer grain.
  class Fine extends K.Sheet { fit() { const x = super.fit(); this.r /= Q; return x; } tint() { this.ink = INK; } }
  function build() {
    if (wrap) return; words = JSON.parse(document.getElementById('music-words').textContent); wrap = make('div', 'music-case'); wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', words.name); cv = make('canvas', '', wrap); g = cv.getContext('2d');
    const box = make('button', 'music-case__box', wrap), card = make('div', 'music-case__card', wrap), line = make('p', '', card), name = make('span', '', line), stop = make('button', '', line), row = make('div', 'music-case__records', card);
    box.title = words.hold; box.setAttribute('aria-label', words.stop); handle(box); name.dataset.musicName = ''; stop.textContent = words.quiet; stop.onclick = () => root.MusicBox.stop(); size(); document.body.append(wrap); stand(); addEventListener('resize', () => { size(); stand(); if (!timer) paint(); });
    // The sleeves, to choose from. A record looks out of each, further when it is pointed at; the sleeve of the one that is on is empty.
    SONGS.forEach((s, k) => {
      const b = make('button', '', row), o = { b, out: .5, to: .5 }; b.title = words.songs[s.id]; b.setAttribute('aria-label', words.songs[s.id]);
      o.s = new Fine(make('canvas', '', b), (p, t, q) => { if (q.live) { o.out += (o.to - o.out) * (1 - Math.exp(-q.dt * 16)); if (Math.abs(o.to - o.out) < .01) { o.out = o.to; q.stop(); } } for (const G of [p.A, p.B]) { G.scale(Q, Q); G.translate(20, 50); } C.sleeve(p, 36, hue(k), ground(k), o.out); });
      o.s.gap = 30; o.s.keen = true; sleeves.push(o); b.onpointerenter = () => pull(o, .85); b.onpointerleave = () => pull(o, k === kind ? 0 : .5); b.onclick = () => root.MusicBox.play(k);
    });
  }
  const pull = (o, v) => { o.to = v; if (K.still.matches) { o.out = v; o.s.paint(); } else o.s.play(); }, mark = () => sleeves.forEach((o, k) => { o.b.setAttribute('aria-current', k === kind); pull(o, k === kind ? 0 : .5); }), held = () => wrap.matches(`:is(${matchMedia('(hover: hover)').matches ? ':hover, ' : ''}:has(:focus-visible))`);
  const say = (ms, after = 0) => { clearTimeout(say.t); say.t = setTimeout(() => { wrap.classList.add('is-new'); say.t = setTimeout(() => wrap.classList.remove('is-new'), ms); }, after); };
  const Theatre = root.Theatre = {
    // It opens with record k on: wound up as it comes, the lid goes up, the two stand up on the record and wait for the needle.
    // going: there was music on the page before, so it is simply there. Seconds until the needle may come down.
    raise(k, going) {
      build(); const there = !wrap.hidden && V.lid > .9; clearTimeout(closing); wrap.hidden = false; wrap.classList.remove('is-off'); drop('rise', 'lid', 'spin', 'folk', 'arm', 'up', 'bow', 'wind'); const other = there && !going && k !== kind; if (!other) was = kind = k; mark(); end = null; if (!going) say(there ? 5000 : 8000, there ? 0 : 1000); air.length = 0; stuck = 0; V.bow = 0;
      if (K.still.matches) { set({ rise: 1, lid: 1, arm: 118, up: 0, folk: 1, flip: 0 }); was = kind = k; mark(); paint(); return 0; } live(true);
      if (going) { set({ rise: .4, lid: 1, arm: 118, up: 0, spin: 1, folk: 1, flip: 0 }); to('rise', 1, 260, 0, slow); return 0; }
      if (there) { set({ rise: 1, lid: 1, folk: 1 }); to('spin', 1, 300); return other ? Theatre.swap(k) : 0; }
      V.wind = 0; to('wind', 7, 1000); to('rise', 1, 420, 0, E.back); to('lid', 1, 760, 340, swing); to('spin', 1, 600, 800); to('folk', 1, 380, 900, E.back); return 1;
    },
    // The needle comes down, `after` seconds from now at the soonest. Seconds until it is down.
    needle(after) { if (!wrap || wrap.hidden || K.still.matches) return .15; const a = Math.max(0, after) * 1000, d = 500; to('up', 9, 150, a); to('arm', 118, d - 260, a + 110); to('up', 0, 130, a + d - 130); return (a + d) / 1000 + .02; },
    // Another record: the arm goes up, the two jump, the record turns over under them. Seconds until the needle may come down.
    swap(k) { if (!wrap || wrap.hidden) return 0; if (K.still.matches) { was = kind = k; mark(); paint(); return 0; } was = kind; kind = k; mark(); say(5000); drop('arm', 'up', 'flip', 'jump'); V.flip = 0; to('up', 9, 130); to('arm', 98, 200, 90); to('jump', 1, 470, 250, hill); to('flip', 1, 470, 250); setTimeout(() => { was = kind; set({ flip: 0 }); }, 760); return .56; },
    // A film speaks: the arm waits above the record.
    rest(yes) { if (!wrap || wrap.hidden) return; drop('up'); to('up', yes ? 11 : 0, 200); if (K.still.matches) paint(); },
    // The arm goes home, the record runs down to where the two stand side by side, and they take a bow; then the lid shuts, unless somebody is choosing another one.
    lower(at = 2600) {
      if (!wrap || wrap.hidden) return; wrap.classList.add('is-off'); clearTimeout(closing); if (K.still.matches) { closing = setTimeout(() => { wrap.hidden = true; }, at); return; } drop('up', 'arm', 'spin', 'skip'); to('up', 9, 120); to('arm', 88, 300, 90); to('up', 0, 120, 390); V.spin = 0; end = Math.ceil((turned + .5) / Math.PI + .15) * Math.PI - .5; to('bow', 1, 900, 700, hill); if (at > 1000) say(at);
      const shut = () => { if (held() && at > 1000) { closing = setTimeout(shut, 900); return; } to('folk', 0, 240); to('lid', 0, 520, 200, u => u ** 2.4); to('rise', 0, 340, 880, u => u * u); closing = setTimeout(() => { wrap.hidden = true; live(false); }, 1260); }; closing = setTimeout(shut, at);
    },
  };
})(window);
