"""Repeat native journeys with delayed reactions, touring pauses and visible building/cultural passages."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--three',type=Path,required=True);p.add_argument('--browser',default='/usr/bin/chromium');p.add_argument('--out',type=Path,default=Path('/tmp/central-journey-qa'));p.add_argument('--seconds',type=int,default=80);p.add_argument('--suite',choices=['combat','exploration','culture','all'],default='all');p.add_argument('--baseline',action='store_true')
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
  page.add_init_script("localStorage.setItem('windlover.shells','false');localStorage.setItem('windlover.journey-music.v1.enabled','false');let journeySeed=41;window.__journeySeed=v=>journeySeed=v;Math.random=()=>{journeySeed=(Math.imul(journeySeed,1664525)+1013904223)>>>0;return journeySeed/4294967296}")
  def probe(r):
   source=(root/'prototype/index.html').read_text().replace('function frame(now) {','function frame(now) {if(window.__journeyFreeze){requestAnimationFrame(frame);return;}').replace('window.__wl = {','window.__journeyQA={renderer,camera,sfx,bowTargets,saddleScreen,drawBowSight,updateArchery,updateDrones,updateWind,updateVisuals,updatePalette,updateEncounters,updateThreat,clearDrones,get vista(){return featuredVista},set time(v){t=v},set paused(v){paused=v},set attacks(v){shellsOn=v}};window.__wl = {')
   r.fulfill(body=source,content_type='text/html')
  page.route('**/prototype/',probe);page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120000);page.wait_for_function('window.__wl',timeout=120000)
  page.locator('#featuredTrips [data-journey-route="desert"]').click(timeout=120000);page.evaluate('window.__journeyFreeze=true;__journeyQA.paused=false')
  page.evaluate("window.__journeyPointer=(type,id,x,y)=>__journeyQA.renderer.domElement.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y,button:0}))")
  report={'runs':[]}
  if args.suite in ['combat','all']:
   for policy in ['eager','reactive','touring']:
    for route in ['desert','mountain','lake','silk','astana','charyn']:
     row=page.evaluate('''({route,policy,seconds})=>{
      const w=__wl,q=__journeyQA,emit=__journeyPointer;__journeySeed([...route+policy].reduce((a,c)=>a+c.charCodeAt(0),211));q.time=0;w.travelFeatured(route);q.paused=false;q.attacks=true;if(q.sfx.on)q.sfx.toggle();w.P.invuln=0;w.P.hull=3;
      for(let i=0;i<90;i++)q.updateVisuals(1/60);
      const config=policy==='eager'?{reaction:.18,draw:.36,recovery:.3,jitter:3}:policy==='reactive'?{reaction:.42,draw:.55,recovery:.45,jitter:10}:{reaction:.65,draw:.7,recovery:.6,jitter:14};
      const start=w.P.pos.clone(),shots=w.archery.shots,hits=w.archery.hits,grazes=w.P.grazes,origin={x:innerWidth*.17,y:innerHeight-48};let lane=0,lastCount=0,nextShot=0,draw=null,queued=null,dodgeAt=Infinity,minHull=3,maxOff=0,maxSpeedStep=0,oldSpeed=w.P.vel.length(),warnings=0,quiet=0,aborted=0,frames=0;
      emit('pointerdown',71,origin.x,origin.y);
      for(let i=0;i<seconds*20;i++){
       const now=i*.05,r=w.rideRoute(w.P.pos.x,w.P.pos.z,w.P.pos.y),right=new THREE.Vector3(-Math.cos(w.P.yaw),0,Math.sin(w.P.yaw)),offset=(w.P.pos.x-r.cx)*right.x+(w.P.pos.z-r.cz)*right.z;
       if(now>=dodgeAt){lane=lane>0?-6:6;dodgeAt=Infinity;}
       const steer=Math.max(-.7,Math.min(.7,(lane-offset)*.32));emit('pointermove',71,origin.x+steer*56,origin.y+(policy==='touring'&&now%23>19&&now%23<19.8?20:0));
       q.updateWind();const previous=w.P.pos.clone();for(let sub=0;sub<6;sub++)w.stepPhysics(1/120);
       q.updateEncounters(.05);q.updateThreat(.05);q.updateDrones(.05,previous);q.updateArchery(.05);q.updateVisuals(.05);if(i%4===0)w.loadStep();frames++;
       if(w.combat.encounter.event==='warning')warnings++;if(w.combat.encounter.phase==='scenic')quiet+=.05;
       const count=w.combat.bullets;if(count>lastCount+4&&dodgeAt===Infinity)dodgeAt=now+config.reaction;lastCount=count;
       if(draw){const u=Math.min(1,(now-draw.at)/config.draw);emit('pointermove',72,draw.x,draw.y+150*u);q.drawBowSight(.05);if(u>=1){emit('pointerup',72,draw.x,draw.y+150);draw=null;nextShot=now+config.recovery;}}
       else if(queued&&now>=queued.at){const target=q.bowTargets().find(t=>t.d===queued.d&&!t.hidden&&!t.reserved&&t.visible&&t.y<q.saddleScreen().y&&t.y+155<innerHeight-8);
        if(target){const jitter=Math.sin(i*1.7)*config.jitter;draw={x:target.x+jitter,y:target.y,at:now};emit('pointerdown',72,draw.x,draw.y);}else aborted++;queued=null;
       }else if(!queued&&now>=nextShot&&(policy!=='touring'||now%16>5&&now%16<12)){
        const t=q.bowTargets().find(t=>!t.hidden&&!t.reserved&&t.visible&&t.distance<355&&t.y<q.saddleScreen().y&&t.y+155<innerHeight-8);if(t)queued={d:t.d,at:now+config.reaction};
       }
       minHull=Math.min(minHull,w.P.hull);maxOff=Math.max(maxOff,w.rideRoute(w.P.pos.x,w.P.pos.z,w.P.pos.y).d);maxSpeedStep=Math.max(maxSpeedStep,Math.abs(w.P.vel.length()-oldSpeed));oldSpeed=w.P.vel.length();if(w.P.dead)break;
      }
      emit('pointercancel',71,origin.x,origin.y);if(draw)emit('pointercancel',72,draw.x,draw.y);q.attacks=false;q.clearDrones();
      return {route,policy,seconds:frames/20,shots:w.archery.shots-shots,hits:w.archery.hits-hits,grazes:w.P.grazes-grazes,warnings,quietSeconds:quiet,minHull,endHull:w.P.hull,dead:w.P.dead,maxOff,maxSpeedStep,travelled:w.P.pos.distanceTo(start),aborted,stuckPointer:w.archery.id!==null||w.inp.jx!==0||w.inp.jy!==0};
     }''',{'route':route,'policy':policy,'seconds':args.seconds})
     report['runs'].append(row);print('Ride:',json.dumps(row),flush=True)
   if not args.baseline:
    for row in report['runs']:
     assert not row['dead']and not row['stuckPointer']and row['travelled']>args.seconds*25 and row['maxOff']<18,row
     assert row['hits']>=3 and row['hits']/max(1,row['shots'])>.6,row
  if args.suite in ['exploration','all']:
   report['gaps']=page.evaluate('''()=>{
    const w=__wl,q=__journeyQA;q.attacks=false;q.paused=false;w.travelFeatured('desert');const rows=[];
    for(const style of ['city','station']){
     const mesh=q.vista.children.find(o=>o.userData.vista?.style===style);if(!mesh)throw Error('Missing exploration site '+style);
     const v=mesh.userData.vista,off=style==='city'?-57.5:-36,x=v.x+off*v.scale,y=w.heightAt(x,v.z)+1;
     w.P.pos.set(x,y,v.z-60*v.scale);w.rebuildAll();w.placeAt(x,v.z-60*v.scale,0,26);w.P.invuln=0;w.P.hull=3;w.P.dead=false;
     w.scene.updateMatrixWorld(true);const foot=v.y??w.heightAt(v.x,v.z),ray=new THREE.Raycaster(new THREE.Vector3(x,foot+3,v.z-60*v.scale),new THREE.Vector3(0,0,1),0,120*v.scale),hits=ray.intersectObject(mesh,false);
     const ghost=w.colliders.filter(c=>{const dx=(x-c.x)*c.c-(v.z-c.z)*c.s,dz=(x-c.x)*c.s+(v.z-c.z)*c.c;return Math.abs(dx)<c.hw&&Math.abs(dz)<c.hd&&c.bottom<foot+4&&c.top>foot+1;});
     const start=w.P.pos.clone();for(let i=0;i<240&&!w.P.dead;i++){w.stepPhysics(1/120);if(i%24===0)w.loadStep();}
     rows.push({style,visibleBlockers:hits.length,physicalBlockers:ghost.length,hull:w.P.hull,progress:w.P.pos.z-start.z,displacement:w.P.pos.distanceTo(start)});
    }return rows;
   }''');print('Exploration:',json.dumps(report['gaps']),flush=True)
   if not args.baseline:
    for row in report['gaps']:assert row['visibleBlockers']==0 and row['physicalBlockers']==0 and row['hull']==3 and row['progress']>30,row
  if args.suite in ['culture','all']:
   report['culture']=page.evaluate('''()=>{
    const w=__wl,q=__journeyQA;q.attacks=false;q.paused=false;w.travelFeatured('silk');
    const sites=q.vista.children.filter(o=>o.userData.culturalStop).map(o=>o.userData.culturalStop);
    if(sites.length<6||!['court','camp','orchard','well','windbreak'].every(k=>sites.some(s=>s.kind===k))||new Set(sites.map(s=>s.route)).size<4)throw Error('Cultural stops missing '+JSON.stringify(sites));
    return sites;
   }''');print('Culture:',json.dumps(report['culture']),flush=True)
   report['visits']=[]
   for kind in ['court','camp','orchard','well','windbreak']:
    if not any(v['kind']==kind for v in report['culture']):continue
    row=page.evaluate('''kind=>{
     const w=__wl,q=__journeyQA,emit=__journeyPointer,v=q.vista.children.find(o=>o.userData.culturalStop?.kind===kind).userData.culturalStop,c=Math.cos(v.yaw),s=Math.sin(v.yaw);
     w.P.pos.set(v.x-s*36,v.y+1,v.z-c*36);w.rebuildAll();w.placeAt(v.x-s*36,v.z-c*36,v.yaw,16);w.P.invuln=0;w.P.hull=3;w.P.dead=false;q.attacks=false;
     const origin={x:innerWidth*.17,y:innerHeight-48};emit('pointerdown',71,origin.x,origin.y);let maxOff=0,progress=-36;
     for(let i=0;i<120*8&&progress<32&&!w.P.dead;i++){
      const off=(w.P.pos.x-v.x)*c-(w.P.pos.z-v.z)*s,steer=Math.max(-.3,Math.min(.3,off*.22));emit('pointermove',71,origin.x+steer*56,origin.y);
      w.stepPhysics(1/120);if(i%6===0)q.updateVisuals(.05);if(i%24===0)w.loadStep();progress=(w.P.pos.x-v.x)*s+(w.P.pos.z-v.z)*c;maxOff=Math.max(maxOff,Math.abs(off));
     }
     emit('pointercancel',71,origin.x,origin.y);if(w.P.hull!==3||progress<30||maxOff>4)throw Error('Cultural passage blocked '+JSON.stringify({kind,progress,maxOff,hull:w.P.hull}));
     w.placeAt(v.x,v.z,v.yaw,0);w.P.braking=true;w.P.vel.set(0,0,0);q.attacks=true;Object.assign(w.combat.encounter,{phase:'scenic',elapsed:5,duration:12,blocked:false,openingWait:0});
     for(let i=0;i<60;i++)q.updateEncounters(.05);const held=w.combat.encounter.elapsed;if(held!==5)throw Error('Braked cultural inspection starts an attack '+held);
     w.P.braking=false;q.updateEncounters(.1);if(w.combat.encounter.elapsed<=held)throw Error('Inspection does not resume');
     w.P.braking=true;w.spawnF('assault');Object.assign(w.combat.encounter,{phase:'combat',elapsed:3,duration:32});q.updateEncounters(.1);if(w.combat.encounter.elapsed<3.09)throw Error('Inspection pauses active combat');
     q.attacks=false;q.clearDrones();w.P.braking=false;q.updatePalette(0,true);for(let i=0;i<90;i++)q.updateVisuals(1/60);
     const camera=q.camera;camera.position.set(v.x+c*22-s*29,v.y+12,v.z-s*22-c*29);camera.lookAt(v.x,v.y+2.8,v.z);
     document.querySelector('#hint').hidden=true;document.querySelector('#toast').classList.remove('on');q.renderer.render(w.scene,camera);
     if(q.renderer.info.programs.some(p=>p.diagnostics?.runnable===false))throw Error('Regional scenery shader failed');return {kind,route:v.route,progress,maxOff,hull:w.P.hull,inspectionElapsed:held,parts:v.parts,terrainSpan:v.terrainSpan};
    }''',kind);report['visits'].append(row);print('Visit:',json.dumps(row),flush=True);page.screenshot(path=str(args.out/(kind+'.png')))
  assert not errors,errors;report['pageErrors']=errors;(args.out/'result.json').write_text(json.dumps(report,indent=2));browser.close();print('PASS: repeated native journeys and visible/physical exploration corridors.'if not args.baseline else 'Baseline report recorded.',flush=True)
finally:server.shutdown();server.server_close()
