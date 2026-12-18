"""部屋の流れを通しで確かめる：投票、途中参加、部屋主の離脱、最終結果。
使い方: python3 tests/flow.py room   （Claude上のroomを模擬）
        python3 tests/flow.py peer   （PeerJS。先に cd tests && npm install）"""
import re,subprocess,sys,time
from common import serve,HERE,OUT
URL=serve()
from playwright.sync_api import sync_playwright
MOCK='''(()=>{ // Claudeのroomと同じ約束で動く模擬
 const me=Math.random().toString(36).slice(2,10)+'peer';
 const mk=n=>{const ch=new BroadcastChannel('room-'+n),m=new Map();let mine={},gone=false;const put=()=>!gone&&ch.postMessage({id:me,p:mine});setInterval(put,200);const seen={};
  ch.onmessage=e=>{const d=e.data;if(d.bye){m.delete(d.id);return}seen[d.id]=Date.now();m.set(d.id,{peer:d.id,by:null,isMe:false,sameTab:false,kind:'viewer',guest:false,presence:d.p})};
  return{emit(){},on:()=>()=>{},presence(x){const t={...mine,...x};for(const k in t)if(t[k]===null)delete t[k];const l=new TextEncoder().encode(JSON.stringify(t)).length;window.mx=Math.max(window.mx||0,l);if(l>4096)return Promise.reject({code:'invalid_argument'});mine=JSON.parse(JSON.stringify(t));put();return Promise.resolve()},
  peers(){for(const k of m.keys())if(Date.now()-seen[k]>3000)m.delete(k);return[{peer:me,sameTab:true,isMe:true,kind:'viewer',presence:mine},...m.values()]},onPeers:()=>()=>{},connected:()=>true,async leave(){gone=true;ch.postMessage({id:me,bye:1});ch.close()}}};
 const lobby=mk('lobby');window.claude={use:async n=>n==='room'?{...lobby,join:async n=>{await 0;return mk(n)}}:null};})()'''
