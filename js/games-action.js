'use strict';
// アクション・乱闘（1〜5, 13, 20, 21〜30）
const floorOf = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, 1000, 1000); };
const checker = (g, a, b, n = 10) => { const s = 1000 / n; floorOf(g, a); g.fillStyle = b; for (let y = 0; y < n; y++) for (let x = y % 2; x < n; x += 2) g.fillRect(x * s, y * s, s, s); };
const drawAll = (c, g, o = {}) => c.ps.filter(s => !c.out(s)).sort((a, b) => c.pos(a).y - c.pos(b).y).forEach(s => drawPl(c, g, s, typeof o === 'function' ? o(s) : o));
const scoreTags = (c, g) => strip(c, g, s => c.d.sc?.[s] || 0);
const fell = (p, c, seat) => { if (!p.out) { p.out = c.t || .01; if (seat === c.seat) sfx('out'); } };

GAME(1, 'island', 'おしくらアイランド', 0, 'しずんでいく島から相手を押し出せ。最後まで残れば勝ち！', 'ドラッグで移動、ボタンで体当たり', {
  ...SURV, time: 60, btn: '体当たり', bg: '#38a8d0',
  rad: t => Math.max(95, 450 - t * 6.5),
  init: (c, s, i) => body(c, i, 260),
  move(p, i, dt, c, s) { walk(p, i, dt, { dash: 1, acc: 8, b: [-200, -200, 1200, 1200] }); bump(p, c, s, 680); if (Math.hypot(p.x - 500, p.y - 500) > this.rad(c.t) + 12) fell(p, c, s); },
  ai(p, c, s) {
    const r = this.rad(c.t), d = Math.hypot(p.x - 500, p.y - 500); if (d > r * .72) return toward(p, { x: 500, y: 500 });
    const q = near(p, foes(c, s)); if (!q) return {}; const v = toward(p, q, .8); v.b = v.d < 190 && Math.random() < .018; return v;
  },
  draw(c, g) {
    floorOf(g, '#38a8d0'); for (let i = 0; i < 14; i++) { const x = (i * 173 + c.t * 22) % 1100 - 50; line(g, x, (i * 137) % 1000, x + 44, (i * 137) % 1000, '#8ed6ec', 6); }
    const r = this.rad(c.t); circ(g, 500, 516, r + 16, '#c99a4e'); circ(g, 500, 500, r + 16, '#ffe2a0'); circ(g, 500, 500, r - 16, '#7cc95b');
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * .7 * (i / 9); line(g, 500 + Math.cos(a) * q, 500 + Math.sin(a) * q, 506 + Math.cos(a) * q, 486 + Math.sin(a) * q, '#5dab40', 5); }
    drawAll(c, g);
  }
});

GAME(2, 'bomb', 'バクダンまわし', 0, '爆弾を持ったら誰かにタッチして渡せ。爆発したとき持っていた人が脱落！', 'ドラッグで移動', {
  ...SURV, time: 90, bg: '#f2c66d',
  init: (c, s, i) => body(c, i, 330),
  hinit: c => ({ hold: R.pick(c.ps), boom: R.r(9, 13), cd: 0, out: {} }),
  move(p, i, dt, c, s) { walk(p, i, dt, { spd: c.d.hold === s ? 385 : 330 }); bump(p, c, s); },
  host(c) {
    const d = c.d, a = c.alive(); if (c.t > d.boom) { d.out[d.hold] = c.t; d.bx = [c.pos(d.hold).x, c.pos(d.hold).y, c.t]; const l = a.filter(s => s !== d.hold); if (l.length) { d.hold = R.pick(l); d.boom = c.t + R.r(6, 10); d.cd = c.t + 1; } return; }
    if (c.t > d.cd) for (const s of a) if (s !== d.hold && dist(c.pos(s), c.pos(d.hold)) < 82) { d.hold = s; d.cd = c.t + .7; break; }
  },
  ai(p, c, s) { const h = c.d.hold; if (h === s) return toward(p, near(p, foes(c, s)) || p, .93); const q = c.pos(h), v = toward(p, q); if (v.d > 420) return wander(p, c); const w = toward(p, { x: 500, y: 500 }); return { x: -v.x + w.x * w.d / 500, y: -v.y + w.y * w.d / 500 }; },
  draw(c, g) {
    checker(g, '#f2c66d', '#eebb57'); const d = c.d, left = d.boom - c.t;
    if (d.bx && c.t - d.bx[2] < .6) { const k = (c.t - d.bx[2]) / .6; circ(g, d.bx[0], d.bx[1], 220 * k, '#e8352e'); circ(g, d.bx[0], d.bx[1], 150 * k, '#ffd23f'); if (c.loc.b !== d.bx[2]) { c.loc.b = d.bx[2]; sfx('boom'); } }
    if (c.loc.h !== d.hold) { c.loc.h = d.hold; if (d.hold === c.seat) sfx('ng'); }
    drawAll(c, g); if (c.out(d.hold)) return; const p = c.pos(d.hold), k = 1 + Math.sin(c.t * (left < 3 ? 26 : 9)) * .1;
    circ(g, p.x + 34, p.y - 44, 30 * k, left < 3 && Math.sin(c.t * 26) > 0 ? '#e8352e' : INK); circ(g, p.x + 24, p.y - 54, 7, '#fff'); line(g, p.x + 50, p.y - 68, p.x + 60, p.y - 84, '#b5793a', 6); circ(g, p.x + 62, p.y - 88, 9 * k, '#ffd23f');
    if (d.hold === c.seat) txt(g, '誰かに渡せ！', 500, 80, 56, '#e8352e', { st: '#fff' });
  }
});

GAME(3, 'paint', 'ぬりぬり陣取り', 0, '歩いた床が自分の色になる。一番広く塗った人の勝ち！', 'ドラッグで移動', {
  time: 40, bg: '#fff', init: (c, s, i) => body(c, i, 380, 480),
  hinit: () => ({ g: '.'.repeat(400), sc: {} }),
  move(p, i, dt, c, s) { walk(p, i, dt, { spd: 360 }); bump(p, c, s); },
  host(c) { const a = c.d.g.split(''); for (const s of c.ps) { const p = c.pos(s); a[clamp(p.y / 50 | 0, 0, 19) * 20 + clamp(p.x / 50 | 0, 0, 19)] = s; } c.d.g = a.join(''); const sc = {}; for (const s of c.ps) sc[s] = 0; for (const ch of a) if (ch !== '.') sc[ch]++; c.d.sc = sc; },
  ai(p, c, s) {
    if (!p._q || c.t > p._qt || dist(p, p._q) < 25) { let b = null, bd = 1e9; for (let k = 0; k < 14; k++) { const i = R.i(400); if (c.d.g[i] == s) continue; const q = { x: i % 20 * 50 + 25, y: (i / 20 | 0) * 50 + 25 }, e = dist(p, q); if (e < bd) { bd = e; b = q; } } p._q = b || { x: 500, y: 500 }; p._qt = c.t + 2; }
    return toward(p, p._q, .9);
  },
  score: (c, s) => c.d.sc[s] || 0, fmt: v => v + 'マス',
  draw(c, g) {
    floorOf(g, '#f4efe2'); const d = c.d.g; for (let i = 0; i < 400; i++) { const x = i % 20 * 50, y = (i / 20 | 0) * 50; if (d[i] !== '.') { g.fillStyle = SEATC[d[i]] + 'cc'; g.fillRect(x, y, 50, 50); } g.strokeStyle = 'rgba(28,37,65,.07)'; g.lineWidth = 2; g.strokeRect(x, y, 50, 50); }
    drawAll(c, g); const l = c.ps.map(s => [s, c.d.sc[s] || 0]).sort((a, b) => b[1] - a[1])[0]; bubble(g, `1位 ${c.pl(l[0]).n} ${l[1]}マス`, 500, 45, 28);
  }
});

