'use strict';
// 反射神経・連打（6〜10, 31〜38）
const allDone = c => c.ps.every(s => c.st(s).done);

const FLY = c => c.loc.fl ||= (r => { let t = .5; return range(4).map(() => { const f = []; let u = t + r.r(1.2, 2.6); const n = r.i(3); for (let i = 0; i < n; i++) { f.push([u, r.i(3)]); u += r.r(1.1, 2); } const o = { a: t, f, go: u, end: u + 2 }; t = u + 3; return o; }); })(c.rand(1));
GAME(6, 'flying', 'フライング厳禁', 1, '「今だ！」が出たら最速でタップ。にせの合図で押すと失格！ 4回勝負', 'タップかボタン', {
  time: 52, ctl: 'tap', btn: 'タップ！', bg: '#f5b700', init: () => ({ r: [], done: 0 }),
  move(p, i, dt, c, s) { const L = FLY(c), k = p.r.length; if (k >= 4) { p.done = 1; return; } const q = L[k]; if (c.t < q.a) return; if (i.b) { const v = c.t - q.go; p.r = [...p.r, v < 0 ? 1.5 : +Math.min(1.2, v).toFixed(3)]; if (s === c.seat) sfx(v < 0 ? 'ng' : 'ok'); } else if (c.t > q.go + 1.2) p.r = [...p.r, 1.2]; },
  ai(p, c) { const k = p.r.length, q = FLY(c)[k]; if (!q) return {}; if (p._k !== k) { p._k = k; p._at = q.f.length && R() < .16 ? q.f[0][0] + .35 : q.go + .24 + R() * .28; } return { b: c.t > p._at }; },
  over: c => allDone(c) && c.t > FLY(c)[3].go + 1.8, score: (c, s) => -c.st(s).r.reduce((a, b) => a + b, 0), fmt: v => '合計' + (-v).toFixed(2) + '秒',
  draw(c, g) {
    const L = FLY(c), q = L.find(q => c.t < q.end) || L[3], n = L.indexOf(q), go = c.t >= q.go && c.t < q.end, fk = q.f.find(f => c.t >= f[0] && c.t < f[0] + .7); floorOf(g, go ? '#e8352e' : '#f5b700');
    if (c.loc.go !== (go ? n : -1)) { c.loc.go = go ? n : -1; if (go) sfx('go'); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + c.t * .2; g.beginPath(); g.moveTo(500, 440); g.arc(500, 440, 900, a, a + .19); g.closePath(); g.fillStyle = go ? '#f2554e' : '#ffca2e'; g.fill(); }
    txt(g, `${n + 1}回目 / 4`, 500, 70, 40, go ? '#fff' : INK); circ(g, 500, 440, 270, '#fff'); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); if (go) txt(g, '今だ！', 500, 440, 150, '#e8352e', { w: 900 }); else if (fk) txt(g, ['今日だ！', 'まだ！', '今村！'][fk[1]], 500, 440, 112, '#2f7de1', { w: 900, max: 480 }); else txt(g, '…', 500, 420, 160, INK);
    const m = c.me?.r[n]; if (m !== undefined) bubble(g, m >= 1.5 ? 'フライング！' : m >= 1.2 ? '時間切れ' : m.toFixed(3) + '秒', 500, 760, 54); strip(c, g, s => { const v = c.st(s).r[n]; return v === undefined ? '' : v >= 1.5 ? '失格' : v.toFixed(2); });
  }
});

GAME(7, 'ten', 'ピッタリ10秒', 1, '時計は途中で見えなくなる。心の中で数えて、10秒ちょうどで止めろ！', 'タップかボタンで止める', {
  time: 14, ctl: 'tap', btn: '止める', bg: '#2f7de1', init: () => ({ v: 0, done: 0 }),
  move(p, i, dt, c, s) { if (!p.done && i.b && c.t > 1) { p.v = c.t; p.done = 1; if (s === c.seat) sfx('tap'); } },
  ai(p, c) { p._a ||= 10 + gauss() * 1.1; return { b: c.t > p._a }; }, over: allDone, score: (c, s) => { const p = c.st(s); return p.done ? -Math.abs(p.v - 10) : -99; }, fmt: v => v <= -99 ? '止めず' : (-v).toFixed(2) + '秒ずれ',
  draw(c, g) { floorOf(g, '#2f7de1'); circ(g, 500, 440, 340, '#1f5fb5'); circ(g, 500, 425, 330, '#fff'); g.strokeStyle = INK; g.lineWidth = 14; g.stroke(); rr(g, 460, 40, 80, 60, 12, '#e8352e'); g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(g, 500 + Math.cos(a) * 285, 425 + Math.sin(a) * 285, 500 + Math.cos(a) * 305, 425 + Math.sin(a) * 305, INK, 8); } const me = c.me; if (me?.done) txt(g, '止めた！', 500, 425, 110, '#1f9d55'); else if (c.t < 3.2) txt(g, c.t.toFixed(1), 500, 425, 190, INK, { w: 900 }); else txt(g, '？', 500, 425, 230, '#e8352e', { w: 900 }); strip(c, g, s => c.st(s).done ? '止めた' : '…'); }
});

