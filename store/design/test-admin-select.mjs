import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {enabledOption,matchingOption,enhanceAdminSelects,syncAdminSelect} from '../public/admin-ui/admin-select.js';
const options=[{label:'Parfums',value:'parfums'},{label:'Soins',value:'soins',disabled:true},{label:'Éditions',value:'editions'}];
assert.equal(enabledOption(options,0,1),2);
assert.equal(enabledOption(options,0,-1),2);
assert.equal(matchingOption(options,'e'),2);
assert.equal(matchingOption(options,'so'),-1);
class Element extends EventTarget{
 constructor(tag='div'){super();this.tagName=tag;this.children=[];this.attrs=new Map;this.dataset={};this.classList={add(){},toggle(){}};this.scrollTop=0;this.clientHeight=180;}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 getAttribute(k){return this.attrs.get(k);}
 removeAttribute(k){this.attrs.delete(k);}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;}
 querySelectorAll(s){return this.children.filter(x=>x.getAttribute('role')===s.slice(6,-1));}
 getBoundingClientRect(){return {top:48,bottom:94};}
 focus(){this.focused=true;}
}
const select=new Element('select'),doc=new Element('document');
doc.createElement=tag=>new Element(tag);globalThis.document=doc;globalThis.window={innerHeight:810};
globalThis.MutationObserver=class{observe(){}};
select.options=options;select.selectedIndex=0;select.labels=[];select.validity={valid:true};select.required=true;select.form=new Element('form');
Object.defineProperty(select,'selectedOptions',{get(){return [this.options[this.selectedIndex]];}});
select.after=shell=>{select.custom=shell;};
enhanceAdminSelects({querySelectorAll:()=>[select]});
const [trigger,list]=select.custom.children;
function key(key){const e=new Event('keydown',{cancelable:true});Object.defineProperty(e,'key',{value:key});trigger.dispatchEvent(e);}
assert.equal(trigger.getAttribute('role'),'combobox');
assert.equal(trigger.children[0].textContent,'Parfums');
let changes=0;select.addEventListener('change',()=>changes++);
key('Enter');assert.equal(list.hidden,false);
key('ArrowDown');assert.match(trigger.getAttribute('aria-activedescendant'),/option-2$/);
key('Escape');assert.equal(list.hidden,true);assert.equal(select.selectedIndex,0);
key('Enter');key('e');key('Enter');assert.equal(select.selectedIndex,2);assert.equal(changes,1);
assert.equal(trigger.children[0].textContent,'Éditions');
select.disabled=true;syncAdminSelect(select);assert.equal(trigger.tabIndex,-1);key('Enter');assert.equal(list.hidden,true);
select.hidden=true;syncAdminSelect(select);assert.equal(select.custom.hidden,true);
const source=await readFile(new URL('../public/admin-ui/app.js',import.meta.url),'utf8');
assert.match(source,/enhanceAdminSelects\(\)/);
console.log('OK: selection with keyboard, Escape, type-ahead, sync, and disabled state.');