const FLOORN = 14;
GAME(4, 'floor', '床ヌケパニック', 0, '踏んだ床は少しあとに消える。止まらず動いて、最後まで落ちるな！', 'ドラッグで移動、ボタンでジャンプ', {
  ...SURV, time: 60, btn: 'ジャンプ', bg: '#27406f',
  init: (c, s, i) => body(c, i, 330), hinit: () => ({ f: Array(FLOORN * FLOORN).fill(0) }),
  at: p => clamp(p.y / (1000 / FLOORN) | 0, 0, FLOORN - 1) * FLOORN + clamp(p.x / (1000 / FLOORN) | 0, 0, FLOORN - 1),
  gone(c, i) { const s = c.d.f[i] / 10; return s && c.t > s + .75 && c.t < s + 3 + s * .3; },
  move(p, i, dt, c, s) { walk(p, i, dt, { spd: 250, jump: 1, b: [15, 15, 985, 985] }); bump(p, c, s); if (c.t > 1 && p.z <= 0 && this.gone(c, this.at(p))) { p._fl = (p._fl || 0) + dt; if (p._fl > .07) fell(p, c, s); } else p._fl = 0; },
  host(c) { for (const s of c.alive()) { const p = c.pos(s); if (p.z > 8) continue; const i = this.at(p), f = c.d.f[i] / 10; if (!f || c.t > f + 3 + f * .3) c.d.f[i] = Math.max(1, Math.round(c.t * 10)); } },
  ai(p, c) {
    if (!p._a || c.t > p._at) { let b = -1e9; for (let k = 0; k < 12; k++) { const a = R() * TAU; let q = 0; for (let m = 1; m < 5; m++) { const z = { x: p.x + Math.cos(a) * m * 62, y: p.y + Math.sin(a) * m * 62 }; if (z.x < 20 || z.x > 980 || z.y < 20 || z.y > 980) q -= 3; else { const j = this.at(z); q += this.gone(c, j) ? -4 / m : c.d.f[j] && c.t < c.d.f[j] / 10 + 1 ? -2 / m : 1; } } q += R(); if (q > b) { b = q; p._a = a; } } p._at = c.t + .22; }
    const n = { x: p.x + Math.cos(p._a) * 55, y: p.y + Math.sin(p._a) * 55 }; return { x: Math.cos(p._a), y: Math.sin(p._a), b: this.gone(c, this.at(n)) };
  },
  draw(c, g) {
    floorOf(g, '#1d3159'); const z = 1000 / FLOORN;
    c.d.f.forEach((v, i) => { if (this.gone(c, i)) return; const x = i % FLOORN * z, y = (i / FLOORN | 0) * z, s = v / 10, hot = v && c.t < s + .75; const j = hot ? Math.sin(c.t * 50 + i) * 2.5 : 0; rr(g, x + 3 + j, y + 9, z - 6, z - 8, 9, hot ? '#a83226' : '#2d86a8'); rr(g, x + 3 + j, y + 3, z - 6, z - 10, 9, hot ? '#ff7f50' : (i + (i / FLOORN | 0)) % 2 ? '#8fdcf0' : '#b5e9f5'); });
    drawAll(c, g, { r: 30 });
  }
});

GAME(5, 'crown', '王冠ドロボー', 0, '王冠を持っている間だけ得点が増える。触って奪い、逃げきれ！', 'ドラッグで移動、ボタンでダッシュ', {
  time: 45, btn: 'ダッシュ', bg: '#a5d86e', init: (c, s, i) => body(c, i, 360),
  hinit: () => ({ hold: -1, cd: 0, sc: {} }),
  move(p, i, dt, c, s) { walk(p, i, dt, { spd: c.d.hold === s ? 300 : 335, dash: 1 }); bump(p, c, s); },
  host(c, dt) { const d = c.d; if (d.hold < 0) { const s = c.ps.find(s => dist(c.pos(s), { x: 500, y: 500 }) < 70); if (s !== undefined) { d.hold = s; d.cd = c.t + 1; } return; } d.sc[d.hold] = +((d.sc[d.hold] || 0) + dt).toFixed(3); if (c.t > d.cd) for (const s of c.ps) if (s !== d.hold && dist(c.pos(s), c.pos(d.hold)) < 78) { d.hold = s; d.cd = c.t + 1; break; } },
  ai(p, c, s) { const h = c.d.hold; if (h < 0) return toward(p, { x: 500, y: 500 }); if (h === s) { const q = near(p, foes(c, s)), v = toward(p, q), w = toward(p, { x: 500, y: 500 }); return { x: -v.x + w.x * w.d / 450, y: -v.y + w.y * w.d / 450, b: v.d < 150 && R() < .1 }; } const v = toward(p, c.pos(h), .92); v.b = v.d < 230 && R() < .04; return v; },
  score: (c, s) => Math.round((c.d.sc[s] || 0) * 10) / 10, fmt: v => v.toFixed(1) + '秒',
  draw(c, g) {
    checker(g, '#a5d86e', '#98cd60', 8); if (c.loc.h !== c.d.hold) { c.loc.h = c.d.hold; sfx('get'); } drawAll(c, g); const p = c.d.hold < 0 ? { x: 500, y: 560 } : c.pos(c.d.hold); const x = p.x, y = p.y - 62 + Math.sin(c.t * 6) * 4;
    g.beginPath(); g.moveTo(x - 32, y); g.lineTo(x - 36, y - 34); g.lineTo(x - 16, y - 18); g.lineTo(x, y - 42); g.lineTo(x + 16, y - 18); g.lineTo(x + 36, y - 34); g.lineTo(x + 32, y); g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); circ(g, x, y - 12, 5, '#e8352e');
    c.ps.forEach((s, i) => { const w = 1000 / c.ps.length; animal(g, i * w + 32, 36, 18, c.pl(s).l); txt(g, (c.d.sc[s] || 0).toFixed(1), i * w + 86, 36, 26, INK, { st: '#fff', max: w - 60 }); });
  }
});

