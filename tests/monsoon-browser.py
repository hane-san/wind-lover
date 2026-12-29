"""Audit the optional sampler, native warp controls, physical roads and unchanged mounted combat."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--webgl1',action='store_true');parser.add_argument('--browser',default='/usr/bin/chromium');parser.add_argument('--three',type=Path,required=True);parser.add_argument('--out',type=Path,default=Path('/tmp/monsoon-qa'));args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True);root=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=args.browser,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']);page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text) if m.type=='error' and ('WebGL' in m.text or 'shader' in m.text.lower()) else None)
  page.route('**/three.min.js*',lambda r:r.fulfill(path=str(args.three),content_type='application/javascript'));page.route('https://fonts.googleapis.com/**',lambda r:r.abort());page.add_init_script("localStorage.setItem('windlover.shells','false');localStorage.setItem('windlover.vehicle4',JSON.stringify('horse'));localStorage.setItem('windlover.journey-music.v1.enabled','false')")
  def probe(r):
   s=(root/'prototype/index.html').read_text().replace('function frame(now) {','function frame(now) { if(window.__monsoonFreeze){requestAnimationFrame(frame);return;}').replace('window.__wl = {','window.__monsoonQA={camera,renderer,shoot,updateBullets,regionalBirds,skyMat,models,VEHICLES,HOVER,set attacks(v){shellsOn=v},droneMesh,droneGeo,monsoonDroneGeo,monsoonWingGeo,monsoonSentryGeo,sentryGeo,sweeperGeo,sentryMesh,sweeperMesh,updatePalette,updateVisuals,updateEncounters,updateThreat,updateDrones,updateArchery,clearDrones,clearArrows,bowTargets,saddleScreen,drawBowSight,get paused(){return paused},set paused(v){paused=v}};window.__wl = {')
   if args.webgl1:
    s=s.replace("const renderer = new THREE.WebGLRenderer({ antialias: !LOWQ, powerPreference: 'high-performance' });",
     "const canvasGL=document.createElement('canvas');const renderer=new THREE.WebGLRenderer({canvas:canvasGL,context:canvasGL.getContext('webgl',{antialias:!LOWQ})});")
   r.fulfill(body=s,content_type='text/html')
  page.route('**/prototype/',probe);page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120000);page.wait_for_function('window.__wl',timeout=120000);page.locator('#realmWarp').click(timeout=120000);page.evaluate('window.__monsoonFreeze=true');page.wait_for_function("__wl.realm==='monsoon'")
  report={};report['entry']=page.evaluate('''()=>{const w=__wl,q=__monsoonQA,m=q.models.horse,p=w.monsoon.path;if(w.S.cruise!==22||w.S.maxSpeed!==38||q.VEHICLES.horse.accel!==22||w.combat.hitRadius!==.32)throw Error('Shared physics changed');if(!m.skin.japanHat.visible||m.skin.centralHat.visible||q.droneMesh.geometry!==q.monsoonDroneGeo||q.sentryMesh.geometry!==q.monsoonSentryGeo||q.sweeperMesh.geometry!==q.monsoonWingGeo)throw Error('Skin not switched');return{length:p.length,width:p.segments[0].half*2,zones:w.monsoon.zones.map(z=>z.id),cruise:w.S.cruise,maxSpeed:w.S.maxSpeed,accel:q.VEHICLES.horse.accel,hitRadius:w.combat.hitRadius};}''');print('Entry:',json.dumps(report['entry']),flush=True)
  assert page.evaluate('__monsoonQA.renderer.capabilities.isWebGL2')!=args.webgl1
  assert page.evaluate('__monsoonQA.skyMat.uniforms.coastal.value===1&&__monsoonQA.skyMat.uniforms.coastEye.value===__monsoonQA.camera.position')
  report['surfaces']=page.evaluate('''()=>{let strips=0,verges=0,plazas=0,soil=false,stone=false;__wl.scene.traverse(o=>{
    if(o.userData.verge){
      const {position,blade}=o.geometry.attributes;
      if(position.count!==blade.count||!blade.array.every(Number.isFinite))throw Error('Invalid verge coordinates');
      verges++;
    }
    if(o.userData.surface==='atlas-plaza'){
      const {position,rim}=o.geometry.attributes;
      if(position.count!==rim.count||!rim.array.every(Number.isFinite))throw Error('Invalid junction coordinates');
      plazas++;
    }
    if(o.userData.surface!=='atlas-road'&&o.userData.tokyo!=='causeway')return;
    const {lane,position,shoulder}=o.geometry.attributes;
    if(!shoulder.normalized||shoulder.count!==position.count)throw Error('Invalid shoulder colours');
    if(!lane||lane.count!==position.count||!lane.array.every(Number.isFinite))throw Error('Invalid surface coordinates');
    for(let i=0;i<lane.count;i++){soil||=lane.getZ(i)>1.97;stone||=lane.getW(i)>.97;}
    strips++;
  });return {strips,verges,plazas,soil,stone}}''')
  assert report['surfaces']['plazas']>0 and report['surfaces']['verges']>0 and report['surfaces']['soil'] and report['surfaces']['stone'],report['surfaces']
  report['views']=[]
  for zone in page.evaluate('__wl.monsoon.zones.map(z=>z.id)'):
   page.locator('#btnMenu').click();page.locator('#monsoonStops').evaluate('(el)=>el.open=true');page.locator('[data-monsoon-zone="'+zone+'"]').click()
   row=page.evaluate('''zone=>{const w=__wl,q=__monsoonQA;q.paused=true;if(w.monsoon.stage(w.P.pos.x,w.P.pos.z).id!==zone)throw Error('Wrong departure');let pieces=0;w.scene.traverse(o=>{if(o.userData.monsoon)pieces+=o.geometry.attributes.position.count;});
    for(const c of w.colliders)for(const lx of [-c.hw,0,c.hw])for(const lz of [-c.hd,0,c.hd]){const x=c.x+c.c*lx+c.s*lz,z=c.z-c.s*lx+c.c*lz;for(const r of w.tours.candidates(x,z))if(c.top>r.y&&c.bottom<r.y+27&&r.d<r.half+(r.path===w.tokyo.path?-.5:.3))throw Error('Scenery enters the riding corridor '+JSON.stringify({c,path:r.path.id,d:r.d}));}
    const current=w.tours.nearest(w.P.pos.x,w.P.pos.z),a=w.tours.at(current.path,current.s),ray=new THREE.Raycaster(new THREE.Vector3(a.x,a.y+5,a.z),new THREE.Vector3(0,-1,0),0,12),roads=[];w.scene.updateMatrixWorld(true);w.scene.traverse(o=>{if(['atlas-road','atlas-plaza'].includes(o.userData.surface))roads.push(o)});const hits=ray.intersectObjects(roads,false);if(!hits.length||Math.abs(hits[0].point.y-a.y-.14)>.12)throw Error('Road mesh differs from ground');
    for(const side of [-1,1]){const p=w.tours.at(current.path,current.s+3.4),x=p.x-p.tz*side*22,z=p.z+p.tx*side*22,probe=new THREE.Raycaster(new THREE.Vector3(x,p.y+5,z),new THREE.Vector3(0,-1,0),0,12),hs=probe.intersectObjects(roads,false);if(!hs.length||hs.filter(h=>h.point.y>p.y-.1).some(h=>Math.abs(h.point.y-hs[0].point.y)>.001))throw Error('Overlapping road shoulders');}
    const terrain=[];w.scene.traverse(o=>{if(o.userData.surface==='terrain')terrain.push(o)});for(const distance of [0,40,85,150])for(const lane of [-15,0,15]){const p=w.tours.at(current.path,current.s+distance),x=p.x-p.tz*lane,z=p.z+p.tx*lane,ray=new THREE.Raycaster(new THREE.Vector3(x,p.y+15,z),new THREE.Vector3(0,-1,0),0,50),hits=ray.intersectObjects(terrain,false);if(hits.length&&hits[0].point.y>p.y+.16)throw Error('Terrain protrudes through a riding surface '+JSON.stringify({zone,distance,lane,terrain:hits[0].point.y,road:p.y}));}
    q.updatePalette(0,true);for(let i=0;i<100;i++)q.updateVisuals(1/60);document.querySelector('#hint').hidden=true;document.querySelector('#toast').classList.remove('on');q.renderer.render(w.scene,q.camera);if(!q.regionalBirds.mesh.visible||q.regionalBirds.mesh.count>48||q.renderer.info.programs.some(p=>p.diagnostics?.runnable===false))throw Error('Regional sky/bird render failed');return{birds:q.regionalBirds.mesh.userData.birds,sky:q.skyMat.uniforms.top.value.toArray(),zone,pieces,colliders:w.colliders.length,music:w.musicRegion(),roadGap:hits[0].point.y-a.y};}''',zone);report['views'].append(row);page.screenshot(path=str(args.out/(zone+'.png')))
  report['landforms']=page.evaluate('''()=>{const w=__wl,water=[];let stats=null;w.scene.traverse(o=>{if(o.userData.sceneryKind==='water')water.push(o);if(o.userData.sceneryStats)stats=o.userData.sceneryStats;});w.scene.updateMatrixWorld(true);let rays=0;for(const p of w.monsoon.patches.filter(p=>p.water!==null)){const x=p.x+.37,z=p.z+.71,ray=new THREE.Raycaster(new THREE.Vector3(x,w.monsoon.waterAt(x,z)+8,z),new THREE.Vector3(0,-1,0),0,15),hits=ray.intersectObjects(water,false);if(hits.length!==1||Math.abs(hits[0].point.y-w.monsoon.waterAt(x,z))>.005)throw Error('Overlapping or missing water '+JSON.stringify({kind:p.kind,hits:hits.length}));const g=w.ground(x,z,p.water+.2);if(w.heightAt(x,z)<p.water-.1&&(!g.water||Math.abs(g.h-p.water)>.005))throw Error('Water physics differ from the surface');rays++;}if(stats.fields!==84||stats.trees<200||stats.shops<50||stats.islands!==9)throw Error('Regional scenery missing');return{stats,waterRays:rays};}''')
  report['landmarkViews']=[]
  for zone,fraction in [('bay',.077),('edo',.25),('angkor',.372),('khaosan',.58),('straits',.90)]:
   row=page.evaluate('''({zone,fraction})=>{const w=__wl,q=__monsoonQA,p=w.monsoon.pose(w.tours,w.monsoon.galleryLength*fraction);w.P.pos.set(p.x,p.y+q.HOVER,p.z);w.travelRealm('monsoon',zone);w.placeAt(p.x,p.z,Math.atan2(p.tx,p.tz),32);const current={path:w.monsoon.path,s:p.s},terrain=[];w.scene.traverse(o=>{if(o.userData.surface==='terrain')terrain.push(o)});for(const distance of [0,40,85,150])for(const lane of [-15,0,15]){const p=w.tours.at(current.path,current.s+distance),x=p.x-p.tz*lane,z=p.z+p.tx*lane,ray=new THREE.Raycaster(new THREE.Vector3(x,p.y+15,z),new THREE.Vector3(0,-1,0),0,50),hits=ray.intersectObjects(terrain,false);if(hits.length&&hits[0].point.y>p.y+.16)throw Error('Terrain protrudes through a riding surface '+JSON.stringify({zone,distance,lane,terrain:hits[0].point.y,road:p.y}));}
    q.updatePalette(0,true);for(let i=0;i<100;i++)q.updateVisuals(1/60);q.renderer.render(w.scene,q.camera);return{zone,height:p.y};}''',{'zone':zone,'fraction':fraction});report['landmarkViews'].append(row);page.screenshot(path=str(args.out/(zone+'-landmark.png')))
  # Wide views show the shallow water and the profile of the off-road cliffs.
  def resize(width,height):
   # A deferred resize clears the WebGL canvas. The automatic redraw is
   # frozen here, so wait for the real resize handler before drawing once.
   page.set_viewport_size({'width':width,'height':height})
   page.wait_for_function('''([x,y])=>{
    const canvas=__monsoonQA.renderer.domElement;
    return canvas.style.width===x+'px'&&canvas.style.height===y+'px';
   }''',arg=[width,height])
  resize(844,390)
  for zone,yaw in [('straits',1.05),('straits',-1.05),('okinawa',.8),('hagiang',-.6)]:
   page.evaluate('''({zone,yaw})=>{
    const w=__wl,q=__monsoonQA;
    w.travelRealm('monsoon',zone);q.updatePalette(0,true);
    for(let i=0;i<100;i++)q.updateVisuals(1/60);
    document.querySelector('#toast').classList.remove('on');
    q.camera.rotateOnWorldAxis(new THREE.Vector3(0,1,0),yaw);q.camera.rotateX(-.13);q.renderer.render(w.scene,q.camera);
   }''',{'zone':zone,'yaw':yaw})
   page.screenshot(path=str(args.out/(zone+('-left' if yaw>0 else '-right')+'.png')))
  resize(390,844)
  page.locator('#btnMenu').click();page.locator('#monsoonStops').evaluate('(el)=>el.open=true');assert page.locator('#atlasMap [data-atlas-warp]').count()==16;page.locator('[data-atlas-warp="ainu"]').click();page.wait_for_function("__wl.monsoon.stage(__wl.P.pos.x,__wl.P.pos.z).id==='ainu'");report['nativeNetworkMap']=True
  report['circuit']=page.evaluate('''()=>{const w=__wl,q=__monsoonQA;w.travelRealm('monsoon','bay');q.paused=true;const path=w.monsoon.path,initial=w.tours.nearest(w.P.pos.x,w.P.pos.z,'monsoon',1500).s;let travelled=0,prior=w.P.pos.clone(),maxStep=0,prevYaw=w.P.yaw,priorS=initial,seam=false,visited=new Set();
   for(let i=0;i<120*1700;i++){w.stepPhysics(1/120);travelled+=w.P.pos.distanceTo(prior);prior.copy(w.P.pos);maxStep=Math.max(maxStep,Math.abs(Math.atan2(Math.sin(w.P.yaw-prevYaw),Math.cos(w.P.yaw-prevYaw))));prevYaw=w.P.yaw;if(i%20===0)w.loadStep();if(i%60===0){const n=w.monsoon.near(w.P.pos.x,w.P.pos.z);visited.add(w.monsoon.stage(w.P.pos.x,w.P.pos.z).id);if(priorS>path.length-100&&n.s<100)seam=true;priorS=n.s;if(w.P.dead||w.P.hull!==3||!Number.isFinite(w.P.pos.y)||n.d>8)throw Error('Unsafe road loop '+JSON.stringify({hull:w.P.hull,d:n.d,pos:w.P.pos}));}if(travelled>path.length+220)break;}
   if(!seam||visited.size<12||travelled<path.length||maxStep>.03)throw Error('Incomplete or unstable circuit '+JSON.stringify({seam,visited:[...visited],travelled,maxStep}));return{travelled,seam,zones:[...visited],maxYawStep:maxStep,hull:w.P.hull,offset:w.monsoon.near(w.P.pos.x,w.P.pos.z).d};}''');print('Circuit:',json.dumps(report['circuit']),flush=True)
  # Physical gate entry uses the real trigger and a queued realm transition, with the actual cooldown.
  page.evaluate('''()=>{const w=__wl,q=__monsoonQA,g=w.realmGate();q.paused=false;w.stepPhysics(1/120);for(let i=0;i<300;i++)q.updateVisuals(1/60);w.P.pos.set(g.x,w.heightAt(g.x,g.z)+q.HOVER,g.z);w.P.vel.set(0,0,0);w.stepPhysics(1/120);}''');page.wait_for_function("__wl.realm==='central'",timeout=30000)
  report['return']=page.evaluate('''()=>{const w=__wl,q=__monsoonQA;if(!q.models.horse.skin.centralHat.visible||q.models.horse.skin.japanHat.visible||q.droneMesh.geometry!==q.droneGeo||q.sentryMesh.geometry!==q.sentryGeo||q.sweeperMesh.geometry!==q.sweeperGeo)throw Error('Central art not restored');if(w.combat.bullets||w.forms.length)throw Error('Threats leaked across warp');if(document.querySelectorAll('#featuredTrips2 [data-journey-route]').length!==6)throw Error('Original departures changed');return{realm:w.realm,departure:w.featured,hull:w.P.hull};}''')
  # The portal in the old world, too, is usable and returns without bouncing immediately.
  page.evaluate('''()=>{const w=__wl,q=__monsoonQA,g=w.realmGate();w.stepPhysics(1/120);for(let i=0;i<300;i++)q.updateVisuals(1/60);w.P.pos.set(g.x,w.heightAt(g.x,g.z)+q.HOVER,g.z);w.P.vel.set(0,0,0);w.stepPhysics(1/120);}''');page.wait_for_function("__wl.realm==='monsoon'",timeout=30000)
  page.evaluate('''()=>{const w=__wl;for(let i=0;i<120;i++)w.stepPhysics(1/120);if(w.realm!=='monsoon')throw Error('Warp bounced');}''')
  report['combat']=page.evaluate('''()=>{const w=__wl,q=__monsoonQA,out=[],canvas=q.renderer.domElement;const emit=(type,id,x,y)=>canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y,button:0}));
   q.attacks=true;for(const zone of ['bay','angkor','khaosan']){w.travelRealm('monsoon',zone);q.paused=false;w.P.invuln=0;const hs=w.archery.hits,ss=w.archery.shots;let lane=0,last=0,nextShot=0,draw=null,minHull=3,maxOff=0,minVerge=Infinity,worst=null;for(let i=0;i<90*20;i++){const now=i*.05,r=w.rideRoute(w.P.pos.x,w.P.pos.z,w.P.pos.y),right=new THREE.Vector3(-Math.cos(w.P.yaw),0,Math.sin(w.P.yaw)),offset=(w.P.pos.x-r.cx)*right.x+(w.P.pos.z-r.cz)*right.z;w.inp.jx=Math.max(-.8,Math.min(.8,(lane-offset)*.35));const previous=w.P.pos.clone();for(let j=0;j<6;j++)w.stepPhysics(1/120);q.updateEncounters(.05);q.updateThreat(.05);q.updateDrones(.05,previous);q.updateArchery(.05);q.updateVisuals(.05);if(i%3===0)w.loadStep();const bullets=w.combat.bullets;if(bullets>last+4)lane=lane>0?-7:7;last=bullets;
    if(draw){const u=Math.min(1,(now-draw.time)/.25);emit('pointermove',91,draw.x,draw.y+150*u);q.drawBowSight(.05);if(u>=1){emit('pointerup',91,draw.x,draw.y+150);draw=null;nextShot=now+.3;}}
    else if(now>=nextShot){const target=q.bowTargets().find(t=>!t.hidden&&!t.reserved&&t.visible&&t.distance<360&&t.y<q.saddleScreen().y&&t.y+150<innerHeight-8);if(target){draw={x:target.x,y:target.y,time:now};emit('pointerdown',91,draw.x,draw.y);}}
    minHull=Math.min(minHull,w.P.hull);if(!w.P.atlasTurn&&!w.monsoon.plazaAt(w.P.pos.x,w.P.pos.z)){const r=w.tours.nearest(w.P.pos.x,w.P.pos.z);maxOff=Math.max(maxOff,r.d);const roads=w.tours.candidates(w.P.pos.x,w.P.pos.z).filter(p=>p.path.realm==='monsoon'&&Math.abs(p.y+1.14-w.P.pos.y)<3);const margin=Math.max(...roads.map(p=>p.half-p.d));if(margin<minVerge){minVerge=margin;worst={pos:w.P.pos.toArray(),steer:w.inp.jx,held:w.P.hold,selected:w.P.routeTrack,node:w.P.atlasNodeLock?.id,roads:roads.map(p=>({id:p.path.id,d:p.d,half:p.half}))};}}if(w.P.dead)throw Error('Sampler riding combat died '+zone);}
    if(draw)emit('pointercancel',91,draw.x,draw.y+150);const row={zone,hits:w.archery.hits-hs,shots:w.archery.shots-ss,minHull,endHull:w.P.hull,maxOff,minVerge,...(minVerge<.8?{worst}:{})};if(row.hits<3||row.hits/row.shots<.7||minVerge<.8)throw Error('Sampler combat regression '+JSON.stringify(row));out.push(row);}
   return out;}''');print('Combat:',json.dumps(report['combat']),flush=True)
  report['counter']=page.evaluate('''()=>{
   const w=__wl,q=__monsoonQA,p=w.P;
   w.travelRealm('monsoon','angkor');q.paused=false;q.attacks=true;q.clearDrones();
   Object.assign(p,{invuln:0,dead:false,inTunnel:false,hull:3});
   Object.assign(w.combat.encounter,{phase:'combat',fire:true});
   p.vel.set(0,0,34);
   q.shoot(p.pos.clone().add(new THREE.Vector3(1,.45,3)),new THREE.Vector3(0,0,-120),[1,.65,.2],2);
   q.updateBullets(.05);
   const wind=w.archery.wind;
   if(wind!==2.4||p.hull!==3)throw Error('Island close pass failed '+JSON.stringify({wind,hull:p.hull}));
   w.travelFeatured('lake');
   if(w.archery.wind)throw Error('Counter carried across maps');
   return wind;
  }''')
  report['savedReturn']=page.evaluate('''()=>{const w=__wl,q=__monsoonQA;w.travelFeatured('lake');w.lakeJourney.evening=.61;w.stepPhysics(1/120);const pose=w.P.pos.clone();w.travelRealm('monsoon','edo');w.travelRealm('central');if(w.P.pos.distanceTo(pose)>.02||w.realm!=='central'||w.lakeJourney.evening!==.61)throw Error('Return lost the departure position');return{distanceFromSavedMetres:w.P.pos.distanceTo(pose),departure:w.featured};}''')
  # A saved single-biome selection must not prevent the start-screen warp from entering the sampler.
  page.evaluate("localStorage.setItem('windlover.world4',JSON.stringify('azure'))");page.reload(timeout=120000);page.wait_for_function('window.__wl',timeout=120000);page.locator('#realmWarp').click(timeout=120000);page.wait_for_function("__wl.realm==='monsoon'");report['savedBiomeStartWarp']=True
  assert not errors,errors;report['pageErrors']=errors;(args.out/'result.json').write_text(json.dumps(report,indent=2));print('PASS: fourteen native departures, network map, physical surfaces, complete loop, both portals and ordinary-health combat.',flush=True);browser.close()
finally:server.shutdown();server.server_close()
