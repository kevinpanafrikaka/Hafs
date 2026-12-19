import React,{useEffect,useRef,useState} from 'react';
import {customerRequest} from './customer-api';
import {accountLoginUrl} from './account-navigation';

import {preparePhoto} from './prepare-profile-photo.js';

function Icon({type}){
 const paths={camera:'M3 7h4l2-3h6l2 3h4v13H3z M15 13a3 3 0 1 0-6 0 3 3 0 1 0 6 0',edit:'m4 20 4-.9L20 7l-3-3L5 16l-1 4Zm10-13 3 3',check:'m5 12 4 4L19 6',arrow:'M4 12h15m-6-6 6 6-6 6'};
 return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[type]}/></svg>;
}
export default function CustomerProfile(){
 const [state,setState]=useState({loading:true}),[editing,setEditing]=useState(false),[busy,setBusy]=useState(''),[notice,setNotice]=useState(null),[photoVersion,bump]=useState(0);
 const title=useRef(null),input=useRef(null),firstInput=useRef(null),editButton=useRef(null),locked=useRef(false);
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
  locked.current=true;setBusy(kind);setNotice(null);
  try{
   const {user}=await action();
   if(!user){location.replace(accountLoginUrl('/profil'));return;}
   setState({user});setNotice({message});
   if(kind==='name'){setEditing(false);requestAnimationFrame(()=>editButton.current?.focus());}
   else bump(n=>n+1);
   window.dispatchEvent(new Event('hafs-profile-updated'));
  }catch(error){setNotice({message:error.message,error:true});}
  finally{locked.current=false;setBusy('');}
 }
 function upload(e){
  const file=e.target.files?.[0];e.target.value='';
  if(file)change('photo',async()=>customerRequest('profile/photo',{image:await preparePhoto(file)}),'Photo enregistrée.');
 }
 function save(e){
  e.preventDefault();
  const data=new FormData(e.currentTarget);
  change('name',()=>customerRequest('profile',{first:data.get('first'),last:data.get('last')}),'Informations enregistrées.');
 }
 const user=state.user;
 const initials=user?[user.firstName,user.lastName].map(x=>[...x.trim()][0]??'').join('').toLocaleUpperCase('fr'):'';
 return <section className="customer-profile" aria-labelledby="account-profile-title" aria-busy={state.loading||undefined}>
  <h1 id="account-profile-title" ref={title} tabIndex={-1}>Profil</h1>
  <p className="profile-intro">Tes informations personnelles, en un coup d’œil.</p>
  {state.loading&&<p role="status">Chargement du profil…</p>}
  {state.error&&<p role="alert">{state.error}</p>}
  {user&&<div className="customer-profile-grid">
   <section className="customer-identity" aria-label="Photo de profil">
    <div className="customer-identity-label"><span>HAFS</span><span>Profil client</span></div>
    <div className="customer-avatar">
     {user.hasPhoto?<img src={'/api/customer/profile/photo?v='+photoVersion} width="256" height="256" alt="Ta photo de profil"/>:<span aria-hidden="true">{initials}</span>}
     <button type="button" className="customer-avatar-camera" onClick={()=>input.current?.click()} disabled={!!busy||editing} aria-label={user.hasPhoto?'Changer la photo':'Ajouter une photo'}><Icon type="camera"/></button>
     <input type="file" ref={input} accept="image/jpeg,image/png,image/webp" onChange={upload} hidden/>
    </div>
    <div className="customer-avatar-actions">
     <button type="button" onClick={()=>input.current?.click()} disabled={!!busy||editing}>{busy==='photo'?'Enregistrement…':user.hasPhoto?'Changer la photo':'Ajouter une photo'}</button>
     {!!user.hasPhoto&&<button type="button" onClick={()=>change('photo',()=>customerRequest('profile/photo/remove',{}),'Photo retirée.')} disabled={!!busy||editing}>Retirer</button>}
    </div>
    <p className="customer-greeting">Bonjour, {user.firstName}.</p>
   </section>
   <section className="customer-profile-panel" aria-labelledby="profile-info-title">
    <div className="customer-profile-panel-head">
     <h2 id="profile-info-title">Mes informations</h2>
     {!editing&&<button type="button" className="outline profile-edit" ref={editButton} disabled={!!busy} onClick={()=>{setNotice(null);setEditing(true);}}><Icon type="edit"/>Modifier</button>}
    </div>
    {editing?<form className="signin-form profile-edit-form" onSubmit={save}>
     <div className="signup-pair">
      <div className="signup-field"><label htmlFor="profile-first">Prénom</label><input id="profile-first" name="first" ref={firstInput} defaultValue={user.firstName} autoComplete="given-name" maxLength={80} required disabled={!!busy}/></div>
      <div className="signup-field"><label htmlFor="profile-last">Nom</label><input id="profile-last" name="last" defaultValue={user.lastName} autoComplete="family-name" maxLength={80} required disabled={!!busy}/></div>
     </div>
     <div className="profile-save-actions"><button type="submit" className="dark" disabled={!!busy}>{busy?'Enregistrement…':'Enregistrer'}</button><button type="button" className="outline" disabled={!!busy} onClick={()=>{setEditing(false);setNotice(null);requestAnimationFrame(()=>editButton.current?.focus());}}>Annuler</button></div>
    </form>:<dl className="profile-name"><dt>Nom complet</dt><dd>{user.firstName} {user.lastName}</dd></dl>}
    <div className="profile-email"><dl><dt>Adresse e-mail</dt><dd>{user.email}</dd></dl><span className="profile-verified"><Icon type="check"/>Vérifiée</span></div>
    <a href="/" className="dark profile-back">Retour à la boutique<Icon type="arrow"/></a>
   </section>
  </div>}
  {notice&&<p className="profile-feedback" role={notice.error?'alert':'status'}>{notice.message}</p>}
 </section>;
}
