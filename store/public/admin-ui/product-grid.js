const normalize=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();

export const hasUnpublishedChanges=item=>JSON.stringify(item.draft)!==JSON.stringify(item.live);
export const publicationState=item=>!item.live?'draft':hasUnpublishedChanges(item)?'pending':'live';

export function filterProducts(items,{status='all',category='',query=''}={}){
 const search=normalize(query);
 return items.filter(item=>{
  const state=publicationState(item);
  return (status==='all'||(status==='published'?!!item.live:state===status))
   &&(!category||(item.draft.category??'parfums')===category)
   &&(!search||normalize(item.draft.name).includes(search));
 });
}

export function stockQuantity(value){
 if(typeof value==='string'&&!/^\d{1,7}$/.test(value.trim()))return null;
 if(typeof value!=='string'&&typeof value!=='number')return null;
 const n=Number(value);
 return Number.isInteger(n)&&n>=0&&n<=9999999?n:null;
}
export function stockText(value){
 const n=stockQuantity(value);
 if(n===null)return 'Stock à renseigner';
 if(n===0)return 'Rupture de stock';
 return n+' en stock';
}
export function productPreview(form,categories){
 const price=Number(form.price);
 return {
  name:String(form.name??'').trim()||'Nom',
  notes:String(form.notes??'').trim()||'La description apparaîtra ici.',
  category:categories.find(x=>x.slug===form.category)?.label??'',
  price:Number.isSafeInteger(price)&&price>=1&&price<=999999999?price:null,
  stock:stockQuantity(form.stock),
 };
}
