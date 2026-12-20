import React,{useState} from 'react';
import {customerRequest} from './customer-api';
import {Eye} from './CustomerSignIn';
import {accountReturnPath} from './account-navigation.js';

export default function CustomerLogin(){
 const [visible,setVisible]=useState(false);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const reset=new URLSearchParams(location.search).get('reinitialise')==='1';
 async function login(event){
  event.preventDefault();
  if(busy)return;
  const fields=new FormData(event.currentTarget);
  setBusy(true);setError('');
  try{
   await customerRequest('login',{email:fields.get('email'),password:fields.get('password')});
   window.location.replace(accountReturnPath(new URLSearchParams(location.search).get('retour')));
  }catch(e){setError(e.message);setBusy(false);}
 }
 return <section className="customer-login" aria-labelledby="login-title">
  <div className="customer-login-layout">
   <div className="customer-login-art" aria-hidden="true"/>
   <div className="customer-login-inner">
   <h1 id="login-title" tabIndex={-1}>Se connecter</h1>
   <p id="login-preview" className="customer-login-preview">Retrouvez votre compte HAFS.</p>
   {reset&&<p className="login-reset-done" role="status">Votre mot de passe a été modifié. Connectez-vous avec le nouveau.</p>}
   <form className="signin-form" onSubmit={login} aria-describedby="login-preview" autoComplete="off" method="post">
    <div className="signup-field">
     <label htmlFor="login-email">Adresse e-mail</label>
     <input id="login-email" name="email" type="email" autoComplete="username" required maxLength={254} placeholder="nom@exemple.com" autoCapitalize="none" spellCheck={false}/>
    </div>
    <div className="signup-field">
     <div className="login-password-head"><label htmlFor="login-password">Mot de passe</label><a href="/mot-de-passe-oublie">Mot de passe oublié ?</a></div>
     <div className="signup-password">
      <input id="login-password" name="password" type={visible?'text':'password'} autoComplete="current-password" required maxLength={128}/>
      <button type="button" aria-label={visible?'Masquer le mot de passe':'Afficher le mot de passe'} aria-controls="login-password" onClick={()=>setVisible(!visible)}><Eye visible={visible}/></button>
     </div>
    </div>
    <button className="dark signin-cta" type="submit" disabled={busy}>{busy?'Connexion…':'Se connecter'}</button>
    {error&&<p className="customer-login-status" role="alert">{error}</p>}
   </form>
   <p className="customer-login-signup">Pas encore de compte ? <a href="/inscription">S’inscrire</a></p>
   </div>
  </div>
 </section>;
}