const BAL = c => c.loc.bl ||= (r => range(3).map(() => 22 + r.i(34)))(c.rand(2));
GAME(8, 'balloon', '風船チキンレース', 1, '連打で風船をふくらませ、割れる前に「確定」。大きいほど高得点。割れたら0点！ 3回勝負', 'タップでふくらませ、確定ボタンで止める', {
  time: 30, ctl: 'tap', btn: 'ふくらます', btn2: '確定', bg: '#8fd3e8', init: () => ({ n: 0, r: [], done: 0 }),
  move(p, i, dt, c, s) {
    const k = Math.min(2, Math.floor(c.t / 10)), T = c.t - k * 10, me = s === c.seat; while (p.r.length < k) { p.r = [...p.r, p._b ? 0 : p.n]; p.n = 0; p._b = p._f = 0; } if (p.r.length > k || p._f || p._b) { if ((p._f || p._b) && p.r.length === k && k === 2) p.done = 1; return; }
    if (T > 8.6) return; if (i.b2 && p.n) { p._f = 1; p.ok = k; if (me) sfx('ok'); } else if (i.b) { p.n++; if (me) sfx('tap'); if (p.n >= BAL(c)[k]) { p._b = 1; p.n = 0; p.bx = k; if (me) sfx('boom'); } }
  },
  ai(p, c) { const k = p.r.length; if (p._k !== k) { p._k = k; p._g = 14 + R() * 24; p._n = 0; } if (c.t < p._n) return {}; p._n = c.t + .13 + R() * .08; return p.n >= p._g ? { b2: 1 } : { b: 1 }; },
  over: c => allDone(c) && c.t > 21, score: (c, s) => { const p = c.st(s); return p.r.reduce((a, b) => a + b, 0) + (p.r.length < 3 ? p.n : 0); }, fmt: v => v + '点',
  draw(c, g) {
    floorOf(g, '#8fd3e8'); for (let i = 0; i < 5; i++) ell(g, (i * 260 + c.t * 14) % 1200 - 100, 130 + i % 2 * 120, 110, 34, '#dff4fb'); const k = Math.min(2, Math.floor(c.t / 10)), T = c.t - k * 10; txt(g, `${k + 1}回目 / 3`, 500, 60, 40); rr(g, 200, 95, 600, 18, 9, '#fff'); rr(g, 200, 95, 600 * clamp(1 - T / 8.6, 0, 1), 18, 9, '#e8352e');
    const p = c.me; if (p) { const bx = p.bx === k, r = 50 + p.n * 5.2; if (bx) { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ell(g, 500 + Math.cos(a) * 170, 440 + Math.sin(a) * 170, 40, 18, SEATC[c.seat], a); } txt(g, 'パァン！', 500, 440, 130, '#e8352e', { st: '#fff', w: 900 }); } else { const w = Math.sin(c.t * 30) * p.n * .05; line(g, 500, 480, 500, 800, INK, 5); g.beginPath(); g.moveTo(480, 470 + r); g.lineTo(520, 470 + r); g.lineTo(500, 440 + r); g.fillStyle = SEATC[c.seat]; g.fill(); ell(g, 500, 450, r + w, r * 1.08 - w, SEATC[c.seat]); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); ell(g, 500 - r * .38, 450 - r * .42, r * .14, r * .25, 'rgba(255,255,255,.7)', .5); animal(g, 500, 450, Math.min(90, r * .6), c.pl(c.seat).l); txt(g, p.n, 500, 800, 84, INK, { st: '#fff' }); if (p.ok === k) bubble(g, '確定！', 500, 200, 60); } }
    strip(c, g, s => { const q = c.st(s); return q.bx === k ? '割れた' : q.ok === k ? '確定' : '…'; });
  }
});

