'use strict';
// 共通の道具：数学、乱数、音、絵、ゲーム登録
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const range = n => Array.from({ length: n }, (_, i) => i);

function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  f.i = n => Math.floor(f() * n);
  f.r = (x, y) => x + f() * (y - x);
  f.pick = l => l[f.i(l.length)];
  f.shuf = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = f.i(i + 1);[l[i], l[j]] = [l[j], l[i]]; } return l; };
  return f;
}
const R = rng(Math.random() * 2 ** 32);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// ---- 音 ----
const Sound = {
  ctx: null, on: true,
  wake() { try { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch { } },
  note(f, t, d, type = 'square', v = .06, to) {
    if (!this.ctx || !this.on) return;
    const a = this.ctx, o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
    g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + d);
    o.connect(g).connect(a.destination); o.start(s); o.stop(s + d + .02);
  }
};
function sfx(k) {
  const n = (...a) => Sound.note(...a);
  ({
    tap: () => n(520, 0, .06, 'triangle', .1),
    ok: () => { n(660, 0, .08); n(990, .07, .13); },
    ng: () => n(190, 0, .22, 'sawtooth', .06, 90),
    jump: () => n(300, 0, .14, 'square', .04, 640),
    dash: () => n(700, 0, .13, 'sawtooth', .04, 160),
    boom: () => { n(120, 0, .45, 'sawtooth', .14, 30); n(70, 0, .5, 'square', .1, 25); },
    out: () => n(500, 0, .5, 'triangle', .12, 80),
    get: () => n(880, 0, .09, 'square', .05, 1320),
    count: () => n(440, 0, .12, 'square', .06),
    go: () => n(880, 0, .35, 'square', .07),
    end: () => [523, 659, 784, 1046].forEach((f, i) => n(f, i * .09, .18, 'square', .06)),
    win: () => [523, 523, 523, 698, 880, 784, 1046].forEach((f, i) => n(f, i * .13, .24, 'square', .07)),
  }[k] || (() => { }))();
}

