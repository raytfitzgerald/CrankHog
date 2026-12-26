-- Hoggeymon items (pet-battles branch; Ray, 25 December 2026): four 'use' items on the Pets shelf
-- (core/hogbucks/shop.ts, rules in core/battles/items.ts), bought in the Trough or a town's shop and spent one at a
-- time through hogbucks_use, so nothing new is needed but their prices. None of them buys XP or a charged move, and
-- none is used in a fight with a friend. A build that doesn't know an item never shows it (the shop lists its own
-- catalogue), so this is safe on the hosted project ahead of the release. Run once over the schema; it can run again.

insert into public.hogbucks_prices (item, price, kind, days, active, secret) values
  ('recovery-shake', 40, 'use', null, true, false),
  ('feed-bag', 100, 'use', null, true, false),
  ('energy-gel', 30, 'use', null, true, false),
  ('scent-bait', 120, 'use', null, true, false)
on conflict (item) do nothing;
