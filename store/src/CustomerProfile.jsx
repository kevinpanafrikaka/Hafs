import React,{useEffect,useRef,useState} from 'react';
import {customerRequest} from './customer-api';
import {toast} from './Toast';
import {accountLoginUrl} from './account-navigation';

import {preparePhoto} from './prepare-profile-photo.js';
import {Eye} from './CustomerSignIn';

function Icon({type}){
 const paths={camera:'M3 7h4l2-3h6l2 3h4v13H3z M15 13a3 3 0 1 0-6 0 3 3 0 1 0 6 0',edit:'m4 20 4-.9L20 7l-3-3L5 16l-1 4Zm10-13 3 3',check:'m5 12 4 4L19 6',arrow:'M4 12h15m-6-6 6 6-6 6'};
 return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[type]}/></svg>;
}
// Formulaire « Modifier le mot de passe » : ancien mot de passe, nouveau, confirmation.
function PasswordForm({onDone,onCancel}){
 const [values,setValues]=useState({current:'',password:'',confirmation:''}),[visible,setVisible]=useState({}),[busy,setBusy]=useState(false);
 const refs={current:useRef(null),password:useRef(null),confirmation:useRef(null)};
 useEffect(()=>{refs.current.current?.focus();},[]);
 async function submit(e){
  e.preventDefault();
  if(busy)return;
  if(values.password!==values.confirmation){toast('Mots de passe différents.','error');refs.confirmation.current?.focus();return;}
  setBusy(true);
  try{
   await customerRequest('profile/password',{current:values.current,password:values.password});
   toast('Mot de passe modifié');onDone();
  }catch(error){
   toast(error.message,'error');setBusy(false);
   // Ancien mot de passe faux : on le vide et on replace le curseur dedans.
   if(/actuel/.test(error.message)){setValues(v=>({...v,current:''}));requestAnimationFrame(()=>refs.current.current?.focus());}
  }
 }
 const field=(key,label,autoComplete,hint)=><div className="signup-field">
  <label htmlFor={'profile-pw-'+key}>{label}</label>
  <div className="signup-password">
   <input id={'profile-pw-'+key} ref={refs[key]} type={visible[key]?'text':'password'} autoComplete={autoComplete} required minLength={key==='current'?1:8} maxLength={128} disabled={busy}
    value={values[key]} onChange={e=>setValues({...values,[key]:e.target.value})} aria-describedby={hint?'profile-pw-hint':undefined}/>
   <button type="button" aria-label={(visible[key]?'Masquer ':'Afficher ')+label.toLowerCase()} onClick={()=>setVisible({...visible,[key]:!visible[key]})}><Eye visible={Boolean(visible[key])}/></button>
  </div>
  {hint&&<small id="profile-pw-hint">{hint}</small>}
 </div>;
 return <form className="signin-form profile-password-form" onSubmit={submit}>
  <h3>Modifier le mot de passe</h3>
  {field('current','Mot de passe actuel','current-password')}
  {field('password','Nouveau mot de passe','new-password','Au moins 8 caractères.')}
  {field('confirmation','Confirmer le nouveau mot de passe','new-password')}
  <p className="profile-password-note">Vos autres appareils seront déconnectés.</p>
  <div className="profile-save-actions"><button type="submit" className="dark profile-gold" disabled={busy}>{busy?'Enregistrement…':'Enregistrer'}</button><button type="button" className="outline" disabled={busy} onClick={onCancel}>Annuler</button></div>
 </form>;
}

