'use strict';
// 進行役：部屋、参加者、投票、得点、入力、描画ループ
const MAX = 8, PTS = [10, 7, 5, 4, 3, 2, 1, 1];
const BOTN = ['ロボ太', 'ピコ', 'ガッツ', 'もなか', 'ゴロー', 'ミント', 'てんてん', 'ブブ'];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('gm50-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('gm50-' + k, JSON.stringify(v)); } catch { } } };
const App = { net: null, host: false, solo: false, code: '', S: null, off: null, c: null, n: store.get('n', ''), l: store.get('l', R.i(12)), v: null, j: 0, seen: {}, ep: 1, lastHost: 0, hostId: null, cat: -1, wait: 0 };
App.l = clamp(App.l | 0, 0, 11);
const cv = $('#cv'), G2 = cv.getContext('2d');
const now = () => performance.now();
const hostNow = () => App.host ? now() : now() + (App.off || 0);
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(num) : v;
const clean = p => { const o = {}; for (const k in p) if (k[0] !== '_' && p[k] !== undefined) o[k] = num(p[k]); return o; };

// ---- 部屋に入る・出る ----
const freshS = () => ({ ph: 'lobby', seq: 1, t: 0, pl: [], set: { n: 5, mode: 'rand', cats: [0, 1, 2, 3], bots: 3 }, gi: 0, total: 0, used: [], g: null, res: null });
async function enter(code, host, solo) {
  Sound.wake(); App.n = ($('#name').value.trim() || App.n || 'ななし').slice(0, 8); store.set('n', App.n); store.set('l', App.l); msg('');
  try {
    busy(true); let net;
    if (solo) net = soloNet();
    else for (let i = 0; ; i++) { if (host) code = String(1000 + R.i(9000)); try { net = await Net.open(code, host); } catch (e) { if (e.message === 'TAKEN' && i < 4) continue; throw e; } if (host && !net.star) { await sleep(500); if ([...net.peers().values()].some(s => s.H)) { net.close(); continue; } } break; }
    Object.assign(App, { net, host, solo: !!solo, code, S: host ? freshS() : null, off: null, c: null, v: null, j: Date.now(), seen: {}, ep: 1, lastHost: now(), hostId: null, wait: now() });
    if (host) { if (solo) App.S.set.bots = 4; hostSync(); } if (!host) { const t = now(); while (!App.S && now() - t < 7000) await sleep(100); if (!App.S) { leave(); throw new Error('部屋が見つかりません。番号を確かめてください'); } }
    show();
  } catch (e) { msg(e.message === 'TAKEN' ? '混み合っています。もう一度試してください' : e.message || '接続できませんでした'); } finally { busy(false); }
}
const sleep = t => new Promise(f => setTimeout(f, t));
function leave(text) { try { App.net?.close(); } catch { } Object.assign(App, { net: null, host: false, S: null, c: null }); if (Net.room) Net.room.presence({ rm: null }).catch(() => { }); shown = ''; show(); msg(text || ''); }
function msg(t) { $('#msg').textContent = t; }
function busy(b) { document.body.classList.toggle('busy', b); }

// ---- 部屋主の仕事 ----
const mySeat = () => App.S?.pl.find(p => p.id === App.net?.id && !p.b)?.s ?? -1;
const humans = () => App.S.pl.filter(p => !p.b);
const txtn = s => String(s || 'ななし').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, 8) || 'ななし';
function hostSync() {
  const S = App.S, P = App.net.peers(), t = now(), L = [[App.net.id, { n: App.n, l: App.l }], ...P];
  for (const [id, s] of L) {
    if (!s || s.H && id !== App.net.id) continue; App.seen[id] = t; const e = S.pl.find(p => p.id === id); if (e) { e.n = txtn(s.n); e.l = clamp(s.l | 0, 0, 11); continue; }
    let seat = range(MAX).find(i => !S.pl.some(p => p.s === i)); if (seat === undefined) { const b = ['lobby', 'result', 'final', 'vote'].includes(S.ph) && S.pl.find(p => p.b); if (!b) continue; S.pl = S.pl.filter(p => p !== b); seat = b.s; }
    S.pl.push({ id, n: txtn(s.n), s: seat, l: clamp(s.l | 0, 0, 11), b: 0, sc: 0 });
  }
  for (const p of S.pl.slice()) if (!p.b && p.id !== App.net.id && t - (App.seen[p.id] || 0) > 3500) {
    if (S.ph === 'lobby') S.pl = S.pl.filter(q => q !== p);
    else { if (App.c) App.c.bots[p.s] = clone(App.c.st(p.s)); p.b = 1; p.id = 'b' + p.s; }
  }
  if (S.ph === 'lobby') { const h = humans().length, want = clamp(S.set.bots, 0, MAX - h); let b = S.pl.filter(p => p.b); while (b.length > want) { const x = b.pop(); S.pl = S.pl.filter(p => p !== x); } while (b.length < want) { const seat = range(MAX).find(i => !S.pl.some(p => p.s === i)); const ls = range(12).filter(i => !S.pl.some(p => p.l === i)); const x = { id: 'b' + seat, n: BOTN[seat], s: seat, l: R.pick(ls), b: 1, sc: 0 }; S.pl.push(x); b.push(x); } for (const x of b) if (S.pl.some(p => p !== x && p.l === x.l)) { const ls = range(12).filter(i => !S.pl.some(p => p.l === i)); if (ls.length) x.l = R.pick(ls); } S.pl.sort((a, b) => a.s - b.s); }
}
const phase = (ph, sec = 0) => { const S = App.S; S.ph = ph; S.seq++; S.t = now() + sec * 1000; };
const pool = (k = App.S.set.cats) => GAMES.map((g, i) => i).filter(i => GAMES[i].min <= App.S.pl.length && k.includes(GAMES[i].cat));
function startSet(pick) { const S = App.S; hostSync(); if (S.pl.length < 2) return; S.used = []; S.gi = 0; S.res = null; S.one = pick !== undefined; S.total = S.one ? 1 : S.set.n; for (const p of S.pl) p.sc = 0; pick !== undefined ? intro(pick) : nextGame(); }
function nextGame() { const S = App.S; let l = pool().filter(i => !S.used.includes(i)); if (!l.length) { S.used = []; l = pool(); } if (!l.length) l = pool([0, 1, 2, 3]); l = R.shuf(l); if (S.set.mode === 'vote' && l.length > 1) { S.cand = l.slice(0, 3); phase('vote', 10); } else intro(l[0]); }
function intro(i) { const S = App.S; S.used.push(i); S.g = { i, k: App.ep + '-' + S.seq + '-' + R.i(9999), seed: R.i(2 ** 31), ps: S.pl.map(p => p.s).sort((a, b) => a - b), d: {} }; S.fin = 0; S.res = null; phase('intro', 12); App.c = null; }
const votes = () => { const k = App.S.seq, o = []; if (App.v?.k === k) o.push([App.net.id, App.v.x]); for (const [id, s] of App.net.peers()) if (s?.v?.k === k) o.push([id, s.v.x]); return o.filter(q => App.S.pl.some(p => p.id === q[0] && !p.b)); };
function hostPhase() {
  const S = App.S, t = now(), all = () => votes().length >= humans().length;
  if (S.ph === 'vote' && (t > S.t || all())) { const n = {}; for (const [, x] of votes()) n[x] = (n[x] || 0) + 1; const l = S.cand.map((g, i) => [g, (n[i] || 0) + R() * .5]).sort((a, b) => b[1] - a[1]); intro(l[0][0]); }
  else if (S.ph === 'intro' && (t > S.t || all())) { phase('play'); S.t0 = t + 3300; const c = mkCtx(); App.c = c; S.g.d = c.gm.hinit ? c.gm.hinit(c) : {}; c.d = S.g.d; }
  else if (S.ph === 'play' && S.fin && t > S.fin + 1700) phase('result', 14);
  else if (S.ph === 'result' && (t > S.t || all())) { if (S.gi + 1 >= S.total) { if (S.one) toLobby(); else phase('final'); } else { S.gi++; nextGame(); } }
}
function toLobby() { const S = App.S; S.g = null; S.res = null; phase('lobby'); App.c = null; }
function finish(c) {
  const S = App.S; if (S.fin) return; S.fin = now(); const l = S.g.ps.map(s => ({ s, v: +c.gm.score(c, s) || 0 })).sort((a, b) => b.v - a.v);
  l.forEach((r, i) => { r.k = i && l[i - 1].v === r.v ? l[i - 1].k : i; }); const same = l.every(r => r.k === 0);
  for (const r of l) { r.pt = same ? 3 : PTS[r.k]; const p = S.pl.find(p => p.s === r.s); if (p) p.sc += r.pt; } S.res = l;
}