BOT=(HERE/'play_all.py').read_text().split("BOTJS='''")[1].split("'''")[0]
def run(mode,p):
    SP=4 if mode!='peer' else 1
    b=p.chromium.launch(args=['--disable-features=WebRtcHideLocalIpsWithMdns']); cx=b.new_context(viewport={'width':390,'height':780},has_touch=True)
    if SP>1: cx.add_init_script(f"(()=>{{const o=performance.now.bind(performance),s=o();performance.now=()=>s+(o()-s)*{SP};}})()")
    if mode=='room': cx.add_init_script(MOCK)
    if mode=='peer': cx.add_init_script("window.PEER_SRC_OVERRIDE='/peerjs.min.js';window.PEER_OPTIONS={host:'127.0.0.1',port:9100,path:'/',config:{iceServers:[]}}")
    cx.route('**/fonts.g*/**',lambda r:r.abort()); cx.route('**/peerjs.min.js',lambda r:r.fulfill(path=str(HERE/'node_modules/peerjs/dist/peerjs.min.js')))
    errs=[]
    def new(i):
        q=cx.new_page(); q.on('console',lambda m:errs.append((i,m.text[:200])) if m.type=='error' and 'ERR_FAILED' not in m.text and '404' not in m.text else None); q.on('pageerror',lambda e:errs.append((i,str(e.stack)[:300]))); q.goto(URL); q.wait_for_function("!document.querySelector('#mk').disabled",timeout=15000); return q
    h=new('A'); 
    if mode=='room': h.screenshot(path=str(OUT/'s-home.png'))
    h.fill('#name','あおい'); h.click('#mk'); h.wait_for_selector('body[data-s=lobby]',timeout=20000); code=h.evaluate('App.code'); 
    def join(q,n,c=code): q.fill('#name',n); q.fill('#jc',c); q.click('#jb'); q.wait_for_selector('body:not([data-s=home])',timeout=20000)
    a=new('B')
    if mode=='room': a.wait_for_selector('[data-room]',timeout=5000); print('部屋の一覧:',a.inner_text('#rooms'))
    join(a,'はると'); c=new('C'); join(c,'ゆい')
    x=new('D'); x.fill('#jc','0000'); x.click('#jb'); x.wait_for_function("document.querySelector('#msg').textContent",timeout=25000); print(mode,'無い番号:',x.inner_text('#msg'))
    h.evaluate("document.querySelector('[data-set=mode][data-v=vote]').click();document.querySelector('[data-set=n][data-v=\"3\"]').click()"); h.wait_for_function("App.S.pl.length===6"); time.sleep(.5); a.screenshot(path=str(OUT/f's-lobby-{mode}.png'))
    for q in(h,a,c): q.evaluate(BOT)
    h.click('#start'); a.wait_for_selector('body[data-s=vote]',timeout=6000); a.screenshot(path=str(OUT/'s-vote.png')); a.click('[data-vote="1"]')
    a.wait_for_selector('body[data-s=intro]',timeout=15000); a.screenshot(path=str(OUT/'s-intro.png')); 
    def skip(l):
        for q in l:
            try:q.evaluate("if(App.S&&App.S.ph!=='vote')document.querySelector('#panel [data-vote]')?.click()")
            except Exception:pass
    if mode!='peer':
        h.evaluate("App.S.g.i=2"); skip([h,a,c]); a.wait_for_function("App.S.ph==='play'&&App.c?.t>4"); join(x,'とちゅう'); time.sleep(.6); print('途中参加: 見学席',x.evaluate('App.c.seat'),'人数',h.evaluate('humans().length'))
        h.close(); t=time.time(); a.wait_for_function("App.host",timeout=15000); print('部屋主が抜けて交代:',a.evaluate("[App.host,App.S.ph,App.S.pl.map(p=>p.n+(p.b?'(CPU)':'')).join()].join(' / ')"))
        L=[a,c,x]
        t=time.time()
        while time.time()-t<170:
            skip(L); ph=c.evaluate('App.S?.ph+App.S?.gi')
            if ph.startswith('result'): c.screenshot(path=str(OUT/'s-result.png'))
            if ph.startswith('final'): break
            time.sleep(.2)
        time.sleep(.5); c.screenshot(path=str(OUT/'s-final.png')); print('最後:',ph,c.evaluate("App.S.pl.map(p=>p.n+p.sc).join(' ')"),'最大通信量',a.evaluate('window.mx'))
    else:
        h.evaluate("App.S.g.i=2"); skip([h,a,c]); c.wait_for_function("App.S.ph==='play'&&App.c?.t>3",timeout=20000); print('P2P 盤面一致:',h.evaluate("App.S.pl.length"),c.evaluate("App.S.g.d.sc"),'他人の位置が届く:',c.evaluate("App.c.rem[App.S.pl.find(p=>p.n==='はると').s]!==undefined"))
        a.close(); h.wait_for_function("App.S.pl.find(p=>p.n==='はると').b===1",timeout=20000); print('P2P 離脱者はCPUに交代'); h.close(); c.wait_for_selector('body[data-s=home]',timeout=30000); print('P2P 部屋主離脱:',c.inner_text('#msg'))
    print(mode,'エラー',list(dict.fromkeys(errs)) or 'なし'); b.close(); return errs
modes=sys.argv[1:] or ['room','peer']
broker=None
if 'peer' in modes:
    broker=subprocess.Popen(['node',str(HERE/'node_modules/peer/dist/bin/peerjs.js'),'--port','9100','--host','127.0.0.1'],stdout=subprocess.DEVNULL); time.sleep(3)
try:
    with sync_playwright() as p: bad=[m for m in modes if run(m,p)]
finally:
    if broker: broker.terminate()
sys.exit(1 if bad else 0)
