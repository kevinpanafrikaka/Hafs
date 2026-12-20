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
let items=[],selected=null,siteState;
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
const dashViews=['overview','products','orders','settings','history'];
const menuButton=$('menu-toggle');
const mobileLayout=matchMedia('(max-width: 760px)');
function setMenu(open,restoreFocus=false){
 const expanded=!!open&&mobileLayout.matches;
 $('dashboard').classList.toggle('menu-open',expanded);
 menuButton.setAttribute('aria-expanded',String(expanded));
 menuButton.textContent=expanded?'Fermer':'Menu';
 $('dash-main').inert=expanded;
 if(expanded)$('dash-sidebar').querySelector('[aria-current]').focus();
 else if(restoreFocus&&mobileLayout.matches)menuButton.focus();
}
function showView(view,focus=true){
 if(!dashViews.includes(view)||$('dashboard').classList.contains('is-loading'))return;
 setMenu(false);
 for(const id of dashViews)$('view-'+id).hidden=id!==view;
 for(const button of $('dash-sidebar').querySelectorAll('[data-view]')){
  if(button.dataset.view===view)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
 note('');
 if(view==='orders'&&$('order-detail').hidden)loadOrders();
 if(focus){
  const heading=$('view-'+view).querySelector('h1');
  heading.focus({preventScroll:true});window.scrollTo(0,0);
 }
}
menuButton.addEventListener('click',()=>setMenu(menuButton.getAttribute('aria-expanded')!=='true'));
$('menu-overlay').addEventListener('click',()=>setMenu(false,true));
mobileLayout.addEventListener('change',()=>setMenu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuButton.getAttribute('aria-expanded')==='true'){e.preventDefault();setMenu(false,true);}});
for(const button of $('dashboard').querySelectorAll('[data-view],[data-open-view]'))button.addEventListener('click',()=>showView(button.dataset.view??button.dataset.openView));
let editorAnchor=null,editorEpoch=0,photoPending=false,draftSaving=false;
const editor=$('editor');
const editableKeys=['name','image','notes','category','price','availability','stock'];
const defaults={category:'parfums',availability:'unavailable'};
const editorValue=k=>String(selected?.draft[k]??defaults[k]??'');
const changedInEditor=()=>editableKeys.some(k=>editor.elements[k].value!==editorValue(k));
let categories=[{slug:'parfums',label:'Parfums'}],productStatus='all';
const filterButtons=[...document.querySelectorAll('[data-filter]')],productSearch=$('product-search'),categoryFilter=$('product-category-filter');
async function loadCategories(){
 categories=await api('categories');
 const select=editor.elements.category, previous=select.value, filter=categoryFilter.value;
 select.replaceChildren(...categories.map(c=>new Option(c.label,c.slug)));
 select.value=categories.some(c=>c.slug===previous)?previous:'parfums';
 categoryFilter.replaceChildren(new Option('Toutes les catégories',''),...categories.map(c=>new Option(c.label,c.slug)));
 if(categories.some(c=>c.slug===filter))categoryFilter.value=filter;
 categoryFilter.hidden=categories.length<2;syncAdminSelect(categoryFilter);syncAdminSelect(select);
}
action($('add-category'),async()=>{
 await api('categories',values($('add-category')));await loadCategories();$('add-category').reset();
 $('add-category').closest('details').open=false;
 note('Catégorie ajoutée.');
});
for(const button of filterButtons)button.addEventListener('click',()=>{productStatus=button.dataset.filter;renderProducts();});
productSearch.addEventListener('input',renderProducts);
categoryFilter.addEventListener('change',renderProducts);
action($('clear-product-filters'),()=>{
 productStatus='all';productSearch.value='';categoryFilter.value='';syncAdminSelect(categoryFilter);renderProducts();filterButtons[0].focus();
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
function eventRow(e){
 const li=document.createElement('li');
 li.textContent=e.action+' · '+e.slug+' · '+new Intl.DateTimeFormat('fr',{dateStyle:'medium',timeStyle:'short'}).format(new Date(e.happened_at*1000));
 return li;
}
function refreshPublishState(){
 const dirty=changedInEditor();
 $('save-draft').disabled=photoPending||draftSaving;
 const status=$('publish-status');
 $('publish').disabled=photoPending||draftSaving||!selected||dirty||!selected.draft.image||!selected.draft.price||stockQuantity(selected.draft.stock)===null||!hasUnpublishedChanges(selected);
 $('choose-photo').disabled=photoPending||draftSaving;
 status.textContent=dirty||!selected?'Enregistrez les changements avant de publier.':
  !selected.draft.image?'Ajoutez une photo pour publier.':
  !selected.draft.price?'Renseignez le prix pour publier.':
  stockQuantity(selected.draft.stock)===null?'Renseignez le stock pour publier.':
  !hasUnpublishedChanges(selected)?'Cette version est en ligne.':'La fiche est prête à être publiée.';
}
function display(x){
 selected=x??null;editorEpoch++;photoPending=false;draftSaving=false;saveFeedback();
 $('editor-title').textContent=x?'Modifier le produit':'Ajouter un produit';
 $('upload').disabled=false;
 editor.reset();
 for(const k of editableKeys)editor.elements[k].value=editorValue(k);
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
 const title=el('h2','admin-card-title',x.draft.name);
 const category=categories.find(c=>c.slug===(x.draft.category??'parfums'))?.label;
 const price=el('p','admin-card-price',typeof x.draft.price==='number'?money(x.draft.price):'Prix à renseigner');
 const state=publicationState(x),label={draft:'Brouillon',pending:'À republier',live:'En ligne'}[state];
 const badge=el('span','admin-card-publication',label);badge.dataset.state=state;
 const quantity=stockQuantity(x.draft.stock);
 const stock=el('span','admin-card-stock',quantity>0?String(quantity):stockText(x.draft.stock));
 if(quantity>0){const label=el('span','admin-stock-reader',' en stock');stock.append(label);}
 const metrics=el('div','admin-card-metrics');metrics.append(price,stock);
 const button=el('button','admin-card-open','Ouvrir');
 const arrow=el('span','admin-card-arrow','→');arrow.setAttribute('aria-hidden','true');button.append(arrow);
 button.type='button';button.dataset.slug=x.slug;
 button.setAttribute('aria-label','Ouvrir la fiche : '+x.draft.name);button.setAttribute('aria-controls','editor-panel');
 button.addEventListener('click',()=>openEditor(x,button));
 const body=el('div','admin-card-body');
 if(category&&categories.length>1)body.append(el('p','admin-card-category',category));
 const foot=el('footer','admin-card-footer');foot.append(badge,button);
 body.append(title,metrics,foot);card.append(visual,body);
 return card;
}
function renderProducts(){
 for(const button of filterButtons)button.setAttribute('aria-pressed',String(button.dataset.filter===productStatus));
 const shown=filterProducts(items,{status:productStatus,category:categoryFilter.value,query:productSearch.value});
 $('product-list-panel').querySelector('.admin-filter-tools').classList.toggle('has-products',!!items.length);
 $('new').hidden=!items.length;$('products-empty').hidden=!!items.length;$('products-no-results').hidden=!items.length||!!shown.length;
 productSearch.hidden=!items.length;
 $('product-result-count').textContent=items.length?(shown.length+' produit'+(shown.length!==1?'s':'')):'';
 $('items').hidden=!shown.length;
 $('items').replaceChildren(...shown.map(productCard));
}
async function load(slug,state){
 const s=state??await api('state');await loadCategories();items=s.items;
 $('count-total').textContent=items.length;
 $('count-live').textContent=items.filter(x=>x.live).length;
 const drafts=items.filter(hasUnpublishedChanges);
 $('count-drafts').textContent=drafts.length;
 renderProducts();
 $('recent-empty').hidden=$('events-empty').hidden=!!s.events.length;
 $('events').replaceChildren(...s.events.map(eventRow));
 $('recent-events').replaceChildren(...s.events.slice(0,4).map(eventRow));
 if(slug!==undefined&&!$('editor-panel').hidden)display(items.find(x=>x.slug===slug));
}
action($('logout'),async()=>{
 const result=await fetch('/api/customer/logout',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
 if(!result.ok)throw new Error('La déconnexion a échoué. Réessayez.');
 location.replace('/');
});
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
  if(src)img.setAttribute('src',src);else img.removeAttribute('src');
  img.hidden=!src;$('preview-no-photo').hidden=!!src;
 }
 const thumb=$('photo-picker-preview');
 if(src!==thumb.getAttribute('src')){
  if(src)thumb.setAttribute('src',src);else thumb.removeAttribute('src');
  thumb.hidden=!src;$('photo-picker-icon').toggleAttribute('hidden',!!src);
 }
 $('choose-photo').textContent=src?'Changer l’image':'Choisir une image';
}
$('photo').addEventListener('error',()=>{$('photo').hidden=true;$('preview-no-photo').hidden=false;});
$('photo-picker-preview').addEventListener('error',()=>{$('photo-picker-preview').hidden=true;$('photo-picker-icon').removeAttribute('hidden');});
$('choose-photo').addEventListener('click',()=>$('upload').click());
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
action($('preview'),()=>{$('card-title').focus({preventScroll:true});$('card').scrollIntoView({block:'nearest'});});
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
   productStatus='all';productSearch.value='';categoryFilter.value='';syncAdminSelect(categoryFilter);renderProducts();
  }
 }catch{updated=false;}
 setPublishing(false);
 publishDialog.close();
 const focus=closeProductEditor(target.slug);
 successToast(updated?'Produit publié':'Produit publié. Actualise la liste pour voir son statut.',focus);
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

