-- Pulso Content Studio — Esquema Supabase (Free Tier, $0/mes)
-- Ejecuta este archivo completo en el SQL Editor de tu proyecto Supabase.

create extension if not exists "pgcrypto";

-- 1. Agentes visibles en la Oficina Virtual Pixel-Art
create table if not exists public.agents (
  id text primary key,
  name text not null,
  role text not null,
  zone text not null,
  status text not null default 'idle'
    check (status in ('idle', 'working', 'waiting_approval', 'error')),
  current_task text,
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  updated_at timestamptz not null default now()
);

-- 2. Cola de videos (jobs)
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  pillar text not null default 'pulso'
    check (pillar in ('pulso', 'build_in_public', 'dev_services')),
  topic text not null,
  hook text not null default '',
  script jsonb not null default '{}'::jsonb,
  caption_youtube text not null default '',
  caption_instagram text not null default '',
  caption_tiktok text not null default '',
  hashtags text[] not null default '{}',
  video_url text,
  storage_path text,
  status text not null default 'queued'
    check (status in ('queued', 'scripting', 'rendering', 'waiting_approval', 'approved', 'publishing', 'published', 'discarded', 'error')),
  youtube_url text,
  instagram_url text,
  tiktok_status text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

-- 3. Eventos en vivo para la Oficina Virtual
create table if not exists public.agent_events (
  id bigserial primary key,
  agent_id text not null references public.agents(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete set null,
  level text not null default 'info' check (level in ('info', 'success', 'warning', 'error')),
  message text not null,
  created_at timestamptz not null default now()
);

-- 4. Métricas por publicación (Fase 5: Analista)
create table if not exists public.content_metrics (
  id bigserial primary key,
  job_id uuid not null references public.jobs(id) on delete cascade,
  platform text not null check (platform in ('youtube', 'instagram', 'tiktok')),
  views integer not null default 0,
  likes integer not null default 0,
  comments integer not null default 0,
  shares integer not null default 0,
  captured_at timestamptz not null default now()
);

-- Seed de los 6 agentes de la oficina
insert into public.agents (id, name, role, zone, status, current_task, progress) values
  ('director', 'Director', 'Orquestador Editorial', 'Mesa del Director', 'idle', 'Esperando próximo turno', 0),
  ('investigador', 'Lupa', 'Investigador de Ideas', 'Zona Investigación', 'idle', 'Banco de temas listo', 0),
  ('guionista', 'Pluma', 'Guionista & Hooks', 'Sala de Guiones', 'idle', 'Esperando brief', 0),
  ('visual', 'Frame', 'Director HyperFrames', 'Estudio HyperFrames', 'idle', 'Plantilla 9:16 lista', 0),
  ('audio', 'Onda', 'Audio & Subtítulos', 'Cabina de Audio', 'idle', 'SFX y voz en espera', 0),
  ('publicador', 'Cohete', 'Publicador Multi-Red', 'Muelle de Publicación', 'idle', 'YT / IG / TikTok listos', 0)
on conflict (id) do nothing;

-- Bucket público temporal para Instagram Reels (se borra tras publicar)
insert into storage.buckets (id, name, public)
values ('renders', 'renders', true)
on conflict (id) do nothing;

-- Habilitar Realtime en las tablas principales
alter publication supabase_realtime add table public.agents;
alter publication supabase_realtime add table public.jobs;
alter publication supabase_realtime add table public.agent_events;

-- Row Level Security (RLS)
-- IMPORTANTE: En producción añade Supabase Auth (solo tu usuario admin)
-- para escribir/aprobar desde la Oficina Virtual.
alter table public.agents enable row level security;
alter table public.jobs enable row level security;
alter table public.agent_events enable row level security;
alter table public.content_metrics enable row level security;

-- Lectura para usuarios autenticados (y anon solo si decides mantener el repo privado)
create policy "Authenticated read agents" on public.agents
  for select to authenticated using (true);
create policy "Authenticated read jobs" on public.jobs
  for select to authenticated using (true);
create policy "Authenticated update jobs" on public.jobs
  for update to authenticated using (true) with check (true);
create policy "Authenticated insert jobs" on public.jobs
  for insert to authenticated with check (true);
create policy "Authenticated read events" on public.agent_events
  for select to authenticated using (true);
create policy "Authenticated read metrics" on public.content_metrics
  for select to authenticated using (true);

-- Nota: GitHub Actions usa SUPABASE_SERVICE_ROLE_KEY, que omite RLS de forma segura
-- desde el servidor (NUNCA expongas SERVICE_ROLE_KEY en el frontend).