GAME(13, 'ox', '○×ダッシュ', 2, '正しいと思ったら○へ、違うと思ったら×へ走れ。はずれの床は抜ける！', 'ドラッグで移動', {
  time: 999, bg: '#fff', init: (c, s, i) => body(c, i, 110, 620),
  hinit: () => ({ r: 0, ph: 'q', t: 0, q: R.shuf(range(OX.length)).slice(0, 6), sc: {}, w: {} }),
  move(p, i, dt, c, s) { if (c.d.ph === 'a' && c.d.w[s]) { p._f = 1; return; } if (p._f) { p._f = 0; p.x = 500 + (c.ps.indexOf(s) - 3.5) * 40; p.y = 620; p.vx = p.vy = 0; } walk(p, i, dt, { spd: 400, b: [40, 330, 960, 950] }); bump(p, c, s); },
  host(c) { const d = c.d, e = c.t - d.t; if (d.ph === 'q' && e > 7) { d.ph = 'a'; d.t = c.t; d.w = {}; for (const s of c.ps) { if ((c.pos(s).x < 500 ? 1 : 0) === OX[d.q[d.r]][1]) d.sc[s] = (d.sc[s] || 0) + 1; else d.w[s] = 1; } } else if (d.ph === 'a' && e > 2.2) { if (d.r >= 5) d.done = 1; else { d.r++; d.ph = 'q'; d.t = c.t; d.w = {}; } } },
  over: c => c.d.done, score: (c, s) => c.d.sc[s] || 0, fmt: v => v + '問正解',
  ai(p, c) { const d = c.d; if (p._r !== d.r) { p._r = d.r; const right = R() < .68 ? OX[d.q[d.r]][1] : 1 - OX[d.q[d.r]][1]; p._q = { x: right ? R.r(90, 420) : R.r(580, 910), y: R.r(420, 900) }; p._d = c.t + R.r(.8, 3); } if (c.t < p._d) return {}; const v = toward(p, p._q); return v.d < 25 ? {} : v; },
  draw(c, g) {
    const d = c.d, q = OX[d.q[d.r]], a = d.ph === 'a'; if (c.loc.k !== d.r + d.ph) { c.loc.k = d.r + d.ph; if (a) sfx(d.w[c.seat] ? 'ng' : 'ok'); }
    floorOf(g, INK); for (const [i, ch, col, dk] of [[1, '○', '#ff8d80', '#e8352e'], [0, '×', '#7fb5f5', '#2f7de1']]) { if (a && q[1] !== i) continue; g.fillStyle = col; g.fillRect(i ? 0 : 504, 300, 496, 700); txt(g, ch, i ? 248 : 752, 650, 360, dk, { w: 900 }); }
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 290); txt(g, `第${d.r + 1}問 / 6`, 500, 50, 30, '#667'); txt(g, q[0], 500, 140, 50, INK, { max: 940 }); if (a) txt(g, q[1] ? '正解は ○' : '正解は ×', 500, 225, 52, '#e8352e'); else { const k = clamp(1 - (c.t - d.t) / 7, 0, 1); rr(g, 60, 210, 880, 26, 13, '#e6e9ef'); rr(g, 60, 210, 880 * k, 26, 13, k < .3 ? '#e8352e' : '#1f9d55'); }
    drawAll(c, g, s => a && d.w[s] ? { r: 36 * clamp(1 - (c.t - d.t) * 1.4, .01, 1), noname: 1, mood: 'ng' } : {});
  }
});

const NPCS = 22;
function crowd(c) { // 全員の画面で同じ動きになるロボの群れ
  const L = c.loc; if (!L.n) { L.k = 0; L.n = range(NPCS).map(i => { const r = c.rand(900 + i); return { r, x: r.r(80, 920), y: r.r(90, 920), dx: 0, dy: 0, e: 0, f: 0 }; }); }
  const K = Math.floor(c.t * 30); while (L.k < K) { L.k++; for (const n of L.n) { if (L.k >= n.e) { n.e = L.k + 12 + n.r.i(45); if (n.r() < .33) n.dx = n.dy = 0; else { const a = n.r.i(8) * Math.PI / 4; n.dx = Math.cos(a) * 5; n.dy = Math.sin(a) * 5; n.f = a; } } n.x += n.dx; n.y += n.dy; if (n.x < 50 || n.x > 950) { n.dx *= -1; n.x = clamp(n.x, 50, 950); n.f = Math.atan2(n.dy, n.dx); } if (n.y < 70 || n.y > 940) { n.dy *= -1; n.y = clamp(n.y, 70, 940); n.f = Math.atan2(n.dy, n.dx); } } }
  return L.n;
}
GAME(20, 'robo', 'ロボのふり', 3, 'ロボの群れにまぎれて、人間っぽい相手を捕まえろ。本物のロボを捕まえると数秒動けない！', 'ドラッグで移動、ボタンで捕まえる', {
  min: 4, time: 60, btn: '捕まえる', bg: '#d7dde6',
  init: (c, s) => { const r = c.rand(50 + s); return { x: r.r(90, 910), y: r.r(100, 900), vx: 0, vy: 0, f: 0, da: 0, cd: 2, kn: 0, z: 0, st: 0, pn: 0, pt: -1, out: 0 }; },
  hinit: () => ({ out: {}, sc: {}, n: {}, log: [] }),
  move(p, i, dt, c, s) {
    if (c.out(s)) return; if (p.st > c.t) return; const m = Math.hypot(i.x || 0, i.y || 0); p.cd = Math.max(0, p.cd - dt);
    if (m > .25) { const a = Math.round(Math.atan2(i.y, i.x) / (Math.PI / 4)) * Math.PI / 4; p.f = a; p.x = clamp(p.x + Math.cos(a) * 150 * dt, 50, 950); p.y = clamp(p.y + Math.sin(a) * 150 * dt, 70, 940); }
    if (i.b && p.cd <= 0) { p.cd = 1; const l = [...crowd(c).map((n, k) => ({ x: n.x, y: n.y, k: 100 + k })), ...foes(c, s).map(f => ({ x: f.x, y: f.y, k: f.s }))]; const q = near(p, l); if (q && dist(p, q) < 115) { p.pn++; p.pt = q.k; if (q.k >= 100) { p.st = c.t + 3; if (s === c.seat) sfx('ng'); } else if (s === c.seat) sfx('ok'); } }
  },
  host(c) { const d = c.d; for (const s of c.ps) { const p = c.st(s); if (p.pn !== (d.n[s] || 0)) { d.n[s] = p.pn; if (p.pt < 100 && !c.out(p.pt)) { d.out[p.pt] = c.t; d.sc[s] = (d.sc[s] || 0) + 3; d.log.push([s, p.pt]); d.log = d.log.slice(-3); } } } },
  over: c => c.alive().length <= 1,
  score: (c, s) => (c.d.sc[s] || 0) + (c.out(s) ? 0 : 2), fmt: v => v + '点',
  ai(p, c, s) { if (!p._e || c.t > p._e) { p._e = c.t + R.r(.5, 2); p._v = R() < .3 ? { x: 0, y: 0 } : (a => ({ x: Math.cos(a), y: Math.sin(a) }))(R.i(8) * Math.PI / 4); } const q = near(p, foes(c, s)); return { ...p._v, b: c.t > 8 && q && dist(p, q) < 105 && R() < .006 }; },
  draw(c, g) {
    checker(g, '#d7dde6', '#cbd3de', 8); const l = crowd(c).map(n => ({ x: n.x, y: n.y, f: n.f })); for (const s of c.alive()) { const p = c.pos(s); l.push({ x: p.x, y: p.y, f: c.st(s).f, s, st: c.st(s).st > c.t }); }
    l.sort((a, b) => a.y - b.y).forEach(n => { robot(g, n.x, n.y, 34, n.f); if (n.st) bubble(g, `${c.pl(n.s).n}：まちがえた！`, n.x, n.y - 80, 24); if (n.s === c.seat) { g.beginPath(); g.moveTo(n.x - 14, n.y - 78); g.lineTo(n.x + 14, n.y - 78); g.lineTo(n.x, n.y - 58); g.closePath(); g.fillStyle = '#e8352e'; g.fill(); } });
    c.d.log.forEach((e, i) => bubble(g, `${c.pl(e[0]).n} が ${c.pl(e[1]).n} を捕まえた`, 500, 40 + i * 52, 26)); if (c.out(c.seat)) txt(g, '捕まった…', 500, 900, 60, '#e8352e', { st: '#fff' });
    txt(g, `のこり${c.alive().length}人`, 900, 965, 34, INK, { st: '#fff' });
  }
});

