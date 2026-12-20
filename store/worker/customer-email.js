export const verificationMinutes = 10;

// purpose : 'signup' (inscription) ou 'reset' (mot de passe oublié).
export function verificationEmail(code, purpose = 'signup') {
 if (typeof code !== 'string' || !/^[0-9]{6}$/.test(code)) throw new TypeError('Code de vérification invalide');
 const reset = purpose === 'reset';
 const preheader = reset ? 'Votre code pour choisir un nouveau mot de passe sur la boutique HAFS.' : 'Vérifiez votre adresse e-mail pour créer votre compte sur la boutique HAFS.';
 const heading = reset ? 'Nouveau mot de passe' : 'Vérifiez votre adresse e-mail';
 const intro = reset ? 'Saisissez ce code sur la boutique HAFS pour choisir un nouveau mot de passe.' : 'Saisissez ce code sur la boutique HAFS pour continuer votre inscription.';
 const expiry = `Ce code est valable ${verificationMinutes} minutes.`;
 const ignore = 'Si vous n’avez pas demandé ce code, vous pouvez ignorer cet e-mail.';
 return {
  subject: reset ? 'HAFS · Réinitialiser votre mot de passe' : 'HAFS · Votre code de vérification',
  textContent: `${preheader}\n\nVotre code : ${code}\n${expiry}\n\n${ignore}`,
  htmlContent: `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${heading} · HAFS</title></head>
<body style="margin:0;padding:0;background-color:#f4f4f4;color:#141414;font-family:Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;" aria-hidden="true">${preheader}${'&nbsp;&#847;'.repeat(68)}</div>
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" bgcolor="#f4f4f4" style="width:100%;background-color:#f4f4f4;">
 <tr><td align="center" style="padding:24px 12px;">
  <!--[if mso]><table role="presentation" width="520" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" bgcolor="#ffffff" style="width:100%;max-width:520px;background-color:#ffffff;border:1px solid #dedede;">
   <tr><td align="center" bgcolor="#111111" style="background-color:#111111;color:#ffffff;padding:24px 16px;font-family:Georgia,'Times New Roman',serif;font-size:29px;line-height:34px;letter-spacing:5px;">HAFS</td></tr>
   <tr><td align="center" style="padding:32px 20px 28px;">
    <h1 style="margin:0 0 12px;color:#141414;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:34px;font-weight:normal;">${heading}</h1>
    <p style="margin:0 0 22px;color:#3d3d3d;font-size:15px;line-height:23px;">${intro}</p>
    <table role="presentation" align="center" border="0" cellpadding="0" cellspacing="0" style="margin:0 auto;">
     <tr><td align="center" bgcolor="#f4f4f4" style="padding:13px 18px;background-color:#f4f4f4;border:1px solid #dedede;border-radius:6px;color:#111111;font-family:'Courier New',monospace;font-size:35px;line-height:42px;font-weight:bold;letter-spacing:4px;white-space:nowrap;">${code}</td></tr>
    </table>
    <p style="margin:13px 0 0;color:#3d3d3d;font-size:13px;line-height:20px;">Valable <strong>${verificationMinutes} minutes</strong></p>
   </td></tr>
   <tr><td align="center" style="padding:16px 20px 19px;border-top:1px solid #dedede;color:#4d4d4d;font-size:13px;line-height:20px;">${ignore}</td></tr>
  </table>
  <!--[if mso]></td></tr></table><![endif]-->
 </td></tr>
</table>
</body></html>`
 };
}
