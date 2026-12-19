// The storefront no longer ships with fictitious products.
export const products=Object.freeze([]);
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
export function selectProducts(search,catalogue=products){
 const term=fold(search);
 return catalogue.filter(p=>fold([p.name,p.category,p.sub,p.format,p.description].join(' ')).includes(term));
}
export function money(value){return String(value).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' GNF';}

export function cardActionState(inStock,quantity,signedIn,maxQuantity=10){
 return {canAdd:inStock===true&&quantity<maxQuantity,canDiscuss:signedIn===true};
}

export const productUrl=item=>'/parfums/'+item.slug;
export function productAt(path,catalogue=products){
 return catalogue.find(p=>productUrl(p)===path.replace(/\/$/,''));
}
export function relatedProducts(item, catalogue=products){
 const others=catalogue.filter(p=>p.category===item.category&&p.id!==item.id);
 const matches=p=>Boolean(item.family)&&p.family===item.family;
 return [...others.filter(matches),...others.filter(p=>!matches(p))].slice(0,6);
}

const countFormat=new Intl.NumberFormat('fr-GN');
export function productSocialSummary({reviewCount,salesCount}){
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 return {
  reviews:valid(reviewCount)&&reviewCount>0?countFormat.format(reviewCount)+' avis':'Aucun avis pour le moment',
  sales:valid(salesCount)?countFormat.format(salesCount)+' '+(salesCount===1?'vente':'ventes'):'Ventes non renseignées'
 };
}
