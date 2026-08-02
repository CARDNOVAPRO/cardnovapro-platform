"use client";
import {FormEvent,useState} from "react";
export default function DemoForm(){
 const [form,setForm]=useState({name:"",business:"",phone:"",email:"",sector:"Belleza y uñas",plan:"Gestión y Agenda",notes:""});
 const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");try{const r=await fetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)});const d=await r.json();if(!r.ok)throw new Error(d.error);setMessage(`Solicitud creada: ${d.folio}${d.saved?" y guardada en Supabase":". Supabase aún no está configurado"}.`);window.open(d.ownerWhatsApp,"_blank","noopener,noreferrer");}catch(err){setMessage(err instanceof Error?err.message:"No se pudo enviar");}finally{setBusy(false)}}
 return <form className="demo-form" onSubmit={submit}>
  <div className="form-grid"><input required placeholder="Tu nombre" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/><input required placeholder="Nombre del negocio" value={form.business} onChange={e=>setForm({...form,business:e.target.value})}/><input required placeholder="WhatsApp" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/><input type="email" placeholder="Correo" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/><select value={form.sector} onChange={e=>setForm({...form,sector:e.target.value})}>{["Belleza y uñas","Barberías y salones","Consultorios","Restaurantes","Servicios profesionales","Tiendas y comercios"].map(x=><option key={x}>{x}</option>)}</select><select value={form.plan} onChange={e=>setForm({...form,plan:e.target.value})}>{["Presencia Digital","Gestión y Agenda","Automatización"].map(x=><option key={x}>{x}</option>)}</select></div>
  <textarea placeholder="¿Qué necesitas organizar o automatizar?" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/><button disabled={busy}>{busy?"Creando…":"Crear demo y avisarme por WhatsApp"}</button>{message&&<p className="form-message">{message}</p>}
 </form>
}
