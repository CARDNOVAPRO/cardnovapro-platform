import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";
export async function POST(req:Request){
  try{
    const body=await req.json();
    const required=["name","business","phone","sector"];
    for(const field of required){if(!String(body[field]??"").trim()) return NextResponse.json({error:`Falta ${field}`},{status:400});}
    const folio=`DEMO-${Date.now().toString().slice(-8)}`;
    const lead={folio,name:String(body.name),business:String(body.business),phone:String(body.phone),email:String(body.email||""),sector:String(body.sector),plan:String(body.plan||"Por definir"),status:"nuevo",notes:String(body.notes||""),created_at:new Date().toISOString()};
    const db=getSupabaseAdmin();
    if(db){const {error}=await db.from("leads").insert(lead);if(error) throw error;}
    const owner=process.env.WHATSAPP_OWNER_NUMBER||"526144089979";
    const text=encodeURIComponent(`Nueva solicitud ${folio}\nNegocio: ${lead.business}\nContacto: ${lead.name}\nTeléfono: ${lead.phone}\nGiro: ${lead.sector}\nPlan: ${lead.plan}`);
    return NextResponse.json({ok:true,folio,ownerWhatsApp:`https://wa.me/${owner}?text=${text}`,saved:Boolean(db)});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Error inesperado"},{status:500});}
}
