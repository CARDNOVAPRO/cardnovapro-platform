-- CARDNOVAPRO - Esquema inicial
-- PostgreSQL / Supabase
-- Generado para una plataforma multiempresa de tarjetas digitales, agenda y suscripciones.

begin;

create extension if not exists pgcrypto;

-- =========================================================
-- TIPOS
-- =========================================================

do $$ begin
  create type public.app_role as enum ('owner', 'admin', 'staff');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.business_status as enum ('trial', 'active', 'suspended', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.card_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('pending', 'active', 'past_due', 'cancelled', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.billing_cycle as enum ('monthly', 'annual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'approved', 'rejected', 'refunded', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.media_type as enum ('image', 'video');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.review_status as enum ('pending', 'published', 'hidden');
exception when duplicate_object then null; end $$;

-- =========================================================
-- FUNCIONES COMUNES
-- =========================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =========================================================
-- PERFILES
-- =========================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  locale text not null default 'es-MX',
  timezone text not null default 'America/Chihuahua',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- =========================================================
-- PLANES
-- =========================================================

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  monthly_price numeric(12,2) not null default 0,
  annual_price numeric(12,2) not null default 0,
  currency text not null default 'MXN',
  features jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.plans
(code, name, description, monthly_price, annual_price, currency, features, sort_order)
values
(
  'presence',
  'Presencia',
  'Tarjeta digital profesional y presencia en línea.',
  250,
  2390,
  'MXN',
  '{"digital_card":true,"appointments":false,"automation":false}'::jsonb,
  1
),
(
  'management',
  'Gestión',
  'Tarjeta digital, agenda, clientes y panel administrativo.',
  450,
  4190,
  'MXN',
  '{"digital_card":true,"appointments":true,"clients":true,"automation":false}'::jsonb,
  2
),
(
  'automation',
  'Automatización',
  'Gestión completa con automatizaciones e integraciones.',
  650,
  6290,
  'MXN',
  '{"digital_card":true,"appointments":true,"clients":true,"automation":true}'::jsonb,
  3
)
on conflict (code) do update set
  name = excluded.name,
  description = excluded.description,
  monthly_price = excluded.monthly_price,
  annual_price = excluded.annual_price,
  currency = excluded.currency,
  features = excluded.features,
  sort_order = excluded.sort_order,
  updated_at = now();

-- =========================================================
-- NEGOCIOS Y MEMBRESÍAS
-- =========================================================

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  name text not null,
  slug text not null unique,
  legal_name text,
  sector text,
  description text,
  logo_url text,
  cover_url text,
  email text,
  phone text,
  whatsapp text,
  website_url text,
  address_line text,
  city text,
  state text,
  country text not null default 'MX',
  postal_code text,
  latitude numeric(10,7),
  longitude numeric(10,7),
  timezone text not null default 'America/Chihuahua',
  status public.business_status not null default 'trial',
  settings jsonb not null default '{}'::jsonb,
  theme jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'staff',
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);

-- Funciones de autorización dependientes de business_members
create or replace function public.is_business_member(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.business_members bm
    where bm.business_id = p_business_id
      and bm.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_business_role(
  p_business_id uuid,
  p_roles public.app_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.business_members bm
    where bm.business_id = p_business_id
      and bm.user_id = (select auth.uid())
      and bm.role = any(p_roles)
  );
$$;


create or replace function public.add_owner_as_business_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.business_members (business_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (business_id, user_id) do update set role = 'owner';
  return new;
end;
$$;

drop trigger if exists business_add_owner_member on public.businesses;
create trigger business_add_owner_member
after insert on public.businesses
for each row execute function public.add_owner_as_business_member();

-- =========================================================
-- SUSCRIPCIONES Y PAGOS
-- =========================================================

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete restrict,
  billing_cycle public.billing_cycle not null default 'monthly',
  status public.subscription_status not null default 'pending',
  provider text not null default 'mercado_pago',
  provider_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  cancelled_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  provider text not null default 'mercado_pago',
  provider_payment_id text unique,
  amount numeric(12,2) not null,
  currency text not null default 'MXN',
  status public.payment_status not null default 'pending',
  payer_email text,
  paid_at timestamptz,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- TARJETAS DIGITALES
-- =========================================================

create table if not exists public.digital_cards (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null,
  slug text not null unique,
  subtitle text,
  headline text,
  description text,
  status public.card_status not null default 'draft',
  is_primary boolean not null default false,
  seo_title text,
  seo_description text,
  custom_css text,
  sections jsonb not null default '[]'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists digital_cards_one_primary_per_business
on public.digital_cards (business_id)
where is_primary = true;

create table if not exists public.card_links (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.digital_cards(id) on delete cascade,
  label text not null,
  link_type text not null,
  url text not null,
  icon text,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  card_id uuid references public.digital_cards(id) on delete cascade,
  media_type public.media_type not null default 'image',
  storage_path text,
  public_url text not null,
  thumbnail_url text,
  title text,
  alt_text text,
  category text,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- SERVICIOS Y PRECIOS
-- =========================================================

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  description text,
  duration_minutes integer not null default 60 check (duration_minutes > 0),
  price numeric(12,2),
  currency text not null default 'MXN',
  category text,
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- CLIENTES
-- =========================================================

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  whatsapp text,
  notes text,
  tags text[] not null default '{}'::text[],
  last_visit_at timestamptz,
  total_appointments integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists customers_business_email_unique
on public.customers (business_id, lower(email))
where email is not null;

-- =========================================================
-- AGENDA
-- =========================================================

create table if not exists public.business_hours (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  slot_minutes integer not null default 60 check (slot_minutes > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, weekday, start_time, end_time)
);

create table if not exists public.blocked_times (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_email text,
  customer_phone text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null default 'pending',
  source text not null default 'card',
  notes text,
  staff_notes text,
  quoted_price numeric(12,2),
  currency text not null default 'MXN',
  home_service boolean not null default false,
  home_service_address text,
  home_service_fee numeric(12,2),
  google_calendar_event_id text,
  confirmation_token uuid not null default gen_random_uuid(),
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index if not exists appointments_business_starts_at_idx
on public.appointments (business_id, starts_at);

create index if not exists appointments_business_status_idx
on public.appointments (business_id, status);

-- Evita doble reserva para citas activas en el mismo negocio.
create extension if not exists btree_gist;

alter table public.appointments
drop constraint if exists appointments_no_overlap;

alter table public.appointments
add constraint appointments_no_overlap
exclude using gist (
  business_id with =,
  tstzrange(starts_at, ends_at, '[)') with &&
)
where (status in ('pending', 'confirmed'));

-- =========================================================
-- RESEÑAS
-- =========================================================

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  status public.review_status not null default 'pending',
  source text not null default 'cardnovapro',
  external_url text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- ANALÍTICA
-- =========================================================

create table if not exists public.card_events (
  id bigint generated always as identity primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  card_id uuid references public.digital_cards(id) on delete cascade,
  event_type text not null,
  link_id uuid references public.card_links(id) on delete set null,
  session_id text,
  visitor_id text,
  referrer text,
  user_agent text,
  country text,
  city text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists card_events_business_created_idx
on public.card_events (business_id, created_at desc);

create index if not exists card_events_card_created_idx
on public.card_events (card_id, created_at desc);

-- =========================================================
-- INTEGRACIONES
-- =========================================================

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  provider text not null,
  status text not null default 'disconnected',
  external_account_id text,
  config jsonb not null default '{}'::jsonb,
  credentials_encrypted text,
  connected_at timestamptz,
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, provider)
);

create table if not exists public.automation_jobs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete cascade,
  job_type text not null,
  status text not null default 'pending',
  scheduled_for timestamptz not null,
  attempts integer not null default 0,
  payload jsonb not null default '{}'::jsonb,
  last_error text,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists automation_jobs_due_idx
on public.automation_jobs (status, scheduled_for);

-- =========================================================
-- AUDITORÍA
-- =========================================================

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  business_id uuid references public.businesses(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

-- =========================================================
-- TRIGGERS updated_at
-- =========================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles',
    'plans',
    'businesses',
    'subscriptions',
    'payments',
    'digital_cards',
    'card_links',
    'gallery_items',
    'services',
    'customers',
    'business_hours',
    'appointments',
    'reviews',
    'integrations',
    'automation_jobs'
  ]
  loop
    execute format('drop trigger if exists set_%I_updated_at on public.%I', t, t);
    execute format(
      'create trigger set_%I_updated_at before update on public.%I
       for each row execute function public.set_updated_at()',
      t, t
    );
  end loop;
end $$;

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================

alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.digital_cards enable row level security;
alter table public.card_links enable row level security;
alter table public.gallery_items enable row level security;
alter table public.services enable row level security;
alter table public.customers enable row level security;
alter table public.business_hours enable row level security;
alter table public.blocked_times enable row level security;
alter table public.appointments enable row level security;
alter table public.reviews enable row level security;
alter table public.card_events enable row level security;
alter table public.integrations enable row level security;
alter table public.automation_jobs enable row level security;
alter table public.audit_logs enable row level security;

-- Perfiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- Planes públicos
drop policy if exists "plans_public_read" on public.plans;
create policy "plans_public_read"
on public.plans for select
to anon, authenticated
using (is_active = true);

-- Negocios
drop policy if exists "businesses_public_read_active" on public.businesses;
create policy "businesses_public_read_active"
on public.businesses for select
to anon, authenticated
using (status in ('trial', 'active'));

drop policy if exists "businesses_insert_owner" on public.businesses;
create policy "businesses_insert_owner"
on public.businesses for insert
to authenticated
with check ((select auth.uid()) = owner_id);

drop policy if exists "businesses_update_admin" on public.businesses;
create policy "businesses_update_admin"
on public.businesses for update
to authenticated
using (public.has_business_role(id, array['owner','admin']::public.app_role[]))
with check (public.has_business_role(id, array['owner','admin']::public.app_role[]));

drop policy if exists "businesses_delete_owner" on public.businesses;
create policy "businesses_delete_owner"
on public.businesses for delete
to authenticated
using (public.has_business_role(id, array['owner']::public.app_role[]));

-- Miembros
drop policy if exists "members_select_business" on public.business_members;
create policy "members_select_business"
on public.business_members for select
to authenticated
using (public.is_business_member(business_id));

drop policy if exists "members_manage_admin" on public.business_members;
create policy "members_manage_admin"
on public.business_members for all
to authenticated
using (public.has_business_role(business_id, array['owner','admin']::public.app_role[]))
with check (public.has_business_role(business_id, array['owner','admin']::public.app_role[]));

-- Función auxiliar para políticas repetidas
-- Se mantienen políticas explícitas por tabla para facilitar mantenimiento.

-- Suscripciones
drop policy if exists "subscriptions_member_read" on public.subscriptions;
create policy "subscriptions_member_read"
on public.subscriptions for select
to authenticated
using (public.is_business_member(business_id));

drop policy if exists "subscriptions_admin_manage" on public.subscriptions;
create policy "subscriptions_admin_manage"
on public.subscriptions for all
to authenticated
using (public.has_business_role(business_id, array['owner','admin']::public.app_role[]))
with check (public.has_business_role(business_id, array['owner','admin']::public.app_role[]));

-- Pagos
drop policy if exists "payments_member_read" on public.payments;
create policy "payments_member_read"
on public.payments for select
to authenticated
using (public.is_business_member(business_id));

-- Tarjetas públicas y administración
drop policy if exists "cards_public_read_published" on public.digital_cards;
create policy "cards_public_read_published"
on public.digital_cards for select
to anon, authenticated
using (
  status = 'published'
  or public.is_business_member(business_id)
);

drop policy if exists "cards_member_manage" on public.digital_cards;
create policy "cards_member_manage"
on public.digital_cards for all
to authenticated
using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

-- Enlaces
drop policy if exists "links_public_read_visible" on public.card_links;
create policy "links_public_read_visible"
on public.card_links for select
to anon, authenticated
using (
  is_visible = true
  and exists (
    select 1
    from public.digital_cards dc
    where dc.id = card_links.card_id
      and (
        dc.status = 'published'
        or public.is_business_member(dc.business_id)
      )
  )
);

drop policy if exists "links_member_manage" on public.card_links;
create policy "links_member_manage"
on public.card_links for all
to authenticated
using (
  exists (
    select 1 from public.digital_cards dc
    where dc.id = card_links.card_id
      and public.is_business_member(dc.business_id)
  )
)
with check (
  exists (
    select 1 from public.digital_cards dc
    where dc.id = card_links.card_id
      and public.is_business_member(dc.business_id)
  )
);

-- Galería
drop policy if exists "gallery_public_read_visible" on public.gallery_items;
create policy "gallery_public_read_visible"
on public.gallery_items for select
to anon, authenticated
using (is_visible = true or public.is_business_member(business_id));

drop policy if exists "gallery_member_manage" on public.gallery_items;
create policy "gallery_member_manage"
on public.gallery_items for all
to authenticated
using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

-- Servicios
drop policy if exists "services_public_read_active" on public.services;
create policy "services_public_read_active"
on public.services for select
to anon, authenticated
using (is_active = true or public.is_business_member(business_id));

drop policy if exists "services_member_manage" on public.services;
create policy "services_member_manage"
on public.services for all
to authenticated
using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

-- Clientes
drop policy if exists "customers_member_manage" on public.customers;
create policy "customers_member_manage"
on public.customers for all
to authenticated
using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

-- Horarios públicos
drop policy if exists "hours_public_read" on public.business_hours;
create policy "hours_public_read"
on public.business_hours for select
to anon, authenticated
using (is_active = true or public.is_business_member(business_id));

drop policy if exists "hours_member_manage" on public.business_hours;
create policy "hours_member_manage"
on public.business_hours for all
to authenticated
using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

-- Bloqueos
drop policy if exists "blocked_member_read" on public.blocked_times;
create policy "blocked_member_read"
on public.blocked_times for select
to authenticated
using (public.is_business_member(business_id));

drop policy if exists "blocked_member_manage" on public.blocked_times;
create policy "blocked_member_manage"
on public.blocked_times for all
to authenticated
using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

-- Citas: inserción pública y gestión interna
drop policy if exists "appointments_public_insert" on public.appointments;
create policy "appointments_public_insert"
on public.appointments for insert
to anon, authenticated
with check (
  exists (
    select 1
    from public.businesses b
    where b.id = appointments.business_id
      and b.status in ('trial', 'active')
  )
);

drop policy if exists "appointments_member_read" on public.appointments;
create policy "appointments_member_read"
on public.appointments for select
to authenticated
using (public.is_business_member(business_id));

drop policy if exists "appointments_member_update" on public.appointments;
create policy "appointments_member_update"
on public.appointments for update
to authenticated
using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

drop policy if exists "appointments_admin_delete" on public.appointments;
create policy "appointments_admin_delete"
on public.appointments for delete
to authenticated
using (public.has_business_role(business_id, array['owner','admin']::public.app_role[]));

-- Reseñas
drop policy if exists "reviews_public_read_published" on public.reviews;
create policy "reviews_public_read_published"
on public.reviews for select
to anon, authenticated
using (status = 'published' or public.is_business_member(business_id));

drop policy if exists "reviews_public_insert" on public.reviews;
create policy "reviews_public_insert"
on public.reviews for insert
to anon, authenticated
with check (
  status = 'pending'
  and exists (
    select 1
    from public.businesses b
    where b.id = reviews.business_id
      and b.status in ('trial', 'active')
  )
);

drop policy if exists "reviews_member_manage" on public.reviews;
create policy "reviews_member_manage"
on public.reviews for all
to authenticated
using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

-- Analítica: inserción pública, lectura interna
drop policy if exists "events_public_insert" on public.card_events;
create policy "events_public_insert"
on public.card_events for insert
to anon, authenticated
with check (
  exists (
    select 1
    from public.businesses b
    where b.id = card_events.business_id
      and b.status in ('trial', 'active')
  )
);

drop policy if exists "events_member_read" on public.card_events;
create policy "events_member_read"
on public.card_events for select
to authenticated
using (public.is_business_member(business_id));

-- Integraciones
drop policy if exists "integrations_admin_manage" on public.integrations;
create policy "integrations_admin_manage"
on public.integrations for all
to authenticated
using (public.has_business_role(business_id, array['owner','admin']::public.app_role[]))
with check (public.has_business_role(business_id, array['owner','admin']::public.app_role[]));

-- Automatizaciones
drop policy if exists "automation_member_read" on public.automation_jobs;
create policy "automation_member_read"
on public.automation_jobs for select
to authenticated
using (public.is_business_member(business_id));

drop policy if exists "automation_admin_manage" on public.automation_jobs;
create policy "automation_admin_manage"
on public.automation_jobs for all
to authenticated
using (public.has_business_role(business_id, array['owner','admin']::public.app_role[]))
with check (public.has_business_role(business_id, array['owner','admin']::public.app_role[]));

-- Auditoría
drop policy if exists "audit_member_read" on public.audit_logs;
create policy "audit_member_read"
on public.audit_logs for select
to authenticated
using (
  business_id is null
  or public.has_business_role(business_id, array['owner','admin']::public.app_role[])
);

-- =========================================================
-- STORAGE
-- =========================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-assets',
  'business-assets',
  true,
  10485760,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "business_assets_public_read" on storage.objects;
create policy "business_assets_public_read"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'business-assets');

drop policy if exists "business_assets_member_insert" on storage.objects;
create policy "business_assets_member_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'business-assets'
  and exists (
    select 1
    from public.business_members bm
    where bm.business_id::text = (storage.foldername(name))[1]
      and bm.user_id = (select auth.uid())
  )
);

drop policy if exists "business_assets_member_update" on storage.objects;
create policy "business_assets_member_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'business-assets'
  and exists (
    select 1
    from public.business_members bm
    where bm.business_id::text = (storage.foldername(name))[1]
      and bm.user_id = (select auth.uid())
  )
)
with check (
  bucket_id = 'business-assets'
  and exists (
    select 1
    from public.business_members bm
    where bm.business_id::text = (storage.foldername(name))[1]
      and bm.user_id = (select auth.uid())
  )
);

drop policy if exists "business_assets_member_delete" on storage.objects;
create policy "business_assets_member_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'business-assets'
  and exists (
    select 1
    from public.business_members bm
    where bm.business_id::text = (storage.foldername(name))[1]
      and bm.user_id = (select auth.uid())
  )
);

-- =========================================================
-- VISTA DE RESUMEN
-- =========================================================

create or replace view public.business_dashboard_summary
with (security_invoker = true)
as
select
  b.id as business_id,
  b.name,
  count(distinct a.id) filter (
    where a.starts_at::date = current_date
      and a.status in ('pending','confirmed')
  ) as appointments_today,
  count(distinct a.id) filter (
    where a.status = 'pending'
  ) as pending_appointments,
  count(distinct c.id) as customers,
  count(distinct e.id) filter (
    where e.created_at >= now() - interval '30 days'
  ) as events_last_30_days
from public.businesses b
left join public.appointments a on a.business_id = b.id
left join public.customers c on c.business_id = b.id
left join public.card_events e on e.business_id = b.id
group by b.id, b.name;

commit;
