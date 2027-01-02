/*!
Required Notice: Copyright 2027 Yanjun Chen (https://yanjunchen.me)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
*/
// "Is your PO taken?" is a classroom. The name goes on the board, and every paper that gave itself that name stands up
// behind a desk. Below it the 26 chairs of one letter, the 676 seats of two, how the work has shifted, and the 27 worth knowing.
//   PO.mount(root, { lang, data, words, home, links: { page, c3, essay, file }, on })   data: data.json (tally.py), words: words.json
//   on('call', 'RPO') and on('copy', 'RPO') say what a visitor did; what the page does by itself is not told
// Needs crayon.js, cast/leads.js and page.js of Wonky Crayon before it. Nothing is drawn while nothing moves: every wake()
// runs the clock for a moment and then the page is still again.
(function (root) {
  'use strict';
  const K = root.Crayon, { E, clamp, hash } = K, ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], WOOD = { light: '#a5855c', dark: '#8a6f4d' }, CHALK = '#f3ecdf', HOT = '#e08a5e', FACE = '"ZCOOL KuaiLe", "PO Chalk", sans-serif';
  const GREEK = { α: 'ALPHA', β: 'BETA', γ: 'GAMMA', δ: 'DELTA', Δ: 'DELTA', ε: 'EPS', λ: 'LAMBDA', μ: 'MU', π: 'PI', Σ: 'SIGMA', σ: 'SIGMA', τ: 'TAU', φ: 'PHI', χ: 'CHI', ψ: 'PSI', ω: 'OMEGA', ℝ: 'R', '²': '2', '³': '3' };
  const key = n => [...n].map(c => GREEK[c] || c).join('').toUpperCase().replace(/[^A-Z0-9+]/g, ''); // the same rule as key() in tally.py
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), night = matchMedia('(prefers-color-scheme: dark)');
  const theme = () => document.documentElement.dataset.theme || (night.matches ? 'dark' : 'light');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function mount(at, { lang = 'en', data, words, home = 'https://yanjunchen.me/', links = {}, on = () => {} }) {
    const W = words[lang] || words.en, zh = lang === 'zh', east = zh || lang === 'ja', num = n => n.toLocaleString('en-US');
    const T = (k, v = {}) => W[k].replace(/\{(\w+)\}/g, (_, q) => v[q] ?? '');
    const tie = s => s.replace(/([\u3040-\u9fff]) (?=[0-9])/g, '$1\u00a0').replace(/([0-9]) (?=[\u3040-\u9fff])/g, '$1\u00a0'); // in a heading, no line ends between a number and the word it counts (27 / 个)
    const sub1 = lang === 'en' ? '' : lang + '/'; // where this language lives on the site
    const arxiv = id => `https://arxiv.org/abs/${id}`, year = id => 2000 + +id.slice(0, 2);

    // ---------- Who is called what ----------
    const book = new Map(), old = new Map();
    for (const r of data.rows) { const k = key(r[1]); (book.get(k) || book.set(k, []).get(k)).push(r); }
    for (const r of data.old) { const k = key(r[1]); (old.get(k) || old.set(k, []).get(k)).push(r); }
    for (const x of data.known) { const k = key(x.name); if (x.paper && !book.has(k) && !old.has(k)) old.set(k, [[x.paper, x.name, '', '', x.zh, x.en, -1]]); } // the grandparents
    const who = k => [...(old.get(k) || []), ...(book.get(k) || [])];
    const label = (r, all) => { // RPO: what the R is. Two that begin alike get one word more
      if (!r[2]) return r[1]; const cut = s => s.replace(/\s*(direct |group relative |proximal )*(policy|preference|proximal|prompt|process)?\s*optimi[sz]ation.*$/i, '').replace(/ (with|via|for|by|through|based on) .*$/i, '').trim(), t = cut(r[2]) || r[2];
      return all.filter(q => q[2] && cut(q[2]).toLowerCase() === t.toLowerCase()).length > 1 ? r[2].replace(/\s*optimi[sz]ation.*$/i, '') : t;
    };
    const names = L => { const a = L.slice(0, 4), more = L.length > 4; return east ? a.join('、') + (more ? zh ? ' 等框架' : ' など' : ' ') : a.length < 2 ? a[0] : more ? a.join(', ') + ' and others' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
    const distinct = all => new Set(all.map(r => r[2] ? r[2].toLowerCase().replace(/[^a-z]/g, '').replace('optimisation', 'optimization') : r[0])).size;

    // ---------- The page ----------
    at.classList.add('po'); at.innerHTML = '';
    const room = el('section', 'po-room'), head = el('div', 'po-head', `<h1>${T('title')}</h1><p class="po-lede">${T('lede', { papers: num(data.papers) })}</p>`);
    const stage = el('div', 'po-stage'), cv = el('canvas'), desk = el('div', 'po-desks'), cw = el('canvas'), tags = el('div', 'po-tags'), board = el('div', 'po-board', `<span>${T('hint')}</span>`), field = el('label', 'po-field', `<span class="po-hide">${T('field')}</span>`), box = el('input');
    Object.assign(box, { type: 'text', maxLength: 16, autocomplete: 'off', spellcheck: false, placeholder: '' }); box.setAttribute('autocapitalize', 'characters'); box.setAttribute('aria-label', T('hint')); field.append(box); stage.append(board, cv, field); desk.append(cw, tags);
    const say = el('div', 'po-say'), verdict = el('p', 'po-verdict'), sub = el('p', 'po-sub'); verdict.setAttribute('aria-live', 'polite'); say.append(verdict, sub);
    const chips = el('div', 'po-chips'), list = el('details', 'po-list'); room.append(head, stage, say, desk, chips, list); at.append(room);
    const chip = (t, go, cls = '') => { const b = el('button', 'po-chip ' + cls, esc(t)); b.type = 'button'; b.onclick = go; return b; };

    // ---------- The clock ----------
    let raf = 0, until = 0, t0 = -1e9; const wake = s => { until = Math.max(until, performance.now() + s * 1000); if (!raf) raf = requestAnimationFrame(tick); };
    function tick(now) { raf = 0; if (!K.studio.ready()) { raf = requestAnimationFrame(tick); return; } paint(now); if (now < until && !calm.matches) raf = requestAnimationFrame(tick); }
    const sheet = (c, w, h) => { const r = Math.min(devicePixelRatio || 1, 2), X = Math.round(w * r), Y = Math.round(h * r); if (c.width !== X || c.height !== Y) { c.width = X; c.height = Y; c.style.height = h + 'px'; } return { g: c.getContext('2d'), w: X, h: Y, r, ink: K.INKS[theme()] }; };
    const both = (p, fn) => { for (const g of [p.A, p.B]) g.save(); fn(); p.A.restore(); p.B.restore(); };
    const wood = () => WOOD[theme()], box4 = (p, x0, y0, x1, y1, w, col, s = 1) => { p.bar([x0 - w / 2, y0], [x1 + w / 2, y0 + 1], w, col, { seed: s }); p.bar([x0 - w / 2, y1], [x1 + w / 2, y1 - 1], w, col, { seed: s + 1 }); p.bar([x0, y0], [x0 + 1, y1], w, col, { seed: s + 2 }); p.bar([x1, y0], [x1 - 1, y1], w, col, { seed: s + 3 }); };
    const chair = (p, x, y, w, col, s) => { const h = w * .74, g = { on: p.B }; p.bar([x - w * .38, y], [x - w * .34, y - h], w * .12, col, { ...g, seed: s }); p.bar([x + w * .38, y], [x + w * .34, y - h], w * .12, col, { ...g, seed: s + 1 }); p.bar([x - w * .48, y - h], [x + w * .48, y - h], w * .15, col, { ...g, seed: s + 2 }); p.bar([x - w * .42, y - h], [x - w * .45, y - h - w * .86], w * .12, col, { ...g, seed: s + 3 }); };

    const ground = (p, a, b, y) => p.path([[a, y], [b, y]], 4.2, p.C.line); // without the short strokes of p.flat: there are words under it

    // ---------- The classroom ----------
    let now = { k: '', all: [] }, pointer = null, G = null;
    const plan = () => { // where the board, the desks and the one who calls are
      const w = stage.clientWidth, small = w < 640, n = now.all.length || 1, bh = small ? 124 : 176, cols = small ? (n < 5 ? Math.min(n, 2) : 3) : n < 7 ? n : Math.min(w > 860 ? 6 : 5, Math.ceil(n / 2)), rows = Math.ceil(n / cols);
      const r = n === 1 ? 62 : n === 2 ? 50 : n < 5 ? (small ? 32 : 42) : n < 7 ? (small ? 25 : 36) : small ? 21 : n < 13 ? 30 : 25, rh = r * 2 + (small ? 76 : 78), need = rows * rh + 6, room = Math.max(need, small ? 250 : 320), top = (room - need) / 2;
      const seat = now.all.map((_, i) => { const row = Math.floor(i / cols), m = Math.min(cols, n - row * cols), cw = Math.min(w / cols, 300); return { x: w / 2 + (i - row * cols - (m - 1) / 2) * cw, y: top + row * rh + r * 2 + 12, cw }; });
      return { w, top: bh + 28, h: room, small, board: [8, 8, w - (small ? 92 : 150), bh], r, seat };
    };
    const type = () => { const [x0, y0, x1, y1] = G.board, s = Math.min((y1 - y0) * .76, (x1 - x0 - 36) / (Math.max(1, box.value.length) + 2) / .68); return { s, base: (y0 + y1) / 2 + s * .33 - 6, mid: (x0 + x1) / 2 }; };
    function paint(t) {
      if (!G) return; const S = sheet(cv, G.w, G.top), dt = (t - t0) / 1000, still = calm.matches, boil = still ? 0 : Math.floor(t / 125) % 6, none = !now.all.length && now.k;
      K.studio(S, p => {
        const [x0, y0, x1, y1] = G.board, C = p.C, wd = wood(); box4(p, x0, y0, x1, y1, 9, wd, 3);
        // the name, in chalk: the letters are the visitor's, PO is always there
        const q = type(), a = box.value.toUpperCase(), g = p.A; g.font = `${q.s}px ${FACE}`; g.textAlign = 'left'; const wa = g.measureText(a || ' ').width, wb = g.measureText('PO').width, gap = q.s * .05, X = q.mid - (wa + gap + wb) / 2;
        g.fillStyle = CHALK; g.fillText(a, X, q.base); g.fillStyle = HOT; g.fillText('PO', X + wa + gap, q.base); if (!a) p.bar([X - q.s * .5, q.base + 4], [X + wa, q.base + 2], 6, CHALK, { seed: 4 });
        G.text = { x: X, w: wa, s: q.s, base: q.base };
        // the one who calls
        const h = G.small ? 84 : 122, tx = G.w - (G.small ? 48 : 72), ty = y1 + 16, lift = still ? 0 : Math.max(0, Math.sin(clamp(dt / .5) * Math.PI));
        p.ren({ x: tx, y: ty, h, dir: -1, arms: none ? .84 : .7 + .1 * lift, up: none ? .55 : .1 + .7 * lift, look: none ? [0, .2] : [-1, .4], col: C.hot }); ground(p, tx - h * .6, tx + h * .58, ty + 5);
      }, boil);
      K.studio(sheet(cw, G.w, G.h), p => { // the class
        const wd = wood(), C = p.C;
        if (none) { const x = G.w / 2, y = G.h * .7, w = 96; ground(p, x - 130, x + 130, y + 5); chair(p, x, y, w, C.hot, 3); }
        G.seat.forEach((s, i) => {
          const r = G.r, u = still ? 1 : clamp((dt - .1 - i * Math.min(.06, .9 / G.seat.length)) / .42), up = u <= 0 ? 0 : E.back(u), dw = Math.min(s.cw * .62, r * 3.4), x = s.x + (hash(i * 3.1) - .5) * r * .4, y = s.y - r * 2.1 * up + r * 1.05;
          if (u > 0) both(p, () => { for (const g of [p.A, p.B]) { g.beginPath(); g.rect(s.x - s.cw, s.y - r * 3.4, s.cw * 2, r * 3.4 - 2); g.clip(); } const d = pointer ? [pointer[0] - x, pointer[1] - y] : [G.w - 60 - x, -170 - y], l = Math.hypot(...d) || 1; p.agent(x, y, r, { look: [d[0] / l, d[1] / l * .8], blink: !still && dt > 1.2 && hash(Math.floor(t / 170) * 1.7 + i * 9.3) > .985 }); });
          p.bar([s.x - dw / 2, s.y + 2], [s.x + dw / 2, s.y - 1], r * .3 + 2, wd, { seed: i + 2, on: p.B }); for (const d of [-1, 1]) p.bar([s.x + d * dw * .42, s.y + 4], [s.x + d * dw * .44, s.y + 14], 5, wd, { seed: i + 7 + d, on: p.B });
        });
      }, boil);
      box.style.cssText = `left:${G.text.x}px;width:${G.text.w + 14}px;top:${G.text.base - G.text.s * .98}px;height:${G.text.s * 1.25}px;font-size:${G.text.s}px`;
    }
    const lay = () => { // the names under the desks are ordinary links
      G = plan(); stage.style.height = G.top + 'px'; desk.style.height = G.h + 'px'; tags.innerHTML = ''; const [x0, y0, x1, y1] = G.board; board.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
      now.all.forEach((r, i) => { const s = G.seat[i], a = el('a', 'po-tag'), t = label(r, now.all), one = now.all.length === 1; a.href = arxiv(r[0]); a.target = '_blank'; a.rel = 'noopener'; a.title = `${r[2] || r[1]} (${year(r[0])})`; a.innerHTML = `<b><i>${esc(t[0])}</i>${esc(one && r[2] ? r[2].slice(1) : t.slice(1))}</b><small>${year(r[0])}</small>`;
        if (Math.max(...t.split(/[ -]/).map(x => x.length)) > (G.small ? 14 : 20)) a.classList.add('po-tag--long');
        a.style.cssText = `left:${s.x - s.cw / 2}px;top:${s.y + 17}px;width:${s.cw}px;--d:${calm.matches ? 0 : .18 + i * Math.min(.06, .9 / now.all.length)}s`; tags.append(a); });
      if (!now.all.length && now.k) { const a = el('span', 'po-tag po-tag--free', `<b>${T('empty')}</b>`); a.style.cssText = `left:0;width:${G.w}px;top:${G.h * .7 + 16}px`; tags.append(a); }
    };

    // ---------- Calling a name ----------
    const near = k => { // one letter added, dropped or changed
      const s = k.slice(0, -2), out = new Set(), has = x => book.has(x + 'PO') || old.has(x + 'PO'); for (let i = 0; i <= s.length; i++) { for (const c of ABC) { const a = s.slice(0, i) + c + s.slice(i), b = s.slice(0, i) + c + s.slice(i + 1); if (has(a)) out.add(a + 'PO'); if (i < s.length && has(b)) out.add(b + 'PO'); } const d = s.slice(0, i) + s.slice(i + 1); if (d && has(d)) out.add(d + 'PO'); }
      out.delete(k); return [...out].sort((a, b) => who(b).length - who(a).length); };
    const spare = k => { const s = k.slice(0, -2), out = []; for (let i = 0; i < 60 && out.length < 3; i++) { const c = ABC[Math.floor(hash(i * 7.1 + s.length * 3 + s.charCodeAt(0)) * 26)], x = (s.length < 2 ? s + c : s.slice(0, -1) + c) + 'PO'; if (!who(x).length && !out.includes(x)) out.push(x); } return out; };
    const shown = k => { const n = {}; for (const r of who(k)) n[r[1]] = (n[r[1]] || 0) + 1; const [best] = Object.entries(n).sort((a, b) => b[1] - a[1] || (b[0] === k) - (a[0] === k)); return best && best[0].length < 20 ? best[0] : k; }; // as most of them write it
    function call(raw, o = {}) {
      let s = raw.trim(); if (s.length > 2 && /po$/i.test(s)) s = s.slice(0, -2); const k = key(s) ? key(s) + 'PO' : ''; if (!o.typed) box.value = s;
      const all = k ? who(k) : []; now = { k, all }; t0 = performance.now(); lay(); wake(2.6);
      const n = all.length, name = k ? shown(k) : '', fw = k && data.frameworks[k], grand = { PPO: 1, DPO: 1, GRPO: 1 }[k];
      const m = k ? (book.get(k) || []).length : 0, sorts = distinct(all), kinds = n < 2 ? '' : sorts === n ? T('apart') : sorts > 1 ? T('kinds', { d: sorts }) : '';
      verdict.textContent = tie(!k ? T('hint') : !n ? T('free', { name: k }) : grand ? T('grand', { name }) : n === 1 ? T(m ? 'once' : 'oldOnly', { name }) : !m ? T('oldOnly', { name }) : m === n ? T('many', { name, n }) : T('manyOld', { name, n, m }));
      const one = n === 1 && (zh ? all[0][4] : all[0][5]) || ''; sub.innerHTML = !k ? '' : !n ? `${T('freeSub')} <a href="https://arxiv.org/search/?query=${encodeURIComponent(k)}&searchtype=abstract" target="_blank" rel="noopener">${T('check')}</a>` : [kinds, one && esc(one) + (/[。.]$/.test(one) ? '' : zh ? '。' : '.'), fw && T(n > 1 ? 'inUseMany' : 'inUse', { fw: names(fw[1]) })].filter(Boolean).join(zh ? '' : ' ');
      chips.innerHTML = ''; const row = (t, L) => { if (!L.length) return; const d = el('div', 'po-row', `<span>${t}</span>`); L.forEach(x => d.append(chip(x, () => call(x)))); chips.append(d); };
      if (k) { row(T('near'), near(k).slice(0, 5).map(shown)); if (n) row(T('spare'), spare(k)); }
      const d = el('div', 'po-row'); d.append(chip(T('anyone'), () => { const a = [...book.keys()].filter(x => x.length < 9); call(shown(a[Math.floor(Math.random() * a.length)])); }, 'po-chip--go'));
      if (k) { const c = chip(T('share'), async () => { const t = (n ? T('shareText', { name, n }) : T('shareFree', { name: k })) + ` ${(links.page || location.href.split('#')[0])}#${k}`; on('copy', k); try { await navigator.clipboard.writeText(t); c.textContent = T('shared'); setTimeout(() => { c.textContent = T('share'); }, 1600); } catch (e) { const i = el('input', 'po-copy'); i.value = t; i.readOnly = true; i.setAttribute('aria-label', T('share')); c.replaceWith(i); i.select(); } }, 'po-chip--go'); d.append(c); } chips.append(d);
      list.hidden = n < 2; if (n > 1) list.innerHTML = `<summary>${T('list')}</summary><ol>${all.map(r => `<li><a href="${arxiv(r[0])}" target="_blank" rel="noopener">${esc(r[2] || r[1])}</a> <small>${year(r[0])}${r[6] > 0 ? (zh ? '，' : ', ') + T('cited', { n: num(r[6]) }) : ''}</small><br>${esc(zh ? r[4] : r[5])}</li>`).join('')}</ol>`;
      if (k && !o.quiet) on('call', k);
      if (k && !o.quiet) try { history.replaceState(null, '', '#' + k); } catch (e) { /* a page inside a frame may not */ }
    }
    let wait = 0; box.addEventListener('input', () => { touched = true; clearTimeout(wait); wake(.4); wait = setTimeout(() => call(box.value, { typed: true }), 160); });
    box.addEventListener('focus', () => box.select()); box.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(wait); call(box.value, { typed: true }); } });
    room.addEventListener('pointermove', e => { const b = cw.getBoundingClientRect(); pointer = [e.clientX - b.left, e.clientY - b.top]; wake(.25); }); room.addEventListener('pointerleave', () => { pointer = null; wake(.1); });
    stage.addEventListener('click', e => { if (e.target === cv) box.focus(); });
    const up = k => { call(k); room.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); };

    // ---------- One letter: 26 chairs ----------
    const part = (h, p, cls) => { const s = el('section', 'po-part ' + cls, `<h2>${tie(h)}</h2><p>${p}</p>`), c = el('canvas'), f = el('div', 'po-fig'), o = el('p', 'po-read'); f.append(c); s.append(f, o); at.append(s); return { s, c, f, o }; };
    const redraw = [], free1 = ABC.filter(c => !who(c + 'PO').length), c1 = part(T('h1', { n: free1.length }), T('p1'), 'po-chairs'); let hover1 = '';
    const chairs = () => {
      const w = c1.f.clientWidth, per = w < 640 ? 13 : 26, s = w / per, r = Math.min(s * .4, 15), step = r * 1.74, most = Math.max(...ABC.map(c => who(c + 'PO').length)), rh = most * step + s * .9 + 52, H = rh * 26 / per + 8; c1.geo = { per, s, rh };
      K.studio(sheet(c1.c, w, H), p => { const C = p.C, wd = wood(); for (let k = 0; k < 26 / per; k++) ground(p, 4, w - 4, rh * (k + 1) - 30);
        ABC.forEach((c, i) => { const x = s * (i % per + .5), y = rh * (Math.floor(i / per) + 1) - 34, n = who(c + 'PO').length, hot = hover1 === c; chair(p, x, y, s * .84, n ? wd : C.hot, i * 5 + 3);
          for (let j = 0; j < n; j++) { const q = hash(i * 11 + 2 + j * 3.7) - .5, m = Math.min(1, j / 8); p.agent(x + q * r * (.16 + .34 * m), y - s * .68 - r - j * step - (hot ? 3 + j * .6 : 0), r, { look: [q * 1.6, hot ? .6 : -.3], blink: hash(i * 22 + j * 5.1) > .9 }); }
          const g = p.B; g.font = `700 ${Math.min(17, s * .5)}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.fillStyle = n ? hot ? C.hot : C.body : C.hot; g.fillText(c, x, y + 26); }); });
    };
    const at1 = e => { const b = c1.c.getBoundingClientRect(), g = c1.geo; return ABC[Math.floor((e.clientX - b.left) / g.s) + Math.floor((e.clientY - b.top) / g.rh) * g.per]; };
    const read = (o, k) => { const n = who(k).length; o.textContent = !n ? T('cellFree', { name: k }) : n === 1 ? T('cellOnce', { name: k }) : T('cellTaken', { name: k, n }); };
    c1.c.addEventListener('pointermove', e => { const c = at1(e); if (c && c !== hover1) { hover1 = c; read(c1.o, c + 'PO'); chairs(); } }); c1.c.addEventListener('pointerleave', () => { hover1 = ''; c1.o.textContent = ''; chairs(); }); c1.c.addEventListener('click', e => { const c = at1(e); if (c) up(c + 'PO'); }); redraw.push(chairs);

    // ---------- Two letters: 676 seats ----------
    const pairs = ABC.flatMap(a => ABC.map(b => a + b)), used2 = pairs.filter(x => who(x + 'PO').length).length, c2 = part(T('h2', { n: 676 - used2 }), T('p2'), 'po-seats'); let hover2 = -1;
    const seats = () => {
      const w = c2.f.clientWidth, m = w < 640 ? 15 : 24, s = (w - m) / 26, H = m + s * 26 * (w < 640 ? 1 : .74), v = (H - m) / 26; c2.geo = { m, s, v };
      K.studio(sheet(c2.c, w, H), p => { const C = p.C, g = p.B; g.font = `700 ${w < 640 ? 9 : 13}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        ABC.forEach((c, i) => { g.fillStyle = hover2 >= 0 && hover2 % 26 === i ? C.hot : C.line; g.fillText(c, m + s * (i + .5), m / 2); g.fillStyle = hover2 >= 0 && Math.floor(hover2 / 26) === i ? C.hot : C.line; g.fillText(c, m / 2, m + v * (i + .5)); }); g.textBaseline = 'alphabetic';
        pairs.forEach((q, i) => { const n = who(q + 'PO').length, x = m + s * (i % 26 + .5), y = m + v * (Math.floor(i / 26) + .5), R = Math.min(s, v) * .5, hot = i === hover2; if (n) { const r = R * (.42 + .58 * Math.min(1, Math.sqrt(n / 14))); r > 6 ? p.agent(x, y, r, { look: [hash(i) - .5, hash(i * 3) - .5], eyes: 1 }) : p.dot(x, y, r, C.agent, p.B); if (hot) { g.strokeStyle = C.hot; g.lineWidth = 2; g.beginPath(); g.arc(x, y, R + 1, 0, 7); g.stroke(); } } else p.dot(x, y, hot ? R * .7 : Math.max(1, R * .16), hot ? C.hot : C.faint, p.B); }); });
    };
    const at2 = e => { const b = c2.c.getBoundingClientRect(), g = c2.geo, i = Math.floor((e.clientX - b.left - g.m) / g.s), j = Math.floor((e.clientY - b.top - g.m) / g.v); return i >= 0 && i < 26 && j >= 0 && j < 26 ? j * 26 + i : -1; };
    c2.c.addEventListener('pointermove', e => { const i = at2(e); if (i !== hover2) { hover2 = i; i >= 0 ? read(c2.o, pairs[i] + 'PO') : c2.o.textContent = ''; seats(); } }); c2.c.addEventListener('pointerleave', () => { hover2 = -1; c2.o.textContent = ''; seats(); }); c2.c.addEventListener('click', e => { const i = at2(e); if (i >= 0) up(pairs[i] + 'PO'); }); redraw.push(seats);

    // ---------- What they fix ----------
    const tr = data.trend, N = tr.half.length, rd = v => Math.round(v), c3 = part(T('h3'), T('p3', { a: rd(tr.credit[0]), b: rd(tr.credit[N - 1]), c: rd(tr.pairs[0]), d: rd(tr.pairs[N - 1]) }), 'po-shift'), notes = el('div', 'po-notes'); c3.f.append(notes); c3.o.innerHTML = T('mine', { c3: links.c3 || arxiv('2603.06859'), essay: links.essay || home + sub1 + 'blog/2026/credit-assignment-outdated/' });
    const shift = () => {
      const w = c3.f.clientWidth, small = w < 640, H = small ? 300 : 380, x = i => (small ? 30 : 60) + (w - (small ? 70 : 130)) * i / (N - 1), y = v => H - 56 - v * (H - 120) / 50;
      K.studio(sheet(c3.c, w, H), p => { const C = p.C; ground(p, 6, w - 6, H - 44); for (const [v, c, q, sd] of [[tr.pairs, C.line, small ? 7 : 10, 3], [tr.credit, C.hot, small ? 11 : 15, 11]]) for (let i = 1; i < N; i++) p.bar([x(i - 1), y(v[i - 1])], [x(i), y(v[i])], q, c, { seed: sd + i }); const r = small ? 15 : 22; p.agent(x(N - 1), y(tr.credit[N - 1]) - r - 5, r, { look: [-.7, .5] }); });
      notes.innerHTML = ''; const put = (t, X, Y, cls) => { const s = el('span', cls, t); s.style.cssText = `left:${X}px;top:${Y}px`; notes.append(s); };
      tr.half.forEach((h, i) => put(small ? `${h.slice(2, 4)}${h[4] === '上' ? 'a' : 'b'}` : W.half[h[4] === '上' ? 0 : 1].replace('{y}', h.slice(0, 4)), x(i), H - 30, 'po-x')); const L = N - 1, r = small ? 15 : 22;
      put(rd(tr.pairs[0]) + '%', x(0) + 8, y(tr.pairs[0]) - 32, 'po-soft'); put(rd(tr.pairs[L]) + '%', x(L), y(tr.pairs[L]) + 10, 'po-soft'); put(rd(tr.credit[0]) + '%', x(0) + 4, y(tr.credit[0]) - 36, 'po-hot'); put(rd(tr.credit[L]) + '%', x(L), y(tr.credit[L]) - r * 2 - 42, 'po-hot po-big');
      put(T('pairs'), x(1) + (small ? 24 : 40), y(tr.pairs[1]) - 34, 'po-soft po-left'); small ? put(T('credit'), x(L - 2), y(tr.credit[L - 3]) + 14, 'po-hot') /* under both lines: between them there is no room for it */ : put(T('credit'), x(L - 1) - 90, y(tr.credit[L - 1]) - 62, 'po-hot');
    }; redraw.push(shift);

    // ---------- The ones worth knowing, and how it was done ----------
    const s4 = el('section', 'po-part po-known', `<h2>${tie(T('h4', { n: data.known.length }))}</h2><p>${T('p4')}</p><ol>${data.known.map(x => `<li><b class="po-n">${x.n}</b><button type="button" data-k="${esc(x.name)}">${esc(x.name)}</button><span>${esc(zh ? x.zh : x.en)}</span></li>`).join('')}</ol>`); at.append(s4);
    s4.addEventListener('click', e => { const k = e.target.dataset?.k; if (k) up(k); });
    at.append(el('section', 'po-part po-how', `<h2>${T('h5')}</h2><p>${T('how')}</p><p>${T('missing')}${links.file ? ` <a href="${links.file}" download>${T('data')}</a>` : ''}</p><p class="po-by">${T('by', { home: home + sub1 })}</p>`));

    // ---------- Keeping it right ----------
    let touched = false, wide = 0; const all = () => { G = null; lay(); wake(.1); const go = () => { if (!K.studio.ready()) return requestAnimationFrame(go); redraw.forEach(f => f()); }; go(); };
    new ResizeObserver(() => { if (at.clientWidth !== wide) { wide = at.clientWidth; all(); } }).observe(at); night.addEventListener('change', all); new MutationObserver(all).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const first = decodeURIComponent(location.hash.slice(1)); addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (h && key(h) !== now.k) call(h, { quiet: true }); });
    const ready = document.fonts?.load ? Promise.race([document.fonts.load(`80px ${FACE}`, 'RPO'), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
    call('', { quiet: true }); ready.then(() => { all(); if (!touched) setTimeout(() => { if (!touched) call(first || 'RPO', { quiet: true }); }, 350); });
    return { call, key };
  }
  root.PO = { mount, key };
})(window);