// ---- 1ゲームぶんの文脈 ----
const NOP = { n: '？', l: 0, sc: 0, b: 1 };
function mkCtx() {
  const S = App.S, gm = GAMES[S.g.i], c = { gm, key: S.g.k, seed: S.g.seed, ps: S.g.ps.slice(), d: S.g.d, loc: {}, dis: {}, bots: {}, ini: {}, t: 0, inp: {}, host: App.host };
  c.seat = c.ps.includes(mySeat()) ? mySeat() : -1; c.view = c.seat >= 0 ? c.seat : c.ps[0];
  c.rand = tag => rng((c.seed ^ Math.imul(tag + 1, 2654435761)) >>> 0);
  c.pl = s => App.S?.pl.find(p => p.s === +s) || NOP;
  c.ps.forEach((s, i) => { c.ini[s] = Object.assign({ out: 0 }, gm.init(c, s, i)); if (c.pl(s).b) c.bots[s] = clone(c.ini[s]); });
  c.me = c.seat >= 0 ? clone(c.ini[c.seat]) : null;
  c.st = s => { s = +s; if (s === c.seat) return c.me; if (App.host && c.bots[s]) return c.bots[s]; return c.rem?.[s] || c.ini[s] || { r: [], sh: [], m: [], w: [] }; };
  c.pos = s => { s = +s; if (s === c.seat || (App.host && c.bots[s])) return c.st(s); return c.dis[s] || c.st(s); };
  c.out = s => c.st(s).out || c.d?.out?.[s] || 0; c.alive = () => c.ps.filter(s => !c.out(s));
  c.ui = (key, f) => { if (c.uk === key) return; c.uk = key; $('#ui').innerHTML = f(); }; c.part = (sel, h) => { const e = $('#ui ' + sel); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } };
  return c;
}
function remote(c, dt) { // ほかの人の最新の状態を集め、位置をなめらかにする
  const P = App.net.peers(), hs = App.host ? null : P.get(App.hostId); c.rem ||= {};
  for (const s of c.ps) {
    if (s === c.seat || App.host && c.bots[s]) continue; const p = c.pl(s); let a = null; if (p.b) a = hs?.ak === c.key ? hs.B?.[s] : null; else { const o = P.get(p.id); if (o?.ak === c.key) a = o.a; } if (a && typeof a === 'object' && c['r' + s] !== a) { c['r' + s] = a; c.rem[s] = { ...c.ini[s], ...a }; }
    const q = c.st(s), d = c.dis[s] ||= { x: +q.x || 0, y: +q.y || 0, z: 0 }, tx = (+q.x || 0) + (+q.vx || 0) * .05, ty = (+q.y || 0) + (c.gm.ctl === 'stick' ? (+q.vy || 0) * .05 : 0); if (Math.hypot(tx - d.x, ty - d.y) > 260) { d.x = tx; d.y = ty; } const k = 1 - Math.exp(-14 * dt); d.x += (tx - d.x) * k; d.y += (ty - d.y) * k; d.z += ((+q.z || 0) - d.z) * (1 - Math.exp(-25 * dt));
  }
}
function play(dt) {
  const S = App.S; if (App.c?.key !== S.g.k) App.c = mkCtx(); const c = App.c, gm = c.gm; c.d = S.g.d; remote(c, dt);
  const T = (hostNow() - S.t0) / 1000; c.T = T; if (T < 0) { c.t = 0; Input.clear(); return; }
  if (S.fin) return; const n = Math.max(1, Math.ceil(dt / .05)), h = dt / n;
  for (let i = 0; i < n; i++) {
    c.t = Math.max(.001, T - h * (n - 1 - i)); const live = c.t < gm.time;
    if (c.me && live) { const I = i ? { ...c.inp, b: 0, b2: 0 } : c.inp = Input.read(); I.me = 1; if (!c.out(c.seat)) gm.move?.(c.me, I, h, c, c.seat); gm.tick?.(c.me, c, c.seat); }
    if (!App.host) continue;
    if (live) for (const s in c.bots) if (!c.out(s) || gm.ctl === 'ui') { const p = c.bots[s]; if (gm.ai && gm.move) gm.move(p, gm.ai(p, c, +s, h) || {}, h, c, +s); else gm.bot?.(p, c, +s, h); }
    if (live) gm.host?.(c, h); if (gm.over?.(c) && c.t > .5 || c.t > gm.time + .4) { finish(c); break; }
  }
}

