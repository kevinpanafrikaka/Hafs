export async function customerRequest(action,data){
 let response;
 try{
  response=await fetch('/api/customer/'+action,data===undefined?{cache:'no-store'}:{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
  });
 }catch{throw new Error('Impossible de joindre la boutique. Réessayez.');}
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw new Error(result?.error??'Le service de compte est indisponible.');
 return result;
}