GAME(21, 'snow', '雪合戦バトル', 0, '雪玉を3回くらうと脱落。よけて投げて、最後まで残れ！', 'ドラッグで移動、ボタンで向いている方へ投げる', {
  ...SURV, time: 70, btn: '投げる', bg: '#dff1fa',
  init: (c, s, i) => ({ ...body(c, i, 380), f: i / c.ps.length * TAU + Math.PI / 2, hp: 3, sh: [], sn: 0 }),
  move(p, i, dt, c, s) {
    walk(p, i, dt, { spd: 290 }); bump(p, c, s); if (i.b && !(p._c > c.t)) { p._c = c.t + .55; p.sn++; p.sh = [...p.sh, [p.sn, Math.round(p.x), Math.round(p.y), p.f, c.t]].slice(-3); if (s === c.seat) sfx('tap'); }
    if (p._iv > c.t) return; p._h ||= {}; for (const o of c.ps) { if (o === s) continue; for (const b of c.st(o).sh) { const a = c.t - b[4]; if (a < 0 || a > 1.5 || p._h[o + '_' + b[0]]) continue; if (Math.hypot(b[1] + Math.cos(b[3]) * 620 * a - p.x, b[2] + Math.sin(b[3]) * 620 * a - p.y) < 48) { p._h[o + '_' + b[0]] = 1; p.hp--; p._iv = c.t + 1; p.iv = c.t + 1; p.vx = Math.cos(b[3]) * 420; p.vy = Math.sin(b[3]) * 420; if (s === c.seat) sfx('ng'); if (p.hp <= 0) fell(p, c, s); return; } } }
  },
  ai(p, c, s) { const q = near(p, foes(c, s)); if (!q) return {}; const v = toward(p, q), w = wander(p, c); if (v.d < 480 && R() < .035) return { x: v.x + gauss() * .18, y: v.y + gauss() * .18, b: 1 }; return v.d > 420 ? v : w; },
  draw(c, g) {
    floorOf(g, '#e4f4fb'); for (let i = 0; i < 26; i++) ell(g, (i * 271) % 1000, (i * 389) % 1000, 46, 16, '#cfe7f3'); drawAll(c, g, s => ({ alpha: c.st(s).iv > c.t && Math.sin(c.t * 40) > 0 ? .35 : 1 }));
    for (const s of c.alive()) { const p = c.pos(s), f = c.st(s).f; for (let i = 0; i < 3; i++) circ(g, p.x - 20 + i * 20, p.y + 48, 7, i < c.st(s).hp ? '#e8352e' : '#b8c4d0'); line(g, p.x + Math.cos(f) * 46, p.y + Math.sin(f) * 46, p.x + Math.cos(f) * 64, p.y + Math.sin(f) * 64, SEATC[s], 9); }
    for (const s of c.ps) for (const b of c.st(s).sh) { const a = c.t - b[4]; if (a > 0 && a < 1.5) { const x = b[1] + Math.cos(b[3]) * 620 * a, y = b[2] + Math.sin(b[3]) * 620 * a; circ(g, x, y, 17, '#fff'); g.strokeStyle = SEATC[s]; g.lineWidth = 5; g.stroke(); } }
  }
});

GAME(22, 'coin', 'コインラッシュ', 0, '次々に出てくるコインを集めろ。大きいコインは3点、爆弾はマイナス3点！', 'ドラッグで移動、ボタンでダッシュ', {
  time: 40, btn: 'ダッシュ', bg: '#f7dfa5', init: (c, s, i) => body(c, i, 330, 480), hinit: () => ({ co: [], n: 0, sc: {} }),
  move(p, i, dt, c, s) { walk(p, i, dt, { spd: 350, dash: 1 }); bump(p, c, s, 500); },
  host(c) { const d = c.d; while (d.co.length < 13) { const r = R(); d.co.push([++d.n, Math.round(R.r(60, 940)), Math.round(R.r(80, 840)), r < .12 ? 2 : r < .3 ? 1 : 0]); } for (const s of c.ps) { const p = c.pos(s); d.co = d.co.filter(k => { if (Math.hypot(k[1] - p.x, k[2] - p.y) > 58) return true; d.sc[s] = (d.sc[s] || 0) + [1, -3, 3][k[3]]; return false; }); } },
  ai(p, c) { const l = c.d.co.filter(k => k[3] !== 1).map(k => ({ x: k[1], y: k[2] })); const q = near(p, l); return q ? toward(p, q, .8) : {}; },
  score: (c, s) => c.d.sc[s] || 0, fmt: v => v + '点',
  draw(c, g) {
    checker(g, '#f7dfa5', '#f3d590'); for (const k of c.d.co) { const [, x, y, t] = k, w = Math.abs(Math.cos(c.t * 3 + k[0])); if (t === 1) { circ(g, x, y, 26, INK); line(g, x + 14, y - 22, x + 24, y - 36, '#b5793a', 5); circ(g, x + 25, y - 39, 7, '#e8352e'); txt(g, '-3', x, y, 24, '#fff'); } else { const r = t ? 34 : 22; ell(g, x, y, r * Math.max(.25, w), r, t ? '#ff9d2e' : '#ffd23f'); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); } }
    drawAll(c, g); const v = c.d.sc[c.seat] || 0; if (c.loc.v !== undefined && v !== c.loc.v) sfx(v > c.loc.v ? 'get' : 'boom'); c.loc.v = v; scoreTags(c, g);
  }
});

