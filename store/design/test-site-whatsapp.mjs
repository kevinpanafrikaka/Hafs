import assert from 'node:assert/strict';
import {cleanSite} from '../worker/admin-site-content.js';
const base={email:'a@b.co',phone:'+224620747534',location:'Conakry',socials:{instagram:'',facebook:'',tiktok:''},hero:{image:'',video:''}};
assert.equal(JSON.parse(cleanSite(base)).whatsapp,'');
assert.equal(JSON.parse(cleanSite({...base,whatsapp:'+224 620 74 75 34'})).whatsapp,'+224620747534');
assert.equal(cleanSite({...base,whatsapp:'620747534'}),null);
assert.equal(cleanSite({...base,whatsapp:5}),null);
console.log('OK cleanSite whatsapp');