GAME(9, 'tug', '連打つなひき', 1, '2チームで綱引き。太鼓の輪が重なる瞬間に押すと力が2倍！', 'リズムよくタップ', {
  time: 35, ctl: 'tap', btn: '引く！', bg: '#f2c66d', team: (c, s) => c.ps.indexOf(s) % 2, init: () => ({ pw: 0, hit: 0 }), hinit: () => ({ x: 0 }),
  move(p, i, dt, c, s) { if (!i.b || p._c > c.t) return; p._c = c.t + .14; const b = c.t % .6, e = Math.min(b, .6 - b); const g = e < .12; p.pw += g ? 2 : .6; p.hit = g ? c.t : 0; if (s === c.seat) sfx(g ? 'ok' : 'tap'); },
  ai(p, c) { const k = Math.floor(c.t / .6); if (p._k !== k) { p._k = k; p._a = k * .6 + Math.abs(gauss()) * .2; p._d = 0; } if (!p._d && c.t > p._a) { p._d = 1; return { b: 1 }; } return {}; },
  host(c) { const v = [0, 0], n = [0, 0]; for (const s of c.ps) { const t = this.team(c, s); v[t] += c.st(s).pw; n[t]++; } c.d.x = +(v[1] / (n[1] || 1) - v[0] / (n[0] || 1)).toFixed(2); },
  over: c => Math.abs(c.d.x) >= 25, score(c, s) { return (this.team(c, s) ? 1 : -1) * c.d.x; }, fmt: v => v > 0 ? '勝ち' : v < 0 ? '負け' : '引き分け',
  draw(c, g) {
    floorOf(g, '#8fd3e8'); g.fillStyle = '#e2a65c'; g.fillRect(0, 480, 1000, 520); const x = c.loc.x = lerp(c.loc.x || 0, c.d.x, .12), o = x * 11; line(g, 500, 440, 500, 720, '#fff', 10); line(g, 40 + o * .2, 560, 960 + o * .2, 560, '#b5793a', 18); g.beginPath(); g.moveTo(478 + o, 540); g.lineTo(522 + o, 540); g.lineTo(500 + o, 610); g.fillStyle = '#e8352e'; g.fill();
    c.ps.forEach((s, i) => { const t = i % 2, k = i >> 1; const hit = c.t - c.st(s).hit < .15; drawPl(c, g, s, { p: { x: (t ? 660 + k * 88 : 340 - k * 88) + o * .45 + (hit ? (t ? 12 : -12) : 0), y: 590, z: 0 }, r: 40 }); }); const b = c.t % .6 / .6; circ(g, 500, 260, 100, '#e8352e'); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); circ(g, 500, 260, 78, '#fff8e6'); circ(g, 500, 260, 78 + (1 - b) * 160); g.strokeStyle = '#1c2541'; g.lineWidth = 10; g.stroke(); txt(g, 'ドン', 500, 260, 54, INK, { w: 900 });
    if (c.seat >= 0) { txt(g, `あなたは${this.team(c, c.seat) ? '右' : '左'}チーム`, 500, 800, 44); if (c.t - c.me.hit < .3) txt(g, 'ナイス！', 500, 420, 64, '#e8352e', { st: '#fff' }); }
  }
});

const ROPE = t => .55 * t + .0115 * t * t;
GAME(10, 'rope', 'ナワトビ地獄', 1, 'みんなで1本の縄を跳ぶ。だんだん速くなる。ひっかかったら脱落！', 'タップかボタンでジャンプ', {
  ...SURV, time: 60, ctl: 'tap', btn: 'ジャンプ', bg: '#f7a6a0', init: () => ({ x: 0, y: 0, z: 0, vz: 0, out: 0 }),
  move(p, i, dt, c, s) { if (p.out) return; if (i.b && p.z <= 0) { p.vz = 560; p.z = .1; if (s === c.seat) sfx('jump'); } if (p.z > 0) { p.z += p.vz * dt; p.vz -= 2300 * dt; if (p.z < 0) p.z = 0; } const k = Math.floor(ROPE(c.t)), o = Math.floor(ROPE(Math.max(0, c.t - dt))); if (k > o && k > 0 && p.z < 12) fell(p, c, s); },
  ai(p, c) { const k = Math.floor(ROPE(c.t + .22)); if (k > 0 && p._k !== k) { p._k = k; if (R() < .025 + c.t * .0035) return {}; return { b: 1 }; } return {}; },
  draw(c, g) {
    floorOf(g, '#f7a6a0'); g.fillStyle = '#e98b5b'; g.fillRect(0, 640, 1000, 360); const f = ROPE(c.t) % 1, a = f * TAU, h = Math.cos(a), back = Math.sin(a) < 0; const rope = () => { g.strokeStyle = '#fff'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 470); g.quadraticCurveTo(500, 470 + h * 560, 940, 470); g.stroke(); g.strokeStyle = '#e8352e'; g.lineWidth = 5; g.stroke(); }; robot(g, 50, 560, 60); robot(g, 950, 560, 60, Math.PI); if (back) rope();
    c.ps.forEach((s, i) => { const p = c.pos(s); drawPl(c, g, s, { p: { x: 160 + (i + .5) * 680 / c.ps.length, y: c.out(s) ? 880 : 690, z: p.z * 1.6 }, r: 38, mood: c.out(s) ? 'ng' : '' }); }); if (!back) rope(); txt(g, Math.floor(ROPE(c.t)) + '回', 500, 130, 110, '#fff', { st: INK, w: 900 });
  }
});