const LN = 40, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
GAME(23, 'line', 'ラインカット', 0, '走ったあとに壁が残る。壁にぶつかったら脱落。相手の道をふさげ！', 'ドラッグした方向へ曲がる', {
  ...SURV, time: 75, bg: '#16324a',
  start(c, i) { const p = ring(i, c.ps.length, 14, 20, 20); const a = Math.atan2(20 - p.y, 20 - p.x); return [Math.round(p.x), Math.round(p.y), (Math.round(a / (Math.PI / 2)) + 4) % 4]; },
  init(c, s, i) { return { dir: this.start(c, i)[2], out: 0 }; },
  hinit(c) { const h = {}, g = Array(LN * LN).fill('.'); c.ps.forEach((s, i) => { h[s] = this.start(c, i); g[h[s][1] * LN + h[s][0]] = s; }); return { h, g: g.join(''), n: 0, out: {} }; },
  move(p, i, dt, c, s) { if (Math.hypot(i.x || 0, i.y || 0) > .3) { const d = Math.abs(i.x) > Math.abs(i.y) ? (i.x > 0 ? 0 : 2) : (i.y > 0 ? 1 : 3); if ((d + 2) % 4 !== c.d.h[s][2]) p.dir = d; } },
  host(c) { const d = c.d; if (c.t < d.n / 8.5) return; d.n++; const g = d.g.split(''); const nx = {}; for (const s of c.alive()) { const h = d.h[s]; let r = c.st(s).dir; if ((r + 2) % 4 === h[2]) r = h[2]; h[2] = r; nx[s] = [h[0] + DIRS[r][0], h[1] + DIRS[r][1]]; } for (const s in nx) { const [x, y] = nx[s]; const head = Object.keys(nx).some(o => o !== s && nx[o][0] === x && nx[o][1] === y); if (x < 0 || y < 0 || x >= LN || y >= LN || g[y * LN + x] !== '.' || head) d.out[s] = c.t; } for (const s in nx) if (!d.out[s]) { d.h[s][0] = nx[s][0]; d.h[s][1] = nx[s][1]; g[nx[s][1] * LN + nx[s][0]] = s; } d.g = g.join(''); },
  ai(p, c, s) { const h = c.d.h[s]; if (p._n === c.d.n) return {}; p._n = c.d.n; const free = r => { let k = 0, x = h[0], y = h[1]; while (k < 14) { x += DIRS[r][0]; y += DIRS[r][1]; if (x < 0 || y < 0 || x >= LN || y >= LN || c.d.g[y * LN + x] !== '.') break; k++; } return k; }; const now = free(h[2]); if (now > 2 && R() > .05) return {}; const o = [(h[2] + 1) % 4, (h[2] + 3) % 4].map(r => [r, free(r) + R()]).sort((a, b) => b[1] - a[1])[0]; return o[1] > now ? { x: DIRS[o[0]][0], y: DIRS[o[0]][1] } : {}; },
  draw(c, g) {
    floorOf(g, '#16324a'); const z = 25; g.strokeStyle = '#21455f'; g.lineWidth = 2; for (let i = 0; i <= 20; i++) { g.beginPath(); g.moveTo(i * 50, 0); g.lineTo(i * 50, 1000); g.moveTo(0, i * 50); g.lineTo(1000, i * 50); g.stroke(); }
    const d = c.d; for (let i = 0; i < d.g.length; i++) if (d.g[i] !== '.') { g.fillStyle = d.out[d.g[i]] ? '#50687a' : SEATC[d.g[i]]; g.fillRect(i % LN * z, (i / LN | 0) * z, z, z); }
    for (const s of c.ps) { const h = d.h[s], L = c.loc['p' + s] ||= { x: h[0], y: h[1] }; L.x = lerp(L.x, h[0], .35); L.y = lerp(L.y, h[1], .35); const x = L.x * z + 12, y = L.y * z + 12; circ(g, x, y, 25, '#fff'); animal(g, x, y, 20, c.pl(s).l, { mood: d.out[s] ? 'ng' : '' }); if (!d.out[s]) txt(g, s === c.seat ? 'あなた' : c.pl(s).n, x, y - 48, 22, '#fff', { st: INK }); }
  }
});

function meteors(c) { if (!c.loc.m) { const r = c.rand(7); let t = 1.5; c.loc.m = []; while (t < 70) { c.loc.m.push({ t, x: r.r(40, 960), y: r.r(60, 950), r: r.r(75, 130) + t * .8 }); t += Math.max(.1, .62 - t * .0115) * r.r(.6, 1.3); } } return c.loc.m; }
GAME(24, 'meteor', '隕石よけろ', 0, '影が出た場所に隕石が落ちてくる。どんどん増える隕石から逃げきれ！', 'ドラッグで移動', {
  ...SURV, time: 65, bg: '#e3a36f', init: (c, s, i) => body(c, i, 300),
  move(p, i, dt, c, s) { walk(p, i, dt, { spd: 345 }); bump(p, c, s); for (const m of meteors(c)) if (c.t >= m.t && c.t < m.t + .12 && Math.hypot(p.x - m.x, p.y - m.y) < m.r + 8) fell(p, c, s); },
  ai(p, c) { let x = 0, y = 0, n = 0; for (const m of meteors(c)) if (m.t > c.t && m.t < c.t + .85) { const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < m.r + 55) { x += (p.x - m.x) / (d || 1); y += (p.y - m.y) / (d || 1); n++; } } if (n) { const w = toward(p, { x: 500, y: 500 }); return { x: x + w.x * .35, y: y + w.y * .35 }; } const w = wander(p, c); return { x: w.x * .5, y: w.y * .5 }; },
  draw(c, g) {
    floorOf(g, '#e3a36f'); for (let i = 0; i < 22; i++) ell(g, (i * 311) % 1000, (i * 197) % 1000, 34, 13, '#d4915c'); const L = meteors(c).filter(m => c.t > m.t - 1.15 && c.t < m.t + .45);
    for (const m of L) { const k = (c.t - m.t + 1.15) / 1.15; if (c.t < m.t) { circ(g, m.x, m.y, m.r, 'rgba(120,20,20,.25)'); circ(g, m.x, m.y, m.r * k, 'rgba(120,20,20,.35)'); g.strokeStyle = '#e8352e'; g.lineWidth = 5; circ(g, m.x, m.y, m.r); g.stroke(); } else { const e = (c.t - m.t) / .45; circ(g, m.x, m.y, m.r * (1 + e * .2), `rgba(255,120,40,${1 - e})`); circ(g, m.x, m.y, m.r * .6 * (1 - e), '#ffd23f'); if (!m.s) { m.s = 1; sfx('boom'); } } }
    drawAll(c, g); for (const m of L) if (c.t < m.t) { const q = (m.t - c.t) / 1.15; const x = m.x + q * 320, y = m.y - q * 1000; line(g, x, y, x + 70, y - 200, 'rgba(255,170,60,.75)', m.r * .7); circ(g, x, y, m.r * .5, '#6b4436'); circ(g, x - 12, y - 8, m.r * .13, '#4d2f25'); }
  }
});

