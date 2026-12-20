import React from 'react';
import {cardActionState} from './catalogue';

const icons={
 add:<><path fill="currentColor" fillRule="evenodd" stroke="none" d="M12 2a4 4 0 0 0-4 4v1H5a1 1 0 0 0-1 .9L2.7 20a1 1 0 0 0 1 1.1h16.6a1 1 0 0 0 1-1.1L20 7.9a1 1 0 0 0-1-.9h-3V6a4 4 0 0 0-4-4Zm2 5V6a2 2 0 0 0-4 0v1h4Zm-1 3.5h-2v2.8H8.2v2H11v2.8h2v-2.8h2.8v-2H13v-2.8Z"/></>,
 bag:<><path fill="currentColor" fillRule="evenodd" stroke="none" d="M12 2a4 4 0 0 0-4 4v1H5a1 1 0 0 0-1 .9L2.7 20a1 1 0 0 0 1 1.1h16.6a1 1 0 0 0 1-1.1L20 7.9a1 1 0 0 0-1-.9h-3V6a4 4 0 0 0-4-4Zm2 5V6a2 2 0 0 0-4 0v1h4Zm2 6.3H8v2h8v-2Z"/></>,
 chat:<><path fill="currentColor" stroke="none" d="M17.9 12.1c2.8.4 4.6 2.3 4.6 4.6 0 .9-.3 1.7-.8 2.4l.7 2.4-2.8-1a6.4 6.4 0 0 1-2.6.5c-2.4 0-4.4-1.2-5.1-2.9 3-.5 5.2-2.8 6-6Z"/><path fill="currentColor" fillRule="evenodd" stroke="none" d="M10 3c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-1 0-2-.2-3-.5L2 18l1.3-3.8A6.5 6.5 0 0 1 1.5 10c0-3.9 3.8-7 8.5-7Zm-4 6h8v2H6V9Z"/></>,
 lock:<><path fill="currentColor" fillRule="evenodd" stroke="none" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm3 8V7a3 3 0 0 0-6 0v3h6Zm-4 4v4h2v-4h-2Z"/></>,
};
export function CardIcon({name}){
 return <svg className={name==='lock'?'card-lock':undefined} viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>;
}
// discussHref : lien wa.me vers HAFS (bouton visible par tous).
export default function CardActions({item,quantity,onAdd,discussHref}){
 const {canAdd,canDiscuss}=cardActionState(item.inStock,quantity,Boolean(discussHref),item.maxQuantity);
 const addLabel=!item.inStock?item.name+' : rupture de stock':canAdd?'Ajouter '+item.name+' au panier':'Quantité maximale pour '+item.name;
 return <div className="card-actions">
  <button type="button" className="card-action card-action-add" disabled={!canAdd} aria-label={addLabel} title={addLabel} onClick={onAdd}><CardIcon name={canAdd?'add':'bag'}/></button>
  {canDiscuss&&<a className="card-action" href={discussHref} target="_blank" rel="noopener noreferrer" aria-label={'Poser une question sur '+item.name+' sur WhatsApp'} title="Une question ? WhatsApp"><CardIcon name="chat"/></a>}
 </div>;
}
