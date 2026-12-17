import {demoProducts} from './fixtures/demo-catalogue.js';
import assert from 'node:assert/strict';
import {cardActionState, relatedProducts,products,productAt} from '../src/catalogue.js';
for (const stock of [false,true]) for (const signedIn of [false,true]) {
 assert.deepEqual(cardActionState(stock,0,signedIn),{canAdd:stock,canDiscuss:signedIn});
 assert.deepEqual(cardActionState(stock,10,signedIn),{canAdd:false,canDiscuss:signedIn});
}

assert.deepEqual(products,[]);
assert.equal(productAt('/parfums/bois-nocturne'),undefined);
const item=demoProducts[0];
const analogue={...item,id:'test1'};
const outside={...item,id:'test2',category:'Other'};
assert.deepEqual(relatedProducts(item,[demoProducts[1],outside,item,analogue,demoProducts[2]]).map(p=>p.id),['test1','02','03']);

const {productSocialSummary}=await import('../src/catalogue.js');
assert.deepEqual(productSocialSummary({}),{reviews:'Aucun avis pour le moment',sales:'Ventes non renseignées'});
assert.deepEqual(productSocialSummary({reviewCount:5,salesCount:1}),{reviews:'5 avis',sales:'1 vente'});
assert.equal(productSocialSummary({salesCount:2}).sales,'2 ventes');
assert.equal(productSocialSummary({salesCount:0}).sales,'0 ventes');