export default function CustomerProfile(){
 const [state,setState]=useState({loading:true}),[editing,setEditing]=useState(false),[passwordOpen,setPasswordOpen]=useState(false),[busy,setBusy]=useState(''),[photoVersion,bump]=useState(0);
 const title=useRef(null),input=useRef(null),firstInput=useRef(null),editButton=useRef(null),passwordButton=useRef(null),locked=useRef(false);
 useEffect(()=>{
  let active=true;
  title.current?.focus();
  customerRequest('profile').then(({user})=>{
   if(!active)return;
   if(!user){location.replace(accountLoginUrl('/profil'));return;}
   setState({user});
  }).catch(e=>{if(active)setState({error:e.message});});
  return ()=>{active=false;};
 },[]);
 useEffect(()=>{if(editing)firstInput.current?.focus();},[editing]);
 async function change(kind,action,message){
  if(locked.current)return;
  locked.current=true;setBusy(kind);
  try{
   const {user}=await action();
   if(!user){location.replace(accountLoginUrl('/profil'));return;}
   setState({user});toast(message);
   if(kind==='name'){setEditing(false);requestAnimationFrame(()=>editButton.current?.focus());}
   else bump(n=>n+1);
   window.dispatchEvent(new Event('hafs-profile-updated'));
  }catch(error){toast(error.message,'error');}
  finally{locked.current=false;setBusy('');}
 }
 function upload(e){
  const file=e.target.files?.[0];e.target.value='';
  if(file)change('photo',async()=>customerRequest('profile/photo',{image:await preparePhoto(file)}),'Photo enregistrée');
 }
 function save(e){
  e.preventDefault();
  const data=new FormData(e.currentTarget);
  change('name',()=>customerRequest('profile',{first:data.get('first'),last:data.get('last')}),'Informations enregistrées');
 }
 const user=state.user;
 // Salutation : seulement le premier prénom (« Kevin Kandet Bomboh » → « Kevin »).
 const firstWord=user?user.firstName.trim().split(/\s+/)[0]:'';
 const initials=user?[user.firstName,user.lastName].map(x=>[...x.trim()][0]??'').join('').toLocaleUpperCase('fr'):'';
 return <section className="customer-profile" aria-labelledby="account-profile-title" aria-busy={state.loading||undefined}>
  <h1 id="account-profile-title" ref={title} tabIndex={-1}>Profil</h1>
  <p className="profile-intro">Vos informations personnelles, en un coup d’œil.</p>
  {state.loading&&<p role="status">Chargement du profil…</p>}
  {state.error&&<p role="alert">{state.error}</p>}
  {user&&<div className="customer-profile-grid">
   <section className="customer-identity" aria-label="Photo de profil">
    <div className="customer-identity-label"><span>HAFS</span><span>Profil client</span></div>
    <div className="customer-avatar">
     {user.hasPhoto?<img src={'/api/customer/profile/photo?v='+photoVersion} width="256" height="256" alt="Votre photo de profil"/>:<span aria-hidden="true">{initials}</span>}
     <button type="button" className="customer-avatar-camera" onClick={()=>input.current?.click()} disabled={!!busy||editing} aria-label={user.hasPhoto?'Changer la photo':'Ajouter une photo'}><Icon type="camera"/></button>
     <input type="file" ref={input} accept="image/jpeg,image/png,image/webp" onChange={upload} hidden/>
    </div>
    <div className="customer-avatar-actions">
     <button type="button" onClick={()=>input.current?.click()} disabled={!!busy||editing}>{busy==='photo'?'Enregistrement…':user.hasPhoto?'Changer la photo':'Ajouter une photo'}</button>
     {!!user.hasPhoto&&<button type="button" onClick={()=>change('photo',()=>customerRequest('profile/photo/remove',{}),'Photo retirée')} disabled={!!busy||editing}>Retirer</button>}
    </div>
    <p className="customer-greeting">Bonjour, {firstWord}.</p>
   </section>
   <section className="customer-profile-panel" aria-labelledby="profile-info-title">
    <div className="customer-profile-panel-head">
     <h2 id="profile-info-title">Mes informations</h2>
    </div>
    {editing?<form className="signin-form profile-edit-form" onSubmit={save}>
     <div className="signup-pair">
      <div className="signup-field"><label htmlFor="profile-first">Prénom</label><input id="profile-first" name="first" ref={firstInput} defaultValue={user.firstName} autoComplete="given-name" maxLength={80} required disabled={!!busy}/></div>
      <div className="signup-field"><label htmlFor="profile-last">Nom</label><input id="profile-last" name="last" defaultValue={user.lastName} autoComplete="family-name" maxLength={80} required disabled={!!busy}/></div>
     </div>
     <div className="profile-save-actions"><button type="submit" className="dark profile-gold" disabled={!!busy}>{busy?'Enregistrement…':'Enregistrer'}</button><button type="button" className="outline" disabled={!!busy} onClick={()=>{setEditing(false);requestAnimationFrame(()=>editButton.current?.focus());}}>Annuler</button></div>
    </form>:<div className="profile-row profile-name">
     <dl><dt>Nom complet</dt><dd>{user.firstName} {user.lastName}</dd></dl>
     <button type="button" className="outline profile-edit" ref={editButton} disabled={!!busy||passwordOpen} aria-label="Modifier le nom" onClick={()=>setEditing(true)}><Icon type="edit"/>Modifier</button>
    </div>}
    <div className="profile-email"><dl><dt>Adresse e-mail</dt><dd>{user.email}</dd></dl><span className="profile-verified"><Icon type="check"/>Vérifiée</span></div>
    {/* Mot de passe : une ligne avec son propre bouton « Modifier », qui ouvre le formulaire. */}
    {passwordOpen?<PasswordForm onDone={()=>{setPasswordOpen(false);requestAnimationFrame(()=>passwordButton.current?.focus());}} onCancel={()=>{setPasswordOpen(false);requestAnimationFrame(()=>passwordButton.current?.focus());}}/>:
    <div className="profile-row profile-password">
     <dl><dt>Mot de passe</dt><dd aria-label="Masqué">••••••••</dd></dl>
     <button type="button" className="outline profile-edit" ref={passwordButton} disabled={!!busy||editing} aria-label="Modifier le mot de passe" onClick={()=>setPasswordOpen(true)}><Icon type="edit"/>Modifier</button>
    </div>}
    {/* Pendant une modification, on masque « Retour à la boutique » (pas deux boutons dorés côte à côte). */}
    {!editing&&!passwordOpen&&<a href="/" className="dark profile-gold profile-back">Retour à la boutique<Icon type="arrow"/></a>}
   </section>
  </div>}
 </section>;
}
