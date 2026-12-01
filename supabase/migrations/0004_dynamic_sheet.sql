-- Migrate Pixel Away to dynamically growing unbounded sheets:
-- 1. create_artwork no longer takes width/height
-- 2. commit_turn accepts any coordinates and dynamically updates artwork min/max bounds
-- 3. get_invite_preview returns pixel_count instead of fixed width/height
-- 4. drop manual expand_artwork_bounds

drop function if exists public.expand_artwork_bounds(uuid, text, integer);
drop function if exists public.create_artwork(text, integer, integer, integer, text);

create or replace function public.create_artwork(
  p_title text,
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

  if p_pixels_per_turn < 1 or p_pixels_per_turn > 100 then
    raise exception 'Pixels per turn must be between 1 and 100';
  end if;

  if p_bg_color !~ '^#[0-9A-Fa-f]{6}$' then
    raise exception 'Invalid background hex color';
  end if;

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
    0,
    0,
    0,
    p_pixels_per_turn,
    v_user_id,
    v_user_id,
    v_invite
  )
  returning * into v_artwork;

  return v_artwork;
end;
$$;

grant execute on function public.create_artwork(text, integer, text) to authenticated;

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
    a.pixel_count,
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
    'pixel_count', v_art.pixel_count,
    'pixels_per_turn', v_art.pixels_per_turn,
    'creator_name', v_art.creator_name,
    'is_available', (v_art.partner_id is null),
    'is_self', (v_art.creator_id = auth.uid())
  );
end;
$$;

grant execute on function public.get_invite_preview(text) to authenticated;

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
  v_min_x integer;
  v_max_x integer;
  v_min_y integer;
  v_max_y integer;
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
       or item.x < -1000000
       or item.x > 1000000
       or item.y < -1000000
       or item.y > 1000000
       or item.color is null
       or item.color !~ '^#[0-9A-Fa-f]{6}$'
  ) then
    raise exception 'One or more pixels have invalid coordinates or color';
  end if;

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

  select count(*), min(x), max(x), min(y), max(y)
  into v_pixel_count, v_min_x, v_max_x, v_min_y, v_max_y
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
    min_x = coalesce(v_min_x, 0),
    max_x = coalesce(v_max_x, 0),
    min_y = coalesce(v_min_y, 0),
    max_y = coalesce(v_max_y, 0),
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

grant execute on function public.commit_turn(uuid, jsonb, boolean) to authenticated;
