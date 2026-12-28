"""Verify published bytes, then exercise the published atlas and native controls."""
import argparse, concurrent.futures, json, mimetypes, subprocess, urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--commit',required=True)
parser.add_argument('--three',type=Path,required=True)
parser.add_argument('--browser',default='/usr/bin/chromium')
parser.add_argument('--base',default='https://hane-san.github.io/wind-lover/')
parser.add_argument('--out',type=Path,default=Path('/tmp/published-atmosphere-qa'))
args=parser.parse_args();root=Path(__file__).resolve().parents[1];args.out.mkdir(parents=True,exist_ok=True)
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()==args.commit
files=['index.html','prototype/index.html','docs/ISLAND-CROSSING.md','docs/FREE-REINS-AND-REGIONAL-SKIES.md','docs/CENTRAL-ASIA-POLISH.md','docs/TUNNELS-SKIES-AND-PATROLS.md','docs/CULTURAL-DETOURS-AND-RIDING.md']+[str(p.relative_to(root)) for folder,pattern in [('world','*.js'),('music','*.mjs'),('assets/music/quiet','*.ogg')] for p in sorted((root/folder).glob(pattern))]
def download(rel):
 data=subprocess.check_output(['curl','-fLsS','--retry','2',args.base+rel+'?verify='+args.commit])
 assert data==(root/rel).read_bytes(),'Published bytes differ: '+rel
 return rel,data
