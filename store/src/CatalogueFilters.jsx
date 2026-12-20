import React,{useEffect,useRef,useState} from 'react';

// Tranches de prix choisies par Kevin (20/12/2026). Elles ne se chevauchent pas.
// Une tranche sans produit n'est pas proposée.
export const priceBands=[
 {id:'0-150000',min:0,max:150000,label:'Jusqu’à 150 000 GNF'},
 {id:'150001-300000',min:150001,max:300000,label:'150 000 à 300 000 GNF'},
 {id:'300001-500000',min:300001,max:500000,label:'300 000 à 500 000 GNF'}
];

export const inBand=(p,band)=>!band||(p.price>=band.min&&p.price<=band.max);
export const inCategory=(p,category)=>!category||p.category===category;

// Applique les deux filtres (catégorie + prix) à une liste de produits.
export function filterProducts(items,{category,band}){
 return items.filter(p=>inCategory(p,category)&&inBand(p,band));
}

// Une liste déroulante : un bouton qui ouvre des choix, chacun avec son nombre de produits.
function Dropdown({label,active,activeLabel,options,onPick,onClear,open,setOpen}){
 const wrap=useRef(null);
 useEffect(()=>{
  if(!open)return;
  const close=e=>{if(!wrap.current?.contains(e.target))setOpen(false)};
  const esc=e=>{if(e.key==='Escape')setOpen(false)};
  document.addEventListener('pointerdown',close);document.addEventListener('keydown',esc);
  return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',esc)};
 },[open,setOpen]);
 return <div className="filter-dropdown" ref={wrap}>
  <span className={'filter-pill'+(active?' is-active':'')+(open?' is-open':'')}>
   <button type="button" aria-haspopup="true" aria-expanded={open} onClick={()=>setOpen(!open)}>
    {active?activeLabel:label}{!active&&<span aria-hidden="true" className="filter-caret">▾</span>}
   </button>
   {active&&<button type="button" className="filter-clear" aria-label={'Retirer le filtre '+activeLabel} onClick={onClear}>✕</button>}
  </span>
  {open&&<ul className="filter-menu">
   {options.map(o=><li key={o.id}><button type="button" className={o.selected?'is-selected':''} onClick={()=>{onPick(o.id);setOpen(false)}}>
    <span>{o.label}</span><span className="filter-count">{o.count}</span>
   </button></li>)}
  </ul>}
 </div>;
}

// Ligne de titre du catalogue : « Nos produits » + Tous, Catégories, Prix.
export default function CatalogueFilters({items,category,setCategory,bandId,setBandId}){
 const [openMenu,setOpenMenu]=useState(null);
 const band=priceBands.find(b=>b.id===bandId);
 // Chaque liste compte les produits en tenant compte de l'autre filtre déjà choisi.
 const categories=[...new Set(items.map(p=>p.category))].sort((a,b)=>a.localeCompare(b,'fr'))
  .map(c=>({id:c,label:c,count:items.filter(p=>p.category===c&&inBand(p,band)).length,selected:c===category}));
 const bands=priceBands.map(b=>({...b,count:items.filter(p=>inBand(p,b)&&inCategory(p,category)).length,selected:b.id===bandId}))
  .filter(b=>b.count>0||b.selected);
 const none=!category&&!bandId;
 return <div className="catalogue-head">
  <h1 id="catalogue-title">Nos produits</h1>
  <div className="catalogue-filters" role="group" aria-label="Filtrer les produits">
   <span className={'filter-pill'+(none?' is-active':'')}><button type="button" aria-pressed={none} onClick={()=>{setCategory(null);setBandId(null);setOpenMenu(null)}}>Tous</button></span>
   <Dropdown label="Catégories" active={!!category} activeLabel={category} options={categories}
    onPick={setCategory} onClear={()=>setCategory(null)} open={openMenu==='cat'} setOpen={o=>setOpenMenu(o?'cat':null)}/>
   <Dropdown label="Prix" active={!!band} activeLabel={band?.label} options={bands}
    onPick={setBandId} onClear={()=>setBandId(null)} open={openMenu==='prix'} setOpen={o=>setOpenMenu(o?'prix':null)}/>
  </div>
 </div>;
}
