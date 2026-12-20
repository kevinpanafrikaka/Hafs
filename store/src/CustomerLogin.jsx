import React,{useEffect,useRef,useState} from 'react';
import {customerRequest} from './customer-api';
import {Eye} from './CustomerSignIn';
import {accountReturnPath,accountSignupUrl} from './account-navigation.js';
import {toast} from './Toast';

export default function CustomerLogin(){
 const [visible,setVisible]=useState(false);
 const [busy,setBusy]=useState(false),[invalid,setInvalid]=useState(false);
 const password=useRef(null);
 // Après « Mot de passe oublié », la page arrive avec ?reinitialise=1 : toast vert.
 useEffect(()=>{if(new URLSearchParams(location.search).get('reinitialise')==='1')toast('Mot de passe modifié');},[]);
 async function login(event){
  event.preventDefault();
  if(busy)return;
  const fields=new FormData(event.currentTarget);
  setBusy(true);setInvalid(false);
  try{
   await customerRequest('login',{email:fields.get('email'),password:fields.get('password')});
   window.location.replace(accountReturnPath(new URLSearchParams(location.search).get('retour')));
  }catch(e){
   // Erreur : toast rouge, mot de passe vidé et curseur replacé dans le champ.
   toast(e.message,'error');setInvalid(true);setBusy(false);
   if(password.current){password.current.value='';password.current.focus();}
  }
 }
 return <section className="customer-login" aria-labelledby="login-title">
  <div className="customer-login-layout">
   <div className="customer-login-art" aria-hidden="true"/>
   <div className="customer-login-inner">
   <h1 id="login-title" tabIndex={-1}>Se connecter</h1>
   <p id="login-preview" className="customer-login-preview">Retrouvez votre compte HAFS.</p>
   <form className="signin-form" onSubmit={login} aria-describedby="login-preview" autoComplete="off" method="post">
    <div className="signup-field">
     <label htmlFor="login-email">Adresse e-mail</label>
     <input id="login-email" name="email" type="email" autoComplete="username" required maxLength={254} placeholder="nom@exemple.com" autoCapitalize="none" spellCheck={false}/>
    </div>
    <div className="signup-field">
     <div className="login-password-head"><label htmlFor="login-password">Mot de passe</label><a href="/mot-de-passe-oublie">Mot de passe oublié ?</a></div>
     <div className="signup-password">
      <input id="login-password" ref={password} aria-invalid={invalid||undefined} onInput={()=>setInvalid(false)} name="password" type={visible?'text':'password'} autoComplete="current-password" required maxLength={128}/>
      <button type="button" aria-label={visible?'Masquer le mot de passe':'Afficher le mot de passe'} aria-controls="login-password" onClick={()=>setVisible(!visible)}><Eye visible={visible}/></button>
     </div>
    </div>
    <button className="dark signin-cta" type="submit" disabled={busy}>{busy?'Connexion…':'Se connecter'}</button>
   </form>
   <p className="customer-login-signup">Pas encore de compte ? <a href={accountSignupUrl(new URLSearchParams(location.search).get('retour'))}>S’inscrire</a></p>
   </div>
  </div>
 </section>;
}