$('upload').addEventListener('change',async e=>{
 const f=e.currentTarget,file=f.files[0],epoch=editorEpoch;
 if(!file)return;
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
});

const siteForm=$('site'),siteFields=$('site-fields'),siteDialog=$('site-publish-dialog');
const siteTabs=[...siteForm.querySelectorAll('[role="tab"]')];
const siteContact=['email','phone','whatsapp','location'],siteSocial=['instagram','facebook','tiktok'];
let siteBusy=false;
function activateSiteTab(tab,focus=false){
 for(const t of siteTabs){
  const active=t===tab;
  t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;
  $(t.getAttribute('aria-controls')).hidden=!active;
 }
 if(focus)tab.focus();
}
for(const [i,t] of siteTabs.entries()){
 t.addEventListener('click',()=>activateSiteTab(t));
 t.addEventListener('keydown',e=>{
  const next={ArrowRight:(i+1)%siteTabs.length,ArrowLeft:(i+siteTabs.length-1)%siteTabs.length,Home:0,End:siteTabs.length-1}[e.key];
  if(next===undefined)return;
  e.preventDefault();activateSiteTab(siteTabs[next],true);
 });
}
const siteInput=k=>siteForm.elements[k];
const siteValue=k=>siteInput(k).value.trim();
const siteDirty=()=>[...siteContact,...siteSocial].some(k=>siteValue(k)!==(siteState.draft[k]??siteState.draft.socials[k]??''));
const sitePending=()=>JSON.stringify(siteState.draft)!==JSON.stringify(siteState.live);
function siteError(id,message=''){
 const el=$(id);el.textContent=message;el.hidden=!message;
}
function refreshSite(){
 siteFields.disabled=siteBusy||!siteState;
 if(!siteState)return;
 const dirty=siteDirty(),pending=sitePending();
 $('site-cancel').disabled=siteBusy||!dirty;
 $('site-save').disabled=siteBusy||!dirty;
 $('publish-site').hidden=dirty||!pending;
 $('publish-site').disabled=siteBusy||dirty||!pending;
 $('site-status').textContent=siteBusy?'Patientez…':dirty?'Modifications non enregistrées':pending?'Brouillon prêt à publier':'Aucune modification en cours';
}
function fillSite(){
 for(const k of siteContact)siteInput(k).value=siteState.draft[k]??'';
 for(const k of siteSocial)siteInput(k).value=siteState.draft.socials[k]??'';
 refreshSite();
}
async function loadSite(){
 siteState=await api('site');
 fillSite();
}
siteForm.addEventListener('input',()=>{siteError('site-error');refreshSite();});
$('site-cancel').addEventListener('click',()=>{if(!siteState||siteBusy)return;fillSite();siteError('site-error');(siteTabs.find(t=>t.tabIndex===0))?.focus();});
siteForm.addEventListener('submit',async e=>{
 e.preventDefault();
 if(!siteState||siteBusy||!siteDirty())return;
 if(!siteInput('email').validity.valid){
  activateSiteTab(siteTabs[0]);siteInput('email').focus();siteError('site-error','Saisis une adresse e-mail valide.');return;
 }
 const badSocial=siteSocial.find(k=>!siteInput(k).validity.valid);
 if(badSocial){
  activateSiteTab(siteTabs[1]);siteInput(badSocial).focus();siteError('site-error','Saisis un lien complet pour ce réseau social.');return;
 }
 const phone=siteValue('phone').replace(/\s+/g,'');
 if(phone&&!/^\+[1-9][0-9]{6,14}$/.test(phone)){
  activateSiteTab(siteTabs[0]);siteInput('phone').focus();siteError('site-error','Ajoute l’indicatif international au numéro de téléphone.');return;
 }
 const whatsapp=siteValue('whatsapp').replace(/\s+/g,'');
 if(whatsapp&&!/^\+[1-9][0-9]{6,14}$/.test(whatsapp)){
  activateSiteTab(siteTabs[0]);siteInput('whatsapp').focus();siteError('site-error','Ajoute l’indicatif international au numéro WhatsApp.');return;
 }
 const payload={...siteState.draft,email:siteValue('email'),phone,whatsapp,location:siteValue('location'),socials:Object.fromEntries(siteSocial.map(k=>[k,siteValue(k)])),rev:siteState.rev};
 siteBusy=true;siteError('site-error');refreshSite();
 try{await api('site/draft',payload);await loadSite();successToast('Réglages enregistrés',$('publish-site'));}
 catch(err){siteError('site-error',err.message||'Impossible d’enregistrer les réglages.');}
 finally{siteBusy=false;refreshSite();}
});
$('publish-site').addEventListener('click',()=>{
 if(!siteState||siteBusy||siteDirty()||!sitePending())return;
 siteError('site-publish-error');siteDialog.showModal();
});
$('site-publish-cancel').addEventListener('click',()=>siteDialog.close());
siteDialog.addEventListener('cancel',e=>{if(siteBusy)e.preventDefault();});
$('site-publish-confirm').addEventListener('click',async()=>{
 if(!siteState||siteBusy||siteDirty()||!sitePending())return;
 siteBusy=true;refreshSite();siteError('site-publish-error');
 for(const k of ['site-publish-confirm','site-publish-cancel'])$(k).disabled=true;
 try{await api('site/publish',{rev:siteState.rev});await loadSite();siteDialog.close();$('site-heading').focus({preventScroll:true});successToast('Réglages publiés',$('site-heading'));}
 catch(err){siteError('site-publish-error',err.message||'Impossible de publier les réglages.');}
 finally{
  siteBusy=false;refreshSite();
  for(const k of ['site-publish-confirm','site-publish-cancel'])$(k).disabled=false;
 }
});

