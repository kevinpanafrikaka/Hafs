const widgets=new WeakMap();
let count=0;
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function enabledOption(options,index,direction){
 if(!options.length)return -1;
 let i=index;
 for(let n=0;n<options.length;n++){
  i=(i+direction+options.length)%options.length;
  if(!options[i].disabled&&!options[i].hidden)return i;
 }
 return -1;
}
export function matchingOption(options,needle,start=-1){
 for(let step=1;step<=options.length;step++){
  const i=(start+step+options.length)%options.length,entry=options[i];
  if(!entry.disabled&&!entry.hidden&&fold(entry.label).startsWith(fold(needle)))return i;
 }
 return -1;
}
export function syncAdminSelect(select){widgets.get(select)?.();}
export function enhanceAdminSelects(scope=document){
 scope.querySelectorAll('select').forEach(select=>{
  if(widgets.has(select)||select.multiple||select.size>1)return;
  const id='hafs-select-'+(++count),label=select.labels?.[0];
  let labelNode=label;
  if(label?.contains(select)){
   const field=document.createElement('div');field.className='admin-select-field';
   labelNode=document.createElement('span');labelNode.textContent=label.textContent.replace(select.textContent,'').trim();
   label.replaceWith(field);field.append(labelNode,select);
  }
  if(labelNode&&!labelNode.id)labelNode.id=id+'-label';
  const shell=document.createElement('div');shell.className='admin-select';
  const trigger=document.createElement('div');trigger.className='admin-select-trigger';trigger.id=id;
  trigger.setAttribute('role','combobox');trigger.setAttribute('aria-haspopup','listbox');
  trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',id+'-options');
  if(labelNode)trigger.setAttribute('aria-labelledby',labelNode.id);
  else trigger.setAttribute('aria-label',select.getAttribute('aria-label')||'Choisir une option');
  if(select.required)trigger.setAttribute('aria-required','true');
  if(label&&!label.contains(select)&&label===labelNode){label.addEventListener('click',e=>{e.preventDefault();if(!select.disabled)trigger.focus();});}
  const value=document.createElement('span');value.className='admin-select-value';
  const arrow=document.createElement('span');arrow.className='admin-select-arrow';arrow.setAttribute('aria-hidden','true');
  trigger.append(value,arrow);
  const list=document.createElement('div');list.className='admin-select-options';list.id=id+'-options';list.setAttribute('role','listbox');list.hidden=true;
  if(labelNode)list.setAttribute('aria-labelledby',labelNode.id);
  else list.setAttribute('aria-label',trigger.getAttribute('aria-label'));
  shell.append(trigger,list);select.after(shell);
  select.classList.add('admin-select-native');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
  let opened=false,active=-1,typed='',lastType=0;
  const options=()=>Array.from(select.options);
  function activate(next){
   active=next;
   const rows=list.querySelectorAll('[role=option]');
   for(const row of rows)row.classList.toggle('is-active',Number(row.dataset.index)===active);
   const row=Array.from(rows).find(el=>Number(el.dataset.index)===active);
   if(!row){trigger.removeAttribute('aria-activedescendant');return;}
   trigger.setAttribute('aria-activedescendant',row.id);
   if(row.offsetTop<list.scrollTop)list.scrollTop=row.offsetTop;
   else if(row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=row.offsetTop+row.offsetHeight-list.clientHeight;
  }
  function close(){
   if(!opened)return;
   opened=false;delete shell.dataset.open;list.hidden=true;trigger.setAttribute('aria-expanded','false');
   trigger.removeAttribute('aria-activedescendant');typed='';
  }
  function sync(){
   shell.hidden=select.hidden;
   trigger.setAttribute('aria-disabled',String(select.disabled));
   trigger.tabIndex=select.disabled?-1:0;
   value.textContent=select.selectedOptions[0]?.label||'Sélectionner';
   if(select.validity.valid)trigger.removeAttribute('aria-invalid');
   if(select.hidden||select.disabled){close();return;}
   if(opened){
    list.replaceChildren(...options().map((option,i)=>{
     const row=document.createElement('div');row.id=id+'-option-'+i;row.dataset.index=String(i);row.className='admin-select-choice';
     row.setAttribute('role','option');row.setAttribute('aria-selected',String(i===select.selectedIndex));row.setAttribute('aria-disabled',String(option.disabled));row.hidden=option.hidden;
     row.textContent=option.label;return row;
    }));
    activate(active);
   }
  }
  function open(){
   if(opened||select.disabled||select.hidden||!options().length)return;
   opened=true;list.hidden=false;shell.dataset.open='true';trigger.setAttribute('aria-expanded','true');
   const r=trigger.getBoundingClientRect(),below=window.innerHeight-r.bottom,above=r.top;
   shell.dataset.placement=below<160&&above>below?'top':'bottom';
   active=select.selectedIndex;
   if(active<0||options()[active]?.disabled||options()[active]?.hidden)active=enabledOption(options(),-1,1);
   sync();
  }
  function choose(index){
   const o=options()[index];if(!o||o.disabled||o.hidden){close();return;}
   const changed=select.selectedIndex!==index;select.selectedIndex=index;close();sync();
   if(changed){select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));}
  }
  trigger.addEventListener('click',()=>{if(select.disabled)return;trigger.focus();opened?close():open();});
  trigger.addEventListener('keydown',e=>{
   const key=e.key;
   if(key==='Escape'&&opened){e.preventDefault();e.stopPropagation();close();return;}
   if(key==='Tab'){close();return;}
   if(key==='Enter'||key===' '){e.preventDefault();opened?choose(active):open();return;}
   if(['ArrowDown','ArrowUp','Home','End'].includes(key)){
    e.preventDefault();
    if(!opened){open();if(key==='ArrowDown'||key==='ArrowUp')return;}
    const direction=key==='ArrowUp'||key==='End'?-1:1;
    const start=key==='Home'?-1:key==='End'?0:active;
    activate(enabledOption(options(),start,direction));return;
   }
   if(key.length===1&&!e.altKey&&!e.metaKey&&!e.ctrlKey){
    if(!opened)open();
    if(!opened)return;
    const now=Date.now(),renew=now-lastType>650;
    typed=renew?key:typed+key;lastType=now;
    const same=typed.length>1&&[...typed].every(c=>c===typed[0]);
    let match=matchingOption(options(),same?key:typed,renew||same?active:-1);
    if(match<0&&typed.length>1){typed=key;match=matchingOption(options(),key,active);}
    if(match>=0)activate(match);
   }
  });
  list.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')e.preventDefault();});
  list.addEventListener('click',e=>{const row=e.target.closest('[role=option]');if(row){choose(Number(row.dataset.index));trigger.focus();}});
  trigger.addEventListener('blur',e=>{if(e.relatedTarget&&!shell.contains(e.relatedTarget))close();});
  document.addEventListener('pointerdown',e=>{if(!shell.contains(e.target))close();});
  select.addEventListener('change',sync);
  select.addEventListener('invalid',e=>{e.preventDefault();trigger.setAttribute('aria-invalid','true');trigger.focus();});
  select.form?.addEventListener('reset',()=>queueMicrotask(sync));
  new MutationObserver(sync).observe(select,{attributes:true,childList:true,subtree:true,characterData:true});
  widgets.set(select,sync);sync();
 });
}
