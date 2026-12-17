import { scrypt, timingSafeEqual } from 'node:crypto';
const enc=new TextEncoder();
export const now=()=>Math.floor(Date.now()/1000);
export const token=(n=32)=>Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString('base64url');
export const digest=async(v)=>Buffer.from(await crypto.subtle.digest('SHA-256',enc.encode(v))).toString('hex');
export const keyFor=(p,s)=>new Promise((resolve,reject)=>scrypt(p,s,32,{N:32768,r:8,p:3,maxmem:67108864},(e,b)=>e?reject(e):resolve(b.toString('hex'))));
export const equal=(a,b)=>!!(a && b && a.length===b.length && timingSafeEqual(Buffer.from(a),Buffer.from(b)));

