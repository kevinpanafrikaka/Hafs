import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const js=readFileSync(new URL('../public/admin-ui/app.js',import.meta.url),'utf8');
const els={};
function node(id){return els[id]??=(new class{
 constructor(){this.events={};this.attrs={};this.hidden=false;this.disabled=false;this.value='';this.validity={valid:true};}
 addEventListener(k,f){this.events[k]=f;}
 getAttribute(k){return this.attrs[k];}
 setAttribute(k,v){this.attrs[k]=v;}
 focus(){this.focused=true;}
 showModal(){this.open=true;}
 close(){this.open=false;}
 fire(k,e={}){return this.events[k]({preventDefault(){},...e});}
 }());}
const tabs=['contact','social'].map(k=>{const el=node('site-tab-'+k);el.setAttribute('aria-controls','site-panel-'+k);return el;});
const form=node('site');
form.querySelectorAll=()=>tabs;
form.elements=Object.fromEntries(['email','phone','whatsapp','location','instagram','facebook','tiktok'].map(k=>[k,node(k)]));
const base={email:'fixture@example.org',phone:'+224610000000',location:'Conakry',hero:{image:'/media/test.webp',video:''},socials:{instagram:'',facebook:'',tiktok:''}};
let state={draft:structuredClone(base),live:structuredClone(base),rev:1};
const scope=vm.createContext({$:node,siteState:undefined,successToast(){},api:async(path,payload)=>{
 if(path==='site')return structuredClone(state);
 assert.equal(payload.rev,state.rev);
 if(path==='site/draft'){const {rev,...draft}=payload;state={...state,draft:structuredClone(draft),rev:rev+1};}
 else if(path==='site/publish')state={...state,live:structuredClone(state.draft),rev:state.rev+1};
 else assert.fail(path);
}});
vm.runInContext(js.slice(js.indexOf("const siteForm=$('site')"),js.indexOf('\nconst money=')),scope);
await vm.runInContext('loadSite()',scope);
assert.equal(node('site-save').disabled,true);
tabs[0].fire('keydown',{key:'ArrowRight'});
assert.equal(node('site-panel-contact').hidden,true);assert.equal(node('site-panel-social').hidden,false);
node('instagram').value='https://www.instagram.com/hafs-test/';form.fire('input');
assert.equal(node('site-save').disabled,false);
node('site-cancel').fire('click');
assert.equal(node('instagram').value,'');assert.equal(node('site-save').disabled,true);
assert.equal(node('email').value,base.email);
node('email').value='public-test@example.org';
node('location').value='Guinée';form.fire('input');await form.fire('submit');
assert.equal(state.live.location,'Conakry');
assert.equal(state.draft.location,'Guinée');
assert.equal(state.draft.email,'public-test@example.org');assert.equal(state.live.email,base.email);assert.deepEqual(state.draft.hero,base.hero);
assert.equal(node('publish-site').hidden,false);
node('publish-site').fire('click');assert.equal(node('site-publish-dialog').open,true);
await node('site-publish-confirm').fire('click');
assert.equal(node('site-publish-dialog').open,false);
assert.equal(state.live.location,'Guinée');assert.equal(node('publish-site').hidden,true);
console.log('OK: tabs, cancel, draft, publish, unchanged email and media.');
