// Only bounded square baseline/progressive JPEGs from the avatar canvas.
export function avatarBytes(value){
 if(typeof value!=='string'||value.length<8||value.length>131072||value.length%4||!/^[+\/0-9A-Za-z]+={0,2}$/.test(value))return null;
 const b=Buffer.from(value,'base64');
 if(b.toString('base64')!==value||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)return null;
 let i=2;
 while(i+8<b.length&&b[i++]===255){
  while(b[i]===255)i++;
  const type=b[i++];
  if(type===218||type===217)break;
  if(i+2>b.length)break;
  const size=b[i]*256+b[i+1];
  if(size<2||i+size>b.length)break;
  if(type===192||type===194){
   if(size<11)return null;
   const height=b[i+3]*256+b[i+4],width=b[i+5]*256+b[i+6];
   return b[i+2]===8&&width===256&&height===256?b:null;
  }
  i+=size;
 }
 return null;
}
