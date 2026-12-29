"""Exercise the real departure, pause, camera and map controls on a touch device."""
import argparse
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--three', type=Path, required=True)
parser.add_argument('--browser', default='/usr/bin/chromium')
parser.add_argument('--out', type=Path, default=Path('/tmp/wind-menu'))
args = parser.parse_args()
args.out.mkdir(exist_ok=True, parents=True)
root = Path(__file__).resolve().parents[1]


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *unused):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.browser, args=[
            '--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        sizes = [(320, 568), (390, 844), (844, 390), (1280, 800)]
        page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        page.set_default_timeout(90000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/three.min.js*', lambda r: r.fulfill(path=str(args.three.resolve()), content_type='application/javascript'))
        page.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        page.add_init_script("""localStorage.setItem('windlover.world4', JSON.stringify('azure'));
            localStorage.setItem('windlover.journey-music.v1.enabled', 'false')""")
        page.goto(f'http://127.0.0.1:{server.server_port}/', timeout=120000)
        page.wait_for_function('window.__wl&&window.__wlMusic', timeout=120000)

        def tap(selector):
            page.locator(selector).tap()

        def view(width, height, sheet):
            page.set_viewport_size({'width': width, 'height': height})
            page.wait_for_function('w=>innerWidth===w', arg=width)
            assert page.locator(sheet).evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            if sheet == '#menuSheet':
                assert page.locator('.menu-scroll').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            page.screenshot(path=str(args.out / f'{sheet[1:]}-{width}.png'))

        def jump(name):
            tap(f'[data-section={name}]')
            page.wait_for_function('s=>document.querySelector(".pause-nav [aria-current]").dataset.section===s', arg=name)
            assert page.locator('#menuClose').evaluate('e=>e.getBoundingClientRect().bottom<innerHeight')

        for w, h in sizes:
            view(w, h, '#start')
        assert page.locator('#featuredTrips [aria-pressed=true]').count() == 0
        page.set_viewport_size({'width': 390, 'height': 844})
        tap('#featuredTrips [data-journey-route=lake]')
        tap('#btnMenu')
        assert page.evaluate('__wl.paused&&__wl.featured==="lake"&&__wl.musicRegion()==="lake"')
        assert page.locator('#pausePlace').text_content() == 'イシク・クル'
        for w, h in sizes:
            view(w, h, '#menuSheet')
            assert len(set(page.locator('#vehCards2 button').all_text_contents())) == 4
            jump('departures')
            jump('guide')
            assert page.locator('#journeyLog').evaluate('e=>e.open')
            jump('rideSettings')
        page.set_viewport_size({'width': 390, 'height': 844})
        print('PASS: departures and shortcuts in four viewports', flush=True)
        session = page.context.new_cdp_session(page)
        session.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':[{'x':84,'y':680}]})
        for y in range(650, 230, -30):
            session.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':84,'y':y}]})
        session.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
        page.wait_for_function('document.querySelector(".menu-scroll").scrollTop>100')
        tap('#menuClose')
        page.keyboard.press('Escape')
        assert page.evaluate('__wl.paused && !document.querySelector(".menu-scroll").scrollTop')
        tap('#menuTune')
        tap('#cameraExpand')
        page.keyboard.press('Escape')
        assert page.locator('#backToMenu').is_visible()
        tap('#backToMenu')
        assert page.evaluate('__wl.paused && document.activeElement.id==="menuTune"')
        tap('#menuSound')
        assert page.evaluate('!__wlAudio.soundOn&&!__wlMusic.state.enabled')
        tap('#menuSheet [data-ride=tour]')
        assert page.locator('#menuShells').get_attribute('aria-pressed') == 'false'
        page.keyboard.press('Escape')
        assert page.evaluate('!__wl.paused && document.activeElement.tagName==="CANVAS"')
        print('PASS: touch scroll, resume, camera, independent audio and keyboard', flush=True)
        tap('#btnMenu')
        jump('departures')
        tap('#bayTrip2')
        tap('#btnMenu')
        jump('guide')
        assert page.locator('#monsoonStops').evaluate('e=>e.open')
        assert page.locator('#vehCards2 [data-vehicle=horse]').text_content() == '和弓の旅人と馬'
        page.screenshot(path=str(args.out / 'atlas.png'))
        tap('[data-monsoon-zone=angkor]')
        assert page.evaluate('__wl.musicRegion()==="monsoon-angkor"')
        tap('#btnMenu')
        jump('departures')
        tap('#realmWarp2')
        assert page.evaluate('!__wl.paused && __wl.realm==="central" && __wl.featured==="lake"')
        assert not errors, errors
        print('PASS: Tokyo Bay, atlas, Angkor and saved lake return')
        browser.close()
finally:
    server.shutdown()
    server.server_close()