// ---- 入力 ----
const Input = {
  keys: new Set(), b: 0, b2: 0, hold: 0, sid: null, ox: 0, oy: 0, dx: 0, dy: 0, px: undefined, t: 0,
  clear() { this.b = this.b2 = 0; },
  read() {
    const K = this.keys, o = { x: (K.has('ArrowRight') || K.has('KeyD') ? 1 : 0) - (K.has('ArrowLeft') || K.has('KeyA') ? 1 : 0), y: (K.has('ArrowDown') || K.has('KeyS') ? 1 : 0) - (K.has('ArrowUp') || K.has('KeyW') ? 1 : 0), b: this.b, b2: this.b2, h: this.hold || K.has('Space') };
    if (this.sid !== null) { o.x += this.dx; o.y += this.dy; o.px = this.px; } this.b = this.b2 = 0; return o;
  }
};
const spot = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 1000]; };
const playing = () => App.S?.ph === 'play' && App.c && App.c.T >= 0 && !App.S.fin && App.c.me && App.c.t < App.c.gm.time;
const guard = f => { try { f(); } catch (e) { console.error(e); } };
cv.addEventListener('pointerdown', e => {
  Sound.wake(); e.preventDefault(); document.activeElement?.blur(); if (!playing()) return; const c = App.c, gm = c.gm, [x, y] = spot(e); try { cv.setPointerCapture(e.pointerId); } catch { }
  if (gm.ctl === 'tap') { Input.b = 1; Input.hold = 1; } else if (gm.ctl === 'spot') guard(() => gm.tap(c, x, y)); else if (gm.ctl === 'draw') guard(() => gm.ptr(c, 'down', x, y));
  else if (gm.ctl === 'stick' && Input.sid !== null) Input.b = 1; else { if (e.button === 2) { Input.b = 1; return; } Object.assign(Input, { sid: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0, px: x, t: now(), mv: 0 }); }
});
cv.addEventListener('pointermove', e => {
  const c = App.c; if (playing() && c.gm.ctl === 'draw') { for (const q of e.getCoalescedEvents?.() || [e]) guard(() => c.gm.ptr(c, 'move', ...spot(q))); return; } if (e.pointerId !== Input.sid) return; let x = e.clientX - Input.ox, y = e.clientY - Input.oy; const d = Math.hypot(x, y), M = 52; if (d > 10) Input.mv = 1; if (d > M) { Input.ox += x * (1 - M / d); Input.oy += y * (1 - M / d); x *= M / d; y *= M / d; } const k = d < 7 ? 0 : 1 / M; Input.dx = x * k; Input.dy = y * k; Input.px = spot(e)[0];
});
const pup = e => { Input.hold = 0; const c = App.c; if (c?.gm.ctl === 'draw') guard(() => c.gm.ptr(c, 'up', 0, 0)); if (e.pointerId !== Input.sid) return; if (playing() && c.gm.ctl === 'dpad' && Input.mv) guard(() => c.gm.dir(c, Math.abs(Input.dx) > Math.abs(Input.dy) ? Input.dx > 0 ? 0 : 2 : Input.dy > 0 ? 1 : 3)); else if (!Input.mv && now() - Input.t < 260) Input.b = 1; Input.sid = null; Input.dx = Input.dy = 0; };
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, pup); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; if (!playing()) return; const c = App.c, gm = c.gm; const game = e.code === 'Space' || e.code.startsWith('Arrow') && e.target.type !== 'range'; if (game) { e.preventDefault(); } if (e.repeat) return; Input.keys.add(e.code); if (e.code === 'Space') Input.b = 1; if (e.code === 'Enter' && !/BUTTON/.test(e.target.tagName)) Input.b2 = 1;
  const d = { ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3 }[e.code]; if (d !== undefined && gm.dir) guard(() => gm.dir(c, d)); if (gm.key) guard(() => gm.key(c, e.key)); else if (gm.ctl === 'ui' && /^[1-9]$/.test(e.key)) { const b = document.querySelectorAll('#ui .opts .opt:not([disabled])')[e.key - 1]; b?.click(); }
});
addEventListener('keyup', e => Input.keys.delete(e.code)); addEventListener('blur', () => { Input.keys.clear(); Input.hold = 0; Input.sid = null; Input.dx = Input.dy = 0; });
$('#pad').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); Sound.wake(); if (!playing()) return; const k = b.dataset.p; if (k === 'b') { Input.b = 1; Input.hold = 1; } else if (k === 'b2') Input.b2 = 1; else guard(() => App.c.gm.dir(App.c, +k)); });
$('#pad').addEventListener('contextmenu', e => e.preventDefault()); addEventListener('pointerup', () => { Input.hold = 0; }); addEventListener('pointercancel', () => { Input.hold = 0; });
$('#ui').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; Sound.wake(); const c = App.c, sl = $('#sl'); if (b.dataset.s && sl) { sl.value = +sl.value + +b.dataset.s; sl.dispatchEvent(new Event('input', { bubbles: true })); return; }
  let v = b.dataset.a; if (v === undefined || !playing()) return; if (v === '@sl') v = sl.value; guard(() => c.gm.act(c, v));
});
$('#ui').addEventListener('input', e => { if (e.target.id === 'sl') $('#ui output').textContent = e.target.value; });
$('#ui').addEventListener('submit', e => { e.preventDefault(); if (!playing()) return; const i = e.target.querySelector('input'); guard(() => App.c.gm.act(App.c, e.target.dataset.f, i.value)); if (i.id === 'sayin') i.value = ''; });

