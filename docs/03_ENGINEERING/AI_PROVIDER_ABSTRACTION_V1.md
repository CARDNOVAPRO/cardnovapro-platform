# CARDNOVAPRO — AI PROVIDER ABSTRACTION V1

## Objetivo

Evitar dependencia directa de un único proveedor de IA.

## Interfaz conceptual

El producto debe solicitar capacidades, no marcas.

Ejemplos:
- classifyLead()
- summarizeConversation()
- extractQuoteItems()
- recommendNextAction()
- generateMessage()
- analyzeSentiment()
- embedDocument()
- transcribeAudio()
- generateImage()

Cada función será atendida por un adaptador.

## Proveedores posibles

- OpenAI
- Anthropic
- Google
- Microsoft
- modelos locales
- otros futuros proveedores

## Selección

Cada tarea puede elegir proveedor según:
- calidad
- costo
- latencia
- disponibilidad
- cumplimiento
- idioma
- contexto máximo
- tipo de tarea

## Fallback

Ejemplo:
Proveedor A falla
→ Proveedor B
→ modo manual
→ registrar incidente

## Control de costos

Registrar por organización:
- tokens
- llamadas
- costo
- función
- usuario
- resultado
- proveedor

## Versionado

Nunca cambiar un modelo en producción sin:
- prueba
- benchmark
- comparación
- costo
- aprobación
- rollback
