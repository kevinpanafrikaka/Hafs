import React,{useEffect,useState} from 'react';

// Toasts de la boutique (choix de Kevin, 20/12) : en haut à droite, une seule ligne, sans icône ni lien.
// Vert = réussite (disparaît après 4 s). Rouge = erreur (reste jusqu'au ✕ ou jusqu'à ce que le client retape).
// Utilisation, depuis n'importe quel fichier : toast('Ajouté au panier') ou toast('Code invalide.','error').
let show=null,pending=null;
export function toast(text,type='success'){
 const item={text:String(text),type,key:Date.now()+Math.random()};
 // Si le Toaster n'est pas encore prêt (toast lancé au chargement d'une page), on le garde pour plus tard.
 if(show)show(item);else pending=item;
}

// Pour un toast à afficher APRÈS un changement de page (ex. « Compte créé » puis retour à la boutique) :
// le message est gardé dans sessionStorage, puis le Toaster de la page suivante l'affiche au chargement.
export function toastAfterReload(text,type='success'){
 try{sessionStorage.setItem('hafs-toast',JSON.stringify({text,type}));}catch{}
}

export function Toaster(){
 const [current,setCurrent]=useState(null);
 useEffect(()=>{
  show=setCurrent;
  try{
   const saved=sessionStorage.getItem('hafs-toast');
   if(saved){sessionStorage.removeItem('hafs-toast');const {text,type}=JSON.parse(saved);toast(text,type);}
  }catch{}
  if(pending){setCurrent(pending);pending=null;}
  return()=>{show=null};
 },[]);
 useEffect(()=>{
  if(!current)return;
  if(current.type!=='error'){const timer=setTimeout(()=>setCurrent(null),4000);return()=>clearTimeout(timer);}
  // Une erreur disparaît dès que le client corrige sa saisie.
  const close=()=>setCurrent(null);
  document.addEventListener('input',close);
  return()=>document.removeEventListener('input',close);
 },[current]);
 return <div className="shop-toast-region" aria-live="polite">
  {current&&<div key={current.key} className={'shop-toast '+(current.type==='error'?'error':'success')} role={current.type==='error'?'alert':'status'}>
   <span className="shop-toast-text">{current.text}</span>
   <button type="button" aria-label="Fermer le message" onClick={()=>setCurrent(null)}>✕</button>
  </div>}
 </div>;
}