// ---- 描画 ----
function fit() { const b = $('#stage').getBoundingClientRect(), z = Math.max(1, Math.round(Math.min(b.width, 900) * Math.min(2, devicePixelRatio || 1))); if (cv.width !== z) cv.width = cv.height = z; }
function draw() {
  const S = App.S, c = App.c; if (!c || c.key !== S.g?.k || S.ph !== 'play') return; fit(); const g = G2, k = cv.width / 1000; g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; c.gm.draw(c, g); g.globalAlpha = 1;
  if (c.T >= 0 && !S.fin) c.gm.ui?.(c); else if (c.T < 0) $('#ui').innerHTML = '';
  if (c.T < 0) { const n = Math.ceil(-c.T); if (App.cn !== n + c.key) { App.cn = n + c.key; sfx('count'); } g.fillStyle = 'rgba(28,37,65,.45)'; g.fillRect(0, 0, 1000, 1000); txt(g, Math.min(3, n), 500, 480, 380, '#fff', { f: '"Dela Gothic One",sans-serif', w: 400, st: '#e8352e', sw: 40 }); }
  else if (c.T < .8 && c.gm.ctl !== 'ui') { if (App.cn !== 'go' + c.key) { App.cn = 'go' + c.key; sfx('go'); } txt(g, 'スタート！', 500, 450, 130, '#fff', { f: '"Dela Gothic One",sans-serif', w: 400, st: '#e8352e', sw: 28 }); }
  if (S.fin) { if (App.cn !== 'e' + c.key) { App.cn = 'e' + c.key; sfx('end'); } g.fillStyle = 'rgba(28,37,65,.35)'; g.fillRect(0, 0, 1000, 1000); txt(g, 'そこまで！', 500, 480, 150, '#fff', { f: '"Dela Gothic One",sans-serif', w: 400, st: '#e8352e', sw: 30 }); }
  if (c.seat < 0) txt(g, '見学中。次のゲームから参加できます', 500, 845, 34, '#fff', { st: INK });
  if (Input.sid !== null && c.gm.ctl === 'stick') { const r = cv.getBoundingClientRect(), X = v => v / r.width * 1000, ox = X(Input.ox - r.left), oy = X(Input.oy - r.top); circ(g, ox, oy, X(52), 'rgba(28,37,65,.18)'); circ(g, ox + Input.dx * X(52), oy + Input.dy * X(52), X(22), 'rgba(255,255,255,.75)'); }
  const left = Math.ceil(c.gm.time - c.t); $('#clock').textContent = c.gm.time < 900 ? Math.max(0, left) : ''; $('#clock').classList.toggle('hot', left <= 5 && c.gm.time < 900);
}

