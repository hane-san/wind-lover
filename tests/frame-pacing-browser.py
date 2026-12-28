"""Measure ride updates separately from drawing and count submitted triangles."""

import argparse
import functools
import http.server
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

project = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--browser', default='/usr/bin/chromium')
parser.add_argument('--three', type=Path, required=True)
parser.add_argument('--out', type=Path, default=Path('/tmp/frame-qa'))
parser.add_argument('--root', type=Path, default=project, help='Optional earlier checkout for comparison')
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
root = args.root.resolve()


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def probe(route):
    source = (root / 'prototype/index.html').read_text()
    # The harness drives the clock. Never let a real frame advance the same ride.
    source = source.replace('function frame(now) {', 'function frame(now) { return;')
    source = source.replace('window.__wl = {', '''window.bench = {
        renderer, camera, updateVisuals, updateChunks, updatePalette, updateDrones,
        updateEncounters, updateArchery, updateThreat, projectileCover, updateWind, updateSparks
    };window.__wl = {''')
    route.fulfill(body=source, content_type='text/html')


RIDE = '''zone => {
    const w=__wl, q=bench, clock=()=>performance.now(), dt=1/60, start=clock();
    if(zone==='mountain') w.travelFeatured(zone);
    else if(zone!=='lake') w.travelRealm('monsoon',zone);
    const load=clock()-start;
    w.inp.jy=1;
    w.performance.streaming.maxMs=0;
    const builds=q.projectileCover.stats.builds, dist=w.P.dist, samples=[], renders=[];
    const gl=q.renderer.getContext(), pixel=new Uint8Array(4);
    for(let i=0;i<960;i++){
        const t0=clock(), prev=w.P.pos.clone();
        w.stepPhysics(dt*.5);
        w.stepPhysics(dt*.5);
        const t1=clock();
        q.updateWind();
        q.updateChunks(false);
        const t2=clock();
        q.updatePalette(dt,false);
        q.updateEncounters(dt);
        q.updateThreat(dt);
        q.updateDrones(dt,prev);
        q.updateArchery(dt);
        q.updateSparks(dt);
        q.updateVisuals(dt);
        const end=clock();
        if(i>=60) samples.push([end-t0,t1-t0,t2-t1,end-t2]);
        if(i===55||i===940){
            q.renderer.render(w.scene,q.camera);
            // Drain software rendering outside the next update's timing window.
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
            const {calls,triangles}=q.renderer.info.render;
            renders.push({calls,triangles});
        }
        if(w.P.dead||!Number.isFinite(w.P.pos.y)) throw Error('Ride interrupted in '+zone);
    }
    const times=k=>samples.map(s=>s[k]).sort((a,b)=>a-b);
    const mean=a=>a.reduce((sum,v)=>sum+v,0)/a.length;
    const totals=times(0), stream=times(2);
    return {
        zone,load,ms:mean(totals),p95:totals[855],p99:totals[891],max:totals.at(-1),
        physics:mean(times(1)),stream:mean(stream),maxStream:stream.at(-1),visual:mean(times(3)),
        renders,colliders:w.colliders.length,grids:q.projectileCover.stats.builds-builds,
        hull:w.P.hull,metres:w.P.dist-dist
    };
}'''

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.browser, headless=True, args=[
            '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/three.min.js*', lambda r: r.fulfill(path=str(args.three.resolve()), content_type='application/javascript'))
        page.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        page.route('**/prototype/', probe)
        page.add_init_script("""
            localStorage.setItem('windlover.shells','false');
            localStorage.setItem('windlover.journey-music.v1.enabled','false');
            let seed=14;
            Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        """)
        page.goto(f'http://127.0.0.1:{server.server_port}/', timeout=120000)
        page.wait_for_function('window.__wl', timeout=120000)
        page.locator('#start [data-ride=tour]').click()
        page.locator('#featuredTrips [data-journey-route=lake]').click(timeout=120000)
        report = []
        for zone in ['lake', 'mountain', 'toyosu', 'crossing', 'khaosan', 'inner']:
            result = page.evaluate(RIDE, zone)
            print(json.dumps(result), flush=True)
            assert result['hull'] == 3 and result['metres'] > 300, result
            assert all(r['triangles'] > 1000 for r in result['renders']), result
            if root == project and zone not in ['lake', 'mountain']:
                assert result['grids'] <= 1, 'Relief rebuilt fixed projectile cover in ' + zone
            report.append(result)
        assert not errors, errors
        (args.out / 'result.json').write_text(json.dumps(report, indent=2))
        browser.close()
finally:
    server.shutdown()
    server.server_close()