GAME(25, 'hockey', '氷上ホッケー', 0, '2チームに分かれて、相手のゴールへパックを入れろ。先に5点か、時間切れで決着！', 'ドラッグで移動、ボタンでダッシュ', {
  time: 60, btn: 'ダッシュ', bg: '#dceffa',
  team: (c, s) => c.ps.indexOf(s) % 2,
  init(c, s, i) { const t = i % 2; return { ...body(c, 0), x: t ? 780 : 220, y: 320 + (i >> 1) * 120 }; },
  hinit: () => ({ k: [500, 500, 0, 0], g: [0, 0], w: 0 }),
  move(p, i, dt, c, s) { walk(p, i, dt, { spd: 360, acc: 5, dash: 1, b: [50, 200, 950, 800] }); bump(p, c, s, 350); },
  host(c, dt) {
    const d = c.d, k = d.k; if (c.t < d.w) return; k[0] += k[2] * dt; k[1] += k[3] * dt; k[2] *= Math.exp(-.35 * dt); k[3] *= Math.exp(-.35 * dt);
    for (const s of c.ps) { const p = c.pos(s), v = c.st(s), dx = k[0] - p.x, dy = k[1] - p.y, q = Math.hypot(dx, dy) || 1; if (q < 74) { const nx = dx / q, ny = dy / q; k[0] = p.x + nx * 75; k[1] = p.y + ny * 75; const rv = (k[2] - v.vx) * nx + (k[3] - v.vy) * ny; if (rv < 0) { k[2] -= 1.8 * rv * nx; k[3] -= 1.8 * rv * ny; } } }
    const sp = Math.hypot(k[2], k[3]); if (sp > 1150) { k[2] *= 1150 / sp; k[3] *= 1150 / sp; }
    if (k[1] < 190) { k[1] = 190; k[3] = Math.abs(k[3]); } if (k[1] > 810) { k[1] = 810; k[3] = -Math.abs(k[3]); }
    const goal = k[1] > 380 && k[1] < 620; if (k[0] < 40 || k[0] > 960) { if (goal) { if (k[0] < 5 || k[0] > 995) { d.g[k[0] < 500 ? 1 : 0]++; d.k = [500, 500, 0, 0]; d.w = c.t + 1.2; } } else { k[0] = clamp(k[0], 40, 960); k[2] *= -.95; } }
    d.k = d.k.map(v => Math.round(v * 10) / 10);
  },
  over: c => c.d.g[0] >= 5 || c.d.g[1] >= 5, score(c, s) { return c.d.g[this.team(c, s)]; }, fmt: v => v + '点チーム',
  ai(p, c, s) { const t = this.team(c, s), k = { x: c.d.k[0], y: c.d.k[1] }, back = t ? 60 : -60, i = c.ps.indexOf(s) >> 1; if (i % 2 && (t ? k.x < 550 : k.x > 450)) return toward(p, { x: t ? 800 : 200, y: lerp(500, k.y, .5) }, .7); const q = { x: k.x + back, y: k.y + (k.y - 500) * .1 }; const v = toward(p, q, .82); if (v.d < 35) return { x: t ? -1 : 1, y: (500 - p.y) / 400, b: R() < .12 }; return v; },
  draw(c, g) {
    floorOf(g, '#9cc7de'); rr(g, 15, 165, 970, 670, 60, '#f4fbff'); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); line(g, 500, 170, 500, 830, '#ff8d80', 8); g.strokeStyle = '#7fb5f5'; g.lineWidth = 8; circ(g, 500, 500, 100); g.stroke(); rr(g, 0, 380, 34, 240, 6, '#e8352e'); rr(g, 966, 380, 34, 240, 6, '#2f7de1');
    txt(g, c.d.g[0], 400, 90, 110, '#e8352e', { st: '#fff' }); txt(g, '-', 500, 85, 80); txt(g, c.d.g[1], 600, 90, 110, '#2f7de1', { st: '#fff' });
    const n = c.d.g[0] + c.d.g[1]; if (c.loc.g !== n) { if (n) sfx('end'); c.loc.g = n; } const L = c.loc.k ||= [500, 500]; const far = Math.abs(L[0] - c.d.k[0]) > 250; L[0] = far ? c.d.k[0] : lerp(L[0], c.d.k[0], .5); L[1] = far ? c.d.k[1] : lerp(L[1], c.d.k[1], .5); ell(g, L[0], L[1] + 9, 36, 30, '#111'); ell(g, L[0], L[1], 36, 30, INK); ell(g, L[0], L[1], 20, 15, '#4a5780');
    for (const s of c.ps) { const p = c.pos(s); g.strokeStyle = this.team(c, s) ? '#2f7de1' : '#e8352e'; g.lineWidth = 9; ell(g, p.x, p.y + 30, 50, 24); g.stroke(); } drawAll(c, g); if (c.seat >= 0) txt(g, `あなたは${this.team(c, c.seat) ? '青' : '赤'}チーム。${this.team(c, c.seat) ? '左' : '右'}のゴールをねらえ`, 500, 915, 34, INK);
  }
});

GAME(26, 'zombie', 'ゾンビ鬼ごっこ', 0, 'ゾンビに触られるとゾンビになる。人間のまま逃げきるか、仲間を増やせ！', 'ドラッグで移動、ボタンでダッシュ', {
  time: 45, btn: 'ダッシュ', min: 3, bg: '#8fa98a', init: (c, s, i) => body(c, i, 360),
  hinit: c => { const s = R.pick(c.ps); return { z: { [s]: .1 }, f: s, n: {} }; },
  move(p, i, dt, c, s) { const z = c.d.z[s]; if (z && c.t < z + 1.2) return; walk(p, i, dt, { spd: z ? 285 : 330, dash: 1 }); bump(p, c, s); },
  host(c) { const z = c.d.z; for (const a of c.ps) if (z[a] && c.t > z[a] + 2) for (const b of c.ps) if (!z[b] && dist(c.pos(a), c.pos(b)) < 76) { z[b] = c.t; c.d.n[a] = (c.d.n[a] || 0) + 1; } },
  over: c => c.ps.every(s => c.d.z[s]), score: (c, s) => Math.round((s === c.d.f ? 0 : c.d.z[s] || 55) + (c.d.n[s] || 0) * 8), fmt: v => v + '点',
  ai(p, c, s) { const z = c.d.z, L = c.ps.filter(q => q !== s && !!z[q] !== !!z[s]).map(q => c.pos(q)), q = near(p, L); if (!q) return {}; const v = toward(p, q, .95); if (z[s]) return { ...v, b: v.d < 200 && R() < .03 }; if (v.d > 400) return wander(p, c); const w = toward(p, { x: 500, y: 500 }); return { x: -v.x + w.x * w.d / 480, y: -v.y + w.y * w.d / 480, b: v.d < 130 && R() < .07 }; },
  draw(c, g) {
    checker(g, '#8fa98a', '#86a081', 8); for (const [x, y] of [[180, 220], [810, 260], [250, 790], [770, 760]]) { rr(g, x - 30, y - 50, 60, 70, [30, 30, 4, 4], '#c8cdd3'); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); }
    const n = Object.keys(c.d.z).length; if (c.loc.n !== n) { if (c.loc.n) sfx('boom'); c.loc.n = n; }
    c.ps.slice().sort((a, b) => c.pos(a).y - c.pos(b).y).forEach(s => { const z = c.d.z[s], p = c.pos(s); if (z) circ(g, p.x, p.y, 58 + Math.sin(c.t * 8 + s) * 5, 'rgba(90,200,60,.45)'); drawPl(c, g, s, { mood: z ? 'ng' : '' }); }); if (c.d.z[c.seat]) txt(g, 'ゾンビになった！ 人間を追いかけろ', 500, 60, 42, '#1f9d55', { st: '#fff' }); else txt(g, `人間 のこり${c.ps.length - n}人`, 500, 60, 42, INK, { st: '#fff' });
  }
});

