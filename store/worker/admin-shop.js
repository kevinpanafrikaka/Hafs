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
 const offset=(page-1)*30,list=summary+',customer_name,customer_phone,lines';
 const q=status==='all'?db.prepare('SELECT '+list+' FROM orders ORDER BY created_at DESC, reference DESC LIMIT 31 OFFSET ?').bind(offset):db.prepare('SELECT '+list+' FROM orders WHERE fulfillment=? ORDER BY created_at DESC,reference DESC LIMIT 31 OFFSET ?').bind(status,offset);
 // Résumé pour la Vue d'ensemble : frais de livraison à fixer (commandes en cours sans frais)
 // et montant à encaisser (commandes non payées, en préparation, en livraison ou livrées).
 const todoQ=db.prepare(`SELECT
  COALESCE(SUM(CASE WHEN fulfillment IN ('new','preparing','shipping') AND delivery_fee_gnf IS NULL THEN 1 ELSE 0 END),0) AS fees,
  (SELECT reference FROM orders WHERE fulfillment IN ('new','preparing','shipping') AND delivery_fee_gnf IS NULL ORDER BY created_at DESC LIMIT 1) AS feeRef,
  COALESCE(SUM(CASE WHEN payment='unpaid' AND fulfillment IN ('preparing','shipping','delivered') THEN subtotal_gnf+COALESCE(delivery_fee_gnf,0) ELSE 0 END),0) AS unpaid,
  COALESCE(SUM(CASE WHEN payment='unpaid' AND fulfillment IN ('preparing','shipping','delivered') THEN 1 ELSE 0 END),0) AS unpaidCount
  FROM orders`);
 const [rows,grouped,todo]=await Promise.all([q.all(),db.prepare('SELECT fulfillment,COUNT(*) AS n FROM orders GROUP BY fulfillment').all(),todoQ.first()]);
 // Compteurs des filtres (Toutes, Reçues, …) et nombre d'articles de chaque commande, sans renvoyer le détail des lignes.
 const counts={all:0};for(const s of stages)counts[s]=0;
 for(const g of grouped.results){if(Object.hasOwn(counts,g.fulfillment)){counts[g.fulfillment]=g.n;counts.all+=g.n;}}
 const items=rows.results.slice(0,30).map(({lines,...o})=>{let n=0;try{for(const x of JSON.parse(lines))n+=Number(x.quantity)||0;}catch{}return {...o,item_count:n};});
 return {data:{items,more:rows.results.length>30,page,counts,todo:{fees:todo.fees,feeRef:todo.feeRef??null,unpaid:todo.unpaid,unpaidCount:todo.unpaidCount}}};
}
export async function readOrder(db,ref){
 if(!validRef(ref))return {status:404,error:'Commande introuvable.'};
 const row=await db.prepare('SELECT '+summary+',customer_name,customer_phone,delivery_address,customer_email,lines FROM orders WHERE reference=?').bind(ref).first();
 return row?{data:{...row,lines:JSON.parse(row.lines)}}:{status:404,error:'Commande introuvable.'};
}
// Frais de livraison en GNF : entier entre 0 (offerte) et 10 000 000. Absents = inchangés.
const validFee=x=>Number.isSafeInteger(x)&&x>=0&&x<=10_000_000;
export async function updateOrder(db,ref,b){
 if(!validRef(ref)||!Number.isSafeInteger(b.rev)||!stages.includes(b.fulfillment)||!['unpaid','paid'].includes(b.payment))return {status:400,error:'Statut invalide.'};
 if(b.deliveryFee!==undefined&&!validFee(b.deliveryFee))return {status:400,error:'Frais de livraison invalides.'};
 const current=await db.prepare('SELECT rev,fulfillment,payment,delivery_fee_gnf FROM orders WHERE reference=?').bind(ref).first();
 if(!current)return {status:404,error:'Commande introuvable.'};
 if(b.rev!==current.rev)return {status:409,error:'Cette commande a changé. Recharge la fiche.'};
 if(b.fulfillment!==current.fulfillment&&!transitions[current.fulfillment].includes(b.fulfillment))return {status:400,error:'Cette transition de livraison n’est pas disponible.'};
 if((b.fulfillment==='cancelled'&&b.payment==='paid')||(b.payment==='paid'&&!['shipping','delivered'].includes(b.fulfillment))||(current.payment==='paid'&&b.payment==='unpaid'))return {status:400,error:'Vérifie le statut de livraison et le paiement déjà enregistré.'};
 const fee=b.deliveryFee===undefined?current.delivery_fee_gnf:b.deliveryFee;
 // Les frais sont figés une fois la commande livrée ou annulée (choix de Kevin).
 if(fee!==current.delivery_fee_gnf&&['delivered','cancelled'].includes(current.fulfillment))return {status:400,error:'Frais figés : commande terminée.'};
 if(current.fulfillment===b.fulfillment&&current.payment===b.payment&&fee===current.delivery_fee_gnf)return {data:{ok:true,rev:current.rev}};
 const changed=await db.prepare('UPDATE orders SET fulfillment=?,payment=?,delivery_fee_gnf=?,rev=rev+1 WHERE reference=? AND rev=? RETURNING rev').bind(b.fulfillment,b.payment,fee,ref,b.rev).first();
 return changed?{data:{ok:true,rev:changed.rev}}:{status:409,error:'Cette commande a changé. Recharge la fiche.'};
}