const MOLE = c => c.loc.mo ||= (r => { const l = []; for (let t = 1; t < 26; t += r.r(.3, .62) * (1 - t * .012)) l.push({ t, h: r.i(9), k: r() < .16 ? 1 : r() < .14 ? 2 : 0, d: r.r(.75, 1.15) * (1 - t * .012) }); return l; })(c.rand(5));
GAME(31, 'mole', 'もぐらたたき', 1, '出てきたもぐらをたたけ。金は3点。赤ヘルメットをたたくとマイナス2点！', 'もぐらをタップ（PCはテンキー1〜9も可）', {
  time: 27, ctl: 'spot', bg: '#7cc95b', init: () => ({ v: 0 }), hole: h => ({ x: 200 + h % 3 * 300, y: 230 + (h / 3 | 0) * 240 }),
  tap(c, x, y) { const h = range(9).find(h => { const q = this.hole(h); return Math.hypot(x - q.x, y - q.y + 30) < 125; }); if (h === undefined) return; const m = MOLE(c).find(m => m.h === h && !m.x && c.t >= m.t && c.t < m.t + m.d + .08); if (m) { m.x = c.t; const v = [1, -2, 3][m.k]; c.me.v += v; sfx(v > 0 ? 'ok' : 'ng'); } },
  key(c, k) { if (k >= '1' && k <= '9') { const q = this.hole([6, 7, 8, 3, 4, 5, 0, 1, 2][k - 1]); this.tap(c, q.x, q.y); } },
  bot(p, c) { p._i ||= 0; const m = MOLE(c)[p._i]; if (m && c.t > m.t + .55) { p._i++; if (m.k !== 1 ? R() < .5 : R() < .12) p.v += [1, -2, 3][m.k]; } }, score: (c, s) => c.st(s).v, fmt: v => v + '点',
  draw(c, g) {
    checker(g, '#7cc95b', '#73bf52', 8); for (let h = 0; h < 9; h++) { const q = this.hole(h); ell(g, q.x, q.y + 45, 110, 42, '#5a3b25'); const m = MOLE(c).find(m => m.h === h && c.t >= m.t && c.t < m.t + m.d); if (m && !(m.x && c.t > m.x + .25)) { const u = (c.t - m.t) / m.d, k = m.x ? .6 : Math.min(1, u * 6, (1 - u) * 6); g.save(); g.beginPath(); g.rect(q.x - 130, q.y - 190, 260, 235); g.ellipse(q.x, q.y + 45, 110, 42, 0, 0, Math.PI); g.clip(); const y = q.y + 70 - k * 90; ell(g, q.x, y + 30, 66, 90, m.k === 2 ? '#ffd23f' : '#9b6a45'); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); for (const s of [-1, 1]) if (m.x) txt(g, '×', q.x + s * 24, y - 8, 34); else circ(g, q.x + s * 24, y - 8, 8, INK); ell(g, q.x, y + 14, 14, 10, '#ff8d80'); g.stroke(); if (m.k === 1) { g.beginPath(); g.arc(q.x, y - 24, 60, Math.PI, 0); g.closePath(); g.fillStyle = '#e8352e'; g.fill(); g.stroke(); } g.restore(); } }
    strip(c, g, s => c.st(s).v);
  }
});

const PARK = c => c.loc.pk ||= (r => range(3).map(() => r.r(.35, .92)))(c.rand(6));
GAME(32, 'park', 'ぴったり駐車', 1, '長押しで力をためて、はなすと車が走る。白線ちょうどに止めろ。はみ出したら大失敗！ 3回勝負', '長押しして、はなす', {
  time: 30, ctl: 'tap', btn: '長押し', bg: '#9aa7b8', init: () => ({ r: [], pw: 0, g: 0, at: 0, done: 0 }),
  move(p, i, dt, c, s) { if (p.done) return; if (p.at) { if (c.t > p.at + 1.9) { const e = PARK(c)[p.r.length] - p.g; p.r = [...p.r, +(e < -.012 ? 100 : Math.abs(e) * 100).toFixed(1)]; p.at = 0; p.pw = 0; if (s === c.seat) sfx(e < -.012 ? 'boom' : 'ok'); if (p.r.length >= 3) p.done = 1; } return; } if (i.h) { p.pw = Math.min(1, p.pw + dt * .62); p._h = 1; } else if (p._h) { p._h = 0; p.g = p.pw; p.at = c.t; if (s === c.seat) sfx('dash'); } },
  ai(p, c) { const k = p.r.length; if (p._k !== k) { p._k = k; p._g = PARK(c)[k] - .03 + gauss() * .075; p._w = c.t + R(); } return { h: c.t > p._w && !p.at && p.pw < p._g }; },
  over: allDone, score: (c, s) => { const r = c.st(s).r; return -Math.round((r.reduce((a, b) => a + b, 0) + (3 - r.length) * 100) * 10) / 10; }, fmt: v => 'ずれ' + (-v).toFixed(1),
  draw(c, g) {
    floorOf(g, '#7cc95b'); const p = c.st(c.view), k = Math.min(2, p.r.length), T = PARK(c)[k], X = v => 130 + v * 800; rr(g, -20, 330, 1040, 300, 0, '#5b6577'); for (let i = 0; i < 12; i++) rr(g, i * 90 + 10, 474, 48, 10, 4, '#f5d76e'); g.fillStyle = '#4a6b3a'; g.fillRect(X(T) + 10, 330, 1000, 300); for (let i = 0; i < 5; i++) ell(g, X(T) + 60 + i * 60, 400 + i % 2 * 130, 34, 22, '#5dab40'); line(g, X(T), 335, X(T), 625, '#fff', 14);
    const e = p.at ? clamp((c.t - p.at) / 1.5, 0, 1) : 0, x = X(p.at ? p.g * (1 - (1 - e) ** 3) : 0); rr(g, x - 120, 420, 118, 96, 20, SEATC[c.view]); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); rr(g, x - 92, 434, 60, 68, 10, '#dff4fb'); g.stroke(); animal(g, x - 62, 468, 24, c.pl(c.view).l); for (const [a, b] of [[-100, 412], [-40, 412], [-100, 514], [-40, 514]]) rr(g, x + a, b, 30, 12, 4, INK); txt(g, `${k + 1}台目 / 3`, 500, 70, 44, INK, { st: '#fff' }); rr(g, 150, 730, 700, 70, 20, '#fff'); g.strokeStyle = INK; g.stroke(); rr(g, 158, 738, 684 * p.pw, 54, 14, p.pw > .8 ? '#e8352e' : '#f5b700'); txt(g, 'パワー', 500, 765, 32); if (p.r.length && !p.at) bubble(g, p.r.at(-1) >= 100 ? 'はみ出した！' : `ずれ ${p.r.at(-1).toFixed(1)}`, 500, 230, 50); strip(c, g, s => c.st(s).r.length + '台', s => c.st(s).r.length / 3);
  }
});

