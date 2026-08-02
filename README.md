# CARDNOVAPRO V1 Oficial

Proyecto Next.js listo para usar como base comercial y técnica.

## 1. Instalar
```bash
npm install
npm run dev
```

## 2. Variables
Copia `.env.example` como `.env.local` y agrega tus claves. Nunca subas `.env.local` a GitHub.

## 3. Supabase
Ejecuta `sql/schema.sql` en el SQL Editor de Supabase. Con `SUPABASE_SERVICE_ROLE_KEY` configurada, las solicitudes de demo se guardan en `leads`.

## 4. Mercado Pago
La ruta `/api/payments` crea una preferencia de Checkout Pro. Para cobros reales agrega `MERCADO_PAGO_ACCESS_TOKEN`. El cliente será redirigido al checkout seguro de Mercado Pago. No se guardan números de tarjeta ni CVV.

## 5. WhatsApp
Al enviar una demo se crea un folio y se abre un mensaje para el número propietario. El envío 100% automático requiere WhatsApp Cloud API; WhatsApp Business normal permite perfil, catálogo, etiquetas, bienvenida y respuestas rápidas, pero no automatizaciones externas completas.

## 6. Importante
- La landing, precios, demos visuales y formulario están implementados.
- La persistencia funciona al configurar Supabase.
- El pago funciona al configurar Mercado Pago.
- El panel `/admin` es la estructura visual inicial; autenticación, métricas reales, webhooks, renovaciones y WhatsApp Cloud API requieren credenciales y configuración de producción.
