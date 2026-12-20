import React,{useEffect,useRef,useState} from 'react';
import {customerRequest} from './customer-api';
import {accountLoginUrl} from './account-navigation';
import {money} from './catalogue';
import {CardIcon} from './CardActions';
const date=new Intl.DateTimeFormat('fr-GN',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Conakry'});
// Statut de livraison réglé par Hafsa dans l'admin (colonne orders.fulfillment).
const stages={new:['Reçue','new'],preparing:['En préparation','progress'],shipping:['En livraison','progress'],delivered:['Livrée','done'],cancelled:['Annulée','cancelled']};
const articles=n=>n+(n>1?' articles':' article');
function Arrow(){
 return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>;
}
export default function CustomerOrders({user,settings}){
 const [orders,setOrders]=useState(null),[error,setError]=useState(''),title=useRef(null);
 useEffect(()=>{
  if(user===undefined)return;
  if(!user){location.replace(accountLoginUrl('/mes-achats'));return;}
  let active=true;
  title.current?.focus();
  customerRequest('orders').then(r=>{if(active)setOrders(r.orders);}).catch(e=>{if(active)setError(e.message);});
  return ()=>{active=false;};
 },[Boolean(user),user===undefined]);
 // Lien WhatsApp avec la référence déjà écrite, pour que HAFS retrouve la commande.
 const question=ref=>'https://wa.me/'+settings.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent('Bonjour HAFS, j’ai une question sur ma commande '+ref+' : ');
 return <section className="customer-profile customer-orders" aria-labelledby="account-orders-title">
  <h1 id="account-orders-title" ref={title} tabIndex={-1}>Mes achats</h1>
  <p className="profile-intro">Retrouvez vos commandes et leur suivi.</p>
  {error?<p role="alert">{error}</p>:orders===null?<p role="status">Chargement des achats…</p>:!orders.length?
   <div className="orders-empty">
    <span className="orders-empty-icon" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg></span>
    <h2>Aucune commande pour l’instant</h2>
    <p>Vos commandes apparaîtront ici, avec leur suivi.</p>
    <a className="dark profile-gold" href="/">Découvrir la boutique</a>
   </div>:<>
   <ul className="customer-orders-list">{orders.map(o=>{
    const [label,tone]=stages[o.fulfillment]??stages.new;
    const count=o.lines.reduce((n,l)=>n+l.quantity,0);
    return <li key={o.reference}>
     <div className="order-head">
      <div><h2>Commande {o.reference}</h2><p className="order-date">Passée le {date.format(new Date(o.createdAt*1000))} · {articles(count)}</p></div>
      <span className={'order-status '+tone}>{label}</span>
     </div>
     <ul className="order-lines">{o.lines.map((l,i)=><li key={i}><span>{l.quantity} × {l.name}</span>{Number.isFinite(l.unit_price_gnf)&&<span>{money(l.quantity*l.unit_price_gnf)}</span>}</li>)}</ul>
     {/* Frais de livraison : affichés seulement quand Hafsa les a saisis dans l'admin. */}
     {Number.isFinite(o.deliveryFee)&&<p className="order-delivery"><span>Livraison</span><span>{money(o.deliveryFee)}</span></p>}
     <p className="order-total"><strong>Total</strong><strong>{money(o.subtotal+(Number.isFinite(o.deliveryFee)?o.deliveryFee:0))}</strong></p>
     <p className="order-note">{Number.isFinite(o.deliveryFee)?'Paiement à la livraison':'Paiement à la livraison · frais de livraison confirmés par HAFS'}</p>
     <a className="order-question" href={question(o.reference)} target="_blank" rel="noopener noreferrer"><CardIcon name="whatsapp"/>Une question sur cette commande ?</a>
    </li>;})}</ul>
   <div className="orders-back"><a className="dark profile-gold profile-back" href="/">Retour à la boutique<Arrow/></a></div>
  </>}
 </section>;
}