GAME(33, 'tower', 'つみあげタワー', 1, '左右に動くブロックをタイミングよく落として積む。はみ出た分は切れる。一番高く積め！', 'タップで落とす', {
  time: 45, ctl: 'tap', btn: '落とす', bg: '#8fd3e8', init: () => ({ b: [[500, 340]], t: 0, done: 0 }), X: (n, t) => 500 + Math.sin(t * (1.7 + n * .09) + n * 1.7) * 330,
  move(p, i, dt, c, s) { if (p.done) return; p.t += dt; if (!i.b || p._c > c.t) return; p._c = c.t + .12; const [x, w] = p.b.at(-1), n = p.n || 0, q = this.X(n, p.t), l = Math.max(x - w / 2, q - w / 2), r = Math.min(x + w / 2, q + w / 2); const me = s === c.seat; if (r - l < 4) { p.done = 1; if (me) sfx('out'); return; } const nice = Math.abs(q - x) < 9; p.b = [...p.b, nice ? [x, w] : [(l + r) / 2, r - l]].slice(-6); p.n = n + 1; if (me) sfx(nice ? 'get' : 'tap'); },
  ai(p, c) { const [x, w] = p.b.at(-1), n = p.n || 0; if (p._k !== n) { p._k = n; p._e = gauss() * 30; p._w = c.t + .4 + R() * .8; } const a = this.X(n, p.t) - x - p._e, b = this.X(n, p.t + .017) - x - p._e; return { b: c.t > p._w && a * b <= 0 }; },
  over: allDone, score: (c, s) => c.st(s).n || 0, fmt: v => v + '段',
  draw(c, g) { const p = c.st(c.view), n = p.n || 0; floorOf(g, '#8fd3e8'); for (let i = 0; i < 4; i++) ell(g, 150 + i * 240, 200 + (i * 130 + n * 24) % 560, 100, 30, '#dff4fb'); const C = ['#e8352e', '#f5b700', '#1f9d55', '#2f7de1', '#f07f13']; const base = 830; p.b.forEach((b, i) => { const k = n - p.b.length + 1 + i, y = base - i * 78; rr(g, b[0] - b[1] / 2, y - 38, b[1], 76, 8, C[(k + 5) % 5]); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); }); if (!p.done) { const w = p.b.at(-1)[1], y = base - p.b.length * 78, x = this.X(n, p.t); rr(g, x - w / 2, y - 60, w, 76, 8, C[(n + 1) % 5]); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); } txt(g, n + '段', 500, 120, 110, '#fff', { st: INK, w: 900 }); strip(c, g, s => (c.st(s).n || 0) + '段'); }
});