// ---- 画面 ----
let shown = '';
const face = (l, z = 44) => `<canvas class="face" width="${z * 2}" height="${z * 2}" style="width:${z}px;height:${z}px" data-l="${clamp(l | 0, 0, 11)}"></canvas>`;
const paintFaces = r => r.querySelectorAll('.face').forEach(e => { const g = e.getContext('2d'), z = e.width; g.clearRect(0, 0, z, z); animal(g, z / 2, z * .6, z * .32, +e.dataset.l); });
const setHTML = (sel, h) => { const e = $(sel); if (e._h === h) return; e._h = h; e.innerHTML = h; paintFaces(e); };
const chip = p => `<li style="--c:${SEATC[p.s]}">${face(p.l, 40)}<b>${esc(p.n)}</b><small>${p.b ? 'CPU' : p.id === App.net.id ? 'あなた' : ''}</small></li>`;
function gallery() { const L = GAMES.filter(g => App.cat < 0 || g.cat === App.cat); setHTML('#cats', ['すべて', ...CATS].map((t, i) => `<button data-cat="${i - 1}" aria-pressed="${App.cat === i - 1}">${t}</button>`).join('')); setHTML('#games', L.map(g => `<li><button data-g="${g.no - 1}" style="--c:${CATC[g.cat]}"><i>${g.no}</i><b>${esc(g.n)}</b><span>${esc(g.rule)}</span></button></li>`).join('')); }
function show() {
  const S = App.S, scr = !App.net || !S ? 'home' : S.ph; document.body.dataset.s = scr; gallery(); const me = S && S.pl.find(p => p.id === App.net.id);
  if (scr === 'home') { $('#gh').textContent = '50種類のミニゲーム'; $('#gs0').textContent = '押すと、CPUを相手にすぐ1ゲーム練習できます。'; return; }
  if (!me) { if (now() - App.wait > 9000 && !App.host) { const full = S.pl.filter(p => !p.b).length >= MAX; msg2(full ? 'この部屋は満員（8人）です' : '次のゲームが始まる前に参加します'); } } else msg2('');
  const voted = App.v?.k === S.seq, left = Math.max(0, Math.ceil((S.t - hostNow()) / 1000));
  if (scr === 'lobby') {
    $('#gh').textContent = App.host ? 'やりたいゲームを1つ選ぶ' : '50種類のミニゲーム'; $('#gs0').textContent = App.host ? '押すと、この部屋の全員でその1ゲームを始めます。' : 'どれを遊ぶかは部屋主が決めます。';
    setHTML('#code', App.solo ? '<p>ひとりで練習</p>' : `<p>部屋番号</p><strong>${esc(App.code)}</strong><button id="copy">${Net.kind === 'peer' ? '招待リンクをコピー' : '番号をコピー'}</button>`);
    setHTML('#plist', S.pl.map(chip).join('')); $('#cnt').textContent = `${S.pl.length} / 8人`;
    const s = S.set, seg = (k, l) => l.map(([v, t]) => `<button data-set="${k}" data-v="${v}" aria-pressed="${s[k] === v}" ${App.host ? '' : 'disabled'}>${t}</button>`).join('');
    setHTML('#sets', `<div><h3>ゲーム数</h3><p>${seg('n', [[3, '3回'], [5, '5回'], [10, '10回'], [20, '20回'], [50, '全50種']])}</p></div><div><h3>選び方</h3><p>${seg('mode', [['rand', 'おまかせ'], ['vote', '毎回投票']])}</p></div><div><h3>ジャンル</h3><p>${CATS.map((t, i) => `<button data-set="cats" data-v="${i}" aria-pressed="${s.cats.includes(i)}" ${App.host ? '' : 'disabled'}>${t}</button>`).join('')}</p></div><div><h3>CPU</h3><p>${seg('bots', [[0, 'なし'], [1, '1'], [3, '3'], [4, '4'], [7, '満員まで']])}</p></div>`);
    $('#start').hidden = !App.host; $('#start').disabled = S.pl.length < 2; $('#start').textContent = S.pl.length < 2 ? '2人そろうと始められます' : 'はじめる'; $('#waith').hidden = App.host;
  }
  if (scr === 'vote') { const n = votes(); setHTML('#panel', `<p class="rn">${S.gi + 1} / ${S.total}ゲーム目</p><h2>次はどれで遊ぶ？</h2><div class="cands">${S.cand.map((g, i) => `<button data-vote="${i}" style="--c:${CATC[GAMES[g].cat]}" aria-pressed="${voted && App.v.x === i}"><b>${esc(GAMES[g].n)}</b><span>${esc(GAMES[g].rule)}</span><em>${n.filter(q => q[1] === i).length}票</em></button>`).join('')}</div><p class="sec">あと${left}秒</p>`); }
  if (scr === 'intro') { const g = GAMES[S.g.i]; setHTML('#panel', `<p class="rn" style="--c:${CATC[g.cat]}">${S.one ? '' : `${S.gi + 1} / ${S.total}ゲーム目　`}${CATS[g.cat]}</p><h2 class="big">${esc(g.n)}</h2><p class="rule">${esc(g.rule)}</p><p class="how"><b>操作</b>${esc(g.how)}${g.btn ? `<br><b>PC</b>${g.ctl === 'stick' ? '矢印キーかWASD＋' : ''}スペース${g.btn2 ? '、Enterで' + g.btn2 : ''}` : g.ctl === 'stick' ? '<br><b>PC</b>矢印キーかWASD' : ''}</p><ul class="pl">${S.pl.filter(p => S.g.ps.includes(p.s)).map(chip).join('')}</ul><button class="go" data-vote="1" ${voted ? 'disabled' : ''}>${voted ? 'みんなを待っています' : '準備OK'}</button><p class="sec">${left}秒後に始まります</p>`); }
  if (scr === 'result' && S.res) { const gm = GAMES[S.g.i]; setHTML('#panel', `<p class="rn">${S.one ? '結果' : `${S.gi + 1} / ${S.total}ゲーム目の結果`}</p><h2>${esc(gm.n)}</h2><ol class="rank">${S.res.map(r => { const p = S.pl.find(p => p.s === r.s) || NOP; return `<li class="${r.s === mySeat() ? 'me' : ''}" style="--c:${SEATC[r.s]}"><i>${+r.k + 1}位</i>${face(p.l, 40)}<b>${esc(p.n)}</b><span>${esc(gm.fmt ? gm.fmt(+r.v) : r.v)}</span><em>${S.one ? '' : '+' + esc(r.pt)}</em>${S.one ? '' : `<strong>${esc(p.sc)}点</strong>`}</li>`; }).join('')}</ol><button class="go" data-vote="1" ${voted ? 'disabled' : ''}>${voted ? 'みんなを待っています' : S.one ? 'もどる' : S.gi + 1 >= S.total ? '最終結果へ' : 'つぎのゲームへ'}</button><p class="sec">あと${left}秒</p>`); }
  if (scr === 'final') { const l = S.pl.slice().sort((a, b) => b.sc - a.sc); if (App.fs !== S.seq) { App.fs = S.seq; sfx('win'); } setHTML('#panel', `<p class="rn">最終結果</p><h2 class="big">優勝は ${esc(l[0].n)}！</h2><canvas id="podium" width="1000" height="460"></canvas><ol class="rank">${l.map((p, i) => `<li class="${p.s === mySeat() ? 'me' : ''}" style="--c:${SEATC[p.s]}"><i>${l.findIndex(q => q.sc === p.sc) + 1}位</i>${face(p.l, 40)}<b>${esc(p.n)}</b><strong>${esc(p.sc)}点</strong></li>`).join('')}</ol>${App.host ? '<button class="go" id="again">ロビーにもどる</button>' : '<p class="sec">部屋主がロビーにもどすのを待っています</p>'}`); podium(l); }
  if (scr !== shown) { shown = scr; scrollTo(0, 0); if (scr !== 'play') { $('#ui').innerHTML = ''; if (App.c) App.c.uk = null; } }
  if (scr === 'play') { const g = GAMES[S.g.i], k = S.g.k; $('#gname').textContent = g.n; if ($('#pad')._k !== k) { $('#pad')._k = k; $('#pad').innerHTML = g.ctl === 'dpad' ? [2, 3, 1, 0].map(d => `<button data-p="${d}" aria-label="${'右下左上'[d]}"><svg viewBox="0 0 24 24" style="transform:rotate(${d * 90}deg)"><path d="M4 9h8V4l9 8-9 8v-5H4z"/></svg></button>`).join('') : (g.btn2 ? `<button class="b2" data-p="b2">${g.btn2}</button>` : '') + (g.btn ? `<button data-p="b">${g.btn}</button>` : ''); $('#hint').textContent = g.how; } }
}
const msg2 = t => { if ($('#note').textContent !== t) $('#note').textContent = t; };
function podium(l) { const e = $('#podium'); if (!e) return; const g = e.getContext('2d'), t = now() / 1000; g.clearRect(0, 0, 1000, 460); const r = rng(5); for (let i = 0; i < 60; i++) { const x = r() * 1000, y = (r() * 460 + t * (60 + r() * 90)) % 480; g.save(); g.translate(x, y); g.rotate(t * 2 + i); g.fillStyle = SEATC[i % 8]; g.fillRect(-7, -4, 14, 8); g.restore(); } [[1, 250, 150, '#c9d3df'], [0, 500, 220, '#ffd23f'], [2, 750, 100, '#e2a65c']].forEach(([i, x, h, c]) => { const p = l[i]; if (!p) return; rr(g, x - 115, 460 - h, 230, h + 20, 14, c); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); txt(g, i + 1, x, 460 - h + 60, 70, INK, { w: 900 }); const y = 460 - h - 62 - Math.abs(Math.sin(t * 4 + i)) * (i ? 6 : 22); circ(g, x, y + 22, 52, SEATC[p.s]); animal(g, x, y, 50, p.l, { mood: 'ok' }); }); }

