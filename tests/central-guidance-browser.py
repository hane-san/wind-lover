"""Keep short dodges on the Osh road without blocking a deliberately held branch turn."""
import argparse, functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--browser',default='/usr/bin/chromium')
parser.add_argument('--three',type=Path,required=True)
parser.add_argument('--out',type=Path,default=Path('/tmp/central-guidance-qa'))
args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=args.browser,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
  page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/three.min.js*',lambda r:r.fulfill(path=str(args.three),content_type='application/javascript'))
  page.route('https://fonts.googleapis.com/**',lambda r:r.abort())
  page.add_init_script("localStorage.setItem('windlover.shells','false');localStorage.setItem('windlover.vehicle4',JSON.stringify('horse'));localStorage.setItem('windlover.journey-music.v1.enabled','false')")
  def probe(r):
   source=(root/'prototype/index.html').read_text().replace('function frame(now) {','function frame(now) {if(window.__centralGuidanceFreeze){requestAnimationFrame(frame);return;}').replace('window.__wl = {','window.__centralGuidanceQA={camera,updateVisuals,set shake(v){shake=v},set paused(v){paused=v}};window.__wl = {')
   r.fulfill(body=source,content_type='text/html')
  page.route('**/prototype/',probe);page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120000)
  page.wait_for_function('window.__wl',timeout=120000)
  page.locator('#featuredTrips [data-journey-route="mountain"]').click(timeout=120000)
  page.evaluate('window.__centralGuidanceFreeze=true;__centralGuidanceQA.paused=true')
  page.evaluate('''()=>{
   const w=__wl;
   window.__centralPlace=(s,off=0,dir=1)=>{const a=w.tours.at('mountain',s),x=a.x-a.tz*off,z=a.z+a.tx*off;
    w.P.pos.set(x,a.y+1,z);w.placeAt(x,z,Math.atan2(a.tx*dir,a.tz*dir),24);
    Object.assign(w.P,{routeTrack:'mountain',routeOffset:off,hull:3,dead:false,invuln:0,hold:0,holdSign:0,lean:0,leanV:0,yawRate:0,flow:.25});return a;
   };
  }''')
  report={'shortDodges':[],'coasting':[]}
  report['pausedCamera']=page.evaluate('''()=>{
   const w=__wl,q=__centralGuidanceQA;q.shake=0;
   for(let i=0;i<180;i++)q.updateVisuals(1/60);
   q.paused=true;q.shake=.6;q.updateVisuals(0);const eye=q.camera.position.clone(),rider=w.P.pos.clone();let maximumShift=0;
   for(let i=0;i<120;i++){q.updateVisuals(0);maximumShift=Math.max(maximumShift,q.camera.position.distanceTo(eye));}
   if(maximumShift>1e-7)throw Error('A paused impact keeps moving the camera '+maximumShift);
   const tune=document.getElementById('tuneSheet'),before=q.camera.fov,saved=w.S.camFov;tune.hidden=false;w.S.camFov+=6;
   for(let i=0;i<60;i++)q.updateVisuals(0);const tuningDelta=q.camera.fov-before;
   if(tuningDelta<5.5||w.P.pos.distanceTo(rider)>1e-8)throw Error('Paused lens tuning no longer works '+JSON.stringify({tuningDelta}));
   w.S.camFov=saved;for(let i=0;i<60;i++)q.updateVisuals(0);tune.hidden=true;q.shake=0;
   return {maximumShift,tuningDelta,riderMoved:w.P.pos.distanceTo(rider)};
  }''');print('Paused camera:',json.dumps(report['pausedCamera']),flush=True)
  for fps in [20,60,120]:
   for sign in [-1,1]:
    row=page.evaluate('''({fps,sign})=>{
     const w=__wl,a=__centralPlace(902,-9);w.inp.jx=sign*.8;
     const unprotected=w.guidance.choose(w.P.pos.x,w.P.pos.z,{preferred:'mountain',y:w.P.pos.y-1,yaw:w.P.yaw,steer:w.inp.jx});
     const initial=w.rideRoute(w.P.pos.x,w.P.pos.z,w.P.pos.y),seen=new Set();let maxOffset=0;
     for(let i=0;i<Math.round(fps*.7);i++){
      w.stepPhysics(1/fps);const r=w.rideRoute(w.P.pos.x,w.P.pos.z,w.P.pos.y);seen.add(r.path?.id||'legacy-road');
      maxOffset=Math.max(maxOffset,w.tours.nearest(w.P.pos.x,w.P.pos.z,'mountain',300).d);
      if(i%Math.max(1,Math.round(fps/5))===0)w.loadStep();
     }
     const row={fps,sign,temptingBranch:unprotected?.path.id,initial:initial.path?.id,paths:[...seen],maxOffset,hull:w.P.hull,invulnerable:w.P.invuln>0};
     if(initial.path?.id!=='mountain'||seen.size!==1||!seen.has('mountain')||maxOffset>24||w.P.hull!==3||w.P.invuln>0)throw Error('A short Central Asian dodge changes its road '+JSON.stringify(row));
     w.inp.jx=0;return row;
    }''',{'fps':fps,'sign':sign})
    report['shortDodges'].append(row);print('Dodge:',json.dumps(row),flush=True)
   for direction in [-1,1]:
    row=page.evaluate('''({fps,direction})=>{
     const w=__wl;__centralPlace(direction>0?830:1150,0,direction);const start=w.P.pos.clone(),seen=new Set();let maxOffset=0;
     for(let i=0;i<fps*8;i++){
      w.stepPhysics(1/fps);const r=w.rideRoute(w.P.pos.x,w.P.pos.z,w.P.pos.y);seen.add(r.path?.id||'legacy-road');
      maxOffset=Math.max(maxOffset,w.tours.nearest(w.P.pos.x,w.P.pos.z,'mountain',300).d);
      if(i%Math.max(1,Math.round(fps/5))===0)w.loadStep();
     }
     const row={fps,direction,paths:[...seen],maxOffset,travelled:w.P.pos.distanceTo(start),hull:w.P.hull};
     if(seen.size!==1||!seen.has('mountain')||maxOffset>8||row.travelled<150||w.P.hull!==3||w.P.dead)throw Error('Unstable parent-road passage '+JSON.stringify(row));return row;
    }''',{'fps':fps,'direction':direction})
    report['coasting'].append(row);print('Coast:',json.dumps(row),flush=True)
  report['legacyForks']=page.evaluate('''()=>{
   const w=__wl,rows=[];
   for(const fps of [20,60,120])for(const join of [54000,63460,75900])for(const sign of [-1,1]){
    const x=join-4,off=join===75900?-8:2,slope=w.railZd(x),len=Math.hypot(1,slope),px=x-slope/len*off,pz=w.railZ(x)+off/len;
    w.P.pos.set(px,w.railY(px)+1.16,pz);w.placeAt(px,pz,Math.atan2(1,slope),24);w.P.pos.y=w.railY(px)+1.16;
    Object.assign(w.P,{routeTrack:'rail',routeOffset:off,hull:3,dead:false,invuln:0,hold:0,holdSign:0,lean:0,leanV:0,yawRate:0});w.inp.jx=sign*.8;
    const initial=w.rideRoute(px,pz,w.P.pos.y),floor=w.ground(px,pz,w.P.pos.y).h,railFloor=w.railY(px)+.16;let switches=0,maxFloorStep=0,previous=w.P.pos.y;
    for(let i=0;i<Math.round(fps*.7);i++){
     w.stepPhysics(1/fps);const r=w.rideRoute(w.P.pos.x,w.P.pos.z,w.P.pos.y),rail={...w.railway(w.P.pos.x,w.P.pos.z)};
     if(rail.d<rail.half-.5&&r.path)switches++;maxFloorStep=Math.max(maxFloorStep,Math.abs(w.P.pos.y-previous));previous=w.P.pos.y;
    }
    const row={fps,join,sign,initial:initial.path?.id||'rail',switches,floorError:Math.abs(floor-railFloor),maxFloorStep,hull:w.P.hull};
    if(initial.path||switches||row.floorError>.08||w.P.hull!==3||maxFloorStep>.5)throw Error('Unnatural legacy railway fork '+JSON.stringify(row));rows.push(row);
   }
   w.inp.jx=0;return rows;
  }''');print('Legacy forks:',json.dumps(report['legacyForks']),flush=True)
  report['deliberateBranch']=page.evaluate('''()=>{
   const w=__wl;__centralPlace(810);w.inp.jx=1;const seen=new Set();let excursion=0;
   for(let i=0;i<120*4;i++){
    w.stepPhysics(1/120);const r=w.rideRoute(w.P.pos.x,w.P.pos.z,w.P.pos.y);seen.add(r.path?.id||'legacy-road');
    excursion=Math.max(excursion,w.tours.nearest(w.P.pos.x,w.P.pos.z,'mountain',300).d);
    if(i%24===0)w.loadStep();
   }
   w.inp.jx=0;const row={paths:[...seen],excursion,hull:w.P.hull,invulnerable:w.P.invuln>0};
   if(!seen.has('mountain-roam')||excursion<18||w.P.hull!==3||w.P.dead||w.P.invuln>0)throw Error('Held reins cannot choose the open branch '+JSON.stringify(row));return row;
  }''');print('Held branch:',json.dumps(report['deliberateBranch']),flush=True)
  run_forks='''tour=>{
   const w=__wl,p=w.P,results=[];w.travelFeatured('desert');
   for(const path of w.tours.paths.filter(r=>r.roaming)){
    for(const dir of [1,-1]){
     const a=w.tours.at(path,dir>0?0:path.length),rail=path.parent==='desert',j=rail?a.x:w.tours.nearest(a.x,a.z,null,240,false,false,path.parent).s;
     const sample=s=>{if(!rail)return w.tours.at(path.parent,j+s*dir);const x=j+s*dir;return {x,y:w.railY(x),z:w.railZ(x),tx:1,tz:w.railZd(x)}}
     const b=sample(-100);p.pos.set(b.x,b.y+1,b.z);w.rebuildAll();
     const sign=path.branchSide*dir;
     let rows=[];
     for(const start of [0,40]){
      const row={start,holds:[]};
      for(const secs of (tour?[1.35,1.65,2,2.4,3,3.6]:[1.35,1.65,2,2.4])){
       w.placeAt(b.x,b.z,Math.atan2(b.tx*dir,b.tz*dir),39);
       Object.assign(p,{routeTrack:rail?'rail':path.parent,routeOffset:0,hull:3,dead:false,invuln:0,hold:0,holdSign:0,lean:0,leanV:0,yawRate:0,flow:1});
       let elapsed=-1;
       for(let i=0;i<60*(tour?17:12);i++){
        const x=rail?p.pos.x:w.tours.nearest(p.pos.x,p.pos.z,null,240,false,false,path.parent)?.s;
        if(elapsed<0&&(x-j)*dir>=start)elapsed=0;
        w.inp.jx=(elapsed>=0&&elapsed<secs)?sign:0;
        if(elapsed>=0)elapsed+=1/60;
        w.stepPhysics(1/60);
       }
       const r=w.rideRoute(p.pos.x,p.pos.z,p.pos.y);
       if(r.path!==path||r.d>=r.half||p.hull!==3||p.dead)throw Error('Missed branch '+JSON.stringify({id:path.id,dir,start,secs,actual:r.path?.id,off:r.d,hull:p.hull}));
       row.holds.push({secs,off:r.d});
      }
      rows.push(row);
     }
     results.push([path.id,dir,rows])
    }
   }return results
  }'''
  report['forks']=page.evaluate(run_forks,False)
  page.evaluate("document.querySelector('[data-ride=tour]').click()")
  report['tourForks']=page.evaluate(run_forks,True)
  assert len(report['forks'])==len(report['tourForks'])==8
  print('Both entrances of four detours passed at a gallop and a sightseeing canter.',flush=True)
  assert not errors,errors;report['pageErrors']=errors
  (args.out/'result.json').write_text(json.dumps(report,indent=2));print('PASS: short dodges, both directions and a deliberate branch at 20/60/120Hz.',flush=True);browser.close()
finally:server.shutdown();server.server_close()
