-- Grant table and RPC permissions to the Supabase `authenticated` role.
-- Row-Level Security (RLS) still restricts rows to artwork participants only.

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
