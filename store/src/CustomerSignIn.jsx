import React,{useEffect,useRef,useState} from 'react';
import './customer-sign-in.css';
import {customerRequest} from './customer-api';

const exampleEmail='nom@exemple.com';

export function Eye({visible}){
 return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>{visible&&<path d="M3 3l18 18"/>}
 </svg>;
}

// Indicateur d'étapes (inscription et mot de passe oublié), même style que la fenêtre de commande.
export function AuthSteps({labels,current}){
 return <ol className="auth-steps" aria-label="Étapes">{labels.map((label,i)=><li key={label} className={i<current?'done':i===current?'current':undefined} aria-current={i===current?'step':undefined}>
  <span className="auth-step-dot">{i<current?<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>:i+1}</span><span className="auth-step-label">{label}</span>
 </li>)}</ol>;
}

export default function CustomerSignIn(){
 const [step,setStep]=useState('signup'),[values,setValues]=useState({}),[visible,setVisible]=useState({});
 const [entered,setEntered]=useState(''),[challenge,setChallenge]=useState(''),[proof,setProof]=useState(''),[error,setError]=useState(null),[busy,setBusy]=useState(false);
 const [resending,setResending]=useState(false),[resendFeedback,setResendFeedback]=useState(null);
 const title=useRef(null),code=useRef(null),confirmation=useRef(null);
 useEffect(()=>{(step==='code'?code:title).current?.focus()},[step]);
 function go(next){setError(null);setVisible({});setStep(next)}
 function field(key,label,settings={}){
  const {placeholder,type='text',required=true,maxLength=80,...rest}=settings;
  const passwordField=type==='password';
  const fieldErrorId='signup-'+key+'-error';
  return <div className="signup-field">
   <label htmlFor={'signup-'+key}>{label}{!required&&<small>facultatif</small>}</label>
   <div className={passwordField?'signup-password':undefined}>
    <input id={'signup-'+key} type={passwordField&&visible[key]?'text':type} placeholder={placeholder} required={required} maxLength={maxLength} {...rest}
     value={values[key]??''} aria-invalid={error?.field===key||undefined}
     aria-describedby={[key==='password'?'signup-password-hint':'',error?.field===key?fieldErrorId:''].filter(Boolean).join(' ')||undefined}
     onChange={e=>{setValues({...values,[key]:e.target.value});if(error?.field===key||(key==='password'&&error?.field==='passwordConfirmation'))setError(null)}}/>
    {passwordField&&<button type="button" aria-label={(visible[key]?'Masquer':'Afficher')+(key==='password'?' le mot de passe':' la confirmation du mot de passe')} onClick={()=>setVisible({...visible,[key]:!visible[key]})}><Eye visible={Boolean(visible[key])}/></button>}
   </div>
   {key==='password'&&<small id="signup-password-hint">Au moins 8 caractères.</small>}
   {error?.field===key&&<span className="signin-error" id={fieldErrorId} role="alert">{error.text}</span>}
  </div>;
 }
 async function submit(e,action){
  e.preventDefault();
  if(busy||resending)return;
  setBusy(true);setError(null);
  try{await action();}catch(e){setError({field:'global',text:e.message});}
  finally{setBusy(false);}
 }
 function requestCode(e){
  return submit(e,async()=>{
   const {first,last,email}=values;
   const result=await customerRequest('signup/start',{first,last,email});
   setChallenge(result.id);setEntered('');setResendFeedback(null);go('code');
  });
 }
 async function resendCode(){
  if(busy||resending)return;
  setResending(true);setResendFeedback(null);
  try{
   const {first,last,email}=values;
   const result=await customerRequest('signup/start',{first,last,email});
   setChallenge(result.id);setEntered('');setError(null);
   setResendFeedback({text:'Nouveau code envoyé. Utilisez le dernier reçu.'});
   code.current?.focus();
  }catch(e){
   setResendFeedback({text:e.message,error:true});
  }finally{setResending(false)}
 }
 function verify(e){
  return submit(e,async()=>{
   const result=await customerRequest('signup/verify',{id:challenge,code:entered});
   setProof(result.proof);setChallenge('');setEntered('');go('profile');
  });
 }
 function finish(e){
  e.preventDefault();
  if(busy)return;
  if(values.password!==values.passwordConfirmation){
   setError({field:'passwordConfirmation',text:'Les mots de passe ne correspondent pas.'});
   confirmation.current?.focus();
   return;
  }
  return submit(e,async()=>{
   const {password,residence,phone}=values;
   await customerRequest('signup/finish',{proof,password,residence,phone});
   setProof('');setValues({});location.replace('/profil');
  });
 }
 const requestError=error?.field==='global'&&<p className="signin-error" role="alert">{error.text}</p>;
 const titles={signup:'Créer un compte',code:'Vérifier votre e-mail',profile:'Créer votre mot de passe'};
 return <section className="customer-login customer-signup" aria-labelledby="signup-title">
  <div className="customer-login-layout">
   <div className="customer-login-art" aria-hidden="true"/>
   <div className="customer-login-inner signin-content">
    <AuthSteps labels={['E-mail','Code','Mot de passe']} current={['signup','code','profile'].indexOf(step)}/>
    <h1 id="signup-title" tabIndex={-1} ref={title}>{titles[step]}</h1>
  {step==='signup'?<>
   <p>Saisissez votre adresse e-mail pour recevoir un code de vérification.</p>
   <form className="signin-form" onSubmit={requestCode} autoComplete="off">
    <div className="signup-pair">
     {field('first','Prénom',{placeholder:'Aïcha'})}
     {field('last','Nom',{placeholder:'Diallo'})}
    </div>
    {field('email','Adresse e-mail',{placeholder:exampleEmail,type:'email',maxLength:254})}
    {requestError}
    <button type="submit" className="dark signin-cta" disabled={busy}>{busy?'Envoi en cours…':'Recevoir le code'}</button>
   </form>
   <p className="customer-login-signup">Déjà un compte ? <a href="/connexion">Se connecter</a></p>
  </>:step==='code'?<>
   <p>Saisissez le code à 6 chiffres envoyé à <strong>{values.email}</strong>.</p>
   <form className="signin-form" onSubmit={verify}>
    <label htmlFor="signin-code">Code à 6 chiffres</label>
    <input id="signin-code" ref={code} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={entered}
     onChange={e=>{setEntered(e.target.value.replace(/\D/g,''));setError(null)}} aria-invalid={!!error} aria-describedby={error?'signin-error':undefined}/>
    {error&&<span id="signin-error" className="signin-error" role="alert">{error.text}</span>}
    <button type="submit" className="dark signin-cta" disabled={busy||resending}>{busy?'Vérification…':'Vérifier le code'}</button>
   </form>
   <div className="signup-code-help">
    <p>Pas reçu le code ?</p>
    <div className="signup-code-actions">
     <button type="button" disabled={busy||resending} onClick={resendCode}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/></svg>
      {resending?'Envoi en cours…':'Renvoyer le code'}
     </button>
     <button type="button" disabled={busy||resending} onClick={()=>{setChallenge('');setEntered('');setResendFeedback(null);go('signup')}}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6 4 4M5 19l4-1 11-11-4-4L5 14l-1 6 6-1"/></svg>
      Modifier l’adresse
     </button>
    </div>
    {resendFeedback&&<p className="signup-code-feedback" role={resendFeedback.error?'alert':'status'}>{resendFeedback.text}</p>}
   </div>
  </>:step==='profile'?<>
   <p>Votre adresse e-mail est vérifiée.</p>
   <form className="signin-form" onSubmit={finish} autoComplete="off">
    <div className="signup-password-pair">
     {field('password','Mot de passe',{type:'password',autoComplete:'new-password',minLength:8,maxLength:128})}
     {field('passwordConfirmation','Répéter le mot de passe',{type:'password',autoComplete:'new-password',maxLength:128,ref:confirmation})}
    </div>
    <div className="signup-pair">
     {field('residence','Lieu de résidence',{placeholder:'Conakry',required:false,maxLength:100})}
     {field('phone','Téléphone',{placeholder:'+224 6XX XX XX XX',required:false,type:'tel',maxLength:32})}
    </div>
    {requestError}
    <button type="submit" className="dark signin-cta" disabled={busy}>{busy?'Création…':'Créer mon compte'}</button>
   </form>
  </>:null}
   </div>
  </div>
 </section>;
}
