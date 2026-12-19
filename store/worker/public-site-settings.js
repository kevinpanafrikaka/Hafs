import {readSite} from './admin-site-content.js';

// Route publique GET /api/site-settings : coordonnées publiées depuis l'admin
// (Réglages du site → Publier). Utilisée par la vitrine pour son pied de page et sa page Contact.
// On ne renvoie que les champs publics : jamais le brouillon ni les médias.
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};

export async function publicSiteSettingsRoute(request,env){
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405,headers:{...headers,allow:'GET, HEAD'}});
 try{
  const {email,phone,location,socials}=await readSite(env.RECIPE_DB);
  const body=JSON.stringify({email,phone,location,socials});
  return new Response(request.method==='HEAD'?null:body,{headers});
 }catch{
  return new Response(JSON.stringify({error:'Réglages momentanément indisponibles.'}),{status:503,headers});
 }
}
