export const availableStates=['available','unavailable'];
const stages=['new','preparing','shipping','delivered','cancelled'];
const transitions={new:['preparing','cancelled'],preparing:['shipping','cancelled'],shipping:['delivered','cancelled'],delivered:[],cancelled:[]};
const validRef=x=>typeof x==='string'&&/^[A-Z0-9-]{4,40}$/.test(x);
const summary='reference,created_at,fulfillment,payment,subtotal_gnf,delivery_fee_gnf,rev';
export const readCategories=async db=>(await db.prepare('SELECT slug,label FROM categories ORDER BY label COLLATE NOCASE,slug').all()).results;
export async function addCategory(db,b){
 if(typeof b.label!=='string'||b.label.trim().length<2||b.label.trim().length>48)return {status:400,error:'Le nom doit faire entre 2 et 48 caractères.'};
 const label=b.label.trim().replace(/\s+/g,' ');
 const slug=label.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 if(!slug)return {status:400,error:'Choisis un nom avec au moins une lettre ou un chiffre.'};
 const row=await db.prepare('INSERT INTO categories(slug,label) VALUES(?,?) ON CONFLICT DO NOTHING RETURNING slug,label').bind(slug,label).first();
 return row?{status:201,data:row}:{status:409,error:'Cette catégorie existe déjà.'};
}
export async function readOrders(db,url){
 const status=url.searchParams.get('status')||'all';
 const page=Number(url.searchParams.get('page')||1);
 if((status!=='all'&&!stages.includes(status))||!Number.isInteger(page)||page<1||page>10000)return {status:400,error:'Filtre invalide.'};
 const offset=(page-1)*30;
 const q=status==='all'?db.prepare('SELECT '+summary+' FROM orders ORDER BY created_at DESC, reference DESC LIMIT 31 OFFSET ?').bind(offset):db.prepare('SELECT '+summary+' FROM orders WHERE fulfillment=? ORDER BY created_at DESC,reference DESC LIMIT 31 OFFSET ?').bind(status,offset);
 const rows=(await q.all()).results;
 return {data:{items:rows.slice(0,30),more:rows.length>30,page}};
}
export async function readOrder(db,ref){
 if(!validRef(ref))return {status:404,error:'Commande introuvable.'};
 const row=await db.prepare('SELECT '+summary+',customer_name,customer_phone,delivery_address,customer_email,lines FROM orders WHERE reference=?').bind(ref).first();
 return row?{data:{...row,lines:JSON.parse(row.lines)}}:{status:404,error:'Commande introuvable.'};
}
export async function updateOrder(db,ref,b){
 if(!validRef(ref)||!Number.isSafeInteger(b.rev)||!stages.includes(b.fulfillment)||!['unpaid','paid'].includes(b.payment))return {status:400,error:'Statut invalide.'};
 const current=await db.prepare('SELECT rev,fulfillment,payment FROM orders WHERE reference=?').bind(ref).first();
 if(!current)return {status:404,error:'Commande introuvable.'};
 if(b.rev!==current.rev)return {status:409,error:'Cette commande a changé. Recharge la fiche.'};
 if(b.fulfillment!==current.fulfillment&&!transitions[current.fulfillment].includes(b.fulfillment))return {status:400,error:'Cette transition de livraison n’est pas disponible.'};
 if((b.fulfillment==='cancelled'&&b.payment==='paid')||(b.payment==='paid'&&!['shipping','delivered'].includes(b.fulfillment))||(current.payment==='paid'&&b.payment==='unpaid'))return {status:400,error:'Vérifie le statut de livraison et le paiement déjà enregistré.'};
 if(current.fulfillment===b.fulfillment&&current.payment===b.payment)return {data:{ok:true,rev:current.rev}};
 const changed=await db.prepare('UPDATE orders SET fulfillment=?,payment=?,rev=rev+1 WHERE reference=? AND rev=? RETURNING rev').bind(b.fulfillment,b.payment,ref,b.rev).first();
 return changed?{data:{ok:true,rev:changed.rev}}:{status:409,error:'Cette commande a changé. Recharge la fiche.'};
}
