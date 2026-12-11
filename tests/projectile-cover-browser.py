"""Exercise actual hostile rounds, cover/contact order and hidden launcher preparation."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--three',type=Path,required=True)
parser.add_argument('--browser',default='/usr/bin/chromium')
parser.add_argument('--out',type=Path,default=Path('/tmp/projectile-cover-qa'))
parser.add_argument('--report-baseline',action='store_true')
args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright()as p:
  browser=p.chromium.launch(executable_path=args.browser,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
  page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/three.min.js*',lambda r:r.fulfill(path=str(args.three),content_type='application/javascript'))
  page.route('https://fonts.googleapis.com/**',lambda r:r.abort())
  page.add_init_script("localStorage.setItem('windlover.journey-music.v1.enabled','false');localStorage.setItem('windlover.shells','false')")
  def probe(r):
   source=(root/'prototype/index.html').read_text()
   source=source.replace('function frame(now) {','function frame(now) {if(window.__coverFreeze){requestAnimationFrame(frame);return;}')
   source=source.replace('const surfaceAt = (x, z) => Math.max(heightAt(x, z), WATER);','const surfaceAt = (x, z) => window.__coverTerrain?window.__coverTerrain(x,z):Math.max(heightAt(x,z),WATER);')
   source=source.replace('window.__wl = {','window.__coverQA={cover:projectileCover,shoot,updateBullets,updateDrones,updateVisuals,clearDrones,killDrone,defenceVisible,sfx,get time(){return t},set attack(v){shellsOn=v},set paused(v){paused=v}};window.__wl = {')
   r.fulfill(body=source,content_type='text/html')
  page.route('**/prototype/',probe);page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120000)
  page.wait_for_function('window.__wl',timeout=120000)
  page.locator('#featuredTrips [data-journey-route="desert"]').click(timeout=120000)
  page.evaluate('window.__coverFreeze=true;__coverQA.paused=true')
  report=page.evaluate('''()=>{
   const w=__wl,q=__coverQA,rows=[];q.attack=true;if(q.sfx.on)q.sfx.toggle();
   const origin=w.P.pos.clone();w.P.vel.set(0,0,0);for(let i=0;i<100;i++)q.updateVisuals(1/60);
   const reset=()=>{q.cover.invalidate();window.__coverTerrain=null;q.clearDrones();w.P.pos.copy(origin);w.P.vel.set(0,0,0);w.P.hull=3;w.P.invuln=0;w.P.dead=false;w.P.inTunnel=false;};
   const wall=(dx,yaw=0)=>({x:origin.x+dx,z:origin.z,c:Math.cos(yaw),s:Math.sin(yaw),hw:.025,hd:8,bottom:origin.y-4,top:origin.y+9});
   for(const kind of [1,2])for(const mode of ['thin-before','rotated-before','overhead-before','wall-after','graze-before','graze-after','terrain-before','terrain-after']){
    reset();const centre=origin.clone();centre.y+=.45;const start=centre.clone().add(new THREE.Vector3(30,0,0)),velocity=new THREE.Vector3(-1000,0,0),isGraze=mode.startsWith('graze');
    let solid=null;
    if(mode==='thin-before'||mode==='graze-before')solid=wall(10);
    if(mode==='rotated-before')solid=wall(10,Math.PI/4);
    if(mode==='wall-after'||mode==='graze-after')solid=wall(-10);
    if(mode==='overhead-before'){start.copy(centre).add(new THREE.Vector3(0,30,0));velocity.set(0,-1000,0);solid={...wall(0),hw:8,hd:8,bottom:centre.y+9.95,top:centre.y+10.05};}
    if(isGraze)start.z+=1;
    if(mode.startsWith('terrain')){const ridge=centre.x+(mode==='terrain-before'?10:-10);window.__coverTerrain=(x,z)=>Math.abs(x-ridge)<1.5&&Math.abs(z-centre.z)<8?centre.y+5:centre.y-15;}
    if(solid)w.colliders.push(solid);const grazes=w.P.grazes;
    q.shoot(start,velocity,[1,.8,.4],kind);q.updateBullets(.05,w.P.pos.clone());
    const expectedHit=mode==='wall-after'||mode==='terrain-after',expectedGraze=mode==='graze-after';
    const row={kind,mode,hull:w.P.hull,grazes:w.P.grazes-grazes,expectedHull:expectedHit?2:3,expectedGrazes:expectedGraze?1:0};row.pass=row.hull===row.expectedHull&&row.grazes===row.expectedGrazes;rows.push(row);
    if(solid)w.colliders.splice(w.colliders.indexOf(solid),1);
   }
   const guided=[];
   for(const mode of ['thin-before','rotated-before','overhead-before','wall-after']){
    reset();const centre=origin.clone();centre.y+=.45;const start=centre.clone().add(new THREE.Vector3(5,0,0));
    let solid=wall(mode==='wall-after'?-2:2,mode==='rotated-before'?Math.PI/4:0);
    if(mode==='overhead-before'){start.copy(centre).add(new THREE.Vector3(0,5,0));solid={...wall(0),hw:8,hd:8,bottom:centre.y+1.95,top:centre.y+2.05};}
    w.colliders.push(solid);q.updateDrones(0,w.P.pos.clone());
    const missiles=w.combat.missiles;missiles.launch(start,centre,w.P.vel);missiles.update(.05,{position:w.P.pos,previous:w.P.pos.clone(),velocity:w.P.vel,enabled:true});
    const row={mode,hull:w.P.hull,active:missiles.active,expectedHull:mode==='wall-after'?2:3};row.pass=row.hull===row.expectedHull&&row.active===0;guided.push(row);
    w.colliders.splice(w.colliders.indexOf(solid),1);
   }
   reset();w.spawnF('assault');const f=w.forms.find(f=>f.mode==='assault'),forward=new THREE.Vector3(Math.sin(w.P.yaw),0,Math.cos(w.P.yaw));
   f.drones=f.drones.filter(d=>!d.sweeper);f.n=f.drones.length;f.launchers=f.drones.slice();f.phase='hold';f.pos.copy(origin).addScaledVector(forward,300);f.pos.y=origin.y+55;f.vel.set(0,0,0);f.fireT=-1;
   f.drones.forEach((d,i)=>d.copy(f.pos).add(new THREE.Vector3(0,i*3,0)));
   const cover={x:origin.x+forward.x*150,z:origin.z+forward.z*150,c:1,s:0,hw:65,hd:65,bottom:origin.y-20,top:origin.y+250};w.colliders.push(cover);
   Object.assign(w.combat.encounter,{phase:'combat',fire:true,turning:false,event:null});let hiddenCues=0;
   for(let i=0;i<40;i++){q.updateVisuals(.05);q.updateDrones(.05,w.P.pos.clone());if(f.cue)hiddenCues++;}
   const hidden={cues:hiddenCues,salvos:f.salvos,bullets:w.combat.bullets};w.colliders.splice(w.colliders.indexOf(cover),1);f.fireT=0;
   let visibleSources=0,openBullets=0;for(let i=0;i<80;i++){q.updateVisuals(.05);q.updateDrones(.05,w.P.pos.clone());visibleSources=Math.max(visibleSources,f.drones.filter(d=>q.defenceVisible(d,true)).length);openBullets=Math.max(openBullets,w.combat.bullets);}
   const launcher={hidden,visibleSources,openBullets,pass:hidden.cues===0&&hidden.salvos===0&&hidden.bullets===0&&visibleSources>0&&openBullets>0};
   reset();w.spawnF('assault');const orphan=w.forms.find(f=>f.mode==='assault'),wing=orphan.drones.find(d=>d.sweeper);
   orphan.phase='hold';orphan.pos.copy(origin).addScaledVector(forward,250);orphan.pos.y=origin.y+60;orphan.vel.set(0,0,0);orphan.fireT=1;orphan.cue={weapon:'missile',remaining:.3,clock:orphan.t};
   wing.copy(orphan.pos);Object.assign(wing.sweeper,{phase:'cross',clock:2.3});
   for(const d of [...orphan.drones])if(d!==wing)q.killDrone(orphan,d,'bow');
   Object.assign(w.combat.encounter,{phase:'combat',fire:true,turning:false,event:null});
   for(let i=0;i<10;i++){q.updateVisuals(.05);q.updateDrones(.05,w.P.pos.clone());}
   const orphanCue={cue:orphan.cue,phase:wing.sweeper.phase,pass:!orphan.cue&&wing.sweeper.phase!=='cross'};
   window.__coverTerrain=null;return{projectiles:rows,guided,launcher,orphanCue};
  }''')
  report['pageErrors']=errors;(args.out/'result.json').write_text(json.dumps(report,indent=2))
  print(json.dumps(report),flush=True)
  if not args.report_baseline:
   assert all(row['pass']for row in report['projectiles']),report['projectiles']
   assert all(row['pass']for row in report['guided']),report['guided']
   assert report['launcher']['pass'],report['launcher']
   assert report['orphanCue']['pass'],report['orphanCue']
   assert not errors,errors
  browser.close()
finally:server.shutdown();server.server_close()
