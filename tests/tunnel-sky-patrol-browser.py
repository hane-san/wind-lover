"""Audit every Osh shelter segment, lining seams, native skies and six moving patrol profiles."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--webgl1',action='store_true');parser.add_argument('--three',type=Path,required=True);parser.add_argument('--browser',default='/usr/bin/chromium');parser.add_argument('--out',type=Path,default=Path('/tmp/tunnel-sky-patrol-qa'))
args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True);root=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright()as p:
  browser=p.chromium.launch(executable_path=args.browser,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
  page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text)if m.type=='error'and'WebGLProgram'in m.text else None)
  page.route('**/three.min.js*',lambda r:r.fulfill(path=str(args.three),content_type='application/javascript'));page.route('https://fonts.googleapis.com/**',lambda r:r.abort())
  page.add_init_script("localStorage.setItem('windlover.shells','false');localStorage.setItem('windlover.journey-music.v1.enabled','false')")
  def probe(r):
   source=(root/'prototype/index.html').read_text().replace('function frame(now) {','function frame(now) {if(window.__liningFreeze){requestAnimationFrame(frame);return;}').replace('window.__wl = {','window.__liningQA={cover:projectileCover,renderer,camera,tunnelLiningMat,skyMat,updatePalette,updateVisuals,featuredWalls,clearEnemyBody,clearDrones,slotOf,bowTargets,updateDrones,get time(){return t},set time(v){t=v},set paused(v){paused=v}};window.__wl = {')
   if args.webgl1:
    source=source.replace("const renderer = new THREE.WebGLRenderer({ antialias: !LOWQ, powerPreference: 'high-performance' });", "const liningCanvas=document.createElement('canvas');const renderer=new THREE.WebGLRenderer({canvas:liningCanvas,context:liningCanvas.getContext('webgl',{antialias:!LOWQ})});")
   r.fulfill(body=source,content_type='text/html')
  page.route('**/prototype/',probe);page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120000);page.wait_for_function('window.__wl',timeout=120000)
  page.locator('#featuredTrips [data-journey-route="mountain"]').click(timeout=120000);page.evaluate('window.__liningFreeze=true;__liningQA.paused=true')
  report={'webgl2':page.evaluate('__liningQA.renderer.capabilities.isWebGL2')}
  assert report['webgl2']!=args.webgl1
  report['lining']=page.evaluate('''()=>{
   const w=__wl,q=__liningQA,path=w.tours.paths.find(p=>p.id==='mountain');let key=null,rayChecks=0,solid=0,open=0,triangles=0;const visited=new Set(),seen=new Set();
   const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0);
   for(const seg of path.segments){if(!w.tours.tunnel((seg.a.x+seg.b.x)/2))continue;
    const mid=w.tours.at(path,seg.s+seg.length*.5),next=Math.floor(mid.x/480)+','+Math.floor(mid.z/480);
    if(next!==key){w.P.pos.set(mid.x,mid.y+1.14,mid.z);w.rebuildAll();w.scene.updateMatrixWorld(true);key=next;}
    const meshes=[];w.scene.traverse(o=>{if(o.userData.surface==='tunnel-lining')meshes.push(o)});
    const liveKeys=new Set();for(const mesh of meshes){visited.add(mesh.uuid);
     const p=mesh.geometry.attributes.position.array,n=mesh.geometry.attributes.normal.array;
     for(const v of p)if(!Number.isFinite(v))throw Error('Invalid lining vertex');for(const v of n)if(!Number.isFinite(v))throw Error('Invalid lining normal');
     for(let i=0;i<p.length;i+=9){const points=[];for(let j=0;j<9;j+=3)points.push([p[i+j],p[i+j+1],p[i+j+2]].map(v=>v.toFixed(4)).join(','));
      const id=points.sort().join('|');if(liveKeys.has(id))throw Error('Duplicate published lining triangle');liveKeys.add(id);if(seen.has(id))continue;seen.add(id);triangles++;
     }
    }
    for(const u of [.06,.5,.94])for(const off of [-seg.half*.6,0,seg.half*.6]){
     const p=w.tours.at(path,seg.s+seg.length*u),x=p.x-seg.tz*off,z=p.z+seg.tx*off;
     ray.set(new THREE.Vector3(x,p.y+3,z),up);ray.near=0;ray.far=40;
     const hits=ray.intersectObjects(meshes,false).filter(h=>h.point.y>p.y+20&&h.point.y<p.y+31),expected=w.tours.covered(seg,off);
     if(Boolean(hits.length)!==expected)throw Error('Rendered roof and shelter disagree '+JSON.stringify({s:p.s,x,z,off,expected,hits:hits.map(h=>h.point.y)}));
     if(expected){solid++;q.cover.set(w.colliders);if(!Number.isFinite(q.cover.fraction(ray.ray.origin,hits[0].point.clone().addScaledVector(up,.2))))throw Error('Visible roof does not stop a projectile');if(Math.abs(hits[0].point.y-p.y-26.05)>.4)throw Error('Ceiling follows a different road slope');}else open++;rayChecks++;
    }
   }
   if(open<100||solid<20)throw Error('Missing daylight/roof audit');return {segments:path.segments.filter(s=>w.tours.tunnel((s.a.x+s.b.x)/2)).length,rayChecks,solid,open,uniqueTriangles:triangles};
  }''');print('Lining:',json.dumps(report['lining']),flush=True)
  # Real material close views in both directions, including several segment boundaries.
  report['views']=[]
  for width,height in [(390,844),(844,390)]:
   page.set_viewport_size({'width':width,'height':height})
   for name,x,direction in [('gallery',35600,1),('tunnel',36810,1),('tunnel-reverse',36810,-1)]:
    row=page.evaluate('''({x,direction})=>{
     const w=__wl,q=__liningQA,path=w.tours.paths.find(p=>p.id==='mountain'),seg=path.segments.reduce((a,b)=>Math.abs(a.a.x-x)<Math.abs(b.a.x-x)?a:b),p=w.tours.at(path,seg.s+seg.length*.5);
     w.P.pos.set(p.x,p.y+1.14,p.z);w.rebuildAll();w.placeAt(p.x,p.z,Math.atan2(p.tx*direction,p.tz*direction),26);w.P.inTunnel=false;q.featuredWalls();q.updatePalette(0,true);for(let i=0;i<80;i++)q.updateVisuals(1/60);
     document.querySelector('#hint').hidden=true;document.querySelector('#toast').classList.remove('on');q.renderer.render(w.scene,q.camera);
     const programs=q.renderer.info.programs,gl=q.renderer.getContext(),lining=programs.filter(p=>gl.getShaderSource(p.fragmentShader)?.includes('wlLiningPosition'));
     if(!lining.length||programs.some(p=>p.diagnostics?.runnable===false))throw Error('Lining shader failed');
     for(const p of lining){const shader=gl.getShaderSource(p.fragmentShader);if(shader.includes('#define USE_MAP')||!shader.includes('lp.y/3.2'))throw Error('Lining unexpectedly depends on image UVs');}
     return {x:p.x,mode:w.tours.tunnel(p.x),direction,sheltered:w.P.inTunnel,liningPrograms:lining.length,cameraHeight:q.camera.position.y-p.y};
    }''',{'x':x,'direction':direction});row.update({'name':name,'width':width,'height':height});report['views'].append(row);page.screenshot(path=str(args.out/(name+'-'+str(width)+'.png')))
  page.set_viewport_size({'width':390,'height':844})
  report['skies']=[]
  for route in ['desert','mountain','lake','silk','astana','charyn']:
   samples=page.evaluate('''route=>{
    const w=__wl,q=__liningQA;w.travelFeatured(route);q.paused=true;const samples=[];
    for(const clock of [0,95,190]){q.time=clock;q.updatePalette(0,true);q.updateVisuals(0);q.renderer.render(w.scene,q.camera);samples.push({clock,top:q.skyMat.uniforms.top.value.toArray(),horizon:q.skyMat.uniforms.hor.value.toArray(),cover:q.skyMat.uniforms.cloudCover.value,form:q.skyMat.uniforms.cloudForm.value,stars:q.skyMat.uniforms.stars.value});}
    if(['lake','mountain','silk'].includes(route)){
     const houses=w.colliders.filter(c=>c.hamlet===route);
     if(!houses.length)throw Error('Missing roadside houses on '+route);
     for(const c of houses){
       if(w.tours.candidates(c.x,c.z).some(r=>r.d<r.half+Math.hypot(c.hw,c.hd)+10))throw Error('House in riding corridor');
       for(const i of [-c.hw,c.hw])for(const j of [-c.hd,c.hd]){
         const h=w.heightAt(c.x+i*c.c+j*c.s,c.z-i*c.s+j*c.c);
         if(!(c.bottom<h&&h<c.top-3))throw Error('Unseated house on '+route);
       }
     }
    }
    if(route==='lake'||route==='mountain'){
     const trees=w.colliders.filter(c=>c.grove);
     if(!trees.length)throw Error('Missing grove on '+route);
     for(const c of trees){
       if(w.tours.candidates(c.x,c.z).some(r=>r.d<r.half+15))throw Error('Tree in riding corridor');
     }
     w.scene.traverse(o=>{
       if(['highland-grove','wayside'].includes(o.userData.surface)&&
          !o.geometry.attributes.position.array.every(Number.isFinite))throw Error('Non-finite vegetation');
     });
    }
    if(samples.some(s=>s.cover<.1||s.cover>.65||s.stars>0))throw Error('Invalid daytime departure sky');q.time=95;q.updatePalette(0,true);q.updateVisuals(0);q.renderer.render(w.scene,q.camera);return samples;
   }''',route);report['skies'].append({'route':route,'samples':samples});page.screenshot(path=str(args.out/(route+'-sky.png')))
  report['shore']=[]
  for phase,name in [(0,'morning'),(.47,'sunset'),(1,'stars')]:
   row=page.evaluate('''phase=>{
    const w=__wl,q=__liningQA;
    if(!phase){
     w.travelFeatured('lake');const path=w.tours.paths.find(p=>p.id==='lake'),a=w.tours.at(path,path.length*.09);
     w.P.pos.set(a.x,a.y+1.14,a.z);w.rebuildAll();w.placeAt(a.x,a.z,Math.atan2(a.tx,a.tz),31);
     for(let i=0;i<90;i++)q.updateVisuals(1/60);
    }
    w.lakeJourney.evening=phase;q.updatePalette(0,true);q.updateVisuals(0);
    const water=w.scene.children.filter(o=>o.visible&&o.userData.surface==='issyk-kul');
    if(water.length!==1)throw Error('Expected a single continuous lake surface');
    for(const key of ['clock','hor','sunDir','evening','night','grain']){
     if(water[0].material.uniforms[key]!==q.skyMat.uniforms[key])throw Error('Sky and lake lost synchronisation '+key);
    }
    const u=q.skyMat.uniforms,stars=u.stars.value,cloud=u.cloudColour.value.toArray();
    if(phase===1&&(stars<.99||Math.max(...cloud)>.25))throw Error('Night clouds override the lake stars');
    if(phase===.47&&(u.evening.value<.9||u.night.value>.01))throw Error('Sunset missing at the westward shore');
    q.renderer.render(w.scene,q.camera);
    if(q.renderer.info.programs.some(p=>p.diagnostics?.runnable===false))throw Error('Broken sky or lake shader');
    return {phase,stars,cloud,evening:u.evening.value,night:u.night.value};
   }''',phase)
   report['shore'].append(row);page.screenshot(path=str(args.out/('lake-'+name+'.png')))
  report['lakeNight']=report['shore'][-1]
  report['profiles']=[]
  for width,height in [(390,844),(844,390),(320,568)]:
   page.set_viewport_size({'width':width,'height':height})
   rows=page.evaluate('''()=>{
   const w=__wl,q=__liningQA;w.travelFeatured('mountain');q.paused=true;const rows=[];
   for(let cycle=0;cycle<6;cycle++){
    q.clearDrones();w.combat.encounter.cycle=cycle;w.spawnF('assault');const f=w.forms.find(f=>f.mode==='assault'),forward=new THREE.Vector3(Math.sin(w.P.yaw),0,Math.cos(w.P.yaw));
    f.pos.copy(w.P.pos).addScaledVector(forward,310);f.pos.y=w.P.pos.y+f.score.altitude;f.ahead=310;f.vel.copy(w.P.vel);
    for(const d of f.drones)if(!d.sentry&&!d.sweeper){const p=q.slotOf(f,d.slot,new THREE.Vector3(),0);d.set(f.pos.x-forward.z*p.x+forward.x*p.z,f.pos.y+p.y,f.pos.z+forward.x*p.x+forward.z*p.z);q.clearEnemyBody(d);}
    for(let i=0;i<80;i++)q.updateVisuals(1/60);
    const targets=q.bowTargets().filter(t=>t.visible&&!t.hidden),a=q.slotOf(f,0,new THREE.Vector3(),0),b=q.slotOf(f,0,new THREE.Vector3(),1);
    if(targets.length<2||a.distanceTo(b)<.2||a.distanceTo(b)>4)throw Error('Unplayable patrol motion '+f.score.profile+' '+targets.length);
    rows.push({cycle,profile:f.score.profile,visibleTargets:targets.length,motionPerSecond:a.distanceTo(b),closing:f.score.closing});
   }
   if(new Set(rows.map(r=>r.profile)).size!==6)throw Error('Patrols repeat a single profile');q.clearDrones();return rows;
  }''');report['profiles'].extend([dict(row,width=width,height=height)for row in rows]);print('Profiles:',json.dumps(rows),flush=True)
  assert not errors,errors;report['pageErrors']=errors;(args.out/'result.json').write_text(json.dumps(report,indent=2));browser.close();print('PASS: all shelter panels, native lining shaders, both orientations, regional skies and six moving patrols.',flush=True)
finally:server.shutdown();server.server_close()
