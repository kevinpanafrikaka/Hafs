import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
class ShopHandler(SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path=='/api/customer/session':
   self.send_response(200);self.send_header('Content-Type','application/json'); self.end_headers()
   self.wfile.write(b'{"user":null}');return
  if self.path.startswith('/parfums/') or self.path in ('/panier','/panier/','/connexion','/connexion/','/inscription','/inscription/'):
   self.path='/'
  return super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(ShopHandler,directory=str(Path(__file__).resolve().parents[1]/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
 pg=b.new_page(viewport={'width':390,'height':780})
 errors=[]
 pg.on('pageerror',lambda err: errors.append(str(err)))
 pg.goto(f'http://127.0.0.1:{server.server_port}/')
 for width in [320,390,620,621,700,701,768,1023,1024,1440,1920,2560]:
  pg.set_viewport_size({'width':width,'height':780})
  assert pg.get_by_role('heading',name='Parfums',level=1).evaluate("(e)=>e.classList.contains('sr-only')"),width
  assert not pg.locator('.catalogue-head,.result-count').count(),width
  expected=2 if width<=700 else 4 if width<1024 else 6
  assert pg.locator('.products').evaluate("(grid,n)=>getComputedStyle(grid).gridTemplateColumns.split(' ').length===n",expected),width
  if width in [320,390,1024,1440]:
   pg.locator('.products').evaluate("""(grid,n)=>{
    const extra=[];
    for(let i=0;i<4;i++){const clone=grid.firstElementChild.cloneNode(true);grid.appendChild(clone);extra.push(clone);}
    try{
     const rows=Array.from(grid.children).map(child=>child.getBoundingClientRect().top);
     if(rows.filter(y=>y===rows[0]).length!==n)throw Error('Incorrect first-row count');
    }finally{extra.forEach(e=>e.remove())}
   }""",expected)
  assert not pg.locator('.hero,.filters').count(),width
  assert pg.locator('.product').count()==3,width
  if width in [320,390,1024,1440]:
   for card in pg.locator('.product').all():
    assert card.locator('.media').bounding_box()['height']>card.bounding_box()['height']/2,width
    assert card.locator('.product-description').evaluate("(e)=>getComputedStyle(e).webkitLineClamp==='3'")
    add,chat=card.locator('.card-action').all()
    assert add.is_enabled() and chat.is_disabled()
    assert add.bounding_box()['y']==chat.bounding_box()['y']
    for action in [add,chat]:
     assert min(action.bounding_box()['height'],action.bounding_box()['width'])>=44
     assert action.inner_text().strip()==''
     assert action.evaluate("(e)=>[...e.querySelectorAll('path')].every(p=>getComputedStyle(p).fill==='rgb(255, 255, 255)')")
  nav=pg.locator('.shop-header'); row=nav.locator('.header-inner')
  assert nav.get_by_role('button',name='Profil').is_visible(),width
  assert nav.get_by_role('link',name='Panier vide').is_visible(),width
  if width in [320,390,620,621,1440]:
   profile=nav.get_by_role('button',name='Profil')
   options=nav.locator('#profile-options')
   assert not options.is_visible()
   profile.press('Enter')
   assert profile.get_attribute('aria-expanded')=='true'
   assert options.get_by_role('listitem').all_text_contents()==['Profil','Mes achats','Aide','Se connecter']
   opts,avatar=options.bounding_box(),profile.bounding_box()
   assert 0<=opts['x'] and opts['x']+opts['width']<=width and avatar['y']+avatar['height']<=opts['y']
   assert options.get_by_role('link',name='Aide').get_attribute('href')=='https://home.hafsa.workers.dev/contact/'
   profile.press('Tab')
   assert options.get_by_role('link',name='Profil').evaluate('(el)=>el===document.activeElement')
   assert options.get_by_role('link',name='Profil').get_attribute('href')=='/connexion'
   assert options.get_by_role('link',name='Se connecter').evaluate('(el)=>getComputedStyle(el).color')=='rgb(163, 22, 37)'
   pg.keyboard.press('Escape')
   assert not options.is_visible() and profile.evaluate('(el)=>el===document.activeElement')
   profile.click()
   assert options.is_visible()
   pg.locator('.sample-banner').click()
   assert not options.is_visible()
   for label,message in [('Mes achats','Le suivi des commandes n’est pas encore disponible.')]:
    profile.click()
    options.get_by_role('button',name=label).click()
    dialog=pg.get_by_role('dialog',name=label)
    assert dialog.get_by_text(message,exact=False).is_visible()
    assert not options.is_visible()
    dialog.get_by_role('button',name='Fermer').click()
    assert not dialog.is_visible() and profile.evaluate('(el)=>el===document.activeElement')
   profile.click()
   options.get_by_role('link',name='Se connecter').click()
   pg.wait_for_url('**/connexion')
   signin=pg.get_by_role('main')
   assert signin.get_by_role('heading',name='Se connecter').is_visible()
   assert signin.evaluate('(el)=>el.scrollWidth<=el.clientWidth'), signin.evaluate('(el)=>[el.scrollWidth,el.clientWidth, Array.from(el.querySelectorAll("*")).map(x=>[x.className,x.getBoundingClientRect().right]).filter(x=>x[1]>el.getBoundingClientRect().right).slice(0,12)]')
   assert not pg.get_by_role('dialog',name='Se connecter').count()
   signin.get_by_label('Adresse e-mail').fill('client@example.test')
   password=signin.get_by_label('Mot de passe',exact=True)
   password.fill('Exemple-HAFS-2026')
   signin.get_by_role('button',name='Afficher le mot de passe').click()
   assert password.get_attribute('type')=='text'
   signin.get_by_role('button',name='Masquer le mot de passe').click()
   pg.reload()
   assert signin.get_by_role('heading',name='Se connecter').is_visible()
   signin.get_by_role('link',name='S’inscrire',exact=True).click()
   pg.wait_for_url('**/inscription')
   signup=pg.get_by_role('main')
   assert signup.get_by_role('heading',name='Créer un compte').is_visible()
   assert not pg.get_by_role('dialog',name='Créer un compte').count()
   assert signup.locator('.customer-login-art').is_visible()==(width>=1024)
   for field_id in ('first','last','email'):
    assert signup.locator('#signup-'+field_id).evaluate('(e)=>e.required')
   for field_id in ('password','residence','phone'):
    assert not signup.locator('#signup-'+field_id).count()
   assert not signup.get_by_text('Mode test',exact=True).count()
   pg.goto(f'http://127.0.0.1:{server.server_port}/')
   assert pg.get_by_role('button',name='Profil',exact=True).is_visible()

  if width<=620:
   initial=row.bounding_box()['height']
   nav.get_by_role('button',name='Ouvrir la recherche').click()
   search=nav.get_by_role('searchbox')
   assert search.evaluate('(e)=>document.activeElement===e'),width
   assert not nav.get_by_role('button',name='Profil').count(),width
   assert row.bounding_box()['height']==initial,width
   search.fill('eclat')
   assert pg.locator('.product').count()==1,width
   search.press('Escape')
   trigger=nav.get_by_role('button',name='Ouvrir la recherche')
   assert trigger.evaluate('(e)=>document.activeElement===e'),width
   trigger.click(); search.fill('');nav.get_by_role('button',name='Fermer la recherche').click()
  else:
   search=nav.get_by_role('searchbox')
   assert search.is_visible(),width
   assert nav.locator('.desktop-search .search').evaluate("(e)=>parseInt(getComputedStyle(e).borderRadius)>=24"),width
   assert not nav.get_by_role('button',name='Effacer la recherche').count(),width
   search.fill('eclat')
   assert pg.locator('.product').count()==1,width
   nav.get_by_role('button',name='Effacer la recherche').click()
   assert search.input_value()=='' and search.evaluate('(e)=>document.activeElement===e'),width
   assert pg.locator('.product').count()==3,width
  for selector in ['.header-inner','main.shell','.shop-footer .footer-layout']:
   box=pg.locator(selector).bounding_box()
   assert 11<=box['x']<=24 and width-box['width']<=48.1,(width,selector,box)
  footer=pg.locator('footer.shop-footer')
  assert footer.bounding_box()['width']==width,width
  assert footer.evaluate("(e)=>getComputedStyle(e).backgroundColor==='rgb(0, 0, 0)'"),width
  assert footer.get_by_role('link',name='À propos').get_attribute('href')=='https://home.hafsa.workers.dev/a-propos/'
  assert footer.get_by_role('link',name='Contact',exact=True).get_attribute('href')=='https://home.hafsa.workers.dev/contact/'
  assert footer.get_by_role('link',name='Boutique').get_attribute('href')=='#catalogue'
  assert footer.get_by_role('link',name='contact@hafs.com').get_attribute('href')=='mailto:contact@hafs.com'
  assert footer.locator('a[href="tel:+224629536227"]').count()==1
  assert footer.locator('.footer-socials [role="img"]').count()==3
  assert pg.evaluate('document.documentElement.scrollWidth===innerWidth'),width
 for width in [320,390,768,1024,1440]:
  pg.set_viewport_size({'width':width,'height':780})
  pg.locator('#card-01 .media').click()
  assert pg.evaluate("location.pathname==='/parfums/bois-nocturne'")
  assert pg.get_by_role('heading',name='Bois Nocturne',level=1).is_visible()
  assert pg.locator('.product-price').text_content()=='280 000 GNF'
  assert not pg.locator('.product-hero').get_by_text('50 ml',exact=True).count()
  assert not pg.locator('.product-hero').get_by_text('En stock',exact=True).count()
  social=pg.get_by_role('list',name='Avis et ventes')
  payment=pg.get_by_role('region',name='Paiement',exact=True)
  purchase=pg.get_by_role('region',name='Achat',exact=True)
  assert social.get_by_role('listitem').all_text_contents()==['Aucun avis pour le moment','Ventes non renseignées']
  timing=payment.get_by_text('Paiement à la livraison',exact=True)
  assert timing.count()==1
  assert payment.get_by_role('heading',name='Paiement à la livraison').locator('svg[aria-hidden=true]').count()==1
  assert payment.evaluate("(el)=>getComputedStyle(el,'::before').content==='none'")
  assert purchase.evaluate("(el)=>getComputedStyle(el).borderTopWidth==='0px'")
  methods=payment.get_by_role('list',name='Moyens de paiement')
  assert methods.get_by_role('img').evaluate_all("(images)=>images.map(i=>i.alt)")==['Orange Money','MoMo','PayCard','Kulu']
  methods.locator('img').evaluate_all('(images)=>Promise.all(images.map(i=>i.decode()))')
  assert not methods.get_by_role('link').count()
  tiles=methods.get_by_role('listitem').all()
  t1,t2,t3,t4=[tile.bounding_box() for tile in tiles]
  assert t1['y']==t2['y']<t3['y']==t4['y'] and t1['x']==t3['x']<t2['x']==t4['x']
  description=payment.get_by_text('Commandez maintenant, payez à la réception.',exact=True)
  methods_title=payment.get_by_role('heading',name='Moyens de paiement')
  assert timing.bounding_box()['y']<description.bounding_box()['y']<methods_title.bounding_box()['y']<methods.bounding_box()['y']
  assert abs(t4['x']+t4['width']-payment.bounding_box()['x']-payment.bounding_box()['width'])<=1
  assert all(i['width']<=92.1 for i in [img.bounding_box() for img in methods.get_by_role('img').all()])
  box=payment.bounding_box()
  copy=pg.locator('.product-content').bounding_box()
  if width>=1024:
   assert box['x']>=copy['x']+copy['width']
   panel=pg.locator('.product-hero-info')
   top_pad=panel.evaluate("(el)=>parseFloat(getComputedStyle(el).paddingTop)")
   assert abs(copy['y']-panel.bounding_box()['y']-top_pad)<=1
   assert abs(box['y']-copy['y'])<=1
   line=pg.locator('.product-divider').bounding_box()
   hero=pg.locator('.product-hero').bounding_box()
   actions=purchase.bounding_box()
   assert abs(actions['x']-copy['x'])<=1 and actions['x']+actions['width']<=line['x']
   info=pg.locator('.product-hero-info').bounding_box()
   pad=pg.locator('.product-hero-info').evaluate("(el)=>parseFloat(getComputedStyle(el).paddingBottom)")
   assert abs(actions['y']+actions['height']-info['y']-info['height']+pad)<=1
   assert line['width']==1 and abs(line['x']-box['x'])<=1
   assert abs(line['y']-hero['y']-1)<=1
   assert abs(line['y']+line['height']-hero['y']-hero['height']+1)<=1
  else:
   assert box['y']>copy['y']+copy['height']
   assert not pg.locator('.product-divider').is_visible()
  assert purchase.bounding_box()['y']>=max(box['y']+box['height'],copy['y']+copy['height'])
  chat=purchase.get_by_role('button',name='Discuter : connexion requise')
  assert chat.is_visible() and chat.is_disabled()
  assert chat.locator('.card-lock').is_visible()
  for action in [chat,purchase.get_by_role('button',name='Ajouter au panier',exact=True)]:
   assert action.evaluate("(el)=>getComputedStyle(el).backgroundColor==='rgb(23, 23, 23)' && getComputedStyle(el).color==='rgb(255, 255, 255)'")
  chatbox=chat.bounding_box()
  price=pg.locator('.product-price').bounding_box()
  buy=pg.get_by_role('button',name='Ajouter au panier',exact=True).bounding_box()
  assert abs(chatbox['y']-buy['y'])<=1 and chatbox['x']>=buy['x']+buy['width']
  if width>=1024:
   assert abs(chatbox['x']+chatbox['width']-actions['x']-actions['width'])<=1
   assert abs(price['x']-actions['x'])<=1
  if width<=700:
   assert 0<=buy['y']-(price['y']+price['height'])<=16
   assert abs(chatbox['x']+chatbox['width']-buy['x']-pg.locator('.product-buy-row').bounding_box()['width'])<=1
  elif width==1024 and buy['y']>price['y']+price['height']:
   assert buy['y']-(price['y']+price['height'])<=16
  else:
   assert price['x']+price['width']<buy['x']
   assert abs((price['y']+price['height']/2)-(buy['y']+buy['height']/2))<=1
  assert not pg.get_by_role('heading',name='Le parfum en détail').count()
  assert pg.evaluate('document.activeElement.id')=='product-title'
  assert not pg.locator('dialog[open]').count()
  assert not pg.get_by_role('heading',name='À découvrir aussi').count()
  assert not pg.get_by_text('À découvrir aussi',exact=True).count()
  related=pg.get_by_role('region',name='Parfums suggérés')
  assert related.locator('.product').count()==2
  assert related.locator('img').evaluate_all("(imgs)=>imgs.every(img=>!img.getAttribute('src').includes('-detail'))")
  assert not related.locator('#card-01').count()
  assert related.bounding_box()['y']>pg.locator('.product-hero').bounding_box()['y']
  pg.locator('.product-hero-art img').evaluate('(img)=>img.decode()')
  art,info=pg.locator('.product-hero-art').bounding_box(),pg.locator('.product-hero-info').bounding_box()
  if width<=700:
   assert art['y']+art['height']<=info['y']+.1
   assert art['height']<=210
   assert art['width']<=168
   assert buy['y']+buy['height']<=780,(width,buy)
  else:
   assert art['x']+art['width']<=info['x']+.1
   assert art['width']<=352 and art['height']<=440
  assert abs(art['width']/art['height']-.8)<.01
  assert pg.locator('.product-hero-art img').evaluate("(img)=>img.complete&&img.naturalWidth===544&&img.naturalHeight===680&&getComputedStyle(img).objectFit==='contain'")
  assert pg.evaluate('document.documentElement.scrollWidth===innerWidth'),width
  assert not pg.get_by_role('link',name='Retour au catalogue').count()
  pg.go_back()
  pg.wait_for_url('**/')
  pg.wait_for_function("document.activeElement.id==='card-01'")
 search=pg.get_by_role('searchbox')
 search.fill('eclat')
 pg.locator('#card-03').click()
 assert pg.get_by_role('heading',name='Éclat Minéral',level=1).is_visible()
 pg.get_by_role('region',name='Parfums suggérés').get_by_role('link',name='Fleur de Brume').click()
 assert pg.get_by_role('heading',name='Fleur de Brume',level=1).is_visible()
 pg.go_back()
 assert pg.get_by_role('heading',name='Éclat Minéral',level=1).is_visible()
 pg.go_forward()
 assert pg.get_by_role('heading',name='Fleur de Brume',level=1).is_visible()
 pg.go_back()
 pg.go_back()
 pg.wait_for_url('**/')
 assert search.input_value()=='eclat'
 assert pg.locator('.product').count()==1
 pg.get_by_role('button',name='Effacer la recherche').click()
 pg.locator('#card-01').click()
 search.fill('fleur')
 pg.get_by_role('button',name='Afficher les résultats').click()
 assert pg.evaluate("location.search==='?q=fleur'")
 assert pg.locator('.product').count()==1
 pg.get_by_role('button',name='Effacer la recherche').click()
 pg.get_by_role('button',name='Ajouter Bois Nocturne au panier').click()
 pg.reload()
 bag=pg.get_by_role('link',name='Panier : 1 article')
 pg.mouse.move(0,0)
 assert bag.evaluate("(e)=>getComputedStyle(e).backgroundColor==='rgb(255, 255, 255)'")
 assert bag.locator('.bag-count').evaluate("(e)=>getComputedStyle(e).backgroundColor==='rgb(206, 23, 44)'")
 pg.locator('footer').get_by_role('link',name='Boutique').click()
 assert pg.evaluate("location.hash==='#catalogue'")
 assert bag.count()==1
 saved_search=search.input_value()
 bag.click()
 assert pg.evaluate("location.pathname==='/panier'")
 assert pg.get_by_role('heading',name='Mon panier').evaluate('(el)=>el===document.activeElement')
 assert not pg.get_by_role('dialog',name='Panier').count()
 assert not pg.locator('.cart-heading').get_by_role('link',name='Boutique').count()
 assert pg.locator('.cart-heading').inner_text()=='Mon panier'
 pg.go_back()
 pg.wait_for_function("document.activeElement.id==='nav-cart'")
 assert search.input_value()==saved_search
 pg.go_forward()
 pg.wait_for_url('**/panier')
 pg.get_by_role('button',name='Ajouter un Bois Nocturne').click()
 assert pg.locator('.cart-line-amount').inner_text()=='560 000 GNF'
 assert '560 000 GNF' in pg.locator('.cart-total').inner_text()
 pg.get_by_role('button',name='Retirer Bois Nocturne du panier').click()
 undo=pg.get_by_role('button',name='Annuler')
 assert undo.evaluate('(el)=>el===document.activeElement')
 assert pg.get_by_role('heading',name='Votre panier est vide').is_visible()
 undo.click()
 assert pg.locator('.cart-line-amount').inner_text()=='560 000 GNF'
 pg.get_by_role('button',name='Retirer Bois Nocturne du panier').click()
 assert pg.get_by_text('Les produits que vous ajoutez apparaîtront ici.',exact=True).is_visible()
 assert pg.locator('.cart-heading').inner_text()=='Mon panier'
 pg.get_by_role('link',name='Découvrir les produits').click()
 assert pg.locator('.product').count()==3
 assert not pg.locator('.bag-count').count()
 pg.get_by_role('button',name='Profil').click()
 assert pg.locator('#profile-options').is_visible()
 pg.goto(f'http://127.0.0.1:{server.server_port}/parfums/fleur-de-brume')
 pg.reload()
 assert pg.get_by_role('heading',name='Fleur de Brume',level=1).is_visible()
 pg.get_by_role('button',name='Ajouter au panier',exact=True).click()
 pg.get_by_role('link',name='Panier : 1 article').click()
 pg.reload()
 assert '50 ml' not in pg.locator('.cart-lines').inner_text()
 assert '/ unité' not in pg.locator('.cart-lines').inner_text()
 assert pg.locator('.cart-line-amount').inner_text()=='260 000 GNF'
 assert '260 000 GNF' in pg.locator('.cart-total').inner_text()
 assert not pg.get_by_text('Passer la commande').count()
 pg.evaluate("localStorage.setItem('hafs-shop-preview-cart-v1',JSON.stringify({'01':2,'02':1,'03':1}))")
 pg.reload()
 assert pg.locator('.cart-line').count()==3
 assert not pg.locator('.cart-lines .product-description').count()
 assert pg.locator('.cart-line-amount').first.inner_text()=='560 000 GNF'
 assert '1 015 000 GNF' in pg.locator('.cart-total').inner_text()
 recap=pg.get_by_role('complementary',name='Total du panier')
 assert not pg.get_by_text('Sous-total',exact=True).count()
 assert recap.get_by_role('heading',name='Total du panier').is_visible()
 def assert_cart_recap(columns,cards):
  assert recap.count()==1
  assert pg.locator('.cart-lines > li:last-child > .cart-summary').count()==1
  assert recap.evaluate("(e)=>getComputedStyle(e).position==='static' && e.scrollWidth<=e.clientWidth")
  summary=recap.bounding_box()
  assert abs(summary['width']-cards[0]['width'])<=1
  if len(cards)%columns:
   assert abs(summary['y']-cards[-1]['y'])<=1 and summary['x']>=cards[-1]['x']+cards[-1]['width']
  else:
   assert summary['y']>=cards[-1]['y']+cards[-1]['height'] and abs(summary['x']-cards[0]['x'])<=1
  total=recap.locator('.cart-total').bounding_box()
  assert not recap.get_by_role('link',name='Continuer mes achats').count()
  assert recap.get_by_role('button').count()==1
  cta=recap.get_by_role('button',name='Commander (test)',exact=True).bounding_box()
  assert cta['y']>=total['y']+total['height']
  assert 0 < summary['y']+summary['height']-cta['y']-cta['height'] <= 18
  assert 0 < total['y']-summary['y'] <= 42
 for width in [320,390,768,1440]:
  pg.set_viewport_size({'width':width,'height':610})
  assert pg.evaluate('document.documentElement.scrollWidth===innerWidth'),width
  cards=[c.bounding_box() for c in pg.locator('.cart-line').all()]
  columns=6 if width>=1024 else 4 if width>760 else 2
  assert pg.locator('.cart-lines').evaluate('(el)=>getComputedStyle(el).gridTemplateColumns.split(/\\s+/).length')==columns,width
  assert sum(abs(c['y']-cards[0]['y'])<1 for c in cards)==min(columns,len(cards)),width
  assert_cart_recap(columns,cards)
  for card in pg.locator('.cart-line').all():
   assert card.locator('.cart-remove svg[aria-hidden=true]').count()==1
   assert card.locator('.cart-remove').inner_text()==''
   assert card.locator('.cart-item-actions').evaluate("(el)=>getComputedStyle(el).borderTopWidth==='0px'")
   assert card.locator('.stepper button').count()==2
   assert card.locator('.cart-item').evaluate("(el)=>getComputedStyle(el).textAlign==='center'")
   price=card.locator('.cart-line-amount').bounding_box()
   assert abs(price['x']+price['width']/2-card.bounding_box()['x']-card.bounding_box()['width']/2)<1
   step=card.locator('.stepper').bounding_box()
   remove=card.locator('.cart-remove').bounding_box()
   center=card.bounding_box()['x']+card.bounding_box()['width']/2
   if abs(step['y']-remove['y'])<2:
    assert abs((step['x']+remove['x']+remove['width'])/2-center)<1
   else:
    assert abs(step['x']+step['width']/2-center)<1 and abs(remove['x']+remove['width']/2-center)<1
   assert card.locator('.cart-line-amount').bounding_box()['y'] < card.locator('.stepper').bounding_box()['y']
  for control in pg.locator('.stepper button,.cart-remove').all(): assert min(control.bounding_box()['height'],control.bounding_box()['width'])>=44
  assert pg.locator('.cart-line').evaluate_all('(cards)=>cards.every(c=>c.scrollWidth<=c.clientWidth)')
  if os.environ.get('CART_CAPTURE') and width in [390,1440]: pg.screenshot(path=f'/tmp/hafs-cart-page-{width}.png',full_page=True)
 for quantities in [{'01':2},{'01':2,'02':1}]:
  pg.evaluate("(q)=>localStorage.setItem('hafs-shop-preview-cart-v1',JSON.stringify(q))",quantities)
  pg.reload()
  for width in [320,390,1024,1050,1440]:
   pg.set_viewport_size({'width':width,'height':610})
   cards=[c.bounding_box() for c in pg.locator('.cart-line').all()]
   assert len(cards)==len(quantities)
   assert pg.evaluate('document.documentElement.scrollWidth===innerWidth'),width
   assert_cart_recap(6 if width>=1024 else 2,cards)
 pg.evaluate("localStorage.setItem('hafs-shop-preview-cart-v1',JSON.stringify({'01':2,'02':1,'03':1}))")
 pg.reload()
 pg.get_by_role('link',name='Bois Nocturne',exact=True).click()
 pg.wait_for_url('**/parfums/bois-nocturne')
 pg.go_back()
 pg.wait_for_url('**/panier')
 pg.wait_for_function("document.activeElement.id==='cart-product-01'")
 pg.get_by_role('link',name='Boutique HAFS').click()
 assert pg.locator('.product').count()==3
 assert not errors,errors
 print('OK: 320, 390, 620, 621, 768, 1440, 1920, 2560; focus, recherche, panier, profil.')
 b.close()
server.shutdown()
