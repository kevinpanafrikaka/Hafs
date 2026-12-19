const accepted=new Set(['image/jpeg','image/png','image/webp']);

export async function preparePhoto(file){
 if(!file?.size||file.size>10*1024*1024||!accepted.has(file.type))throw new Error('Choisis une image JPG, PNG ou WebP de 10 Mo maximum.');
 // Read the file directly. An <img> pointing to a blob URL is blocked by our CSP.
 let photo;
 try{photo=await createImageBitmap(file);}
 catch{throw new Error('Impossible de lire cette image. Essaie une autre photo au format JPG, PNG ou WebP.');}
 try{
  const {width:w,height:h}=photo,side=Math.min(w,h);
  if(!side||w*h>40000000)throw new Error('Choisis une image moins grande.');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const context=canvas.getContext('2d',{alpha:false});
  if(!context)throw new Error('Impossible de préparer la photo dans ce navigateur.');
  context.fillStyle='#fff';context.fillRect(0,0,256,256);
  context.drawImage(photo,(w-side)/2,(h-side)/2,side,side,0,0,256,256);
  const data=canvas.toDataURL('image/jpeg',.83);
  if(!data.startsWith('data:image/jpeg;base64,'))throw new Error('Impossible de préparer cette photo.');
  return data.slice('data:image/jpeg;base64,'.length);
 }finally{photo.close();}
}