// 表紙の絵
function hero() {
  const e = $('#hero'), b = e.getBoundingClientRect(); if (!b.width || b.bottom < 0) return; const D = Math.min(2, devicePixelRatio || 1), w = Math.round(b.width * D), h = Math.round(b.height * D); if (e.width !== w || e.height !== h) { e.width = w; e.height = h; } const g = e.getContext('2d'), k = h / 400, W = w / k, t = now() / 1000; g.setTransform(k, 0, 0, k, 0, 0); floorOf2(g, W);
  for (let i = 0; i * 250 < W + 250; i++) { const x = ((i * 250 + t * 8) % (W + 300)) - 120; ell(g, x, 66 + i % 3 * 26, 70, 20, '#d6f1f7'); ell(g, x + 36, 54 + i % 3 * 26, 44, 20, '#d6f1f7'); }
  for (let i = 0; i * 190 < W; i++) ell(g, i * 190 + 60, 330, 170, 90 + i % 2 * 30, i % 2 ? '#5dab40' : '#6cbd4c'); g.fillStyle = '#e2a65c'; g.fillRect(0, 318, W, 100);
  const N = Math.max(2, Math.round(W / 230)), s = W / N, col = ['#e8352e', '#2f7de1', '#1f9d55', '#e85d9e', '#f07f13'], sign = ['おに', 'わなげ', 'だんご', 'くじ', 'まと', 'あめ', 'おめん']; g.strokeStyle = INK; g.lineWidth = 4;
  for (let i = 0; i < N; i++) { const x = i * s + 12, q = s - 24; rr(g, x + 8, 190, 10, 150, 2, '#8a5a36'); g.stroke(); rr(g, x + q - 18, 190, 10, 150, 2, '#8a5a36'); g.stroke(); g.fillStyle = '#5a3b25'; g.fillRect(x + 18, 215, q - 36, 80); rr(g, x, 288, q, 56, 6, col[(i + 1) % 5]); g.stroke(); txt(g, sign[i % 7], x + q / 2, 317, 28, '#fff'); const m = 7, z = q / m; for (let j = 0; j < m; j++) { g.beginPath(); g.moveTo(x + j * z, 160); g.lineTo(x + j * z + z, 160); g.lineTo(x + j * z + z, 212); g.arc(x + j * z + z / 2, 212, z / 2, 0, Math.PI); g.closePath(); g.fillStyle = j % 2 ? '#fff' : col[i % 5]; g.fill(); g.lineWidth = 3; g.stroke(); } g.lineWidth = 4; animal(g, x + q / 2, 264 + Math.sin(t * 2 + i) * 4, 27, (i * 5 + 1) % 12); }
  g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, 76 + Math.sin(x / 110 * Math.PI) ** 2 * 18); g.stroke(); for (let i = 0; i * 110 < W; i++) { const x = i * 110 + 55, y = 119 + Math.sin(t * 1.6 + i) * 3; line(g, x, y - 24, x, y - 18, INK, 3); ell(g, x, y, 17, 20, i % 2 ? '#fff' : '#e8352e'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); rr(g, x - 9, y - 23, 18, 6, 2, INK); rr(g, x - 9, y + 17, 18, 6, 2, INK); }
  const n = Math.min(12, Math.max(5, Math.round(W / 92))); for (let i = 0; i < n; i++) { const x = (i + .5) * W / n, y = 366 - Math.abs(Math.sin(t * 3.2 + i * 1.3)) * 22; ell(g, x, 396, 28, 6, 'rgba(0,0,0,.2)'); g.lineWidth = 4; g.strokeStyle = INK; circ(g, x, y + 16, 27, SEATC[i % 8]); g.stroke(); animal(g, x, y, 27, i); }
}
const floorOf2 = (g, W) => { g.fillStyle = '#4cbcd6'; g.fillRect(0, 0, W, 400); };

