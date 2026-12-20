import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import CatalogueFilters,{filterProducts,priceBands} from './CatalogueFilters';
import {selectProducts,money,cardActionState, productAt,productUrl,relatedProducts,productSocialSummary} from './catalogue';
import './style.css';
import ShopFooter,{contactUrl} from './ShopFooter';
import {useSiteSettings} from './site-settings.js';
import CustomerSignIn from './CustomerSignIn';
import CustomerLogin from './CustomerLogin';
import CustomerPasswordReset from './CustomerPasswordReset';
import CustomerProfile from './CustomerProfile';
import CustomerOrders from './CustomerOrders';
import {accountLoginUrl} from './account-navigation.js';
import {customerRequest} from './customer-api';
import CardActions,{CardIcon} from './CardActions';
import {Toaster,toast} from './Toast';

const iconPaths={trash:<><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/></>,delivery:<><path d="M1.5 5h13v12h-2.7m-5.3 0h-5V5m13 4h4l4 4v4h-2.8m-5.2 0h.2"/><circle cx="9.2" cy="17.5" r="2.5"/><circle cx="17.2" cy="17.5" r="2.5"/></>,profile:<><circle cx="12" cy="8" r="3.25"/><path d="M5.25 20v-1.3a4.45 4.45 0 0 1 4.45-4.45h4.6a4.45 4.45 0 0 1 4.45 4.45V20"/></>,bag:<><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,search:<><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/></>,plus:<path d="M12 5v14M5 12h14"/>,close:<path d="m6 6 12 12M18 6 6 18"/>,phone:<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>,pin:<><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/></>,check:<path d="m5 12 4 4L19 6"/>,mail:<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6 8.5-6"/></>,arrow:<path d="M6 18 18 6M7 6h11v11"/>,minus:<path d="M5 12h14"/>};
function Icon({name,size=21}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>}
const adminPreview='/admin';
const profileOptions={
 admin:{label:'Administration',icon:<><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>},
 connect:{label:'Se connecter',icon:<path d="M13 5h6v14h-6M4 12h11m-4-4 4 4-4 4"/>},
 profile:{label:'Profil',icon:iconPaths.profile},
 orders:{label:'Mes achats',icon:iconPaths.bag},
 help:{label:'Besoin d’aide ?',icon:<><circle cx="12" cy="12" r="8.5"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.1-1.5 2.5M12 16.75h.01"/></>}
};
// « Kevin Kandet Bomboh » + « Bangoura » → « Kevin Bangoura » ; initiales « KB ».
const whoName=user=>[(user.firstName??'').trim().split(/\s+/)[0],user.lastName??''].join(' ').trim();
const initials=user=>[user.firstName,user.lastName].map(x=>[...(x??'').trim()][0]??'').join('').toLocaleUpperCase('fr');
function ProfileMenu({path,user,photoVersion,onLogout}){
 const [open,setOpen]=useState(false);
 const wrapper=useRef(null),trigger=useRef(null);
 const [failedPhoto,setFailedPhoto]=useState(null),[logoutError,setLogoutError]=useState(''),[loggingOut,setLoggingOut]=useState(false);
 async function logout(){
  if(loggingOut)return;
  setLoggingOut(true);setLogoutError('');
  try{await customerRequest('logout',{});onLogout();if(isProfilePath(path)||isOrdersPath(path)){location.replace('/');return;}setOpen(false);trigger.current?.focus();}
  catch(e){setLogoutError(e.message);}
  finally{setLoggingOut(false);}
 }
 useEffect(()=>{
  if(!open)return;
  const outside=e=>{if(!wrapper.current?.contains(e.target))setOpen(false)};
  const escape=e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}};
  document.addEventListener('pointerdown',outside);
  document.addEventListener('keydown',escape);
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)};
 },[open]);
 return <div className="profile-control" ref={wrapper} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
  <button className="nav-icon profile-button" ref={trigger} type="button" aria-label="Profil" aria-expanded={open} aria-controls="profile-options" onClick={()=>setOpen(!open)}>
  {user?.hasPhoto&&failedPhoto!==photoVersion?<img key={photoVersion} className="nav-profile-photo" src={'/api/customer/profile/photo?v='+photoVersion} alt="" width="40" height="40" onError={()=>setFailedPhoto(photoVersion)}/>:<Icon name="profile"/>}
  </button>
  <ul className={"profile-options"+(user?" profile-options-user":" profile-options-guest")} id="profile-options" hidden={!open}>
   {/* Client connecté : en-tête avec la photo (ou les initiales), le nom et l'e-mail du compte. */}
   {user&&<li className="profile-who">
    <span className="profile-who-avatar" aria-hidden="true">{user.hasPhoto&&failedPhoto!==photoVersion?<img src={'/api/customer/profile/photo?v='+photoVersion} alt="" width="44" height="44"/>:initials(user)}</span>
    <span className="profile-who-text"><strong title={whoName(user)}>{whoName(user)}</strong><small title={user.email}>{user.email}</small></span>
   </li>}
   {(user?['profile','orders',...(user.isAdmin?['admin']:[]),'help']:['help','connect']).map(key=>{
    const {icon}=profileOptions[key];
    const label=profileOptions[key].label;
    const content=<><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg><span>{label}</span></>;
    const href={admin:adminPreview,help:contactUrl,profile:user?'/profil':accountLoginUrl('/profil'),orders:user?'/mes-achats':accountLoginUrl('/mes-achats'),connect:accountLoginUrl(path)}[key];
    return <li key={key} className={key==='connect'?'profile-login':!user&&key==='help'?'profile-help':undefined}><a href={href}>{content}</a></li>;
   })}
   {user&&<li className="profile-connect"><button type="button" disabled={loggingOut} onClick={logout}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5H5v14h6m-2-7h11m-4-4 4 4-4 4"/></svg><span>Se déconnecter</span></button></li>}
   {logoutError&&<li className="profile-menu-error" role="alert">{logoutError}</li>}
  </ul>

 </div>;
}
// Squelette affiché pendant le chargement du catalogue : 6 cartes grises de la forme des vraies cartes.
function CatalogueSkeleton(){
 return <ul className="products catalogue-skeleton" aria-hidden="true">{Array.from({length:6},(_,i)=><li className="product" key={i}>
  <div className="media skeleton-shine"/>
  <div className="skeleton-lines"><span className="skeleton-shine"/><span className="skeleton-shine"/><span className="skeleton-shine"/><span className="skeleton-shine"/></div>
  <div className="skeleton-buttons"><span className="skeleton-shine"/><span className="skeleton-shine"/></div>
 </li>)}</ul>;
}
function ProductArt({item,detail=false}){return <img src={item.image} alt={detail?'Flacon de '+item.name:''} width={detail?544:600} height={detail?680:750} loading={detail?'eager':'lazy'} decoding="async"/>}
const isCartPath=path=>path==='/panier'||path==='/panier/';
const isLoginPath=path=>path==='/connexion'||path==='/connexion/';
const isSignupPath=path=>path==='/inscription'||path==='/inscription/';
const isResetPath=path=>path==='/mot-de-passe-oublie'||path==='/mot-de-passe-oublie/';
const isProfilePath=path=>path==='/profil'||path==='/profil/';
const isOrdersPath=path=>path==='/mes-achats'||path==='/mes-achats/';
const routeFocus=path=>path==='/'?'catalogue':isCartPath(path)?'cart-title':isLoginPath(path)?'login-title':isSignupPath(path)?'signup-title':isResetPath(path)?'reset-title':isProfilePath(path)?'account-profile-title':isOrdersPath(path)?'account-orders-title':'product-title';
const readQuery=()=>new URLSearchParams(location.search).get('q')?.slice(0,70)??'';
const regularClick=e=>!e.defaultPrevented&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey;
function readCart(){
 try{
  const result=JSON.parse(localStorage.getItem('hafs-shop-preview-cart-v1')||'{}');
  return Object.fromEntries(Object.entries(result??{}).filter(([id,n])=>/^[a-z0-9-]{1,64}$/.test(id)&&Number.isInteger(n)&&n>0&&n<=10));
 }catch{return {}}
}
const emptyDelivery={recipient:'',phone:'',email:'',address:''};
const deliveryFields=[
 ['recipient','Nom et prénom',80,'Aïcha Diallo'],
 ['phone','Numéro de téléphone',24,'6XX XX XX XX'],
 ['address','Adresse de livraison',140,'Quartier, commune, point de repère'],
 ['email','E-mail (facultatif)',254,'nom@exemple.com'],
];
// +224620000000 → +224 620 00 00 00 (autres indicatifs : inchangés).
const readablePhone=phone=>{const d=phone.replace(/\D/g,'');return /^224\d{9}$/.test(d)?'+224 '+d.slice(3,6)+' '+d.slice(6,8)+' '+d.slice(8,10)+' '+d.slice(10):phone;};
const checkoutSteps=['Coordonnées','Vérification','Confirmation'];
function App(){
 const [category,setCategory]=useState(null),[bandId,setBandId]=useState(null);
 const [query,setQuery]=useState(()=>history.state?.query??readQuery()),[path,setPath]=useState(()=>location.pathname),[cart,setCart]=useState(readCart),[notice,setNotice]=useState('');
 const [catalogue,setCatalogue]=useState(null),[catalogueFailed,setCatalogueFailed]=useState(false);
 const products=catalogue??[];
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/catalogue',{cache:'no-store',signal:controller.signal}).then(async r=>{
   if(!r.ok)throw new Error();
   const {products}=await r.json();
   if(!Array.isArray(products))throw new Error();
   if(controller.signal.aborted)return;
   setCart(old=>Object.fromEntries(products.filter(p=>old[p.id]>0&&p.maxQuantity>0).map(p=>[p.id,Math.min(old[p.id],p.maxQuantity)])));
   setCatalogue(products);
  }).catch(()=>{if(!controller.signal.aborted)setCatalogueFailed(true);});
  return ()=>controller.abort();
 },[]);
 const catalogueMessage=catalogueFailed?'Catalogue momentanément indisponible. Actualise la page pour réessayer.':'Chargement du catalogue…';
 const [searchOpen,setSearchOpen]=useState(false);
 const [user,setUser]=useState(undefined),[navbarPhoto,bumpNavbarPhoto]=useState(0),sessionSeq=useRef(0);
 useEffect(()=>{
  let active=true;
  const refresh=()=>{const seq=++sessionSeq.current;customerRequest('session').then(r=>{if(active&&seq===sessionSeq.current){setUser(r.user);bumpNavbarPhoto(v=>v+1);}}).catch(()=>{if(active&&seq===sessionSeq.current)setUser(null);});};
  refresh();window.addEventListener('hafs-profile-updated',refresh);
  return ()=>{active=false;window.removeEventListener('hafs-profile-updated',refresh);};
 },[]);
 const logoutUi=()=>{sessionSeq.current++;setUser(null);};
 const [removed,setRemoved]=useState(null);
 const checkout=useRef(null), checkoutAttempt=useRef(null), checkoutBusy=useRef(false), receiptTitle=useRef(null);
 const [copyStatus,setCopyStatus]=useState('');
 const [delivery,setDelivery]=useState(emptyDelivery),[checkoutStep,setCheckoutStep]=useState('delivery');
 const settings=useSiteSettings();
 // Lien wa.me : ouvre WhatsApp vers HAFS avec une question déjà commencée sur ce produit.
 const whatsappQuestion=p=>'https://wa.me/'+settings.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent('Bonjour HAFS, j’ai une question sur '+p.name+' ('+money(p.price)+') : ');
 const checkoutHeading=useRef(null);
 const [fieldErrors,setFieldErrors]=useState({});
 const orderReference=useRef(null);
 const [receipt,setReceipt]=useState(null),[checkoutError,setCheckoutError]=useState(''),[sending,setSending]=useState(false);
 const undoButton=useRef(null),desktopInput=useRef(null),mobileInput=useRef(null),mobileTrigger=useRef(null);
 const product=productAt(path,products),isCatalogue=path==='/',isCart=isCartPath(path),isLogin=isLoginPath(path),isSignup=isSignupPath(path),isReset=isResetPath(path),isProfile=isProfilePath(path),isOrders=isOrdersPath(path);
 const recommendations=product?relatedProducts(product,products):[];
 const social=product?productSocialSummary(product):null;
 useEffect(()=>{document.title=product?product.name+' · Boutique HAFS':isCatalogue?'Boutique HAFS · Aperçu privé':isCart?'Mon panier · Boutique HAFS':isLogin?'Connexion · Boutique HAFS':isSignup?'Inscription · Boutique HAFS':isReset?'Mot de passe oublié · Boutique HAFS':isProfile?'Profil · Boutique HAFS':isOrders?'Mes achats · Boutique HAFS':'Parfum introuvable · Boutique HAFS';},[product,isCatalogue,isCart,isLogin,isSignup,isReset,isProfile,isOrders]);
 useEffect(()=>{if(!isCart)setRemoved(null)},[isCart]);
 useEffect(()=>{
  const previous=history.scrollRestoration;
  history.scrollRestoration='manual';
  // Save the current route scroll position when leaving the page via browser Back/Forward as well.
  const savePosition=()=>{
   const state=history.state??{};
   if(state.scroll!==window.scrollY)history.replaceState({...state,scroll:window.scrollY},'');
  };
  const pop=e=>{
   const {scroll=0,focus,query:savedQuery}=e.state??{};
   flushSync(()=>{setPath(location.pathname);setQuery(savedQuery??readQuery());setSearchOpen(false)});
   requestAnimationFrame(()=>{
    (focus&&document.getElementById(focus)||document.getElementById(routeFocus(location.pathname)))?.focus({preventScroll:true});
    window.scrollTo(0,scroll);
   });
  };
  window.addEventListener('popstate',pop);
  window.addEventListener('scrollend',savePosition);
  return ()=>{history.scrollRestoration=previous;window.removeEventListener('popstate',pop);window.removeEventListener('scrollend',savePosition)};
 },[]);
 useEffect(()=>{
  if(isCatalogue)history.replaceState({...history.state,query},'');
 },[query,isCatalogue]);
 useEffect(()=>{
  const mobile=window.matchMedia('(max-width: 620px)');
  const resetSearchLayout=e=>{if(!e.matches)setSearchOpen(false)};
  mobile.addEventListener('change',resetSearchLayout);
  return ()=>mobile.removeEventListener('change',resetSearchLayout);
 },[]);
 function toggleSearch(open){
  flushSync(()=>setSearchOpen(open));
  (open?mobileInput:mobileTrigger).current?.focus();
 }
 function go(href,nextQuery,focus){
  const url=new URL(href,location.origin);
  if(url.pathname!==location.pathname||url.search!==location.search){
   history.replaceState({...history.state,query,scroll:window.scrollY,focus},'');
   history.pushState({query:nextQuery,scroll:0},'',url.pathname+url.search);
  }
  flushSync(()=>{setPath(url.pathname);setQuery(nextQuery);setSearchOpen(false)});
  document.getElementById(routeFocus(url.pathname))?.focus({preventScroll:true});
  window.scrollTo(0,0);
 }
 function submitSearch(e){
  e.preventDefault();
  if(!isCatalogue){go(query?'/?q='+encodeURIComponent(query):'/',query);return;}
  if(searchOpen)flushSync(()=>setSearchOpen(false));
  document.getElementById('catalogue').focus();
 }
 function openCart(e){
  if(!regularClick(e)||isCart)return;
  e.preventDefault();
  go('/panier','',e.currentTarget.id);
 }
 function openCatalogue(e){
  if(!regularClick(e))return;
  e.preventDefault();
  go('/','',e.currentTarget.id);
 }
 function openProduct(e,item){
  if(!regularClick(e))return;
  e.preventDefault();
  go(productUrl(item),'',e.currentTarget.id);
 }
 function renderSearch(ref,desktop=false){
  return <form className={'navbar-search'+(desktop?' desktop-search':'')} role="search" onSubmit={submitSearch}>
   <div className="search">
    <label className="search-label"><Icon name="search" size={21}/><span className="sr-only">Rechercher un produit</span><input type="search" ref={ref} placeholder="Rechercher un produit" value={query} maxLength={70} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Escape'&&searchOpen){e.preventDefault();toggleSearch(false)}}}/></label>
    {!isCatalogue&&<button className="search-run" aria-label="Afficher les résultats" type="submit"><Icon name="arrow" size={17}/></button>}
    {desktop&&query!==''&&<button className="search-clear" aria-label="Effacer la recherche" type="button" onClick={()=>{setQuery('');ref.current?.focus()}}><Icon name="close" size={17}/></button>}
   </div>
  </form>;
 }
 const searched=selectProducts(query,products),results=filterProducts(searched,{category,band:priceBands.find(b=>b.id===bandId)}),count=Object.values(cart).reduce((a,b)=>a+b,0),total=products.reduce((sum,p)=>sum+(cart[p.id]??0)*p.price,0);
 useEffect(()=>{if(!catalogue)return;try{localStorage.setItem('hafs-shop-preview-cart-v1',JSON.stringify(cart))}catch{}},[cart,catalogue]);
 const update=(p,delta)=>{if(delta>0&&!cardActionState(p.inStock,cart[p.id]??0,false,p.maxQuantity).canAdd)return;setCart(old=>{if(delta>0&&!cardActionState(p.inStock,old[p.id]??0,false,p.maxQuantity).canAdd)return old;const n=Math.max(0,Math.min(p.maxQuantity,(old[p.id]??0)+delta));const next={...old};if(n)next[p.id]=n;else delete next[p.id];return next});if(delta>0)setNotice(p.name+' ajouté au panier.');};
 // Ajout depuis une carte ou une fiche produit : toast vert (le panier lui-même a déjà ses propres retours).
 const addToCart=p=>{if(!cardActionState(p.inStock,cart[p.id]??0,false,p.maxQuantity).canAdd)return;update(p,1);toast('Ajouté au panier');};
 function removeLine(item){
  const quantity=cart[item.id]??0;
  if(!quantity)return;
  flushSync(()=>{update(item,-quantity);setRemoved({item,quantity});setNotice(item.name+' retiré du panier.');});
  undoButton.current?.focus();
 }
 function undoRemove(){
  if(!removed)return;
  const {item,quantity}=removed;
  flushSync(()=>{update(item,quantity);setRemoved(null);});
  (document.getElementById('cart-product-'+item.id)??document.getElementById('cart-title'))?.focus();
 }
 function decrease(item){
  if(cart[item.id]===1)removeLine(item);
  else {update(item,-1);setNotice('Quantité modifiée : '+(cart[item.id]-1)+' pour '+item.name+'.');}
 }
 async function copyOrderReference(){
  if(!receipt)return;
  try{
   await navigator.clipboard.writeText(receipt.reference);
   setCopyStatus('Référence copiée.');
  }catch{
   if(orderReference.current){
    const range=document.createRange();range.selectNodeContents(orderReference.current);
    const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range);
   }
   setCopyStatus('Copie automatique indisponible. Vous pouvez copier la référence sélectionnée.');
  }
 }
 function openCheckout(){
  flushSync(()=>{setDelivery(emptyDelivery);setFieldErrors({});setCheckoutStep('delivery');setCopyStatus('');setCheckoutError('')});
  checkout.current?.showModal();
  checkoutHeading.current?.focus();

 }
 function changeCheckoutStep(step){
  flushSync(()=>{setCheckoutStep(step);setCheckoutError('')});
  checkoutHeading.current?.focus();
 }
 function reviewDelivery(e){
  e.preventDefault();
  const errors={};
  const fields=e.currentTarget.elements;
  for(const key of ['recipient','address'])if(!delivery[key].trim())errors[key]='Renseignez ce champ.';
  if(!errors.address&&delivery.address.trim().length<10)errors.address='Précisez le quartier et un point de repère, par exemple « Kipé, près de la pharmacie ».';
  const phone=delivery.phone.replace(/[\s().-]/g,'').replace(/^00(?=\d{8,})/,'+');
  const formattedPhone=/^\d{9}$/.test(phone)?'+224 '+delivery.phone.trim():delivery.phone.trim();
  const validPhone=phone.startsWith('+224')?/^\+224\d{9}$/.test(phone):/^(?:\d{9}|\+[1-9]\d{7,14})$/.test(phone);
  if(!validPhone)errors.phone='Saisissez les 9 chiffres après +224, ou indiquez un autre indicatif.';
  if(delivery.email.trim()&&fields.namedItem('email').validity.typeMismatch)errors.email='Vérifiez le format, par exemple nom@exemple.com.';
  setFieldErrors(errors);
  const first=deliveryFields.find(([key])=>errors[key]);
  if(first){fields.namedItem(first[0]).focus();return;}
  const details={...delivery,phone:formattedPhone};
  const signature=JSON.stringify({cart:Object.entries(cart).sort(),delivery:details});
  if(checkoutAttempt.current?.signature!==signature)checkoutAttempt.current={signature,attempt:crypto.randomUUID()};
  setDelivery(details);
  changeCheckoutStep('review');
 }
 async function confirmCheckout(){
  if(checkoutBusy.current||!checkoutAttempt.current||checkoutStep!=='review')return;
  checkoutBusy.current=true;
  setSending(true);
  setCheckoutError('');
  try{
   const response=await fetch('/api/order-requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cart,delivery,attempt:checkoutAttempt.current.attempt}),signal:AbortSignal.timeout(15000)});
   const result=await response.json().catch(()=>null);
   if(!response.ok||!result?.reference)throw new Error(result?.error||'Impossible d’enregistrer la commande. Réessayez.');
   checkoutAttempt.current=null;
   // Message WhatsApp déjà rédigé : référence, produits, total et coordonnées de livraison.
   // *texte* = gras dans WhatsApp. Le lien final ouvre la commande dans l'admin (connexion obligatoire).
   const lines=products.filter(item=>cart[item.id]).map(item=>'• '+cart[item.id]+' × '+item.name+' : '+money(item.price*cart[item.id]));
   const message=['Bonjour HAFS 👋','Je souhaite confirmer ma commande *'+result.reference+'* du '+new Intl.DateTimeFormat('fr-FR',{timeZone:'Africa/Conakry'}).format(new Date())+'.','','*Articles*',...lines,'*Total des produits : '+money(result.subtotal)+'*','Livraison : à discuter · Paiement : à la livraison','','*Livraison*','Nom : '+delivery.recipient,'Téléphone : '+readablePhone(delivery.phone),'Adresse : '+delivery.address,'','Merci de me confirmer les frais et le jour de livraison.','','Lien pour HAFS : '+location.origin+'/admin?commande='+result.reference].join('\n');
   const whatsappUrl='https://wa.me/'+settings.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent(message);
   const ordered=products.filter(item=>cart[item.id]);
   flushSync(()=>{setReceipt({...result,whatsappUrl,firstName:delivery.recipient.trim().split(/\s+/)[0],count:ordered.reduce((n,item)=>n+cart[item.id],0),images:ordered.slice(0,3).map(item=>item.image)});setCart({});setRemoved(null);setDelivery(emptyDelivery)});
   receiptTitle.current?.focus();
  }catch(error){setCheckoutError(error.name==='TypeError'||error.name==='TimeoutError'?'Connexion interrompue. Réessayez : la même commande ne sera pas enregistrée deux fois.':error.message);}
  finally{checkoutBusy.current=false;setSending(false);}
 }
 function renderCart(){
  const items=products.filter(item=>cart[item.id]);
  return <section className="cart-page" aria-labelledby="cart-title">
    <header className="cart-heading">
     <h1 id="cart-title" tabIndex="-1">Mon panier</h1>
     {items.length>0&&<p className="cart-count">{count} article{count>1?'s':''}</p>}
    </header>
    {removed&&<div className="cart-feedback"><p><strong>{removed.item.name}</strong> retiré du panier.</p><button type="button" ref={undoButton} onClick={undoRemove}>Annuler</button></div>}
    {items.length?<div className="cart-layout">
     {/* Liste des articles : photo, nom, prix à l'unité, quantité, « Retirer » et total de la ligne. */}
     <div className="cart-main">
      <ul className="cart-lines" aria-label="Articles du panier">{items.map(item=>{
       const quantity=cart[item.id], canAdd=cardActionState(item.inStock,quantity,false,item.maxQuantity).canAdd;
       return <li className="cart-line" key={item.id}>
        <a className="cart-entry" href={productUrl(item)} id={'cart-product-'+item.id} onClick={e=>openProduct(e,item)} aria-labelledby={'cart-name-'+item.id}>
         <div className="cart-art"><ProductArt item={item}/></div>
        </a>
        <div className="cart-item">
         <h2 id={'cart-name-'+item.id}>{item.name}</h2>
         <p className="cart-unit">{money(item.price)} l’unité</p>
         <strong className="cart-line-amount" aria-label={'Total pour '+item.name+' : '+money(item.price*quantity)}>{money(item.price*quantity)}</strong>
         <div className="cart-item-actions">
          <div className="stepper" role="group" aria-label={'Quantité de '+item.name}>
           <button type="button" onClick={()=>decrease(item)} aria-label={'Retirer un '+item.name}><Icon name="minus" size={16}/></button>
           <span>{quantity}</span>
           <button type="button" disabled={!canAdd} onClick={()=>update(item,1)} aria-label={'Ajouter un '+item.name}><Icon name="plus" size={16}/></button>
          </div>
          <button className="cart-remove" type="button" aria-label={'Retirer '+item.name+' du panier'} onClick={()=>removeLine(item)}>Retirer</button>
         </div>
        </div>
       </li>;
      })}</ul>
      <a href="/" className="cart-continue" onClick={openCatalogue}>← Continuer mes achats</a>
     </div>
     {/* Récapitulatif : reste visible à droite sur ordinateur. */}
     <aside className="cart-summary" aria-labelledby="cart-summary-title">
      <h2 id="cart-summary-title">Récapitulatif</h2>
      <dl className="cart-summary-lines">
       <div><dt>Produits ({count})</dt><dd>{money(total)}</dd></div>
       <div><dt>Livraison</dt><dd>À discuter</dd></div>
       <div className="cart-total"><dt>Total des produits</dt><dd>{money(total)}</dd></div>
      </dl>
      <button type="button" className="dark cart-cta cart-test-start" onClick={openCheckout}>Commander</button>
      <p className="cart-pay-title" id="cart-pay-title">Paiement à la livraison par</p>
      <ul className="payment-methods" aria-labelledby="cart-pay-title">
       {[['Orange Money','orange.svg'],['MoMo','momo.webp'],['PayCard','paycard.png'],['Kulu','kulu.svg']].map(([name,file])=>
        <li key={name}><img src={'/assets/pay-'+file} alt={name} decoding="async"/></li>)}
      </ul>
     </aside>
     {/* Sur mobile : barre fixe en bas avec le total et « Commander ». */}
     <div className="cart-mobile-bar" aria-hidden="true">
      <div><span>Total</span><strong>{money(total)}</strong></div>
      <button type="button" className="dark cart-cta" tabIndex="-1" onClick={openCheckout}>Commander</button>
     </div>
    </div>:<div className="cart-empty"><span className="cart-empty-icon"><Icon name="bag" size={28}/></span><h2>Votre panier est vide</h2><p className="muted">Les produits que vous ajoutez apparaîtront ici.</p><a href="/" className="dark cart-cta" id="cart-discover" onClick={openCatalogue}>Découvrir les produits</a></div>}
    <dialog ref={checkout} className="cart-test-dialog" aria-labelledby="test-order-title" onCancel={e=>{if(checkoutBusy.current)e.preventDefault()}} onClose={()=>{setDelivery(emptyDelivery);if(receipt){setReceipt(null);document.getElementById('cart-title')?.focus()}}}>
     {/* En-tête commun aux 3 écrans : étapes (1 Coordonnées → 2 Vérification → 3 Confirmation) et bouton fermer. */}
     <div className="checkout-top">
      <ol className="checkout-steps" aria-label="Étapes de la commande">{checkoutSteps.map((label,i)=>{
       const current=receipt?2:checkoutStep==='delivery'?0:1;
       return <li key={label} className={i<current?'done':i===current?'current':undefined} aria-current={i===current?'step':undefined}><span className="checkout-step-dot">{i<current?<Icon name="check" size={13}/>:i+1}</span><span className="checkout-step-label">{label}</span></li>;
      })}</ol>
      <button type="button" className="checkout-close" aria-label="Fermer" disabled={sending} onClick={()=>checkout.current?.close()}><Icon name="close" size={18}/></button>
     </div>
     {receipt?<div className="cart-receipt">
      <div className="cart-receipt-check" aria-hidden="true"><Icon name="check" size={30}/></div>
      <div className="checkout-title"><h2 id="test-order-title" tabIndex="-1" ref={receiptTitle}>Merci{receipt.firstName?', '+receipt.firstName:''}&#8239;!</h2><p>Votre commande est enregistrée.</p></div>
      <div className="checkout-card">
       <div className="cart-receipt-ref"><div><p className="checkout-card-title">Référence</p><strong ref={orderReference} className="cart-test-reference">{receipt.reference}</strong></div><button type="button" className="checkout-pill" aria-label="Copier la référence" onClick={copyOrderReference}>Copier</button></div>
       <p className="cart-copy-status" role="status">{copyStatus}</p>
       <dl className="checkout-summary">
        <div><dt>{receipt.count} article{receipt.count>1?'s':''}</dt><dd className="checkout-thumbs">{receipt.images.map(src=><img key={src} src={src} alt="" width="30" height="36"/>)}</dd></div>
        <div><dt>Total des produits</dt><dd><strong>{money(receipt.subtotal)}</strong></dd></div>
        <div><dt>Paiement</dt><dd>À la livraison</dd></div>
       </dl>
      </div>
      <p className="checkout-last-step"><strong>Dernière étape</strong>Envoyez votre commande sur WhatsApp pour fixer la livraison avec HAFS.</p>
      <a className="checkout-whatsapp" href={receipt.whatsappUrl} target="_blank" rel="noopener noreferrer"><CardIcon name="whatsapp"/>Envoyer sur WhatsApp</a>
      <a href="/" className="checkout-continue" onClick={e=>{checkout.current?.close();openCatalogue(e)}}>Continuer mes achats</a>
     </div>:checkoutStep==='delivery'?<>
      <div className="cart-test-heading checkout-title"><h2 id="test-order-title" tabIndex="-1" ref={checkoutHeading}>Coordonnées de livraison</h2><p>Pour que HAFS puisse vous livrer et vous contacter.</p></div>
      {/* Mini-récapitulatif : le client garde sa commande sous les yeux. */}
      <div className="checkout-mini"><span className="checkout-thumbs">{items.slice(0,3).map(item=><img key={item.id} src={item.image} alt="" width="38" height="46"/>)}<span>{count} article{count>1?'s':''}</span></span><strong>{money(total)}</strong></div>
      <form noValidate autoComplete="off" className="cart-delivery-form" onSubmit={reviewDelivery}>
       {deliveryFields.map(([key,label,limit,example])=>{
        const error=fieldErrors[key];
        const input=<input id={'delivery-'+key} name={key} autoComplete="off" type={key==='phone'?'tel':key==='email'?'email':'text'} inputMode={key==='phone'?'tel':key==='email'?'email':undefined} maxLength={limit} required={key!=='email'} aria-invalid={error?true:undefined} aria-describedby={error?'delivery-'+key+'-error':undefined} placeholder={example} value={delivery[key]} onChange={e=>{setFieldErrors(previous=>({...previous,[key]:''}));setDelivery({...delivery,[key]:e.target.value})}}/>;
        return <div key={key} className="cart-delivery-field">
         <label htmlFor={'delivery-'+key}>{label}</label>
         {key==='phone'?<div className="checkout-phone"><span aria-hidden="true">+224</span>{input}</div>:input}
         {error&&<p id={'delivery-'+key+'-error'} role="alert" className="cart-field-error">{error}</p>}
        </div>;
       })}
       <div className="cart-test-actions cart-delivery-wide"><button type="button" className="secondary cart-cta" onClick={()=>checkout.current?.close()}>Retour</button><button className="dark cart-cta" type="submit">Continuer</button></div>
      </form>
     </>:<>
      <div className="cart-test-heading checkout-title"><h2 id="test-order-title" tabIndex="-1" ref={checkoutHeading}>Vérifier la commande</h2></div>
      <section className="checkout-card" aria-labelledby="checkout-delivery-title">
       <div className="checkout-card-head"><h3 id="checkout-delivery-title" className="checkout-card-title">Livraison</h3><button type="button" className="checkout-link" disabled={sending} onClick={()=>changeCheckoutStep('delivery')}>Modifier</button></div>
       <ul className="checkout-contact">
        <li><Icon name="profile" size={17}/><strong>{delivery.recipient}</strong></li>
        <li><Icon name="phone" size={17}/>{readablePhone(delivery.phone)}</li>
        <li><Icon name="pin" size={17}/>{delivery.address}</li>
        {delivery.email&&<li><Icon name="mail" size={17}/>{delivery.email}</li>}
       </ul>
      </section>
      <section className="checkout-card" aria-labelledby="checkout-items-title">
       <h3 id="checkout-items-title" className="checkout-card-title">Articles ({count})</h3>
       <ul className="checkout-items">{items.map(item=><li key={item.id}><img src={item.image} alt="" width="40" height="48"/><span><strong>{item.name}</strong><span>Quantité : {cart[item.id]}</span></span><span>{money(item.price*cart[item.id])}</span></li>)}</ul>
      </section>
      <dl className="cart-test-totals"><div><dt>Total des produits</dt><dd>{money(total)}</dd></div><div><dt>Frais de livraison</dt><dd>À discuter</dd></div><div><dt>Paiement</dt><dd>À la livraison</dd></div></dl>
      <p className="cart-test-disclaimer">Livraison et rendez-vous à confirmer avec HAFS sur WhatsApp.</p>
      {checkoutError&&<p role="alert">{checkoutError}</p>}
      <div className="cart-test-actions"><button type="button" className="secondary cart-cta" disabled={sending} onClick={()=>changeCheckoutStep('delivery')}>Retour</button><button type="button" className="dark cart-cta" disabled={sending} onClick={confirmCheckout}>{sending?'Envoi…':'Envoyer la commande'}</button></div>
     </>}
    </dialog>
   </section>;
 }
 function renderProducts(items,label){
  return <ul className="products" aria-label={label}>{items.map(p=><li className="product" key={p.id}>
   <a className="product-entry" href={productUrl(p)} id={'card-'+p.id} aria-labelledby={'card-title-'+p.id} onClick={e=>openProduct(e,p)}>
    <div className="media"><ProductArt item={p}/></div>
    <div className="product-copy"><h2 id={'card-title-'+p.id}>{p.name}</h2><p className="product-description">{p.description}</p><p className="product-card-price">{money(p.price)}</p></div>
   </a>
   <div className="product-info"><CardActions item={p} quantity={cart[p.id]??0} onAdd={()=>addToCart(p)} discussHref={whatsappQuestion(p)}/></div>
  </li>)}</ul>;
 }
 return <>
  <a className="skip" href={'#'+routeFocus(path)}>{isCatalogue?"Aller au catalogue":isCart?"Aller au panier":isLogin?"Aller à la connexion":isSignup?"Aller à l’inscription":isReset?"Aller au formulaire":isProfile?"Aller au profil":isOrders?"Aller à mes achats":"Aller au produit"}</a>
  <header className="shop-header">
   {searchOpen? <div className="shell header-inner is-searching">{renderSearch(mobileInput)}<button className="nav-icon search-close" type="button" onClick={()=>toggleSearch(false)} aria-label="Fermer la recherche"><Icon name="close"/></button></div>:
   <div className="shell header-inner">
    <a href="/" className="brand" aria-label="Boutique HAFS"><img src="/assets/hafs.svg" width="80" height="38" alt="HAFS"/></a>
    {renderSearch(desktopInput,true)}
    <div className="nav-actions">
     <button className="nav-icon search-open" type="button" ref={mobileTrigger} onClick={()=>toggleSearch(true)} aria-label="Ouvrir la recherche"><Icon name="search"/></button>
     <a className="nav-icon bag" id="nav-cart" href="/panier" aria-current={isCart?"page":undefined} onClick={openCart} aria-label={count?'Panier : '+count+' article'+(count===1?'':'s'):'Panier vide'}><Icon name="bag"/>{count>0&&<span className="bag-count" aria-hidden="true">{count}</span>}</a>
     <ProfileMenu key={path} path={path} user={user} photoVersion={navbarPhoto} onLogout={logoutUi}/>
    </div>
   </div>}
  </header>
  <main className="shell">
   {isSignup?<CustomerSignIn/>:isReset?<CustomerPasswordReset/>:isLogin?<CustomerLogin/>:isProfile?<CustomerProfile/>:isOrders?<CustomerOrders user={user} settings={settings}/>:isCart?(catalogue?renderCart():<p className="catalogue-empty" role="status">{catalogueMessage}</p>):isCatalogue?<section id="catalogue" className="catalogue" tabIndex="-1" aria-labelledby="catalogue-title">
    {catalogue&&products.length>0&&<CatalogueFilters items={searched} category={category} setCategory={setCategory} bandId={bandId} setBandId={setBandId}/>}{!(catalogue&&products.length>0)&&<h1 className="sr-only" id="catalogue-title">Nos produits</h1>}<p className="sr-only" role="status">{results.length} produit{results.length!==1?'s':''}</p>
    {!catalogue?(catalogueFailed?<p className="catalogue-empty" role="status">{catalogueMessage}</p>:<><p className="sr-only" role="status">{catalogueMessage}</p><CatalogueSkeleton/></>):results.length?renderProducts(results,'Produits'):!products.length?<div className="catalogue-empty"><h2>Les produits arrivent bientôt</h2><p>Le catalogue HAFS est en préparation.</p></div>:(category||bandId)&&searched.length?<div className="catalogue-empty"><h2>Aucun produit dans cette sélection</h2><p>Essaie une autre catégorie ou une autre tranche de prix.</p><button className="outline" type="button" onClick={()=>{setCategory(null);setBandId(null)}}>Tout afficher</button></div>:<div className="catalogue-empty"><h2>Aucun produit trouvé</h2><p>Essaie un autre nom ou une note olfactive.</p><button className="outline" type="button" onClick={()=>setQuery('')}>Effacer la recherche</button></div>}
   </section>:<div className="product-page">
    {!catalogue?<p className="catalogue-empty" role="status">{catalogueMessage}</p>:product?<><article className="product-hero" aria-labelledby="product-title">
     <div className="product-hero-art"><ProductArt item={product} detail/></div>
     <div className="product-hero-info">
      <div className="product-content">
       <div className="product-summary">
        <a className="product-back" href="/" onClick={e=>{e.preventDefault();go('/','')}}>← Tous les produits</a>
        <h1 id="product-title" tabIndex="-1">{product.name}</h1>
        <p className="product-hero-description">{product.description}</p>
        {/* On n'affiche les avis et les ventes que s'il y en a : « Aucun avis » ferait mauvaise impression. */}
        {(product.reviewCount>0||product.salesCount>0)&&<ul className="product-social" aria-label="Avis et ventes">
         {product.reviewCount>0&&<li>{social.reviews}</li>}{product.salesCount>0&&<li>{social.sales}</li>}
        </ul>}
       </div>
      </div>
      <span className="product-divider" aria-hidden="true"/>
      <section className="product-purchase" aria-label="Achat">
        {(cart[product.id]??0)>0&&<p className="product-cart-confirmation">{cart[product.id]} dans le panier</p>}
        <div className="product-buy-row">
         <strong className="product-price">{money(product.price)}</strong>
         <div className="product-action-buttons">
          <button className="dark" type="button" disabled={!cardActionState(product.inStock,cart[product.id]??0,false,product.maxQuantity).canAdd} onClick={()=>addToCart(product)}><CardIcon name={cardActionState(product.inStock,cart[product.id]??0,false,product.maxQuantity).canAdd?'add':'bag'}/>{!product.inStock?'Rupture de stock':(cart[product.id]??0)>=product.maxQuantity?'Quantité maximale atteinte':'Ajouter au panier'}</button>
          {/* Lien wa.me : ouvre WhatsApp vers HAFS avec une question déjà commencée sur ce produit. */}
          <a className="outline product-whatsapp" href={whatsappQuestion(product)} target="_blank" rel="noopener noreferrer"><CardIcon name="whatsapp"/>Une question ? WhatsApp</a>
         </div>
        </div>
       </section>
      <section className="product-payment" aria-label="Paiement">
        <h2 className="payment-title"><Icon name="delivery" size={20}/>Paiement à la livraison</h2>
        <p className="payment-description">Commandez maintenant, payez à la réception.</p>
        <h3 className="payment-methods-title" id="payment-methods-title">Payez à la livraison par</h3>
        <ul className="payment-methods" aria-labelledby="payment-methods-title">
         {[['Orange Money','orange.svg'],['MoMo','momo.webp'],['PayCard','paycard.png'],['Kulu','kulu.svg']].map(([name,file])=>
          <li key={name}><img src={'/assets/pay-'+file} alt={name} decoding="async"/></li>
         )}
        </ul>
       </section>
     </div>
    </article>
    {!!recommendations.length&&<section className="related-products" aria-label="Parfums suggérés">
     <h2 className="related-title">Vous aimerez aussi</h2>
     {renderProducts(recommendations,'Autres parfums')}
    </section>}</>:<section className="catalogue-empty"><h1 id="product-title" tabIndex="-1">Parfum introuvable</h1><p>Reviens au catalogue pour découvrir les parfums disponibles.</p></section>}
   </div>}
  </main>
  <ShopFooter catalogueHref={isCatalogue?"#catalogue":"/#catalogue"} settings={settings}/>
  <p className="sr-only" role="status">{notice}</p>
  <Toaster/>


 </>
}
createRoot(document.getElementById('root')).render(<App/>);