with concurrent.futures.ThreadPoolExecutor(max_workers=8)as pool:cache=dict(pool.map(download,files))
errors=[]
with sync_playwright()as p:
 browser=p.chromium.launch(executable_path=args.browser,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
 page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text)if m.type=='error'and'WebGLProgram'in m.text else None)
 page.add_init_script("localStorage.setItem('windlover.shells','false')")
 page.route('**/three.min.js*',lambda r:r.fulfill(path=str(args.three),content_type='application/javascript'))
 page.route('https://fonts.googleapis.com/**',lambda r:r.abort())
 def route(r):
  prefix=urllib.parse.urlsplit(args.base).path
  rel=urllib.parse.unquote(urllib.parse.urlsplit(r.request.url).path).removeprefix(prefix)
  if not rel or rel.endswith('/'):rel+='index.html'
  if rel not in cache:errors.append('Unexpected published dependency '+rel);r.abort();return
  mime='application/javascript'if rel.endswith(('.js','.mjs'))else mimetypes.guess_type(rel)[0]or'application/octet-stream'
  r.fulfill(body=cache[rel],content_type=mime)
 # Serve only bytes already fetched and verified from the public site, keeping the actual URL.
 page.route(args.base+'**',route);page.goto(args.base+'?verify='+args.commit,timeout=120000)
 page.wait_for_function('window.__wl&&window.__wlMusic',timeout=120000)
 page.locator('#realmWarp').click(timeout=120000)
 page.wait_for_function("__wl.realm==='monsoon'&&__wlMusic.state.status==='playing'",timeout=60000)
 assert page.evaluate('__wl.S.maxSpeed===38&&__wl.S.cruise===22&&__wl.combat.hitRadius===.32&&__wl.monsoon.path.length>45000&&__wl.monsoon.plots.length===84&&__wl.monsoon.path.segments[0].half===34')
 assert page.locator('#musicTrack option').count()==54
 visited=[]
 for zone in page.evaluate('__wl.monsoon.zones.map(z=>z.id)'):
  page.locator('#btnMenu').click();page.locator('#monsoonStops').evaluate('(e)=>e.open=true')
  page.locator('[data-monsoon-zone="'+zone+'"]').click()
  page.wait_for_function('zone=>__wl.monsoon.stage(__wl.P.pos.x,__wl.P.pos.z).id===zone',arg=zone)
  visited.append(zone)
  if zone=='edo':page.wait_for_function("__wl.scene.children.some(o=>o.userData.sceneryKind==='regional-birds'&&o.visible&&o.count<=48&&o.userData.birds?.crow>=13)",timeout=15000)
  if zone=='okinawa':page.wait_for_function("__wl.scene.children.some(o=>o.userData.sceneryKind==='regional-birds'&&o.visible&&o.userData.birds?.gull>=11)",timeout=15000)
 page.locator('#btnMenu').click();page.locator('#monsoonStops').evaluate('(e)=>e.open=true')
 assert page.locator('#atlasMap [data-atlas-warp]').count()==16
 page.locator('[data-atlas-warp="hagiang"]').focus();page.keyboard.press('Enter')
 page.wait_for_function("__wl.monsoon.stage(__wl.P.pos.x,__wl.P.pos.z).id==='hagiang'")
 assert page.evaluate('!__wl.inp.jumpHeld&&!__wl.inp.keys.Enter')
 page.keyboard.down('d');assert page.evaluate('__wl.inp.kx===1')
 page.keyboard.up('d');assert page.evaluate('__wl.inp.kx===0')
 page.locator('#btnMenu').click();page.locator('#realmWarp2').click()
 page.wait_for_function("__wl.realm==='central'&&__wlMusic.state.status==='playing'",timeout=60000)
 page.wait_for_function("__wl.scene.children.some(o=>o.userData.sceneryKind==='regional-birds'&&!o.visible)")
 assert page.evaluate('__wl.featured==="desert"&&__wl.P.hull===3&&!__wlMusic.inspect().ownContext')
 distance=page.evaluate('__wl.P.dist');page.wait_for_function('d=>__wl.P.dist>d+2',arg=distance,timeout=60000)
 central=[]
 for route in ['desert','mountain','lake','silk','astana','charyn']:
  page.locator('#btnMenu').click();page.locator('#featuredTrips2 [data-journey-route="'+route+'"]').click(timeout=120000)
  page.wait_for_function("id=>__wl.realm==='central'&&__wl.featured===id&&__wl.P.grounded&&__wl.P.hull===3&&__wlMusic.state.status==='playing'",arg=route,timeout=60000)
  distance=page.evaluate('__wl.P.dist');page.wait_for_function('d=>__wl.P.dist>d+1',arg=distance,timeout=60000)
  if route=='lake':
   assert page.evaluate("typeof WindPanorama?.weave==='function'&&__wl.scene.children.filter(o=>o.visible&&o.userData.surface==='issyk-kul').length===1")
  central.append(route)
 assert page.evaluate("typeof __wl.guidance.fork==='function'&&Object.keys(WindPassage.places).length===6&&__wl.scene.getObjectByName('central-passage').instanceColor.count>=12")
 page.locator('#btnMenu').click()
 assert page.locator('#passages li').count()==6
 assert page.locator('#passages .site').count()==10
 assert page.evaluate("typeof WindWarden.create==='function'&&new Set(WindRelics.sites.map(s=>s.kind)).size===10")
 page.locator('#menuSheet [data-ride=tour]').click()
 page.locator('#journeyLog summary').click()
 page.locator('#passages .site').filter(has_text='七頭の牡牛').click()
 page.wait_for_function("__wl.featured==='lake'&&document.querySelector('#bowSight').hidden&&__wl.P.grounded",timeout=60000)
 assert page.evaluate("__wl.colliders.some(c=>c.relic==='bulls')&&!__wl.forms.some(f=>!f.peace)")
 page.locator('#btnMenu').click()
 page.locator('#journeyLog summary').click()
 page.locator('#menuClose').click()
 assert page.evaluate("Number.isFinite(__wl.archery.wind)&&new Set(['desert','mountain','lake','silk','astana','charyn'].map(r=>WindPatrolScore.phrase(r)[0])).size===6")
 assert page.evaluate("typeof WindProjectileCover?.create==='function'&&typeof WindTerrainMask?.create==='function'&&typeof __wl.guidance.surface==='function'")
 culture_sites=page.evaluate("__wl.culturalStops.map(s=>({id:s.id,kind:s.kind,x:s.x,y:s.y,z:s.z,yaw:s.yaw}))")
 assert len(culture_sites)>=6 and len({s['kind'] for s in culture_sites})==5
 cultural_visits=[]
 for site in culture_sites:
  page.evaluate('''site=>{
   const w=__wl,c=Math.cos(site.yaw),s=Math.sin(site.yaw);
   w.P.pos.set(site.x-s*36,site.y+1,site.z-c*36);w.rebuildAll();w.placeAt(site.x-s*36,site.z-c*36,site.yaw,16);
   window.__publicVisit={...site,maxOff:0,progress:-36};
   const emit=(type,x,y)=>document.querySelector('#app canvas').dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:71,pointerType:'touch',clientX:x,clientY:y,button:0}));
   const origin={x:innerWidth*.17,y:innerHeight-48};window.__publicVisit.emit=emit;window.__publicVisit.origin=origin;emit('pointerdown',origin.x,origin.y);
   window.__publicVisit.timer=setInterval(()=>{
    const v=window.__publicVisit,c=Math.cos(v.yaw),s=Math.sin(v.yaw),off=(w.P.pos.x-v.x)*c-(w.P.pos.z-v.z)*s;
    v.maxOff=Math.max(v.maxOff,Math.abs(off));v.progress=(w.P.pos.x-v.x)*s+(w.P.pos.z-v.z)*c;
    emit('pointermove',origin.x+Math.max(-.3,Math.min(.3,off*.22))*56,origin.y);
   },50);
  }''',site)
  try:
   page.wait_for_function('__publicVisit.progress>32||__wl.P.dead',timeout=30000)
   visit=page.evaluate("({id:__publicVisit.id,kind:__publicVisit.kind,progress:__publicVisit.progress,maxOff:__publicVisit.maxOff,hull:__wl.P.hull,dead:__wl.P.dead})")
   assert visit['hull']==3 and not visit['dead'] and visit['progress']>32 and visit['maxOff']<4,visit
   cultural_visits.append(visit)
  finally:
   page.evaluate("()=>{const v=__publicVisit;clearInterval(v.timer);v.emit('pointercancel',v.origin.x,v.origin.y);delete window.__publicVisit}")
 assert page.evaluate("typeof WindRegionalCulture.resting==='function'")
 page.evaluate('''()=>{const w=__wl;w.travelFeatured('mountain');const path=w.tours.paths.find(p=>p.id==='mountain'),seg=path.segments.find(s=>w.tours.tunnel((s.a.x+s.b.x)/2)==='tunnel'),p=w.tours.at(path,seg.s+seg.length*.5);w.P.pos.set(p.x,p.y+1.14,p.z);w.rebuildAll();w.placeAt(p.x,p.z,Math.atan2(p.tx,p.tz),24);}''')
 page.wait_for_function('__wl.P.inTunnel',timeout=60000)
 distance=page.evaluate('__wl.P.dist');page.wait_for_function('d=>__wl.P.dist>d+1',arg=distance,timeout=60000)
 assert page.evaluate("(()=>{let n=0;__wl.scene.traverse(o=>{if(o.userData.surface==='tunnel-lining'&&o.material.extensions?.derivatives)n++});return n>0})()")
 signatures=page.evaluate("Array.from({length:6},(_,cycle)=>WindPatrolScore.plan(cycle,true,.46,'mountain',true).profile)")
 assert len(set(signatures))==6
 page.locator('#btnMenu').click()
 page.locator('#bayTrip2').click(timeout=60000)
 page.wait_for_function("__wl.realm==='monsoon'&&__wl.P.grounded&&!__wl.P.inTunnel&&__wl.musicRegion()==='monsoon-bay'",timeout=60000)
 assert page.locator('#bayChoices button').count()==6
 page.locator('#btnMenu').click()
 page.locator('[data-bay-stop=bridge]').click()
 page.wait_for_function("__wl.P.pos.y>36&&__wl.P.grounded&&__wl.chunks.size===0",timeout=60000)
 bay=page.evaluate('''()=>{
   const w=__wl,b=w.tokyo,layers=new Set();
   w.scene.traverse(o=>{if(o.userData.tokyo)layers.add(o.userData.tokyo)});
   const r=w.rideRoute(w.P.pos.x,w.P.pos.z,w.P.pos.y);
   return {length:b.path.length,layers:[...layers],quiet:b.quiet(r.s),route:r.path.id};
 }''')
 assert bay['quiet'] and bay['route']=='tokyo-bay' and 14900<bay['length']<14950,bay
 assert {'tide','causeway','landmarks','skyline','beacons','sign'}.issubset(bay['layers']),bay
 page.locator('#btnMenu').click()
 page.locator('#bayStops [data-crossing=crossing]').click(timeout=60000)
 page.wait_for_function("__wl.musicRegion()==='monsoon-crossing'&&__wlMusic.inspect().playingTrack==='windward-span'&&__wlMusic.inspect().voices===1",timeout=60000)
 page.wait_for_function("__wl.realm==='monsoon'&&__wl.tours.nearest(__wl.P.pos.x,__wl.P.pos.z).path?.id==='atlas-crossing'&&__wl.monsoon.atlas.bridge.length>4500",timeout=60000)
 page.locator('#btnMenu').click()
 page.locator('#realmWarp2').click(timeout=60000)
 page.wait_for_function("__wl.realm==='central'&&__wl.featured==='mountain'&&__wl.chunks.size>0",timeout=60000)
 assert not errors,errors
 report={'commit':args.commit,'base':args.base,'verifiedPublishedFiles':len(cache),'recordings':len([s for s in cache if s.endswith('.ogg')]),'bridgeTheme':'windward-span','fourteenStops':visited,'sixCentralDepartures':central,'tokyoBay':bay,'tunnelLiningRendered':True,'culturalCourtVisited':True,'nativeCulturalVisits':cultural_visits,'patrolSignatures':signatures,'crowsAndGullsRendered':True,'nativeMapKeyboardAndReins':True,'returnedToOriginalJourney':True,'defaultOnMusic':page.evaluate('__wlMusic.state.enabled'),'pageErrors':errors}
 (args.out/'result.json').write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True);browser.close()
