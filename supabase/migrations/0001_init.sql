-- Pixel Away initial schema, RLS policies, and atomic turn RPCs
-- Run this in Supabase SQL Editor (or via `supabase db push`)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. PROFILES
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_color text not null default '#D97757',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_colors text[] := array['#D97757', '#6B8F71', '#6E88A9', '#C08497', '#B5835A', '#7A7D9B'];
  v_name text;
  v_color text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Artist'
  );
  v_color := v_colors[1 + (abs(hashtext(new.id::text)) % array_length(v_colors, 1))];

  insert into public.profiles (id, display_name, avatar_color)
  values (new.id, left(v_name, 40), v_color)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. ARTWORKS (Expandable bounds + configurable pixels per turn)
-- ---------------------------------------------------------------------------
create table if not exists public.artworks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 80),
  bg_color text not null default '#FFFDF9' check (bg_color ~ '^#[0-9A-Fa-f]{6}$'),
  min_x integer not null default 0,
  max_x integer not null default 63,
  min_y integer not null default 0,
  max_y integer not null default 63,
  pixels_per_turn integer not null default 1 check (pixels_per_turn between 1 and 100),
  turn_number integer not null default 0,
  pixel_count integer not null default 0,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  partner_id uuid references public.profiles(id) on delete set null,
  current_turn_user_id uuid references public.profiles(id) on delete set null,
  invite_code text unique,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint artworks_valid_bounds check (min_x <= max_x and min_y <= max_y),
  constraint artworks_distinct_players check (partner_id is null or partner_id <> creator_id)
);

create index if not exists artworks_creator_idx on public.artworks (creator_id);
create index if not exists artworks_partner_idx on public.artworks (partner_id);

alter table public.artworks enable row level security;

-- ---------------------------------------------------------------------------
-- 3. PIXELS (Sparse storage: only painted coordinates are stored)
-- ---------------------------------------------------------------------------
create table if not exists public.pixels (
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  x integer not null,
  y integer not null,
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  placed_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (artwork_id, x, y)
);

alter table public.pixels enable row level security;

-- ---------------------------------------------------------------------------
-- 4. PIXEL HISTORY (Append-only turn log for replay)
-- ---------------------------------------------------------------------------
create table if not exists public.pixel_history (
  id bigint generated always as identity primary key,
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  turn_number integer not null,
  x integer not null,
  y integer not null,
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  previous_color text,
  placed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists pixel_history_artwork_turn_idx
  on public.pixel_history (artwork_id, turn_number, id);

alter table public.pixel_history enable row level security;

-- ---------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY POLICIES
-- ---------------------------------------------------------------------------
create policy "profiles_select_shared"
  on public.profiles
  for select
  to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.artworks a
      where (a.creator_id = auth.uid() or a.partner_id = auth.uid())
        and (a.creator_id = profiles.id or a.partner_id = profiles.id)
    )
  );

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "artworks_select_participants"
  on public.artworks
  for select
  to authenticated
  using (creator_id = auth.uid() or partner_id = auth.uid());

create policy "pixels_select_participants"
  on public.pixels
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.artworks a
      where a.id = pixels.artwork_id
        and (a.creator_id = auth.uid() or a.partner_id = auth.uid())
    )
  );

create policy "pixel_history_select_participants"
  on public.pixel_history
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.artworks a
      where a.id = pixel_history.artwork_id
        and (a.creator_id = auth.uid() or a.partner_id = auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- 6. ATOMIC RPC FUNCTIONS
-- ---------------------------------------------------------------------------
create or replace function public.create_artwork(
  p_title text,
  p_width integer default 64,
  p_height integer default 64,
  p_pixels_per_turn integer default 1,
  p_bg_color text default '#FFFDF9'
)
returns public.artworks
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_invite text;
  v_artwork public.artworks;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if char_length(trim(coalesce(p_title, ''))) < 1 or char_length(trim(p_title)) > 80 then
    raise exception 'Title must be between 1 and 80 characters';
  end if;

  if p_width < 8 or p_width > 1024 or p_height < 8 or p_height > 1024 then
    raise exception 'Starting width and height must be between 8 and 1024';
  end if;

  if p_pixels_per_turn < 1 or p_pixels_per_turn > 100 then
    raise exception 'Pixels per turn must be between 1 and 100';
  end if;

  if p_bg_color !~ '^#[0-9A-Fa-f]{6}$' then
    raise exception 'Invalid background hex color';
  end if;

  -- Ensure profile exists even if user predated trigger
  insert into public.profiles (id, display_name)
  values (v_user_id, 'Artist')
  on conflict (id) do nothing;

  v_invite := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);

  insert into public.artworks (
    title,
    bg_color,
    min_x,
    max_x,
    min_y,
    max_y,
    pixels_per_turn,
    creator_id,
    current_turn_user_id,
    invite_code
  )
  values (
    trim(p_title),
    upper(p_bg_color),
    0,
    p_width - 1,
    0,
    p_height - 1,
    p_pixels_per_turn,
    v_user_id,
    v_user_id,
    v_invite
  )
  returning * into v_artwork;

  return v_artwork;
