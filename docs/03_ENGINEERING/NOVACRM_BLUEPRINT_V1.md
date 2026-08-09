# NOVACRM — BLUEPRINT MAESTRO V1

## 1. Objetivo

Construir el CRM central de CARDNOVAPRO como un motor modular, multiempresa, multisucursal y asistido por IA.

NovaCRM no será solo un registro de contactos. Su propósito es:

1. Captar prospectos.
2. Unificar conversaciones.
3. Gestionar oportunidades.
4. Crear cotizaciones.
5. Administrar citas.
6. Registrar ventas y pagos.
7. Automatizar seguimientos.
8. Detectar riesgos y oportunidades.
9. Recomendar siguientes acciones mediante Nova AI.
10. Adaptarse al sector del negocio.

---

## 2. Principios del producto

### 2.1 Modular
Cada negocio ve solo los módulos que necesita.

### 2.2 Configurable
Pipeline, campos, estados, permisos y automatizaciones serán configurables.

### 2.3 Omnicanal
WhatsApp, correo, formulario web, redes y otros canales convergen en una ficha 360°.

### 2.4 IA asistida
La IA recomienda y prepara acciones; las acciones sensibles requieren aprobación.

### 2.5 Multiempresa
Todos los datos deben estar asociados a una organización.

### 2.6 Multisucursal
Una organización puede tener varias sucursales, agendas, equipos y métricas.

### 2.7 Seguro
Aislamiento de datos por organización y permisos por rol desde el inicio.

---

# 3. Módulos

## P0 — Núcleo obligatorio

- Organizaciones
- Usuarios
- Roles y permisos
- Contactos
- Leads
- Clientes
- Empresas
- Pipeline
- Oportunidades
- Actividades
- Notas
- Tareas
- Timeline
- Formulario de captura
- Auditoría

## P1 — Operación comercial

- Cotizaciones
- Productos
- Servicios
- Agenda
- Conversaciones
- WhatsApp
- Correo
- Pagos
- Documentos
- Campañas
- Segmentos
- Automatizaciones

## P2 — Inteligencia

- NovaScore
- Customer Health
- Next Best Action
- NovaQuote AI
- Resumen automático
- Detección de duplicados
- Predicción de retorno
- Predicción de riesgo
- Recomendaciones de cross-sell
- Forecasting
- Alertas de anomalías

---

# 4. Modelo de datos conceptual

## Organización
Empresa cliente de CARDNOVAPRO.

Campos mínimos:
- id
- name
- slug
- status
- plan_id
- timezone
- currency
- locale
- created_at

## Sucursal
- id
- organization_id
- name
- address
- city
- state
- country
- phone
- timezone
- status

## Usuario
- id
- organization_id
- auth_user_id
- name
- email
- phone
- role_id
- branch_id
- status

## Contacto
Objeto central para una persona.

- id
- organization_id
- first_name
- last_name
- email
- phone
- whatsapp
- city
- source
- status
- owner_user_id
- lifetime_value
- last_contact_at
- next_action_at
- created_at

## Empresa
Para clientes B2B.

- id
- organization_id
- legal_name
- commercial_name
- tax_id
- website
- phone
- email
- owner_user_id

## Lead
- id
- organization_id
- contact_id
- company_id
- source
- campaign
- score
- status
- assigned_to
- created_at

## Pipeline
- id
- organization_id
- name
- entity_type
- is_default
- active

## Etapa
- id
- pipeline_id
- name
- position
- probability
- color_key
- is_closed
- is_won

## Oportunidad
- id
- organization_id
- pipeline_id
- stage_id
- contact_id
- company_id
- assigned_to
- title
- amount
- expected_close_date
- probability
- status
- loss_reason

## Actividad
- id
- organization_id
- contact_id
- opportunity_id
- type
- subject
- body
- occurred_at
- created_by

Tipos:
- call
- whatsapp
- email
- note
- meeting
- appointment
- quote
- payment
- system
- ai

## Tarea
- id
- organization_id
- assigned_to
- contact_id
- opportunity_id
- title
- due_at
- priority
- status

## Cotización
- id
- organization_id
- contact_id
- company_id
- opportunity_id
- quote_number
- subtotal
- discount
- tax
- total
- currency
- status
- valid_until
- approved_by
- sent_at
- accepted_at

## Item de cotización
- id
- quote_id
- item_type
- product_id
- service_id
- description
- quantity
- unit_price
- discount
- tax_rate
- total

## Producto
- id
- organization_id
- sku
- name
- brand
- category
- unit
- cost
- price
- tax_rate
- stock
- active

## Servicio
- id
- organization_id
- branch_id
- name
- duration_minutes
- price
- tax_rate
- active

## Cita
- id
- organization_id
- branch_id
- contact_id
- service_id
- staff_user_id
- start_at
- end_at
- status
- payment_status
- source

## Conversación
- id
- organization_id
- contact_id
- channel
- external_thread_id
- status
- assigned_to
- last_message_at

## Mensaje
- id
- conversation_id
- direction
- sender_type
- body
- template_id
- sent_at
- delivered_at
- read_at
- status

## Pago
- id
- organization_id
- contact_id
- quote_id
- appointment_id
- amount
- currency
- provider
- provider_reference
- status
- paid_at

## Campaña
- id
- organization_id
- name
- channel
- segment_id
- status
- scheduled_at

