import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "CARDNOVAPRO | Ecosistemas digitales", description: "Presencia digital, agenda, clientes, automatización y pagos para negocios reales." };
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="es"><body>{children}</body></html>}
