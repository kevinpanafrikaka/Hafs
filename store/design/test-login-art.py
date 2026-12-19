import os
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path=='/connexion':self.path='/'
  return super().do_GET()

srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(Path(__file__).resolve().parents[1]/"dist")))
Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
 page=b.new_page(); seen=[]
 page.on('response',lambda r:seen.append((r.url,r.status)))
 for width in (320,390,1023,1024,1440,1920):
  page.set_viewport_size({'width':width,'height':900}); seen.clear()
  page.goto(f'http://127.0.0.1:{srv.server_port}/connexion'); art=page.locator('.customer-login-art'); panel=page.locator('.customer-login-inner')
  assert art.is_visible()==(width>=1024),width
  assert page.evaluate('document.documentElement.scrollWidth===innerWidth'),width
  assert page.get_by_role('heading',name='Se connecter').is_visible()
  assert page.get_by_role('link',name='S’inscrire',exact=True).is_visible()
  hits=[status for url,status in seen if url.endswith('/connexion-hafs.webp')]
  if width>=1024:
   if width==1024:assert hits==[200],(width,hits)
   assert art.bounding_box()['x']+art.bounding_box()['width']<=panel.bounding_box()['x']
   if width==1440 and os.environ.get('HAFS_LOGIN_SCREENSHOT'):page.screenshot(path=os.environ['HAFS_LOGIN_SCREENSHOT'])
  else:assert hits==[],(width,hits)
 print('Visuel à gauche sur desktop, absent et non chargé sur mobile; contrôles et largeur vérifiés.')