// ---- 絵 ----
const INK = '#1c2541';
const SEATC = ['#e8352e', '#2f7de1', '#f5b700', '#1f9d55', '#f07f13', '#e85d9e', '#12a3a8', '#8a5a36'];
const ANIMALS = [
  { n: 'ねこ', c: '#f6a94a', ear: 'tri', in: '#ffd9a8', m: 'cat' },
  { n: 'いぬ', c: '#c98d55', ear: 'flop', in: '#8a5a36', m: 'dog' },
  { n: 'うさぎ', c: '#ffffff', ear: 'long', in: '#ffb3c4', m: 'cat' },
  { n: 'くま', c: '#8f5f3c', ear: 'round', in: '#d9a679', m: 'bear' },
  { n: 'パンダ', c: '#ffffff', ear: 'round', ec: '#2b2b33', in: '#2b2b33', m: 'bear', patch: 1 },
  { n: 'ぶた', c: '#ffb0bd', ear: 'tri', in: '#f48aa0', m: 'pig' },
  { n: 'かえる', c: '#6cc04a', ear: 'eyes', in: '#6cc04a', m: 'frog' },
  { n: 'ひよこ', c: '#ffdd3c', ear: 'tuft', in: '#ffdd3c', m: 'beak' },
  { n: 'ねずみ', c: '#a9b4c4', ear: 'big', in: '#f3b8c6', m: 'cat' },
  { n: 'きつね', c: '#ee7b30', ear: 'tri', in: '#3a2a25', m: 'fox' },
  { n: 'コアラ', c: '#9aa3ae', ear: 'big', in: '#e6e9ee', m: 'koala' },
  { n: 'ペンギン', c: '#34435e', ear: 'none', in: '#fff', m: 'peng' },
];
function circ(g, x, y, r, f) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); if (f) { g.fillStyle = f; g.fill(); } }
function ell(g, x, y, a, b, f, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, TAU); if (f) { g.fillStyle = f; g.fill(); } }
function rr(g, x, y, w, h, r, f) { g.beginPath(); g.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); if (f) { g.fillStyle = f; g.fill(); } }
function line(g, x1, y1, x2, y2, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function txt(g, s, x, y, size, color = INK, o = {}) {
  g.font = `${o.w || 800} ${size}px ${o.f || '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif'}`;
  g.textAlign = o.a || 'center'; g.textBaseline = 'middle';
  if (o.st) { g.lineJoin = 'round'; g.lineWidth = o.sw || size * .22; g.strokeStyle = o.st; g.strokeText(s, x, y, o.max); }
  g.fillStyle = color; g.fillText(s, x, y, o.max);
}
// 動物の顔。o: {mood:'ng'|'ok'|'sleep', odd:n}
function animal(g, x, y, r, k, o = {}) {
  const A = ANIMALS[k % ANIMALS.length], c = o.c || A.c, ec = A.ec || c;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(r / 50, r / 50);
  g.lineWidth = 4; g.strokeStyle = INK; g.lineJoin = 'round';
  const fs = f => { g.fillStyle = f; g.fill(); g.stroke(); };
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    if (A.ear === 'tri') { g.beginPath(); g.moveTo(14, -42); g.lineTo(44, -62); g.lineTo(46, -20); g.closePath(); fs(ec); g.beginPath(); g.moveTo(24, -42); g.lineTo(39, -52); g.lineTo(40, -30); g.closePath(); g.fillStyle = A.in; g.fill(); }
    if (A.ear === 'long') { g.beginPath(); g.ellipse(20, -68, 12, 34, .16, 0, TAU); fs(ec); ell(g, 20, -66, 5, 24, A.in, .16); }
    if (A.ear === 'round') { g.beginPath(); g.arc(36, -36, 17, 0, TAU); fs(ec); circ(g, 36, -36, 8, A.in); }
    if (A.ear === 'big') { g.beginPath(); g.arc(44, -32, 25, 0, TAU); fs(ec); circ(g, 44, -32, 14, A.in); }
    if (A.ear === 'eyes') { g.beginPath(); g.arc(24, -42, 17, 0, TAU); fs(ec); }
    g.restore();
  }
  if (A.ear === 'tuft') { g.beginPath(); g.moveTo(-6, -46); g.quadraticCurveTo(-14, -70, 2, -64); g.quadraticCurveTo(16, -74, 10, -46); fs(ec); }
  g.beginPath(); g.ellipse(0, 0, 50, 46, 0, 0, TAU); fs(c);
  if (A.ear === 'flop') for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 46, -8, 13, 28, -s * .25, 0, TAU); fs(A.in); }
  if (A.m === 'peng') { ell(g, -17, 6, 22, 28, '#fff'); ell(g, 17, 6, 22, 28, '#fff'); }
  if (A.m === 'fox') { g.beginPath(); g.moveTo(-44, 10); g.quadraticCurveTo(0, 0, 44, 10); g.quadraticCurveTo(30, 44, 0, 44); g.quadraticCurveTo(-30, 44, -44, 10); g.fillStyle = '#fff'; g.fill(); }
  if (A.patch) { ell(g, -19, -4, 12, 15, '#2b2b33', .4); ell(g, 19, -4, 12, 15, '#2b2b33', -.4); }
  const ey = A.ear === 'eyes' ? -42 : -5, ex = A.ear === 'eyes' ? 24 : 19, eyc = A.patch ? '#fff' : INK;
  for (const s of [-1, 1]) {
    if (A.ear === 'eyes') circ(g, s * ex, ey, 11, '#fff');
    if (o.mood === 'ng') { line(g, s * ex - 6, ey - 6, s * ex + 6, ey + 6, eyc, 4); line(g, s * ex + 6, ey - 6, s * ex - 6, ey + 6, eyc, 4); }
    else if (o.mood === 'ok' || (o.odd === 1 && s > 0)) { g.strokeStyle = eyc; g.lineWidth = 4; g.beginPath(); g.arc(s * ex, ey + 3, 7, Math.PI, 0); g.stroke(); }
    else { circ(g, s * ex, ey, 6, eyc); if (!A.patch) circ(g, s * ex + 2, ey - 2, 2, '#fff'); }
    if (o.odd === 2) ell(g, s * 32, 12, 9, 6, '#ff5d6c'); else if (!A.patch) ell(g, s * 33, 11, 6, 4, 'rgba(255,90,110,.35)');
  }
  g.strokeStyle = INK; g.lineWidth = 3.5;
  if (A.m === 'pig') { ell(g, 0, 12, 16, 11, A.in); g.stroke(); circ(g, -5, 12, 3, INK); circ(g, 5, 12, 3, INK); }
  else if (A.m === 'beak' || A.m === 'peng') { g.beginPath(); g.moveTo(-11, 8); g.lineTo(11, 8); g.lineTo(0, 22); g.closePath(); g.fillStyle = '#f58220'; g.fill(); g.stroke(); }
  else if (A.m === 'frog') { g.beginPath(); g.arc(0, -4, 26, .35, Math.PI - .35); g.stroke(); }
  else {
    if (A.m === 'bear') ell(g, 0, 16, 17, 13, A.patch ? '#eee' : A.in);
    if (A.m === 'koala') ell(g, 0, 8, 9, 14, INK); else ell(g, 0, 9, 6, 4.5, INK);
    g.beginPath(); g.arc(-6, 17, 6, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(6, 17, 6, 0, Math.PI); g.stroke();
  }
  if (o.odd === 3) { g.beginPath(); g.moveTo(-14, -44); g.lineTo(0, -72); g.lineTo(14, -44); g.closePath(); g.fillStyle = '#e8352e'; g.fill(); g.stroke(); }
  g.restore();
}
function robot(g, x, y, r, f = 0, dead) {
  g.save(); g.translate(x, y); g.scale(r / 40, r / 40); g.strokeStyle = INK; g.lineWidth = 4;
  ell(g, 0, 40, 30, 9, 'rgba(0,0,0,.2)');
  rr(g, -18, 8, 36, 30, 8, dead ? '#888' : '#c9d3df'); g.stroke();
  line(g, 0, -34, 0, -46, INK, 4); circ(g, 0, -48, 5, '#e8352e');
  rr(g, -30, -34, 60, 44, 12, dead ? '#999' : '#e9eef4'); g.stroke();
  const dx = Math.cos(f) * 7;
  if (dead) { txt(g, '× ×', 0, -12, 24); } else { rr(g, -18 + dx, -20, 9, 14, 3, INK); rr(g, 9 + dx, -20, 9, 14, 3, INK); }
  g.restore();
}
function bubble(g, s, x, y, size = 30) {
  g.font = `800 ${size}px "M PLUS Rounded 1c",sans-serif`; const w = g.measureText(s).width + size;
  rr(g, x - w / 2, y - size * .85, w, size * 1.7, size * .6, '#fff'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); txt(g, s, x, y, size);
}
// 参加者を描く
function drawPl(c, g, s, o = {}) {
  const p = o.p || c.pos(s), r = o.r || 36, pl = c.pl(s), z = p.z || 0;
  ell(g, p.x, p.y + r * .95, r * .9, r * .32, 'rgba(0,0,0,.22)');
  g.globalAlpha = o.alpha ?? 1;
  const y = p.y - z;
  if (c.st(s).da > 0) { const st = c.st(s); for (let i = 1; i < 4; i++) circ(g, p.x - (st.vx || 0) * .03 * i, y - (st.vy || 0) * .03 * i, r * (1 - i * .18), SEATC[s] + '44'); }
  g.lineWidth = 4; circ(g, p.x, y + r * .35, r * .95, SEATC[s]); g.strokeStyle = INK; g.stroke();
  animal(g, p.x, y - r * .1, r * .85, pl.l, { mood: o.mood });
  g.globalAlpha = 1;
  if (!o.noname) txt(g, s === c.seat ? 'あなた' : pl.n, p.x, y - r * 2.05, 22, '#fff', { st: s === c.seat ? '#e8352e' : INK, sw: 7 });
}
// 画面下の進み具合
function strip(c, g, label, prog) {
  const n = c.ps.length, w = 1000 / n;
  g.fillStyle = 'rgba(255,255,255,.88)'; g.fillRect(0, 872, 1000, 128);
  c.ps.forEach((s, i) => {
    const x = i * w, cx = x + w / 2;
    if (s === c.seat) { g.fillStyle = SEATC[s] + '33'; g.fillRect(x, 872, w, 128); }
    if (prog) { const v = clamp(prog(s), 0, 1); g.fillStyle = SEATC[s]; g.fillRect(x, 872, w * v, 12); }
    animal(g, cx, 926, 27, c.pl(s).l, { mood: c.out(s) ? 'ng' : '' });
    txt(g, String(label(s)), cx, 976, 28, INK, { max: w - 8 });
  });
}

