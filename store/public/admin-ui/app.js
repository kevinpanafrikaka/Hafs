import {enhanceAdminSelects,syncAdminSelect} from '/admin/assets/admin-select.js';
import {filterProducts,hasUnpublishedChanges,publicationState,productPreview,stockQuantity,stockText} from '/admin/assets/product-grid.js';
const $=id=>document.getElementById(id);
enhanceAdminSelects();
const values=f=>Object.fromEntries(new FormData(f));
const note=s=>{$('message').textContent=s;};
const toast=$('hafs-toast'),toastClose=$('hafs-toast-close'),operationStatus=$('hafs-operation-status');
const toastHold=new Set();
let toastTimer=null,toastStart=0,toastRemaining=4000,toastReturn=null,announcement=0;
function dismissToast(restore=false){
 clearTimeout(toastTimer);toastTimer=null;
 const wasFocused=toast.contains(document.activeElement);
 toast.hidden=true;toastHold.clear();
 if(restore&&wasFocused&&toastReturn?.isConnected&&!toastReturn.disabled)toastReturn.focus({preventScroll:true});
}
function armToast(){
 if(toast.hidden||toastHold.size||toastTimer!==null)return;
 toastStart=performance.now();toastTimer=setTimeout(()=>dismissToast(),Math.max(0,toastRemaining));
}
function holdToast(reason){
 toastHold.add(reason);
 if(toastTimer!==null){
  clearTimeout(toastTimer);toastTimer=null;
  toastRemaining-=performance.now()-toastStart;
 }
}
function releaseToast(reason){toastHold.delete(reason);armToast();}
function successToast(message,returnTo){
 clearTimeout(toastTimer);toastTimer=null;toastRemaining=4000;
 const seq=++announcement;
 toastReturn=returnTo;
 $('hafs-toast-text').textContent=message;toast.hidden=false;
 operationStatus.textContent='';
 requestAnimationFrame(()=>{if(seq===announcement)operationStatus.textContent=message;});
 armToast();
}
toast.addEventListener('pointerenter',()=>holdToast('pointer'));
toast.addEventListener('pointerleave',()=>releaseToast('pointer'));
toast.addEventListener('focusin',()=>holdToast('focus'));
toast.addEventListener('focusout',e=>{if(!toast.contains(e.relatedTarget))releaseToast('focus');});
toastClose.addEventListener('click',()=>dismissToast(true));
toastClose.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();dismissToast(true);}});
function saveFeedback(message=''){
 const node=$('draft-save-error');node.textContent=message;node.hidden=!message;
}
let items=[],selected=null,siteState,actorName='';
async function api(path,body,signal){
 const opts=body===undefined?{cache:'no-store'}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)};
 const r=await fetch('/admin/api/'+path,{...opts,signal});
 let j;
 try{j=await r.json();}catch{throw new Error('Le serveur ne répond pas comme prévu.');}
 if(!r.ok)throw Object.assign(new Error(j.error),{status:r.status});
 return j;
}
function action(el,fn){
 el.addEventListener(el.tagName==='FORM'?'submit':'click',async e=>{
  e.preventDefault();
  if(el.dataset.busy)return;
  el.dataset.busy='1';el.setAttribute('aria-busy','true');
  const submit=el.querySelector('.access-submit');
  const label=submit?.firstChild;
  const original=label?.textContent;
  if(submit){label.textContent='Patientez… ';submit.disabled=true;}
  try{await fn();}catch(e){note(e.message||'Une erreur est survenue.');}finally{
   if(submit){label.textContent=original;submit.disabled=false;}
   delete el.dataset.busy;el.removeAttribute('aria-busy');
  }
 });
}
const dashViews=['overview','products','orders','partners','settings','history'];
function showView(view,focus=true){
 if(!dashViews.includes(view)||$('dashboard').classList.contains('is-loading'))return;
 for(const id of dashViews)$('view-'+id).hidden=id!==view;
 for(const button of $('dash-sidebar').querySelectorAll('[data-view]')){
  if(button.dataset.view===view)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
 note('');
 if(view==='orders'&&$('order-detail').hidden)loadOrders();
 if(view==='overview')loadOverview();
 if(view==='partners')loadPartners();
 if(focus){
  const heading=[...$('view-'+view).querySelectorAll('h1')].find(h=>!h.closest('[hidden]'));
  heading.focus({preventScroll:true});window.scrollTo(0,0);
 }
}
// Menu réduit aux icônes par défaut sur ordinateur ; le choix (agrandi ou réduit) est mémorisé dans ce navigateur.
// Sur téléphone, ce même menu devient une barre fixe en bas de l'écran (voir style.css).
const navToggle=$('nav-collapse');
function setNavCollapsed(collapsed){
 $('dashboard').classList.toggle('nav-collapsed',collapsed);
 navToggle.setAttribute('aria-expanded',String(!collapsed));
 const label=collapsed?'Agrandir le menu':'Réduire le menu';
 navToggle.setAttribute('aria-label',label);navToggle.querySelector('.nav-label').textContent=label;
 try{localStorage.setItem('hafs-admin-menu',collapsed?'reduit':'agrandi');}catch{}
}
let savedNav=null;try{savedNav=localStorage.getItem('hafs-admin-menu');}catch{}
setNavCollapsed(savedNav!=='agrandi');
navToggle.addEventListener('click',()=>setNavCollapsed(!$('dashboard').classList.contains('nav-collapsed')));
for(const button of $('dashboard').querySelectorAll('[data-view],[data-open-view]'))button.addEventListener('click',()=>showView(button.dataset.view??button.dataset.openView));
let editorAnchor=null,editorEpoch=0,photoPending=false,draftSaving=false;
const editor=$('editor');
const editableKeys=['name','image','notes','category','price','availability','stock'];
const defaults={category:'parfums',availability:'unavailable'};
const editorValue=k=>String(selected?.draft[k]??defaults[k]??'');
const changedInEditor=()=>editableKeys.some(k=>editor.elements[k].value!==editorValue(k));
let categories=[{slug:'parfums',label:'Parfums'}],productStatus='all',productCategory='';
const filterButtons=[...document.querySelectorAll('[data-filter]')],productSearch=$('product-search');
// Filtres de la liste : « Tous » remet tout à zéro, « Statut ▾ » et « Catégories ▾ » sont deux petits menus.
const filterMenus=[[$('status-toggle'),$('status-menu')],[$('category-toggle'),$('category-menu')]];
function closeFilterMenus(except){
 for(const [toggle,menu] of filterMenus)if(menu!==except){menu.hidden=true;toggle.setAttribute('aria-expanded','false');}
}
for(const [toggle,menu] of filterMenus){
 toggle.addEventListener('click',()=>{const open=menu.hidden;closeFilterMenus(menu);menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));});
 menu.parentElement.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){menu.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus();}});
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.pf-menu'))closeFilterMenus();});
function pickFilter(status,category,focus){
 productStatus=status;productCategory=category;closeFilterMenus();renderProducts();focus?.focus();
}
function renderCategoryMenu(){
 const count=slug=>items.filter(x=>(x.draft.category??'parfums')===slug).length;
 const row=(slug,label,n)=>{
  const li=document.createElement('li'),b=document.createElement('button'),ck=document.createElement('span'),c=document.createElement('b');
  b.type='button';b.dataset.category=slug;b.setAttribute('aria-pressed',String(productCategory===slug));
  ck.className='pf-ck';ck.textContent='✓';ck.setAttribute('aria-hidden','true');c.textContent=n;
  b.append(ck,label,c);b.addEventListener('click',()=>pickFilter(productStatus,slug,$('category-toggle')));
  li.append(b);return li;
 };
 $('category-menu').replaceChildren(row('','Toutes les catégories',items.length),...categories.map(c=>row(c.slug,c.label,count(c.slug))));
}
async function loadCategories(){
 categories=await api('categories');
 const select=editor.elements.category, previous=select.value;
 select.replaceChildren(...categories.map(c=>new Option(c.label,c.slug)));
 select.value=categories.some(c=>c.slug===previous)?previous:'parfums';
 if(!categories.some(c=>c.slug===productCategory))productCategory='';
 syncAdminSelect(select);renderCategoryMenu();
}
// « + Créer une catégorie » : bouton en haut de la page, qui ouvre une petite fenêtre.
const categoryDialog=$('category-dialog');let categorySaving=false;
$('new-category').addEventListener('click',()=>{$('add-category').reset();$('category-error').hidden=true;categoryDialog.showModal();});
$('category-cancel').addEventListener('click',()=>{if(!categorySaving)categoryDialog.close();});
categoryDialog.addEventListener('cancel',e=>{if(categorySaving)e.preventDefault();});
categoryDialog.addEventListener('close',()=>$('new-category').focus({preventScroll:true}));
$('add-category').addEventListener('submit',async e=>{
 e.preventDefault();if(categorySaving)return;
 const buttons=[...$('add-category').querySelectorAll('button')];
 categorySaving=true;for(const b of buttons)b.disabled=true;
 try{
  const created=await api('categories',values($('add-category')));
  await loadCategories();renderProducts();
  categorySaving=false;categoryDialog.close();
  successToast('Catégorie « '+(created?.label??'')+' » créée',$('new-category'));
 }catch(err){$('category-error').textContent=err.message||'Impossible de créer la catégorie. Réessayez.';$('category-error').hidden=false;}
 finally{categorySaving=false;for(const b of buttons)b.disabled=false;}
});
for(const button of filterButtons)button.addEventListener('click',()=>pickFilter(button.dataset.filter,productCategory,$('status-toggle')));
$('filter-reset').addEventListener('click',()=>{productSearch.value='';pickFilter('all','');});
productSearch.addEventListener('input',renderProducts);
action($('clear-product-filters'),()=>{
 productSearch.value='';pickFilter('all','',$('filter-reset'));
});
const canLeaveEditor=()=>$('editor-panel').hidden||!changedInEditor()||confirm('Quitter cette fiche sans enregistrer les changements ?');
const productImage=path=>typeof path==='string'&&/^\/media\/[a-z0-9/_-]+\.(?:jpe?g|png|webp|avif)$/i.test(path)?path.replace('/media/','/admin/api/photo/'):null;
function openEditor(item,source){
 editorAnchor=source;
 display(item);
 $('product-list-panel').hidden=true;
 $('editor-panel').hidden=false;
 $('editor-title').focus();
}
// Date courte, heure de Conakry : « aujourd’hui 17:10 », « hier 19:40 » ou « 18 déc. 09:12 ».
const conakryDay=d=>new Intl.DateTimeFormat('fr-CA',{timeZone:'Africa/Conakry'}).format(d);
function shortDate(seconds){
 const d=new Date(seconds*1000),time=new Intl.DateTimeFormat('fr',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Conakry'}).format(d);
 const today=conakryDay(new Date()),yesterday=conakryDay(new Date(Date.now()-864e5)),day=conakryDay(d);
 if(day===today)return 'aujourd’hui '+time;
 if(day===yesterday)return 'hier '+time;
 return new Intl.DateTimeFormat('fr',{day:'numeric',month:'short',timeZone:'Africa/Conakry'}).format(d)+' '+time;
}
// Les actions sont écrites par la base (déclencheurs) : « brouillon » (création si révision 1), « publication » ou « retrait ».
function eventRow(e){
 const li=document.createElement('li'),dot=document.createElement('span'),text=document.createElement('span');
 dot.className='ov-dot'+(e.action==='publication'?' pub':'');dot.setAttribute('aria-hidden','true');
 const verb=e.action==='publication'?' a publié ':e.action==='retrait'?' a retiré ':e.revision===1?' a créé ':' a modifié ';
 const target=e.slug==='site'?'les réglages du site':items.find(x=>x.slug===e.slug)?.draft.name??e.slug;
 const who=document.createElement('strong'),what=document.createElement('strong'),when=document.createElement('small');
 who.textContent=e.label||'Quelqu’un';what.textContent=target;when.textContent=shortDate(e.happened_at);
 text.append(who,verb,what,when);li.append(dot,text);
 return li;
}
// Prix : on affiche « 185 000 » dans un champ texte ; le champ caché « price » garde les chiffres seuls (185000).
const priceInput=$('product-price');
const groupDigits=v=>v.replace(/\B(?=(\d{3})+(?!\d))/g,' ');
function syncPriceInput(){priceInput.value=groupDigits(editor.elements.price.value);}
priceInput.addEventListener('input',()=>{
 const digits=priceInput.value.replace(/\D/g,'').replace(/^0+/,'').slice(0,9);
 editor.elements.price.value=digits;priceInput.value=groupDigits(digits);
});
// Pastille d'état en haut de la fiche : mêmes couleurs que la liste (vert en ligne, ambre à republier, gris brouillon).
function renderEditorState(){
 const state=selected?publicationState(selected):'draft',pill=$('editor-state');
 pill.dataset.state=state;pill.querySelector('span').textContent={draft:'Brouillon',pending:'À republier',live:'En ligne'}[state];
}
// « Prêt à publier ? » : se coche pendant la saisie. La photo doit être en 4:5 (largeur / hauteur = 0,8).
let photoRatio=null;
function renderReadyList(){
 const form=values(editor),p=productPreview(form,categories);
 const photoOk=!!productImage(form.image)&&photoRatio!==null&&Math.abs(photoRatio-.8)<.02;
 const checks={photo:photoOk,price:p.price!==null,stock:stockQuantity(form.stock)!==null,notes:form.notes.trim().length>=100};
 for(const li of $('ready-list').children){
  const ok=checks[li.dataset.check];li.classList.toggle('ok',ok);
  li.querySelector('i').textContent=ok?'✓':'';
 }
 const photoLine=$('ready-list').querySelector('[data-check=photo] small');
 photoLine.textContent=productImage(form.image)&&photoRatio!==null&&!photoOk?'Cette photo n’est pas en 4:5 : elle sera recadrée.':'Une belle photo fait vendre.';
}
function refreshPublishState(){
 const dirty=changedInEditor();
 $('save-draft').disabled=photoPending||draftSaving;
 const status=$('publish-status');
 $('publish').disabled=photoPending||draftSaving||!selected||dirty||!selected.draft.image||!selected.draft.price||stockQuantity(selected.draft.stock)===null||!hasUnpublishedChanges(selected);
 $('choose-photo').disabled=$('photo-drop').disabled=photoPending||draftSaving;
 $('unpublish').hidden=!selected?.live;$('unpublish').disabled=photoPending||draftSaving;
 status.textContent=!selected&&!dirty?'Ajoutez la photo, le prix et le stock, puis enregistrez.':
  dirty?'Modifications non enregistrées.':
  !selected.draft.image?'Ajoutez une photo pour publier.':
  !selected.draft.price?'Renseignez le prix pour publier.':
  stockQuantity(selected.draft.stock)===null?'Renseignez le stock pour publier.':
  !hasUnpublishedChanges(selected)?'Cette version est en ligne.':'La fiche est prête à être publiée.';
 renderEditorState();
}
function display(x){
 selected=x??null;editorEpoch++;photoPending=false;draftSaving=false;saveFeedback();
 $('editor-title').textContent=x?x.draft.name:'Nouveau produit';
 $('upload').disabled=false;
 editor.reset();
 for(const k of editableKeys)editor.elements[k].value=editorValue(k);
 syncPriceInput();
 syncAdminSelect(editor.elements.category);
 $('upload-status').textContent='';
 refreshPublishState();renderEditorPreview();
}
function productCard(x){
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;};
 const card=el('li','admin-product-card');
 const visual=el('div','admin-card-photo'),image=productImage(x.draft.image);
 const empty=el('span','admin-card-photo-empty','Sans photo');visual.append(empty);
 if(image){
  const img=el('img');img.src=image;img.alt='';img.width=240;img.height=300;img.loading='lazy';img.decoding='async';
  empty.hidden=true;img.addEventListener('error',()=>{img.remove();empty.hidden=false;},{once:true});visual.prepend(img);
 }
 const title=el('h2','admin-card-title',x.draft.name);title.title=x.draft.name;
 const price=el('p','admin-card-price',typeof x.draft.price==='number'?money(x.draft.price):'Prix à renseigner');
 const state=publicationState(x),label={draft:'Brouillon',pending:'À republier',live:'En ligne'}[state];
 // Pastille de couleur sur la photo : vert = en ligne (fixe), ambre = à republier, gris = brouillon (ces deux-là clignotent).
 const badge=el('span','admin-card-dot');badge.dataset.state=state;badge.title=label;badge.setAttribute('role','img');badge.setAttribute('aria-label',label);visual.append(badge);
 const quantity=stockQuantity(x.draft.stock);
 const stock=el('p','admin-card-stock',stockText(x.draft.stock));
 const metrics=el('div','admin-card-metrics');metrics.append(price,stock);
 // Bouton invisible qui couvre toute la carte : un clic n'importe où ouvre la fiche.
 const button=el('button','admin-card-open');
 button.type='button';button.dataset.slug=x.slug;
 button.setAttribute('aria-label','Ouvrir la fiche : '+x.draft.name);button.setAttribute('aria-controls','editor-panel');
 button.addEventListener('click',()=>openEditor(x,button));
 const body=el('div','admin-card-body');
 body.append(title,metrics);card.append(visual,body,button);
 return card;
}
function renderProducts(){
 for(const button of filterButtons)button.setAttribute('aria-pressed',String(button.dataset.filter===productStatus));
 const shown=filterProducts(items,{status:productStatus,category:productCategory,query:productSearch.value});
 $('filter-reset').setAttribute('aria-pressed',String(productStatus==='all'&&!productCategory));
 const statusLabel={all:'Statut',published:'En ligne',pending:'À republier',draft:'Brouillons'}[productStatus];
 $('status-toggle').firstChild.textContent=statusLabel;$('status-toggle').classList.toggle('is-active',productStatus!=='all');
 $('category-toggle').firstChild.textContent=categories.find(c=>c.slug===productCategory)?.label??'Catégories';$('category-toggle').classList.toggle('is-active',!!productCategory);
 renderCategoryMenu();
 $('new').hidden=!items.length;$('products-empty').hidden=!!items.length;$('products-no-results').hidden=!items.length||!!shown.length;
 productSearch.hidden=!items.length;document.querySelector('.prod-filters').hidden=!items.length;
 const count={all:items.length,published:0,pending:0,draft:0};
 for(const x of items){const s=publicationState(x);if(x.live)count.published++;if(s!=='live')count[s]++;}
 for(const b of document.querySelectorAll('[data-count]'))b.textContent=count[b.dataset.count];
 $('products-summary').textContent=items.length?[count.all+' produit'+(count.all>1?'s':''),count.published+' en ligne',count.pending&&count.pending+' à republier',count.draft&&count.draft+' brouillon'+(count.draft>1?'s':'')].filter(Boolean).join(' · '):'Créez, prévisualisez et publiez vos fiches produits.';
 $('product-result-count').textContent=items.length?(shown.length+' produit'+(shown.length!==1?'s':'')):'';
 $('items').hidden=!shown.length;
 $('items').replaceChildren(...shown.map(productCard));
}
async function load(slug,state){
 const s=state??await api('state');await loadCategories();items=s.items;
 if(s.actor?.label)actorName=s.actor.label.split(/\s+/)[0];
 renderCatalogue();
 renderProducts();
 $('recent-empty').hidden=$('events-empty').hidden=!!s.events.length;
 $('events').replaceChildren(...s.events.map(eventRow));
 $('recent-events').replaceChildren(...s.events.slice(0,4).map(eventRow));
 if(slug!==undefined&&!$('editor-panel').hidden)display(items.find(x=>x.slug===slug));
}
async function logout(){
 const result=await fetch('/api/customer/logout',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
 if(!result.ok)throw new Error('La déconnexion a échoué. Réessayez.');
 location.replace('/');
}
action($('logout'),logout);
// Menu du compte (même contenu que dans la boutique, sans « Administration ») : s'ouvre au clic sur le profil,
// se ferme en cliquant ailleurs, avec Échap ou quand le focus quitte le bloc.
const accountMenu=$('account-menu'),accountButton=$('me-link');
function setAccountMenu(open,restoreFocus=false){
 accountMenu.hidden=!open;accountButton.setAttribute('aria-expanded',String(open));
 if(!open&&restoreFocus)accountButton.focus();
}
accountButton.addEventListener('click',()=>setAccountMenu(accountMenu.hidden));
document.addEventListener('pointerdown',e=>{if(!accountMenu.hidden&&!$('account').contains(e.target))setAccountMenu(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!accountMenu.hidden){e.preventDefault();setAccountMenu(false,true);}});
$('account').addEventListener('focusout',e=>{if(!accountMenu.hidden&&!$('account').contains(e.relatedTarget))setAccountMenu(false);});
// Profil de la personne connectée (même compte que la boutique) : photo ou initiales, et nom complet.
async function loadProfile(){
 const r=await fetch('/api/customer/session',{headers:{accept:'application/json'}});
 if(!r.ok)return;
 const user=(await r.json()).user;if(!user)return;
 const name=[user.firstName,user.lastName].filter(Boolean).join(' ').trim();
 if(name){$('me-name').textContent=name;$('menu-name').textContent=name;$('menu-name').title=name;$('me-link').title=name;}
 if(user.email){$('menu-email').textContent=user.email;$('menu-email').title=user.email;}
 const initials=[user.firstName,user.lastName].map(x=>[...(x??'').trim()][0]??'').join('').toLocaleUpperCase('fr');
 const version=Date.now();
 for(const id of ['me-avatar','menu-avatar']){
  const avatar=$(id);avatar.textContent=initials;
  if(user.hasPhoto){const img=document.createElement('img');img.src='/api/customer/profile/photo?v='+version;img.alt='';img.width=64;img.height=64;
   img.addEventListener('load',()=>avatar.replaceChildren(img),{once:true});}
 }
}
// Pastille du menu : nombre de nouvelles commandes (« Reçue »).
function setOrderCount(n){const b=$('nav-order-count');b.hidden=!n;b.textContent=n>99?'99+':String(n||'');}
function startNewProduct(){
 const open=!$('editor-panel').hidden;
 if(open&&selected&&!canLeaveEditor())return;
 showView('products',false);
 if(open&&!selected){$('editor-title').focus();return;}
 openEditor(null,$('new').hidden?$('new-empty'):$('new'));
}
action($('new'),startNewProduct);
action($('new-empty'),startNewProduct);
action($('overview-add'),startNewProduct);
function closeProductEditor(slug=selected?.slug){
 $('editor-panel').hidden=true;$('product-list-panel').hidden=false;display(null);
 const row=()=>[...$('items').querySelectorAll('button')].find(b=>b.dataset.slug===slug);
 const focus=row()??(editorAnchor?.isConnected&&!editorAnchor.closest('[hidden]')?editorAnchor:$('title-products'));
 editorAnchor=null;focus.focus();
 return focus;
}
action($('close-editor'),()=>{if(canLeaveEditor())closeProductEditor();});
function renderEditorPreview(){
 const form=values(editor),p=productPreview(form,categories),img=$('photo'),src=productImage(form.image);
 $('preview-name').textContent=p.name;$('preview-category').textContent=p.category;
 $('preview-notes').textContent=p.notes;$('preview-price').textContent=p.price===null?'Prix à renseigner':money(p.price);
 $('preview-stock').textContent=stockText(p.stock);
 $('product-notes-count').textContent=editor.elements.notes.value.length+' / 450 caractères';
 if(src!==img.getAttribute('src')){
  photoRatio=null;
  if(src)img.setAttribute('src',src);else img.removeAttribute('src');
  img.hidden=!src;$('photo-drop').hidden=!!src;$('choose-photo').hidden=!src;
 }
 renderReadyList();
}
// Sans photo : grande zone « Ajouter la photo » (clic ou glisser-déposer). Avec photo : lien « Changer la photo ».
$('photo').addEventListener('load',()=>{const img=$('photo');photoRatio=img.naturalWidth/img.naturalHeight;renderReadyList();});
$('photo').addEventListener('error',()=>{$('photo').hidden=true;$('photo-drop').hidden=false;$('choose-photo').hidden=true;photoRatio=null;renderReadyList();});
$('choose-photo').addEventListener('click',()=>$('upload').click());
$('photo-drop').addEventListener('click',()=>$('upload').click());
const dropZone=document.querySelector('#card .admin-preview-image');
dropZone.addEventListener('dragover',e=>{if(!photoPending&&!draftSaving&&e.dataTransfer?.types.includes('Files')){e.preventDefault();dropZone.classList.add('is-over');}});
dropZone.addEventListener('dragleave',()=>dropZone.classList.remove('is-over'));
dropZone.addEventListener('drop',e=>{e.preventDefault();dropZone.classList.remove('is-over');const file=e.dataTransfer?.files[0];if(file&&!photoPending&&!draftSaving)uploadPhoto(file);});
editor.addEventListener('input',()=>{saveFeedback();refreshPublishState();renderEditorPreview();});
action(editor,async()=>{
 if(photoPending||draftSaving)return;
 const data=values(editor),current=selected,epoch=editorEpoch;
 draftSaving=true;saveFeedback();refreshPublishState();
 try{
  const result=await api('draft',{...data,...(current?{slug:current.slug}:{}),rev:current?.rev??0});
  if(editorEpoch===epoch){
   try{await load(result.slug??current?.slug);}
   catch{saveFeedback('Fiche enregistrée. Actualisez pour afficher les données à jour.');}
   successToast(data.image&&data.image!==current?.draft.image?'Photo et fiche enregistrées':'Fiche enregistrée',$('save-draft'));
  }
 }catch(e){
  if(editorEpoch===epoch)saveFeedback(e.message||'Impossible d’enregistrer la fiche. Réessayez.');
 }finally{
  if(editorEpoch===epoch||!draftSaving){draftSaving=false;refreshPublishState();}
 }
});
const publishDialog=$('publish-dialog'),publishError=$('publish-dialog-error');
let publicationTarget=null,publishing=false;
function setPublishing(state){
 publishing=state;
 $('publish-cancel').disabled=state;
 $('publish-confirm').disabled=state;
 $('publish-confirm').textContent=state?'Publication…':'Publier';
 publishDialog.setAttribute('aria-busy',String(state));
}
action($('publish'),()=>{
 if(photoPending||draftSaving||publishing||publishDialog.open||!selected||changedInEditor()||stockQuantity(selected.draft.stock)===null)return;
 publicationTarget={slug:selected.slug,rev:selected.rev};
 $('publish-dialog-product').textContent=selected.draft.name;
 publishError.textContent='';publishError.hidden=true;
 publishDialog.showModal();
 $('publish-cancel').focus();
});
$('publish-cancel').addEventListener('click',()=>{if(!publishing)publishDialog.close();});
publishDialog.addEventListener('cancel',e=>{if(publishing)e.preventDefault();});
publishDialog.addEventListener('close',()=>{
 publicationTarget=null;
 if($('editor-panel').hidden)return;
 const control=$('publish');
 (control.disabled?$('editor-title'):control).focus({preventScroll:true});
});
$('publish-confirm').addEventListener('click',async()=>{
 if(!publicationTarget||publishing||!publishDialog.open)return;
 const target=publicationTarget;
 setPublishing(true);publishError.hidden=true;publishError.textContent='';
 try{
  await api('publish',target);
 }catch(e){
  publishError.textContent=e.message||'La publication a échoué. Réessayez.';
  publishError.hidden=false;setPublishing(false);$('publish-confirm').focus();return;
 }
 let updated=true;
 try{
  await load();
  if(![...$('items').querySelectorAll('button')].some(b=>b.dataset.slug===target.slug)){
   productStatus='all';productCategory='';productSearch.value='';renderProducts();
  }
 }catch{updated=false;}
 setPublishing(false);
 publishDialog.close();
 const focus=closeProductEditor(target.slug);
 successToast(updated?'Produit publié':'Produit publié. Actualise la liste pour voir son statut.',focus);
});
// « Retirer de la boutique » : la fiche passe hors ligne (live = vide) mais reste dans l'admin.
const unpublishDialog=$('unpublish-dialog'),unpublishError=$('unpublish-error');
let unpublishTarget=null,unpublishing=false;
action($('unpublish'),()=>{
 if(!selected?.live||photoPending||draftSaving||unpublishDialog.open)return;
 unpublishTarget={slug:selected.slug,rev:selected.rev};
 $('unpublish-product').textContent=selected.draft.name;
 unpublishError.textContent='';unpublishError.hidden=true;
 unpublishDialog.showModal();$('unpublish-cancel').focus();
});
$('unpublish-cancel').addEventListener('click',()=>{if(!unpublishing)unpublishDialog.close();});
unpublishDialog.addEventListener('cancel',e=>{if(unpublishing)e.preventDefault();});
unpublishDialog.addEventListener('close',()=>{unpublishTarget=null;if(!$('editor-panel').hidden)$('editor-title').focus({preventScroll:true});});
$('unpublish-confirm').addEventListener('click',async()=>{
 if(!unpublishTarget||unpublishing)return;
 const target=unpublishTarget,buttons=[$('unpublish-cancel'),$('unpublish-confirm')];
 unpublishing=true;for(const b of buttons)b.disabled=true;$('unpublish-confirm').textContent='Retrait…';
 try{await api('unpublish',target);}
 catch(e){unpublishError.textContent=e.message||'Le retrait a échoué. Réessayez.';unpublishError.hidden=false;unpublishing=false;for(const b of buttons)b.disabled=false;$('unpublish-confirm').textContent='Retirer';return;}
 let updated=true;try{await load(target.slug);}catch{updated=false;}
 unpublishing=false;for(const b of buttons)b.disabled=false;$('unpublish-confirm').textContent='Retirer';
 unpublishDialog.close();
 successToast(updated?'Produit retiré de la boutique':'Produit retiré. Actualisez pour voir son statut.',$('editor-title'));
});
// Le serveur a déjà vérifié la session avant d'envoyer cette page : ici, on charge seulement les données.
// Pendant ce temps, le squelette de l'admin reste affiché ; si le serveur ne répond pas, on propose de réessayer.
async function restoreSession(){
 const dashboard=$('dashboard'),skeleton=$('dash-skeleton'),failure=$('boot-error');
 dashboard.classList.add('is-loading');dashboard.setAttribute('aria-busy','true');
 skeleton.hidden=false;failure.hidden=true;
 try{
  const state=await api('state',undefined,AbortSignal.timeout(8000));
  await load(undefined,state);
  dashboard.classList.remove('is-loading');dashboard.removeAttribute('aria-busy');skeleton.hidden=true;
  // Lien du message WhatsApp : /admin?commande=HAFS-261220-01 ouvre directement cette commande.
  const linked=new URLSearchParams(location.search).get('commande');
  if(/^HAFS-[0-9A-Z-]{6,20}$/.test(linked??'')){
   showView('orders',false);
   openOrder(linked).then(()=>$('order-title').focus?.()).catch(()=>note('Commande '+linked+' introuvable.'));
  }
  else loadOverview();
  loadProfile().catch(()=>{});
  loadSite().catch(()=>note('Impossible de charger les réglages. Actualisez la page pour réessayer.'));
 }catch(e){
  if(e.status===401||e.status===403){
   location.replace(e.status===401?'/connexion?retour='+encodeURIComponent('/admin'+location.search):'/');
  }else{
   skeleton.hidden=true;failure.hidden=false;dashboard.removeAttribute('aria-busy');
   $('boot-retry').focus({preventScroll:true});
  }
 }
}
$('boot-retry').addEventListener('click',restoreSession);
restoreSession();

$('upload').addEventListener('change',e=>{const file=e.currentTarget.files[0];if(file)uploadPhoto(file);});
async function uploadPhoto(file){
 const f=$('upload'),epoch=editorEpoch;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)){$('upload-status').textContent='Choisissez une image JPG, PNG ou WEBP.';return;}
 f.disabled=true;photoPending=true;$('upload-status').textContent='Envoi de la photo…';refreshPublishState();
 try{
  const r=await fetch('/admin/api/photo',{method:'POST',headers:{'content-type':file.type},body:file});
  const j=await r.json();
  if(!r.ok)throw new Error(j.error);
  if(editorEpoch===epoch){
   editor.elements.image.value=j.path;$('upload-status').textContent='Image ajoutée. Enregistrez pour la conserver.';
   renderEditorPreview();
  }
 }catch(e){if(editorEpoch===epoch)$('upload-status').textContent=e.message;}finally{if(editorEpoch===epoch){f.value='';f.disabled=false;photoPending=false;refreshPublishState();}}
}

