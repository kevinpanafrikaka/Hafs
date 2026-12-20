const cap=4*1024*1024;
const formats={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
export const videoPath=/^\/media\/([a-f0-9]{64}\.mp4)$/;
export const mediaPath=/^\/media\/([a-f0-9]{64}\.(?:png|jpg|webp))$/;
const format=(data)=>{
 const b=new Uint8Array(data);
 const ascii=(i,count)=>String.fromCharCode(...b.subarray(i,i+count));
 if(b.length>=24&&b[0]===137&&ascii(1,3)==='PNG'&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10&&ascii(12,4)==='IHDR'){
  const d=new DataView(data);const w=d.getUint32(16),h=d.getUint32(20);
  if(w&&h&&w*h<=24000000)return 'image/png';
 }
 if(b.length>8&&b[0]===255&&b[1]===216&&b[2]===255&&b.at(-2)===255&&b.at(-1)===217)return 'image/jpeg';
 if(b.length>=20&&ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(ascii(12,4))&&new DataView(data).getUint32(4,true)===b.length-8)return 'image/webp';
 return null;
};
export async function storePhoto(req,bucket,video=false){
 const type=req.headers.get('content-type')?.toLowerCase()??'';
 if(video?type!=='video/mp4':!formats[type])return {error:video?'Choisis une vidéo MP4.':'Choisis une image PNG, JPEG ou WebP.',status:415};
 const max=video?16*1024*1024:cap;
 if(Number(req.headers.get('content-length'))>max)return {error:video?'La vidéo dépasse 16 Mo.':'La photo dépasse 4 Mo.',status:413};
 const reader=req.body?.getReader(),parts=[];let size=0;
 if(!reader)return {error:'Photo manquante.',status:400};
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();return {error:video?'La vidéo dépasse 16 Mo.':'La photo dépasse 4 Mo.',status:413};}parts.push(value);}
 const bytes=new Uint8Array(size);let at=0;
 for(const part of parts){bytes.set(part,at);at+=part.length;}
 const mp4=bytes.length>=24&&String.fromCharCode(...bytes.subarray(4,8))==='ftyp'&&new DataView(bytes.buffer).getUint32(0)>=16&&new DataView(bytes.buffer).getUint32(0)<=bytes.length;
 if(video?!mp4:format(bytes.buffer)!==type)return {error:'Le fichier ne correspond pas au format annoncé.',status:415};
 const hash=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');
 const key=hash+'.'+(video?'mp4':formats[type]);const seen=await bucket.head(key);
 if(!seen)await bucket.put(key,bytes,{httpMetadata:{contentType:type}});
 return {path:'/media/'+key};
}
// cacheControl : 'no-store' par défaut (admin). La boutique publique passe un cache long, car le nom du fichier
// est l'empreinte SHA-256 de son contenu : une photo modifiée a toujours un nouveau nom.
export async function servePhoto(bucket,key,method='GET',headers,cacheControl='no-store'){
 if(headers?.has('range')&&method==='GET'&&key.endsWith('.mp4')){
  const info=await bucket.head(key);if(!info)return new Response(null,{status:404});
  const match=headers.get('range').match(/^bytes=(\d*)-(\d*)$/);
  const start=match?.[1]?Number(match[1]):Math.max(0,info.size-Number(match?.[2]));
  const end=match?.[1]&&match?.[2]?Math.min(info.size-1,Number(match[2])):info.size-1;
  if(!match||(!match[1]&&!match[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=info.size||end<start)return new Response(null,{status:416,headers:{'content-range':'bytes */'+info.size}});
  const obj=await bucket.get(key,{range:{offset:start,length:end-start+1}});
  if(!obj)return new Response(null,{status:404});
  return new Response(obj.body,{status:206,headers:{'content-type':'video/mp4','content-length':String(end-start+1),'content-range':`bytes ${start}-${end}/${info.size}`,'cache-control':'no-store','accept-ranges':'bytes','x-content-type-options':'nosniff'}});
 }
 const obj=method==='HEAD'?await bucket.head(key):await bucket.get(key);
 if(!obj)return new Response(null,{status:404,headers:{'cache-control':'no-store'}});
 return new Response(method==='HEAD'?null:obj.body,{headers:{
  'content-type':obj.httpMetadata.contentType,'content-length':String(obj.size),'cache-control':cacheControl,
  'accept-ranges':key.endsWith('.mp4')?'bytes':'none','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox"
 }});
}

