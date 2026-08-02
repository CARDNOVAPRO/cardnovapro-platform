import { NextResponse } from "next/server";
const prices:Record<string,Record<string,number>>={presence:{monthly:250,annual:2390},management:{monthly:450,annual:4190},automation:{monthly:650,annual:6290}};
export async function POST(req:Request){
  try{
    const {plan,billing,email}=await req.json();
    const amount=prices?.[plan]?.[billing];
    if(!amount) return NextResponse.json({error:"Plan inválido"},{status:400});
    const token=process.env.MERCADO_PAGO_ACCESS_TOKEN;
    if(!token) return NextResponse.json({error:"Configura MERCADO_PAGO_ACCESS_TOKEN en .env.local"},{status:503});
    const site=process.env.NEXT_PUBLIC_SITE_URL||"http://localhost:3000";
    const response=await fetch("https://api.mercadopago.com/checkout/preferences",{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({items:[{title:`CARDNOVAPRO - ${plan} (${billing})`,quantity:1,currency_id:"MXN",unit_price:amount}],payer:{email},back_urls:{success:`${site}/?payment=success`,failure:`${site}/?payment=failure`,pending:`${site}/?payment=pending`},auto_return:"approved",external_reference:`${plan}-${billing}-${Date.now()}`})});
    const data=await response.json();
    if(!response.ok) return NextResponse.json({error:data.message||"Mercado Pago rechazó la solicitud"},{status:502});
    return NextResponse.json({checkoutUrl:data.init_point,sandboxUrl:data.sandbox_init_point});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Error inesperado"},{status:500});}
}
