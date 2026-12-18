'use strict';
// 頭脳・記憶・クイズ（11, 12, 14, 15, 39〜45）と心理戦（16〜19, 46〜50）

// 全員同時に答える「ラウンド制」の共通部品
// N 回数 / secs 制限時間 / make(c,r) 問題 / judge(c,q,ans)->点 / head 見出し / opts 選択肢 / pic 絵 / botAns / lab 答えの表示
const ROUNDS = o => Object.assign({
  time: 999, ctl: 'ui', reveal: 3.2, secs: 12, late: 0, noStrip: 0,
  hinit(c) { return { r: 0, ph: 'q', t: 0, q: this.make(c, 0), sc: {}, g: {}, an: {} }; },
  init: () => ({ r: -1, a: null, at: 0 }),
  S(c) { return c.d.q.secs || this.secs; },
  host(c) {
    const d = c.d, e = c.t - d.t;
    if (d.ph === 'q') {
      const all = c.ps.every(s => c.st(s).r === d.r);
      if ((all && e > (d.q.late || this.late) + .6) || e > this.S(c) + .5) { const an = {}; for (const s of c.ps) { const p = c.st(s); if (p.r === d.r && p.a !== null) an[s] = { a: p.a, at: p.at }; } d.g = this.judge(c, d.q, an) || {}; for (const s in d.g) d.sc[s] = (d.sc[s] || 0) + d.g[s]; d.an = Object.fromEntries(Object.entries(an).map(([s, v]) => [s, v.a])); d.ph = 'a'; d.t = c.t; }
    } else if (e > this.reveal) { if (d.r + 1 >= (d.q.N || this.N)) d.done = 1; else { d.r++; d.q = this.make(c, d.r); d.ph = 'q'; d.t = c.t; d.an = {}; } }
  },
  over: c => c.d.done, score: (c, s) => c.d.sc[s] || 0, fmt: v => v + '点',
  who: () => true,
  bot(p, c, s) { const d = c.d; if (d.ph !== 'q' || p.r === d.r || !this.who(c, s)) return; if (p._r !== d.r) { p._r = d.r; p._w = (d.q.late || this.late) + 1 + R() * Math.min(5, this.S(c) * .5); } if (c.t - d.t > p._w) { p.a = this.botAns(c, d.q, s); p.r = d.r; p.at = +(c.t - d.t).toFixed(2); } },
  act(c, v) { const d = c.d, e = c.t - d.t; if (d.ph !== 'q' || c.me.r === d.r || !this.who(c, c.seat) || e < (d.q.late || this.late)) return; c.me.a = this.parse ? this.parse(v) : +v; c.me.r = d.r; c.me.at = +e.toFixed(2); sfx('tap'); },
  lab: (a, q, c) => c.gm.opts(q, c)[a],
  ui(c) {
    const d = c.d, q = d.q, done = c.me?.r === d.r, late = d.q.late || this.late, open = c.t - d.t >= late, ans = d.ph === 'a', can = c.seat >= 0 && this.who(c, c.seat);
    if (ans && c.loc.sr !== d.r) { c.loc.sr = d.r; sfx(d.g[c.seat] > 0 ? 'ok' : 'ng'); }
    c.ui([d.r, d.ph, done, open, can, this.uk?.(c)].join(), () => {
      const head = `<p class="rn">第${d.r + 1}回 / ${d.q.N || this.N}</p><h2>${this.head(q, c, ans)}</h2>`;
      let b; if (ans) b = `${this.note ? `<p class="note">${this.note(q, c)}</p>` : ''}<ul class="ans">${c.ps.map(s => `<li style="--c:${SEATC[s]}"><b>${esc(c.pl(s).n)}</b><span>${d.an[s] === undefined ? '—' : esc(this.lab(d.an[s], q, c))}</span><i>${d.g[s] ? (d.g[s] > 0 ? '+' : '') + esc(d.g[s]) : 0}</i></li>`).join('')}</ul>`;
      else if (!open) b = ''; else if (!can) b = `<p class="wait">${this.waitMsg ? this.waitMsg(c) : '見学中'}</p>`; else if (done) b = `<p class="wait">答えた！ みんなを待っています</p>`;
      else b = this.input ? this.input(c, q) : `<div class="opts n${this.opts(q, c).length}">${this.opts(q, c).map((t, i) => `<button class="opt" data-a="${i}">${esc(t)}</button>`).join('')}</div>`;
      return `<div class="rhead">${head}</div><div class="rbody ${ans ? 'isans' : ''}">${b}</div>`;
    });
  },
  draw(c, g) {
    const d = c.d, e = c.t - d.t; floorOf(g, this.bg); for (let i = 0; i < 12; i++) circ(g, (i * 283 + 60) % 1000, (i * 197 + 330) % 1000, 60 + i % 3 * 26, 'rgba(255,255,255,.12)');
    this.pic?.(c, g, d.q, e, d.ph === 'a'); if (d.ph === 'q') { const k = clamp(1 - e / this.S(c), 0, 1); g.fillStyle = 'rgba(28,37,65,.25)'; g.fillRect(0, 0, 1000, 18); g.fillStyle = k < .25 ? '#e8352e' : '#fff'; g.fillRect(0, 0, 1000 * k, 18); }
    strip(c, g, s => c.d.sc[s] || 0); if (d.ph === 'q') c.ps.forEach((s, i) => { if (c.st(s).r === d.r) circ(g, (i + .86) * 1000 / c.ps.length, 892, 11, '#1f9d55'); });
  }
}, o);
const speedPts = (q, ans, S) => { const g = {}; for (const s in ans) if (ans[s].a === q.ok) g[s] = Math.max(2, Math.round(10 - ans[s].at / S * 9)); return g; };
const guess = (q, p) => R() < p ? q.ok : R.i(q.o.length);

