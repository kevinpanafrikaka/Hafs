export async function customerRequest(action,data){
 let response;
 try{
  response=await fetch('/api/customer/'+action,data===undefined?{cache:'no-store'}:{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
  });
 }catch{throw new Error('Connexion perdue, réessayez.');}
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw new Error(result?.error??'Service indisponible, réessayez.');
 return result;
}
