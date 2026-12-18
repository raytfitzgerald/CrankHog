-- Pet battles, step 4 (pet-battles branch): the Hog ball, which keeps a wild
-- pet the rider has beaten (core/battles/catching.ts). A 'use' item on the
-- Pets shelf (core/hogbucks/shop.ts `hog-ball`): bought in the Trough and spent
-- one a catch through hogbucks_use, so nothing new is needed but its price.
-- A build that doesn't know the item never shows it (the shop lists its own
-- catalogue), so this is safe on the hosted project ahead of the release.
-- Run once over the schema; it can run again safely.

insert into public.hogbucks_prices (item, price, kind, days, active, secret) values
  ('hog-ball', 150, 'use', null, true, false)
on conflict (item) do nothing;