// 各自のペースで解く「早解き」の共通部品
const SPRINT = o => Object.assign({
  time: 45, ctl: 'ui', pace: 1.6, init: () => ({ n: 0, done: 0 }), qs(c) { return c.loc.qs ||= (r => range(this.N).map(i => this.make(r, i)))(c.rand(20)); },
  act(c, v) { const p = c.me; if (p.done || p._l > c.t) return; if (+v === this.qs(c)[p.n].ok) { p.n++; sfx('ok'); if (p.n >= this.N) { p.done = c.t; sfx('win'); } } else { p._l = c.t + 1.5; sfx('ng'); } },
  bot(p, c) { if (p.done) return; p._n ||= 1 + R() * this.pace; if (c.t > p._n) { p.n++; p._n = c.t + this.pace * (.55 + R() * .95); if (p.n >= this.N) p.done = c.t; } },
  over: c => c.ps.every(s => c.st(s).done), score: (c, s) => { const p = c.st(s); return p.done ? 1000 - p.done : p.n; }, fmt: v => v > 200 ? (1000 - v).toFixed(1) + '秒' : v + '問',
  ui(c) { const p = c.st(c.view), lock = p._l > c.t; c.ui([p.n, !!lock, p.done > 0].join(), () => { if (p.done) return `<div class="rhead"><h2>全問クリア！</h2></div><div class="rbody"><p class="wait">${esc(p.done.toFixed(1))}秒でゴール</p></div>`; const q = this.qs(c)[p.n]; return `<div class="rhead"><p class="rn">${p.n + 1}問目 / ${this.N}</p><h2>${esc(this.ask)}</h2></div><div class="rbody">${lock ? '<p class="wait ng">ちがう！ 1.5秒お休み</p>' : ''}<div class="opts n${q.o.length}">${q.o.map((t, i) => `<button class="opt" data-a="${i}" ${lock ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div></div>`; }); },
  draw(c, g) { floorOf(g, this.bg); const p = c.st(c.view); if (!p.done) this.pic(c, g, this.qs(c)[p.n]); strip(c, g, s => c.st(s).done ? c.st(s).done.toFixed(1) : c.st(s).n, s => c.st(s).n / this.N); }
}, o);
const card = (g, y = 250, h = 270) => { rr(g, 90, y + 12, 820, h, 40, 'rgba(28,37,65,.25)'); rr(g, 90, y, 820, h, 40, '#fff'); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); };

GAME(11, 'count', 'いくつあった？', 2, '一瞬だけ動物たちが現れる。聞かれた動物の数を当てろ。近いほど高得点！', '数を選んで決定', ROUNDS({
  N: 4, late: 3.4, secs: 14, bg: '#7cc95b', make: (c, r) => ({ k: R.i(12), k2: R.i(11), n: R.r(4 + r * 2, 10 + r * 4) | 0, m: 5 + r * 5, s: R.i(1e6) }),
  other: q => (q.k + 1 + q.k2 % 11) % 12, head(q, c, ans) { return ans ? `正解は ${esc(q.n)}匹` : `「${ANIMALS[q.k % 12].n}」は何匹？`; },
  judge(c, q, an) { const g = {}; for (const s in an) g[s] = Math.max(0, 10 - 2 * Math.abs(an[s].a - q.n)); return g; }, lab: a => a + '匹', botAns: (c, q) => Math.max(1, q.n + Math.round(gauss() * 4)),
  input: () => '<div class="slide"><output>10</output><input type="range" id="sl" aria-label="匹数" min="1" max="30" value="10"><div class="step"><button class="opt" data-s="-1">−1</button><button class="opt go" data-a="@sl">決定</button><button class="opt" data-s="1">＋1</button></div></div>',
  pic(c, g, q, e, ans) { if (ans) return; if (e < .9 || e > 3) { if (e < .9) txt(g, 'よく見て…', 500, 520, 80, '#fff', { st: INK }); return; } const r = rng(q.s), l = r.shuf([...Array(q.n).fill(q.k), ...Array(q.m).fill(this.other(q))]), cs = r.shuf(range(48)); l.forEach((k, i) => animal(g, 90 + cs[i] % 8 * 117 + r.r(-16, 16), 280 + (cs[i] / 8 | 0) * 96 + r.r(-12, 12), 34, k)); }
}));

const PADS = ['#e8352e', '#2f7de1', '#f5b700', '#1f9d55'], PADP = [[270, 340], [730, 340], [270, 660], [730, 660]];
GAME(12, 'memory', 'つぎたし記憶', 2, '光った順番を覚えて、同じ順にタップ。毎回1つずつ長くなる。間違えたら脱落！', '色のパネルをタップ', {
  time: 150, ctl: 'spot', bg: '#34435e', init: () => ({ r: -1, i: 0, out: 0, ok: 0 }), hinit: () => ({ r: 0, t: 0, ph: 's' }), seq: c => c.loc.sq ||= (r => range(30).map(() => r.i(4)))(c.rand(30)),
  len: d => d.r + 2, show(d) { return this.len(d) * .52 + .7; }, inp(d) { return this.len(d) * .9 + 3; },
  host(c) { const d = c.d, e = c.t - d.t; if (d.ph === 's' && e > this.show(d)) { d.ph = 'i'; d.t = c.t; } else if (d.ph === 'i' && (e > this.inp(d) + .5 || c.alive().every(s => c.st(s).r === d.r)) && e > .6) { if (!c.alive().length || d.r >= 14) return d.done = 1; d.r++; d.ph = 's'; d.t = c.t; } },
  over: c => c.d.done || c.alive().length <= 1 && c.t > 3,
  tick(p, c, s) { const d = c.d; if (d.ph === 's') { p.i = 0; } else if (!p.out && p.r !== d.r && c.t - d.t > this.inp(d)) fell(p, c, s); },
  hit(p, c, s, k) { const d = c.d; if (d.ph !== 'i' || p.out || p.r === d.r) return; if (s === c.seat) { c.loc.f = [k, c.t]; } if (this.seq(c)[p.i] === k) { p.i++; if (s === c.seat) Sound.note([330, 415, 523, 659][k], 0, .25, 'triangle', .14); if (p.i >= this.len(d)) { p.r = d.r; p.ok = d.r + 1; if (s === c.seat) sfx('ok'); } } else fell(p, c, s); },
  tap(c, x, y) { const k = PADP.findIndex(q => Math.abs(q[0] - x) < 215 && Math.abs(q[1] - y) < 150); if (k >= 0) this.hit(c.me, c, c.seat, k); }, key(c, k) { if (k >= '1' && k <= '4') this.hit(c.me, c, c.seat, k - 1); },
  bot(p, c, s) { const d = c.d; this.tick(p, c, s); if (d.ph !== 'i' || p.out || p.r === d.r) return; if (p._q !== d.r) { p._q = d.r; p._n = c.t + .5; } if (c.t > p._n) { p._n = c.t + .35 + R() * .3; const g = this.seq(c)[p.i]; this.hit(p, c, s, R() < .004 * this.len(d) ? (g + 1) % 4 : g); } },
  score: (c, s) => c.st(s).ok + (c.out(s) ? 0 : .5), fmt: v => Math.floor(v) + '回成功',
  draw(c, g) { const d = c.d, e = c.t - d.t; floorOf(g, '#34435e'); let on = -1; if (d.ph === 's') { const k = Math.floor((e - .5) / .52); if (k >= 0 && k < this.len(d) && (e - .5) % .52 < .4) on = this.seq(c)[k]; if (on >= 0 && c.loc.sn !== d.r + '_' + k) { c.loc.sn = d.r + '_' + k; Sound.note([330, 415, 523, 659][on], 0, .25, 'triangle', .14); } } else if (c.loc.f && c.t - c.loc.f[1] < .2) on = c.loc.f[0]; PADP.forEach((p, i) => { rr(g, p[0] - 212, p[1] - 138, 424, 290, 40, INK); rr(g, p[0] - 212, p[1] - 148, 424, 290, 40, PADS[i]); if (on === i) rr(g, p[0] - 212, p[1] - 148, 424, 290, 40, 'rgba(255,255,255,.72)'); else if (d.ph === 's') rr(g, p[0] - 212, p[1] - 148, 424, 290, 40, 'rgba(28,37,65,.45)'); }); const p = c.me; txt(g, `${d.r + 1}回目：${this.len(d)}個`, 500, 55, 40, '#fff'); txt(g, d.ph === 's' ? '覚えて！' : !p ? '入力中…' : p.out ? 'ざんねん、見学中' : p.r === d.r ? '正解！' : `同じ順にタップ ${p.i} / ${this.len(d)}`, 500, 125, 56, '#ffd23f'); strip(c, g, s => c.st(s).ok); }
});

GAME(14, 'odd', 'なかまはずれ探し', 2, '同じ顔が並ぶ中に、1匹だけちがう顔がいる。だれよりも早く見つけろ！', 'ちがう1匹をタップ', ROUNDS({
  N: 6, secs: 15, bg: '#f5b700', ctl: 'spot', make: (c, r) => ({ k: R.i(12), o: 1 + R.i(3), n: 4 + Math.min(3, r >> 1), ok: R.i((4 + Math.min(3, r >> 1)) ** 2) }), head: (q, c, a) => a ? '正解はここ！' : 'ちがう1匹はどれ？', input: () => '', opts: () => [], lab: () => '', judge: (c, q, an) => speedPts(q, an, 15), botAns: (c, q) => R() < .86 ? q.ok : 0,
  cell: (q, i) => { const z = 590 / q.n; return { x: 205 + (i % q.n + .5) * z, y: 235 + ((i / q.n | 0) + .5) * z, z }; },
  tap(c, x, y) { const q = c.d.q; if (c.d.ph !== 'q' || c.me.r === c.d.r || c.loc.lk > c.t) return; const i = range(q.n * q.n).find(i => { const p = this.cell(q, i); return Math.abs(x - p.x) < p.z / 2 && Math.abs(y - p.y) < p.z / 2; }); if (i === undefined) return; if (i === q.ok) this.act(c, i); else { c.loc.lk = c.t + 1.2; sfx('ng'); } },
  ui(c) { const d = c.d, ans = d.ph === 'a'; if (ans && c.loc.sr !== d.r) { c.loc.sr = d.r; sfx(d.g[c.seat] > 0 ? 'ok' : 'ng'); } const lk = c.loc.lk > c.t; c.ui([d.r, d.ph, c.me?.r === d.r, lk].join(), () => `<div class="rhead"><p class="rn">第${d.r + 1}回 / 6</p><h2>${ans ? '正解はここ！' + (c.seat >= 0 ? ' +' + (d.g[c.seat] || 0) + '点' : '') : c.me?.r === d.r ? '見つけた！' : lk ? 'ちがうよ！ 少し待って' : 'ちがう1匹はどれ？'}</h2></div>`); },
  pic(c, g, q, e, ans) { rr(g, 190, 220, 620, 620, 34, '#fff'); for (let i = 0; i < q.n * q.n; i++) { const p = this.cell(q, i); if (ans && i === q.ok) circ(g, p.x, p.y, p.z * .5, '#ffb0a8'); animal(g, p.x, p.y + 5, p.z * .31, q.k, { odd: i === q.ok ? q.o : 0 }); } }
}));

GAME(39, 'calc', '計算ダッシュ', 2, '計算を10問、だれよりも早く解ききれ。間違えると1.5秒お休み！', '答えをタップ（PCは数字キーも可）', SPRINT({
  N: 10, pace: 2.6, bg: '#2f7de1', ask: '答えはどれ？', make(r, i) { let a = 2 + r.i(8 + i * 3), b = 2 + r.i(8), t, v; const k = r.i(i < 3 ? 2 : 3); if (k === 0) { t = `${a} ＋ ${b}`; v = a + b; } else if (k === 1) { a += b; t = `${a} − ${b}`; v = a - b; } else { a = 2 + r.i(8); t = `${a} × ${b}`; v = a * b; } const s = new Set([v]); while (s.size < 4) { const w = v + (1 + r.i(5)) * (r() < .5 ? -1 : 1); if (w >= 0) s.add(w); } const o = r.shuf([...s]); return { t, o, ok: o.indexOf(v) }; },
  pic(c, g, q) { card(g); txt(g, q.t, 500, 385, 150, INK, { w: 900 }); }
}));

GAME(40, 'word', '文字ならべ', 2, 'ばらばらの文字を並べかえて、ことばを完成させろ。早いほど高得点！', '文字を順番にタップ', ROUNDS({
  N: 5, secs: 20, bg: '#e85d9e', make: () => { const w = R.pick(WORDS); let s = w; while (s === w) s = R.shuf(w.split('')).join(''); return { w, s, ok: 1 }; }, head: (q, c, a) => a ? `答えは「${esc(q.w)}」` : '並べかえて、ことばにしよう', judge: (c, q, an) => speedPts(q, an, 20), botAns: () => +(R() < .8), lab: a => a ? '正解' : 'ギブアップ', parse: v => +v,
  uk: c => (c.loc.sel || []).join('') + c.loc.er + c.d.r, input(c, q) { if (c.loc.wr !== c.d.r) { c.loc.wr = c.d.r; c.loc.sel = []; c.loc.er = 0; } const S = c.loc.sel; return `<div class="slots">${range(q.w.length).map(i => `<b>${S[i] === undefined ? '' : esc(q.s[S[i]])}</b>`).join('')}</div>${c.loc.er ? '<p class="wait ng">おしい！ もう一度</p>' : ''}<div class="tiles">${q.s.split('').map((h, i) => `<button class="opt" data-a="t${i}" ${S.includes(i) ? 'disabled' : ''}>${esc(h)}</button>`).join('')}</div><button class="opt small" data-a="del">ひとつ戻す</button>`; },
  act(c, v) { const d = c.d, S = c.loc.sel; if (d.ph !== 'q' || c.me.r === d.r || !S) return; if (v === 'del') { c.loc.sel = S.slice(0, -1); return; } const i = +v.slice(1); if (S.includes(i)) return; c.loc.er = 0; const n = [...S, i]; sfx('tap'); if (n.length === d.q.w.length) { if (n.map(k => d.q.s[k]).join('') === d.q.w) { c.me.a = 1; c.me.r = d.r; c.me.at = +(c.t - d.t).toFixed(2); } else { c.loc.sel = []; c.loc.er = (c.loc.er || 0) + 1; sfx('ng'); } } else c.loc.sel = n; }
}));

const CN = [['赤', '#e8352e'], ['青', '#2f7de1'], ['黄', '#f5b700'], ['緑', '#1f9d55']];
GAME(41, 'stroop', '色と文字のワナ', 2, '文字の意味ではなく「文字の色」を答えろ。15問を早く解いた人の勝ち！', '文字の色をタップ', SPRINT({
  N: 15, pace: 1.35, bg: '#34435e', ask: '何色で書いてある？', make(r) { const a = r.i(4); let b = r.i(4); if (a === b) b = (b + 1 + r.i(3)) % 4; return { a, b, o: CN.map(q => q[0]), ok: b }; }, pic(c, g, q) { card(g); txt(g, CN[q.a][0], 500, 390, 210, CN[q.b][1], { w: 900 }); }
}));

GAME(42, 'grid', '光ったマス', 2, '一瞬だけ光るマスの場所を覚えて、全部タップ。当たった数が得点！', '光っていたマスをタップ', ROUNDS({
  N: 6, late: 2.2, secs: 13, bg: '#12a3a8', ctl: 'spot', make: (c, r) => ({ z: R.shuf(range(16)).slice(0, 3 + r) }), head: () => '', judge(c, q, an) { const g = {}; for (const s in an) { const a = Array.isArray(an[s].a) ? an[s].a : []; g[s] = a.filter(v => q.z.includes(v)).length; if (g[s] === q.z.length) g[s] += 2; } return g; }, botAns: (c, q) => q.z.map(v => R() < .84 ? v : R.i(16)),
  cell: i => ({ x: 205 + i % 4 * 150, y: 240 + (i / 4 | 0) * 150 }), tap(c, x, y) { const d = c.d, q = d.q; if (d.ph !== 'q' || c.me.r === d.r || c.t - d.t < 2.2) return; if (c.loc.gr !== d.r) { c.loc.gr = d.r; c.loc.pk = []; } const i = range(16).find(i => { const p = this.cell(i); return x > p.x && x < p.x + 142 && y > p.y && y < p.y + 142; }); if (i === undefined || c.loc.pk.includes(i)) return; c.loc.pk.push(i); sfx('tap'); if (c.loc.pk.length >= q.z.length) { c.me.a = c.loc.pk.slice(); c.me.r = d.r; c.me.at = c.t - d.t; } },
  ui(c) { const d = c.d, a = d.ph === 'a', e = c.t - d.t, sh = e < 2.2; if (a && c.loc.sr !== d.r) { c.loc.sr = d.r; sfx(d.g[c.seat] > d.q.z.length ? 'ok' : 'ng'); } const n = c.loc.gr === d.r ? c.loc.pk.length : 0; c.ui([d.r, a, sh, c.me?.r === d.r, n].join(), () => `<div class="rhead"><p class="rn">第${d.r + 1}回 / 6</p><h2>${a ? '正解' + (c.seat >= 0 ? `　+${d.g[c.seat] || 0}点` : '') : sh ? '覚えて！' : c.me?.r === d.r ? 'みんなを待っています' : `光った${d.q.z.length}マスをタップ（${n}）`}</h2></div>`); },
  pic(c, g, q, e, ans) { const pk = c.loc.gr === c.d.r ? c.loc.pk : []; for (let i = 0; i < 16; i++) { const p = this.cell(i), on = q.z.includes(i), lit = ans ? on : e > .5 && e < 1.9 && on; rr(g, p.x, p.y + 8, 140, 136, 22, 'rgba(28,37,65,.4)'); rr(g, p.x, p.y, 140, 136, 22, lit ? '#ffd23f' : '#fff'); if (pk.includes(i)) { circ(g, p.x + 70, p.y + 68, 34, ans ? on ? '#1f9d55' : '#e8352e' : '#12a3a8'); } } }
}));

const HANDS = ['グー', 'チョキ', 'パー'];
function hand(g, k, x, y, r, col = '#ffd9b8') { g.save(); g.translate(x, y); g.scale(r / 100, r / 100); g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = 'round'; const f = (a, b, w, h, rot = 0) => { g.save(); g.translate(a, b); g.rotate(rot); rr(g, -w / 2, -h, w, h, w / 2, col); g.stroke(); g.restore(); }; if (k === 2) { [-48, -17, 15, 46].forEach((a, i) => f(a, 10, 31, [88, 108, 104, 84][i], (i - 1.5) * .12)); f(54, 45, 32, 80, .95); } if (k === 1) { f(-22, 10, 33, 112, -.22); f(20, 10, 33, 112, .22); } rr(g, -64, -22, 128, 106, 40, col); g.stroke(); if (k !== 2) { for (let i = 0; i < (k ? 2 : 4); i++) { rr(g, (k ? 2 : -60) + i * 30, -26, 30, 54, 15, col); g.stroke(); } f(44, 62, 34, 92, -1.2); } g.restore(); }
GAME(43, 'after', '後出しじゃんけん', 2, '相手の手を見てから「勝て」「負けろ」「あいこ」の指示どおりに出せ。15問勝負！', '手をタップ', SPRINT({
  N: 15, pace: 1.6, bg: '#f07f13', ask: '指示どおりの手を出そう', make(r) { const h = r.i(3), w = r.i(3); return { h, w, o: HANDS, ok: [(h + 2) % 3, (h + 1) % 3, h][w] }; }, pic(c, g, q) { card(g, 220, 310); hand(g, q.h, 280, 395, 105); txt(g, ['勝て！', '負けろ！', 'あいこ！'][q.w], 640, 375, 112, ['#e8352e', '#2f7de1', '#1f9d55'][q.w], { w: 900, max: 480 }); }
}));

GAME(44, 'quiz', '早押し3択クイズ', 2, '3つの中から正解を選べ。早く答えるほど高得点！', '答えをタップ（PCは1〜3キーも可）', ROUNDS({
  N: 6, secs: 10, bg: '#1f9d55', make(c, r) { c.loc.qz ||= R.shuf(range(QUIZ.length)); const i = c.loc.qz[r], p = R.shuf([0, 1, 2]); return { i, o: p, ok: p.indexOf(0) }; }, head: q => esc(QUIZ[q.i][0]), opts: q => q.o.map(k => QUIZ[q.i][k + 1]), note: q => `正解：${esc(QUIZ[q.i][1])}`, judge: (c, q, an) => speedPts(q, an, 10), botAns: (c, q) => guess(q, .62),
  pic(c, g, q, e, a) { if (a) return; circ(g, 500, 390, 100, '#fff'); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); txt(g, Math.max(0, Math.ceil(10 - e)), 500, 392, 110, e > 7 ? '#e8352e' : INK, { w: 900 }); }
}));

GAME(45, 'zoom', 'ズームあて', 2, '大きすぎて何だかわからない動物の顔。だんだん引いていく。早く見破れ！ 答えは1回だけ', '名前をタップ', ROUNDS({
  N: 5, secs: 14, bg: '#8a5a36', make: () => { const k = R.i(12), o = R.shuf([k, ...R.shuf(range(12).filter(i => i !== k)).slice(0, 3)]); return { k, o, ok: o.indexOf(k), x: R.r(-28, 28), y: R.r(-24, 22) }; }, head: () => 'この動物はだれ？', opts: q => q.o.map(k => ANIMALS[k % 12].n), note: q => `正解：${ANIMALS[q.k % 12].n}`, judge: (c, q, an) => speedPts(q, an, 14), botAns: (c, q) => guess(q, .7),
  pic(c, g, q, e, a) { if (a) return; g.save(); rr(g, 290, 190, 420, 420, 40, '#dff4fb'); g.clip(); const r = lerp(1500, 125, clamp(e / 12, 0, 1) ** .45), k = r / 50; const m = clamp((r - 125) / 600, 0, 1); animal(g, 500 - q.x * k * m, 415 - q.y * k * m, r, q.k); g.restore(); rr(g, 290, 190, 420, 420, 40); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); }
}));

// ---- 心理戦 ----
GAME(16, 'unique', 'かぶったら負け', 3, '1〜8の数字を選ぶ。誰ともかぶらなければ、その数字がそのまま得点！', '数字をタップ', ROUNDS({
  N: 5, secs: 12, bg: '#e8352e', make: () => ({}), head: (q, c, a) => a ? 'かぶった人は0点！' : 'どの数字にする？', opts: () => range(8).map(i => i + 1), judge(c, q, an) { const g = {}, n = {}; for (const s in an) n[an[s].a] = (n[an[s].a] || 0) + 1; for (const s in an) g[s] = n[an[s].a] === 1 ? an[s].a + 1 : 0; return g; }, botAns: () => Math.min(7, Math.floor(8 * R() ** .7)), pic(c, g, q, e, a) { if (!a) [7, 2, 10].forEach((k, i) => { animal(g, 300 + i * 200, 410 + Math.sin(c.t * 3 + i) * 8, 62, k); txt(g, '？', 300 + i * 200, 285, 70, '#fff'); }); }
}));

GAME(17, 'wolf', 'ひとりだけ違うお題', 3, '1人だけ少し違うお題を持っている。会話でさぐって、投票で見つけ出せ！', 'チャットで話して、あやしい人に投票', {
  min: 3, time: 999, ctl: 'ui', bg: '#1f9d55', hinit: c => ({ ph: 'talk', t: 0, w: R.i(WOLF.length), f: R.i(2), x: R.pick(c.ps), v: {} }), init: () => ({ m: [], sk: 0, v: -1 }), TALK: 80,
  word: (c, s) => WOLF[c.d.w][s === c.d.x ? 1 - c.d.f : c.d.f],
  host(c) { const d = c.d, e = c.t - d.t; if (d.ph === 'talk' && (e > this.TALK || c.ps.filter(s => !c.pl(s).b).every(s => c.st(s).sk) && e > 3)) { d.ph = 'vote'; d.t = c.t; } else if (d.ph === 'vote' && (e > 20 || c.ps.every(s => c.st(s).v >= 0) && e > 1)) { for (const s of c.ps) d.v[s] = c.st(s).v; const n = {}; for (const s in d.v) if (d.v[s] >= 0) n[d.v[s]] = (n[d.v[s]] || 0) + 1; const m = Math.max(0, ...Object.values(n)); const top = Object.keys(n).filter(s => n[s] === m); d.win = !(top.length === 1 && +top[0] === d.x); d.ph = 'end'; d.t = c.t; } else if (d.ph === 'end' && e > 8) d.done = 1; },
  over: c => c.d.done, score: (c, s) => s === c.d.x ? (c.d.win ? 6 : 0) : (c.d.win ? 0 : 3) + (c.d.v[s] === c.d.x ? 2 : 0), fmt: v => v + '点',
  bot(p, c, s) { const d = c.d; if (d.ph === 'talk') { p._n ||= 3 + R() * 12; if (c.t > p._n && p.m.length < 3) { p._n = c.t + 12 + R() * 14; const l = [...WOLF[d.w][2], 'わりと好きかな', 'みんなもそうでしょ？', '最近はあんまり…', 'それ、わかる'].filter(x => !c.ps.some(q => c.st(q).m.some(m => m[1] === x))); p.m = [...p.m, [+c.t.toFixed(1), R.pick(l.length ? l : ['うーん'])]]; } } else if (d.ph === 'vote' && p.v < 0) { p._v ||= c.t + 2 + R() * 5; if (c.t > p._v) p.v = R() < .35 && s !== d.x ? d.x : R.pick(c.ps.filter(q => q !== s)); } },
  act(c, v, text) { const p = c.me; if (v === 'say') { const x = String(text || '').trim().slice(0, 24); if (x && c.d.ph === 'talk') p.m = [...p.m, [+c.t.toFixed(1), x]].slice(-6); } else if (v === 'skip') p.sk = 1; else if (c.d.ph === 'vote' && p.v < 0 && +v !== c.seat) { p.v = +v; sfx('tap'); } },
  ui(c) {
    const d = c.d, L = c.ps.flatMap(s => (Array.isArray(c.st(s).m) ? c.st(s).m : []).map(m => [+m[0], s, m[1]])).sort((a, b) => a[0] - b[0]).slice(-9), log = `<ul class="chat">${L.map(m => `<li style="--c:${SEATC[m[1]]}"><b>${esc(c.pl(m[1]).n)}</b>${esc(String(m[2]).slice(0, 24))}</li>`).join('') || '<li class="sys">「それ」について、あいまいに話そう</li>'}</ul>`;
    const w = c.seat >= 0 ? `<p class="rn">あなたのお題</p><h2>${esc(this.word(c, c.seat))}</h2>` : '<h2>見学中</h2>';
    if (d.ph === 'talk') { c.ui('talk', () => `<div class="rhead">${w}</div><div class="rbody"><div id="log"></div>${c.seat >= 0 ? '<form class="say" data-f="say"><input id="sayin" maxlength="24" autocomplete="off" placeholder="ひとこと（24文字まで）" aria-label="発言"><button class="opt">送る</button></form><button class="opt small" data-a="skip">もう投票したい</button>' : ''}</div>`); c.part('#log', log); c.part('[data-a=skip]', c.me?.sk ? 'ほかの人を待っています' : 'もう投票したい'); }
    else if (d.ph === 'vote') c.ui('vote' + c.me?.v, () => `<div class="rhead"><h2>お題が違うのは誰？</h2></div><div class="rbody">${c.me && c.me.v < 0 ? `<div class="opts n4">${c.ps.filter(s => s !== c.seat).map(s => `<button class="opt" style="--c:${SEATC[s]}" data-a="${s}">${esc(c.pl(s).n)}</button>`).join('')}</div>` : '<p class="wait">みんなの投票を待っています</p>'}${log}</div>`);
    else c.ui('end', () => { sfx('end'); return `<div class="rhead"><p class="rn">違うお題だったのは…</p><h2>${esc(c.pl(d.x).n)}！　${d.win ? '逃げきり成功' : '見破られた'}</h2></div><div class="rbody isans"><p class="note">多数のお題「${esc(WOLF[d.w][d.f])}」／1人だけ「${esc(WOLF[d.w][1 - d.f])}」</p><ul class="ans">${c.ps.map(s => `<li style="--c:${SEATC[s]}"><b>${esc(c.pl(s).n)}</b><span>→ ${d.v[s] >= 0 ? esc(c.pl(d.v[s]).n) : '投票なし'}</span><i>+${this.score(c, s)}</i></li>`).join('')}</ul></div>`; });
  },
  draw(c, g) { floorOf(g, '#1f9d55'); const d = c.d, T = d.ph === 'talk' ? this.TALK : d.ph === 'vote' ? 20 : 0; if (T) { g.fillStyle = 'rgba(28,37,65,.25)'; g.fillRect(0, 0, 1000, 18); g.fillStyle = '#fff'; g.fillRect(0, 0, 1000 * clamp(1 - (c.t - d.t) / T, 0, 1), 18); } strip(c, g, s => d.ph === 'vote' ? c.st(s).v >= 0 ? '投票済' : '…' : c.pl(s).n); }
});

const BOX = ['赤の箱', '青の箱', '緑の箱'], BOXC = ['#e8352e', '#2f7de1', '#1f9d55'];
GAME(18, 'keeper', '宝箱の番人', 3, '番人は1つの箱に罠をしかけ、全員に「罠はこれ」と告げる。本当か嘘か？ 番人は交代制', '箱をタップ', {
  min: 3, time: 999, ctl: 'ui', bg: '#8a5a36', NR: c => Math.min(5, c.ps.length), hinit: () => ({ r: 0, ph: 'set', t: 0, sc: {}, an: {} }), init: () => ({ r: -1, trap: -1, say: -1, a: -1, ar: -1 }), kp: c => c.ps[(c.d.r + c.seed) % c.ps.length],
  host(c) { const d = c.d, e = c.t - d.t, k = this.kp(c), q = c.st(k); if (d.ph === 'set' && (q.r === d.r && e > .5 || e > 15)) { const ok = q.r === d.r; d.trap = ok ? q.trap : R.i(3); d.say = ok ? q.say : R.i(3); d.ph = 'pick'; d.t = c.t; } else if (d.ph === 'pick' && (c.ps.every(s => s === k || c.st(s).ar === d.r) && e > 1 || e > 12)) { d.an = {}; d.g = {}; for (const s of c.ps) if (s !== k) { const p = c.st(s), a = p.ar === d.r ? p.a : d.trap; d.an[s] = a; if (a === d.trap) d.g[k] = (d.g[k] || 0) + 2; else d.g[s] = 3; } for (const s in d.g) d.sc[s] = (d.sc[s] || 0) + d.g[s]; d.ph = 'a'; d.t = c.t; } else if (d.ph === 'a' && e > 5) { if (d.r + 1 >= this.NR(c)) d.done = 1; else { d.r++; d.ph = 'set'; d.t = c.t; } } },
  over: c => c.d.done, score: (c, s) => c.d.sc[s] || 0, fmt: v => v + '点',
  bot(p, c, s) { const d = c.d, e = c.t - d.t; if (s === this.kp(c)) { if (d.ph === 'set' && p.r !== d.r && e > 2.5) { p.trap = R.i(3); p.say = R() < .45 ? p.trap : (p.trap + 1 + R.i(2)) % 3; p.r = d.r; } } else if (d.ph === 'pick' && p.ar !== d.r && e > 1.5 + (s * 7 % 5) * .7) { p.a = R() < .6 ? (d.say + 1 + R.i(2)) % 3 : R.i(3); p.ar = d.r; } },
  act(c, v) { const d = c.d, p = c.me; v = +v; sfx('tap'); if (d.ph === 'set' && this.kp(c) === c.seat && p.r !== d.r) { if (c.loc.tr?.[0] !== d.r) c.loc.tr = [d.r, v]; else { p.trap = c.loc.tr[1]; p.say = v; p.r = d.r; } } else if (d.ph === 'pick' && this.kp(c) !== c.seat && p.ar !== d.r) { p.a = v; p.ar = d.r; } },
  ui(c) {
    const d = c.d, k = this.kp(c), me = k === c.seat, kn = esc(c.pl(k).n), btn = t => `<div class="opts n3">${BOX.map((b, i) => `<button class="opt" style="--c:${BOXC[i]}" data-a="${i}">${t}${b}</button>`).join('')}</div>`; const step = c.loc.tr?.[0] === d.r; if (d.ph === 'a' && c.loc.sr !== d.r) { c.loc.sr = d.r; sfx(d.g[c.seat] ? 'ok' : 'boom'); }
    c.ui([d.r, d.ph, step, c.me?.r, c.me?.ar].join(), () => { const rn = `<p class="rn">第${d.r + 1}回 / ${this.NR(c)}　番人：${kn}</p>`; if (d.ph === 'set') return `<div class="rhead">${rn}<h2>${me ? (c.me.r === d.r ? '準備完了' : step ? 'みんなに「罠はこれ」と告げる箱は？（嘘でもOK）' : '本当に罠をしかける箱は？') : '番人が罠をしかけています…'}</h2></div><div class="rbody">${me && c.me.r !== d.r ? btn('') : ''}</div>`; if (d.ph === 'pick') return `<div class="rhead">${rn}<h2>番人「罠は<em>${BOX[d.say]}</em>だ」</h2></div><div class="rbody">${me ? '<p class="wait">ひっかかれ…！</p>' : c.seat >= 0 && c.me.ar !== d.r ? btn('') : '<p class="wait">みんなを待っています</p>'}</div>`; return `<div class="rhead">${rn}<h2>罠は「${BOX[d.trap]}」！ 番人は${d.trap === d.say ? '本当のこと' : '嘘'}を言っていた</h2></div><div class="rbody isans"><ul class="ans">${c.ps.map(s => `<li style="--c:${SEATC[s]}"><b>${esc(c.pl(s).n)}</b><span>${s === k ? '番人' : BOX[d.an[s]]}</span><i>+${d.g[s] || 0}</i></li>`).join('')}</ul></div>`; });
  },
  draw(c, g) { floorOf(g, '#8a5a36'); for (let i = 0; i < 9; i++) line(g, 0, 60 + i * 110, 1000, 60 + i * 110, '#7a4e2d', 6); const d = c.d; if (d.ph !== 'a') { for (let i = 0; i < 3; i++) { const x = 230 + i * 270, y = 440; ell(g, x, y + 84, 120, 22, 'rgba(0,0,0,.3)'); rr(g, x - 105, y - 20, 210, 100, 10, BOXC[i]); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); rr(g, x - 112, y - 82, 224, 70, [44, 44, 6, 6], BOXC[i]); g.stroke(); rr(g, x - 22, y - 32, 44, 48, 8, '#ffd23f'); g.stroke(); if (d.ph === 'pick' && d.say === i) txt(g, '罠？', x, y - 125, 56, '#fff', { st: INK }); } } const T = d.ph === 'set' ? 15 : d.ph === 'pick' ? 12 : 0; if (T) { g.fillStyle = '#fff'; g.fillRect(0, 0, 1000 * clamp(1 - (c.t - d.t) / T, 0, 1), 18); } strip(c, g, s => d.sc[s] || 0); }
});

GAME(19, 'split', '山分け？ひとりじめ？', 3, '全員が山分けなら均等。1人だけひとりじめなら総取り。2人以上なら全員ゼロ！', 'どちらかを選ぶ', ROUNDS({
  N: 5, min: 4, secs: 12, bg: '#f5b700', make: (c, r) => ({ v: (2 + r) * c.ps.length }), opts: () => ['山分け', 'ひとりじめ'], judge(c, q, an) { const g = {}, k = c.ps.filter(s => an[s]?.a === 1); if (k.length === 1) g[k[0]] = q.v; else if (!k.length) for (const s of c.ps) g[s] = q.v / c.ps.length; return g; }, botAns: () => +(R() < .2), pic(c, g, q, e, a) { if (a) return; for (let i = 0; i < 15; i++) { const row = i < 6 ? 0 : i < 10 ? 1 : i < 13 ? 2 : 3, st = [0, 6, 10, 13][row], n = [6, 4, 3, 2][row]; circ(g, 500 + (i - st - (n - 1) / 2) * 76, 500 - row * 62, 42, '#ffd23f'); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); txt(g, '宝', 500 + (i - st - (n - 1) / 2) * 76, 500 - row * 62, 38); } }
}));
GAMES[18].head = (q, c, a) => { if (!a) return `お宝 ${esc(q.v)}枚。どうする？`; const k = Object.values(c.d.an).filter(v => v === 1).length; return k === 0 ? 'みんなで山分け！' : k === 1 ? 'ひとりじめ成功！' : `欲ばりが${k}人… 全員ゼロ！`; };

GAME(46, 'janken', 'じゃんけんサバイバル', 3, '全員で一斉にじゃんけん。勝った相手の人数がそのまま得点！', '手をタップ', ROUNDS({
  N: 5, secs: 9, bg: '#2f7de1', make: () => ({}), head: (q, c, a) => a ? '結果は…' : 'じゃーんけーん…', opts: () => HANDS, judge(c, q, an) { const g = {}; for (const s in an) g[s] = Object.keys(an).filter(o => (an[s].a + 1) % 3 === an[o].a).length; return g; }, botAns: () => R.i(3), pic(c, g, q, e, a) { if (!a) for (let i = 0; i < 3; i++) hand(g, i, 230 + i * 270, 420 + Math.sin(c.t * 6 + i) * 12, 92); }
}));

GAME(47, 'minor', '少数派ゲーム', 3, '2択のうち、選んだ人が少ない方が勝ち。みんなの好みを読んで裏をかけ！', 'どちらかを選ぶ', ROUNDS({
  N: 6, min: 3, secs: 12, bg: '#12a3a8', make(c, r) { c.loc.mn ||= R.shuf(range(MINOR.length)); return { i: c.loc.mn[r] }; }, head: (q, c, a) => a ? '人数が少ない方に3点！' : '少ない方を選べ！', opts: q => MINOR[q.i], judge(c, q, an) { const n = [0, 0], g = {}; for (const s in an) n[an[s].a]++; if (n[0] !== n[1] && n[0] && n[1]) for (const s in an) if (an[s].a === (n[0] < n[1] ? 0 : 1)) g[s] = 3; return g; }, botAns: () => R.i(2), pic(c, g, q, e, a) { if (a) return; line(g, 500, 290, 500, 560, '#fff', 8); MINOR[q.i].forEach((t, i) => txt(g, t, 260 + i * 480, 425, 78, '#fff', { st: INK, max: 420 })); }
}));

GAME(48, 'average', '平均の一歩先', 3, '0〜100の数字を選ぶ。「全員の平均の3分の2」に一番近い人が勝ち。先を読め！', '数字を選んで決定', ROUNDS({
  N: 3, secs: 18, min: 3, bg: '#f07f13', reveal: 4.5, make: () => ({}), head: (q, c, a) => a ? `平均の3分の2は ${esc((Object.values(c.d.an).reduce((x, y) => x + y, 0) / (Object.keys(c.d.an).length || 1) * 2 / 3).toFixed(1))}` : '平均の3分の2をねらえ', lab: a => a, input: () => '<div class="slide"><output>50</output><input type="range" id="sl" aria-label="数字" min="0" max="100" value="50"><div class="step"><button class="opt" data-s="-1">−1</button><button class="opt go" data-a="@sl">決定</button><button class="opt" data-s="1">＋1</button></div></div>',
  judge(c, q, an) { const k = Object.keys(an), g = {}; if (!k.length) return g; const t = k.reduce((a, s) => a + an[s].a, 0) / k.length * 2 / 3, ds = k.map(s => Math.abs(an[s].a - t)); const u = [...new Set(ds)].sort((a, b) => a - b); k.forEach((s, i) => { const r = u.indexOf(ds[i]); if (r < 3) g[s] = [6, 3, 1][r]; }); return g; }, botAns: (c, q) => clamp(Math.round([42, 26, 17][c.d.r] + gauss() * 22), 0, 100),
  pic(c, g, q, e, a) { if (!a) [4, 9, 6].forEach((k, i) => animal(g, 340 + i * 160, 290 + Math.sin(c.t * 3 + i) * 7, 52, k)); }
}));

GAME(49, 'auction', 'ひみつの競り', 3, '手持ちは全部で20枚。お宝5つに、いくら出すかこっそり決める。一番高い人が落札。同額どうしは無効で、次に高い人のもの！', '枚数を選んで入札', ROUNDS({
  N: 5, secs: 15, bg: '#e85d9e', reveal: 4, make: () => ({ v: 3 + R.i(8), n: R.i(8) }), left: (c, s) => 20 - (c.d.pay?.[s] || 0), head(q, c, a) { return a ? (c.d.w === undefined || c.d.w < 0 ? 'だれも落札できなかった' : `${esc(c.pl(c.d.w).n)} が落札！`) : `「${esc(JEWEL[q.n])}」 ${esc(q.v)}点`; }, lab: a => a + '枚',
  judge(c, q, an) { const l = Object.keys(an).map(s => [s, clamp(an[s].a, 0, this.left(c, s))]).sort((a, b) => b[1] - a[1]); c.d.pay ||= {}; c.d.w = -1; const u = l.find(x => x[1] > 0 && l.filter(y => y[1] === x[1]).length === 1); if (!u) return {}; c.d.w = +u[0]; c.d.pay[c.d.w] = (c.d.pay[c.d.w] || 0) + u[1]; return { [c.d.w]: q.v }; },
  input(c) { const m = this.left(c, c.seat); return `<div class="slide"><p class="note">残り ${m}枚</p><output>0</output><input type="range" id="sl" aria-label="入札する枚数" min="0" max="${m}" value="0"><div class="step"><button class="opt" data-s="-1">−1</button><button class="opt go" data-a="@sl">入札</button><button class="opt" data-s="1">＋1</button></div></div>`; },
  botAns(c, q, s) { const m = this.left(c, s); return clamp(Math.round(q.v * R.r(.3, .95)), 0, m); }, pic(c, g, q, e, a) { if (a) return; const x = 500, y = 275; g.beginPath(); g.moveTo(x - 80, y - 20); g.lineTo(x - 45, y - 70); g.lineTo(x + 45, y - 70); g.lineTo(x + 80, y - 20); g.lineTo(x, y + 70); g.closePath(); g.fillStyle = '#8fd3e8'; g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); line(g, x - 80, y - 20, x + 80, y - 20, INK, 6); line(g, x - 25, y - 20, x, y + 65, INK, 5); line(g, x + 25, y - 20, x, y + 65, INK, 5); }
}));

GAME(50, 'cave', 'どうくつ探検', 3, '進むほどお宝が増える。でも同じワナが2回出たら、中にいる人は全部失う。帰るなら今！ 2回勝負', '「進む」か「帰る」を選ぶ', {
  time: 999, ctl: 'ui', bg: '#34435e', TR: ['ヘビ', '落石', 'おばけ'],
  hinit: c => ({ r: 0, n: 0, ph: 'q', t: 0, in: c.ps.slice(), bag: 0, left: 0, tr: [], sc: {}, card: null, go: [] }), init: () => ({ k: -1, a: 0 }),
  host(c) {
    const d = c.d, e = c.t - d.t, key = d.r * 50 + d.n;
    if (d.ph === 'q' && (d.in.every(s => c.st(s).k === key) && e > .8 || e > 8)) { const home = d.in.filter(s => c.st(s).k === key && c.st(s).a === 1); if (home.length) { const b = Math.floor(d.left / home.length); for (const s of home) d.sc[s] = (d.sc[s] || 0) + d.bag + b; d.left -= b * home.length; d.in = d.in.filter(s => !home.includes(s)); } d.go = home; if (!d.in.length) d.card = ['out']; else if (R() < .36) { const k = R.i(3); if (d.tr.includes(k)) { d.card = ['bust', k]; d.in = []; } else { d.tr.push(k); d.card = ['trap', k]; } } else { const v = c.ps.length * (1 + R.i(4)) + R.i(c.ps.length); const b = Math.floor(v / d.in.length); d.bag += b; d.left += v - b * d.in.length; d.card = ['gem', v, b]; } d.ph = 'a'; d.t = c.t; }
    else if (d.ph === 'a' && e > 2.4) { if (!d.in.length) { if (d.r >= 1) { d.done = 1; return; } Object.assign(d, { r: 1, n: 0, in: c.ps.slice(), bag: 0, left: 0, tr: [], card: null }); } else d.n++; d.ph = 'q'; d.t = c.t; }
  },
  over: c => c.d.done, score: (c, s) => c.d.sc[s] || 0, fmt: v => v + '個',
  bot(p, c, s) { const d = c.d, key = d.r * 50 + d.n; if (d.ph === 'q' && p.k !== key && d.in.includes(s) && c.t - d.t > 1 + s * .3) { p.a = +(R() < d.tr.length * .14 + d.bag * .018); p.k = key; } },
  act(c, v) { const d = c.d, key = d.r * 50 + d.n; if (d.ph === 'q' && d.in.includes(c.seat) && c.me.k !== key) { c.me.a = +v; c.me.k = key; sfx('tap'); } },
  ui(c) {
    const d = c.d, key = d.r * 50 + d.n, inn = d.in.includes(c.seat), dn = c.me?.k === key; if (d.ph === 'a' && c.loc.sk !== key) { c.loc.sk = key; sfx({ gem: 'get', trap: 'ng', bust: 'boom' }[d.card[0]]); }
    c.ui([key, d.ph, dn].join(), () => { const k = d.card; return `<div class="rhead"><p class="rn">${d.r + 1}回目の探検 / 2　${d.n + 1}歩目</p><h2>${d.ph === 'a' ? { gem: `お宝 ${k[1]}個！ 1人${k[2]}個ずつ`, trap: `${this.TR[k[1]]}が出た！ 次に出たら全滅`, bust: `また${this.TR[k[1]]}！ 中の人は全部失った`, out: '全員帰った' }[k[0]] : '先へ進む？'}</h2></div><div class="rbody low">${d.ph === 'q' ? inn ? dn ? '<p class="wait">みんなを待っています</p>' : `<div class="opts n2"><button class="opt" data-a="0">進む</button><button class="opt" data-a="1">${d.bag}個持って帰る</button></div>` : '<p class="wait">外で待っています</p>' : ''}</div>`; });
  },
  draw(c, g) {
    const d = c.d; floorOf(g, '#34435e'); ell(g, 500, 620, 620, 440, '#1f2a40'); for (let i = 0; i < 9; i++) { const x = i * 125; g.beginPath(); g.moveTo(x - 50, 0); g.lineTo(x + 50, 0); g.lineTo(x, 130 + i * 53 % 90); g.fillStyle = '#4a5c7d'; g.fill(); } if (d.ph === 'q') { g.fillStyle = '#fff'; g.fillRect(0, 0, 1000 * clamp(1 - (c.t - d.t) / 8, 0, 1), 18); }
    d.in.forEach((s, i) => drawPl(c, g, s, { p: { x: 120 + (i + .5) * 760 / d.in.length, y: 540 + Math.sin(c.t * 3 + s) * 4, z: 0 }, r: 34 })); d.tr.forEach((k, i) => bubble(g, 'ワナ：' + this.TR[k], 220 + i * 280, 270, 34)); txt(g, `1人 ${d.bag}個`, 500, 365, 70, '#ffd23f', { st: INK }); if (d.ph === 'a' && d.card[0] === 'gem') for (let i = 0; i < Math.min(14, d.card[1]); i++) circ(g, 150 + i * 53, 430 + Math.abs(Math.sin((c.t - d.t) * 6 + i)) * -30, 16, '#ffd23f'); strip(c, g, s => d.sc[s] || 0);
  }
});

// お絵かき伝言
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const hira = s => String(s || '').trim().replace(/[ァ-ヶ]/g, h => String.fromCharCode(h.charCodeAt(0) - 96)).replace(/[\s！!。]/g, '');
function strokes(w) { if (typeof w !== 'string') return []; if (w[0] === '#') return DOODLE[+w.slice(1)]?.[1] || []; return w.split(' ').map(s => s.split('').map(h => Math.max(0, A64.indexOf(h)))); }
function drawing(g, w, x, y, z) { rr(g, x, y, z, z, 24, '#fff'); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = z * .016; const k = z / 64; for (const s of strokes(w)) { if (s.length < 2) continue; g.beginPath(); g.moveTo(x + s[0] * k, y + s[1] * k); if (s.length < 4) g.lineTo(x + s[0] * k + .1, y + s[1] * k); for (let i = 2; i + 1 < s.length; i += 2) g.lineTo(x + s[i] * k, y + s[i + 1] * k); g.stroke(); } }
GAME(15, 'relay', 'お絵かき伝言', 2, 'お題を絵にして次の人へ。次の人は絵を見て言葉にする。最後にどうなった？ 当たれば2人に得点', '指やマウスで描く・文字を入力', {
  min: 3, time: 999, ctl: 'draw', bg: '#f9c9b6', K: c => c.ps.length >= 4 ? 4 : 2,
  hinit: c => ({ st: 0, t: 0, p: R.shuf(range(PROMPTS.length)).slice(0, c.ps.length), ph: 'p', i: 0 }), init: () => ({ w: [] }),
  ch(c, s, k) { const n = c.ps.length; return (c.ps.indexOf(s) - k + n * 4) % n; }, by(c, i, k) { return c.ps[(i + k) % c.ps.length]; }, prev(c, i, k) { return k === 0 ? PROMPTS[c.d.p[i]] : c.st(this.by(c, i, k - 1)).w?.[k - 1]; },
  T: k => k % 2 ? 22 : 35,
  host(c) { const d = c.d, e = c.t - d.t; if (d.ph === 'p') { if (e > this.T(d.st) + 1.2 || c.ps.every(s => c.st(s).w.length > d.st) && e > 1) { if (d.st + 1 >= this.K(c)) d.ph = 'r'; else d.st++; d.t = c.t; } } else if (e > 6.5) { if (d.i + 1 >= c.ps.length) d.done = 1; else d.i++; d.t = c.t; } },
  over: c => c.d.done, score(c, s) { let v = 0; for (let i = 0; i < c.ps.length; i++) for (let k = 1; k < this.K(c); k += 2) if (this.hit(c, i, k) && (this.by(c, i, k) === s || this.by(c, i, k - 1) === s)) v += 3; return v; }, fmt: v => v + '点',
  tick(p, c) { const d = c.d; if (d.ph === 'p' && p.w.length === d.st && c.t - d.t > this.T(d.st)) this.put(c, d.st % 2 ? ($('#gs')?.value || '？') : c.loc.dr || ''); },
  put(c, v) { c.me.w = [...c.me.w, d2(v, c.d.st)]; c.loc.dr = ''; sfx('ok'); },
  bot(p, c, s) { const d = c.d; if (d.ph !== 'p' || p.w.length > d.st) return; if (p._k !== d.st) { p._k = d.st; p._at = c.t + 4 + R() * 7; } if (c.t < p._at) return; const i = this.ch(c, s, d.st), q = this.prev(c, i, d.st); if (d.st % 2 === 0) { const k = DOODLE.findIndex(x => hira(x[0]) === hira(q)); p.w = [...p.w, '#' + (k < 0 ? R.i(DOODLE.length) : k)]; } else p.w = [...p.w, typeof q === 'string' && q[0] === '#' && R() < .75 ? DOODLE[+q.slice(1)][0] : R.pick(PROMPTS)]; },
  act(c, v) { const d = c.d; if (d.ph !== 'p' || c.me.w.length !== d.st) return; if (v === 'clr') c.loc.dr = ''; else if (v === 'undo') c.loc.dr = (c.loc.dr || '').split(' ').slice(0, -1).join(' '); else if (v === 'done') this.put(c, c.loc.dr || ''); else if (v === 'say') { const t = $('#gs')?.value.trim(); if (t) this.put(c, t); } },
  ptr(c, type, x, y) { const d = c.d; if (d.ph !== 'p' || d.st % 2 || !c.me || c.me.w.length !== d.st) return; const a = clamp(Math.round((x - 190) / 620 * 64), 0, 63), b = clamp(Math.round((y - 205) / 620 * 64), 0, 63); if (type === 'down' && (x < 180 || x > 820 || y < 195 || y > 835)) { c.loc.on = 0; return; } const p = A64[a] + A64[b]; if (type === 'down') { c.loc.on = 1; if ((c.loc.dr || '').length < 1150) c.loc.dr = (c.loc.dr ? c.loc.dr + ' ' : '') + p; else c.loc.on = 0; } else if (type === 'move' && c.loc.on && c.loc.dr.slice(-2) !== p && c.loc.dr.length < 1200) c.loc.dr += p; else if (type === 'up') c.loc.on = 0; },
  ui(c) {
    const d = c.d, s = c.seat, dn = c.me && c.me.w.length > d.st; if (d.ph === 'r') return c.ui('r' + d.i, () => { const k = this.hit(c, d.i, this.K(c) - 1); sfx(k ? 'ok' : 'end'); return `<div class="rhead"><p class="rn">伝言 ${d.i + 1} / ${c.ps.length}</p><h2>お題は「${esc(PROMPTS[d.p[d.i]])}」でした</h2></div>`; });
    c.ui([d.st, dn].join(), () => { if (s < 0) return '<div class="rhead"><h2>見学中。みんなが描いています</h2></div>'; const q = this.prev(c, this.ch(c, s, d.st), d.st); if (dn) return '<div class="rhead"><h2>できた！ みんなを待っています</h2></div>'; if (d.st % 2 === 0) return `<div class="rhead"><p class="rn">このお題を絵に描こう（文字は禁止）</p><h2>${esc(String(q || '？').slice(0, 16))}</h2></div><div class="tools"><button class="opt small" data-a="undo">戻す</button><button class="opt small" data-a="clr">全部消す</button><button class="opt small go" data-a="done">完成</button></div>`; return `<div class="rhead"><h2>これは何の絵？</h2></div><div class="tools"><form class="say" data-f="say"><input id="gs" maxlength="12" autocomplete="off" placeholder="ひらがなで" aria-label="絵の答え"><button class="opt">決定</button></form></div>`; });
  },
  draw(c, g) {
    const d = c.d; floorOf(g, '#f9c9b6'); if (d.ph === 'p') { g.fillStyle = '#e8352e'; g.fillRect(0, 0, 1000 * clamp(1 - (c.t - d.t) / this.T(d.st), 0, 1), 18); if (c.me && c.me.w.length <= d.st) { if (d.st % 2 === 0) drawing(g, c.loc.dr || '', 190, 205, 620); else drawing(g, this.prev(c, this.ch(c, c.seat, d.st), d.st), 190, 190, 560); } else { [0, 4, 7].forEach((k, i) => animal(g, 300 + i * 200, 500 + Math.sin(c.t * 4 + i) * 12, 70, k)); } strip(c, g, s => c.st(s).w.length > d.st ? 'できた' : '…'); return; }
    const K = this.K(c); for (let k = 0; k < K; k++) { const s = this.by(c, d.i, k), w = c.st(s).w?.[k], vis = c.t - d.t > k * .9; if (!vis) continue; const x = K === 2 ? 110 + k * 420 : 110 + k % 2 * 420, y = K === 2 ? 330 : 215 + (k >> 1) * 325; if (k % 2 === 0) drawing(g, w, x, y, 265); else { rr(g, x, y + 50, 370, 150, 30, this.hit(c, d.i, k) ? '#c7efd3' : '#fff'); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); txt(g, String(w || '？').slice(0, 12), x + 185, y + 125, 46, INK, { max: 340 }); } txt(g, c.pl(s).n, x + (k % 2 ? 185 : 132), y + (k % 2 ? 24 : 290), 28, '#fff', { st: SEATC[s] }); } strip(c, g, s => c.pl(s).n);
  }
});
const d2 = (v, st) => st % 2 ? String(v).slice(0, 12) : String(v).slice(0, 1200);
// k=1 は元のお題、k=3 は2枚目を描いた人が見た言葉と比べる
GAMES[14].hit = function (c, i, k) { const a = c.st(this.by(c, i, k)).w?.[k], b = k === 1 ? PROMPTS[c.d.p[i]] : c.st(this.by(c, i, 1)).w?.[1]; return !!a && a !== '？' && hira(a) === hira(b); };
