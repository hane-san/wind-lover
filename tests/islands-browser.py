"""Exercise the island crossing, its return and its level separation with mounted input."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--three',type=Path,required=True);p.add_argument('--browser',default='/usr/bin/chromium');p.add_argument('--out',type=Path,default=Path('/tmp/strait-qa'))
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
   source=(root/'prototype/index.html').read_text().replace('function frame(now) {','function frame(now) {if(window.__journeyFreeze){requestAnimationFrame(frame);return;}').replace('window.__wl = {','window.__journeyQA={renderer,camera,updateChunks,sfx,pan,updateHud,bowTargets,saddleScreen,drawBowSight,updateArchery,updateDrones,updateWind,updateVisuals,updatePalette,updateEncounters,updateThreat,set paused(v){paused=v}};window.__wl = {')
   r.fulfill(body=source,content_type='text/html')
  page.route('**/prototype/',probe);page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120000);page.wait_for_function('window.__wl',timeout=120000)
  page.screenshot(path=args.out/'start.png',timeout=120000)
  page.locator('#start [data-ride=tour]').click()
  page.locator('#start [data-crossing=crossing]').click(timeout=120000)
  assert page.evaluate("__wl.musicRegion()==='monsoon-crossing'")
  assert page.evaluate('__wl.realm==="monsoon"&&__wl.tours.nearest(__wl.P.pos.x,__wl.P.pos.z).path.id==="atlas-crossing"')
  print('start',errors,flush=True)
  page.evaluate('''()=>{
    window.__journeyFreeze=true;
    const w=__wl,q=__journeyQA;
    q.paused=false;if(q.sfx.on)q.sfx.toggle();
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
  }''')
  print(page.evaluate('''()=>[__wl.realm,__wl.tokyo.path?.length,__wl.colliders.length]'''),flush=True)
  page.evaluate('''()=>{
    const w=__wl,q=__journeyQA;
    document.querySelector('#hint').hidden=true;
    window.probe=(id,s,dir=1)=>{
      const p=w.tours.at(id,s);w.placeAt(p.x,p.z,Math.atan2(p.tx*dir,p.tz*dir),34);
      w.P.routeTrack=id;w.P.invuln=0;w.P.hull=3;w.P.dead=false;w.inp.jy=1;
    };
    window.ride=(seconds,steer)=>{
     let peak=0,mind=999,maxStep=0,wet=0,air=0,turn='',last='',wrong=0,log=[];
     const p=w.P;
     for(let i=0;i<seconds*20;i++){
      w.inp.jx=turn?0:steer;
      const before=p.pos.clone();advance(1);
      const r=w.rideRoute(p.pos.x,p.pos.z,p.pos.y);
      if(p.atlasTurn)turn=p.atlasTurn.edge.path.id;
      if(r.path?.id!==last||i%200===0){
       log.push([i*.05,r.path?.id,r.s|0,r.d|0,turn,p.pos.x|0,p.pos.z|0,p.pos.y|0]);
       last=r.path?.id;
      }
      if(!r.path||p.dead)break;
      peak=Math.max(peak,r.d);mind=Math.min(mind,p.vel.length());maxStep=Math.max(maxStep,p.pos.distanceTo(before));
      if(p.onWater)wet++;if(!p.grounded)air++;if(Math.abs(p.pos.y-r.y)>3)wrong++;
     }
     return {log,peak,mind,maxStep,wet,air,turn,wrong,hull:p.hull};
    };
  }''')
  for (id,s,dir,seconds,steer,destination) in [
     ('tokyo-bay',4405,1,135,-1,'monsoon'),
     ('atlas-crossing',4310,-1,135,0,'tokyo-bay'),
     ('monsoon',115,-1,16,-1,'atlas-crossing'),
     ('monsoon',44989,1,16,1,'atlas-crossing')]:
    page.evaluate('([id,s,dir])=>probe(id,s,dir)',[id,s,dir])
    row=page.evaluate('([s,steer])=>ride(s,steer)',[seconds,steer])
    print('Ride',id,s,dir,row,flush=True)
    assert row['log'][-1][1]==destination and row['hull']==3 and row['wet']==row['wrong']==0,row
    assert row['maxStep']<3.1 and row['mind']>23 and row['peak']<36 and row['air']<3,row
    assert page.evaluate("__wl.realm==='monsoon'")
  levels=page.evaluate('''()=>{
    const w=__wl,m=w.monsoon,a=m.atlas,roads=[];
    w.scene.traverse(o=>{if(o.userData.surface==='atlas-road'||o.userData.surface==='atlas-plaza')roads.push(o)});
    let overlap=0,checks=0;
    for(let s=3;s<a.bridge.length-85;s+=11){
      const p=w.tours.at(a.bridge,s),lower=w.tours.nearest(p.x,p.z,null,25,false,false,'monsoon');
      if(lower){
        if(p.y-lower.y<25||w.ground(p.x,p.z,lower.y+1).h>lower.y+.3)throw Error('Wrong lower deck');
        overlap++;
      }
      for(const o of [-13,0,13]){
        const x=p.x-p.tz*o,z=p.z+p.tx*o,y=p.y+.14;
        const ray=new THREE.Raycaster(new THREE.Vector3(x,y+3,z),new THREE.Vector3(0,-1,0),0,4);
        const hits=ray.intersectObjects(roads,false);
        if(!hits.length||Math.abs(hits[0].point.y-y)>.22||w.heightAt(x,z)>y)throw Error('Missing flyover '+JSON.stringify({s,o,y,hits:hits[0]?.point.y}));
        checks++;
      }
    }
    return {checks,overlap};
  }''')
  print('Bridge surface',levels,flush=True)
  assert levels['overlap']>=3
  for id,s,dir in [('tokyo-bay',4340,1),('atlas-crossing',100,1),('atlas-crossing',680,1),('atlas-crossing',1320,1),('atlas-crossing',2220,-1),('atlas-crossing',3450,1),('atlas-crossing',4230,1),('monsoon',1300,1),('monsoon',1860,1),('monsoon',7800,1)]:
    page.evaluate('''([id,s,dir])=>{probe(id,s,dir);__journeyQA.updateChunks(true);__journeyQA.updateEncounters(.05);for(let j=0;j<90;j++)__journeyQA.updateVisuals(.05);snap();}''',[id,s,dir])
    page.screenshot(path=args.out/(str(s)+'.png'))
  page.locator('#btnMenu').click()
  page.locator('#monsoonStops').evaluate('(e)=>e.open=true')
  page.locator('#atlasMap').screenshot(path=args.out/'map.png')
  # The last district passed on the ride must not replace the selected departure.
  for stop in ['crossing','inner','thai','return','toyosu']:
    if stop!='crossing':
      selector='#bayStops [data-crossing=return]' if stop=='return' else f'[data-atlas-warp="{stop}"]'
      page.locator(selector).click()
      page.locator('#btnMenu').click()
    page.evaluate("probe('tokyo-bay',4360);__journeyQA.updateEncounters(.05)")
    page.locator('#menuRespawn').click()
    assert page.evaluate('''stop=>{
      const w=__wl,p=stop==='toyosu'?w.tours.at(w.tokyo.path,w.tokyo.starts.toyosu):w.monsoon.departure(stop);
      return Math.hypot(w.P.pos.x-p.x,w.P.pos.z-p.z)<1&&w.P.hull===3&&Math.cos(w.P.yaw-(p.yaw??Math.atan2(p.tx,p.tz)))>.999;
    }''',stop),stop
    page.locator('#btnMenu').click()
    page.locator('#monsoonStops').evaluate('(e)=>e.open=true')
  print('PASS: menu returns to all five selected departures with the original heading.',flush=True)
  assert not errors,errors
  print('PASS: continuous bridge in both directions, both levels and fork approaches.',flush=True)
  browser.close()
finally:server.shutdown();server.server_close()
