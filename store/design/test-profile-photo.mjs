import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {preparePhoto} from '../src/prepare-profile-photo.js';
import {avatarBytes} from '../worker/customer-avatar.js';
const jpeg=await readFile(new URL('./profile-avatar-fixture.jpg',import.meta.url));
const file=new Blob([jpeg],{type:'image/jpeg'}), bitmap={width:560,height:360,close(){closed=true}};
let closed=false,crop;
globalThis.document={createElement(tag){
 assert.equal(tag,'canvas');
 return {getContext(){return {fillRect(){},drawImage(_,...coords){crop=coords}}},toDataURL(){return 'data:image/jpeg;base64,'+jpeg.toString('base64')}};
}};
globalThis.createImageBitmap=async input=>{assert.equal(input,file);return bitmap;};
assert.deepEqual(avatarBytes(await preparePhoto(file)),jpeg);
assert.deepEqual(crop,[100,0,360,360,0,0,256,256]);
assert.equal(closed,true);
await assert.rejects(preparePhoto(new Blob(['bad'],{type:'image/svg+xml'})),/JPG, PNG ou WebP/);
globalThis.createImageBitmap=async()=>{throw new Error('browser error');};
await assert.rejects(preparePhoto(file),/Impossible de lire cette image/);
console.log('OK: direct file decoding, centered crop, buffer cleanup and French error.');
