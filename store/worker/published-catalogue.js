import {mediaPath,servePhoto} from './admin-media.js';
import {isPartnerLogo} from './partners.js';

const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const headers={'cache-control':'no-store','x-content-type-options':'nosniff'};
export async function readPublishedCatalogue(db){
 const [{results:rows},{results:categories}]=await db.batch([
  db.prepare('SELECT slug,live FROM products WHERE live IS NOT NULL ORDER BY slug'),
  db.prepare('SELECT slug,label FROM categories')
 ]);
 const labels=new Map(categories.map(c=>[c.slug,c.label]));
 return rows.flatMap(({slug,live})=>{
  let p;try{p=JSON.parse(live);}catch{return [];}
  if(!p||!slugPattern.test(slug)||slug.length>64||typeof p.name!=='string'||!p.name.trim()||
     typeof p.image!=='string'||!mediaPath.test(p.image)||!Number.isSafeInteger(p.price)||p.price<1)return [];
  const maxQuantity=Number.isSafeInteger(p.stock)?Math.max(0,Math.min(10,p.stock)):p.availability==='available'?10:0;
  const notes=typeof p.notes==='string'?p.notes:'';
  return [{id:slug,slug,status:'published',name:p.name,notes,description:notes,image:p.image,
    category:labels.get(p.category??'parfums')??'Produits',price:p.price,maxQuantity,inStock:maxQuantity>0}];
 });
}
export async function publishedCatalogueRoute(request,env,path){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,allow:'GET, HEAD'}});
 const head=request.method==='HEAD';
 try{
  if(path==='/api/catalogue'){
   const products=await readPublishedCatalogue(env.RECIPE_DB);
   return new Response(head?null:JSON.stringify({products}),{headers:{...headers,'content-type':'application/json; charset=utf-8'}});
  }
  const key=path.match(mediaPath)?.[1];
  if(!key)return new Response(null,{status:404,headers});
  const row=await env.RECIPE_DB.prepare(`SELECT 1 AS visible FROM products WHERE live IS NOT NULL
    AND CASE WHEN json_valid(live) THEN json_extract(live,'$.image') END = ? LIMIT 1`).bind(path).first();
  if(!row&&!await isPartnerLogo(env.RECIPE_DB,path))return new Response(null,{status:404,headers});
  return servePhoto(env.MEDIA,key,request.method,undefined,'public, max-age=31536000, immutable');
 }catch{
  return new Response(head?null:JSON.stringify({error:'Catalogue momentanément indisponible.'}),{status:503,headers:{...headers,'content-type':'application/json; charset=utf-8'}});
 }
}