const HURD = c => c.loc.hu ||= (r => { let x = 700; const l = []; while (x < 7600) { l.push(x); x += r.r(330, 620); } return l; })(c.rand(3));
GAME(27, 'hurdle', 'ハードルダッシュ', 0, '自動で走る。ハードルをジャンプで越えてゴールを目指せ。ぶつかると転ぶ！', 'タップかボタンでジャンプ', {
  time: 50, ctl: 'tap', btn: 'ジャンプ', bg: '#e98b5b', init: () => ({ x: 0, y: 0, z: 0, vz: 0, v: 0, sl: 0, done: 0 }),
  move(p, i, dt, c, s) {
    if (p.done) return; if (p.sl > 0) { p.sl -= dt; p.v = 60; } else p.v = Math.min(470, p.v + 420 * dt); const o = p.x; p.x += p.v * dt; if (i.b && p.z <= 0 && p.sl <= 0) { p.vz = 640; p.z = .1; if (s === c.seat) sfx('jump'); } if (p.z > 0) { p.z += p.vz * dt; p.vz -= 1900 * dt; if (p.z < 0) p.z = 0; }
    for (const h of HURD(c)) if (o < h && p.x >= h && p.z < 42) { p.sl = .65; if (s === c.seat) sfx('ng'); } if (p.x >= 8000) { p.done = c.t; if (s === c.seat) sfx('win'); }
  },
  ai(p, c) { const h = HURD(c).find(h => h > p.x); if (!h) return {}; if (p._h !== h) { p._h = h; p._g = 65 + gauss() * 62; } return { b: h - p.x < p._g }; },
  over: c => c.ps.every(s => c.st(s).done), score: (c, s) => { const p = c.st(s); return p.done ? 1000 - p.done : p.x / 100; }, fmt: v => v > 200 ? (1000 - v).toFixed(2) + '秒' : v.toFixed(0) + 'm',
  draw(c, g) {
    floorOf(g, '#8fd3e8'); g.fillStyle = '#7cc95b'; g.fillRect(0, 120, 1000, 80); const n = c.ps.length, h = 780 / n, cam = c.pos(c.view).x - 220; for (let i = 0; i < 12; i++) { const x = ((i * 190 - cam * .5) % 2280 + 2280) % 2280 - 100; circ(g, x, 130, 44, '#5dab40'); }
    c.ps.forEach((s, i) => { const y0 = 200 + i * h, gy = y0 + h * .8, p = c.pos(s); g.fillStyle = i % 2 ? '#e98b5b' : '#e07d4c'; g.fillRect(0, y0, 1000, h); line(g, 0, y0, 1000, y0, '#fff', 4); for (const x of HURD(c)) { const q = x - cam; if (q > -50 && q < 1050) { line(g, q, gy, q, gy - 40, '#fff', 7); line(g, q - 4, gy - 40, q + 12, gy - 46, '#e8352e', 10); } } const gx = 8000 - cam; if (gx < 1050) for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#fff' : INK; g.fillRect(gx, y0 + k * h / 6, 22, h / 6); } const x = p.x - cam, r = Math.min(32, h * .3); if (x > -60 && x < 1060) { ell(g, x, gy + 4, r, 8, 'rgba(0,0,0,.25)'); animal(g, x, gy - r - p.z * .8 * Math.min(1, h / 110), r, c.pl(s).l, { rot: c.st(s).sl > 0 ? 1.2 : Math.sin(p.x * .04) * .1, mood: c.st(s).sl > 0 ? 'ng' : c.st(s).done ? 'ok' : '' }); } txt(g, s === c.seat ? 'あなた' : c.pl(s).n, 12, y0 + 20, 22, '#fff', { a: 'left', st: INK }); });
    rr(g, 60, 52, 880, 14, 7, '#fff'); c.ps.forEach(s => animal(g, 60 + c.pos(s).x / 8000 * 880, 58, 22, c.pl(s).l));
  }
});

const LASER = (c, t) => { const n = 1 + (t > 15) + (t > 32), a = t * .75 + t * t * .012; return range(n).map(i => a * (i === 2 ? -1.25 : 1) + i * Math.PI * (i === 1 ? 1 : .5)); };
GAME(28, 'laser', 'ぐるぐるレーザー', 0, '回るレーザーをジャンプでかわせ。だんだん速く、本数も増える！', 'ドラッグで移動、ボタンでジャンプ', {
  ...SURV, time: 60, btn: 'ジャンプ', bg: '#26314f', init: (c, s, i) => body(c, i, 320),
  move(p, i, dt, c, s) { walk(p, i, dt, { spd: 290, jump: 1 }); bump(p, c, s); const d = Math.hypot(p.x - 500, p.y - 500); if (d > 440) { p.x = 500 + (p.x - 500) / d * 440; p.y = 500 + (p.y - 500) / d * 440; } if (d < 110) { p.x = 500 + (p.x - 500) / (d || 1) * 110; p.y = 500 + (p.y - 500) / (d || 1) * 110; } const a = Math.atan2(p.y - 500, p.x - 500); if (c.t > 1.2 && p.z < 24) for (const l of LASER(c, c.t)) { const e = Math.atan2(Math.sin(a - l), Math.cos(a - l)); if (Math.abs(e) * d < 24) fell(p, c, s); } },
  ai(p, c) { const a = Math.atan2(p.y - 500, p.x - 500); let b = 0; for (const [k, l] of LASER(c, c.t + .2).entries()) { const l0 = LASER(c, c.t)[k]; if (l0 === undefined) continue; const e = Math.atan2(Math.sin(a - l), Math.cos(a - l)), e0 = Math.atan2(Math.sin(a - l0), Math.cos(a - l0)); if (Math.abs(e0) < 1 && (e * e0 <= 0 || Math.abs(e) < .07) && p._m !== Math.floor(c.t / .6)) { p._m = Math.floor(c.t / .6); b = R() > .05 + c.t * .002; } } const w = wander(p, c); return { x: w.x * .3, y: w.y * .3, b }; },
  draw(c, g) {
    floorOf(g, '#26314f'); circ(g, 500, 512, 478, '#151d33'); circ(g, 500, 500, 474, '#4e6a94'); g.strokeStyle = '#6483b0'; g.lineWidth = 5; for (const r of [160, 265, 370]) { circ(g, 500, 500, r); g.stroke(); }
    for (const l of LASER(c, c.t)) { const x = 500 + Math.cos(l) * 470, y = 500 + Math.sin(l) * 470; line(g, 500, 500, x, y, 'rgba(255,80,70,.35)', 40); line(g, 500, 500, x, y, '#ff4d42', 18); line(g, 500, 500, x, y, '#fff', 6); } circ(g, 500, 500, 64, INK); circ(g, 500, 500, 44, '#ffd23f'); circ(g, 500, 500, 22, '#e8352e'); drawAll(c, g);
  }
});

GAME(29, 'chick', 'ひよこレスキュー', 0, 'ひよこは触った人についてくる。自分の巣まで連れて帰れ。途中で横取りもOK！', 'ドラッグで移動', {
  time: 50, bg: '#a5d86e', nest: (c, s) => ring(c.ps.indexOf(s), c.ps.length, 385, 500, 455), init(c, s) { const n = this.nest(c, s); return { ...body(c, 0), x: n.x, y: n.y }; },
  hinit: () => ({ k: range(12).map(() => [Math.round(R.r(300, 700)), Math.round(R.r(260, 660)), -1]), sc: {} }),
  move(p, i, dt, c, s) { walk(p, i, dt, { spd: 335, b: [40, 60, 960, 850] }); bump(p, c, s); },
  host(c, dt) {
    const d = c.d, cnt = {}; c.loc.cd ||= {}; d.k.forEach((k, i) => { for (const s of c.ps) { const p = c.pos(s); if (k[2] !== s && !(c.loc.cd[i] > c.t) && Math.hypot(p.x - k[0], p.y - k[1]) < 56) { k[2] = s; c.loc.cd[i] = c.t + 1.2; break; } } const o = k[2]; if (o < 0) return; cnt[o] = (cnt[o] || 0) + 1; const p = c.pos(o), v = toward({ x: k[0], y: k[1] }, p), gap = 45 + cnt[o] * 30; if (v.d > gap) { const q = Math.min(330 * dt, v.d - gap); k[0] += v.x * q; k[1] += v.y * q; } const n = this.nest(c, o); if (Math.hypot(k[0] - n.x, k[1] - n.y) < 78) { d.sc[o] = (d.sc[o] || 0) + 1; k[0] = R.r(330, 670); k[1] = R.r(300, 620); k[2] = -1; c.loc.cd[i] = c.t + .5; } k[0] = Math.round(k[0] * 10) / 10; k[1] = Math.round(k[1] * 10) / 10; });
  },
  ai(p, c, s) { const m = c.d.k.filter(k => k[2] === s).length; if (p._go || m >= 3) { p._go = m > 0; return toward(p, this.nest(c, s), .9); } if (m && R() < .004) p._go = 1; const q = near(p, c.d.k.filter(k => k[2] !== s).map(k => ({ x: k[0], y: k[1] }))); return q ? toward(p, q, .85) : {}; },
  score: (c, s) => c.d.sc[s] || 0, fmt: v => v + '羽',
  draw(c, g) {
    checker(g, '#a5d86e', '#9bd062', 8); for (const s of c.ps) { const n = this.nest(c, s); ell(g, n.x, n.y + 10, 80, 56, '#8a5a36'); ell(g, n.x, n.y, 80, 54, '#c98d55'); ell(g, n.x, n.y, 60, 38, SEATC[s]); txt(g, c.d.sc[s] || 0, n.x, n.y, 44, '#fff', { st: INK }); }
    c.d.k.forEach((k, i) => { const L = c.loc['c' + i] ||= [k[0], k[1]]; if (Math.hypot(L[0] - k[0], L[1] - k[1]) > 200) { L[0] = k[0]; L[1] = k[1]; } L[0] = lerp(L[0], k[0], .3); L[1] = lerp(L[1], k[1], .3); ell(g, L[0], L[1] + 18, 16, 6, 'rgba(0,0,0,.2)'); if (k[2] >= 0) circ(g, L[0], L[1], 24, SEATC[k[2]] + '88'); animal(g, L[0], L[1] - Math.abs(Math.sin(c.t * 9 + i)) * 6, 18, 7); }); drawAll(c, g); const v = c.d.sc[c.seat] || 0; if (c.loc.v !== v) { if (v) sfx('ok'); c.loc.v = v; } scoreTags(c, g);
  }
});

const DARU = c => c.loc.dr ||= (r => { let t = 1; const l = []; while (t < 70) { const a = r.r(1.4, 3.6), b = r.r(1.1, 2.1); l.push([t, t + a, t + a + b]); t += a + b; } return l; })(c.rand(4));
GAME(30, 'daruma', 'だるまさんがころんだ', 0, '鬼がむこうを向いている間だけ進め。振り向いたときに動いていたら最初から！', '押している間だけ進む', {
  time: 55, ctl: 'tap', btn: '押して進む', bg: '#f3c98b', init: () => ({ x: 0, y: 0, v: 0, bk: 0, done: 0 }),
  look: (c, t) => { const s = DARU(c).find(s => t >= s[0] && t < s[2]); return s ? t >= s[1] : false; },
  move(p, i, dt, c, s) { if (p.done) return; if (p.bk > c.t) { p.v = 0; return; } p.v = i.h ? 1 : 0; if (p.v && c.t > 1) { p.x += dt * .058; if (this.look(c, c.t) && this.look(c, c.t - .28)) { p.x = 0; p.bk = c.t + 1.2; if (s === c.seat) sfx('ng'); } if (p.x >= 1) { p.x = 1; p.done = c.t; if (s === c.seat) sfx('win'); } } },
  ai(p, c) { const s = DARU(c).find(s => c.t >= s[0] && c.t < s[2]); if (!s) return {}; if (p._s !== s[0]) { p._s = s[0]; p._x = s[1] + R.r(-.5, .24) + (R() < .07 ? .3 : 0); p._b = s[0] + R.r(.1, .4); } return { h: c.t > p._b && c.t < p._x }; },
  over: c => c.ps.every(s => c.st(s).done), score: (c, s) => { const p = c.st(s); return p.done ? 1000 - p.done : p.x * 100; }, fmt: v => v > 200 ? (1000 - v).toFixed(1) + '秒' : v.toFixed(0) + '%',
  draw(c, g) {
    floorOf(g, '#bfe4ef'); g.fillStyle = '#f3c98b'; g.fillRect(0, 250, 1000, 750); const lk = this.look(c, c.t), s = DARU(c).find(s => c.t >= s[0] && c.t < s[2]); if (c.loc.l !== lk) { c.loc.l = lk; if (lk) sfx('count'); }
    rr(g, 440, 40, 120, 240, 20, '#8a5a36'); circ(g, 500, 60, 130, '#5dab40'); circ(g, 400, 90, 70, '#6cc04a'); circ(g, 600, 90, 70, '#6cc04a'); rr(g, 462, 225, 76, 80, 24, '#e8352e'); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); if (lk) animal(g, 500, 200, 52, 3, {}); else { circ(g, 466, 160, 17, '#8f5f3c'); circ(g, 534, 160, 17, '#8f5f3c'); circ(g, 500, 200, 52, '#8f5f3c'); g.stroke(); }
    const W = 'だるまさんがころんだ'; if (s && !lk) bubble(g, W.slice(0, Math.ceil((c.t - s[0]) / (s[1] - s[0]) * W.length)), 500, 340, 48); if (lk) txt(g, '止まれ！', 500, 340, 76, '#e8352e', { st: '#fff' });
    const n = c.ps.length; c.ps.forEach((q, i) => { const p = c.pos(q), x = (i + .5) * 1000 / n, y = 930 - p.x * 480; line(g, x, 930, x, 450, 'rgba(255,255,255,.5)', 8); drawPl(c, g, q, { p: { x, y: y + (c.st(q).v ? Math.sin(c.t * 22) * 5 : 0), z: 0 }, r: 36, mood: c.st(q).bk > c.t ? 'ng' : c.st(q).done ? 'ok' : '' }); });
  }
});
