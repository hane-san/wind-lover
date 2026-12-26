"""Exercise mounted sightseeing and three-shot wardens using the actual canvas and route menu."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--three',type=Path,required=True);p.add_argument('--browser',default='/usr/bin/chromium');p.add_argument('--out',type=Path,default=Path('/tmp/road-trip-qa'))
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
   source=(root/'prototype/index.html').read_text().replace('function frame(now) {','function frame(now) {if(window.__journeyFreeze){requestAnimationFrame(frame);return;}').replace('window.__wl = {','window.__journeyQA={renderer,camera,sfx,pan,warden,get relics(){return relics},passages,updateHud,bowTargets,saddleScreen,drawBowSight,updateArchery,updateDrones,updateWind,updateVisuals,updatePalette,updateEncounters,updateThreat,set paused(v){paused=v}};window.__wl = {')
   r.fulfill(body=source,content_type='text/html')
  page.route('**/prototype/',probe);page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120000);page.wait_for_function('window.__wl',timeout=120000)
  page.screenshot(path=args.out/'start.png')
  assert page.locator('#start [data-ride=journey]').get_attribute('aria-pressed')=='true'
  page.locator('#start [data-ride="hunt"]').click()
  page.locator('#featuredTrips [data-journey-route="desert"]').click(timeout=120000)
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
      document.querySelector('#hint').hidden=true;document.querySelector('#toast').classList.remove('on');
    };
    window.options=()=>q.bowTargets().filter(t=>t.f.giant&&t.distance<345&&!t.hidden&&t.visible&&!t.reserved&&t.y<q.saddleScreen().y);
  }''')
  report={'hunts':[],'visits':[]}
  for route in ['desert','mountain','lake','silk','astana','charyn']:
   row=page.evaluate('''route=>{
     const w=__wl,q=__journeyQA;
     w.travelFeatured(route);q.paused=false;
     const stats={route,sites:q.relics.length};
     for(let i=0;i<720;i++){
       advance(1);const f=w.forms.find(f=>f.giant);
       if(!f)continue;
       stats.name=f.giant;stats.salvos=f.salvos;
       if(options().length===2&&options()[0].distance<302){
         stats.at=i/20;stats.hull=w.P.hull;stats.y=f.pos.y-w.P.pos.y;
         stats.targets=options().map(t=>[t.x,t.y,t.d.wing]);
         snap();break;
       }
     }
     return stats;
   }''',route)
   page.screenshot(path=args.out/(route+'.png'))
   row.update(page.evaluate('''()=>{
     const w=__wl,q=__journeyQA,stages=[],start=w.archery.hits;
     for(let shot=0;shot<3;shot++){
       for(let i=0;i<65&&!options().length;i++)advance(1);
       const t=options()[0];if(!t)break;
       stages.push(t.d.wing||0);
       emit('pointerdown',72,t.x,t.y);
       for(let k=1;k<=9;k++){advance(1);emit('pointermove',72,t.x,t.y+k*17);q.drawBowSight(.05);}
       emit('pointerup',72,t.x,t.y+153);advance(16);
     }
     return {stages,hits:w.archery.hits-start,remaining:q.warden.group.visible,dead:w.P.dead};
   }'''))
   print(row,flush=True);report['hunts'].append(row)
  report['cancellation']=page.evaluate('''()=>{
    const w=__wl,q=__journeyQA;
    w.travelFeatured('lake');q.paused=false;advance(290);
    if(!q.warden.group.visible)throw Error('Missing live warden');
    document.querySelector('#menuSheet [data-ride=tour]').click();
    if(w.forms.length||q.warden.group.visible||w.combat.bullets)throw Error('Uncleared assault');
    return true;
  }''')
  page.locator('#btnMenu').click()
  assert page.evaluate("WindRelics.sites.filter(s=>!s.path.endsWith('-roam')).every(a=>__journeyQA.passages.has('warden:'+a.path))")
  page.locator('#menuSheet [data-ride="tour"]').click()
  page.locator('#journeyLog summary').click()
  page.screenshot(path=args.out/'log.png')
  count=page.locator('#passages .site').count()
  for i in range(count):
   page.locator('#passages .site').nth(i).click()
   result=page.evaluate('''()=>{
    const w=__wl,q=__journeyQA;
    const near=()=>q.relics.reduce((a,b)=>dist(a)<dist(b)?a:b);
    const dist=a=>Math.hypot(a.x-w.P.pos.x,a.z-w.P.pos.z);
    const site=near(),start=dist(site);
    let min=start,threat=false;
    for(let i=0;i<650;i++){
      advance(1);min=Math.min(min,dist(site));
      if(w.forms.some(f=>!f.peace)||w.combat.bullets)threat=true;
      if(dist(site)<237)break;
    }
    const speed=w.P.vel.length(),seen=q.passages.has('site:'+site.kind);
    emit('pointerdown',72,190,200);emit('pointermove',72,190-Math.sign(site.off)*105,200);
    advance(12);snap();
    const sight=document.getElementById('bowSight');
    if(!sight.hidden||sight.getContext('2d').getImageData(0,0,innerWidth,innerHeight).data.some(n=>n!==0))throw Error('Lingering sight');
    return {id:site.path,kind:site.kind,start,min,speed,seen,threat,pan:q.pan.yaw};
   }''')
   page.screenshot(path=args.out/('tour-'+result['kind']+'.png'))
   result.update(page.evaluate('''()=>{
     const w=__wl,q=__journeyQA;emit('pointercancel',72,192,200);advance(32);
     const reset=Math.abs(q.pan.yaw)<.01;
     emit('pointerdown',71,90,800);emit('pointermove',71,90,740);advance(60);
     const sprint=w.P.vel.length();emit('pointermove',71,90,856);advance(70);
     const stopped=w.P.vel.length();emit('pointerup',71,90,856);
     return {reset,sprint,stopped};
   }'''))
   print(result,flush=True);report['visits'].append(result)
   page.locator('#btnMenu').click()
  report['arches']=page.evaluate('''()=>{
    const w=__wl,q=__journeyQA;
    return q.relics.filter(a=>['court','inn'].includes(a.kind)).map(a=>{
      const x=a.x-20*Math.sin(a.yaw),z=a.z-20*Math.cos(a.yaw);
      w.P.pos.set(x,w.heightAt(x,z)+1,z);w.rebuildAll();w.placeAt(x,z,a.yaw,17);
      w.P.invuln=0;w.P.hull=3;q.paused=false;advance(54);
      const dx=w.P.pos.x-x,dz=w.P.pos.z-z;
      return {kind:a.kind,progress:dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw),off:dx*Math.cos(a.yaw)-dz*Math.sin(a.yaw),hull:w.P.hull};
    });
  }''')
  print(report['arches'],flush=True)
  page.reload(timeout=120000)
  page.wait_for_function('window.__wl',timeout=120000)
  assert page.locator('#start [data-ride=tour]').get_attribute('aria-pressed')=='true'
  assert page.evaluate("WindRelics.sites.every(site=>__journeyQA.passages.has('site:'+site.kind))")
  report['errors']=errors
  (args.out/'result.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  browser.close()
  assert not errors,errors
  assert len(report['arches'])==2 and all(row['progress']>42 and row['hull']==3 for row in report['arches'])
  assert all(r['sites']==10 and r['hits']==3 and set(r['stages'][:2])=={-1,1} and r['stages'][2]==0 and not r['remaining'] and not r['dead'] for r in report['hunts'])
  assert len({r['kind'] for r in report['visits']})==10
  assert all(r['seen'] and r['min']<275 and r['reset'] and abs(r['pan'])>.4 and not r['threat'] and r['sprint']>r['speed']+5 and r['stopped']<1 for r in report['visits'])
finally:server.shutdown();server.server_close()