// ---- 操作ボタン ----
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const S = App.S, d = b.dataset; if (b.closest('#ui,#pad')) return; Sound.wake(); sfx('tap');
  if (b.id === 'mk') enter('', true); else if (b.id === 'solo') enter('', true, true); else if (b.id === 'quit') leave(); else if (b.id === 'snd') { Sound.on = !Sound.on; b.textContent = Sound.on ? '音あり' : '音なし'; store.set('snd', Sound.on); }
  else if (d.l !== undefined) { App.l = +d.l; store.set('l', App.l); faces(); } else if (d.cat !== undefined) { App.cat = +d.cat; gallery(); }
  else if (d.room) enter(d.room, false); else if (b.id === 'copy') { const u = Net.kind === 'peer' ? location.origin + location.pathname + '?room=' + App.code : App.code; navigator.clipboard?.writeText(u).then(() => msg2('コピーしました')).catch(() => msg2(u)); setTimeout(() => msg2(''), 5000); }
  else if (d.g !== undefined) { if (!App.net) enter('', true, true).then(() => { if (App.net && App.S) { App.S.set.bots = Math.max(4, GAMES[d.g].min); startSet(+d.g); show(); } }); else if (App.host && S.ph === 'lobby') { if (GAMES[d.g].min > S.pl.length) msg2(`「${GAMES[d.g].n}」は${GAMES[d.g].min}人からです。CPUを増やすと遊べます`); else startSet(+d.g); } }
  else if (d.set && App.host) { const s = S.set; if (d.set === 'cats') { const v = +d.v; s.cats = s.cats.includes(v) ? s.cats.filter(x => x !== v) : [...s.cats, v]; if (!s.cats.length) s.cats = [v]; } else s[d.set] = d.set === 'mode' ? d.v : +d.v; }
  else if (b.id === 'start' && App.host) startSet(); else if (b.id === 'again' && App.host) toLobby(); else if (d.vote !== undefined && S) App.v = { k: S.seq, x: +d.vote };
  if (App.net) show();
});
$('#join').addEventListener('submit', e => { e.preventDefault(); const v = $('#jc').value.replace(/[０-９]/g, h => String.fromCharCode(h.charCodeAt(0) - 65248)).replace(/\D/g, ''); if (v.length !== 4) return msg('部屋番号は4けたの数字です'); enter(v, false); });
function faces() { $('#faces').innerHTML = ANIMALS.map((a, i) => `<button type="button" data-l="${i}" aria-label="${a.n}" aria-pressed="${App.l === i}">${face(i, 44)}</button>`).join(''); paintFaces($('#faces')); }