const money=n=>new Intl.NumberFormat('fr-GN').format(n)+' GNF';
const stageLabels={new:'Reçue',preparing:'En préparation',shipping:'En livraison',delivered:'Livrée',cancelled:'Annulée'};
const nextStages={new:['preparing','cancelled'],preparing:['shipping','cancelled'],shipping:['delivered','cancelled'],delivered:[],cancelled:[]};
const paymentText=p=>p==='paid'?'Encaissé':'À encaisser';
let orderPage=1, orderEpoch=0, currentOrder=null;
async function loadOrders(){
 const seq=++orderEpoch;
 $('orders-status').textContent='Chargement des commandes…';$('orders-items').replaceChildren();$('orders-pages').hidden=true;
 try{
  const query=new URLSearchParams({status:$('order-filter').value,page:String(orderPage)});
  const result=await api('orders?'+query);
  if(seq!==orderEpoch)return;
  $('orders-status').textContent=result.items.length?'':$('order-filter').value==='all'?'Aucune commande pour le moment.':'Aucune commande avec ce statut.';
  $('orders-pages').hidden=orderPage===1&&!result.more;
  $('orders-prev').disabled=orderPage<=1;$('orders-next').disabled=!result.more;
  $('orders-items').replaceChildren(...result.items.map(o=>{
   const li=document.createElement('li'),summary=document.createElement('div'),button=document.createElement('button');
   li.className='order-row';
   const head=document.createElement('strong'),meta=document.createElement('small');
   head.textContent=o.reference;meta.textContent=[stageLabels[o.fulfillment],o.fulfillment==='cancelled'?'':paymentText(o.payment),o.delivery_fee_gnf===null?money(o.subtotal_gnf)+' · Livraison à confirmer':money(o.subtotal_gnf+o.delivery_fee_gnf)].filter(Boolean).join(' · ');
   summary.append(head,meta);button.type='button';button.className='secondary';button.textContent='Ouvrir';button.setAttribute('aria-label','Ouvrir la commande '+o.reference);
   action(button,()=>openOrder(o.reference));li.append(summary,button);return li;
  }));
 }catch{if(seq===orderEpoch)$('orders-status').textContent='Impossible de charger les commandes. Clique sur Actualiser pour réessayer.';}
}
async function openOrder(reference){
 const order=await api('orders/'+encodeURIComponent(reference));currentOrder=order;
 $('orders-list').hidden=true;$('order-detail').hidden=false;
 $('order-title').textContent='Commande '+order.reference;
 const fields=[['Client',order.customer_name],['Téléphone',order.customer_phone],...(order.customer_email?[['E-mail',order.customer_email]]:[]),['Adresse de livraison',order.delivery_address],['Date',new Intl.DateTimeFormat('fr',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Conakry'}).format(new Date(order.created_at*1000))]];
 $('order-customer').replaceChildren(...fields.flatMap(([key,val])=>{const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=key;b.textContent=val;return [a,b];}));
 $('order-lines').replaceChildren(...order.lines.map(x=>{const li=document.createElement('li');li.textContent=x.quantity+' × '+x.name+' · '+money(x.unit_price_gnf);return li;}));
 $('order-total').textContent=order.delivery_fee_gnf===null?'Sous-total : '+money(order.subtotal_gnf)+' · Frais de livraison à confirmer':'Total : '+money(order.subtotal_gnf+order.delivery_fee_gnf)+' (livraison : '+money(order.delivery_fee_gnf)+')';
 const f=$('order-form');
 f.elements.fulfillment.replaceChildren(...[order.fulfillment,...nextStages[order.fulfillment].filter(s=>s!=='cancelled'||order.payment!=='paid')].map(s=>new Option(stageLabels[s],s)));
 syncAdminSelect(f.elements.fulfillment);f.elements.payment.value=order.payment;syncPayment();$('order-title').focus();
}
function syncPayment(){
 const f=$('order-form'),canPay=['shipping','delivered'].includes(f.elements.fulfillment.value);
 if(!canPay)f.elements.payment.value='unpaid';
 f.elements.payment.disabled=!canPay||currentOrder?.payment==='paid';syncAdminSelect(f.elements.payment);
}
$('order-form').elements.fulfillment.addEventListener('change',syncPayment);
action($('order-form'),async()=>{
 if(!currentOrder)return;
 const f=$('order-form');
 await api('orders/'+encodeURIComponent(currentOrder.reference),{rev:currentOrder.rev,fulfillment:f.elements.fulfillment.value,payment:f.elements.payment.value});
 await openOrder(currentOrder.reference);note('Statuts enregistrés.');
});
$('order-filter').addEventListener('change',()=>{orderPage=1;loadOrders();});
$('orders-back').addEventListener('click',()=>{currentOrder=null;$('order-detail').hidden=true;$('orders-list').hidden=false;$('order-filter').focus();loadOrders();});
action($('orders-refresh'),()=>currentOrder?openOrder(currentOrder.reference):loadOrders());
action($('orders-prev'),()=>{orderPage--;return loadOrders();});
action($('orders-next'),()=>{orderPage++;return loadOrders();});