const siteForm=$('site'),siteFields=$('site-fields'),siteDialog=$('site-publish-dialog');
const siteContact=['email','phone','whatsapp','location'],siteSocial=['instagram','facebook','tiktok'];
const samePhone=$('site-same-phone');
let siteBusy=false;
const siteInput=k=>siteForm.elements[k];
const compact=v=>v.replace(/\s+/g,'');
// +224620747534 → +224 620 74 75 34 (affichage seulement ; les espaces sont retirés à l'enregistrement).
const showPhone=v=>(v??'').replace(/^(\+224)(\d{3})(\d{2})(\d{2})(\d{2})$/,'$1 $2 $3 $4 $5');
// Valeurs du formulaire, au format enregistré par le serveur.
function siteValues(){
 const phone=compact(siteInput('phone').value);
 return {email:siteInput('email').value.trim(),phone,whatsapp:samePhone.checked?phone:compact(siteInput('whatsapp').value),location:siteInput('location').value.trim(),
  socials:Object.fromEntries(siteSocial.map(k=>[k,siteInput(k).value.trim()]))};
}
const liveValue=k=>siteSocial.includes(k)?siteState.live.socials?.[k]??'':siteState.live[k]??'';
const formValue=(v,k)=>siteSocial.includes(k)?v.socials[k]:v[k];
const siteChanges=()=>{const v=siteValues();return [...siteContact,...siteSocial].filter(k=>formValue(v,k)!==liveValue(k));};
// Extensions d'e-mail courantes : une autre n'est pas bloquée, seulement signalée (ex. « .gni »).
const knownTld=/\.(com|gn|org|net|fr|info|biz|co|io|africa|me|pro|shop|store)$/i;
function emailWarning(email){
 if(!email)return '';
 if(!/^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email))return 'Adresse e-mail incomplète.';
 const tld=email.split('.').pop();
 return knownTld.test(email)?'':'« .'+tld+' » n’est pas une extension connue. Vouliez-vous dire .com ou .gn ?';
}
function siteError(id,message=''){const el=$(id);el.textContent=message;el.hidden=!message;}
function renderPreview(changed){
 const v=siteValues();
 for(const k of ['email','phone','location']){
  const li=siteForm.querySelector('[data-preview="'+k+'"]'),text=k==='phone'?showPhone(v.phone):v[k];
  li.hidden=!text;const span=li.querySelector('span');span.textContent=text;span.classList.toggle('hl',changed.includes(k));
 }
 for(const k of siteSocial){const el=siteForm.querySelector('[data-preview="'+k+'"]');el.classList.toggle('on',!!v.socials[k]);el.classList.toggle('hl',changed.includes(k));}
}
function refreshSite(){
 siteFields.disabled=siteBusy||!siteState;
 if(!siteState)return;
 const changed=siteChanges(),n=changed.length,state=siteForm.querySelector('.st-state');
 for(const k of [...siteContact,...siteSocial])siteForm.querySelector('[data-field="'+k+'"]').classList.toggle('changed',changed.includes(k));
 if(samePhone.checked)siteInput('whatsapp').value=siteInput('phone').value;
 siteInput('whatsapp').disabled=samePhone.checked;
 const warning=emailWarning(siteInput('email').value.trim());
 siteError('site-email-warning',warning);siteForm.querySelector('[data-field="email"]').classList.toggle('warn',!!warning);
 state.dataset.state=n?'pending':'live';
 $('site-status').textContent=siteBusy?'Patientez…':n?(n>1?n+' modifications pas encore en ligne':'1 modification pas encore en ligne'):'Tout est en ligne';
 $('site-status-detail').textContent=n?'Les visiteurs voient encore l’ancienne version.':'Le pied de page affiche ces coordonnées.';
 $('site-cancel').disabled=siteBusy||!n;
 $('publish-site').disabled=siteBusy||!n;
 renderPreview(changed);
}
// Le formulaire part toujours de la version en ligne.
function fillSite(){
 const live=siteState.live;
 siteInput('email').value=live.email??'';
 siteInput('phone').value=showPhone(live.phone);
 siteInput('whatsapp').value=showPhone(live.whatsapp);
 siteInput('location').value=live.location??'';
 for(const k of siteSocial)siteInput(k).value=live.socials?.[k]??'';
 samePhone.checked=!!live.phone&&live.whatsapp===live.phone;
 refreshSite();
}
async function loadSite(){
 siteState=await api('site');
 fillSite();
}
siteForm.addEventListener('input',()=>{siteError('site-error');refreshSite();});
samePhone.addEventListener('change',()=>{if(!samePhone.checked)siteInput('whatsapp').value=showPhone(siteState?.live.whatsapp)||'';refreshSite();});
$('site-cancel').addEventListener('click',()=>{if(!siteState||siteBusy)return;fillSite();siteError('site-error');$('site-heading').focus({preventScroll:true});});
// Vérifie le formulaire ; renvoie le champ en erreur (focus) ou rien.
function siteInvalid(){
 const v=siteValues(),phoneOk=x=>!x||/^\+[1-9][0-9]{6,14}$/.test(x);
 if(v.email&&!/^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v.email))return ['email','Saisis une adresse e-mail valide.'];
 if(!phoneOk(v.phone))return ['phone','Ajoute l’indicatif au téléphone (+224…).'];
 if(!phoneOk(v.whatsapp))return [samePhone.checked?'phone':'whatsapp','Ajoute l’indicatif au WhatsApp (+224…).'];
 const bad=siteSocial.find(k=>!siteInput(k).validity.valid||(v.socials[k]&&!/^https:\/\//.test(v.socials[k])));
 if(bad)return [bad,'Saisis un lien complet (https://…).'];
 return null;
}
siteForm.addEventListener('submit',e=>{
 e.preventDefault();
 if(!siteState||siteBusy||!siteChanges().length)return;
 const invalid=siteInvalid();
 if(invalid){siteInput(invalid[0]).focus();siteError('site-error',invalid[1]);return;}
 siteError('site-publish-error');siteDialog.showModal();
});
$('site-publish-cancel').addEventListener('click',()=>siteDialog.close());
siteDialog.addEventListener('cancel',e=>{if(siteBusy)e.preventDefault();});
// Publier = enregistrer le brouillon puis le mettre en ligne (deux appels au serveur, un seul bouton).
$('site-publish-confirm').addEventListener('click',async()=>{
 if(!siteState||siteBusy||!siteChanges().length)return;
 siteBusy=true;refreshSite();siteError('site-publish-error');
 for(const k of ['site-publish-confirm','site-publish-cancel'])$(k).disabled=true;
 try{
  await api('site/draft',{...siteState.draft,...siteValues(),rev:siteState.rev});
  siteState=await api('site');
  await api('site/publish',{rev:siteState.rev});
  await loadSite();siteDialog.close();$('site-heading').focus({preventScroll:true});successToast('Réglages publiés',$('site-heading'));
 }catch(err){siteError('site-publish-error',err.message||'Impossible de publier les réglages.');}
 finally{
  siteBusy=false;refreshSite();
  for(const k of ['site-publish-confirm','site-publish-cancel'])$(k).disabled=false;
 }
});

const money=n=>new Intl.NumberFormat('fr-GN').format(n)+' GNF';
const orderDate=(s,long)=>new Intl.DateTimeFormat('fr',long?{dateStyle:'long',timeStyle:'short',timeZone:'Africa/Conakry'}:{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Africa/Conakry'}).format(new Date(s*1000));
// Étiquettes de statut : mêmes mots et mêmes couleurs que « Mes achats » côté client.
const stageLabels={new:'Reçue',preparing:'En préparation',shipping:'En livraison',delivered:'Livrée',cancelled:'Annulée'};
const stageTone={new:'new',preparing:'progress',shipping:'progress',delivered:'done',cancelled:'cancelled'};
const nextStage={new:'preparing',preparing:'shipping',shipping:'delivered'};
const stepOrder=['new','preparing','shipping','delivered'];
const articleText=n=>n+(n>1?' articles':' article');
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const badge=s=>make('span','badge '+stageTone[s],stageLabels[s]);
const payTag=o=>o.fulfillment==='cancelled'?make('span','ord-none','—'):o.payment==='paid'?make('span','tag ok','Encaissé'):make('span','tag todo','À encaisser');
const hasFee=o=>Number.isSafeInteger(o.delivery_fee_gnf);
let orderPage=1, orderEpoch=0, currentOrder=null, orderStatus='all';
async function loadOrders(){
 const seq=++orderEpoch;
 $('orders-status').textContent='Chargement des commandes…';$('orders-table').hidden=true;$('orders-pages').hidden=true;
 try{
  const result=await api('orders?'+new URLSearchParams({status:orderStatus,page:String(orderPage)}));
  if(seq!==orderEpoch)return;
  for(const b of $('order-filter').querySelectorAll('[data-count]'))b.textContent=result.counts?.[b.dataset.count]??'';
  setOrderCount(result.counts?.new??0);
  $('orders-status').textContent=result.items.length?'':orderStatus==='all'?'Aucune commande pour le moment.':'Aucune commande avec ce statut.';
  $('orders-table').hidden=!result.items.length;
  $('orders-pages').hidden=orderPage===1&&!result.more;
  $('orders-prev').disabled=orderPage<=1;$('orders-next').disabled=!result.more;
  $('orders-items').replaceChildren(...result.items.map(o=>{
   const li=make('li'),row=make('button','ord-row'+(o.fulfillment==='cancelled'?' cancelled':''));
   row.type='button';
   const cell=(cls,title,sub)=>{const c=make('span',cls);if(title!==null)c.append(make('strong','',title));if(sub)c.append(make('small','',sub));return c;};
   const fee=make('span','c-fee');
   fee.append(hasFee(o)?document.createTextNode(money(o.delivery_fee_gnf)):o.fulfillment==='cancelled'?make('span','ord-none','—'):make('span','tag fix','À fixer'));
   const total=hasFee(o)?cell('c-tot',money(o.subtotal_gnf+o.delivery_fee_gnf),'livraison incluse'):cell('c-tot',money(o.subtotal_gnf),o.fulfillment==='cancelled'?'':'hors livraison');
   const status=make('span','c-st');status.append(badge(o.fulfillment));
   const pay=make('span','c-pay');pay.append(payTag(o));
   const chevron=make('span','ord-chev','›');chevron.setAttribute('aria-hidden','true');
   row.append(cell('c-ref',o.reference,orderDate(o.created_at)+' · '+articleText(o.item_count)),cell('c-cli',o.customer_name,o.customer_phone),fee,total,status,pay,chevron);
   row.setAttribute('aria-label','Commande '+o.reference+', '+o.customer_name+', '+stageLabels[o.fulfillment]);
   action(row,()=>openOrder(o.reference));li.append(row);return li;
  }));
 }catch{if(seq===orderEpoch)$('orders-status').textContent='Impossible de charger les commandes. Clique sur Actualiser pour réessayer.';}
}
// Lien wa.me : chiffres seulement ; un numéro guinéen à 9 chiffres reçoit l'indicatif 224.
const waNumber=p=>{const d=String(p).replace(/\D/g,'');return d.length===9?'224'+d:d;};
async function openOrder(reference){
 const o=await api('orders/'+encodeURIComponent(reference));currentOrder=o;
 $('orders-list').hidden=true;$('order-detail').hidden=false;
 $('order-title').textContent=o.reference;
 $('order-badge').className='badge '+stageTone[o.fulfillment];$('order-badge').textContent=stageLabels[o.fulfillment];
 $('order-sub').textContent='Reçue le '+orderDate(o.created_at,true)+' · Paiement à la livraison';
 // Suivi : étapes, bouton doré vers l'étape suivante, annulation à part.
 const cancelled=o.fulfillment==='cancelled',reached=stepOrder.indexOf(o.fulfillment);
 $('order-steps').classList.toggle('cancelled',cancelled);
 $('order-steps').replaceChildren(...stepOrder.map((s,i)=>{const li=make('li',!cancelled&&i<=reached?'done':'',stageLabels[s]);if(i===reached)li.setAttribute('aria-current','step');return li;}));
 const next=nextStage[o.fulfillment];
 $('order-next').hidden=!next;if(next)$('order-next').textContent='Passer à « '+stageLabels[next]+' »';
 $('order-cancel').hidden=!next||o.payment==='paid';
 $('order-actions').hidden=!next;
 // Paiement : « Encaissé » seulement en livraison ou livrée, et définitif.
 $('order-pay').replaceChildren(payTag(o));
 const canPay=!cancelled&&o.payment!=='paid'&&['shipping','delivered'].includes(o.fulfillment);
 $('order-paid').hidden=cancelled||o.payment==='paid';$('order-paid').disabled=!canPay;
 $('order-pay-hint').textContent=cancelled?'Commande annulée : rien à encaisser.':o.payment==='paid'?'':canPay?'':'Vous pourrez le marquer encaissé quand la commande sera en livraison.';
 // Articles et frais de livraison (modifiables jusqu'à « Livrée » ou « Annulée »).
 $('order-lines').replaceChildren(...o.lines.map(x=>{const li=make('li'),name=make('span','',x.name);name.append(make('small','',x.quantity+' × '+money(x.unit_price_gnf)));li.append(name,make('strong','',money(x.quantity*x.unit_price_gnf)));return li;}));
 $('order-subtotal').textContent=money(o.subtotal_gnf);
 const frozen=['delivered','cancelled'].includes(o.fulfillment);
 $('order-fee-form').hidden=frozen;$('order-fee-fixed').hidden=!frozen;
 $('order-fee').value=hasFee(o)?new Intl.NumberFormat('fr-GN').format(o.delivery_fee_gnf):'';
 $('order-fee-fixed').textContent=hasFee(o)?money(o.delivery_fee_gnf):'—';
 $('order-fee-hint').textContent=frozen?'Frais figés : la commande est terminée.':'Le client voit ces frais dans « Mes achats ».';
 $('order-total').textContent=hasFee(o)?money(o.subtotal_gnf+o.delivery_fee_gnf):money(o.subtotal_gnf)+' + livraison';
 // Client : appel direct et WhatsApp avec la référence déjà écrite.
 const tel=make('a','','Appeler');tel.href='tel:'+String(o.customer_phone).replace(/[^\d+]/g,'');
 const wa=make('a','wa','WhatsApp');wa.href='https://wa.me/'+waNumber(o.customer_phone)+'?text='+encodeURIComponent('Bonjour, c’est HAFS au sujet de votre commande '+o.reference+'.');wa.target='_blank';wa.rel='noopener';
 const buttons=make('div','cbtns');buttons.append(tel,wa);
 const fields=[['Nom',o.customer_name],['Téléphone',o.customer_phone,buttons],['Adresse de livraison',o.delivery_address],...(o.customer_email?[['E-mail',o.customer_email]]:[])];
 $('order-customer').replaceChildren(...fields.flatMap(([k,v,extra])=>{const dd=make('dd','',v);if(extra)dd.append(extra);return [make('dt','',k),dd];}));
 $('order-title').focus({preventScroll:true});window.scrollTo(0,0);
}
async function saveOrder(change,message){
 if(!currentOrder)return;
 const o=currentOrder;
 await api('orders/'+encodeURIComponent(o.reference),{rev:o.rev,fulfillment:o.fulfillment,payment:o.payment,...change});
 await openOrder(o.reference);successToast(message,$('order-title'));
}
action($('order-next'),()=>{const next=nextStage[currentOrder?.fulfillment];return next&&saveOrder({fulfillment:next},'Commande : '+stageLabels[next]);});
action($('order-paid'),()=>saveOrder({payment:'paid'},'Paiement encaissé'));
action($('order-fee-form'),()=>{
 const raw=$('order-fee').value.replace(/[\s\u202f\u00a0.]/g,'');
 if(!/^\d{1,8}$/.test(raw)||Number(raw)>10_000_000)throw new Error('Saisis un montant en GNF, par exemple 30 000.');
 return saveOrder({deliveryFee:Number(raw)},'Frais de livraison enregistrés');
});
// Annulation : définitive, donc confirmée dans une fenêtre.
const cancelDialog=$('cancel-dialog');let cancelling=false;
$('order-cancel').addEventListener('click',()=>{
 if(!currentOrder)return;
 $('cancel-title').textContent='Annuler la commande '+currentOrder.reference+' ?';
 $('cancel-description').textContent=currentOrder.customer_name+' · '+money(currentOrder.subtotal_gnf)+'. Une commande annulée ne peut plus être reprise.';
 $('cancel-error').hidden=true;cancelDialog.showModal();
});
$('cancel-keep').addEventListener('click',()=>{if(!cancelling)cancelDialog.close();});
cancelDialog.addEventListener('cancel',e=>{if(cancelling)e.preventDefault();});
cancelDialog.addEventListener('close',()=>{if($('order-detail').hidden)return;($('order-cancel').hidden?$('order-title'):$('order-cancel')).focus({preventScroll:true});});
$('cancel-confirm').addEventListener('click',async()=>{
 if(!currentOrder||cancelling)return;
 cancelling=true;for(const k of ['cancel-confirm','cancel-keep'])$(k).disabled=true;
 try{await saveOrder({fulfillment:'cancelled',payment:'unpaid'},'Commande annulée');cancelling=false;cancelDialog.close();}
 catch(e){$('cancel-error').textContent=e.message||'Impossible d’annuler. Réessayez.';$('cancel-error').hidden=false;}
 finally{cancelling=false;for(const k of ['cancel-confirm','cancel-keep'])$(k).disabled=false;}
});
for(const b of $('order-filter').querySelectorAll('[data-status]'))b.addEventListener('click',()=>{
 orderStatus=b.dataset.status;orderPage=1;
 for(const x of $('order-filter').querySelectorAll('[data-status]'))x.setAttribute('aria-pressed',String(x===b));
 loadOrders();
});
$('orders-back').addEventListener('click',()=>{currentOrder=null;$('order-detail').hidden=true;$('orders-list').hidden=false;$('title-orders').focus({preventScroll:true});loadOrders();});
action($('orders-refresh'),()=>loadOrders());
action($('orders-prev'),()=>{orderPage--;return loadOrders();});
action($('orders-next'),()=>{orderPage++;return loadOrders();});
// ——— Vue d'ensemble ———
// Accueil : le salut suit l'heure de Conakry, le prénom est celui de la personne connectée,
// et la phrase annonce la chose la plus urgente (nouvelles commandes, puis frais à fixer).
const plural=(n,one,many)=>n+' '+(n>1?many:one);
function renderGreeting(todo){
 const hour=Number(new Intl.DateTimeFormat('fr',{hour:'numeric',hourCycle:'h23',timeZone:'Africa/Conakry'}).format(new Date()));
 const hello=hour<12?'Bonjour':hour<18?'Bon après-midi':'Bonsoir';
 $('title-overview').textContent=actorName?hello+', '+actorName:hello;
 const day=new Intl.DateTimeFormat('fr',{weekday:'long',day:'numeric',month:'long',timeZone:'Africa/Conakry'}).format(new Date());
 const intro=$('overview-intro');intro.replaceChildren(day.charAt(0).toUpperCase()+day.slice(1)+' · ');
 if(!todo){intro.append('chargement des commandes…');return;}
 const strong=t=>make('strong','',t);
 if(todo.newCount)intro.append(strong(plural(todo.newCount,'nouvelle commande','nouvelles commandes')),todo.newCount>1?' t’attendent.':' t’attend.');
 else if(todo.fees)intro.append(strong(plural(todo.fees,'frais de livraison','frais de livraison')),' à fixer.');
 else intro.append('tout est à jour. Aucune commande en attente.');
}
let overviewTodo=null,overviewEpoch=0;
async function loadOverview(){
 const seq=++overviewEpoch;
 renderGreeting(overviewTodo);
 try{
  const result=await api('orders?status=all&page=1');
  if(seq!==overviewEpoch)return;
  overviewTodo={...result.todo,newCount:result.counts?.new??0};
  renderGreeting(overviewTodo);
  const t=overviewTodo;
  setOrderCount(t.newCount);
  $('todo-new-n').textContent=t.newCount;$('todo-new-t').textContent=t.newCount>1?'nouvelles commandes':'nouvelle commande';
  $('todo-new-s').textContent=t.newCount>1?'Reçues, pas encore préparées':t.newCount?'Reçue, pas encore préparée':'Aucune commande en attente';
  $('todo-fee-n').textContent=t.fees;
  $('todo-fee-s').textContent=t.fees?(t.fees>1?'Les clients attendent le montant total':'Le client attend le montant total'):'Tous les frais sont fixés';
  $('todo-pay-n').textContent=new Intl.NumberFormat('fr-GN').format(t.unpaid);
  $('todo-pay-s').textContent=t.unpaidCount?plural(t.unpaidCount,'commande pas encore payée','commandes pas encore payées'):'Tout est encaissé';
  const recent=result.items.slice(0,4);
  $('overview-orders-status').textContent=recent.length?'':'Aucune commande pour le moment.';
  $('overview-orders-status').hidden=!!recent.length;
  $('overview-orders').replaceChildren(...recent.map(o=>{
   const li=make('li'),row=make('button');row.type='button';
   const who=make('span');who.append(make('strong','',o.customer_name),make('small','',o.reference+' · '+shortDate(o.created_at)));
   const st=make('span','ov-b');st.append(badge(o.fulfillment));
   const chev=make('span','ov-chev','›');chev.setAttribute('aria-hidden','true');
   row.append(who,make('span','ov-amt',money(o.subtotal_gnf+(hasFee(o)?o.delivery_fee_gnf:0))),st,chev);
   row.setAttribute('aria-label','Commande '+o.reference+', '+o.customer_name+', '+stageLabels[o.fulfillment]);
   action(row,()=>openOrderFromOverview(o.reference));li.append(row);return li;
  }));
 }catch{
  if(seq!==overviewEpoch)return;
  $('overview-orders-status').hidden=false;
  $('overview-orders-status').textContent='Impossible de charger les commandes. Actualise la page pour réessayer.';
 }
}
function showOrders(status){
 orderStatus=status;orderPage=1;currentOrder=null;
 for(const x of $('order-filter').querySelectorAll('[data-status]'))x.setAttribute('aria-pressed',String(x.dataset.status===status));
 $('order-detail').hidden=true;$('orders-list').hidden=false;
 showView('orders');
}
async function openOrderFromOverview(reference){
 showView('orders',false);
 await openOrder(reference);
 $('order-title').focus({preventScroll:true});
}
$('todo-new').addEventListener('click',()=>showOrders('new'));
$('todo-fee').addEventListener('click',()=>{const ref=overviewTodo?.fees===1&&overviewTodo.feeRef;if(ref)openOrderFromOverview(ref).catch(()=>showOrders('all'));else showOrders('all');});
$('todo-pay').addEventListener('click',()=>showOrders('all'));
// Catalogue : barre de couleur (en ligne / à republier / brouillon) et les produits qui demandent une action.
function catalogueDetail(x){
 if(!x.live)return 'Brouillon · pas encore publié';
 const changed=editableKeys.filter(k=>JSON.stringify(x.draft[k])!==JSON.stringify(x.live[k]));
 if(changed.length===1&&changed[0]==='price'&&typeof x.draft.price==='number'&&typeof x.live.price==='number')
  return 'Prix modifié : '+new Intl.NumberFormat('fr-GN').format(x.live.price)+' → '+money(x.draft.price)+' · pas encore en ligne';
 return 'Modifications pas encore en ligne';
}
function renderCatalogue(){
 const n={live:0,pending:0,draft:0};for(const x of items)n[publicationState(x)]++;
 $('cat-total').textContent=plural(items.length,'produit','produits');
 $('cat-live').textContent=n.live;$('cat-pending').textContent=n.pending;$('cat-draft').textContent=n.draft;
 $('cat-draft').nextSibling.textContent=n.draft>1?' brouillons':' brouillon';
 for(const k of ['live','pending','draft'])$('cat-bar-'+k).style.flexGrow=String(n[k]);
 $('cat-bar').setAttribute('aria-label',n.live+' en ligne, '+n.pending+' à republier, '+n.draft+' en brouillon');
 const todo=[...items.filter(x=>publicationState(x)==='pending'),...items.filter(x=>publicationState(x)==='draft')];
 $('cat-items').replaceChildren(...todo.slice(0,2).map(x=>{
  const li=make('li'),text=make('span');text.append(make('strong','',x.draft.name),make('small','',catalogueDetail(x)));
  const pending=!!x.live,button=make('button','ov-mini'+(pending?' primary':''),pending?'Republier':'Terminer la fiche');
  button.type='button';button.setAttribute('aria-label',(pending?'Republier : ':'Terminer la fiche : ')+x.draft.name);button.setAttribute('aria-controls','editor-panel');
  // Ouvre la fiche : la publication s'y fait avec ses vérifications (photo, prix, stock) et sa confirmation.
  button.addEventListener('click',()=>{showView('products',false);openEditor(x,button);});
  li.append(text,button);return li;
 }));
 $('cat-items').hidden=!todo.length;
 $('cat-more').hidden=todo.length<=2;$('cat-more').textContent=todo.length>2?'+ '+plural(todo.length-2,'autre produit à traiter','autres produits à traiter'):'';
}

// --- Partenaires : mêmes écrans que les produits, une grille de cartes puis une fiche en page.
const partnerForm=$('partner-form');
// partner : version enregistrée (null pour un nouveau). partnerEpoch change à chaque fiche ouverte :
// une réponse du serveur arrivée après un changement de fiche est ainsi ignorée.
let partner=null,partnerLogo='',partnerSaving=false,partnerUploading=false,partnerEpoch=0;
// Logo envoyé depuis l'admin (/media/…) ou livré avec le site (/assets/partenaire-…).
const partnerImage=path=>productImage(path)??(/^\/assets\/partenaire-[a-z0-9-]+\.(?:png|webp)$/.test(path)?path:null);
function partnerCard(x){
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;};
 const card=el('li','admin-product-card'),visual=el('div','admin-card-photo'),body=el('div','admin-card-body');
 const src=partnerImage(x.logo);
 if(src){const img=el('img');img.src=src;img.alt='';img.loading='lazy';visual.append(img);}
 const label=x.visible?'Affiché sur le site':'Masqué';
 const dot=el('span','admin-card-dot');dot.dataset.state=x.visible?'live':'draft';dot.title=label;dot.setAttribute('role','img');dot.setAttribute('aria-label',label);visual.append(dot);
 const title=el('h2','admin-card-title',x.name);title.title=x.name;
 body.append(title,el('p','admin-card-stock',x.url?new URL(x.url).hostname.replace(/^www\./,''):'Sans site internet'));
 const open=el('button','admin-card-open');open.type='button';open.setAttribute('aria-label','Modifier le partenaire : '+x.name);
 open.addEventListener('click',()=>openPartner(x));
 card.append(visual,body,open);return card;
}
async function loadPartners(){
 const status=$('partners-status');
 if(!$('partners-items').children.length)status.textContent='Chargement des partenaires…';
 try{
  const list=await api('partners');
  $('partners-items').replaceChildren(...list.map(partnerCard));
  status.textContent=!list.length?'Aucun partenaire pour l’instant.':list.some(x=>x.visible)?'':'Aucun partenaire affiché : la section n’apparaît pas sur le site.';
 }catch(e){status.textContent=e.message||'Impossible de charger les partenaires.';}
}
function partnerError(message=''){const node=$('partner-error');node.textContent=message;node.hidden=!message;}
function partnerValues(){
 const f=partnerForm.elements;
 return {name:f.name.value.trim(),note:f.note.value.trim(),url:f.url.value.trim(),visible:f.visible.checked,logo:partnerLogo};
}
function partnerChanged(){
 const saved=partner??{name:'',note:'',url:'',visible:true,logo:''},form=partnerValues();
 return Object.keys(form).some(k=>form[k]!==saved[k]);
}
// Met à jour l'aperçu, l'état et le bouton Enregistrer d'après la saisie.
function renderPartner(){
 const form=partnerValues(),src=partnerImage(form.logo),img=$('partner-logo-img');
 img.hidden=!src;$('partner-logo-drop').hidden=!!src;$('partner-logo-change').hidden=!src;
 if(!src)img.removeAttribute('src');else if(img.getAttribute('src')!==src)img.src=src;
 $('partner-preview-name').textContent=form.name||'Nom';
 $('partner-preview-link').hidden=!form.url;
 $('partner-note-count').textContent=partnerForm.elements.note.value.length+' / 140 caractères';
 $('partner-title').textContent=partner?partner.name:'Nouveau partenaire';
 const pill=$('partner-state');pill.dataset.state=partner?.visible?'live':'draft';
 pill.querySelector('span').textContent=!partner?'Pas encore enregistré':partner.visible?'Affiché sur le site':'Masqué';
 const missing=!form.logo&&!form.name?'le logo et le nom':!form.logo?'le logo':!form.name?'le nom':'',changed=partnerChanged();
 $('partner-status').textContent=partnerSaving?'Enregistrement…':partnerUploading?'Envoi du logo…':missing?'Ajoutez '+missing+' pour enregistrer.':changed?'Modifications non enregistrées.':'Aucune modification.';
 $('partner-save').disabled=partnerSaving||partnerUploading||!!missing||!changed;
 $('partner-logo-drop').disabled=$('partner-logo-change').disabled=partnerSaving||partnerUploading;
}
function openPartner(x){
 partner=x??null;partnerLogo=x?.logo??'';partnerEpoch++;partnerSaving=partnerUploading=false;
 partnerForm.reset();partnerError();$('partner-upload-status').textContent='';
 if(x){for(const k of ['name','note','url'])partnerForm.elements[k].value=x[k];partnerForm.elements.visible.checked=x.visible;}
 renderPartner();
 $('partners-panel').hidden=true;$('partner-panel').hidden=false;
 $('partner-title').focus({preventScroll:true});window.scrollTo(0,0);
}
$('partner-new').addEventListener('click',()=>openPartner());
$('partner-close').addEventListener('click',()=>{
 if(partnerChanged()&&!confirm('Quitter cette fiche sans enregistrer les changements ?'))return;
 partnerEpoch++;$('partner-panel').hidden=true;$('partners-panel').hidden=false;
 $('title-partners').focus({preventScroll:true});window.scrollTo(0,0);
});
partnerForm.addEventListener('input',()=>{partnerError();renderPartner();});
for(const id of ['partner-logo-drop','partner-logo-change'])$(id).addEventListener('click',()=>$('partner-upload').click());
$('partner-upload').addEventListener('change',e=>{const file=e.currentTarget.files[0];e.currentTarget.value='';if(file)uploadPartnerLogo(file);});
const logoZone=$('partner-logo-zone');
logoZone.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files')){e.preventDefault();logoZone.classList.add('is-over');}});
logoZone.addEventListener('dragleave',()=>logoZone.classList.remove('is-over'));
logoZone.addEventListener('drop',e=>{e.preventDefault();logoZone.classList.remove('is-over');const file=e.dataTransfer?.files[0];if(file&&!partnerSaving&&!partnerUploading)uploadPartnerLogo(file);});
async function uploadPartnerLogo(file){
 const epoch=partnerEpoch,status=$('partner-upload-status');
 if(!['image/png','image/webp','image/jpeg'].includes(file.type)){status.textContent='Choisissez une image PNG, WebP ou JPG.';return;}
 partnerUploading=true;status.textContent='';renderPartner();
 try{
  const r=await fetch('/admin/api/photo',{method:'POST',headers:{'content-type':file.type},body:file});
  const j=await r.json();
  if(!r.ok)throw new Error(j.error);
  if(epoch===partnerEpoch){partnerLogo=j.path;status.textContent='Logo ajouté. Enregistrez pour le conserver.';}
 }catch(e){if(epoch===partnerEpoch)status.textContent=e.message||'Le logo n’a pas pu être envoyé.';}
 finally{if(epoch===partnerEpoch){partnerUploading=false;renderPartner();}}
}
partnerForm.addEventListener('submit',async e=>{
 e.preventDefault();
 if($('partner-save').disabled)return;
 const epoch=partnerEpoch,sent=partnerValues();
 partnerSaving=true;partnerError();renderPartner();
 try{
  const saved=await api('partners',{...(partner?{id:partner.id,rev:partner.rev}:{}),...sent});
  if(epoch===partnerEpoch){
   // Le serveur peut compléter l'adresse (https://) : on l'affiche, sauf si elle a été retouchée entre-temps.
   partner=saved;if(partnerValues().url===sent.url)partnerForm.elements.url.value=saved.url;
   $('partner-upload-status').textContent='';
  }
  successToast(saved.visible?'Partenaire affiché sur le site.':'Partenaire enregistré, masqué sur le site.',$('partner-title'));
  loadPartners();
 }catch(e){if(epoch===partnerEpoch)partnerError(e.message||'Une erreur est survenue.');}
 finally{if(epoch===partnerEpoch){partnerSaving=false;renderPartner();}}
});
