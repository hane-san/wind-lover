"""Check rendered Central Asian road edges and the live coarse/detail shader mask."""
import argparse, functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--three',type=Path,required=True)
parser.add_argument('--browser',default='/usr/bin/chromium')
parser.add_argument('--out',type=Path,default=Path('/tmp/central-surface-qa'))
args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=args.browser,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
  report={'views':[],'masks':[]};errors=[]
  for mobile in [True,False]:
   page=browser.new_page(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 720},is_mobile=mobile,has_touch=mobile)
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda m:errors.append(m.text)if m.type=='error' and 'WebGLProgram' in m.text else None)
   page.route('**/three.min.js*',lambda r:r.fulfill(path=str(args.three),content_type='application/javascript'))
   page.route('https://fonts.googleapis.com/**',lambda r:r.abort())
   page.add_init_script("localStorage.setItem('windlover.shells','false');localStorage.setItem('windlover.journey-music.v1.enabled','false')")
   def probe(r):
    source=(root/'prototype/index.html').read_text().replace('function frame(now) {','function frame(now) {if(window.__surfaceFreeze){requestAnimationFrame(frame);return;}').replace('window.__wl = {','window.__surfaceQA={renderer,camera,detailFootprint,farMat,farLineMat,SEGS,updatePalette,updateVisuals};window.__wl = {')
    r.fulfill(body=source,content_type='text/html')
   page.route('**/prototype/',probe);page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120000)
   page.wait_for_function('window.__wl',timeout=120000)
   page.locator('#featuredTrips [data-journey-route="desert"]').click(timeout=120000)
   page.evaluate('window.__surfaceFreeze=true')
   sites=[('mountain',2682.20),('charyn',29095.05),('lake',13600),('lake-pass',9000),('desert-roam',1200),('silk',1200),('astana',1200)]
   for route,s in sites:
    row=page.evaluate('''({route,s})=>{
     const w=__wl,q=__surfaceQA,p=w.tours.at(route,s),path=w.tours.paths.find(p=>p.id===route);
     w.P.pos.set(p.x,p.y+1,p.z);w.rebuildAll();w.placeAt(p.x,p.z,Math.atan2(p.tx,p.tz),24);q.updatePalette(0,true);q.updateVisuals(0);w.scene.updateMatrixWorld(true);document.querySelector('#hint').hidden=true;document.querySelector('#toast').classList.remove('on');
     const roads=[],terrain=[];w.scene.traverse(o=>{if(o.userData.surface==='featured-road')roads.push(o);if(o.userData.surface==='terrain')terrain.push(o)});
     const seg=path.segments.find(v=>p.s>=v.s&&p.s<=v.s+v.length),clearances=[];
     for(const off of [-seg.half+.5,-seg.half*.5,0,seg.half*.5,seg.half-.5]){
      const x=p.x-p.tz*off,z=p.z+p.tx*off,ray=new THREE.Raycaster(new THREE.Vector3(x,p.y+200,z),new THREE.Vector3(0,-1,0),0,500);
      const road=ray.intersectObjects(roads,false).filter(h=>Math.abs(h.point.y-p.y)<3)[0],ground=ray.intersectObjects(terrain,false)[0];
      if(!road||!ground)throw Error('Missing rendered surface '+JSON.stringify({route,s,off}));
      const clearance=road.point.y-ground.point.y;if(clearance<.10)throw Error('Terrain protrudes through road '+JSON.stringify({route,s,off,clearance}));clearances.push(clearance);
     }
     for(const key of w.chunks.keys()){const [x,z]=key.split(',').map(Number);if(!q.detailFootprint.footprint.contains((x+.5)*480,(z+.5)*480))throw Error('Unmasked published chunk '+key);}
     q.camera.position.set(p.x-p.tx*35,p.y+15,p.z-p.tz*35);q.camera.lookAt(p.x+p.tx*140,p.y+8,p.z+p.tz*140);q.renderer.render(w.scene,q.camera);
     return {route,s,segments:q.SEGS,minClearance:Math.min(...clearances),lanes:clearances.length,publishedChunks:w.chunks.size};
    }''',{'route':route,'s':s})
    row['mobile']=mobile;report['views'].append(row);print('Surface:',json.dumps(row),flush=True)
    if route in ['mountain','charyn','lake']:page.screenshot(path=str(args.out/(route+('-mobile' if mobile else '-desktop')+'.png')))
   report['masks'].append(page.evaluate('''()=>{
    const q=__surfaceQA,w=__wl,r=q.renderer,mask=q.detailFootprint,target=new THREE.WebGLRenderTarget(32,32),scene=new THREE.Scene(),cam=new THREE.OrthographicCamera(-480,480,480,-480,1,200);
    cam.up.set(0,0,-1);const geometry=new THREE.PlaneGeometry(960,960).rotateX(-Math.PI/2),colours=new Float32Array(geometry.attributes.position.count*3).fill(1);geometry.setAttribute('color',new THREE.BufferAttribute(colours,3));
    const mesh=new THREE.Mesh(geometry,q.farMat);scene.add(mesh,new THREE.AmbientLight(0xffffff));const pixel=new Uint8Array(4),saved=r.getClearColor(new THREE.Color()),alpha=r.getClearAlpha(),originalTarget=r.getRenderTarget();let checked=0;
    try{
     r.setClearColor(0,1);r.setRenderTarget(target);
     for(const material of [q.farMat,q.farLineMat])for(const state of [{keys:['0,0','1,0','1,1'],x:0,z:0},{keys:['0,1'],x:0,z:0},{keys:['18,-9'],x:18,z:-9}]){
      mask.update(state.keys);const version=mask.texture.version;if(mask.update(state.keys)||mask.texture.version!==version)throw Error('Unchanged mask uploads again');
      mesh.material=material;mesh.position.set(state.x*480+480,0,state.z*480+480);cam.position.set(mesh.position.x,100,mesh.position.z);cam.lookAt(mesh.position.x,0,mesh.position.z);cam.updateMatrixWorld();r.render(scene,cam);
      for(let x=0;x<2;x++)for(let z=0;z<2;z++){
       const world=new THREE.Vector3((state.x+x+.5)*480,0,(state.z+z+.5)*480),screen=world.clone().project(cam),px=Math.floor((screen.x+1)*16),py=Math.floor((screen.y+1)*16);r.readRenderTargetPixels(target,px,py,1,1,pixel);
       const hidden=mask.footprint.contains(world.x,world.z),black=pixel[0]+pixel[1]+pixel[2]<6;
       if(hidden!==black)throw Error('Actual coarse shader mask mismatch '+JSON.stringify({state,x,z,pixel:[...pixel],hidden}));checked++;
      }
     }
    }finally{mask.update(w.chunks);r.setRenderTarget(originalTarget);r.setClearColor(saved,alpha);target.dispose();geometry.dispose();}
    const failed=r.info.programs.filter(p=>p.diagnostics?.runnable===false);if(failed.length)throw Error('Shader compilation failed');return {checkedPixels:checked,shaderPrograms:r.info.programs.length,publishedChunks:mask.footprint.count};
   }'''));print('Mask:',json.dumps(report['masks'][-1]),flush=True);page.close()
  assert not errors,errors;report['pageErrors']=errors
  (args.out/'result.json').write_text(json.dumps(report,indent=2));browser.close();print('PASS: rendered road edges and live add/remove/origin-shift masks on mobile and desktop.',flush=True)
finally:server.shutdown();server.server_close()
