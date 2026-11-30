-- Fix invite_code generation in create_artwork so it uses built-in gen_random_uuid()
-- instead of pgcrypto's gen_random_bytes (which lives in the `extensions` schema on Supabase).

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

grant execute on function public.create_artwork(text, integer, integer, integer, text) to authenticated;
