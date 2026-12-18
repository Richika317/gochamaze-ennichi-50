'use strict';
// 通信。どの方式も「自分の状態を1つ公開し、全員の状態を読む」だけの同じ形。
// peers() は Map(相手のid → 状態)。自分は含めない。
const ID = () => Math.random().toString(36).slice(2, 10);

const Net = {
  kind: 'none', room: null,
  ready: null,
  // 使える方式を調べる
  init() {
    const q = new URLSearchParams(location.search).get('net');
    this.ready = (async () => {
      if (q === 'local') return this.kind = 'local';
      if (window.claude?.use) {
        this.room = await window.claude.use('room').catch(() => null);
        return this.kind = this.room ? 'room' : 'none';
      }
      if (typeof RTCPeerConnection === 'undefined') return this.kind = 'none';
      return this.kind = 'peer';
    })();
    return this.ready;
  },
  async open(code, host) {
    await this.ready;
    if (this.kind === 'local') return localNet(code);
    if (this.kind === 'room') return roomNet(this.room, code);
    if (this.kind === 'peer') return peerNet(code, host);
    throw new Error('この表示ではオンライン対戦を使えません');
  }
};

function soloNet() { return { id: 'me', send() { }, peers: () => new Map(), close() { } }; }

function localNet(code) {
  const id = ID(), ch = new BroadcastChannel('gochamaze-' + code), m = new Map(), seen = new Map();
  ch.onmessage = e => { const { id: i, s, bye } = e.data; if (bye) { m.delete(i); return; } m.set(i, s); seen.set(i, performance.now()); };
  return {
    id, send: s => ch.postMessage({ id, s: JSON.parse(JSON.stringify(s)) }),
    peers() { const n = performance.now(); for (const k of [...m.keys()]) if (n - seen.get(k) > 4000) m.delete(k); return m; },
    close() { ch.postMessage({ id, bye: 1 }); ch.close(); }
  };
}

async function roomNet(room, code) {
  const r = await room.join('g-' + code);
  const me = () => r.peers().find(p => p.sameTab)?.peer;
  const t = performance.now(); while (!me() && performance.now() - t < 6000) await new Promise(f => setTimeout(f, 80));
  const id = me(); if (!id) { r.leave(); throw new Error('部屋につながりませんでした。もう一度試してください'); }
  let gone = false; r.onPeers(() => { }, () => { gone = true; });
  return {
    id, send: s => { r.presence({ s: JSON.parse(JSON.stringify(s)) }).catch(() => { }); },
    peers() { const m = new Map(); for (const p of r.peers()) if (!p.sameTab && p.kind === 'viewer' && p.presence.s) m.set(p.peer, p.presence.s); return m; },
    get dead() { return gone; },
    close() { r.leave().catch(() => { }); }
  };
}

// 自分のサイトに置いたとき用。部屋主に全員がつながる星形のP2P。
const PEER_SRC = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
function loadPeer() { return window.Peer ? Promise.resolve() : new Promise((ok, ng) => { const s = document.createElement('script'); s.src = window.PEER_SRC_OVERRIDE || PEER_SRC; s.onload = ok; s.onerror = () => ng(new Error('通信用の部品を読み込めませんでした')); document.head.append(s); }); }
async function peerNet(code, host) {
  await loadPeer();
  const pid = 'gochamaze50-' + code, opt = window.PEER_OPTIONS || {}, m = new Map(), conns = new Map();
  const id = host ? 'host' : ID();
  let dead = false;
  const fail = e => new Error(e?.type === 'unavailable-id' ? 'TAKEN' : e?.type === 'peer-unavailable' ? '部屋が見つかりません。番号を確かめてください' : '接続できませんでした。通信環境を変えて試してください');
  const peer = host ? new Peer(pid, opt) : new Peer(opt);
  await new Promise((ok, ng) => { peer.on('open', ok); peer.on('error', e => ng(fail(e))); setTimeout(() => ng(fail()), 12000); });
  peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
  let conn = null, rx = performance.now(); const heard = new Map(); addEventListener('pagehide', () => peer.destroy());
  if (host) {
    peer.on('connection', k => {
      k.on('data', d => { if (!d || typeof d.i !== 'string' || d.i === 'host') return; if (!conns.has(k)) { if (conns.size >= 12) { k.close(); return; } conns.set(k, d.i); } m.set(conns.get(k), d.s); heard.set(k, performance.now()); });
      const bye = () => { m.delete(conns.get(k)); conns.delete(k); }; k.on('close', bye); k.on('error', bye);
      k.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed' || s === 'disconnected') setTimeout(() => { if (['failed', 'closed', 'disconnected'].includes(k.peerConnection?.iceConnectionState ?? 'closed')) bye(); }, 4000); });
    });
  } else {
    conn = peer.connect(pid, { serialization: 'json', reliable: true });
    await new Promise((ok, ng) => { conn.on('open', ok); peer.on('error', e => ng(fail(e))); setTimeout(() => ng(fail()), 12000); });
    conn.on('data', d => { rx = performance.now(); for (const k of m.keys()) if (!(k in d)) m.delete(k); for (const k in d) if (k !== id) m.set(k, d[k]); });
    conn.on('close', () => { dead = true; m.clear(); });
  }
  return {
    id, send(s) {
      const t = performance.now();
      if (host) { for (const [k, i] of conns) if (t - (heard.get(k) || t) > 8000) { m.delete(i); conns.delete(k); k.close(); } const all = { host: s }; for (const [k, v] of m) all[k] = v; for (const k of conns.keys()) if (k.open && (k.dataChannel?.bufferedAmount || 0) < 60000) k.send(all); }
      else if (t - rx > 8000) { dead = true; m.clear(); } else if (conn.open) conn.send({ i: id, s });
    },
    peers: () => m, get dead() { return dead; }, star: true,
    close() { peer.destroy(); }
  };
}