const NUMS = c => c.loc.nu ||= c.rand(8).shuf(range(20));
GAME(34, 'number', '順番タッチ', 1, '1から20まで順番にタッチ。一番早く終わった人の勝ち！', '数字をタップ', {
  time: 45, ctl: 'spot', bg: '#fff', init: () => ({ n: 0, done: 0 }), cell: i => ({ x: 60 + i % 4 * 222, y: 90 + (i / 4 | 0) * 152 }),
  tap(c, x, y) { const p = c.me; if (p.done || p._l > c.t) return; const i = range(20).find(i => { const q = this.cell(i); return x > q.x && x < q.x + 212 && y > q.y && y < q.y + 142; }); if (i === undefined) return; if (NUMS(c)[i] === p.n) { p.n++; sfx('tap'); if (p.n >= 20) { p.done = c.t; sfx('win'); } } else if (NUMS(c)[i] > p.n) { p._l = c.t + .5; c.loc.ng = [i, c.t]; sfx('ng'); } },
  bot(p, c) { if (p.done) return; p._n ||= 1; if (c.t > p._n) { p.n++; p._n = c.t + .55 + R() * .9; if (p.n >= 20) p.done = c.t; } }, over: allDone, score: (c, s) => { const p = c.st(s); return p.done ? 1000 - p.done : p.n; }, fmt: v => v > 200 ? (1000 - v).toFixed(2) + '秒' : v + 'まで',
  draw(c, g) { floorOf(g, '#2f7de1'); const p = c.st(c.view); txt(g, p.done ? 'ゴール！' : `つぎは ${p.n + 1}`, 500, 45, 46, '#fff'); NUMS(c).forEach((v, i) => { const q = this.cell(i), d = v < p.n, ng = c.loc.ng?.[0] === i && c.t - c.loc.ng[1] < .5; rr(g, q.x, q.y + 8, 212, 136, 22, '#1c4f94'); rr(g, q.x, q.y + (d ? 8 : 0), 212, 136, 22, ng ? '#ff8d80' : d ? '#5b97e6' : '#fff'); if (!d) txt(g, v + 1, q.x + 106, q.y + 70, 72, INK, { w: 900 }); }); strip(c, g, s => c.st(s).done ? c.st(s).done.toFixed(1) : c.st(s).n, s => c.st(s).n / 20); }
});

const ARW = c => c.loc.ar ||= (r => range(24).map(() => r.i(4)))(c.rand(9));
GAME(35, 'arrow', '矢印ダッシュ', 1, '出てくる矢印と同じ方向を入力して進め。赤い矢印は逆の方向！', '矢印キーか、下のボタン。スワイプも可', {
  time: 40, ctl: 'dpad', bg: '#1f9d55', init: () => ({ n: 0, done: 0 }), red: (c, i) => (ARW(c)[i] * 7 + i * 5) % 11 < 3 && i > 5,
  dir(c, d) { const p = c.me; if (p.done || p._l > c.t) return; let a = ARW(c)[p.n]; if (this.red(c, p.n)) a = (a + 2) % 4; if (d === a) { p.n++; sfx('tap'); if (p.n >= 24) { p.done = c.t; sfx('win'); } } else { p._l = c.t + .7; c.loc.ng = c.t; sfx('ng'); } },
  bot(p, c) { if (p.done) return; p._n ||= .8; if (c.t > p._n) { p.n++; p._n = c.t + .5 + R() * .6; if (p.n >= 24) p.done = c.t; } }, over: allDone, score: (c, s) => { const p = c.st(s); return p.done ? 1000 - p.done : p.n; }, fmt: v => v > 200 ? (1000 - v).toFixed(2) + '秒' : v + '歩',
  draw(c, g) { floorOf(g, '#1f9d55'); const p = c.st(c.view); const ar = (x, y, r, d, red) => { g.save(); g.translate(x, y); circ(g, 0, 0, r, red ? '#e8352e' : '#fff'); g.strokeStyle = INK; g.lineWidth = r * .06; g.stroke(); g.rotate(d * Math.PI / 2); g.beginPath(); g.moveTo(r * .65, 0); g.lineTo(0, -r * .55); g.lineTo(0, -r * .22); g.lineTo(-r * .6, -r * .22); g.lineTo(-r * .6, r * .22); g.lineTo(0, r * .22); g.lineTo(0, r * .55); g.closePath(); g.fillStyle = red ? '#fff' : INK; g.fill(); g.restore(); }; if (p.done) txt(g, 'ゴール！', 500, 430, 160, '#fff', { w: 900 }); else { for (let i = 3; i >= 0; i--) if (p.n + i < 24) ar(i ? 560 + i * 130 : 360, 420, i ? 58 : 210, ARW(c)[p.n + i], this.red(c, p.n + i)); if (c.t - (c.loc.ng ?? -9) < .7) txt(g, 'ちがう！', 360, 700, 80, '#fff', { st: '#e8352e' }); else if (this.red(c, p.n)) txt(g, '赤は逆！', 360, 700, 64, '#ffd23f', { st: INK }); } txt(g, `${p.n} / 24`, 500, 90, 60, '#fff'); strip(c, g, s => c.st(s).n, s => c.st(s).n / 24); }
});