## Automatización
- id
- organization_id
- name
- trigger_type
- conditions_json
- actions_json
- active

## Auditoría
- id
- organization_id
- user_id
- action
- entity_type
- entity_id
- changes_json
- created_at

---

# 5. Ficha 360°

Cada contacto mostrará:

## Cabecera
- Nombre
- Estado
- Propietario
- NovaScore
- Customer Health
- Valor histórico
- Próxima acción

## Acciones rápidas
- WhatsApp
- Llamar
- Correo
- Agendar
- Cotizar
- Cobrar
- Crear tarea

## Timeline
Todos los eventos ordenados cronológicamente.

## Panel comercial
- Oportunidades
- Cotizaciones
- Compras
- Pagos
- Citas

## Panel de IA
- Resumen del cliente
- Riesgos
- Próxima mejor acción
- Sugerencias de seguimiento

---

# 6. Pipeline

Debe permitir:

- Drag & drop
- Múltiples pipelines
- Etapas configurables
- Probabilidad por etapa
- Automatizaciones por movimiento
- Motivo de pérdida
- SLA por etapa
- Aviso de oportunidad estancada
- Filtros
- Vistas personales y de equipo

---

# 7. NovaScore

Puntuación explicable de 0 a 100.

Ejemplos de señales:
- Abrió cotización
- Respondió WhatsApp
- Visitó precios
- Solicitó demo
- Agendó cita
- Compró antes
- Tiempo sin respuesta
- Número de interacciones
- Fuente
- Valor esperado

Siempre debe mostrar:
"Por qué tiene esta puntuación".

---

# 8. Customer Health

Estados:
- Excelente
- Saludable
- Riesgo
- Alto riesgo

Señales:
- Frecuencia
- Recencia
- Gasto
- Cancelaciones
- Quejas
- Deuda
- Reseñas
- Engagement
- Recompra esperada

---

# 9. Next Best Action

Nova AI debe priorizar acciones.

Ejemplo:

Cliente: Carlos
Cotización: $18,500
Estado: abierta
Última interacción: 2 horas

Recomendación:
"Enviar seguimiento hoy antes de las 17:00."

Acciones:
- Preparar mensaje
- Crear tarea
- Omitir
- Marcar resuelto

---

# 10. NovaQuote AI

Flujo:

Solicitud del cliente
→ extracción estructurada
→ búsqueda en catálogo
→ detección de faltantes
→ cálculo determinista
→ propuesta
→ revisión humana
→ PDF
→ envío
→ seguimiento

La IA nunca debe inventar precios ni modificar márgenes sin reglas.

---

# 11. Automatizaciones

Constructor visual:

Trigger
→ condición
→ espera
→ acción
→ bifurcación
→ acción

Triggers iniciales:
- nuevo lead
- etapa cambiada
- cotización enviada
- cotización vencida
- cita creada
- cita cancelada
- pago recibido
- cliente inactivo
- aniversario
- cumpleaños
- mensaje recibido

Acciones:
- enviar WhatsApp
- enviar correo
- crear tarea
- cambiar etapa
- asignar responsable
- agregar etiqueta
- notificar
- generar cotización
- solicitar reseña

---

# 12. IA por niveles de autonomía

Nivel 1:
IA recomienda.

Nivel 2:
IA prepara y el humano aprueba.

Nivel 3:
IA ejecuta acciones previamente autorizadas.

Nunca autónomo sin aprobación:
- cambiar precios
- descuentos extraordinarios
- reembolsos
- eliminar información
- cancelar pagos
- enviar comunicaciones no autorizadas

---

# 13. CRM por sector

## Belleza
- Clientes
- Agenda
- Servicios
- WhatsApp
- Pagos
- Reseñas
- Reactivación

## Barbería
- Clientes
- Agenda por profesional
- Membresías
- Frecuencia
- WhatsApp
- Comisiones

## Consultorio
- Clientes
- Citas
- Seguimiento
- Documentos
- Pagos
- Recordatorios

## Comercializadora
- Leads
- Empresas
- Cotizaciones
- Catálogo
- Pipeline
- Ventas
- Compras
- Seguimiento

---

# 14. Permisos

Roles base:
- Owner
- Admin
- Manager
- Sales
- Reception
- Professional
- Marketing
- Read Only

Permisos:
- ver
- crear
- editar
- eliminar
- exportar
- aprobar
- asignar
- ver costos
- ver márgenes
- ver datos sensibles

---

# 15. Roadmap técnico de NovaCRM

## Fase A — Fundaciones
1. Organizations
2. Branches
3. Users
4. Roles
5. Contacts
6. Leads
7. Companies
8. Pipelines
9. Stages
10. Opportunities
11. Activities
12. Tasks
13. Audit log

## Fase B — Operación
14. Quotes
15. Products
16. Services
17. Appointments
18. Conversations
19. Messages
20. Payments

## Fase C — Automatización
21. Segments
22. Campaigns
23. Automations
24. Templates

## Fase D — Inteligencia
25. NovaScore
26. Customer Health
27. Next Best Action
28. NovaQuote AI
29. Summaries
30. Forecasts

---

# 16. Regla crítica

No desarrollar todavía NovaCRM UI completa sin cerrar:
- modelo de datos
- RLS
- roles y permisos
- naming
- tenant isolation
- eventos de auditoría
