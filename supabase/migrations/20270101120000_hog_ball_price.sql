-- Pet battles: the Hog ball down from 150 Hogbucks to 50 (Ray, 24 December 2026). core/hogbucks/shop.ts
-- `hog-ball` says the same. Run once over the schema; it can run again safely.

update public.hogbucks_prices set price = 50 where item in ('hog-ball');
