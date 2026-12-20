import React,{useEffect,useRef,useState} from 'react';
import './customer-sign-in.css';
import {customerRequest} from './customer-api';
import {AuthSteps,Eye} from './CustomerSignIn';

// Mot de passe oublié : 1 e-mail → 2 code reçu par e-mail → 3 nouveau mot de passe.
// Les mêmes écrans que l'inscription, avec la route serveur /api/customer/reset/…
export default function CustomerPasswordReset(){
 const [step,setStep]=useState(0),[email,setEmail]=useState(''),[challenge,setChallenge]=useState(''),[entered,setEntered]=useState(''),[proof,setProof]=useState('');
 const [password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[visible,setVisible]=useState(false);
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const title=useRef(null),code=useRef(null);
 useEffect(()=>{(step===1?code:title).current?.focus()},[step]);
 async function run(e,action){
  e?.preventDefault();
  if(busy)return;
  setBusy(true);setError('');
  try{await action();}catch(x){setError(x.message);}finally{setBusy(false);}
 }
 const sendCode=e=>run(e,async()=>{
  const result=await customerRequest('reset/start',{email});
  setChallenge(result.id);setEntered('');setStep(1);
  setNotice(e?'':'Nouveau code envoyé. Utilisez le dernier reçu.');
 });
 const verify=e=>run(e,async()=>{
  const result=await customerRequest('reset/verify',{id:challenge,code:entered});
  setProof(result.proof);setChallenge('');setEntered('');setNotice('');setStep(2);
 });
 const finish=e=>run(e,async()=>{
  if(password!==confirmation)throw new Error('Les mots de passe ne correspondent pas.');
  await customerRequest('reset/finish',{proof,password});
  location.replace('/connexion?reinitialise=1');
 });
 const titles=['Mot de passe oublié','Vérifier votre e-mail','Nouveau mot de passe'];
 const alert=error&&<p className="signin-error" role="alert">{error}</p>;
 return <section className="customer-login customer-signup customer-reset" aria-labelledby="reset-title">
  <div className="customer-login-layout">
   <div className="customer-login-art" aria-hidden="true"/>
   <div className="customer-login-inner signin-content">
    <AuthSteps labels={['E-mail','Code','Mot de passe']} current={step}/>
    <h1 id="reset-title" tabIndex={-1} ref={title}>{titles[step]}</h1>
    {step===0?<>
     <p>Saisissez l’adresse e-mail de votre compte. Si elle correspond à un compte, vous recevrez un code à 6 chiffres.</p>
     <form className="signin-form" onSubmit={sendCode} autoComplete="off">
      <div className="signup-field"><label htmlFor="reset-email">Adresse e-mail</label>
       <input id="reset-email" type="email" required maxLength={254} placeholder="nom@exemple.com" autoCapitalize="none" spellCheck={false} value={email} onChange={e=>{setEmail(e.target.value);setError('')}}/></div>
      {alert}
      <button type="submit" className="dark signin-cta" disabled={busy}>{busy?'Envoi en cours…':'Recevoir le code'}</button>
     </form>
     <p className="customer-login-signup"><a href="/connexion">Retour à la connexion</a></p>
    </>:step===1?<>
     <p>Si un compte existe pour <strong>{email}</strong>, un code à 6 chiffres vient d’y être envoyé. Il est valable 15 minutes.</p>
     <form className="signin-form" onSubmit={verify}>
      <label htmlFor="reset-code">Code à 6 chiffres</label>
      <input id="reset-code" ref={code} className="auth-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={entered} onChange={e=>{setEntered(e.target.value.replace(/\D/g,''));setError('')}}/>
      {alert}
      <button type="submit" className="dark signin-cta" disabled={busy}>{busy?'Vérification…':'Vérifier le code'}</button>
     </form>
     <div className="signup-code-help">
      <p>Pas reçu le code ? Vérifiez vos spams.</p>
      <div className="signup-code-actions">
       <button type="button" disabled={busy} onClick={()=>sendCode()}>Renvoyer le code</button>
       <button type="button" disabled={busy} onClick={()=>{setStep(0);setError('');setNotice('')}}>Modifier l’adresse</button>
      </div>
      {notice&&<p className="signup-code-feedback" role="status">{notice}</p>}
     </div>
    </>:<>
     <p>Choisissez un nouveau mot de passe. Vos autres appareils seront déconnectés.</p>
     <form className="signin-form" onSubmit={finish} autoComplete="off">
      <div className="signup-password-pair">
       {[['reset-password','Nouveau mot de passe',password,setPassword],['reset-confirmation','Répéter le mot de passe',confirmation,setConfirmation]].map(([id,label,value,set])=><div className="signup-field" key={id}>
        <label htmlFor={id}>{label}</label>
        <div className="signup-password"><input id={id} type={visible?'text':'password'} autoComplete="new-password" required minLength={8} maxLength={128} value={value} onChange={e=>{set(e.target.value);setError('')}}/>
         <button type="button" aria-label={visible?'Masquer les mots de passe':'Afficher les mots de passe'} onClick={()=>setVisible(!visible)}><Eye visible={visible}/></button></div>
       </div>)}
      </div>
      <small className="auth-hint">Au moins 8 caractères.</small>
      {alert}
      <button type="submit" className="dark signin-cta" disabled={busy}>{busy?'Enregistrement…':'Enregistrer le mot de passe'}</button>
     </form>
    </>}
   </div>
  </div>
 </section>;
}
