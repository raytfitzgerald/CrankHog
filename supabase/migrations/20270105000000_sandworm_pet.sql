-- The sandworm, the pet earned in Rustback Canyon (core/wardrobe/look.ts), can have treats and go on a diet like the rest.
-- The list also has the orca, whose own migration may run before or after this one.

/** Whether `p` is one of the wardrobe's pets (core/wardrobe/look.ts PetKind, less `none`; a test keeps them the same). */
create or replace function public.hogbucks_pet_ok(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p in ('pigeon', 'dog', 'crab', 'goose', 'ducks', 'drone', 'ghost', 'hatchling', 'ufo', 'drake', 'geese',
    'dragon', 'elder', 'phoenix', 'shark', 'croc', 'orca', 'sandworm')
$$;