end;
$$;

create or replace function public.get_invite_preview(p_invite_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_art record;
begin
  select
    a.id,
    a.title,
    a.min_x,
    a.max_x,
    a.min_y,
    a.max_y,
    a.pixels_per_turn,
    a.partner_id,
    a.creator_id,
    p.display_name as creator_name
  into v_art
  from public.artworks a
  join public.profiles p on p.id = a.creator_id
  where a.invite_code = lower(trim(p_invite_code));

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_art.id,
    'title', v_art.title,
    'width', (v_art.max_x - v_art.min_x + 1),
    'height', (v_art.max_y - v_art.min_y + 1),
    'pixels_per_turn', v_art.pixels_per_turn,
    'creator_name', v_art.creator_name,
    'is_available', (v_art.partner_id is null),
    'is_self', (v_art.creator_id = auth.uid())
  );
end;
$$;

create or replace function public.claim_artwork_invite(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_art public.artworks;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_art
  from public.artworks
  where invite_code = lower(trim(p_invite_code))
  for update;

  if not found then
    raise exception 'Invite code is invalid or has already been used';
  end if;

  if v_art.creator_id = v_user_id then
    raise exception 'You created this artwork—share the invite link with a partner';
  end if;

  if v_art.partner_id is not null then
    raise exception 'This artwork already has two players';
  end if;

  insert into public.profiles (id, display_name)
  values (v_user_id, 'Artist')
  on conflict (id) do nothing;

  update public.artworks
  set
    partner_id = v_user_id,
    invite_code = null,
    -- If creator already took the opening turn while waiting, partner goes next
    current_turn_user_id = coalesce(v_art.current_turn_user_id, v_user_id),
    updated_at = now()
  where id = v_art.id;

  return v_art.id;
end;
$$;

create or replace function public.commit_turn(
  p_artwork_id uuid,
  p_pixels jsonb,
  p_confirm_overwrite boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_art public.artworks;
  v_count integer;
  v_distinct_count integer;
  v_conflicts jsonb;
  v_next_turn integer;
  v_next_user uuid;
  v_pixel_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_art
  from public.artworks
  where id = p_artwork_id
  for update;

  if not found then
    raise exception 'Artwork not found';
  end if;

  if v_art.creator_id <> v_user_id and v_art.partner_id is distinct from v_user_id then
    raise exception 'You do not have access to this artwork';
  end if;

  if v_art.current_turn_user_id is null then
    raise exception 'Waiting for your partner to join before the next turn';
  end if;

  if v_art.current_turn_user_id <> v_user_id then
    raise exception 'It is currently your partner''s turn';
  end if;

  if jsonb_typeof(p_pixels) <> 'array' then
    raise exception 'Pixels payload must be an array';
  end if;

  v_count := jsonb_array_length(p_pixels);
  if v_count < 1 or v_count > v_art.pixels_per_turn then
    raise exception 'You can place between 1 and % pixel(s) this turn', v_art.pixels_per_turn;
  end if;

  -- Validate coordinates, colors, and uniqueness within this turn
  select count(distinct (item.x || ',' || item.y))
  into v_distinct_count
  from jsonb_to_recordset(p_pixels) as item(x integer, y integer, color text);

  if v_distinct_count <> v_count then
    raise exception 'Duplicate pixel coordinates in the same turn are not allowed';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_pixels) as item(x integer, y integer, color text)
    where item.x is null
       or item.y is null
       or item.x < v_art.min_x
       or item.x > v_art.max_x
       or item.y < v_art.min_y
       or item.y > v_art.max_y
       or item.color is null
       or item.color !~ '^#[0-9A-Fa-f]{6}$'
  ) then
    raise exception 'One or more pixels are out of bounds or have an invalid color';
  end if;

  -- Check for existing pixels that would be overwritten
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'x', p.x,
        'y', p.y,
        'existingColor', p.color,
        'newColor', upper(item.color)
      )
    ),
    '[]'::jsonb
  )
  into v_conflicts
  from jsonb_to_recordset(p_pixels) as item(x integer, y integer, color text)
  join public.pixels p
    on p.artwork_id = p_artwork_id
   and p.x = item.x
   and p.y = item.y;

  if jsonb_array_length(v_conflicts) > 0 and not p_confirm_overwrite then
    return jsonb_build_object(
      'status', 'needs_confirmation',
      'conflicts', v_conflicts
    );
  end if;

  v_next_turn := v_art.turn_number + 1;

  -- Record history before overwriting
  insert into public.pixel_history (
    artwork_id,
    turn_number,
    x,
    y,
    color,
    previous_color,
    placed_by
  )
  select
    p_artwork_id,
    v_next_turn,
    item.x,
    item.y,
    upper(item.color),
    p.color,
    v_user_id
  from jsonb_to_recordset(p_pixels) as item(x integer, y integer, color text)
  left join public.pixels p
    on p.artwork_id = p_artwork_id
   and p.x = item.x
   and p.y = item.y;

  -- Upsert pixels
  insert into public.pixels (artwork_id, x, y, color, placed_by, updated_at)
  select
    p_artwork_id,
    item.x,
    item.y,
    upper(item.color),
    v_user_id,
    now()
  from jsonb_to_recordset(p_pixels) as item(x integer, y integer, color text)
  on conflict (artwork_id, x, y) do update
  set
    color = excluded.color,
    placed_by = excluded.placed_by,
    updated_at = now();

  select count(*) into v_pixel_count
  from public.pixels
  where artwork_id = p_artwork_id;

  if v_art.partner_id is null then
    v_next_user := null;
  elsif v_user_id = v_art.creator_id then
    v_next_user := v_art.partner_id;
  else
    v_next_user := v_art.creator_id;
  end if;

  update public.artworks
  set
    turn_number = v_next_turn,
    current_turn_user_id = v_next_user,
    pixel_count = v_pixel_count,
    updated_at = now()
  where id = p_artwork_id;

  return jsonb_build_object(
    'status', 'committed',
    'turn_number', v_next_turn,
    'current_turn_user_id', v_next_user,
    'pixel_count', v_pixel_count
  );
