/*!
Required Notice: Copyright 2026 Yanjun Chen (https://yanjunchen.me)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
*/
(function (root) {
  'use strict';
  root.NotBornYet = {
    async mount(host, opt = {}) {
      const WORD = await fetch(`${opt.base ?? './'}words_${opt.lang || 'zh'}.json`).then(r => r.json()), Crayon = root.Crayon, { ui, say, cue: heard, title, ...drawn } = WORD;
      const window = { SIZE: [1200, 960], SMALL: '"ZCOOL KuaiLe"', LANE: WORD.lane, GOAL: WORD.goal, SECS: s => WORD.secs.replace('{s}', s) };
      await document.fonts.load('100px "ZCOOL KuaiLe"', [...new Set(JSON.stringify(drawn) + 'z0123456789.')].join(''));
      const { clamp, lerp, mix: mix2, seg, E, hash, rng, bar, limb, dot, box, glyph, STRIDE } = Crayon;
const [W, H] = window.SIZE || [1080, 1920], FPS = 30;
const C = { ink: Crayon.INKS.dark.dark, cream: Crayon.INKS.dark.body, ochre: Crayon.INKS.dark.hot, blue: Crayon.INKS.dark.agent, dim: Crayon.INKS.dark.line, dim2: '#4a443b', dim3: '#38332c' };
const KAI = '"ZCOOL KuaiLe"';
const go = (t, a, b, from, to, e = E.io3) => lerp(from, to, e(seg(t, a, b)));
const ring = (t, t0, f = 3.2, d = 5) => t < t0 ? 0 : Math.exp(-(t - t0) * d) * Math.cos((t - t0) * f * 2 * Math.PI);
function keys(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const a = K[i - 1], b = K[i], u = (b[2] || E.io3)(seg(t, a[0], b[0])); return Array.isArray(a[1]) ? a[1].map((v, j) => lerp(v, b[1][j], u)) : lerp(a[1], b[1], u); }
  return K[K.length - 1][1];
}
const two = t => Math.floor(t * 15 + 1e-6) / 15;
const blinkAt = (t, seed = 1) => { const p = (t + hash(seed) * 3) % (2.6 + hash(seed + 3) * 1.6); return p < .10 ? 1 : 0; };
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: false }); };
const L = { bg: mk(), main: mk(), fine: mk(), text: mk() }, g = L.main, f = L.fine, b = L.bg;
const out = document.createElement('canvas'); out.width = W; out.height = H; out.id = 'out'; document.body.appendChild(out);
const gl = out.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false }), tex = {};
const FS = `#version 300 es
precision highp float;
uniform sampler2D uA,uB,uC,uT,uN; uniform vec2 uRes,uPan,uPanA,uSpot; uniform float uBoil,uDim; uniform vec3 uWA,uWB,uWC,uInk; out vec4 o;${Crayon.cray(Crayon.GRAIN.film)}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y), q=px+uPan, qa=px+uPanA;
  vec2 qr=mat2(.80,.60,-.60,.80)*qa; float f1=.5*fbm(qa*.0037)+.5*fbm(qr*.0053+9.), f2=n4(qa*.33).r, f3=n4(qa*.9+3.).g, f4=n4(vec2(qa.x*.012+qa.y*.16,qa.y*.012-qa.x*.16)).b;
  vec3 col=uInk*(1.+(f1-.5)*.62+(f2-.5)*.20+(f3-.5)*.20+smoothstep(.84,1.,f4)*.30);
  float v=length((px-uSpot)/vec2(uRes.x*.80,uRes.y*.60));
  col*=mix(1.34,.60,smoothstep(.10,1.25,v));
  vec4 a=cray(uA,px,qa,1.,uWA,uBoil); col=col*(1.-a.a)+a.rgb;
  vec4 b=cray(uB,px,q,1.,uWB,uBoil); col=col*(1.-b.a)+b.rgb;
  vec4 c=cray(uC,px,q,1.,uWC,uBoil); col=col*(1.-c.a)+c.rgb;
  col*=1.-uDim;
  vec4 t=texture(uT,px/uRes); col=col*(1.-t.a)+t.rgb;
  o=vec4(col,1.);
}`;
const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }')); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); gl.useProgram(P);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const U = n => gl.getUniformLocation(P, n);
{
  const unit = (i, name, wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap); gl.uniform1i(U(name), i); return t; };
  [['bg', 'uA'], ['main', 'uB'], ['fine', 'uC'], ['text', 'uT']].forEach(([k, name], i) => { tex[k] = unit(i, name, gl.CLAMP_TO_EDGE); });
  unit(4, 'uN', gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, Crayon.noise());
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mixHex = (p, q, u) => { const a = hex(p), c = hex(q); return `rgb(${a.map((v, i) => Math.round(lerp(v, c[i], clamp(u)) * 255)).join(',')})`; };
const TONE = i => ['#f3ecdf', '#e2d9c8', '#f3ecdf', '#d6ccb9'][Math.floor(hash(i * 1.7) * 4)];
function setCam(g, c, par = 1) {
  const z = Math.pow(c.z, par), r = c.r || 0, co = Math.cos(r) * z, si = Math.sin(r) * z, x = c.x * par, y = c.y * par, [ox, oy] = [W / 2 + (c.sx || 0), H / 2 + (c.sy || 0)];
  g.setTransform(co, si, -si, co, ox - (x * co - y * si), oy - (x * si + y * co));
}
const track = (fn, kf, t0, t1) => {
  const dt = 1 / 120, a = [], n = Math.ceil((t1 - t0) / dt); let v = fn(t0).slice(), s = v.map(() => 0);
  for (let i = 0; i <= n; i++) { const t = t0 + i * dt, p = fn(t), k = kf(t), w = Math.sqrt(k); v = v.map((q, j) => { s[j] += (k * (p[j] - q) - 2 * w * s[j]) * dt; return q + s[j] * dt; }); a.push(v.slice()); }
  return t => { const u = clamp((t - t0) / dt, 0, n), i = Math.min(n - 1, Math.floor(u)); return mix2(a[i], a[i + 1], u - i); };
};
const shake = (t, t0, A, q = 13, k = 7) => t < t0 ? [0, 0] : [A * Math.exp(-(t - t0) * k) * Math.sin((t - t0) * q * 6.28), A * Math.exp(-(t - t0) * k) * Math.cos((t - t0) * q * 5.1)];
const TR = window.TXT || null;
function tr(g, s, size, font) { if (!TR) return [s, size]; const r = TR[s]; if (!r) return [TR['¥'] ? s.replace('¥', TR['¥']) : s, size]; const [e, k] = Array.isArray(r) ? r : [r, 1.2]; g.font = `${size}px ${font}`; return [e, size * Math.min(1, k * g.measureText(s).width / g.measureText(e).width)]; }
function txt(g, s, x, y, size, col, o = {}) {
  g.save(); [s, size] = tr(g, s, size, o.font || KAI); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sc) g.scale(o.sc, o.sc * (o.sy ?? 1));
  g.font = `${o.wt || ''} ${size}px ${o.font || KAI}`; g.textAlign = o.al || 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = g.strokeStyle = col; g.lineWidth = o.lw ?? size * .012; g.lineJoin = 'round';
  if (o.lw !== 0) write(g, s, 'strokeText'); write(g, s, 'fillText'); g.restore();
}
function write(g, s, how) {
  if (!s.includes('9') || !g.font.includes('KuaiLe')) return g[how](s, 0, 0);
  const al = g.textAlign, z = parseFloat(g.font.match(/([\d.]+)px/)[1]), w = [...s].map(c => g.measureText(c).width), all = w.reduce((a, b) => a + b, 0); let x = al === 'center' ? -all / 2 : al === 'right' ? -all : 0; g.textAlign = 'center';
  [...s].forEach((c, i) => { const X = x + w[i] / 2; if (c === '9') nine(g, X, z, how); else g[how](c, X, 0); x += w[i]; }); g.textAlign = al;
}
function nine(g, x, z, how) {
  const edge = how === 'strokeText'; g.save(); g.lineWidth = z * .098 + (edge ? g.lineWidth : 0); if (!edge) g.strokeStyle = g.fillStyle; g.lineJoin = 'round'; g.lineCap = 'butt'; g.translate(x - z * .27, 0); g.beginPath();
  [[.18, -.67], [.07, -.43], [.38, -.35], [.46, -.63]].forEach(([a, b], i) => i ? g.lineTo(a * z, b * z) : g.moveTo(a * z, b * z)); g.closePath(); g.moveTo(.455 * z, -.60 * z); g.lineTo(.33 * z, .03 * z); g.stroke(); g.restore();
}
function label(s, x, y, z, u, col = C.cream) {
  if (u <= 0) return; const e = E.back(u); f.save(); [s, z] = tr(f, s, z, KAI); f.setTransform(1, 0, 0, 1, 0, 0); f.translate(x, y); f.scale(e, e); f.font = `${z}px ${KAI}`; f.textAlign = 'center'; f.lineJoin = 'round'; f.strokeStyle = C.ink; f.lineWidth = z * .40; write(f, s, 'strokeText'); f.restore();
  f.save(); f.setTransform(1, 0, 0, 1, 0, 0); txt(f, s, x, y, z, col, { sc: e }); f.restore();
}
function source(s, u, y = 1548) { if (u <= 0) return; const T = L.text; T.save(); T.setTransform(1, 0, 0, 1, 0, 0); T.globalAlpha = clamp(u); T.font = '900 38px "Noto Sans SC"'; s = TR?.[s] ?? s; T.textAlign = 'center'; T.lineJoin = 'round'; T.strokeStyle = C.ink; T.lineWidth = 14; T.strokeText(s, W / 2, y); T.fillStyle = '#d9cfbe'; T.fillText(s, W / 2, y); T.restore(); }
let CAP_Y = 1452, CAP_FONT = '"Noto Sans SC","Microsoft YaHei"';
function caption(g, s, u) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const y = CAP_Y, size = 58; g.font = `900 ${size}px ${CAP_FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const full = g.measureText(s).width; if (full > 960) g.font = `900 ${size * 960 / full}px ${CAP_FONT}`;
  const w = Math.min(full, 960) / 2 + 30, a = y - 66, b = y + 26, j = i => (hash(i + s.length) - .5) * 9;
  g.globalAlpha = u * .80; g.fillStyle = '#191613'; g.beginPath(); g.moveTo(W / 2 - w + j(1), a + j(2)); g.lineTo(W / 2 + w + j(3), a + j(4)); g.lineTo(W / 2 + w + j(5), b + j(6)); g.lineTo(W / 2 - w + j(7), b + j(8)); g.closePath(); g.fill();
  g.globalAlpha = u; g.fillStyle = C.cream; g.fillText(s, W / 2, y); g.restore();
}
const on = g => ({ g, fine: g === L.main ? L.fine : g, body: C.cream, eye: C.ink, agent: C.blue, size: Crayon.SIZE.film });
const ren = (g, o) => Crayon.ren(g && on(g), o.h * (o.z || 1) > 60 ? o : { ...o, eyes: 0 });
const agent = (g, x, y, r, o) => Crayon.agent(on(g), x, y, r, o);
function ground(cx, o0 = 0, col = C.dim) {
  const o = cx - o0, k0 = Math.floor((o - 1700) / 90); bar(g, [cx - 2000, 14], [cx + 2000, 10], 20, col, { seed: 7 });
  for (let i = 0; i < 40; i++) { const k = k0 + i, r = hash(k), y = 60 + 520 * hash(k + 50) * hash(k + 91) + 30, x = o0 + k * 90 + r * 60; bar(g, [x, y], [x - 60 - 70 * r, y + 46 + 40 * r], 13, C.dim3, { seed: k }); }
}
function practice(cx, cy, w, hh, p, col = C.dim, seed = 30) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - hh / 2, y1 = cy + hh / 2, A = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; A.forEach((a, i) => bar(g, a, A[(i + 1) % 4], 13, col, { seed: i + seed, p1: E.io2(clamp(p * 1.6 - i * .15)) }));
  const n = 15; for (let k = 0; k < n; k++) if (k / n < p * 1.4 - .4) { const u = k / n, e = u + .034; bar(g, [lerp(x0, x1, u), cy], [lerp(x0, x1, e), cy], 7, C.dim2); bar(g, [cx, lerp(y0, y1, u)], [cx, lerp(y0, y1, e)], 7, C.dim2); }
}
function scribble(x, y, R, p, t, col = C.dim) {
  const n = Math.floor(170 * p), k = Math.floor(t * 8) % 3 * .05; g.strokeStyle = col; g.lineWidth = 11 * R / 100; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i <= n; i++) { const a = i * .31, X = x + R * (1.0 * Math.sin(a * 1.0 + k) + .55 * Math.sin(a * 2.37 + 1.3)), Y = y + R * (.62 * Math.cos(a * 1.13) + .42 * Math.sin(a * 2.9 + k)); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
}
function iris(t, at, p, q, r = 60, col = C.blue) {
  const a = seg(t, at - .28, at), z = seg(t, at, at + .34); if (!((a > 0 && t < at) || (t >= at && z < 1))) return; f.save(); f.setTransform(1, 0, 0, 1, 0, 0); const e = E.io3(z); dot(f, t < at ? p[0] : lerp(p[0], q[0], e), t < at ? p[1] : lerp(p[1], q[1], e), t < at ? 1700 * E.in3(a) : lerp(1700, r, E.out3(z)), col); f.restore();
}
let FILM = null, TITLE = null; const pans = { a: [], b: [] };
function film(o) {
  FILM = o; let pa = [0, 0], pb = [0, 0], pc = null;
  for (let i = 0; i <= Math.ceil(o.dur * FPS) + 2; i++) { const c = o.cam(i / FPS); if (pc && !(o.cuts || []).some(x => Math.round(x * FPS) === i)) { const z = (c.z + pc.z) / 2, za = Math.pow(z, o.par ?? .5), p = o.par ?? .5; pb = [pb[0] + (c.x - pc.x) * z, pb[1] + (c.y - pc.y) * z]; pa = [pa[0] + (c.x - pc.x) * p * za, pa[1] + (c.y - pc.y) * p * za]; } pans.a.push(pa); pans.b.push(pb); pc = c; }
}
function renderAt(t) {
  const o = FILM, i = Math.min(pans.b.length - 1, Math.round(t * FPS)), c = o.cam(t), par = o.par ?? .5;
  for (const k in L) { L[k].setTransform(1, 0, 0, 1, 0, 0); L[k].clearRect(0, 0, W, H); }
  setCam(L.bg, c, par); setCam(L.main, c); setCam(L.fine, c);
  o.draw(t, c);
  if (TITLE) { TITLE.lines.forEach(([s, y, z, col, x = W / 2]) => label(s, x, y, z, 1, C[col] || col)); if (TITLE.also) { for (const k of [g, f, b]) k.setTransform(1, 0, 0, 1, 0, 0); TITLE.also(); } } else if (o.over) o.over(t, c);
  gl.viewport(0, 0, W, H); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  ['bg', 'main', 'fine', 'text'].forEach((k, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, L[k].canvas); });
  const wz = clamp(Math.pow(c.z, .8), .12, 1.5), w = o.wob ? o.wob(t) : 1, lay = o.layers ? o.layers(t) : {};
  gl.uniform2f(U('uRes'), W, H); gl.uniform2f(U('uPan'), ...pans.b[i]); gl.uniform2f(U('uPanA'), ...pans.a[i]); gl.uniform1f(U('uBoil'), Math.floor(t * 8) % 6 + (o.seed || 0));
  gl.uniform3f(U('uWA'), ...(lay.a || [4, 4, 1])); gl.uniform3f(U('uWB'), ...(lay.b || [5.2 * wz * w, 5.5 * Math.min(1, wz * 1.2), 1])); gl.uniform3f(U('uWC'), ...(lay.c || [1.6, 1.8, .9]));
  gl.uniform3f(U('uInk'), ...hex(o.ink ? o.ink(t) : C.ink)); gl.uniform2f(U('uSpot'), ...(o.spot ? o.spot(t) : [W / 2, H * .42])); gl.uniform1f(U('uDim'), o.dim ? o.dim(t) : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
window.cover = o => { const c0 = FILM.cam; FILM.cam = t => { const c = c0(t), z = c.z * (o.s ?? .8); return { ...c, x: c.x + (o.dx ?? 0) + (o.px ? (W / 2 - o.px) / z : 0), y: (H / 2 - (o.yg ?? 1330)) / z, z, sx: 0, sy: 0 }; }; TITLE = o; renderAt(o.t); TITLE = null; FILM.cam = c0; };
window.play = () => { let t0; const step = n => { t0 ??= n; renderAt((n - t0) / 1000 % FILM.dur); requestAnimationFrame(step); }; requestAnimationFrame(step); };
window.renderAt = renderAt;
//
const Talk = (() => {
  const REACT = .16, GAP = .35, strip = s => s.replace(/[\s，。？！、：；「」,.?!]/g, '');
  const chan = who => ({ who, id: null, pos: 0, src: null, t0: 0, then: null, marks: [] }), D = chan('dot'), Y = chan('you');
  const buf = {}, far = {}, ev = { line() {}, end() {}, press() {}, state() {} };
  let V = {}, bytes = null, ctx = null, bus = null, list = [], i = -1, gap = 0, held = null, todo = [], quiet = '', frozen = '', awake = false, ended = false, linger = 0, turn = null;
  async function load(base) { const [j, a] = await Promise.all([fetch(base + '.json').then(r => r.json()), fetch(base + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]); take(j); bytes = a; }
  function take(j, say) { V = j; for (const [id, c] of Object.entries(V)) { if (c.cut) { c.parts = c.cut.map(([t, text], k) => ({ t, text: say?.[id]?.[k] ?? text })); continue; } let n = 0; c.parts = c.text.split(/(?<=[，。？！、：]|[,.?!](?= ))/).filter(p => strip(p)).map(p => { const o = { text: p.replace(/[，。、：]$/, '').trim(), t: c.t[n] ?? 0 }; n += strip(p).length; return o; }); } }
  function open(other) {
    if (other) { ctx = other; bus = ctx.createGain(); bus.connect(ctx.destination); return; } if (ctx) { ctx.resume(); return; } if (navigator.audioSession) navigator.audioSession.type = 'playback';
    ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)({ sampleRate: 24000 }); bus = ctx.createGain(); bus.connect(ctx.destination); ctx.resume();
  }
  async function wake(late) {
    if (late) bytes = late; awake = true; if (!bytes) return; open();
    const ids = Object.keys(V).filter(id => V[id].n); for (let k = 0; k < ids.length; k += 6) await Promise.all(ids.slice(k, k + 6).map(async id => { const c = V[id]; buf[id] = await ctx.decodeAudioData(bytes.slice(c.at, c.at + c.n)); }));
  }
  const time = (id, sub) => { const c = V[id]; if (!sub || !c) return 0; const [a, b] = sub.includes('>') ? sub.split('>').map(strip) : ['', strip(sub)], k = c.s.indexOf(a + b); if (k < 0) { console.warn('台词里没有', id, sub); return 0; } return c.t[k + a.length]; };
  const level = ch => { if (!ch.id) return 0; const e = V[ch.id].env, k = Math.floor(ch.pos * 30); return k < e.length ? +e[k] / 9 : 0; };
  const loud = ch => ctx && bytes && V[ch.id].n;
  function say(ch, id, from = 0, then = null) { cut(ch); if (!V[id]) { then?.(); return; } ch.id = id; ch.pos = from; ch.then = then; ch.marks = []; far[id] = Math.max(far[id] ?? 0, from); if (loud(ch)) start(ch); }
  function start(ch) { if (!buf[ch.id]) return; const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = buf[ch.id]; s.connect(v); v.connect(bus); s.start(0, ch.pos); ch.src = s; ch.vol = v; ch.t0 = ctx.currentTime - ch.pos; }
  function cut(ch) {
    if (!ch.id) return null; const id = ch.id, p = V[id].parts.filter(p => p.t <= ch.pos).pop(); if (ch.src) { ch.vol.gain.setTargetAtTime(0, ctx.currentTime, .012); ch.src.stop(ctx.currentTime + .06); } ch.id = ch.src = ch.then = null; ch.marks = []; return { id, at: Math.max(0, (p?.t ?? 0) - .04) };
  }
  function run(ch, dt) {
    if (!ch.id) return; if (loud(ch)) { if (!ch.src) { start(ch); if (!ch.src) return; } ch.pos = ctx.currentTime - ch.t0; } else ch.pos += dt;
    far[ch.id] = Math.max(far[ch.id], ch.pos); while (ch.marks.length && ch.pos >= ch.marks[0].t) ch.marks.shift().fn(); if (ch.id && ch.pos >= V[ch.id].dur) { const then = ch.then; ch.id = ch.src = ch.then = null; ch.marks = []; then?.(); }
  }
  const main = (id, from = 0) => { ev.line(id); say(D, id, from, () => { gap = GAP; }); };
  const mine = q => q && q !== 'auto';
  const TRIP = 2.6; let slow = false, mail = [], carry = null, due = null;
  const slowly = yes => { slow = yes; mail = []; carry = due = null; set('', ''); };
  const split = (yes, on = 0, lines = yes ? ['k1', 'k2', 'k3'] : ['k4']) => { hold(); slowly(yes); todo = lines.map(a => () => say(D, a, 0, () => { gap = yes ? 1.6 : .3; })); linger = on ? 0 : 7; };
  const reply = o => { todo = (o.answer || []).map(a => () => say(D, a, 0, () => { gap = .02; })); if (todo.length) todo.push(() => { gap = .3; }); };
  function pump(dt) {
    if (carry) { carry.t += dt; if (carry.t < TRIP) return; const o = carry.o; carry = null; act(o); o.after?.(); reply(o); return; }
    if (D.id || Y.id) return; if (mail.length) { carry = { t: 0, o: mail.shift() }; return; } if (gap > 0) { gap -= dt; return; } if (todo.length) { todo.shift()(); return; }
    if (mine(quiet)) return; if (linger > 0) { linger -= dt; return; } if (held && !quiet) { const h = held; held = null; main(h.id, h.at); return; }
    if (i + 1 >= list.length) { if (!ended) { ended = true; ev.end(); } return; }
    const s = list[++i]; if (typeof s === 'string') main(s); else if (typeof s === 'number') gap = s; else s();
  }
  const hold = () => { const h = cut(D); if (h && list.includes(h.id)) held = h; };
  const set = (q, f) => { quiet = q; frozen = f; ev.state(); };
  let base = [], touched = false;
  function play(items, freely) { base = items; list = [...base]; turn = freely; i = -1; gap = .2; held = null; todo = []; ended = false; }
  function jump(id) { cut(D); cut(Y); todo = []; held = null; slowly(false); ended = touched = false; linger = 0; list = [...base]; const k = list.indexOf(id); for (const q of Object.keys(far)) if (list.indexOf(q) < 0 || list.indexOf(q) >= k) delete far[q]; i = k - 1; gap = .25; }
  const insert = items => list.splice(i + 1, 0, ...items);
  function hear(q, o = {}) {
    if (!awake) return; if (o.by !== 'auto') { touched = true; if (free()) linger = 7; } if (o.by !== 'auto' || o.meter) { ev.press(q); o = { ...o, t0: clock }; if (o.act && !frozen) due = clock; } if (slow) { mail.push(o.over ? { answer: ['k3'] } : o); say(Y, q); return; } if (o.over) { say(Y, q); return; }
    say(Y, q, 0, () => { gap = .1; o.after?.(); }); Y.marks.push({ t: REACT, fn: () => { hold(); reply(o); } });
    if (o.act) { Y.marks.push({ t: Math.max(REACT, time(q, o.at)), fn: () => act(o) }); Y.marks.sort((a, b) => a.t - b.t); }
  }
  const act = o => { if (!o.act) return; const held = frozen; due = null; o.act(); if (o.t0 != null && !held && tape.length) tape[tape.length - 1].did = clock - o.t0; };
  const mm = by => hear('p_mm', { over: true, by });
  const stop = (by, meter) => { if (quiet && frozen) set(by || 'you', by || 'you'); else hear('p_stop', { by, meter, act: () => set(by || 'you', by || 'you') }); };
  const shh = (by, meter) => { if (!quiet) hear('p_shh', { by, meter, act: () => set(by || 'you', frozen) }); };
  const still = () => { if (!frozen) hear('p_still', { act: () => set(quiet, 'you') }); };
  const go = (by, mum, line = 'r_go') => { if (quiet || frozen) hear('p_go', { by, answer: mum ? [] : [line], after: () => set('', '') }); };
  const ask = (q, answer, o = {}) => hear(q, { ...o, answer });
  const aside = (id, force) => { if (!D.id && !Y.id && (force || !quiet)) { say(D, id, 0, () => { gap = .3; }); return true; } };
  const free = () => !!turn && i >= list.indexOf(turn[0]) && i < list.indexOf(turn[1]);
  const TAPE = 300, tape = []; let clock = 0, acc = 0, ear = 0, eye = 0, mouth = 0, n = 0;
  function tick(dt, hands = 0, see = 0) {
    if (!awake) return; clock += dt; run(Y, dt); run(D, dt); pump(dt);
    ear = Math.max(ear * Math.exp(-dt * 9), level(Y)); eye = Math.max(eye * Math.exp(-dt * 4), see); mouth += (level(D) - mouth) * .6;
    for (acc += dt * 30; acc >= 1; acc--) { n++; const r = k => Math.abs(Math.sin(n * k) * Math.sin(n * k * 2.7 + 1)); tape.push([.10 + .10 * r(.31) + .8 * ear, .10 + .10 * r(.23) + .8 * eye, mouth, hands]); if (tape.length > TAPE) tape.shift(); }
  }
  const note = w => { if (tape.length) tape[tape.length - 1].w = w; };
  const passed = (id, sub, lead = 0) => { const k = list.indexOf(id); if (far[id] != null) return far[id] >= time(id, sub) - lead ? 1 : 0; return k >= 0 && k < i ? 2 : 0; };
  const said = ch => { if (!ch.id) return ''; const p = V[ch.id].parts.filter(p => p.t <= ch.pos + .06).pop() || V[ch.id].parts[0]; return p.text; };
  const ahead = (id, sub) => D.id === id ? time(id, sub) - D.pos : 99;
  return { get slow() { return slow; }, get trip() { return carry ? carry.t / TRIP : -1; }, get due() { return due == null ? -1 : clock - due; }, get touched() { return touched; }, set touched(v) { touched = v; }, slowly, split, insert, load, take, open, wake, play, jump, tick, set, hear, mm, stop, shh, still, go, ask, aside, note, passed, time, ahead, ev, tape, TAPE, D, Y, said, level,
    get quiet() { return quiet; }, get frozen() { return frozen; }, get awake() { return awake; }, get free() { return free(); }, get line() { return typeof list[i] === 'string' ? list[i] : list.slice(0, i + 1).reverse().find(s => typeof s === 'string'); }, get list() { return list; }, get mouth() { return mouth; }, get ctx() { return ctx; }, get bus() { return bus; }, get sound() { return !!bytes; }, get ended() { return ended; }, mute() { bytes = null; } };
})();
const spring = (v, k) => { let x = v, s = 0; return { get x() { return x; }, get v() { return s; }, set(n) { x = n; s = 0; }, to(goal, dt, kk = k) { for (let n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; n--;) { s += (kk * (goal - x) - 2 * Math.sqrt(kk) * s) * h; x += s * h; } return x; } }; };
let F = null;
let T = 0, real = 0, rate = 1, act = 0, work = 0, sight = 0, shook = -9, cur = 'hi', ptr = null, ptrAt = -9;
const cam = { x: spring(600, 8), z: spring(1, 8) }, hero = { x: spring(600, 26), y: spring(-76, 46), r: spring(72, 80), ex: spring(0, 160), ey: spring(.1, 160), up: 0, v: 0 }, you = { u: spring(0, 40), last: -9, words: '', since: -9, wave: -9 };
const cue = {}, fired = {};
function at(id, sub = '', lead = 0) { const k = id + '|' + sub + '|' + lead; if (cue[k] == null) { const p = Talk.passed(id, sub, lead); if (!p) return -1; cue[k] = p === 2 ? T - 99 : T; } return T - cue[k]; }
const ease = (id, sub, late = 0, d = .6, e = E.io2) => e(seg(at(id, sub), late, late + d)), hide = (id, sub, late = 0, d = .3) => 1 - E.in2(seg(at(id, sub), late, late + d));
function once(key, yes, fn) { if (yes && !fired[key]) { fired[key] = 1; fn(); } }
const busy = v => { work = Math.max(work, v); }, glance = v => { sight = Math.max(sight, v); }, hop = (v = 520) => { hero.v = v; }, thud = () => { shook = real; };
const Sfx = (() => {
  let hiss = null; const env = (v, t, a, d) => { v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(a, t + .004); v.gain.exponentialRampToValueAtTime(1e-4, t + d); };
  const tone = (f, a = .1, d = .2, type = 'sine', to = f, late = 0) => { const x = Talk.ctx; if (!x) return; const t = x.currentTime + late, o = x.createOscillator(), v = x.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); env(v, t, a, d); o.connect(v); v.connect(Talk.bus); o.start(t); o.stop(t + d + .02); };
  const rush = (lo, a = .1, d = .15, q = 1, late = 0) => { const x = Talk.ctx; if (!x) return; if (!hiss) { hiss = x.createBuffer(1, x.sampleRate, x.sampleRate); const c = hiss.getChannelData(0), r = rng(7); for (let i = 0; i < c.length; i++) c[i] = r() * 2 - 1; } const t = x.currentTime + late, s = x.createBufferSource(), b = x.createBiquadFilter(), v = x.createGain(); s.buffer = hiss; s.loop = true; b.type = 'bandpass'; b.frequency.value = lo; b.Q.value = q; env(v, t, a, d); s.connect(b); b.connect(v); v.connect(Talk.bus); s.start(t); s.stop(t + d + .02); };
  const mar = (m, late = 0, a = .13) => { const f = 440 * 2 ** ((m - 69) / 12); tone(f, a, .5, 'sine', f, late); tone(f * 3.93, a * .25, .12, 'sine', f * 3.93, late); };
  return { pop: (k = 0) => tone(420 + 90 * k, .07, .09, 'sine', 760 + 120 * k), tick: () => rush(3200, .05, .03, 2), draw: (d = .3) => rush(2300, .035, d, .7), chop: () => { rush(1500, .22, .09, .8); tone(190, .2, .12, 'triangle', 70); }, drop: () => tone(150, .16, .16, 'sine', 60), eat: (k = 0) => tone(300 + 25 * (k % 7), .05, .06, 'triangle', 180), whoosh: () => rush(700, .09, .45, .4), mar, bad: () => { tone(233, .07, .3, 'sawtooth', 220); tone(247, .07, .3, 'sawtooth', 233); } };
})();
const sfx = (k, ...a) => Sfx[k](...a);
const X = L.text; let org = 0;
const view = () => ({ x: cam.x.x, z: cam.z.x, y: -120 / cam.z.x }), onX = x => W / 2 + (x + org - cam.x.x) * cam.z.x, onY = y => GROUND + y * cam.z.x, GROUND = 600;
const big = (s, x, y, z, u, col = C.cream) => label(s, onX(x), onY(y), z * cam.z.x, u, col);
const wide = (s, z) => { f.font = `${z}px ${KAI}`; return f.measureText(s).width; };
const MONO = 'Consolas,"SFMono-Regular",Menlo,monospace', SMALL = window.SMALL || '"Noto Sans SC","Microsoft YaHei"';
function flat(s, x, y, z, col = '#d9cfbe', o = {}) { X.save(); X.font = `${window.SMALL ? '' : o.wt || 900} ${z}px ${o.mono ? MONO : SMALL}`; const w = o.keep ? X.measureText(s).width / 2 + 14 : 0; X.translate(o.keep ? clamp(x, w, W - w) : x, y); X.textAlign = o.al || 'center'; X.globalAlpha = clamp(o.u ?? 1); X.lineJoin = 'round'; X.strokeStyle = C.ink; X.lineWidth = z * (o.edge ?? .3); if (o.edge !== 0) write(X, s, 'strokeText'); X.fillStyle = col; write(X, s, 'fillText'); X.restore(); }
function sheet(k, x, y, w, h, o = {}) {
  k.save(); k.translate(x, y); k.rotate(o.rot || 0); if (o.sc != null) k.scale(o.sc, o.sc); k.fillStyle = o.col || C.cream; k.beginPath(); k.moveTo(-w / 2, -h / 2 + 3); k.lineTo(w / 2 - 2, -h / 2); k.lineTo(w / 2, h / 2 - 3); k.lineTo(-w / 2 + 3, h / 2); k.fill();
  const n = o.lines || 0, p = (o.u ?? 1) * n; for (let i = 0; i < n; i++) if (p > i) { const yy = -h / 2 + h * (i + 1) / (n + 1), l = w * (.72 - .22 * hash(i + n + (o.seed || 0))); bar(k, [-w * .38, yy], [-w * .38 + l, yy], Math.max(4, h * .035), o.ink || '#8a8072', { p1: clamp(p - i), seed: i }); } if (o.say) o.say(k); k.restore();
}
function tag(s, x, y, z, o = {}) { const w = o.w || wide(s, z) + z * .9; sheet(f, x, y, w, z * 1.7, { ...o, say: k => { txt(k, s, 0, z * .36, z, o.fg || C.ink, { lw: 0 }); o.say?.(k, w); } }); return w; }
const arc = (k, x, y, r, a, b, w, col) => { k.strokeStyle = col; k.lineWidth = w; k.lineCap = 'butt'; k.beginPath(); k.arc(x, y, Math.max(0, r), a, b); k.stroke(); };
const line = (k, P, w, col) => { if (P.length > 1) Crayon.path(k, P, w, col); };
const toss = (p, q, u, h) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u) - h * 4 * u * (1 - u)];
const mini = (x, y, r, o = {}) => { if (r > 1) agent(o.on || f, x, y, r, { look: o.look || [0, .1], ...o, blink: o.blink ?? blinkAt(real, hash(x) * 50) }); };
const man = (x, h, o = {}) => ren(o.on || g, { x, y: 0, h, blink: blinkAt(real, x * .37), ...o });
const onScreen = x => W / 2 + (x - cam.x.x) * cam.z.x;
function eyes() {
  const s = SCENE[cur], hx = hero.x.x, hy = hero.y.x - hero.up, to = (dx, dy, far) => { const l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / far); return [dx / l * k, dy / l * k]; };
  if (Talk.Y.id) return s.facing?.() || [.9, -.1]; const t = s.look?.(); if (t && work > .2) return to(t[0] - hx, t[1] - hy, 120); if (ptr && real - ptrAt < 2) return to(ptr[0] - onScreen(hx), ptr[1] - GROUND - hy * cam.z.x, 260); return t ? to(t[0] - hx, t[1] - hy, 120) : [0, .08];
}
function drawHero() { const r = hero.r.x * (1 + .05 * Talk.level(Talk.D)); if (r > 2) agent(g, hero.x.x, hero.y.x - hero.up, r, { look: [hero.ex.x, hero.ey.x], blink: SCENE[cur].asleep?.() ? 1 : blinkAt(real, 8) }); }
function drawYou() {
  const u = you.u.x, wave = real - you.wave < 1.6; if (u > .01 && !SCENE[cur].withYou) ren(g, { x: cam.x.x + (468 + (1 - u) * 330) / cam.z.x, y: 0, h: 236, dir: -1, look: [-1, .1], blink: blinkAt(real, 3), arms: Talk.Y.id || wave ? .8 : 0, up: wave ? .5 + .35 * Math.sin(real * 11) : .35 });
  const age = real - you.since; if (age < 1.7 && you.words) { const z = you.words.length > 6 ? 62 : 104, w = wide(you.words, z) / 2; label(you.words, Math.min(W - 40 - w, SCENE[cur].mouthAt?.() ?? 1080), 236, z, seg(age, 0, .22) * (1 - E.in2(seg(age, 1.4, 1.7)))); }
}
const SECS = window.SECS || (s => `片子里 ${s} 秒`), legible = z => Math.max(z, 12.5 * W / (out.clientWidth || W));
const LANE = window.LANE || { size: 50, x: 60, from: 112 }, LANES = [['听', C.cream], ['看', C.cream], ['说', C.blue], ['动', C.blue]], lane = { u: spring(0, 14), lit: [0, 0, 0, 0] };
function lanes() {
  const u = lane.u.x; if (u < .01) return; for (const k of [g, f, X]) { k.save(); k.setTransform(1, 0, 0, 1, 0, 0); } const x0 = LANE.from, x1 = 1166, step = (x1 - x0) / Talk.TAPE, n = Talk.tape.length, ys = i => 724 + i * 60;
  LANES.forEach(([w, col], i) => { const y = ys(i), k = 1 + .5 * lane.lit[i]; txt(f, w, LANE.x, y + LANE.size * .34 * k, LANE.size * k * E.back(clamp(u * 1.6 - i * .15)), col, { lw: 0 }); if (n < 2) return; g.fillStyle = col; g.beginPath(); const a = j => 1.8 + 23 * (Talk.tape[j][i] || 0), x = j => x1 - (n - 1 - j) * step; g.moveTo(x(0), y - a(0)); for (let j = 1; j < n; j++) g.lineTo(x(j), y - a(j)); for (let j = n - 1; j >= 0; j--) g.lineTo(x(j), y + a(j)); g.fill(); });
  for (let j = 0; j < n; j++) {
    const { w, did } = Talk.tape[j], x = x1 - (n - 1 - j) * step, y = ys(0) - 42; if (w) { bar(f, [x, y], [x, ys(3) + 28], 4, C.ochre, { seed: 3 }); if (x > 190) flat(w, x - 9, ys(3) + 30 + legible(24) * .5, legible(24), C.ochre, { al: 'right' }); }
    if (did && x > x0 + 30) { const from = Math.max(x0, x - did * 30 * step), mid = Math.min((from + x) / 2, W - 62); bar(f, [from, y], [x, y], 5, C.ochre, { seed: 5 }); bar(f, [x, y - 11], [x, y + 11], 5, C.ochre, { seed: 6 }); flat(SECS(did.toFixed(1)), mid, y - 25, legible(29), C.ochre, { keep: 1 }); }
  }
  const wait = Talk.due, from = Math.max(x0, x1 - wait * 30 * step), y = ys(0) - 42; if (wait > .3) { bar(f, [from, y], [x1, y], 5, C.ochre, { seed: 5 }); flat(SECS(wait.toFixed(1)), (from + x1) / 2, y - 25, legible(29), C.ochre, { keep: 1 }); }
  for (const k of [g, f, X]) k.restore();
}
function draw() {
  const c = view(); setCam(X, c); bar(g, [c.x - 1400 / c.z, 13], [c.x + 1400 / c.z, 10], 20, C.dim, { seed: 7 });
  const half = 700 / c.z, seen = Object.values(SCENE).flatMap(s => s.stops).filter(st => Math.abs(st.x - c.x) < half + (st.reach ?? 620));
  const each = how => { for (const st of seen) if (st[how]) { org = st.x; for (const k of [g, f, X]) { k.save(); k.translate(org, 0); } st[how](); for (const k of [g, f, X]) k.restore(); } org = 0; };
  each('draw'); SCENE.made?.actors(); drawHero(); each('over'); drawYou(); lanes(); X.save(); X.setTransform(1, 0, 0, 1, 0, 0); const gz = legible(25); flat(window.GOAL || '目标演示，不是模型实录', window.GOAL ? W - 30 : 30, 19 + gz, gz, '#a59b8b', { al: window.GOAL ? 'right' : 'left', edge: window.GOAL ? .3 : 0 }); X.restore();
}
film({ dur: 1, cam: view, draw });
FILM.spot = () => [W / 2, H * .36];
function advance(dt) {
  real += dt; rate += ((Talk.frozen ? 0 : 1) - rate) * Math.min(1, dt * 22); if (rate < .01) rate = 0; const d = dt * rate; T += d; work *= Math.exp(-dt * 7); sight *= Math.exp(-dt * 6);
  const s = SCENE[cur], h = s.hero?.() || {}, c = s.cam?.() || {}; cam.x.to(c.x ?? s.stops[0].x, dt, c.k ?? 14); cam.z.to(c.z ?? 1, dt); hero.x.to(h.x ?? hero.x.x, d, h.k ?? 26); hero.y.to(h.y ?? -72, d); hero.r.to(h.r ?? 66, d);
  hero.up = Math.max(0, hero.up + hero.v * d); hero.v = hero.up || hero.v > 0 ? hero.v - 2600 * d : 0; if (!hero.up && hero.v < 0) hero.v = 0; s.step?.(d, dt);
  const e = eyes(); hero.ex.to(clamp(e[0], -1, 1), dt); hero.ey.to(clamp(e[1], -1, 1), dt); const y = Talk.Y; you.u.to(y.id || real - you.last < 1.3 || real - you.wave < 1.6 ? 1 : 0, dt); if (y.id) { const w = Talk.said(y); if (w !== you.words || real - you.last > .5) { you.words = w; you.since = real; } you.last = real; you.since = Math.max(you.since, real - 1.2); }
  const move = clamp(Math.hypot(hero.x.v, hero.y.v) / 900 + (hero.up ? .35 : 0)); act += (Math.max(move, work) * rate - act) * Math.min(1, dt * 18); if (!rate) act *= .4;
  lane.u.to(s.lanes?.() ?? 1, dt); for (let i = 0; i < 4; i++) lane.lit[i] *= Math.exp(-dt * 5); Talk.tick(dt, clamp(act), Math.max(sight, ptr && real - ptrAt < .2 ? .45 : 0));
}
function paint() { const c = view(), q = seg(real, shook, shook + .4), a = q < 1 ? 9 * (1 - q) : 0; FILM.cam = () => ({ ...c, sx: a * Math.sin(real * 70), sy: a * Math.cos(real * 58) }); pans.b = [[(c.x - 600) * c.z, 0]]; pans.a = [[(c.x - 600) * .5, 0]]; FILM.seed = Math.floor(real * 8) % 6; renderAt(0); }
Talk.ev.line = id => { cur = chapterOf(id); };
Talk.ev.press = q => Talk.note({ p_mm: '嗯嗯', p_stop: '停', p_go: '接着来', p_shh: '别说话', p_still: '手别动', p_bowl: '另一个碗', p_date: '几号' }[q] || '问');
function goTo(id) {
  Talk.jump(id); const l = Talk.list, k = l.indexOf(id), later = n => l.indexOf(n) >= k || l.indexOf(n) < 0; for (const q of Object.keys(cue)) if (later(q.split('|')[0])) delete cue[q]; for (const q of Object.keys(fired)) if (later(q.split(' ')[0])) delete fired[q];
  cur = chapterOf(id); rate = 1; const s = SCENE[cur]; s.reset?.(); const x = s.cam?.().x ?? s.stops[0].x, away = cam.x.x - x; if (Math.abs(away) > 2400) { cam.x.set(x + 900 * Math.sign(away)); hero.x.set(cam.x.x); }
}
const probe = window.probe = (id, sec) => {
  Talk.mute(); if (!Talk.awake) Talk.wake(); const s = chapterOf(id), at_ = x => Talk.list.indexOf(x), first = Talk.list.find(x => typeof x === 'string' && chapterOf(x) === s); if (cur !== s || !probe.on || at_(id) < at_(Talk.line)) { goTo(first); cam.x.set(SCENE[s].cam?.().x ?? SCENE[s].stops[0].x); hero.x.set(SCENE[s].hero?.().x ?? cam.x.x); } probe.on = true; if (id === Talk.line && Talk.D.id === id) sec -= Talk.D.pos;
  return runOn(sec, () => Talk.passed(id));
};
const runOn = window.runOn = (sec, from = () => true) => {
  for (let left = sec, n = 0; n < 9000; n++) { advance(1 / 30); for (const k in L) { L[k].setTransform(1, 0, 0, 1, 0, 0); L[k].clearRect(0, 0, W, H); } setCam(g, view()); setCam(f, view()); draw(); if (from()) { left -= 1 / 30; if (left <= 0) break; } }
  paint(); return `${Talk.line} ${(Talk.D.pos || 0).toFixed(2)} 点：${Talk.said(Talk.D)} 你：${Talk.said(Talk.Y)}`;
};
const SUN = '#dba545', WOOD = '#8a6f4d', HOME = 600, SOUP = 2000, Q = WORD.cue; let risen = -1;
const inn = (id, sub, late = 0, d = .34) => seg(at(id, sub), late, late + d);
const chapterOf = id => ({ o: 'hi', b: 'hi', r: 'soup', a: 'soup', s: 'soup', x: 'soup', k: 'soup', z: 'end', e: 'end' })[id[0]];
const SCENE = {};
function sheetOfWishes() {
  const t = at('z1') - .7; if (t < 0) return; const u = E.out3(seg(t, 0, .6)), x = -214, y = -300 + Math.min(30, 1.8 * (legible(25) - 25)), z = Math.min(WORD.itemSize, ...WORD.items.map(s => 56500 / wide(s, 100))); f.save(); f.translate(0, -70 * (1 - u)); sheet(f, x, y, 716, 508, { sc: E.back(Math.max(.01, u)), rot: -.012, say: k => { txt(k, WORD.sheet, 0, -172, WORD.sheetSize, C.ink, { lw: 0 }); } }); f.restore();
  if (u < .9) return; X.save(); X.translate(x, y); X.rotate(-.012); WORD.items.forEach((s, i) => { const k = seg(t, .55 + i * .16, .85 + i * .16), yy = -84 + i * 73; X.globalAlpha = k; X.strokeStyle = C.ink; X.lineWidth = 5; X.strokeRect(-328, yy - 38, 44, 44); X.globalAlpha = 1; flat(s, -262, yy, z, C.ink, { al: 'left', edge: .055, u: k }); }); X.restore();
  const give = at('z2', Q.test); if (give >= 0) { const v = E.back(seg(give, 0, .5)), o = 366, w = lerp(18, 62, v), p = mix2([o - 96, -96], [o - 322, -22], v), q = mix2([o - 60, -70], [o - 96, 58], v), m = mix2(p, q, .62); limb(f, [o - 52, -92], [lerp(o - 60, o - 150, v), -84], m, 17, C.blue); bar(f, p, q, w, C.ochre, { seed: 4 }); bar(f, mix2(p, q, -.12), p, w * .55, C.cream, { seed: 6 }); dot(f, m[0], m[1], 17, C.blue); }
  if (at('e4') >= 0) big(WORD.bye, 372, -330, Math.min(WORD.byeSize, 41500 / wide(WORD.bye, 100)), inn('e4', '', .05), C.ochre);
}
const up = () => risen < 0 ? -1 : real - risen;
SCENE.hi = {
  stops: [{
    x: HOME,
    draw() {
      const zz = risen < 0 ? 0 : at('e4') > 1.2 ? 366 : -1; if (zz >= 0) for (let i = 0; i < 3; i++) { const u = (real * .32 + i / 3) % 1; txt(f, 'z', zz + 92 + 70 * u + 12 * Math.sin(u * 9), -140 - 150 * u, 46 + 40 * u, C.dim, { lw: 0, rot: .2 }); }
      if (!Talk.awake) return; const gone = hide('b1'); big(WORD.hi[0], 0, -392, 132, inn('o1') * gone); big(WORD.hi[1], 0, -216, WORD.hiSize, inn('o2') * gone, C.ochre); sheetOfWishes();
    },
  }],
  asleep: () => { const u = up(); return u < .25 || u > .6 && u < .74; }, hero: () => at('b1', Q.soup) >= 0 ? { x: SOUP - 150, y: -138, r: 62, k: 9 } : { x: HOME, y: -76, r: up() > .75 && up() < 1.25 ? 88 : 72 },
  cam: () => ({ x: at('b1', Q.soup) >= 0 ? SOUP + 26 : HOME, k: 7 }), lanes: () => 0, look: () => Talk.awake || up() < 1.3 ? null : [HOME + 500 * Math.sin((up() - 1.3) * 2.4), -90],
  step() { once('o1 up', up() > .25, () => { hop(300); sfx('tick'); }); once('o1 hop', at('o1') >= 0, () => { hop(620); sfx('pop'); glance(.9); }); once('o2 pop', at('o2') >= 0, () => { sfx('pop', 2); hop(380); }); once('b1 go', at('b1', Q.soup) >= 0, () => { sfx('whoosh'); hop(420); }); },
};
SCENE.end = {
  stops: [], asleep: () => at('e4') > 1, hero: () => ({ x: HOME + 366, y: -76, r: 72, k: 12 }), cam: () => ({ x: HOME, k: 9 }), lanes: () => 0,
  look: () => at('e4') >= 0 ? null : at('z2', Q.test) >= 0 ? null : at('z1') > 1.4 ? [HOME - 214, -300] : [HOME - 400, -76],
  step() { once('z1 back', at('z1') >= 0, () => { sfx('whoosh'); glance(.6); }); once('z1 sheet', at('z1') >= .7, () => { sfx('draw', .8); glance(.7); }); WORD.items.forEach((s, i) => once('z1 i' + i, at('z1') > 1.3 + i * .16, () => sfx('tick'))); once('z2 give', at('z2', Q.test) >= 0, () => { sfx('pop', 2); hop(300); }); once('e4 bye', at('e4') >= 0, () => { hop(520); [72, 67, 64, 60].forEach((m, i) => sfx('mar', m, i * .16)); }); },
};
const POT = [-375, -236], SALT = [8, -118], SLOT = [100, 200, 300], RAIL = -470, CHECK = .75;
const fresh = () => ({ held: false, check: -9, snap: null, spill: null, slot: { white: 2, orange: 1 }, from: {}, moved: { white: -9, orange: -9 }, to: 'white', salt: 0, t: 0, last: 0, salted: {}, grains: [], slips: [] });
const Soup = { ...fresh(), row: spring(0, 60), lh: [spring(-350, 110), spring(-320, 110)], rh: [spring(-50, 110), spring(-104, 110)], gx: 8 };
const bowlAt = c => { const u = E.io2(seg(real, Soup.moved[c], Soup.moved[c] + .55)), a = SLOT[Soup.from[c] ?? Soup.slot[c]], b = SLOT[Soup.slot[c]]; return [lerp(a, b, u), -92 - 90 * 4 * u * (1 - u) * (a === b ? 0 : 1)]; };
const twoBowls = c => c === 'white' ? 'orange' : 'white';
function moveBowl(c = Soup.salt ? Soup.to : 'orange') { const free = [0, 1, 2].find(i => i !== Soup.slot.white && i !== Soup.slot.orange); Soup.from[c] = Soup.slot[c]; Soup.slot[c] = free; Soup.moved[c] = real; you.wave = real; sfx('tick'); glance(1); }
function putSalt(c) { Soup.to = c; Soup.spill = null; if (Talk.slow) Soup.snap = bowlAt(c)[0]; if (!Soup.salt) { Soup.salted = {}; Soup.salt = 1; Soup.t = 0; Soup.gx = SALT[0]; } else if (Soup.salt >= 3) { Soup.salt = 2; Soup.salted = {}; } }
function hands(d, dt) {
  const S = Soup, [lx, ly] = S.lh, [rx, ry] = S.rh, slow = Talk.slow; if (slow && Talk.D.id) d = 0; S.t += d;
  if (!(slow && S.salt)) { lx.to(POT[0] + 18 + 40 * Math.cos(T * 3.2), d); ly.to(-322 + 9 * Math.sin(T * 3.2), d); }
  let R = [-46, -106]; const [now, by] = bowlAt(S.to), bx = slow && S.snap != null ? S.snap : now;
  if (S.salt === 1) { R = [SALT[0], SALT[1] - 26]; if (Math.hypot(rx.x - R[0], ry.x - R[1]) < 12) { S.salt = 2; S.t = 0; S.gx = rx.x; sfx('tick'); } }
  else if (S.salt === 2) { if (Talk.frozen) S.held = true; else if (S.held) { S.held = false; S.check = real; } if (real - S.check > CHECK) S.gx += clamp(bx - S.gx, -108 * d, 108 * d); if (Talk.line === 's4' && S.to === 'white') S.gx = Math.min(S.gx, 216); R = [S.gx, -236]; if (Math.abs(S.gx - bx) < 3 && Math.abs(rx.x - bx) < 12) { S.salt = 3; S.t = 0; } }
  else if (S.salt === 3) { R = [bx, -222 + 15 * Math.sin(S.t * 27)]; if (d && Math.random() < d * 34) S.grains.push([rx.x + 16 * (Math.random() - .5), ry.x + 58, 0]); if (S.t > .95) { if (Math.abs(bx - now) > 30) { S.spill = bx; sfx('bad'); } else S.salted[S.to] = 1; S.salt = 4; S.snap = null; } }
  else if (S.salt === 4) { R = [SALT[0], SALT[1] - 26]; if (Math.hypot(rx.x - R[0], ry.x - R[1]) < 14) { S.salt = 0; S.last = T; } }
  rx.to(R[0], d); ry.to(R[1], d); if (d) busy(clamp(Math.hypot(lx.v, ly.v) / 330 + Math.hypot(rx.v, ry.v) / 420, .12, 1)); S.grains = S.grains.map(([x, y, v]) => [x, y + v * dt, v + 1500 * dt]).filter(p => p[1] < by - 26);
}
function queue(dt) {
  const S = Soup, seat = i => -389 + WORD.slipWide / 2 + i * (WORD.slipWide + 14), asked = Talk.line === 'r1' && !S.salt && !S.last && at('r1', Q.job) >= 0, jobs = S.salt === 1 || asked ? ['take', 'put'] : S.salt === 2 || S.salt === 3 ? ['put'] : Talk.free ? ['stir'] : [], want = Talk.slow ? [...jobs, ...(Talk.due >= 0 ? ['stop'] : [])] : [];
  S.row.to(Talk.slow && at('r1', Q.job) !== -1 ? 1 : 0, dt); want.forEach((k, i) => { if (!S.slips.some(s => s.k === k && !s.off)) S.slips.push({ k, x: spring(k === 'stop' ? 330 : seat(i), 60), y: spring(k === 'stop' ? -300 : -800, 60), off: 0 }); });
  for (const s of S.slips) { const i = want.indexOf(s.k); if (i < 0 || s.off) { s.off += dt; continue; } s.x.to(seat(i), dt); s.y.to(RAIL + 74, dt); } S.slips = S.slips.filter(s => s.off < .7);
}
function rail() {
  const S = Soup, y = lerp(-860, RAIL, S.row.x); if (S.row.x > .02) { bar(g, [-410, y], [116, y - 2], 16, WOOD, { seed: 9 }); for (const x of [-394, 100]) bar(g, [x, y - 2], [x + 2, y - 240], 7, C.dim, { seed: x + 400 }); }
  for (const s of S.slips) { const v = s.off, yy = s.y.x + 1500 * v * v, hot = s.k === 'stop'; sheet(f, s.x.x + 50 * v, yy, WORD.slipWide, 92, { rot: .03 * Math.sin(real * 2 + s.x.x) + v * 1.6, col: hot ? C.ochre : C.cream, say: k => txt(k, WORD.slip[s.k], 0, 16, WORD.slipSize, C.ink, { lw: 0 }) }); if (!v) bar(f, [s.x.x, yy - 58], [s.x.x + 1, yy - 34], 13, WOOD, { seed: 3 }); }
}
function bowl(c) { const [x, y] = bowlAt(c), col = c === 'white' ? C.cream : C.ochre; Crayon.fill(g, [[x - 45, y - 42], [x + 45, y - 44], [x + 25, y - 2], [x - 23, y - 2]], col); if (Soup.salted[c]) for (let k = 0; k < 9; k++) dot(f, x - 22 + k * 5.5, y - 46 - 7 * hash(k + 2), 5, c === 'white' ? '#d6ccb9' : C.cream); }
const shaker = (x, y, rot = 0) => { box(f, x, y, 34, 54, C.cream, rot); const s = Math.sin(rot), c = Math.cos(rot); bar(f, [x - 14 * c + 18 * s, y - 14 * s - 18 * c], [x + 14 * c + 18 * s, y + 14 * s - 18 * c], 9, C.ink); };
SCENE.soup = {
  withYou: true, mouthAt: () => Talk.slow ? 940 : 860, facing: () => Talk.slow && Soup.salt ? [.75, .6] : [.95, -.12],
  stops: [{
    x: SOUP,
    draw() {
      const S = Soup, [px, py] = POT;
      for (let i = 0; i < 3; i++) { const u = (real * .3 + i / 3) % 1; const x = px - 52 + i * 50; line(g, [0, 1, 2, 3].map(j => [x + 13 * Math.sin(u * 6 + j * 1.3 + i), py - 34 - 150 * u - j * 15]), 9 * (1 - u) + .5, C.dim); }
      const [lx, ly] = [S.lh[0].x, S.lh[1].x]; bar(g, [lx, ly], [lerp(px, lx, .5), py + 30], 14, WOOD, { seed: 8 });
      Crayon.fill(g, [[px - 104, py], [px + 104, py - 3], [px + 92, py + 108], [px - 90, py + 108]], '#d6ccb9'); bar(g, [px - 116, py], [px + 116, py - 2], 20, C.cream, { seed: 11 }); for (const k of [-1, 1]) bar(g, [px + k * 106, py + 34], [px + k * 134, py + 36], 14, C.cream, { seed: 12 + k });
      for (let i = 0; i < 6; i++) { const h = 34 + 34 * hash(i + Math.floor(real * 10) * 7); bar(g, [px - 78 + i * 31, -26], [px - 74 + i * 31 + 6 * Math.sin(real * 9 + i), -26 - h], 19, i % 2 ? SUN : C.ochre, { seed: i }); }
      bar(g, [-498, -116], [-246, -118], 20, C.dim, { seed: 31 }); bar(g, [-484, -112], [-488, 6], 17, C.dim, { seed: 32 }); bar(g, [-262, -112], [-258, 6], 17, C.dim, { seed: 33 }); bar(g, [-478, -18], [-266, -18], 13, C.dim, { seed: 34 });
      box(g, -150, -38, 126, 74, WOOD, .01); bar(g, [-206, -56], [-94, -54], 8, '#6d5639', { seed: 4 }); bar(g, [-206, -26], [-94, -26], 8, '#6d5639', { seed: 5 });
      bar(g, [-38, -84], [346, -86], 18, WOOD, { seed: 21 }); bar(g, [-22, -80], [-26, 6], 15, WOOD, { seed: 22 }); bar(g, [330, -80], [334, 6], 15, WOOD, { seed: 23 }); bowl('white'); bowl('orange');
    },
    over() {
      const S = Soup, hx = hero.x.x - SOUP, hy = hero.y.x - hero.up, [lx, ly, rx, ry] = [S.lh[0].x, S.lh[1].x, S.rh[0].x, S.rh[1].x], held = S.salt >= 2;
      if (Math.abs(hx + 150) < 240) { limb(g, [hx - 50, hy + 4], [(hx + lx) / 2 - 8, Math.min(hy, ly) + 34], [lx, ly], 17, C.blue); limb(g, [hx + 50, hy + 10], [(hx + rx) / 2 + 4, (hy + ry) / 2 - 34], [rx, ry], 17, C.blue); dot(g, lx, ly, 13, C.blue); dot(g, rx, ry, 13, C.blue); }
      rail(); if (S.spill != null) for (let k = 0; k < 16; k++) dot(f, S.spill - 34 + k * 4.6, -98 - 9 * hash(k + 1), 5, C.cream);
      if (held) shaker(rx, ry + 26, S.salt === 3 ? 2.75 : 0); else shaker(...SALT); S.grains.forEach(([x, y]) => dot(f, x, y, 4.5, C.cream));
      const oops = at('r2'); if (oops >= 0 && at('a1') < 0 && S.spill != null) { const u = E.io2(seg(oops, 0, .5)), n = 22; for (let i = 0; i < n * u; i++) arc(f, S.spill, -104, 58, i / n * 6.283 - 1.57, (i + .6) / n * 6.283 - 1.57, 8, C.ochre); }
      const mv = Talk.line === 's4' ? real - S.moved.orange : -1; if (mv >= 0 && mv < 5.6) { const u = E.io2(seg(mv, .1, .8)), n = 9; for (let i = 0; i < n * u; i++) { const a = i / n * Math.PI, b = (i + .55) / n * Math.PI; bar(f, [150 + 56 * Math.cos(a), -166 - 74 * Math.sin(a)], [150 + 56 * Math.cos(b), -166 - 74 * Math.sin(b)], 8, C.ochre, { seed: i }); } if (u >= 1) { bar(f, [94, -152], [78, -180], 8, C.ochre); bar(f, [94, -152], [116, -176], 8, C.ochre); } for (let i = 0; i < 8; i++) if (u * 8 > i) bar(f, [160 + i * 11, -96], [166 + i * 11, -96], 6, C.dim, { seed: i }); }
      if (at('a1') >= 0) { const w = WORD.four.map(s => wide(s, WORD.fourSize)), gap = WORD.fourSize * .56, xs = w.map((k, i) => w.slice(0, i).reduce((a, b) => a + b + gap, 0) + k / 2 - (w.reduce((a, b) => a + b, 0) + gap * 3) / 2); Q.four.forEach((c, i) => big(WORD.four[i], xs[i], -404 - (i % 3 ? 26 : 0), WORD.fourSize, inn('a1', c) * hide('s4', '', -.2), i < 2 ? C.blue : C.cream)); }
      const wave = real - (you.wave ?? -9) < 1, sp = Talk.Y.id; ren(g, { x: 462, y: 0, h: 226, dir: -1, look: [-1, sp ? .1 : .25], blink: blinkAt(real, 3), arms: sp || wave ? .72 : 0, up: wave ? .1 : .5 });
    },
  }],
  hero: () => ({ x: SOUP - 150, y: -138, r: 62 }), cam: () => ({ x: SOUP + 26 }),
  look() { const S = Soup, near = Math.min(real - S.moved.white, real - S.moved.orange), ago = real - S.check, hand = [SOUP + S.rh[0].x, S.rh[1].x]; if (Talk.slow) return S.salt ? hand : null; if (at('r2') >= 0 && at('a1') < 0 && S.spill != null) return [SOUP + S.spill, -90]; if (S.salt === 2 && ago < CHECK) return ago < .34 ? hand : [SOUP + bowlAt(S.to)[0], -120]; if (near < 1.1) { const [x, y] = bowlAt(S.moved.orange > S.moved.white ? 'orange' : 'white'); return [SOUP + x, y]; } if (S.salt) return hand; return Math.sin(real * .9) > .1 ? [SOUP + S.lh[0].x, S.lh[1].x] : null; },
  step(d, dt) {
    hands(d, dt); queue(dt); once('r2 oops', at('r2') >= 0, () => { hop(420); glance(1); }); Q.four.forEach((w, i) => once('a1 ' + i, at('a1', w) >= 0, () => { lane.lit[[2, 3, 0, 1][i]] = 1.6; sfx('mar', 60 + [0, 4, 7, 12][i]); })); once('a1 bowl', at('a1', Q.four[2]) >= 0, () => { Soup.spill = null; moveBowl('white'); });
    once('s4 salt', at('s4', Q.again) >= 0, () => putSalt('white')); if (Talk.free && !Talk.frozen && !Soup.salt && T - Soup.last > 2.2) putSalt(twoBowls(Soup.to));
  },
  reset() { Object.assign(Soup, fresh()); },
};
const UI = WORD.ui, base = opt.base ?? './', tell = name => opt.on?.(name), off = new AbortController();
const cutIn = () => { Talk.stop('auto', 1); moveBowl('white'); };
const orange = () => Talk.hear('p_orange', { by: 'auto', at: Q.orange, act: () => putSalt('orange'), answer: ['r_orange'], after: () => Talk.set('', '') });
const PLAY = ['o1', .3, 'o2', .5, 'b1', 'r1', () => putSalt('white'), 1, cutIn, 1.1, () => Talk.slowly(false), 'r2', .2, 'a1', .4,
  's4', () => Talk.stop('auto', 1), .8, () => moveBowl('orange'), 1.7, orange, 2.6, 's5', .3, () => { Talk.touched = false; }, 's9', 5, () => { if (Talk.touched) Talk.insert(['x1', 6, 'x2', 6, 'x3', 7, () => { if (Talk.slow) Talk.split(false, 1); }]); },
  'z1', .4, 'z2', .5, 'e4'];
const FREE = ['s9', 'z1'];
LANES.forEach((l, i) => { l[0] = WORD.lanes[i]; });
const enter = Talk.ev.line; Talk.ev.line = id => { enter(id); if (id === 'r1') Talk.slowly(true); };
Talk.ev.press = q => Talk.note(WORD.press[q] || ''); Talk.ev.end = () => tell('end');
const make = (tag, cls, text, into) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; if (tag === 'button') { e.type = 'button'; e.hidden = true; } into.append(e); return e; };
const stage = make('div', 'nby-stage', '', host), cap = make('p', 'nby-cap', '', host), row = make('div', 'nby-keys', '', host), hint = make('p', 'nby-hint', UI.hint, host), ends = make('div', 'nby-ends', '', stage), btn = {};
make('p', 'nby-foot', UI.foot, host); ends.hidden = true; stage.prepend(out); out.removeAttribute('id'); out.className = 'nby-canvas'; out.setAttribute('role', 'img'); out.setAttribute('aria-label', WORD.title);
for (const [k, into] of Object.entries({ wake: stage, again: ends, turn: ends, stop: row, go: row, bowl: row, slow: row })) btn[k] = make('button', `nby-btn nby-${k}`, UI[k], into);
btn.again.hidden = btn.turn.hidden = false;
const held = () => Talk.quiet === 'you' || Talk.frozen === 'you'; let told = false, sent = false;
const DO = {
  wake: () => rise(), again: () => goTo('o1'), turn: () => goTo('s9'), bowl: () => moveBowl(),
  stop: () => { if (held() || Talk.due >= 0) return; Talk.stop(); tell('stop'); },
  go: () => { if (sent) return; const first = Talk.slow && !told; told ||= first; sent = Talk.slow; Talk.go(undefined, false, first ? 'k3' : 'r_go'); },
  slow: () => { told = false; Talk.split(!Talk.slow, 0, Talk.slow ? ['k4'] : ['k1']); },
};
for (const k in btn) btn[k].onclick = () => { DO[k](); show(); kick(); };
const when = (what, fn) => addEventListener(what, fn, { signal: off.signal, passive: what !== 'keydown' });
when('keydown', e => { if (e.key !== ' ' || !Talk.awake || Talk.ended || e.target.closest?.('button, a, input, textarea, select, summary, [contenteditable]')) return; if (!held() && btn.stop.hidden) return; e.preventDefault(); DO[held() ? 'go' : 'stop'](); show(); kick(); });
let shown = null;
const reveal = (e, yes) => { if (e.hidden === !yes) return; e.hidden = !yes; if (yes) { e.classList.remove('nby-pop'); void e.offsetWidth; e.classList.add('nby-pop'); } };
function show() {
  const { D, Y, awake, ended, free } = Talk, on_ = awake && !ended, can = on_ && at('b1', Q.stop) >= 0, wait = held(); if (!wait) sent = false;
  reveal(btn.wake, risen < 0); reveal(ends, ended && !D.id && !Y.id); reveal(btn.stop, can && !wait); reveal(btn.go, on_ && wait); reveal(btn.bowl, can && cur === 'soup' && (free || wait && at('s4') >= 0)); reveal(btn.slow, free);
  btn.stop.disabled = Talk.due >= 0; btn.go.disabled = sent; btn.slow.textContent = Talk.slow ? UI.fast : UI.slow; hint.classList.toggle('nby-off', !can || wait);
  const s = D.id ? Talk.said(D) : Y.id ? '' : risen < 0 ? (failed ? UI.failed : UI.asleep) : !awake ? UI.rising : wait ? (sent ? UI.late : UI.held) : Talk.slow && Talk.due > .3 ? UI.queued : ended ? UI.done : ''; if (s === shown) return; shown = s; cap.textContent = s; cap.classList.toggle('nby-aside', s[0] === '（' || s[0] === '(');
}
Talk.ev.state = show;
out.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
const point = e => { const r = out.getBoundingClientRect(); ptr = [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; ptrAt = real; kick(); }; when('pointermove', point); when('pointerdown', point);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Talk.ctx && !hold) Talk.ctx.resume(); }, { signal: off.signal });
let mp3 = null, loaded = null, sound = null, failed = false, hold = false, running = false, last = 0, owed = 0, touched = 0;
const fetchTimes = () => loaded ??= fetch(`${base}voice_${WORD.voice}.json`).then(r => r.json()).then(j => { Talk.take(j, WORD.say); Talk.play(PLAY, FREE); loaded.done = true; });
const fetchSound = () => sound ??= fetch(`${base}voice_${WORD.voice}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null).then(a => { mp3 = a; sound.done = true; if (a && Talk.awake) Talk.wake(a); });
async function rise() { Talk.open(); failed = false; risen = real; tell('wake'); kick(); if (sound?.done && !mp3) sound = null; fetchSound(); try { await fetchTimes(); } catch (e) { console.warn(e); loaded = null; failed = true; risen = -1; paint(); show(); } }
const still = now => risen < 0 || Talk.awake && (Talk.ended || held()) && !Talk.D.id && !Talk.Y.id && now - touched > 6e4;
function kick() { touched = performance.now(); if (running || hold || risen < 0) return; running = true; last = 0; requestAnimationFrame(loop); }
function loop(now) {
  if (hold || still(now)) { running = false; return; } requestAnimationFrame(loop); const live = !Talk.ended; owed = Math.min(live ? .13 : .22, owed + (now - (last || now)) / 1000); last = now; if (owed < (live ? 1 / 31 : .2)) return;
  advance(owed); owed = 0; if (loaded?.done && !Talk.awake && real - risen > (sound.done ? 1.6 : 8)) Talk.wake(mp3); paint(); show();
}
paint(); show();
(globalThis.requestIdleCallback || (fn => setTimeout(fn, 300)))(() => { if (hold) return; fetchSound(); fetchTimes().catch(() => { loaded = null; }); });
const HANDLE = { canvas: out, title: WORD.title, Talk, show, run: runOn, press: k => { DO[k](); show(); }, at: async (id, sec) => { hold = true; if (risen < 0) risen = real; await fetchTimes(); const s = probe(id, sec); show(); return s; }, close: () => { hold = true; off.abort(); Talk.ctx?.close(); host.replaceChildren(); } };
      return HANDLE;
    },
  };
})(window);