// ---- まわし続ける ----
let last = now(), sent = 0, slow = 0, errs = 0;
function pull() {
  if (App.host) { // もっと新しい部屋主がいたら譲る
    for (const [, s] of App.net.peers()) if (s?.H && s.ep > App.ep) { App.host = false; App.c = null; break; } if (App.host) return;
  }
  let best = null; for (const [id, s] of App.net.peers()) if (s?.H && s.S && (!best || s.ep > best[1].ep)) best = [id, s];
  if (best) { const [id, s] = best, t = now(); App.lastHost = t; App.ep = s.ep; if (App.hostId !== id) { App.hostId = id; App.off = null; } if (App.ht !== s.t) { App.ht = s.t; const o = s.t - t; App.off = App.off === null || o > App.off ? o : App.off + (o - App.off) * .004; } App.S = s.S; return; }
  if (App.net.dead) return leave('部屋主との接続が切れました'); if (!App.S || now() - App.lastHost < 4000) return;
  if (App.net.star) return leave('部屋主との接続が切れました');
  const P = App.net.peers(), l = App.S.pl.filter(p => !p.b && p.id !== App.hostId && (p.id === App.net.id || P.has(p.id))).sort((a, b) => a.s - b.s);
  if (l[0]?.id === App.net.id) { const S = App.S = clone(App.S); App.host = true; App.ep++; for (const p of S.pl) App.seen[p.id] = now(); const o = S.pl.find(p => p.id === App.hostId); if (o) App.seen[o.id] = -1e9; App.c = null; if (S.ph !== 'lobby') { hostSync(); if (S.ph === 'result' || S.ph === 'final') phase(S.ph, 10); else if (S.one) toLobby(); else nextGame(); } } else if (now() - App.lastHost > 12000) leave('部屋主との接続が切れました');
}
function push() {
  const o = { n: App.n, l: App.l, v: App.v }, c = App.c; if (c && App.S?.ph === 'play' && c.key === App.S.g.k) { o.ak = c.key; if (c.me) o.a = clean(c.me); }
  if (App.host) { o.H = 1; o.ep = App.ep; o.t = now(); o.S = App.S; if (o.ak) { o.B = {}; for (const s in c.bots) o.B[s] = clean(c.bots[s]); } } App.net.send(o); App.bytes = o;
}
function step(drawIt) {
  const t = now(), dt = Math.min(1, (t - last) / 1000); last = t;
  try {
    if (App.net) { pull(); if (App.net && App.S) { if (App.host) { hostSync(); hostPhase(); } if (App.S.ph === 'play') play(dt); if (drawIt) draw(); } if (App.net && t - sent > (App.S?.ph === 'play' ? 48 : 150)) { sent = t; push(); } }
    if (t - slow > 120) { slow = t; if (App.net && App.S) show(); if (Net.room) rooms(); } if (App.net && App.S?.ph === 'final' && drawIt) podium(App.S.pl.slice().sort((a, b) => b.sc - a.sc)); if (!App.net && drawIt) hero();
  } catch (e) { if (errs++ < 20) console.error(e); }
}
// Claude上では、開いている部屋を一覧に出す
function rooms() {
  if (App.host && !App.solo) { const r = JSON.stringify({ c: App.code, n: App.n, k: humans().length }); if (App.rm !== r) { App.rm = r; Net.room.presence({ rm: JSON.parse(r) }).catch(() => { }); } } else if (App.rm) { App.rm = ''; Net.room.presence({ rm: null }).catch(() => { }); }
  if (App.net) return; const l = Net.room.peers().filter(p => !p.sameTab && p.presence.rm && /^\d{4}$/.test(p.presence.rm.c)).slice(0, 6); setHTML('#rooms', l.map(p => `<button type="button" data-room="${esc(p.presence.rm.c)}">${esc(txtn(p.presence.rm.n))}の部屋　${esc(p.presence.rm.k | 0)}人</button>`).join(''));
}
(function loop() { requestAnimationFrame(loop); if (!document.hidden) step(true); })();
// 部屋主のタブが裏に回っても止まらないようにする
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }))); w.onmessage = () => { if (document.hidden) step(false); }; } catch { setInterval(() => { if (document.hidden) step(false); }, 250); }

Sound.on = store.get('snd', true); $('#snd').textContent = Sound.on ? '音あり' : '音なし'; $('#name').value = App.n; faces(); show();
const rq = new URLSearchParams(location.search).get('room'); if (/^\d{4}$/.test(rq || '')) $('#jc').value = rq;
const NT = { checking: 'オンライン接続を確認しています…', room: 'このページに招待した人と、部屋番号で一緒に遊べます。', peer: '招待リンクか番号を送ると、一緒に遊べます。', local: 'テスト接続', none: 'この開き方ではオンライン対戦を使えません。ひとりで練習はできます。' };
$('#nst').textContent = NT.checking; for (const b of ['#mk', '#jb']) $(b).disabled = true; Net.init().then(k => { $('#nst').textContent = NT[k]; for (const b of ['#mk', '#jb']) $(b).disabled = k === 'none'; });
