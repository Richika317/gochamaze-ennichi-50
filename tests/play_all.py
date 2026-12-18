"""2人を実際につなぎ、残り6席をCPUにして各ゲームを自動で最後まで遊ぶ。
使い方: python3 tests/play_all.py [番号,番号… または all] [早送り倍率=4]
画面は tests/out/ に保存。エラーか時間切れ、通信量超過があれば終了コード1。"""
import sys,time
from common import serve,OUT
from playwright.sync_api import sync_playwright
arg=sys.argv[1] if len(sys.argv)>1 else 'all'
ids=list(range(1,51)) if arg=='all' else [int(x) for x in arg.split(',')]
URL=serve(); bad=[]; SP=float(sys.argv[2]) if len(sys.argv)>2 else 4
BOTJS='''()=>{setInterval(()=>{try{ if(!playing())return; const c=App.c,g=c.gm;
 if(g.ctl==='stick'){ if(Math.random()<.06){const a=Math.random()*6.28;Input.sid=99;Input.mv=1;Input.dx=Math.cos(a);Input.dy=Math.sin(a);Input.px=Math.random()*1000;} if(Math.random()<.05)Input.b=1;}
 else if(g.ctl==='tap'){ if(Math.random()<.12){Input.b=1;Input.hold=Math.random()<.6?1:0;} if(Math.random()<.01)Input.b2=1;}
 else if(g.ctl==='dpad'){ if(Math.random()<.1)g.dir(c,Math.floor(Math.random()*4)); }
 else if(g.ctl==='spot'){ if(Math.random()<.12)g.tap(c,Math.random()*1000,200+Math.random()*650); }
 else if(g.ctl==='draw'&&Math.random()<.5){ const x=200+Math.random()*600,y=220+Math.random()*580; g.ptr(c,'down',x,y);g.ptr(c,'move',x+60,y+30);g.ptr(c,'up',0,0);}
 if(Math.random()<.06){const i=document.querySelector('#ui form input'); if(i){i.value='テスト<b>';i.form.requestSubmit();} const b=[...document.querySelectorAll('#ui button')].filter(b=>!b.disabled&&b.dataset.a!=='skip'); if(b.length)b[Math.floor(Math.random()*b.length)].click();}
}catch(e){console.error('drv',e)}},30)}'''
with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':640,'height':760})
    cx.add_init_script(f"(()=>{{const o=performance.now.bind(performance),s=o();performance.now=()=>s+(o()-s)*{SP};}})()")
    cx.route('**/fonts.g*/**',lambda r:r.abort())
    errs=[]; pages=[]
    for i in range(2):
        pg=cx.new_page(); pg.on('console',lambda m,i=i:errs.append((i,m.text[:300])) if m.type=='error' and 'ERR_FAILED' not in m.text else None); pg.on('pageerror',lambda e,i=i:errs.append((i,str(e.stack)[:400]))); pg.goto(URL+'?net=local'); pages.append(pg)
    h,c=pages
    h.fill('#name','ホスト'); h.click('#mk'); h.wait_for_selector('body[data-s=lobby]'); code=h.evaluate('App.code')
    c.fill('#name','<i>友'); c.fill('#jc',code); c.click('#jb'); c.wait_for_selector('body[data-s=lobby]')
    h.evaluate('App.S.set.bots=7'); h.wait_for_function('App.S.pl.length===8'); 
    for q in pages:q.evaluate(BOTJS)
    for n in ids:
        errs.clear(); t=time.time(); h.evaluate(f'startSet({n-1})')
        for q in pages: q.wait_for_selector('body[data-s=intro]',timeout=8000); q.evaluate("document.querySelector('[data-vote]')?.click()")
        st='ok';mx=0;shot=0
        while True:
            s=h.evaluate('({ph:App.S.ph,t:App.c?.t||0,b:App.bytes?new TextEncoder().encode(JSON.stringify({s:App.bytes})).length:0})'); mx=max(mx,s['b'])
            if not shot and s['ph']=='play' and s['t']>5: shot=1; c.screenshot(path=str(OUT/f'{n:02d}.jpg'),type='jpeg',quality=60)
            if s['ph']=='result': break
            if time.time()-t>90: st='TIMEOUT';break
            time.sleep(.08)
        if st=='ok':
            r=h.evaluate('JSON.stringify(App.S.res.map(r=>[r.s,GAMES[App.S.g.i].fmt(r.v)]))'); same=c.wait_for_function('App.S.res').evaluate('()=>0') is not None
            cb=c.evaluate('new TextEncoder().encode(JSON.stringify({s:App.bytes})).length')
        else: r='';cb=0
        print(n,h.evaluate(f'GAMES[{n-1}].n'),st,f'{(time.time()-t)*SP:.0f}s','host',mx,'cli',cb,r,flush=True)
        for e in dict.fromkeys(errs): print('   ERR',e,flush=True)
        if errs or st!='ok' or max(mx,cb)>4096: bad.append(n)
        h.evaluate('toLobby()'); c.wait_for_selector('body[data-s=lobby]')
    b.close()
print('不合格:',bad or 'なし'); sys.exit(1 if bad else 0)
