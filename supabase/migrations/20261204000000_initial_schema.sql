CREATE TABLE public.diagnosticos_whatsapp (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity,
  fecha timestamptz not null default now(),
  vende_por_whats_app text,
  tipo_de_whats_app text,
  como_muestra_productos text,
  gestion_de_conversaciones text,
  inversion_en_publicidad text,
  disposicion_a_invertir text,
  nombres_completos text,
  whats_app text,
  correo text,
  ciudad text,
  comentarios_adicionales text,
  etapa_de_compra numeric,
  califica boolean,
  conversacion_del_chat text,
  resumen_del_lead text,
  diagnostico_personalizado text,
  origen text,
  cita_agendada timestamptz,
  contactado boolean,
  etapa_crm text,
  proximo_seguimiento date,
  valor_estimado numeric,
  sector text,
  niveles_actuales text[],
  nivel_recomendado text,
  plataforma_de_tienda text,
  crm_que_usa text,
  inversion_en_publicidad_chat text,
  conoce_su_costo_por_compra text,
  costo_por_compra_reportado text,
  meta_muestra_compras_atribuidas text,
  problema_comercial_concreto boolean,
  presupuesto_minimo_usd200 boolean,
  tiene_autoridad_para_decidir boolean,
  urgencia boolean,
  servicios_complementarios text[],
  motivo_de_calificacion text
);
GRANT ALL ON public.diagnosticos_whatsapp TO service_role;
ALTER TABLE public.diagnosticos_whatsapp ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.actividad_leads (
  id uuid primary key default gen_random_uuid(),
  nota text,
  lead_ids uuid[] not null default '{}',
  tipo text,
  autor text,
  fecha timestamptz not null default now()
);
GRANT ALL ON public.actividad_leads TO service_role;
ALTER TABLE public.actividad_leads ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text,
  negocio text,
  correo text,
  whats_app text,
  ciudad text,
  estado text,
  origen text,
  valor_del_cliente numeric,
  notas text,
  fecha_de_registro timestamptz not null default now(),
  leads_ids uuid[] not null default '{}'
);
GRANT ALL ON public.clientes TO service_role;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.sesiones_de_diagnostico (
  id uuid primary key default gen_random_uuid(),
  id2 bigint generated always as identity,
  token_de_sesion text,
  estado text,
  fecha_de_expiracion timestamptz,
  historial_de_conversacion text,
  respuestas_del_usuario text,
  calificada boolean,
  criterio_sector_elegible boolean,
  criterio_problema_comercial boolean,
  criterio_disposicion_a_invertir boolean,
  criterio_autoridad_de_decision boolean,
  criterio_urgencia boolean,
  lead_asociado_id uuid
);
GRANT ALL ON public.sesiones_de_diagnostico TO service_role;
ALTER TABLE public.sesiones_de_diagnostico ENABLE ROW LEVEL SECURITY;

CREATE INDEX ON public.clientes USING gin (leads_ids);
CREATE INDEX ON public.actividad_leads USING gin (lead_ids);
CREATE INDEX ON public.sesiones_de_diagnostico (lead_asociado_id);
CREATE INDEX ON public.diagnosticos_whatsapp (fecha desc);

create type public.app_role as enum ('admin', 'user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.crm_allowed_emails (email text primary key);
grant all on public.crm_allowed_emails to service_role;
alter table public.crm_allowed_emails enable row level security;
insert into public.crm_allowed_emails values ('ecosslead@gmail.com');

create or replace function public.grant_crm_admin()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if new.email_confirmed_at is not null and exists (select 1 from public.crm_allowed_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.grant_crm_admin() from public, anon, authenticated;
create trigger on_auth_user_crm_admin after insert or update of email_confirmed_at on auth.users
for each row execute function public.grant_crm_admin();