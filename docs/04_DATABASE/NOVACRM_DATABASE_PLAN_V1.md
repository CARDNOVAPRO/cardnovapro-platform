# NOVACRM — DATABASE PLAN V1

## Orden de migraciones

1. organizations
2. branches
3. roles
4. profiles/users
5. contacts
6. companies
7. leads
8. pipelines
9. pipeline_stages
10. opportunities
11. activities
12. tasks
13. products
14. services
15. quotes
16. quote_items
17. appointments
18. conversations
19. messages
20. payments
21. campaigns
22. automations
23. audit_logs

## Convención obligatoria

Todas las tablas de negocio deben incluir:
- id uuid
- organization_id uuid
- created_at timestamptz
- updated_at timestamptz cuando corresponda

## Seguridad

Toda tabla multiempresa debe usar RLS.
Regla base:
Un usuario solo puede leer/escribir registros cuyo organization_id pertenezca a su perfil autorizado.

No usar service role desde el navegador.

## Índices mínimos

- organization_id
- contact_id
- company_id
- assigned_to
- stage_id
- status
- created_at
- phone
- email

## Auditoría

Registrar:
- actor
- entidad
- id
- acción
- cambios
- fecha