const SAFE = c => c.loc.sf ||= (r => { let a = 0, d = 1; return range(60).map(i => { a += d * r.r(1.5, 3.6); const o = { a, d, w: Math.max(.2, .42 - i * .012) }; d *= -1; return o; }); })(c.rand(10));
GAME(36, 'safe', 'くるくる金庫', 1, '針が印に重なったらタップ。成功するたび逆回りになって速くなる。3回ミスで終了！', 'タップかボタン', {
  time: 35, ctl: 'tap', btn: '今だ！', bg: '#34435e', init: () => ({ n: 0, a: 0, hp: 3, done: 0 }),
  move(p, i, dt, c, s) { if (p.done) return; const q = SAFE(c)[p.n]; if (!q) { p.done = 1; return; } p.a += q.d * (2.1 + p.n * .1) * dt; const e = (p.a - q.a) * q.d, me = s === c.seat; const miss = () => { p.hp--; p._l = c.t + .3; p.a = q.a - q.d * 2.2; if (me) sfx('ng'); if (p.hp <= 0) p.done = 1; }; if (i.b && !(p._l > c.t)) { if (Math.abs(e) < q.w / 2 + .05) { p.n++; if (me) sfx('ok'); } else miss(); } else if (e > q.w / 2 + .12) miss(); },
  ai(p, c) { const q = SAFE(c)[p.n]; if (!q) return {}; if (p._k !== p.n + '_' + p.hp) { p._k = p.n + '_' + p.hp; p._e = gauss() * .17; } return { b: (p.a - q.a) * q.d > p._e }; },
  over: allDone, score: (c, s) => c.st(s).n, fmt: v => v + '回',
  draw(c, g) { floorOf(g, '#34435e'); const p = c.st(c.view), q = SAFE(c)[Math.min(59, p.n)]; rr(g, 110, 60, 780, 770, 60, '#5d6f8f'); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); circ(g, 500, 445, 310, '#e9eef4'); g.stroke(); circ(g, 500, 445, 235, '#c9d3df'); g.stroke(); g.lineCap = 'butt'; g.strokeStyle = '#f5b700'; g.lineWidth = 66; g.beginPath(); g.arc(500, 445, 272, q.a - q.w / 2 - Math.PI / 2, q.a + q.w / 2 - Math.PI / 2); g.stroke(); const a = p.a - Math.PI / 2; line(g, 500 + Math.cos(a) * 130, 445 + Math.sin(a) * 130, 500 + Math.cos(a) * 300, 445 + Math.sin(a) * 300, '#e8352e', 16); circ(g, 500, 445, 130, INK); txt(g, p.n, 500, 445, 130, '#fff', { w: 900 }); for (let i = 0; i < 3; i++) circ(g, 440 + i * 60, 620, 18, i < p.hp ? '#e8352e' : '#94a1b3'); if (p.done) txt(g, '終了', 500, 250, 90, '#e8352e', { st: '#fff' }); strip(c, g, s => c.st(s).n); }
});

const GATE = c => c.loc.ga ||= (r => { let y = 450; return range(60).map(i => { y = clamp(y + r.r(-210, 210), 230, 700); return { x: 900 + i * 400, y, h: Math.max(225, 340 - i * 5) }; }); })(c.rand(11));
GAME(37, 'flap', 'ぱたぱた飛行', 1, 'タップするたび少し上がる。柱のすき間を通り抜け、最後まで飛び続けろ！', 'タップかボタンで羽ばたく', {
  ...SURV, time: 60, ctl: 'tap', btn: 'ぱたぱた', bg: '#bfe4ef', init: () => ({ x: 200, y: 450, v: 0, out: 0 }), SX: t => 270 * t + 2 * t * t,
  move(p, i, dt, c, s) { if (p.out) return; if (i.b) { p.v = -470; if (s === c.seat) sfx('jump'); } p.v += 1350 * dt; if (c.t < .8 && p.y > 480) p.v = -380; p.y += p.v * dt; if (p.y > 960 || p.y < -60) return fell(p, c, s); for (const q of GATE(c)) { const x = q.x - this.SX(c.t); if (x > 120 && x < 300 && Math.abs(x - 200) < 72 && Math.abs(p.y - q.y) > q.h / 2 - 22) return fell(p, c, s); } },
  ai(p, c) { const X = this.SX(c.t), q = GATE(c).find(q => q.x - X > 125); const y = q && q.x - X < 560 ? q.y : 450; if (p._q !== q) { p._q = q; p._e = gauss() * (36 + c.t * 1.2); } return { b: p.v > -60 && p.y > y + 48 + p._e }; },
  draw(c, g) { floorOf(g, '#bfe4ef'); for (let i = 0; i < 6; i++) { const x = ((i * 250 - this.SX(c.t) * .25) % 1500 + 1500) % 1500 - 200; ell(g, x, 170 + i % 3 * 190, 110, 32, '#fff'); } for (const q of GATE(c)) { const x = q.x - this.SX(c.t); if (x < -80 || x > 1080) continue; g.strokeStyle = INK; g.lineWidth = 6; for (const [y0, y1] of [[-60, q.y - q.h / 2], [q.y + q.h / 2, 1060]]) { g.save(); rr(g, x - 44, y0, 88, y1 - y0, 10, '#fff'); g.clip(); g.fillStyle = '#e8352e'; for (let y = y0 - 80 + (y1 > 1000 ? 0 : (y1 - y0) % 88); y < y1 + 60; y += 88) { g.beginPath(); g.moveTo(x - 44, y + 40); g.lineTo(x + 44, y); g.lineTo(x + 44, y + 44); g.lineTo(x - 44, y + 84); g.fill(); } g.restore(); rr(g, x - 44, y0, 88, y1 - y0, 10); g.stroke(); } } const L = c.alive().filter(s => s !== c.seat); if (c.seat >= 0 && !c.out(c.seat)) L.push(c.seat); for (const s of L) { const p = c.pos(s), me = s === c.seat, al = me ? 1 : .42, f = Math.sin(c.t * 18 + s) * 16; g.globalAlpha = al; for (const k of [-1, 1]) ell(g, 200 + k * 40, p.y - f * .5, 28, 14, SEATC[s], k * f * .04); circ(g, 200, p.y, 38, SEATC[s]); animal(g, 200, p.y, 32, c.pl(s).l); g.globalAlpha = 1; } if (c.out(c.seat)) txt(g, '落ちちゃった', 500, 450, 80, '#e8352e', { st: '#fff' }); txt(g, `のこり${c.alive().length}`, 880, 60, 44, INK, { st: '#fff' }); }
});