end;
$$;

create or replace function public.expand_artwork_bounds(
  p_artwork_id uuid,
  p_direction text,
  p_amount integer default 16
)
returns public.artworks
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_art public.artworks;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_direction not in ('top', 'bottom', 'left', 'right', 'all') then
    raise exception 'Invalid expansion direction';
  end if;

  if p_amount < 1 or p_amount > 256 then
    raise exception 'Expansion amount must be between 1 and 256';
  end if;

  select * into v_art
  from public.artworks
  where id = p_artwork_id
  for update;

  if not found then
    raise exception 'Artwork not found';
  end if;

  if v_art.creator_id <> v_user_id and v_art.partner_id is distinct from v_user_id then
    raise exception 'You do not have access to this artwork';
  end if;

  update public.artworks
  set
    min_y = case when p_direction in ('top', 'all') then min_y - p_amount else min_y end,
    max_y = case when p_direction in ('bottom', 'all') then max_y + p_amount else max_y end,
    min_x = case when p_direction in ('left', 'all') then min_x - p_amount else min_x end,
    max_x = case when p_direction in ('right', 'all') then max_x + p_amount else max_x end,
    updated_at = now()
  where id = p_artwork_id
  returning * into v_art;

  return v_art;
end;
$$;

create or replace function public.update_pixels_per_turn(
  p_artwork_id uuid,
  p_pixels_per_turn integer
)
returns public.artworks
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_art public.artworks;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_pixels_per_turn < 1 or p_pixels_per_turn > 100 then
    raise exception 'Pixels per turn must be between 1 and 100';
  end if;

  select * into v_art
  from public.artworks
  where id = p_artwork_id
  for update;

  if not found then
    raise exception 'Artwork not found';
  end if;

  if v_art.creator_id <> v_user_id and v_art.partner_id is distinct from v_user_id then
    raise exception 'You do not have access to this artwork';
  end if;

  update public.artworks
  set
    pixels_per_turn = p_pixels_per_turn,
    updated_at = now()
  where id = p_artwork_id
  returning * into v_art;

  return v_art;
end;
$$;

-- Enable Supabase Realtime for artworks & pixels
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'artworks'
  ) then
    alter publication supabase_realtime add table public.artworks;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pixels'
  ) then
    alter publication supabase_realtime add table public.pixels;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 7. ROLE GRANTS (RLS still restricts every row to participants)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select, update on table public.profiles to authenticated;
grant select on table public.artworks to authenticated;
grant select on table public.pixels to authenticated;
grant select on table public.pixel_history to authenticated;

grant execute on function public.create_artwork(text, integer, integer, integer, text) to authenticated;
grant execute on function public.get_invite_preview(text) to authenticated;
grant execute on function public.claim_artwork_invite(text) to authenticated;
grant execute on function public.commit_turn(uuid, jsonb, boolean) to authenticated;
grant execute on function public.expand_artwork_bounds(uuid, text, integer) to authenticated;
grant execute on function public.update_pixels_per_turn(uuid, integer) to authenticated;