// ---- ゲーム登録 ----
const CATS = ['アクション', '反射神経', '頭脳', '心理戦'];
const CATC = ['#e8352e', '#f5b700', '#2f7de1', '#1f9d55'];
const GAMES = [];
function GAME(no, id, n, cat, rule, ctl, def) {
  GAMES[no - 1] = Object.assign({ no, id, n, cat, rule, how: ctl, min: 2, time: 45, ctl: 'stick', bg: '#8fd3e8', init: () => ({}) }, def);
}
// 生き残り型の共通ルール
const SURV = {
  score: (c, s) => c.out(s) || 9999,
  fmt: v => v >= 9999 ? '生き残り' : v.toFixed(1) + '秒',
  over: c => c.alive().length <= 1,
};
const ring = (i, n, r, cx = 500, cy = 500) => { const a = i / n * TAU - Math.PI / 2; return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }; };
const body = (c, i, r = 300, cy = 500) => ({ ...ring(i, c.ps.length, r, 500, cy), vx: 0, vy: 0, f: 0, z: 0, vz: 0, da: 0, cd: 0, kn: 0, out: 0 });
function walk(p, i, dt, o = {}) {
  const sp = o.spd || 330; let ix = i.x || 0, iy = i.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
  p.kn = Math.max(0, p.kn - dt); p.cd = Math.max(0, p.cd - dt); p.da = Math.max(0, p.da - dt);
  if (p.da <= 0) { const ac = p.kn > 0 ? 1.5 : (o.acc || 10), q = Math.min(1, ac * dt); p.vx += (ix * sp - p.vx) * q; p.vy += (iy * sp - p.vy) * q; }
  if (m > .1) p.f = Math.atan2(iy, ix);
  if (o.dash && i.b && p.cd <= 0) { p.vx = Math.cos(p.f) * 880; p.vy = Math.sin(p.f) * 880; p.da = .2; p.cd = 1.1; if (i.me) sfx('dash'); }
  if (o.jump) { if (i.b && p.z <= 0 && p.vz <= 0) { p.vz = 620; p.z = .1; if (i.me) sfx('jump'); } if (p.z > 0) { p.z += p.vz * dt; p.vz -= 1750 * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; } } }
  p.x += p.vx * dt; p.y += p.vy * dt;
  const b = o.b || [40, 60, 960, 955]; if (b) { p.x = clamp(p.x, b[0], b[2]); p.y = clamp(p.y, b[1], b[3]); }
}
function bump(p, c, seat, knock = 0) {
  for (const s of c.ps) {
    if (s === seat || c.out(s)) continue; const q = c.pos(s), d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d < 70 && Math.abs((p.z || 0) - (q.z || 0)) < 60) {
      const nx = d > 1 ? (p.x - q.x) / d : 1, ny = d > 1 ? (p.y - q.y) / d : 0;
      if (p.da <= 0) { p.x += nx * (70 - d) * .4; p.y += ny * (70 - d) * .4; }
      if (knock && c.st(s).da > 0 && !(p._hk > c.t)) { p.vx = nx * knock; p.vy = ny * knock; p.kn = .5; p._hk = c.t + .45; if (seat === c.seat) sfx('boom'); }
    }
  }
}
const toward = (p, q, sp = 1) => { const d = Math.hypot(q.x - p.x, q.y - p.y) || 1; return { x: (q.x - p.x) / d * sp, y: (q.y - p.y) / d * sp, d }; };
const near = (p, list) => list.reduce((a, q) => !a || dist(p, q) < dist(p, a) ? q : a, null);
const foes = (c, seat) => c.alive().filter(s => s !== seat).map(s => Object.assign({ s }, c.pos(s)));
// 少しだけ気まぐれに歩く
function wander(p, c, o = {}) { if (!p._w || c.t > p._wt || dist(p, p._w) < 40) { p._w = { x: R.r(o.x0 ?? 90, o.x1 ?? 910), y: R.r(o.y0 ?? 100, o.y1 ?? 910) }; p._wt = c.t + R.r(.8, 2.4); } return toward(p, p._w); }
