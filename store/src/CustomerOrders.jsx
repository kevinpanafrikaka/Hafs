import React,{useEffect,useRef,useState} from 'react';
import {customerRequest} from './customer-api';
import {accountLoginUrl} from './account-navigation';
import {money} from './catalogue';
const date=new Intl.DateTimeFormat('fr-GN',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Conakry'});
export default function CustomerOrders({user}){
 const [orders,setOrders]=useState(null),[error,setError]=useState(''),title=useRef(null);
 useEffect(()=>{
  if(user===undefined)return;
  if(!user){location.replace(accountLoginUrl('/mes-achats'));return;}
  let active=true;
  title.current?.focus();
  customerRequest('orders').then(r=>{if(active)setOrders(r.orders);}).catch(e=>{if(active)setError(e.message);});
  return ()=>{active=false;};
 },[Boolean(user),user===undefined]);
 return <section className="customer-profile" aria-labelledby="account-orders-title">
  <h1 id="account-orders-title" ref={title} tabIndex={-1}>Mes achats</h1>
  <p className="profile-intro">Les commandes de test passées avec ton compte.</p>
  {error?<p role="alert">{error}</p>:orders===null?<p role="status">Chargement des achats…</p>:!orders.length?<p>Aucune commande de test pour l’instant.</p>:
   <ul className="customer-orders-list">{orders.map(o=><li key={o.reference}>
    <p className="order-date">{date.format(new Date(o.createdAt*1000))}</p>
    <h2>Commande de test</h2>
    <ul>{o.lines.map((l,i)=><li key={i}>{l.quantity} × {l.name}</li>)}</ul>
    <p className="customer-order-total"><strong>{money(o.subtotal)}</strong><small>Réf. {o.reference}</small></p>
   </li>)}</ul>}
  <a className="dark profile-back" href="/">Retour à la boutique</a>
 </section>;
}
