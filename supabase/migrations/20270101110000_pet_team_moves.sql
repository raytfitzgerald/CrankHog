-- A team pick can carry each pet's chosen moves (BATTLE_RULES 2, core/battles/learnset.ts):
-- [{ "id": "pet.dragon", "level": 30, "moves": ["dx.ember-gust", ...] }, ...], up to five move ids a pet.
-- The app checks the moves are ones the pet knows; here only the shape and size are held.
create or replace function public.pet_team_ok(t jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(t) = 'array' and jsonb_array_length(t) = 3 and octet_length(t::text) < 1000
    and not exists (
      select 1 from jsonb_array_elements(t) p
      where jsonb_typeof(p -> 'id') is distinct from 'string' or length(p ->> 'id') > 40
         or jsonb_typeof(p -> 'level') is distinct from 'number'
         or (p ->> 'level')::numeric not between 1 and 100 or (p ->> 'level')::numeric <> floor((p ->> 'level')::numeric)
         or (p ? 'moves' and (
              jsonb_typeof(p -> 'moves') is distinct from 'array' or jsonb_array_length(p -> 'moves') > 5
              or exists (select 1 from jsonb_array_elements(p -> 'moves') m where jsonb_typeof(m) is distinct from 'string' or length(m #>> '{}') > 40)
            ))
    )
$$;

revoke execute on function public.pet_team_ok(jsonb) from public, anon;