const SNACK = c => c.loc.sn ||= (r => { const l = []; for (let t = .4; t < 29; t += r.r(.28, .6) * (1 - t * .014)) l.push({ t, x: r.r(80, 920), k: r() < .24 ? 1 : r() < .12 ? 2 : 0, v: 330 + t * 10 }); return l; })(c.rand(12));
GAME(38, 'snack', 'おやつキャッチ', 1, '落ちてくるおやつをカゴで受けろ。金のだんごは3点、毛虫はマイナス2点！', '左右にドラッグで移動', {
  time: 32, ctl: 'stick', bg: '#f9c9b6', init: () => ({ x: 500, y: 790, v: 0, vx: 0 }),
  move(p, i, dt, c, s) { if (i.px !== undefined) p.x = lerp(p.x, i.px, Math.min(1, dt * 16)); else { p.vx += ((i.x || 0) * 760 - p.vx) * Math.min(1, dt * 12); p.x += p.vx * dt; } p.x = clamp(p.x, 70, 930); p._g ||= {}; SNACK(c).forEach((m, k) => { if (p._g[k]) return; const y = -40 + (c.t - m.t) * m.v; if (y > 735 && y < 815 && Math.abs(m.x - p.x) < 92) { p._g[k] = 1; const v = [1, -2, 3][m.k]; p.v += v; if (s === c.seat) sfx(v > 0 ? 'get' : 'ng'); } }); },
  ai(p, c) { const l = SNACK(c).filter((m, k) => !p._g?.[k] && m.k !== 1).map(m => ({ x: m.x, y: -40 + (c.t - m.t) * m.v })).filter(m => m.y > 120 && m.y < 740).sort((a, b) => b.y - a.y); const q = l[0]; if (q && p._t !== q.x) { p._t = q.x; p._e = gauss() * 130; } return q ? { x: clamp((q.x + p._e - p.x) / 90, -.6, .6) } : {}; },
  score: (c, s) => c.st(s).v, fmt: v => v + '点',
  draw(c, g) { floorOf(g, '#f9c9b6'); g.fillStyle = '#7cc95b'; g.fillRect(0, 830, 1000, 170); const me = c.st(c.view); SNACK(c).forEach((m, k) => { const y = -40 + (c.t - m.t) * m.v; if (y < -40 || y > 850 || (c.me && me._g?.[k])) return; g.strokeStyle = INK; g.lineWidth = 4; if (m.k === 1) { for (let i = 0; i < 4; i++) { circ(g, m.x - 33 + i * 22, y + Math.sin(c.t * 10 + i) * 6, 16, i === 3 ? '#4b8f2f' : '#6cc04a'); g.stroke(); } circ(g, m.x + 37, y - 4, 4, INK); } else { line(g, m.x, y - 56, m.x, y + 60, '#b5793a', 7); (m.k === 2 ? ['#ffd23f', '#ffd23f', '#ffd23f'] : ['#ff9fb0', '#fff', '#8fd06a']).forEach((col, i) => { circ(g, m.x, y - 32 + i * 30, 19, col); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); }); } }); const x = c.pos(c.view).x; animal(g, x, 835, 46, c.pl(c.view).l); g.beginPath(); g.moveTo(x - 92, 765); g.lineTo(x + 92, 765); g.lineTo(x + 66, 815); g.lineTo(x - 66, 815); g.closePath(); g.fillStyle = '#c98d55'; g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); strip(c, g, s => c.st(s).v); }
});
