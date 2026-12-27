"""Ride the bay circuit through the actual start screen and inspect both levels of the flyover."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--three',type=Path,required=True);p.add_argument('--browser',default='/usr/bin/chromium');p.add_argument('--out',type=Path,default=Path('/tmp/tokyo-bay-qa'))
args=p.parse_args();args.out.mkdir(parents=True,exist_ok=True);root=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright()as playwright:
  browser=playwright.chromium.launch(executable_path=args.browser,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
  page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text)if m.type=='error'and'WebGLProgram'in m.text else None)
  page.route('**/three.min.js*',lambda r:r.fulfill(path=str(args.three),content_type='application/javascript'));page.route('https://fonts.googleapis.com/**',lambda r:r.abort())
  page.add_init_script("localStorage.setItem('windlover.journey-music.v1.enabled','false');let journeySeed=41;window.__journeySeed=v=>journeySeed=v;Math.random=()=>{journeySeed=(Math.imul(journeySeed,1664525)+1013904223)>>>0;return journeySeed/4294967296}")
  def probe(r):
   source=(root/'prototype/index.html').read_text().replace('function frame(now) {','function frame(now) {if(window.__journeyFreeze){requestAnimationFrame(frame);return;}').replace('window.__wl = {','window.__journeyQA={renderer,camera,sfx,pan,updateHud,bowTargets,saddleScreen,drawBowSight,updateArchery,updateDrones,updateWind,updateVisuals,updatePalette,updateEncounters,updateThreat,set paused(v){paused=v}};window.__wl = {')
   r.fulfill(body=source,content_type='text/html')
  page.route('**/prototype/',probe);page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120000);page.wait_for_function('window.__wl',timeout=120000)
  page.screenshot(path=args.out/'start.png')
  page.locator('#bayTrip').click(timeout=120000)
  print('start',errors,flush=True)
  page.evaluate('''()=>{
    window.__journeyFreeze=true;
    const w=__wl,q=__journeyQA;
    q.paused=false;if(q.sfx.on)q.sfx.toggle();
    window.emit=(type,id,x,y)=>q.renderer.domElement.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y,button:0}));
    let tick=0;
    window.advance=n=>{
      for(let i=0;i<n;i++){
        tick++;q.updateWind();const prev=w.P.pos.clone();
        for(let j=0;j<6;j++)w.stepPhysics(1/120);
        q.updateEncounters(.05);q.updateThreat(.05);q.updateDrones(.05,prev);
        q.updateArchery(.05);q.updateVisuals(.05);if(tick%4===0)w.loadStep();
      }
    };
    window.snap=()=>{
      for(let j=0;j<3;j++)q.updateHud();q.updatePalette(0,true);q.drawBowSight(.05);q.renderer.render(w.scene,q.camera);
      document.querySelector('#hint').hidden=true;document.querySelector('#toast').hidden=true;
    };
    window.frameAt=s=>{
      const p=w.tours.at(w.tokyo.path,s);
      w.placeAt(p.x,p.z,Math.atan2(p.tx,p.tz),36);
      for(let j=0;j<65;j++)q.updateVisuals(.05);
      snap();
    };
  }''')
  print(page.evaluate('''()=>[__wl.realm,__wl.tokyo.path?.length,__wl.colliders.length]'''),flush=True)
  report=page.evaluate('''()=>{
    const w=__wl,q=__journeyQA,b=w.tokyo,p=w.P;
    const salvos=new Set();
    let maxD=0,maxStep=0,gaps=0,targets=0,last=0,first=null,min=100,cycle=0,fireTicks=0;
    const blocks=[];
    for(const g of b.path.segments)for(const o of [-15,0,15]){
      const x=g.a.x-o*g.tz,z=g.a.z+o*g.tx;
      for(const c of w.colliders){
        if(c.bottom>g.a.y+5||c.top<g.a.y)continue;
        const dx=x-c.x,dz=z-c.z;
        if(Math.abs(dx*c.c-dz*c.s)<c.hw+.4&&Math.abs(dx*c.s+dz*c.c)<c.hd+.4)blocks.push([g.s,o,c.x,c.z]);
      }
    }
    w.travelTokyo();
    let total=0,miss=0;
    for(let i=0;i<12000;i++){
      advance(1);const r=w.rideRoute(p.pos.x,p.pos.z,p.pos.y);
      if(!r.path||p.dead||!Number.isFinite(r.s))return {dead:p.dead,at:last,pos:p.pos,first};
      const delta=(r.s-last+1.5*b.path.length)%b.path.length-.5*b.path.length;
      maxStep=Math.max(maxStep,Math.abs(delta));maxD=Math.max(maxD,r.d);
      if(Math.abs(p.pos.y-r.y)>3||p.onWater)gaps++;
      if(b.quiet(r.s)&&w.combat.encounter.fire)miss++;
      if(!first&&r.d>12)first=[r.s,p.pos.y,r.d,p.yaw];
      min=Math.min(min,p.vel.length());cycle=Math.max(cycle,w.combat.encounter.cycle);fireTicks+=+w.combat.encounter.fire;
      for(const f of w.forms)if(f.salvos>0)salvos.add(f);
      if(i%6===0&&q.bowTargets().some(t=>t.visible&&!t.hidden&&!t.reserved&&t.distance<345))targets++;
      last=r.s;total+=delta;
      if(total>b.path.length)return {time:i*.05,maxD,maxStep,min,gaps,fireTicks,miss,cycle,hull:p.hull,first,targets,salvos:salvos.size,blocks:blocks.slice(0,12),count:blocks.length};
    }
    return {stall:last,first,maxD,min,gaps,total};
  }''')
  print(json.dumps(report),flush=True)
  assert report.get('time',999)<450 and report['maxD']<3 and report['maxStep']<4,report
  assert report['count']==report['gaps']==report['miss']==0 and report['cycle']>1 and report['fireTicks']>0,report
  assert report['salvos']>0 and report['targets']>0,report
  attack=page.evaluate('''()=>{
    const w=__wl,q=__journeyQA;
    w.travelTokyo();let aimed=0,first=w.archery.hits;
    for(let i=0;i<950&&w.archery.hits-first<3;i++){
      advance(1);
      const t=q.bowTargets().find(t=>t.distance<313&&t.visible&&!t.hidden&&!t.reserved&&t.y<q.saddleScreen().y-12);
      if(!t)continue;
      aimed++;
      emit('pointerdown',72,t.x,t.y);
      for(let k=1;k<=9;k++){advance(1);emit('pointermove',72,t.x,t.y+17*k);q.drawBowSight(.05);}
      emit('pointerup',72,t.x,t.y+153);advance(16);
    }
    return {aimed,hits:w.archery.hits-first,dead:w.P.dead};
  }''')
  print(attack,flush=True)
  assert attack['hits']>0 and not attack['dead'],attack
  page.locator('#btnMenu').click()
  page.locator('#menuSheet [data-ride=tour]').click()
  page.locator('[data-bay-stop=bridge]').click()
  assert page.evaluate("__wl.realm==='monsoon'&&__wl.P.grounded&&__wl.musicRegion()==='monsoon-bay'&&__wl.forms.length===0")
  print('menu',flush=True)
  for key in ['toyosu','ariake','odaiba','bridge','coil','harumi']:
   result=page.evaluate('''key=>{
     const w=__wl,q=__journeyQA,b=w.tokyo,p=w.P;
     w.travelTokyo(key);
     const start=b.starts[key];
     let maxD=0,maxY=0,low=0,last=q.camera.position.y,peak=0,gaps=0,step=0,drift=0;
     const x=84,y=innerHeight-41;
     emit('pointerdown',12,x,y);emit('pointerdown',91,170,120);
     for(let i=0;i<(key==="coil"?630:520);i++){
       emit('pointermove',12,x+([0,52,52,0,-52,-52,0,31][Math.floor(i/24)%8]),y-54);
       emit('pointermove',91,170+Math.sin(i*.06)*132,125);
       advance(1);
       const r=w.rideRoute(p.pos.x,p.pos.z,p.pos.y);
       maxD=Math.max(maxD,r.d);maxY=Math.max(maxY,q.camera.position.y-p.pos.y);
       peak=Math.max(peak,Math.abs(q.pan.yaw));drift=Math.max(drift,Math.abs(p.pos.y-r.y));
       if(!p.grounded)low++;
       if(i>20)step=Math.max(step,Math.abs(q.camera.position.y-last));
       if(!r.path||p.onWater||w.combat.encounter.fire||w.combat.bullets>0||p.dead)gaps++;
       last=q.camera.position.y;
     }
     emit('pointerup',12,x,y);emit('pointerup',91,170,120);
     const end=w.rideRoute(p.pos.x,p.pos.z,p.pos.y);
     return {key,maxD,maxY,step,low,peak,drift,gaps,progress:(end.s-start+b.path.length)%b.path.length};
   }''',key)
   print(json.dumps(result),flush=True)
   assert 7<result['maxD']<15 and result['peak']>.1 and result['maxY']<22 and result['gaps']==0,result
   assert 450<result['progress']<2200 and result['step']<.4 and result['drift']<8,result
  page.evaluate('()=>__wl.travelTokyo()')
  for i,s in enumerate([0,6900,7160,1,150,350,850,2360,3680,3940,4070,4200,5050,5510,6240,6720,7161,7780,8490,8930,8970,11350,12440]):
   if i==3:page.set_viewport_size({'width':1120,'height':660})
   page.evaluate('s=>frameAt(s)',s)
   page.screenshot(path=args.out/f'{s}.png')
   assert not errors,errors
  page.locator('#btnMenu').click()
  page.locator('#realmWarp2').click()
  assert page.evaluate('''()=>{
    let count=0;__wl.scene.traverse(m=>{if(m.userData.tokyo)count++});
    return __wl.realm==='central'&&count===0&&__wl.chunks.size>0;
  }''')
  page.locator('#btnMenu').click()
  page.locator('#bayTrip2').click()
  page.locator('#btnMenu').click()
  page.locator("#monsoonStops").evaluate("(e)=>e.open=true");page.locator("[data-monsoon-zone=edo]").click()
  assert page.evaluate("__wl.realm==='monsoon'&&__wl.monsoon.zones.length===14")
  page.locator('#btnMenu').click()
  page.locator("[data-bay-stop=toyosu]").click()
  assert page.evaluate("__wl.realm==='monsoon'&&__wl.tours.paths.filter(p=>p.id==='tokyo-bay').length===1")
  assert not errors,errors
  print('return, atlas and re-entry passed',flush=True)
  browser.close()
finally:server.shutdown()
